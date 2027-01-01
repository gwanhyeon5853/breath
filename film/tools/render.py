#!/usr/bin/env python3
"""BREATH film — render film/index.html into an MP4 (1080 x 1920, 30 fps, H.264 + AAC), using a headless Chrome.

  python3 film/tools/render.py all [--lang en]     pictures, sound, MP4 and checks (film/out/BREATH-film.mp4, in English film/out/BREATH-film-en.mp4)
  python3 film/tools/render.py frames [--from N] [--to N] [--jobs 3]
  python3 film/tools/render.py sound
  python3 film/tools/render.py mp4
  python3 film/tools/render.py check
  python3 film/tools/render.py peek 0.4 2.5 7 ... [--sheet film/out/peek.png]     single moments, for a look

--lang en: the English film (texts and app screens in English; the same pictures otherwise, the same sound). Its pictures go to film/out/frames-en/.
--jobs 3: the pictures in three parts at the same time, each in its own Chrome (ports --port, +1, +2), cut where nothing with a history of its own
  (the 3D vape) is on screen.

Options: --dur S (render only the first S seconds), --q 95 (JPEG quality of the pictures), --bitrate 16000000, --port 9341 (Chrome's debugging port),
--only a,b (build only those scenes: quicker, for working on them).
--mix sfx (with sound and mp4): the sound effects only, no bed and no pulse, for when Instagram music goes under the film:
  render.py sound --mix sfx writes film/out/sound-sfx.wav, render.py mp4 --mix sfx makes film/out/BREATH-film-sfx.mp4 from the same pictures.

Nothing here needs installing: Python's standard library, the Chrome that is on the Mac, and tools/chrome_cdp.py. The film page is served by a small
local web server that this script starts (the repository root, no caching). Chrome is started headless with a software WebGL (SwiftShader), so the
3D looks the same on every run.
"""
import base64, functools, http.server, json, os, re, shutil, socket, socketserver, subprocess, sys, threading, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(HERE)
ROOT = os.path.dirname(FILM)
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from chrome_cdp import Chrome  # noqa: E402

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
OUT = os.path.join(FILM, 'out')
LANG = sys.argv[sys.argv.index('--lang') + 1] if '--lang' in sys.argv else 'ko'
LTAIL = '' if LANG == 'ko' else '-' + LANG
FRAMES = os.path.join(OUT, 'frames' + LTAIL)
FRAMES_URL = '/film/out/frames' + LTAIL
PARTS = [6.4, 20.0]                                     # seconds where --jobs cuts the film: the 3D vape is on screen only between them (and, later, from its own start)


def arg(name, default=None, cast=str):
    if name in sys.argv:
        i = sys.argv.index(name)
        return cast(sys.argv[i + 1])
    return default


# ---------- a local web server for the repository ----------
class Quiet(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *a):
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def serve():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    httpd = Server(('127.0.0.1', port), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{port}'


# ---------- Chrome ----------
def chrome(port):
    try:
        urllib.request.urlopen(f'http://127.0.0.1:{port}/json/version', timeout=1).read()
    except Exception:
        prof = os.path.join(OUT, f'chrome-prof-{port}'); os.makedirs(prof, exist_ok=True)
        subprocess.Popen([CHROME, '--headless=new', f'--remote-debugging-port={port}', f'--user-data-dir={prof}', '--remote-allow-origins=*',
                          '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars',
                          '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', 'about:blank'],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                urllib.request.urlopen(f'http://127.0.0.1:{port}/json/version', timeout=1).read(); break
            except Exception:
                time.sleep(0.2)
    c = Chrome(port)
    return c


def evaluate(c, js, timeout=600):
    r = c.call('Runtime.evaluate', {'expression': js, 'returnByValue': True, 'awaitPromise': True}, timeout=timeout)
    if 'exceptionDetails' in r:
        d = r['exceptionDetails']
        raise RuntimeError('JS: ' + (d.get('exception', {}).get('description') or d.get('text', '')))
    return r['result'].get('value')


def errors(c):
    return [e for e in c.take_errors() if 'KHR_parallel' not in e and 'deprecated' not in e.lower() and 'GPU stall' not in e]


def open_film(c, base, extra=''):
    c.size(1080, 1920)
    q = '&'.join(x for x in ['render=1', extra] if x)
    c.goto(f'{base}/film/index.html?{q}', 0.5)
    for _ in range(600):
        info = c.eval('window.FILM_READY || null')
        if info:
            return info
        c.pump(0.1)
    raise RuntimeError('the film page never got ready: ' + '; '.join(errors(c)))


def film_query():
    parts = []
    dur = arg('--dur')
    if dur:
        parts.append('dur=' + dur)
    only = arg('--only')
    if only:
        parts.append('only=' + only)
    if LANG != 'ko':
        parts.append('lang=' + LANG)
    return '&'.join(parts)


# ---------- the pictures ----------
def frames(c, base):
    info = open_film(c, base, film_query())
    n = info['frames']
    a = arg('--from', 0, int); b = min(arg('--to', n, int), n); q = arg('--q', 95, int)
    os.makedirs(FRAMES, exist_ok=True)
    if a == 0 and '--keep' not in sys.argv:
        clear_frames()
    for f in os.listdir(FRAMES):                            # the pictures this run makes again (a frame may have had another number of sub-pictures before)
        if f.endswith('.jpg') and f[0] == 'f' and a <= int(f[1:6]) < b:
            os.remove(os.path.join(FRAMES, f))
    subs = {}
    t0 = time.time()
    mid = f'FILM.scenes.some(s => s.stateful && {a} / FILM.FPS > s.start - s.pre && {a} / FILM.FPS < s.end + s.post - 1e-6)'
    if a > 0 and evaluate(c, mid):                          # starting in the middle of something with a history of its own (the 3D): FILM.go steps through it first
        evaluate(c, f'FILM.go({a - 1} / FILM.FPS)', timeout=900)
    for i in range(a, b):
        k = evaluate(c, f'FILM.subsAt ? FILM.subsAt({i}) : 1') or 1
        if k > 1:
            subs[i] = k
            for j in range(k):
                evaluate(c, f'FILM.sub({i}, {j}, {k})')
                r = c.call('Page.captureScreenshot', {'format': 'jpeg', 'quality': q}, timeout=120)
                open(os.path.join(FRAMES, f'f{i:05d}_{j}.jpg'), 'wb').write(base64.b64decode(r['data']))
        else:
            evaluate(c, f'FILM.frame({i})')
            r = c.call('Page.captureScreenshot', {'format': 'jpeg', 'quality': q}, timeout=120)
            open(os.path.join(FRAMES, f'f{i:05d}.jpg'), 'wb').write(base64.b64decode(r['data']))
        if i % 30 == 0 or i == b - 1:
            el = time.time() - t0; done = i - a + 1
            print(f'  frame {i + 1}/{n}  {el:.0f}s  ({el / done:.2f}s a frame)', flush=True)
    json.dump(info, open(os.path.join(FRAMES, 'info.json'), 'w'))
    e = errors(c)
    if e:
        print('  page errors:', *e[:12], sep='\n    ')
    return info


def clear_frames():
    if os.path.isdir(FRAMES):
        for f in os.listdir(FRAMES):
            if f.endswith('.jpg'):
                os.remove(os.path.join(FRAMES, f))


def frames_parts(jobs):
    """the pictures in parts, each in its own render.py with its own Chrome, all at the same time"""
    clear_frames()
    port = arg('--port', 9341, int); dur = float(arg('--dur', 1e9)); cuts = [0] + [int(round(t * 30)) for t in PARTS if t < dur][:jobs - 1] + [10 ** 6]
    keep = [x for i, x in enumerate(sys.argv[2:], 2) if x not in ('--jobs', '--port', '--keep', '--from', '--to') and sys.argv[i - 1] not in ('--jobs', '--port', '--from', '--to')]
    ps = [(a, subprocess.Popen([sys.executable, os.path.abspath(__file__), 'frames', '--from', str(a), '--to', str(b), '--keep', '--port', str(port + k)] + keep,
                               stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)) for k, (a, b) in enumerate(zip(cuts, cuts[1:]))]
    bad = 0
    for a, p in ps:
        out = p.communicate()[0]; lines = [x for x in out.splitlines() if x.strip()]
        print(f'  from frame {a}:', lines[-2].strip() if len(lines) > 1 else '', *[x for x in lines if 'rror' in x or 'Traceback' in x], flush=True)
        bad += p.returncode != 0
    if bad:
        raise SystemExit('some pictures failed')


def write_subs():
    """how many pictures each frame has (motion blur), read from the files themselves: subs.json, for the encoder and the check"""
    subs = {}
    for f in os.listdir(FRAMES):
        m = re.fullmatch(r'f(\d{5})_(\d+)\.jpg', f)          # (nothing else: a synced folder may hold copies named "f00012_3 2.jpg")
        if m:
            subs[int(m[1])] = max(subs.get(int(m[1]), 0), int(m[2]) + 1)
    json.dump({str(k): subs[k] for k in sorted(subs)}, open(os.path.join(FRAMES, 'subs.json'), 'w'))
    return subs


# ---------- the sound ----------
def mix_name():
    """--mix full (the default: the bed, the pulse and every sound effect) or --mix sfx (the sound effects only, for Instagram music)"""
    m = arg('--mix', 'full')
    if m not in ('full', 'sfx'):
        raise SystemExit('--mix is full or sfx')
    return m


def sound_paths(m):
    suffix = '' if m == 'full' else '-' + m                # (the sound is the same in every language)
    return os.path.join(OUT, f'sound{suffix}.wav'), os.path.join(OUT, f'sound{suffix}.json'), os.path.join(OUT, f'BREATH-film{LTAIL}{suffix}.mp4')


def sound(c, base):
    m = mix_name()
    wav_path, json_path, _ = sound_paths(m)
    info = open_film(c, base, film_query())
    r = evaluate(c, 'FILMSOUND.render(%s).then(r => r)' % json.dumps({'mix': m}), timeout=900)
    if not r:
        raise RuntimeError('no sound')
    parts = []
    for i in range(r['parts']):
        parts.append(base64.b64decode(evaluate(c, f'FILMSOUND.part({i})')))
    os.makedirs(OUT, exist_ok=True)
    open(wav_path, 'wb').write(b''.join(parts))
    json.dump(r, open(json_path, 'w'), ensure_ascii=False, indent=1)
    voices = ', '.join(f'{k} {v}' for k, v in sorted(r.get('voices', {}).items()))
    print(f"  sound ({m}): {os.path.relpath(wav_path, ROOT)}  {r['secs']:.2f}s, {r['lufs']} LUFS, peak {r['peakDb']} dBFS, true peak {r['truePeakDb']} dBTP, "
          f"{r['cues']} cues")
    print(f"    voices: {voices}")
    print(f"    first pass {r['firstPass']} LUFS, gain {r['gainDb']:+} dB, glue up to {r['glueGR']} dB, limiter up to {r['limiterGR']} dB ({r.get('limiterOver1dB', 0)} s over 1 dB, {r.get('limiterOver3dB', 0)} s over 3 dB), safety on the sum up to {r.get('masterGR', 0)} dB")
    print('    loudest (momentary):', ', '.join(f"{x['t']}s {x['l']}" for x in r.get('loudest', [])[:5]))
    e = errors(c)
    if e:
        print('  page errors:', *e[:12], sep='\n    ')
    return r


# ---------- the MP4 ----------
def mp4(c, base):
    info = json.load(open(os.path.join(FRAMES, 'info.json')))
    subs = write_subs()
    lost = [i for i in range(info['frames']) if not os.path.exists(os.path.join(FRAMES, f'f{i:05d}.jpg' if i not in subs else f'f{i:05d}_{subs[i] - 1}.jpg'))]
    if lost:
        raise SystemExit(f'no picture for frames {lost[:10]} ({len(lost)} in all): run "render.py frames" first')
    m = mix_name()                                          # --mix sfx: the same pictures with the sound effects only
    wav_path, _, path = sound_paths(m)
    c.goto(f'{base}/film/tools/encode.html', 0.6)
    delay = evaluate(c, 'ENC.priming ? ENC.priming() : 0', timeout=120) or 0
    have_sound = os.path.exists(wav_path)
    if m != 'full' and not have_sound:
        raise SystemExit(f'no {os.path.relpath(wav_path, ROOT)}: run "render.py sound --mix {m}" first')
    job = {
        'width': info['w'], 'height': info['h'], 'fps': info['fps'], 'frames': info['frames'], 'timescale': info['fps'] * 1000,
        'frameUrl': FRAMES_URL + '/f%05d%d.jpg', 'subsAt': {str(k): v for k, v in subs.items()},
        'soundUrl': '/film/out/' + os.path.basename(wav_path) if have_sound else None, 'audioDelay': delay,
        'bitrate': arg('--bitrate', 16000000, int), 'codec': arg('--codec', 'avc1.640028'), 'keyEvery': 60,
    }
    c.eval('window.__r = null; window.__e = null; ENC.run(%s).then(r => { window.__r = r; }, e => { window.__e = String(e && e.stack || e); }); 1' % json.dumps(job))
    t0 = time.time(); last = ''
    while True:
        c.pump(1.0)
        st = c.eval('JSON.stringify([ENC.state, window.__r, window.__e])')
        s, r, e = json.loads(st)
        if e:
            raise RuntimeError('encoder: ' + e)
        line = f"  {s['phase']} {s['done']}/{s['total']}"
        if line != last and (time.time() - t0 > 0):
            print(line, f'{time.time() - t0:.0f}s', flush=True); last = line
        if r:
            break
    size = r['bytes']; step = 4 * 1024 * 1024; out = bytearray()
    for i in range((size + step - 1) // step):
        out += base64.b64decode(evaluate(c, f'ENC.part({i}, {step})'))
    open(path, 'wb').write(out)
    r['audioDelay'] = delay
    print('  mp4:', path, f'{len(out) / 1e6:.1f} MB', json.dumps({k: r[k] for k in r if k != 'bytes'}))
    e = errors(c)
    if e:
        print('  page errors:', *e[:12], sep='\n    ')
    return path


# ---------- checks ----------
def check(c, base):
    path = os.path.join(OUT, f'BREATH-film{LTAIL}.mp4')
    info = json.load(open(os.path.join(FRAMES, 'info.json')))
    c.goto(f'{base}/film/tools/check.html', 0.6)
    r = evaluate(c, 'CHECK.run(%s)' % json.dumps({'src': f'/film/out/BREATH-film{LTAIL}.mp4', 'frames': info['frames'], 'fps': info['fps'], 'frameUrl': FRAMES_URL + '/f%05d.jpg',
                                                  'subsUrl': FRAMES_URL + '/subs.json', 'cues': arg('--cues', 1, int)}), timeout=900)
    print('  in Chrome:', json.dumps(r, ensure_ascii=False))
    for cmd in (['afinfo', path], ['mdls', '-name', 'kMDItemDurationSeconds', '-name', 'kMDItemPixelWidth', '-name', 'kMDItemPixelHeight', '-name', 'kMDItemCodecs', path]):
        if shutil.which(cmd[0]):
            try:
                o = subprocess.run(cmd, capture_output=True, text=True, timeout=60).stdout.strip()
                print(f'  {cmd[0]}:', ' | '.join(x.strip() for x in o.splitlines() if x.strip())[:900])
            except Exception as ex:
                print(f'  {cmd[0]} failed:', ex)
    if shutil.which('qlmanage'):
        th = os.path.join(OUT, 'thumb')
        os.makedirs(th, exist_ok=True)
        subprocess.run(['qlmanage', '-t', '-s', '540', '-o', th, path], capture_output=True, timeout=60)
        print('  macOS thumbnail:', ', '.join(os.listdir(th)) or 'none')
    e = errors(c)
    if e:
        print('  page errors:', *e[:12], sep='\n    ')
    return r


# ---------- single moments, for a look ----------
def peek(c, base, times):
    """single moments: the page is opened once at the earliest moment and then goes on to each later one (FILM.go), so scenes with a 3D vape
    are stepped through once, not once per moment"""
    pdir = os.path.join(OUT, 'peek-%d' % arg('--port', 9341, int))
    os.makedirs(pdir, exist_ok=True)
    shots = []
    times = sorted(set(float(t) for t in times))
    c.size(1080, 1920)
    extra = film_query()
    c.goto(f'{base}/film/index.html?raw=1&t={times[0]}' + ('&' + extra if extra else ''), 0.3)
    for _ in range(1800):
        if c.eval('window.FILM_READY || null'):
            break
        c.pump(0.1)
    for k, t in enumerate(times):
        if k:
            evaluate(c, f'FILM.go({t})', timeout=900)
        p = os.path.join(pdir, f't{t:06.2f}.jpg')
        r = c.call('Page.captureScreenshot', {'format': 'jpeg', 'quality': 88}, timeout=120)
        open(p, 'wb').write(base64.b64decode(r['data'])); shots.append(p)
    sheet = arg('--sheet')
    if sheet:
        cols = arg('--cols', min(6, len(shots)), int)
        rel = os.path.relpath(pdir, ROOT)
        cells = ''.join(f'<figure><img src="/{rel}/{os.path.basename(s)}?{time.time()}"><figcaption>{os.path.basename(s)[1:-4]} s</figcaption></figure>' for s in shots)
        html = ('<!doctype html><meta charset=utf-8><style>body{margin:0;background:#777;font:600 22px system-ui}.g{display:grid;grid-template-columns:repeat(%d,1fr);gap:8px;padding:8px}'
                'figure{margin:0}img{width:100%%;display:block}figcaption{color:#fff;padding:4px 2px}</style><div class=g>%s</div>') % (cols, cells)
        open(os.path.join(pdir, 'sheet.html'), 'w').write(html)
        w = cols * 300
        c.size(w, 800)
        c.goto(f'{base}/{rel}/sheet.html', 1.2)
        h = c.eval('document.body.scrollHeight'); c.size(w, h); c.pump(0.5)
        c.shot(sheet)
        print('  sheet:', sheet)
    e = errors(c)
    if e:
        print('  page errors:', *e[:12], sep='\n    ')
    return shots


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    jobs = arg('--jobs', 1, int)
    if jobs > 1 and what in ('frames', 'all') and '--from' not in sys.argv:
        t0 = time.time(); print('pictures'); frames_parts(jobs); print(f'  {time.time() - t0:.0f}s', flush=True)
        if what == 'frames':
            return
    base = serve()
    c = chrome(arg('--port', 9341, int))
    t0 = time.time()
    if what in ('frames', 'all') and not (jobs > 1 and '--from' not in sys.argv):
        print('pictures'); frames(c, base)
    if what in ('sound', 'all'):
        print('sound'); sound(c, base)
    if what in ('mp4', 'all'):
        print('mp4'); mp4(c, base)
    if what in ('check', 'all'):
        print('check'); check(c, base)
    if what == 'peek':
        times = [x for i, x in enumerate(sys.argv[2:], 2) if not x.startswith('--') and not sys.argv[i - 1].startswith('--')]
        peek(c, base, times)
    print(f'done in {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
