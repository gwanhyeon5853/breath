"""Regenerates the phone-frame screenshots in img/app/{ko,en}/ (shown on the landing and about pages).

Run this whenever the app screens change, so the pictures on the intro pages do not go stale.

1) serve the project:   python3 -m http.server 8077            (from the project folder)
2) start Chrome headless with a debugging port (see tools/chrome_cdp.py)
3) run:                 python3 tools/make_app_shots.py [--site http://localhost:8077/index.html] [--port 9333]

It signs up a throw-away demo guest in a clean browser profile, walks the first onboarding screens,
seeds the demo data and saves 13 screens x 2 languages as 1.5x WebP (390x844 CSS px).
Add  --only 11-play,12-learn  to redo just those pictures (the others stay as they are).
Nothing is sent anywhere: the data only exists in that temporary browser profile.
"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chrome_cdp import Chrome

ap = argparse.ArgumentParser()
ap.add_argument('--site', default='http://localhost:8077/index.html')
ap.add_argument('--port', type=int, default=9333)
ap.add_argument('--only', default='', help='comma-separated picture names to (re)make, e.g. 11-play,12-learn; default: all')
ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'app'))
a = ap.parse_args()
SITE, OUT = a.site, os.path.abspath(a.out)
ONLY = [x.strip() for x in a.only.split(',') if x.strip()]
c = Chrome(a.port)
DPR = 1.5
SETTINGS_CARD = 5     # settings: scroll to the 6th card (Privacy & data): download, clear and delete are the point

def snap(lang, name):
    if ONLY and name not in ONLY: return
    c.eval("document.querySelectorAll('#toasts .toast').forEach(t=>t.remove());true")
    c.pump(0.2)
    c.shot('%s/%s/%s.webp' % (OUT, lang, name), fmt='webp', quality=80)

SEED = ("BREATH.store.seedDemo(); const p=BREATH.store.p(); p.vape.color='#FF6A4D'; p.vape.design='pod'; "
        "p.vape.accent='#FFF6E9'; p.vape.name='Puff'; BREATH.store.save(); true")

for lang in ('ko', 'en'):
    os.makedirs('%s/%s' % (OUT, lang), exist_ok=True)
    c.size(390, 844, mobile=True, dpr=DPR)
    c.goto(SITE, 0.4); c.eval("localStorage.clear();localStorage.setItem('breath.lang','%s');true" % lang); c.goto('about:blank', 0.3)
    c.goto(SITE + '#/', 0.6)
    c.eval("BREATH.store.guest(); true")
    # 02 story = first onboarding question, 03 plan = the plan screen after the questions
    c.goto(SITE + '#/onboarding', 1.0)
    snap(lang, '02-story')
    for _ in range(16):
        st = c.eval("(()=>{ if(document.querySelector('.ob-plan')) return 'plan'; if(document.querySelector('.ob-build')) return 'build'; "
                    "const n=document.querySelector('#next'); const o=document.querySelector('.ob-opts .opt'); "
                    "return JSON.stringify({next: !!n && !n.disabled, opt: !!o}) })()")
        if st == 'plan': break
        if st == 'build': c.pump(1.2); continue
        d = json.loads(st)
        if d['opt'] and not d['next']:
            c.eval("document.querySelector('.ob-opts .opt').click(); true"); c.pump(0.7)
        c.eval("(()=>{const n=document.querySelector('#next'); if(n && !n.disabled) n.click(); return true})()"); c.pump(0.7)
    c.pump(3.6)
    snap(lang, '03-plan')
    # the rest uses a seeded demo session
    c.eval(SEED)
    c.goto(SITE + '#/dashboard', 1.4); snap(lang, '01-home')
    c.eval("window.scrollTo(0,1280);true"); c.pump(0.7); snap(lang, '05-today')
    c.goto(SITE + '#/vape', 1.4); snap(lang, '04-vape')
    c.goto(SITE + '#/coach', 1.4); snap(lang, '06-coach')
    c.goto(SITE + '#/checkin', 1.4); snap(lang, '08-checkin')
    c.goto(SITE + '#/journey', 1.4); snap(lang, '09-journey')
    c.goto(SITE + '#/community', 1.4); snap(lang, '10-support')
    c.goto(SITE + '#/play', 1.4); snap(lang, '11-play')
    c.goto(SITE + '#/learn', 1.4); snap(lang, '12-learn')
    c.goto(SITE + '#/settings', 1.4); c.eval("(()=>{const s=document.querySelectorAll('.set')[%d]; if(s) window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 84); return true})()" % SETTINGS_CARD); c.pump(0.7); snap(lang, '13-settings')
    # 07 sos = the breathing exercise, a few seconds in
    c.goto(SITE + '#/sos', 1.2)
    c.eval("document.querySelector('.feel').click(); true"); c.pump(1.0)
    c.eval("document.querySelector('.sup[data-s=breathing]').click(); true"); c.pump(1.0)
    c.eval("document.querySelector('#start').click(); true"); c.pump(2.6)
    snap(lang, '07-sos')
    print(lang, 'errors:', [e for e in c.take_errors() if 'favicon' not in e][:3])
