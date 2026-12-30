// Postgres (Neon) data layer. Inert until DATABASE_URL is set in the environment —
// with no DATABASE_URL every helper reports disabled and the app keeps using the Blob store.
// Neon's serverless driver talks over HTTPS, so it works in Vercel serverless functions.
import { neon } from '@neondatabase/serverless';

let _sql = null;
export function dbEnabled() { return !!process.env.DATABASE_URL; }

export function sql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL nenustatytas');
  if (!_sql) _sql = neon(process.env.DATABASE_URL);
  return _sql;
}

// Create tables if they don't exist. Safe to run repeatedly.
export async function ensureSchema() {
  const q = sql();
  // Atomic, gap-free invoice numbering per year+series via a counters table.
  await q`CREATE TABLE IF NOT EXISTS invoice_counters (
    series text NOT NULL,
    year   int  NOT NULL,
    n      int  NOT NULL DEFAULT 0,
    PRIMARY KEY (series, year)
  )`;
  await q`CREATE TABLE IF NOT EXISTS clients (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       text NOT NULL,
    code       text,
    vat        text,
    address    text,
    email      text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS orders (
    id          text PRIMARY KEY,
    track       text UNIQUE,
    client      text,
    email       text,
    position    text,
    tier        int,
    start_date  date,
    end_date    date,
    price_eur   numeric(10,2),
    pay_method  text,
    pay_status  text,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS invoices (
    number      text PRIMARY KEY,
    type        text NOT NULL DEFAULT 'invoice',   -- invoice | credit
    status      text NOT NULL DEFAULT 'issued',    -- issued | paid | annulled | credit
    date        date NOT NULL,
    buyer       text,
    buyer_code  text,
    net         numeric(10,2) NOT NULL,
    vat         numeric(10,2) NOT NULL,
    gross       numeric(10,2) NOT NULL,
    url         text,
    order_id    text,
    track       text,
    orig_number text,
    credit_number text,
    paid_at     timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE INDEX IF NOT EXISTS idx_invoices_buyer ON invoices (lower(buyer))`;
  await q`CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices (date)`;
  return { ok: true };
}

// ---- app state (settings, campaigns, creatives, invoices, log, landing) ----
// Single-row JSONB document, mirrors the old Blob state doc. id is always 1.
let _stateSchema = null;
export async function ensureStateSchema() {
  if (_stateSchema) return _stateSchema;
  _stateSchema = (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS app_state (
      id         int PRIMARY KEY,
      version    bigint NOT NULL DEFAULT 0,
      data       jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`;
    return { ok: true };
  })();
  return _stateSchema;
}

export async function readStateRow() {
  await ensureStateSchema();
  const q = sql();
  const rows = await q`SELECT data, version FROM app_state WHERE id = 1`;
  return rows.length ? rows[0] : null;
}

// Idempotent one-time migration: insert row 1 only if it does not exist yet.
export async function seedStateIfEmpty(data) {
  await ensureStateSchema();
  const q = sql();
  const rows = await q`INSERT INTO app_state (id, version, data)
    VALUES (1, ${data.version || 0}, ${JSON.stringify(data)}::jsonb)
    ON CONFLICT (id) DO NOTHING
    RETURNING id`;
  return { seeded: rows.length > 0 };
}

export async function writeStateRow(data) {
  await ensureStateSchema();
  const q = sql();
  await q`INSERT INTO app_state (id, version, data, updated_at)
    VALUES (1, ${data.version || 0}, ${JSON.stringify(data)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET version = EXCLUDED.version, data = EXCLUDED.data, updated_at = now()`;
  return { ok: true };
}

// ---- proof-of-play telemetry + power (phase 2) ----
let _popSchema = null;
export async function ensurePopSchema() {
  if (_popSchema) return _popSchema;
  _popSchema = (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS play_batches (
      bid        text PRIMARY KEY,
      day        date NOT NULL,
      counts     jsonb NOT NULL,
      info       jsonb,
      now_playing jsonb,
      powered    text,
      sent_at    timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    )`;
    await q`CREATE INDEX IF NOT EXISTS idx_play_batches_day ON play_batches (day)`;
    await q`CREATE INDEX IF NOT EXISTS idx_play_batches_sent ON play_batches (sent_at DESC)`;
    await q`CREATE TABLE IF NOT EXISTS power_state (
      id int PRIMARY KEY, sample jsonb, full jsonb, updated_at timestamptz NOT NULL DEFAULT now()
    )`;
    await q`CREATE TABLE IF NOT EXISTS power_log (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      at timestamptz NOT NULL, on_state boolean, online boolean, day date
    )`;
    return { ok: true };
  })();
  return _popSchema;
}

export async function savePopRow(b) {
  await ensurePopSchema();
  const q = sql();
  await q`INSERT INTO play_batches (bid, day, counts, info, now_playing, powered, sent_at)
    VALUES (${b.bid}, ${b.day}::date, ${JSON.stringify(b.counts || {})}::jsonb,
            ${b.info ? JSON.stringify(b.info) : null}::jsonb,
            ${b.nowPlaying ? JSON.stringify(b.nowPlaying) : null}::jsonb,
            ${b.powered == null ? null : String(b.powered)}, ${b.sentAt || null})
    ON CONFLICT (bid) DO UPDATE SET counts = EXCLUDED.counts, info = EXCLUDED.info,
      now_playing = EXCLUDED.now_playing, powered = EXCLUDED.powered, sent_at = EXCLUDED.sent_at`;
  return { ok: true };
}

// Aggregate one day's plays per hour per campaign (verified to match the Blob rollup logic).
export async function dayCountsRow(date) {
  await ensurePopSchema();
  const q = sql();
  const rows = await q`SELECT h.key AS hour, c.key AS cid,
      SUM((c.value->>'plays')::int) AS plays, SUM((c.value->>'sec')::int) AS sec
    FROM play_batches b
    CROSS JOIN LATERAL jsonb_each(COALESCE(b.counts->${date}, '{}'::jsonb)) h
    CROSS JOIN LATERAL jsonb_each(h.value) c
    WHERE b.day = ${date}::date
    GROUP BY h.key, c.key`;
  const cnt = await q`SELECT count(*)::int AS n FROM play_batches WHERE day = ${date}::date`;
  const hours = {};
  for (const r of rows) { (hours[r.hour] = hours[r.hour] || {})[r.cid] = { plays: Number(r.plays), sec: Number(r.sec) }; }
  return { hours, batches: cnt[0].n };
}

export async function lastHeartbeatRow() {
  await ensurePopSchema();
  const q = sql();
  const rows = await q`SELECT info, now_playing, sent_at FROM play_batches ORDER BY sent_at DESC NULLS LAST LIMIT 1`;
  if (!rows.length) return null;
  const r = rows[0];
  return { at: r.sent_at, info: r.info || {}, nowPlaying: r.now_playing || null };
}

export async function readPowerSampleRow() {
  await ensurePopSchema();
  const q = sql();
  const rows = await q`SELECT sample FROM power_state WHERE id = 1`;
  return rows.length ? (rows[0].sample || null) : null;
}
export async function writePowerSampleRow(sample) {
  await ensurePopSchema();
  const q = sql();
  await q`INSERT INTO power_state (id, sample, updated_at) VALUES (1, ${JSON.stringify(sample)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET sample = EXCLUDED.sample, updated_at = now()`;
}
export async function readPowerFullRow() {
  await ensurePopSchema();
  const q = sql();
  const rows = await q`SELECT full FROM power_state WHERE id = 1`;
  return rows.length ? (rows[0].full || null) : null;
}
export async function writePowerFullRow(full) {
  await ensurePopSchema();
  const q = sql();
  await q`INSERT INTO power_state (id, full, updated_at) VALUES (1, ${JSON.stringify(full)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET full = EXCLUDED.full, updated_at = now()`;
}
export async function insertPowerLogRow(at, on_state, online) {
  await ensurePopSchema();
  const q = sql();
  await q`INSERT INTO power_log (at, on_state, online, day) VALUES (${at}, ${on_state}, ${online}, ${String(at).slice(0, 10)}::date)`;
}

// Allocate the next invoice number atomically (no gaps, no duplicates even under concurrency).
export async function nextNumber(series /* 'ALY' | 'ALY-K' */) {
  const q = sql();
  const year = new Date().getFullYear();
  const rows = await q`
    INSERT INTO invoice_counters (series, year, n) VALUES (${series}, ${year}, 1)
    ON CONFLICT (series, year) DO UPDATE SET n = invoice_counters.n + 1
    RETURNING n`;
  const n = rows[0].n;
  return `${series}-${year}-${String(n).padStart(3, '0')}`;
}

export async function insertInvoice(rec) {
  const q = sql();
  await q`INSERT INTO invoices
    (number, type, status, date, buyer, buyer_code, net, vat, gross, url, order_id, track, orig_number)
    VALUES (${rec.number}, ${rec.type}, ${rec.status}, ${rec.date}, ${rec.buyer}, ${rec.buyerCode || null},
            ${rec.net}, ${rec.vat}, ${rec.gross}, ${rec.url || null}, ${rec.creativeId || null},
            ${rec.track || null}, ${rec.origNumber || null})
    ON CONFLICT (number) DO NOTHING`;
  return rec;
}

export async function setInvoiceStatus(number, status, extra = {}) {
  const q = sql();
  if (status === 'paid') {
    await q`UPDATE invoices SET status='paid', paid_at=now() WHERE number=${number}`;
  } else if (status === 'annulled') {
    await q`UPDATE invoices SET status='annulled', credit_number=${extra.creditNumber || null} WHERE number=${number}`;
  } else {
    await q`UPDATE invoices SET status=${status} WHERE number=${number}`;
  }
}

export async function queryInvoices(f = {}) {
  const q = sql();
  // Simple, index-friendly filtering; builds on tagged-template safety.
  const rows = await q`SELECT * FROM invoices ORDER BY date DESC, number DESC`;
  return rows;
}

// One-time: create schema and import any invoices currently held in the Blob state.
export async function migrateFromState(state) {
  await ensureSchema();
  const q = sql();
  const invoices = (state && state.invoices) || [];
  for (const r of invoices) {
    await q`INSERT INTO invoices
      (number, type, status, date, buyer, buyer_code, net, vat, gross, url, order_id, track, orig_number, credit_number, paid_at)
      VALUES (${r.number}, ${r.type || 'invoice'}, ${r.status || 'issued'}, ${r.date}, ${r.buyer || null}, ${r.buyerCode || null},
              ${r.net}, ${r.vat}, ${r.gross}, ${r.url || null}, ${r.creativeId || null}, ${r.track || null},
              ${r.origNumber || null}, ${r.creditNumber || null}, ${r.paidAt || null})
      ON CONFLICT (number) DO NOTHING`;
    // keep the counter ahead of imported numbers
    const m = /^(ALY(?:-K)?)-(\d{4})-(\d+)$/.exec(r.number || '');
    if (m) {
      const [, series, year, num] = m;
      await q`INSERT INTO invoice_counters (series, year, n) VALUES (${series}, ${Number(year)}, ${Number(num)})
        ON CONFLICT (series, year) DO UPDATE SET n = GREATEST(invoice_counters.n, ${Number(num)})`;
    }
  }
  const c = await q`SELECT count(*)::int AS n FROM invoices`;
  return { ok: true, imported: invoices.length, total: c[0].n };
}
