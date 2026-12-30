# Magic Box — Kompas on-site agent

A tiny helper that runs on the always-on **Kompas** PC at the screen site. It calls **out** to
`https://3dalytus.lt` (no open ports, like the player does):

- POSTs the relay (circuit-breaker module) states → `/api/kompas/report` → the **Maitinimas**
  dashboard page and the MCP tools show them live.
- polls `/api/kompas/poll` for commands → switches relays, restarts the player.

Because the agent lives on the Kompas, this works **even when no laptop is on**. Once each device
has a local key (one `fetch-keys` run), it reads/controls the relays over the **LAN with zero Tuya
quota**.

## Modes

- **cloud** — via the Tuya cloud API. Needs the IoT Core quota. Used until local keys are set.
- **lan** — via `tinytuya` on the local network. No quota, instant. Used automatically once every
  device in `config.json` has an `ip` + `local_key` (run `fetch-keys`).

## One-time install (on the Kompas)

1. Copy the `kompas` folder to the Kompas (e.g. `Downloads`).
2. Right-click `install.bat` → **Run as administrator**. It:
   - copies the agent to `C:\3dalytus\`,
   - installs `tinytuya` + `requests`,
   - registers a startup task + a 5-min watchdog.
3. Open `C:\3dalytus\config.json` and set `tuya.access_secret` (the `key` is already filled).
4. Test one cycle:
   ```
   "C:\Program Files\Python312\python.exe" "C:\3dalytus\kompas_agent.py" once
   ```
   The Maitinimas page should now list the modules.
5. Start it: `schtasks /Run /TN "3DAlytusKompasAgent"`

## Quota-free LAN (after the Tuya quota is back)

```
"C:\Program Files\Python312\python.exe" "C:\3dalytus\kompas_agent.py" fetch-keys
```
This fills `config.json` → `devices[]` with each module's `id`, `name`, `code`, `local_key`, and
(via a LAN scan) its `ip`. After that the agent switches to **lan** mode on its own — no more Tuya
cloud calls. The LAN scan needs Windows Firewall to allow inbound UDP 6666/6667 (the installer
can't change the firewall; allow Python if prompted, or add a rule).

## Player restart

Set in `config.json` → `player`:
- `process` — the player's image name (e.g. `chrome.exe`) so the dashboard can show "alive".
- `launch_cmd` — command to start the player (e.g. the kiosk Chrome shortcut).
- `restart_cmd` — optional: a single command that restarts the player (overrides process/launch).

## Config fields

| field | meaning |
|---|---|
| `base_url` | `https://3dalytus.lt` |
| `key` | shared secret, matches the server's `KOMPAS_KEY` |
| `poll_sec` | report/poll interval (default 45s) |
| `device_pid` | Tuya product id of the breaker modules (`jdj6ccklup7btq3a`) |
| `tuya.access_id/secret/region` | cloud creds (bootstrap + fallback) |
| `devices[]` | filled by `fetch-keys`; presence of `ip`+`local_key` enables LAN mode |

## Commands

```
kompas_agent.py run          # main loop (what the scheduled task runs)
kompas_agent.py once         # one report+poll cycle, then exit
kompas_agent.py fetch-keys   # fill devices[] with local keys + IPs (needs cloud quota)
kompas_agent.py scan         # LAN scan only
```

Logs: `C:\3dalytus\kompas_agent.log`.

## Automatic brightness (separate program: `ryskumas.py`)

Standalone, standard library only. Reads the target from `GET /api/kompas/brightness` (public) and sets
it on the NovaStar player at `player_ip` through its local API. Settings live in `ryskumas.json`
(created by `setup`; holds the player password, so keep the folder readable by administrators only).
Optional `key` = `KOMPAS_KEY`: reports back so the admin page shows what is really set.

Run Python with `-E`: the Kompas PC has a global `PYTHONHOME` that breaks it otherwise.
