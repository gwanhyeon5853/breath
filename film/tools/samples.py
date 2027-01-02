#!/usr/bin/env python3
"""BREATH film — make film/samples/ from downloaded recordings (film/samples/SOURCES.md says from where, and under which licence).

  python3 -I film/tools/samples.py <folder with the recordings> [--used film/out/used.json]

<folder> has one folder for each instrument (knight, cello-sus, viola-sus, violin-sus, cello-pizz, bass-pizz, harp, marimba, vibes) and the
everyday sounds (film/samples/foley.json names them). Each recording is cut to what the film needs (from just before the note, as long as its
longest use), brought to one level and written as AAC (film/samples/*.m4a, with film/samples/index.json). Only length and level are changed.
--used: the list that "render.py sound" writes (film/out/used.json): only the recordings the score plays are kept, as long as they are played.
"""
import array, ctypes, glob, json, math, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(os.path.dirname(HERE), 'samples')
ACC = ctypes.CDLL('/System/Library/Frameworks/Accelerate.framework/Accelerate')
ACC.vDSP_svesq.argtypes = [ctypes.c_void_p, ctypes.c_long, ctypes.POINTER(ctypes.c_float), ctypes.c_ulong]
ACC.vDSP_maxmgv.argtypes = [ctypes.c_void_p, ctypes.c_long, ctypes.POINTER(ctypes.c_float), ctypes.c_ulong]

# instrument: folder, pattern (note, octave, layer), what to add to the octave in the file name (some libraries call middle C "C3"), held notes?, seconds
INST = {
    'piano':   ('knight', r'Player_vl(?P<layer>[12])_rr1_(?P<note>[A-G]s?)(?P<oct>\d)\.wav', 1, False, 7.0),
    'cello':   ('cello-sus', r'susvib_(?P<note>[A-G]s?)(?P<oct>\d)_v1_1\.wav', 1, True, 6.5),
    'viola':   ('viola-sus', r'ViolaEns_susvib_(?P<note>[A-G]s?)(?P<oct>\d)_v1_1\.wav', 1, True, 6.5),
    'violin':  ('violin-sus', r'VlnEns_susVib_(?P<note>[A-G]s?)(?P<oct>\d)_v1\.wav', 1, True, 6.5),
    'pizz':    ('cello-pizz', r'pizzT_(?P<note>[A-G]s?)(?P<oct>\d)_v1_RR1\.wav', 1, False, 2.6),
    'bass':    ('bass-pizz', r'BKCtbss_Pizz_(?P<note>[A-G]s?)(?P<oct>[01])_v1_rr2\.wav', 1, False, 2.6),
    'harp':    ('harp', r'KSHarp_(?P<note>[A-G]s?)(?P<oct>\d)_mf\d\.wav', 0, False, 4.0),
    'marimba': ('marimba', r'Marimba_hit_Outrigger_(?P<note>[A-G]s?)(?P<oct>[1-5])_soft_01\.wav', 1, False, 3.0),
    'vibes':   ('vibes', r'Vibes_soft_(?P<note>[A-G]s?)(?P<oct>[3-5])_v1_rr\d_Main\.wav', 1, False, 4.5),
}
CENTS = {'harp': -11}                                       # measured: the harp was tuned 11 cents low (the piano keeps its own natural stretch)
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
LEVEL = -20.0                                               # dB: every recording's level (the first 0.4 s of a struck note, the middle of a held one)


def load(path):
    with tempfile.TemporaryDirectory() as d:
        o = os.path.join(d, 'a.wav'); subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEF32', path, o], check=True, capture_output=True)
        b = open(o, 'rb').read()
    p = 12; rate = ch = None
    while p + 8 <= len(b):
        i, n = b[p:p + 4], int.from_bytes(b[p + 4:p + 8], 'little')
        if i == b'fmt ':
            ch = int.from_bytes(b[p + 10:p + 12], 'little'); rate = int.from_bytes(b[p + 12:p + 16], 'little')
        if i == b'data':
            d = array.array('f'); n = min(n, len(b) - p - 8); d.frombytes(b[p + 8:p + 8 + n - n % (4 * ch)]); break
        p += 8 + n + (n & 1)
    return rate, [d[c::ch] for c in range(ch)]


def energy(a, i, j):
    j = min(j, len(a)); f = ctypes.c_float()
    if j <= i: return 0.0
    ACC.vDSP_svesq(a.buffer_info()[0] + 4 * i, 1, ctypes.byref(f), j - i); return f.value / (j - i)


def peak(a, i, j):
    j = min(j, len(a)); f = ctypes.c_float()
    if j <= i: return 0.0
    ACC.vDSP_maxmgv(a.buffer_info()[0] + 4 * i, 1, ctypes.byref(f), j - i); return f.value


def rms(chs, i, j): return math.sqrt(sum(energy(c, i, j) for c in chs) / len(chs))
def db(x): return 20 * math.log10(max(1e-9, x))


def start(chs, rate, held):
    if not held:                                            # 2 ms steps: where the level first comes within 30 dB of the loudest moment
        w = int(rate * 0.002); e = [rms(chs, k * w, (k + 1) * w) for k in range(len(chs[0]) // w)]; m = max(e)
        return next(k for k, v in enumerate(e) if v > m * 10 ** (-30 / 20)) * w
    w = int(rate * 0.05); e = [rms(chs, k * w, (k + 1) * w) for k in range(len(chs[0]) // w)]; mid = sorted(e[30:100])[35]
    return next(k for k, v in enumerate(e) if v > mid * 10 ** (-9 / 20)) * w   # a held note: the bow is already moving, 9 dB under its full sound


def write(path, chs, rate, a, n, gain, fade):
    lead = int(rate * 0.012); a0 = max(0, a - lead); n = min(n + lead, len(chs[0]) - a0); f = int(rate * fade); up = int(rate * 0.003)
    pcm = array.array('h', bytes(2 * n * len(chs)))
    for k, c in enumerate(chs):
        v = [x * gain * 32767 for x in c[a0:a0 + n]]
        for i in range(min(up, n)): v[i] *= i / up
        for i in range(min(f, n)): v[n - 1 - i] *= i / f
        pcm[k::len(chs)] = array.array('h', [max(-32767, min(32767, int(round(x)))) for x in v])
    b = pcm.tobytes(); c = len(chs)
    H = lambda x, s: int(x).to_bytes(s, 'little')
    with tempfile.TemporaryDirectory() as d:
        o = os.path.join(d, 'a.wav')
        open(o, 'wb').write(b'RIFF' + H(36 + len(b), 4) + b'WAVEfmt ' + H(16, 4) + H(1, 2) + H(c, 2) + H(rate, 4) + H(rate * 2 * c, 4) + H(2 * c, 2) + H(16, 2) + b'data' + H(len(b), 4) + b)
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', str(80000 * c), '-q', '127', '-s', '0', o, path], check=True, capture_output=True)
    return n / rate


def one(job):
    name, path, midi, layer, held, secs, file = job
    rate, chs = load(path); a = start(chs, rate, held)
    lv = db(rms(chs, a + int(rate * 1.2), a + int(rate * 4)) if held else rms(chs, a, a + int(rate * 0.4)))
    pk = db(max(peak(c, a, a + int(rate * secs)) for c in chs)); g = min(LEVEL - lv, -1.0 - pk)
    s = write(os.path.join(OUT, file), chs, rate, a, int(rate * secs), 10 ** (g / 20), 0.25)
    return name, {'file': file, 'midi': midi, 'layer': layer, 'cents': CENTS.get(name, 0), 'trim': round(LEVEL - lv - g, 2), 'seconds': round(s, 2)}


def foley(folder):
    """the everyday sounds: film/samples/foley.json says which recording, from which second, how long"""
    L = json.load(open(os.path.join(OUT, 'foley.json'))); out = {}
    for name, f in L.items():
        rate, chs = load(os.path.join(folder, f['from'])); a = int(f['at'] * rate); n = int(f['seconds'] * rate)
        pk = db(max(peak(c, a, a + n) for c in chs)); file = f'real-{name}.m4a'
        s = write(os.path.join(OUT, file), chs, rate, a, n, 10 ** ((-3.0 - pk) / 20), f.get('fade', 0.06))
        out[name] = {'file': file, 'trim': 0, 'seconds': round(s, 2), 'hit': f.get('hit', 0)}
    return out


def main():
    folder = sys.argv[1]; used = json.load(open(sys.argv[sys.argv.index('--used') + 1])) if '--used' in sys.argv else None
    os.makedirs(OUT, exist_ok=True); jobs = []
    for name, (d, pat, add, held, secs) in INST.items():
        for p in sorted(glob.glob(os.path.join(folder, d, '*'))):
            m = re.fullmatch(pat, os.path.basename(p))
            if not m: continue
            layer = int(m.groupdict().get('layer') or 1); note = m['note']; midi = STEP[note[0]] + note.endswith('s') + 12 * (int(m['oct']) + add + 1)
            if name == 'piano' and not 34 <= midi <= 92: continue
            file = f"{name}{layer if name == 'piano' else ''}-{midi}.m4a"
            if used is not None:
                if file not in used: continue
                jobs.append((name, p, midi, layer, held, min(secs, used[file] + 0.3), file))
            else: jobs.append((name, p, midi, layer, held, secs, file))
    for f in glob.glob(os.path.join(OUT, '*.m4a')): os.remove(f)
    index = {'instruments': {k: [] for k in INST}, 'real': {}}
    with ThreadPoolExecutor(6) as ex:
        for name, r in ex.map(one, jobs): index['instruments'][name].append(r)
    if os.path.exists(os.path.join(OUT, 'foley.json')): index['real'] = foley(folder)
    json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'), indent=0)
    n = glob.glob(os.path.join(OUT, '*.m4a'))
    print(len(n), 'recordings,', round(sum(os.path.getsize(f) for f in n) / 1e6, 1), 'MB;', {k: len(v) for k, v in index['instruments'].items()}, list(index['real']))


if __name__ == '__main__': main()
