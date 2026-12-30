#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Magic Box - automatic screen brightness.

Runs on the Kompas PC. Every minute it asks https://3dalytus.lt for the target brightness and
sets it on the NovaStar Taurus player (T60) through the player's own local API. It talks only to
the one player written in ryskumas.json; it never scans the network. The password is the player's
own (the one used in ViPlex), typed in once by the operator with the "setup" command.

  python -E ryskumas.py setup      ask for the player's address, serial number and password, save them
  python -E ryskumas.py status     log in and print the current brightness (changes nothing)
  python -E ryskumas.py set 60     set 60 % once
  python -E ryskumas.py run        keep the brightness in sync (what the scheduled task runs)
"""
import getpass, json, os, ssl, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CFG = os.path.join(HERE, 'ryskumas.json')
LOG = os.path.join(HERE, 'ryskumas.log')
DEFAULTS = {'player_ip': '', 'sn': '', 'username': 'admin', 'password': '',
            'server': 'https://3dalytus.lt', 'key': '', 'every_sec': 60}
MIN_PCT, MAX_PCT = 5, 100

# the player has a self-signed certificate; this context is used for the player only
_local = ssl.create_default_context(); _local.check_hostname = False; _local.verify_mode = ssl.CERT_NONE

class LoginError(Exception): pass

def log(*a):
    line = time.strftime('%Y-%m-%d %H:%M:%S ') + ' '.join(str(x) for x in a)
    print(line, flush=True)
    try:
        if os.path.exists(LOG) and os.path.getsize(LOG) > 1000000: os.replace(LOG, LOG + '.old')
        with open(LOG, 'a', encoding='utf-8') as f: f.write(line + '\n')
    except OSError: pass

def load():
    c = dict(DEFAULTS)
    if os.path.exists(CFG):
        with open(CFG, encoding='utf-8') as f: c.update(json.load(f))
    return c

def call(url, body=None, token=None, ctx=None, method=None):
    h = {'Content-Type': 'application/json', 'User-Agent': '3dalytus-ryskumas/1'}
    if token: h['Authorization'] = token
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, headers=h, method=method or ('POST' if data else 'GET'))
    with urllib.request.urlopen(r, timeout=12, context=ctx) as f: return json.loads(f.read().decode('utf-8'))

class Player:
    def __init__(self, c): self.c, self.token = c, None
    def _url(self, p): return 'https://%s:16674/terminal/core/v1/%s' % (self.c['player_ip'], p)
    def login(self):
        c = self.c
        if not c['password'] or not c['sn'] or not c['player_ip']: raise LoginError('nera slaptazodzio arba SN - paleiskite: setup')
        j = call(self._url('user/login'), {'sn': c['sn'], 'username': c['username'], 'password': c['password'],
                 'loginType': 2, 'clientId': 1, 'clientName': '3DAlytus'}, ctx=_local)
        self.token = (j.get('data') or {}).get('token') if j.get('code') == 0 else None
        if j.get('code') == 24: raise LoginError('neteisingas grotuvo slaptazodis (kodas 24)')
        if not self.token: raise LoginError('grotuvas neileido: kodas %s %s' % (j.get('code'), j.get('message')))
    def _call(self, body=None):
        for again in (True, False):
            if not self.token: self.login()
            j = call(self._url('brightness'), body, self.token, _local)
            if j.get('code') == 0: return j.get('data') or {}
            self.token = None                      # 18 = no session, 39 = login expired
            if j.get('code') not in (18, 39) or not again: raise RuntimeError('grotuvo klaida %s %s' % (j.get('code'), j.get('message')))
    def get(self): return self._call()
    def set(self, pct):
        pct = max(MIN_PCT, min(MAX_PCT, int(round(pct))))
        self._call({'ratio': pct, 'brightness': int(round(pct * 255 / 100.0)), 'solidity': True})
        return pct

def ratio(d):
    v = d.get('ratio')
    return None if v is None else int(round(float(v)))

def run(c):
    p, last, plan, wait_login = Player(c), None, None, 0
    log('start', c['player_ip'])
    while True:
        st = {'ok': False}
        try:
            try:
                j = call(c['server'] + '/api/kompas/brightness')
                target = int(j['pct']); plan = (time.time(), j.get('next') or [])
            except Exception as e:                 # no internet: follow the last 24 h plan
                h = int((time.time() - plan[0]) // 3600) if plan else 99
                if not plan or h >= len(plan[1]): raise RuntimeError('serveris nepasiekiamas: %s' % str(e)[:80])
                target = int(plan[1][h])
            st['target'] = target
            if time.time() >= wait_login:
                now = ratio(p.get())
                if now is None or abs(now - target) >= 2 or (now != target and target in (MIN_PCT, MAX_PCT)):
                    p.set(target); now = ratio(p.get()); log('nustatyta', target, '% (grotuvas rodo', now, '%)')
                st.update(ok=now is not None and abs(now - target) < 2, pct=now)
                if not st['ok']: st['error'] = 'grotuvas nepriėmė reikšmės'
            else: st['error'] = last
        except LoginError as e:                    # wrong password: do not hammer, the player locks out
            st['error'] = str(e); wait_login = time.time() + 900
        except Exception as e: st['error'] = str(e)[:140]
        if st.get('error') != last: log('klaida:' if st.get('error') else 'veikia', st.get('error') or '')
        last = st.get('error')
        if c['key']:
            try: call(c['server'] + '/api/kompas/brightness', {'k': c['key'], 'brightness': st})
            except Exception: pass
        time.sleep(max(30, int(c['every_sec'])))

def ask_password():
    while True:
        try:                                       # drop stray key presses left in the console
            import msvcrt
            time.sleep(0.5)
            while msvcrt.kbhit(): msvcrt.getwch()
        except ImportError: pass
        pw = getpass.getpass('Irasykite grotuvo (ViPlex) slaptazodi ir spauskite Enter (nerodomas): ')
        if pw: return pw
        print('Nieko neivesta.')

def main():
    cmd, c = (sys.argv[1] if len(sys.argv) > 1 else ''), load()
    if cmd == 'setup':
        if not c['player_ip']: c['player_ip'] = input('Grotuvo adresas (IP): ').strip()
        if not c['sn']: c['sn'] = input('Grotuvo SN: ').strip()
        for left in (2, 1, 0):                     # the player locks logins after 3 wrong tries
            c['password'] = ask_password()
            try: d = Player(c).get(); break
            except LoginError as e:
                print('NETINKA:', e, '- liko bandymu:', left)
                if not left: raise
        with open(CFG, 'w', encoding='utf-8') as f: json.dump(c, f, indent=2)   # saved only when it works
        print('TINKA, issaugota. Ryskumas dabar:', json.dumps(d))
    elif cmd == 'status': print(json.dumps(Player(c).get()))
    elif cmd == 'set' and len(sys.argv) > 2:
        p = Player(c); print('buvo', json.dumps(p.get())); p.set(float(sys.argv[2])); print('dabar', json.dumps(p.get()))
    elif cmd == 'run': run(c)
    else: print(__doc__)

if __name__ == '__main__':
    try: main()
    except (LoginError, RuntimeError, OSError) as e: sys.exit('KLAIDA: %s' % e)
