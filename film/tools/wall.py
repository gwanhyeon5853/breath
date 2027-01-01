#!/usr/bin/env python3
"""BREATH film — bake the stills of the My Vape part into film/shots/wall/ (about two minutes; that folder is not in git).

  python3 film/tools/wall.py                     all 78: the 7 types, the 17 patterns, the 54 flavours, and meta.json (where each vape's middle and feet are)
  python3 film/tools/wall.py type_tube pat_dots  only these (the others and their entries in meta.json stay)

Run it again when the 3D vape (film/vape3d-film.js), the fruit (js/fruit3d.js) or the app's lists (js/vape-art.js) change. --port 9341: Chrome's debugging port.
"""
import base64, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R  # noqa: E402

WALL = os.path.join(R.FILM, 'shots', 'wall')


def main():
    only = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and not sys.argv[i - 1].startswith('--')]
    base = R.serve(); c = R.chrome(R.arg('--port', 9341, int)); c.size(1600, 1200)
    c.goto(f'{base}/film/tools/wall.html', 0.5)
    for _ in range(300):
        if c.eval('window.WALL_READY || null'):
            break
        c.pump(0.1)
    names = R.evaluate(c, 'WALL.bake(%s).then(o => Object.keys(o))' % (json.dumps(only) if only else 'null'), timeout=900)
    os.makedirs(WALL, exist_ok=True); path = os.path.join(WALL, 'meta.json')
    meta = json.load(open(path)) if only and os.path.exists(path) else {}
    for n in names:
        o = R.evaluate(c, f'WALL.out[{json.dumps(n)}]')
        open(os.path.join(WALL, n + '.png'), 'wb').write(base64.b64decode(o.pop('url').split(',', 1)[1])); meta[n] = o
    json.dump(meta, open(path, 'w'), indent=0)
    print(f'{len(names)} stills in {os.path.relpath(WALL, R.ROOT)}'); e = R.errors(c)
    if e:
        print('  page errors:', *e[:12], sep='\n    ')


if __name__ == '__main__':
    main()
