# -*- coding: utf-8 -*-
"""Give every style and script the pages load a fresh version mark (?v=...), so a plain refresh shows the newest files.

Why: the host tells browsers to keep files for up to 10 minutes. A refresh fetches the page again but keeps the old
scripts and styles it remembers, so a change could stay invisible (or the new page could run with old scripts).
With a new mark the browser sees new addresses and fetches them.

Run before each commit that changes something people see:  python3 tools/stamp.py
"""
import io, os, re, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['index.html', 'about/index.html']
STAMP = time.strftime('%Y%m%d%H%M')
REF = re.compile(r'((?:src|href)=")((?:\.\./)?(?:js|css|fonts)/[^"?#]+\.(?:js|css))(?:\?v=[0-9A-Za-z]*)?(")')

for page in PAGES:
    path = os.path.join(ROOT, page)
    with io.open(path, encoding='utf-8') as f:
        text = f.read()
    new, n = REF.subn(lambda m: m.group(1) + m.group(2) + '?v=' + STAMP + m.group(3), text)
    if new != text:
        with io.open(path, 'w', encoding='utf-8') as f:
            f.write(new)
    print('%s: %d files marked v=%s' % (page, n, STAMP))
