#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Magic Box - Kompas on-site agent.

Runs on the always-on Kompas PC at the screen site. It calls OUT to the 3dalytus server
(no inbound ports), the same way the player already does:
  * POSTs the current relay (circuit-breaker module) states to  /api/kompas/report
  * polls  /api/kompas/poll  for commands (switch relays, restart the player)

Two read/control modes:
  * cloud  - via the Tuya cloud API (needs the IoT Core quota; works anywhere)
  * lan    - via tinytuya on the local network (NO Tuya quota, instant) once each device has
             a local_key + ip (run  `python kompas_agent.py fetch-keys`  once, with quota, to
             fill those in automatically).

Usage:
  python kompas_agent.py run           # the main loop (what the scheduled task runs)
  python kompas_agent.py once          # one report+poll cycle, then exit (for testing)
  python kompas_agent.py fetch-keys    # fill config.devices with id/name/code/local_key/ip (needs cloud quota)
  python kompas_agent.py scan          # LAN scan only (needs firewall to allow UDP 6666/6667)

Config: config.json next to this file.
"""
import os, sys, json, time, hmac, hashlib, socket, subprocess
import urllib.request, urllib.error

VERSION = '1.0.0'
HERE = os.path.dirname(os.path.abspath(__file__))
CFG_PATH = os.path.join(HERE, 'config.json')
LOG_PATH = os.path.join(HERE, 'kompas_agent.log')

# ---------------------------------------------------------------- logging
def log(*a):
    line = time.strftime('%Y-%m-%d %H:%M:%S') + '  ' + ' '.join(str(x) for x in a)
    try:
        print(line, flush=True)
    except Exception:
        pass
    try:
        with open(LOG_PATH, 'a', encoding='utf-8') as f:
            f.write(line + '\n')
    except Exception:
        pass

def load_cfg():
    with open(CFG_PATH, encoding='utf-8') as f:
        return json.load(f)

def save_cfg(c):
    with open(CFG_PATH, 'w', encoding='utf-8') as f:
        json.dump(c, f, indent=2, ensure_ascii=False)

# ---------------------------------------------------------------- http (stdlib)
def http_json(method, url, headers=None, body=None, timeout=25):
    data = body.encode('utf-8') if isinstance(body, str) else body
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode('utf-8'))

# ---------------------------------------------------------------- Tuya cloud
HOSTS = {'eu': 'https://openapi.tuyaeu.com', 'us': 'https://openapi.tuyaus.com',
         'cn': 'https://openapi.tuyacn.com', 'in': 'https://openapi.tuyain.com'}
_TOKEN = {'v': '', 'exp': 0}

def _sha(s): return hashlib.sha256(s.encode('utf-8')).hexdigest()
def _hmac(secret, s): return hmac.new(secret.encode('utf-8'), s.encode('utf-8'), hashlib.sha256).hexdigest().upper()

def cloud_req(cfg, method, path, token='', bodyobj=None):
    t_cfg = cfg['tuya']
    host = HOSTS.get((t_cfg.get('region') or 'eu').lower(), HOSTS['eu'])
    aid, sec = t_cfg['access_id'], t_cfg['access_secret']
    body = json.dumps(bodyobj) if bodyobj else ''
    t = str(int(time.time() * 1000))
    sts = method + '\n' + _sha(body) + '\n' + '\n' + path
    sign = _hmac(sec, aid + token + t + sts)
    headers = {'client_id': aid, 't': t, 'sign': sign, 'sign_method': 'HMAC-SHA256',
               'access_token': token, 'Content-Type': 'application/json'}
    return http_json(method, host + path, headers, body if body else None)

def cloud_token(cfg):
    if _TOKEN['v'] and time.time() < _TOKEN['exp'] - 60:
        return _TOKEN['v']
    j = cloud_req(cfg, 'GET', '/v1.0/token?grant_type=1')
    if not j.get('success'):
        raise RuntimeError('tuya token: ' + str(j.get('msg') or j.get('code')))
    _TOKEN['v'] = j['result']['access_token']
    _TOKEN['exp'] = time.time() + j['result'].get('expire_time', 7200)
    return _TOKEN['v']

def cloud_devices(cfg):
    tok = cloud_token(cfg)
    out, lrk = [], ''
    for _ in range(10):
        q = 'size=100' + ('&last_row_key=' + lrk if lrk else '')
        j = cloud_req(cfg, 'GET', '/v1.0/iot-01/associated-users/devices?' + q, tok)
        if not j.get('success'):
            raise RuntimeError('devices: ' + str(j.get('msg') or j.get('code')))
        res = j.get('result', {})
        out += res.get('devices', [])
        if not res.get('has_more'):
            break
        lrk = res.get('last_row_key', '')
        if not lrk:
            break
    return out

def cloud_status(cfg, dev_id):
    j = cloud_req(cfg, 'GET', '/v1.0/devices/' + dev_id + '/status', cloud_token(cfg))
    return j.get('result', []) if j.get('success') else []

def cloud_info(cfg, dev_id):
    j = cloud_req(cfg, 'GET', '/v1.0/devices/' + dev_id, cloud_token(cfg))
    return j.get('result', {}) if j.get('success') else {}

def cloud_set(cfg, dev_id, code, on):
    j = cloud_req(cfg, 'POST', '/v1.0/devices/' + dev_id + '/commands', cloud_token(cfg),
                  {'commands': [{'code': code, 'value': bool(on)}]})
    return bool(j.get('success'))

def boolean_switch_code(status):
    for c in status:
        if isinstance(c.get('value'), bool) and (c.get('code') == 'switch' or str(c.get('code', '')).startswith('switch_')):
            return c.get('code')
    for c in status:
        if isinstance(c.get('value'), bool):
            return c.get('code')
    return 'switch'

def status_on(status, code):
    for c in status:
        if c.get('code') == code:
            return bool(c.get('value'))
    return False

# ---------------------------------------------------------------- LAN (tinytuya)
def _lan_device(dev):
    import tinytuya
    d = tinytuya.OutletDevice(dev['id'], dev['ip'], dev['local_key'])
    try:
        d.set_version(float(dev.get('ver') or 3.3))
    except Exception:
        d.set_version(3.3)
    d.set_socketTimeout(5)
    d.set_socketPersistent(False)
    return d

def lan_status(dev):
    d = _lan_device(dev)
    st = d.status()
    if not isinstance(st, dict) or 'dps' not in st:
        raise RuntimeError('lan status: ' + str(st))
    return st['dps']

def lan_switch_dp(dev, dps):
    # Prefer a stored dp; else first boolean dp (the power switch on single-switch breakers).
    if dev.get('dp'):
        return str(dev['dp'])
    for k, v in dps.items():
        if isinstance(v, bool):
            return str(k)
    return '1'

def _dps_get(dps, dp):
    if dp in dps:
        return dps[dp]
    if str(dp).isdigit() and int(dp) in dps:
        return dps[int(dp)]
    return dps.get(str(dp))

def lan_read_one(dev):
    dps = lan_status(dev)
    dp = lan_switch_dp(dev, dps)
    return {'id': dev['id'], 'name': dev.get('name') or dev['id'], 'code': dev.get('code') or 'switch',
            'on': bool(_dps_get(dps, dp)), 'online': True}

def lan_set_one(dev, on):
    d = _lan_device(dev)
    dps = d.status().get('dps', {})
    dp = lan_switch_dp(dev, dps)
    d.set_value(int(dp) if dp.isdigit() else dp, bool(on))
    return True

# ---------------------------------------------------------------- read relays
def have_lan(cfg):
    devs = cfg.get('devices') or []
    return bool(devs) and all(d.get('ip') and d.get('local_key') for d in devs)

def read_relays(cfg):
    """Return (relays, mode, errors)."""
    errors = []
    if have_lan(cfg):
        relays = []
        for dev in cfg['devices']:
            try:
                relays.append(lan_read_one(dev))
            except Exception as e:
                errors.append('lan ' + dev.get('name', dev['id']) + ': ' + str(e)[:80])
                relays.append({'id': dev['id'], 'name': dev.get('name') or dev['id'],
                               'code': dev.get('code') or 'switch', 'on': False, 'online': False})
        return relays, 'lan', errors
    # cloud mode
    devs = cfg.get('devices')
    relays = []
    if devs:
        for dev in devs:
            try:
                st = cloud_status(cfg, dev['id'])
                info = cloud_info(cfg, dev['id'])
                code = dev.get('code') or boolean_switch_code(st)
                relays.append({'id': dev['id'], 'name': dev.get('name') or info.get('name') or dev['id'],
                               'code': code, 'on': status_on(st, code), 'online': bool(info.get('online'))})
            except Exception as e:
                errors.append('cloud ' + dev.get('name', dev['id']) + ': ' + str(e)[:80])
    else:
        pid = cfg.get('device_pid')
        all_ = cloud_devices(cfg)
        sel = [d for d in all_ if (not pid or d.get('product_id') == pid)] or all_
        for d in sel:
            st = d.get('status') or []
            code = boolean_switch_code(st) if st else 'switch'
            on = status_on(st, code) if st else False
            # device-list status is sometimes present; trust it, else a per-device call
            if not st:
                try:
                    st = cloud_status(cfg, d['id']); code = boolean_switch_code(st); on = status_on(st, code)
                except Exception as e:
                    errors.append('cloud ' + (d.get('name') or d['id']) + ': ' + str(e)[:60])
            relays.append({'id': d['id'], 'name': d.get('name') or d['id'], 'code': code,
                           'on': on, 'online': bool(d.get('online', True))})
    return relays, 'cloud', errors

def set_relays(cfg, targets, on):
    """targets: list of {id, code}. Returns ok count."""
    ok = 0
    lan = have_lan(cfg)
    dev_by_id = {d['id']: d for d in (cfg.get('devices') or [])}
    for t in targets:
        try:
            if lan and t['id'] in dev_by_id:
                lan_set_one(dev_by_id[t['id']], on); ok += 1
            else:
                if cloud_set(cfg, t['id'], t.get('code') or 'switch', on):
                    ok += 1
        except Exception as e:
            log('set error', t.get('id'), str(e)[:100])
    return ok

# ---------------------------------------------------------------- player
def player_alive(cfg):
    p = cfg.get('player') or {}
    name = p.get('process')  # e.g. "chrome.exe"
    if not name:
        return None
    try:
        out = subprocess.run(['tasklist', '/FI', 'IMAGENAME eq ' + name], capture_output=True, text=True, timeout=10)
        return name.lower() in (out.stdout or '').lower()
    except Exception:
        return None

def restart_player(cfg):
    p = cfg.get('player') or {}
    try:
        if p.get('restart_cmd'):
            subprocess.Popen(p['restart_cmd'], shell=True)
            return True
        if p.get('process'):
            subprocess.run(['taskkill', '/F', '/IM', p['process']], capture_output=True, text=True, timeout=15)
            time.sleep(2)
        if p.get('launch_cmd'):
            subprocess.Popen(p['launch_cmd'], shell=True)
            return True
    except Exception as e:
        log('restart_player error', str(e)[:120])
    return False

# ---------------------------------------------------------------- server I/O
def local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80)); ip = s.getsockname()[0]; s.close()
        return ip
    except Exception:
        return ''

def report(cfg, relays, mode, errors):
    body = {
        'k': cfg['key'], 'relays': relays, 'ip': local_ip(),
        'agent': {'version': VERSION, 'mode': mode},
        'player': {'alive': player_alive(cfg)},
        'errors': errors,
    }
    j = http_json('POST', cfg['base_url'].rstrip('/') + '/api/kompas/report',
                  {'Content-Type': 'application/json'}, json.dumps(body))
    return j

def poll(cfg):
    j = http_json('POST', cfg['base_url'].rstrip('/') + '/api/kompas/poll',
                  {'Content-Type': 'application/json'}, json.dumps({'k': cfg['key']}))
    return j.get('commands', []) if isinstance(j, dict) else []

def execute(cfg, cmd, relays):
    typ = cmd.get('type')
    log('cmd', typ, {k: v for k, v in cmd.items() if k not in ('id', 'at', 'type')})
    if typ == 'set_all':
        targets = [{'id': r['id'], 'code': r.get('code')} for r in relays]
        n = set_relays(cfg, targets, bool(cmd.get('on')))
        log('set_all', 'on' if cmd.get('on') else 'off', '->', n, '/', len(targets))
    elif typ == 'set':
        n = set_relays(cfg, [{'id': cmd['id'], 'code': cmd.get('code')}], bool(cmd.get('on')))
        log('set', cmd.get('id'), 'on' if cmd.get('on') else 'off', '->', n)
    elif typ == 'restart_player':
        restart_player(cfg)
    else:
        log('unknown cmd', typ)

# ---------------------------------------------------------------- cycles
def cycle(cfg):
    relays, mode, errors = [], 'cloud', []
    try:
        relays, mode, errors = read_relays(cfg)
    except Exception as e:
        errors = ['read: ' + str(e)[:120]]
        log('read_relays error', str(e)[:160])
    try:
        report(cfg, relays, mode, errors)
    except Exception as e:
        log('report error', str(e)[:160])
    try:
        cmds = poll(cfg)
        for c in cmds:
            try:
                # refresh relay list before a set_all so we target the current set
                if c.get('type') == 'set_all' and not relays:
                    relays, mode, errors = read_relays(cfg)
                execute(cfg, c, relays)
            except Exception as e:
                log('execute error', str(e)[:160])
    except Exception as e:
        log('poll error', str(e)[:160])
    return relays, mode

def run_loop(cfg):
    log('agent start', 'v' + VERSION, 'mode', 'lan' if have_lan(cfg) else 'cloud', 'base', cfg['base_url'])
    interval = int(cfg.get('poll_sec') or 45)
    while True:
        try:
            relays, mode = cycle(cfg)
            on = sum(1 for r in relays if r.get('on'))
            log('cycle', mode, 'relays', len(relays), 'on', on)
        except Exception as e:
            log('cycle fatal', str(e)[:160])
        time.sleep(interval)

# ---------------------------------------------------------------- fetch-keys
def fetch_keys(cfg):
    """Fill cfg.devices with id/name/code/local_key/ip. Needs cloud quota. Writes config.json."""
    pid = cfg.get('device_pid')
    log('fetch-keys: listing devices via cloud...')
    all_ = cloud_devices(cfg)
    sel = [d for d in all_ if (not pid or d.get('product_id') == pid)]
    if not sel:
        log('fetch-keys: no devices match product_id', pid, '- using all with a boolean switch')
        sel = all_
    # map device_id -> LAN ip via a local scan (best effort)
    ips = {}
    try:
        import tinytuya
        log('fetch-keys: scanning LAN for device IPs...')
        found = tinytuya.deviceScan(False, 20)
        for ip, info in (found or {}).items():
            gwid = info.get('gwId') or info.get('id')
            if gwid:
                ips[gwid] = {'ip': ip, 'ver': str(info.get('version') or '3.3')}
    except Exception as e:
        log('fetch-keys: LAN scan failed (ok, cloud still works):', str(e)[:100])
    devices = []
    for d in sel:
        st = d.get('status') or []
        try:
            if not st:
                st = cloud_status(cfg, d['id'])
        except Exception:
            st = []
        code = boolean_switch_code(st) if st else 'switch'
        info = {}
        try:
            info = cloud_info(cfg, d['id'])
        except Exception:
            pass
        lk = info.get('local_key') or d.get('local_key') or ''
        ipinfo = ips.get(d['id'], {})
        devices.append({
            'id': d['id'], 'name': d.get('name') or info.get('name') or d['id'],
            'code': code, 'local_key': lk,
            'ip': ipinfo.get('ip', ''), 'ver': ipinfo.get('ver', '3.3'),
        })
        log('  ', d.get('name') or d['id'], 'code', code, 'ip', ipinfo.get('ip', '-'), 'key', 'yes' if lk else 'NO')
    cfg['devices'] = devices
    save_cfg(cfg)
    have = sum(1 for x in devices if x.get('ip') and x.get('local_key'))
    log('fetch-keys: saved', len(devices), 'devices;', have, 'ready for LAN (ip+key).')
    if have < len(devices):
        log('NOTE: devices without an ip need the LAN scan to succeed (Windows Firewall must allow UDP 6666/6667).')

# ---------------------------------------------------------------- main
def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'run'
    cfg = load_cfg()
    if cmd == 'run':
        run_loop(cfg)
    elif cmd == 'once':
        relays, mode = cycle(cfg)
        log('once:', mode, 'relays', len(relays), 'on', sum(1 for r in relays if r.get('on')))
        print(json.dumps(relays, ensure_ascii=False, indent=1))
    elif cmd == 'fetch-keys':
        fetch_keys(cfg)
    elif cmd == 'scan':
        import tinytuya
        print(json.dumps(tinytuya.deviceScan(False, 20), indent=1))
    else:
        print('usage: kompas_agent.py [run|once|fetch-keys|scan]')

if __name__ == '__main__':
    main()
