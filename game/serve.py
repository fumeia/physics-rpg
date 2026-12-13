#!/usr/bin/env python3
"""Serves the game and saves profiles as JSON files, so progress survives cleared cookies and moving to another server.

  python3 serve.py                       # http://127.0.0.1:8123, profiles in ./profiles/<name>.json
  python3 serve.py --port 9000 --host 0.0.0.0   # on a server (set PHYSICS_RPG_TOKEN=secret to require a token)

API: GET /api/ping, GET /api/precache (the game's files with their times, for offline play), GET /api/manifest[?part=desktop] (files with time and size, for the desktop app), GET /api/profiles, GET /api/profile/<name>, PUT /api/profile/<name>  (JSON body),
     GET /api/notify-config, POST /api/remind ("remind me later" through ntfy; only when the server notifications are set up, see deploy/notify-setup.sh).
Names: letters, digits, _ and - (max 40). Writes are atomic and the last 5 versions are kept as backups.
"""
import argparse, datetime, email.utils, glob, gzip, http.server, io, json, mimetypes, os, re, shutil, sys, tempfile, time

for ext, typ in (('.mjs', 'text/javascript'), ('.js', 'text/javascript'), ('.json', 'application/json'), ('.woff2', 'font/woff2'), ('.webmanifest', 'application/manifest+json')):
    mimetypes.add_type(typ, ext)  # older Pythons serve .mjs as octet-stream, which browsers refuse for modules

ROOT = os.path.dirname(os.path.abspath(__file__))
PROFILES = os.environ.get('PHYSICS_RPG_PROFILES', os.path.join(ROOT, 'profiles'))
TOKEN = os.environ.get('PHYSICS_RPG_TOKEN', '')
NAME = re.compile(r'^[A-Za-z0-9_-]{1,40}$')
MAX_BYTES = 4 * 1024 * 1024


def _notify_cfg():  # set by deploy/notify-setup.sh (EnvironmentFile of the service); absent on a plain local run
    topic = os.environ.get('NTFY_TOPIC')
    return {'topic': topic, 'url': os.environ.get('NTFY_URL') or 'https://ntfy.sh', 'token': os.environ.get('NTFY_TOKEN') or None, 'base': os.environ.get('GAME_URL', ''), 'tz': os.environ.get('NOTIFY_TZ') or 'Europe/Zurich'} if topic else None


# ---- "Update now" (Settings in the game): the server process cannot pull itself (the checkout belongs to root), so it drops a request
# file in the data folder; a root systemd path unit (installed by deploy/update.sh) sees it and runs the update, which writes its result back.
DATA = os.environ.get('PHYSICS_RPG_DATA', os.path.dirname(os.path.abspath(PROFILES)))
REQ, STATUS = os.path.join(DATA, 'update-request'), os.path.join(DATA, 'update-status.json')
PULL_UNIT = '/etc/systemd/system/physics-rpg-pull.path'

def _git(*args):
    import subprocess
    try: return subprocess.run(['git', '-c', 'safe.directory=*', '-C', os.path.dirname(ROOT), *args], capture_output=True, text=True, timeout=10).stdout.strip()
    except Exception: return ''

def _update_info():
    st = {}
    try:
        with open(STATUS) as f: st = json.load(f)
    except Exception: pass
    head = _git('log', '-1', '--format=%h|%cI|%s').split('|', 2)
    return {'commit': head[0] or None, 'date': head[1] if len(head) > 1 else None, 'subject': head[2] if len(head) > 2 else None,
            'branch': _git('rev-parse', '--abbrev-ref', 'HEAD') or None, 'pullable': os.path.exists(PULL_UNIT), 'pending': os.path.exists(REQ), 'last': st}

def _version():
    """Newest modification time of the game's files: a cheap fingerprint that changes with every update."""
    newest = 0
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in ('node_modules', 'test', '.git')]
        for f in files:
            try: newest = max(newest, os.stat(os.path.join(base, f)).st_mtime_ns)
            except OSError: pass
    return str(newest)


SKIP_DIRS = ('node_modules', 'test', '.git', 'profiles', 'downloads', '__pycache__')
def _manifest(sub=''):
    """Every file of the game (or of downloads/<sub>) as {path: [mtime, size]}: the desktop app updates its local copy from it."""
    out, top = {}, os.path.join(ROOT, 'downloads', sub) if sub else ROOT
    for base, dirs, files in os.walk(top):
        if not sub: dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in files:
            if f.endswith(('.py', '.pyc', '.sh', '.md', '.zip', '.tmp')) or f.startswith('.'): continue
            fp = os.path.join(base, f)
            try: st = os.stat(fp); out['/' + os.path.relpath(fp, ROOT).replace(os.sep, '/')] = [int(st.st_mtime), st.st_size]
            except OSError: pass
    return out


def _precache():
    out = {}
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in files:
            if f.endswith(('.py', '.pyc', '.sh', '.md', '.zip', '.tmp')) or f.startswith('.'): continue
            fp = os.path.join(base, f)
            try: out['/' + os.path.relpath(fp, ROOT).replace(os.sep, '/')] = int(os.stat(fp).st_mtime)
            except OSError: pass
    return out


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, fmt, *args):  # keep the console quiet for the frequent autosaves
        if '/api/' not in (args[0] if args else ''):
            super().log_message(fmt, *args)

    # static text files go out gzip-compressed when the browser accepts it (JSON, JS and CSS shrink about 5x: the ~6 MB of a first
    # load or a big update become ~1.3 MB); compressed bodies are kept in memory per file and modification time
    _GZ = {}
    _GZ_TYPES = ('.json', '.js', '.mjs', '.css', '.html', '.svg', '.txt', '.webmanifest')

    def send_head(self):
        path = self.translate_path(self.path)
        if (self.command not in ('GET', 'HEAD') or 'gzip' not in self.headers.get('Accept-Encoding', '') or os.path.isdir(path)
                or not path.endswith(self._GZ_TYPES) or not os.path.isfile(path)):
            return super().send_head()
        st = os.stat(path)
        ims = self.headers.get('If-Modified-Since')
        if ims:
            try:
                if int(st.st_mtime) <= int(email.utils.parsedate_to_datetime(ims).timestamp()):
                    self.send_response(304); self.end_headers(); return None
            except Exception: pass
        key = (path, st.st_mtime_ns, st.st_size)
        body = self._GZ.get(key)
        if body is None:
            with open(path, 'rb') as fh: body = gzip.compress(fh.read(), 6)
            for k in [k for k in self._GZ if k[0] == path]: del self._GZ[k]
            self._GZ[key] = body
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(path)); self.send_header('Content-Encoding', 'gzip'); self.send_header('Vary', 'Accept-Encoding')
        self.send_header('Content-Length', str(len(body))); self.send_header('Last-Modified', self.date_time_string(st.st_mtime))
        self.end_headers()
        return io.BytesIO(body)

    def end_headers(self):  # static files: always revalidate, so a game update shows up on the phone right after the next load
        if not self.path.startswith('/api/') and self.command in ('GET', 'HEAD'):
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def _send(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(body)

    def _authorized(self):
        return not TOKEN or self.headers.get('X-Token') == TOKEN

    def _path(self, name):
        return os.path.join(PROFILES, name + '.json')

    def do_GET(self):
        if self.path == '/api/version':  # for the service worker: changes whenever any file of the game changes (git pull, edit)
            return self._send(200, {'version': _version()})
        if self.path in ('/api/manifest', '/api/manifest?part=desktop'):  # the desktop app: game files, or its own code (downloads/desktop/app)
            return self._send(200, {'files': _manifest('desktop/app' if self.path.endswith('desktop') else '')})
        if self.path == '/api/precache':  # for the service worker: every file the game needs offline, with its modification time
            return self._send(200, {'files': _precache()})
        if self.path.startswith('/api/'):
            if not self._authorized(): return self._send(401, {'error': 'token required'})
            if self.path == '/api/ping': return self._send(200, {'ok': True, 'token': bool(TOKEN)})
            if self.path == '/api/update': return self._send(200, _update_info())
            if self.path == '/api/notify-config': return self._send(200, {'configured': bool(_notify_cfg())})
            # for the study-lock phone app: the fully finished runs of a profile (no ticked-off runs), small and cheap to poll
            m = re.match(r'^/api/run-status/([^/?]+)$', self.path)
            if m:
                if not NAME.match(m.group(1)): return self._send(400, {'error': 'bad name'})
                try:
                    with open(self._path(m.group(1))) as fh: d = json.load(fh)
                except FileNotFoundError: return self._send(404, {'error': 'no such profile'})
                runs = ((d.get('state') or {}).get('flags') or {}).get('fullRuns') or []
                return self._send(200, {'fullRuns': [r for r in runs if isinstance(r, dict) and r.get('date') and r.get('at')][-30:], 'now': int(time.time() * 1000)})
            if self.path == '/api/profiles':
                out = []
                for f in sorted(glob.glob(os.path.join(PROFILES, '*.json'))):
                    try:
                        with open(f) as fh: d = json.load(fh)
                        out.append({'name': os.path.basename(f)[:-5], 'updated': d.get('updated', 0), 'xp': d.get('state', {}).get('xp', 0)})
                    except Exception: pass
                return self._send(200, {'profiles': out})
            m = re.match(r'^/api/profile/([^/?]+)$', self.path)
            if m and NAME.match(m.group(1)):
                p = self._path(m.group(1))
                if not os.path.exists(p): return self._send(404, {'error': 'no such profile'})
                with open(p) as fh: return self._send(200, json.load(fh))
            return self._send(400, {'error': 'bad request'})
        return super().do_GET()

    def _remind(self):
        """POST /api/remind {spec: 'quick' | 'open:<id>', what, minutes | at: 'HH:MM'}: ntfy delivers the reminder later (its delay feature, up to 3 days)."""
        cfg = _notify_cfg()
        if not cfg: return self._send(503, {'error': 'notifications are not set up on this server'})
        try:
            sys.path.insert(0, os.path.join(ROOT, '..', 'deploy')); import notify
            n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > 4096: return self._send(413, {'error': 'size'})
            d = json.loads(self.rfile.read(n)); spec = str(d.get('spec', '')); what = str(d.get('what', ''))[:200] or 'Study session'
            if not re.match(r'^(quick|run|open:[A-Za-z0-9_.-]{1,80})$', spec): return self._send(400, {'error': 'bad spec'})
            now = notify.now_in(cfg['tz'])
            if d.get('minutes') is not None:
                minutes = int(d['minutes'])
                if not 1 <= minutes <= 4300: return self._send(400, {'error': 'minutes must be 1 to 4300'})
                when = now + datetime.timedelta(minutes=minutes)
            else:
                hh, mm = map(int, re.match(r'^(\d{1,2}):(\d{2})$', str(d.get('at', ''))).groups())
                when = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
                if when <= now + datetime.timedelta(seconds=30): when += datetime.timedelta(days=1)
        except (ValueError, AttributeError, TypeError, ImportError) as e:
            return self._send(400 if not isinstance(e, ImportError) else 503, {'error': 'bad request' if not isinstance(e, ImportError) else 'notify.py is not installed next to the game'})
        ts = max(int(when.timestamp()), int(time.time()) + 10)
        try: notify.send(notify.snooze_payload(what, spec, cfg['base'], cfg, ts), cfg['topic'], cfg['url'], cfg['token'])
        except Exception as e: return self._send(502, {'error': f'could not reach the notification server: {e}'})
        return self._send(200, {'ok': True, 'at': when.strftime('%H:%M'), 'day': 'today' if when.date() == now.date() else 'tomorrow'})

    def do_PUT(self):
        if self.path == '/api/remind':
            if not self._authorized(): return self._send(401, {'error': 'token required'})
            return self._remind()
        if self.path == '/api/update':  # "Update now": ask the root updater (systemd path unit) to pull the newest version
            if not self._authorized(): return self._send(401, {'error': 'token required'})
            info = _update_info()
            if not info['pullable']: return self._send(200, {**info, 'queued': False})
            try:
                with open(REQ, 'w') as fh: fh.write(str(time.time()))
            except OSError as e: return self._send(500, {'error': f'could not ask for the update: {e}'})
            return self._send(200, {**info, 'queued': True, 'pending': True})
        m = re.match(r'^/api/profile/([^/?]+)$', self.path)
        if not m or not NAME.match(m.group(1)): return self._send(400, {'error': 'bad profile name'})
        if not self._authorized(): return self._send(401, {'error': 'token required'})
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > MAX_BYTES: return self._send(413, {'error': 'size'})
        try:
            data = json.loads(self.rfile.read(n))
            assert isinstance(data, dict) and isinstance(data.get('state'), dict)
        except Exception:
            return self._send(400, {'error': 'invalid json'})
        os.makedirs(PROFILES, exist_ok=True)
        p = self._path(m.group(1))
        if 'base' in data and os.path.exists(p):  # offline-first clients say which server copy their save is based on
            try:
                with open(p) as fh: cur = json.load(fh).get('updated', 0)
            except Exception: cur = None
            if cur is not None and cur != data.get('base') and cur != data.get('updated'):
                return self._send(409, {'error': 'the server copy changed: merge first', 'updated': cur})
        if os.path.exists(p):  # rolling backups
            for i in range(4, 0, -1):
                if os.path.exists(f'{p}.bak{i}'): shutil.move(f'{p}.bak{i}', f'{p}.bak{i + 1}')
            shutil.copy2(p, p + '.bak1')
        fd, tmp = tempfile.mkstemp(dir=PROFILES, suffix='.tmp')
        with os.fdopen(fd, 'w') as fh: json.dump(data, fh)
        os.replace(tmp, p)
        return self._send(200, {'ok': True, 'saved': time.time()})

    do_POST = do_PUT  # navigator.sendBeacon (last save when the tab closes) uses POST


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--host', default='127.0.0.1'); ap.add_argument('--port', type=int, default=8123)
    a = ap.parse_args()
    os.makedirs(PROFILES, exist_ok=True)
    srv = http.server.ThreadingHTTPServer((a.host, a.port), Handler)
    print(f'Physics RPG on http://{a.host}:{a.port}  (profiles saved in {PROFILES})' + ('  [token required]' if TOKEN else ''))
    try: srv.serve_forever()
    except KeyboardInterrupt: print('\nbye')
