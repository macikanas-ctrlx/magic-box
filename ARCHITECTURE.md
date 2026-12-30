# Magic Box — architektūra (vienas tiesos šaltinis)

> Outdoor LED ekranas Alytuje (L formos, 2160×720, 3:1). Next.js 15 (App
> Router) ant Vercel, projektas **alytus-ekranas**. Domenai: 3dalytus.lt,
> www.3dalytus.lt. Visas state laikomas Vercel Blob (ne DB). Kalba — LT.

Paskutinį kartą atnaujinta: 2026-12-15.

---

## 1. Kas iš ko susideda (puslapiai)

| Kelias | Failas | Ką daro |
|---|---|---|
| `/` | `app/page.js` + `app/_landing.js` + `_home/_camp/_media/_ui/_fx.js` | Viešas landing (Magic Box pardavimams). `_fx.js` = hero taškų-tinklelio animacija. |
| `/landing3` | `app/landing3/page.js` | Alternatyvus landing variantas (gyvas). |
| `/admin` | `app/admin/page.js` | Operatoriaus pultas: kampanijos, klipai, ataskaitos, kainos, Maitinimas. Vienas didelis klientinis puslapis. |
| `/portalas` | `app/portalas/route.js` + `p1-p3.js`, `q1-q6.js` | Kliento savitarna: užsakymo vedlys (datos → paketas → failo įkėlimas → apmokėjimas). `q3.js` = failo validacija (bitų srautas ≤ 8 Mbps). |
| `/portalas/busena`, `/portalas/kainos`, `/portalas/reikalavimai` | atit. `route.js` | Būsenos, kainų ir reikalavimų puslapiai klientui. |
| `/player` | `app/player/route.js` | **Pats ekrano grotuvas.** Serverio sugeneruotas HTML+JS; sukasi ViPlex web-widget'e ekrane. Groja 2 min kilpą, loguoja parodymus. |
| `/kalibracija` | `app/kalibracija/route.js` | Kalibravimo tinklelis (istorinis; ViPlex programos URL dabar rodo /player). |

## 2. API (backend route handleriai)

| Endpoint | Failas | Paskirtis |
|---|---|---|
| `/api/admin/[...path]` | admin route | Pulto API. GET: state, status, report, occupancy, preview, availability, player-url. POST: upload, campaigns/creatives CRUD, play-now, settings, landing. Saugo `isAdmin()` sesija. |
| `/api/portal/[...path]` | portal route | Kliento API. availability, confirm, status (GET); upload, submit, checkout (POST, Stripe). |
| `/api/player/pop` | pop route | Grotuvas POST'ina parodymų batch'us čia → `savePop()`. |
| `/api/player/state` | state route | Grotuvas tempia dabartinę kilpą (aktyvios kampanijos). |
| `/api/mcp/[token]` | mcp route | **MCP serveris** (3D_Alytus_MCP connectoris). JSON-RPC: tools/list, tools/call. Token-gated. |
| `/api/cron/prices` | cron | Kasdien 06:00 — atnaujina konkurentų kainas (dinaminė kainodara). |
| `/api/cron/power` | cron | Kas 5 min — Tuya maitinimo self-heal. **Pastaba: dev-API kvota mirusi, šis cron dabar tuščiai klysta; kandidatas pašalinti (maitinimą dabar valdo Smart Life scenos).** |
| `/api/login`, `/api/logout` | — | Admin sesija (slapukas). |
| `/api/tuya/discover`, `/status`, `/toggle` | — | Tuya įrenginių skaitymas/jungimas iš pulto (Maitinimas). |

## 3. Logika (lib/)

| Modulis | Eksportai (esmė) | Paskirtis |
|---|---|---|
| `lib/store.js` | `readState`, `mutate`, `savePop`, `dayCounts`, `readPowerFull`, `samplePower`, `lastHeartbeat`, `DEFAULT_SETTINGS` | **Visas state per Vercel Blob.** Čia skaitoma/rašoma būsena, parodymai, maitinimo duomenys. Vienintelis persistency sluoksnis. |
| `lib/sched.js` | `makeSched()`, `S` | **Kilpos logika.** `buildLoop(state, now, loopNo)` sudaro 12 slotų × 10 s. `S.toString()` įterpiamas į grotuvo JS (bendras kodas serveris↔naršyklė). Laikas Europe/Vilnius. |
| `lib/ops.js` | `createCampaign`, `updateCampaign`, `deleteCampaign`, `addCreative`, `importCreativeFromUrl`, `updateCreative`, `playNow`, `report`, `occupancy`, `status`, `availability`, `defaultPrice` | **Verslo operacijos.** Kampanijų/klipų CRUD, ataskaita, užimtumas. Naudoja ir admin API, ir MCP. |
| `lib/market.js` | `TIERS`, `dynamicPrice`, `computePricing`, `regionMedian` | **Dinaminė kainodara.** Tier'ai 1200/1800/3600 parodymų; kaina seka regiono konkurentų medianą ± juosta + užimtumą. |
| `lib/tuya.js` | `tuyaConfigured`, `listDevices`, `setDevicePower`, `readScreenPower`, `setScreenPower`, `resolveScreen` | Tuya debesies integracija (maitinimas). Dev-API kelias; kvota išsemta — rezervinis, scenos per Smart Life. |
| `lib/auth.js` | `makeSession`, `validSession`, `isAdmin`, `passwordOk`, `tokenOk`, `json` | Admin sesija + token patikros + JSON helperis. |
| `lib/landing.js` | `updateLanding` | Landing skaidrių turinio redagavimas iš pulto. |
| `lib/notify.js` | `notify` | Pranešimai (Telegram ar pan.). |

## 4. Kaip teka parodymai (svarbu)

1. `/player` groja klipą. Kai klipas pabaigiamas ≥80% ARBA nutrūksta / puslapis persikrauna → `count()` užfiksuoja.
2. Grotuvas kas 60 s (ir prieš pat persikraunant per `sendBeacon`) POST'ina → `/api/player/pop` → `savePop()` → Blob.
3. `/admin` Ataskaitos ir MCP `get_report` skaito tuos pačius dienos skaičius.
4. **Žinoma rizika:** ekrano kioskas persikrauna labai dažnai (uptime ~1 min). Todėl ilgi klipai anksčiau nespėdavo būti užskaityti. Pataisyta 2026-12-15 (dažnas flush + beacon).

## 5. State / konfigūracija

- **Nėra DB.** Viskas — Vercel Blob per `lib/store.js`.
- Settings, kampanijos, klipai, landing skaidrės, kainos, maitinimo konfigūracija — viena state struktūra.
- `vercel.json`: 2 cron'ai (prices 06:00, power */5).
- Priklausomybės: `next 15.5.29`, `react 19`, `@vercel/blob`, `stripe`.

## 6. Deploy

- **Vercel projektas:** `alytus-ekranas` (team `team_cIUmApjza917GBc1vr69GjGo`).
- `rootDirectory` šiuo metu = `src/src/src/src/src` (istorinė keistenybė; švariame repo verta sutvarkyti kartu su Vercel nustatymu).
- Framework: nextjs. Prod domenai aliase: 3dalytus.lt, www.3dalytus.lt.

## 7. Negyvas kodas / valymo sąrašas (2026-12-15)

Pašalinta iš šio repo (nebuvo prod arba atsisakyta):
- `app/landing2/*` — atsisakyta (preview nuoroda buvo `_landing.js`, pašalinta).
- `app/api/tuya/diag/route.js` — laikinas diagnostikos endpoint'as (jau pašalintas iš prod).
- `app/portalas/v2/route.js`, `app/portalas/wiz.js` — seni portalo juodraščiai, niekada nebuvo prod.

Dar apsvarstyti (reikia sprendimo, keičia prod):
- `/api/cron/power` — maitinimą dabar valdo Smart Life scenos; dev-API cron tuščiai klysta.
- `landing3` — ar reikalingas, ar palikti vieną landing.
