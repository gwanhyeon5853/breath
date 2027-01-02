#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""BREATH film — the real app being used, recorded picture by picture (30 a second) from this repository's app in a headless Chrome.

  python3 film/tools/record.py [--lang ko|en] [take ...]        → film/shots/rec/<lang>/<take>/f0000.jpg …, and film/shots/rec/<lang>/<take>.json
  … --stills                                                    only the first, the middle and the last picture of each take (for a look)
  … --jobs 4                                                    the takes shared out over four Chromes at the same time

A take is a short scene: open a page, touch something, let it run. While a take is recorded the app's own clock stands still and is moved on by 1/30 s for every
picture (timers, requestAnimationFrame, the date, and every CSS transition and animation), so its movements are complete and smooth however long a picture takes.
The app's files are only read. The records are the demo's (day 18 of 30, HP 127 / 300) with the character of the film; the calendar stands on 19 January 2027,
so that the eighteen days fill it. The touches (frame, x, y in the app's points) go into the json: the film draws the finger itself (film/screen.js).
"""
import base64, json, os, shutil, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render  # noqa: E402  (the local server and Chrome helpers)

LANG = render.arg('--lang', 'ko')
OUT = os.path.join(render.FILM, 'shots', 'rec', LANG)
NOW = '2027-01-19T21:10:00+09:00'
W, H, DPR = 360, 780, 3
HERO = {'name': 'Puff', 'design': 'boxmod', 'color': '#FFB3D9', 'color2': '#B779F2', 'accent': '#E3B13C', 'pattern': 'none', 'flavor': 'grape', 'ice': False}   # = PARTS.HERO (film/parts.js)
TODAY = ['m-water', 'm-stretch', 'u-tea', 'u-ground', 'a-hands', 'e-checkin']      # six of the app's own ideas for a day (js/routine.js)
KO = LANG == 'ko'

# ---------- the app's clock, in our hands ----------
CLOCK = r"""
(() => {
  const RD = Date, rnow = performance.now.bind(performance), rraf = requestAnimationFrame.bind(window), rst = setTimeout.bind(window);
  const D0 = RD.parse('%s'); let vt = 0, live = true, last = rnow(), ids = 0, timers = [], rafs = new Map(), seed = 20270119;
  performance.now = () => vt;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(D0 + vt); } static now() { return D0 + vt; } }
  FD.UTC = RD.UTC; FD.parse = RD.parse; window.Date = FD;
  window.setTimeout = (fn, ms, ...a) => { const id = ++ids; if (typeof fn === 'function') timers.push({ id, at: vt + Math.max(0, +ms || 0), fn, a, every: 0 }); return id; };
  window.setInterval = (fn, ms, ...a) => { const id = ++ids, every = Math.max(1, +ms || 1); if (typeof fn === 'function') timers.push({ id, at: vt + every, fn, a, every }); return id; };
  window.clearTimeout = window.clearInterval = (id) => { timers = timers.filter((t) => t.id !== id); };
  window.requestAnimationFrame = (cb) => { const id = ++ids; rafs.set(id, cb); return id; }; window.cancelAnimationFrame = (id) => { rafs.delete(id); };
  Math.random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  const micro = () => new Promise((r) => rst(r, 0)), paint = () => new Promise((r) => rraf(() => rraf(r)));
  const due = (target) => { let d = null; for (const t of timers) if (t.at <= target && (!d || t.at < d.at || (t.at === d.at && t.id < d.id))) d = t; return d; };
  const fire = (t) => { vt = Math.max(vt, t.at); if (t.every) t.at += t.every; else timers = timers.filter((x) => x !== t); try { t.fn(...t.a); } catch (e) { console.error(e); } };
  const flush = () => { const c = Array.from(rafs.values()); rafs = new Map(); for (const f of c) { try { f(vt); } catch (e) { console.error(e); } } };
  /* every transition and animation follows our clock while a take runs */
  const A = new Map();
  function anims(first) {
    for (const a of document.getAnimations()) { if (A.has(a) || a.playState === 'finished' || a.playState === 'idle') continue; A.set(a, { t0: vt, c0: first ? +a.currentTime || 0 : 0 }); a.pause(); }
    for (const [a, s] of A) {
      if (a.playState === 'idle' || !a.effect) { A.delete(a); continue; }
      const now = s.c0 + (vt - s.t0) * (a.playbackRate || 1), end = a.effect.getComputedTiming().endTime;
      if (now >= end) { A.delete(a); try { a.finish(); } catch (e) { /* endless */ } } else a.currentTime = now;
    }
  }
  /* between the takes time runs as it does on a phone */
  const loop = () => { const n = rnow(); if (live) { const target = vt + Math.min(100, n - last); for (let k = 0; k < 500; k++) { const t = due(target); if (!t) break; fire(t); } vt = Math.max(vt, target); flush(); } last = n; rraf(loop); };
  rraf(loop);
  window.REC = {
    hold() { live = false; anims(true); },
    go() { for (const a of A.keys()) { try { a.play(); } catch (e) { /* gone */ } } A.clear(); last = rnow(); live = true; },
    async step(ms) { const target = vt + ms; for (let k = 0; k < 2000; k++) { const t = due(target); if (!t) break; fire(t); await micro(); } vt = target; flush(); anims(); await micro(); anims(); await paint(); return vt; },
  };
  const sit = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (o) { return sit.call(this, o && typeof o === 'object' ? Object.assign({}, o, { behavior: 'instant' }) : o); };
  try { localStorage.setItem('breath.lang', '%s'); localStorage.setItem('breath.theme', 'light'); } catch (e) { /* no storage yet */ }
})();
"""

# ---------- typing Korean as a phone does: a syllable grows from its letters ----------
CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'


def keys(text):
    """every state the text goes through while it is typed"""
    out, done = [], ''
    for ch in text:
        n = ord(ch) - 0xAC00
        if 0 <= n < 11172:
            out.append(done + CHO[n // 588]); mid = chr(0xAC00 + n - n % 28); out.append(done + mid)
            if mid != ch:
                out.append(done + ch)
        else:
            out.append(done + ch)
        done += ch
    return out


class Take:
    def __init__(self, c, name, stills):
        self.c, self.name, self.stills = c, name, stills
        self.n = 0; self.touches = []; self.marks = {}; self.dir = os.path.join(OUT, name)
        shutil.rmtree(self.dir, ignore_errors=True); os.makedirs(self.dir)
        self.last = None

    def js(self, s):
        return render.evaluate(self.c, s, timeout=60)

    def shoot(self):
        r = self.c.call('Page.captureScreenshot', {'format': 'jpeg', 'quality': 90}, timeout=60)
        open(os.path.join(self.dir, f'f{self.n:04d}.jpg'), 'wb').write(base64.b64decode(r['data']))

    def run(self, frames):
        """so many pictures, 1/30 s apart"""
        for _ in range(frames):
            self.js('REC.step(1000/30)')
            if not self.stills:
                self.shoot()
            self.n += 1

    def skip(self, ms):
        """time goes on without pictures"""
        self.js('(async()=>{let m=%d;while(m>0){await REC.step(Math.min(50,m));m-=50}})()' % ms)

    def mark(self, name):
        self.marks[name] = self.n
        if self.stills:
            self.shoot()

    def at(self, sel):
        r = self.js("(()=>{const e=document.querySelector(%s);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()" % json.dumps(sel))
        if not r:
            raise RuntimeError(f'{self.name}: nothing at {sel}')
        return r

    def tap(self, sel, click=True):
        x, y = self.at(sel); self.touches.append([self.n, round(x, 1), round(y, 1)])
        if self.stills:
            self.shoot()
        if click:
            self.js('document.querySelector(%s).click()' % json.dumps(sel))

    def save(self):
        self.js('REC.go()')
        json.dump({'frames': self.n, 'touches': self.touches, 'marks': self.marks, 'w': W, 'h': H}, open(os.path.join(OUT, self.name + '.json'), 'w'))
        print(f'   {self.name}: {self.n} pictures, touches {self.touches}, {self.marks}', flush=True)


# ---------- the takes ----------
def takes(c, want, stills):
    def go(route, wait=2.2):
        c.eval("location.hash='%s'" % route); c.eval('scrollTo(0,0)'); c.pump(wait)

    def begin(name):
        t = Take(c, name, stills); t.js('REC.hold()'); return t

    def high(h):                                      # a taller screen, where a page would otherwise show too little of itself
        c.call('Emulation.setDeviceMetricsOverride', {'width': W, 'height': h, 'deviceScaleFactor': DPR, 'mobile': True}); c.pump(0.4)

    def box(sel, margin=0):
        return c.eval("(()=>{const r=document.querySelector(%s).getBoundingClientRect();return [r.top+scrollY-%d,r.height]})()" % (json.dumps(sel), margin))

    fresh = "(()=>{const s=BREATH.store,p=s.p(),t=BREATH.u.today();delete p.checkins[t];p.routine[t]={ids:%s,done:{},skipped:[],n:0};s.save()})()" % json.dumps(TODAY)
    ok = lambda n: not want or n in want

    if ok('sos'):                                     # the SOS button, the feeling, the choice, the breathing circle, the answer
        c.eval(fresh); go('#/sos', 0.5); go('#/dashboard', 2.6)
        t = begin('sos'); t.run(10); t.tap('.tabbar a[href="#/sos"]'); t.run(16); t.mark('feel')
        t.run(6); t.tap('#int [data-n="4"]'); t.run(12); t.tap('.feel[data-f="stress"]'); t.run(22); t.mark('choose')
        t.run(6); t.tap('.sup[data-s="breathing"]'); t.run(18); t.mark('ready'); t.tap('#start'); t.skip(700); t.mark('in')
        t.run(120); t.mark('out'); t.run(75); t.mark('outend')
        t.skip(500); t.js("document.querySelector('#end').click()"); t.skip(700); t.mark('now'); t.run(6); t.tap('#int2 [data-n="2"]'); t.run(12)
        t.js("document.querySelector('.mood[data-mood=\"3\"]').click()"); t.js("document.querySelector('#save').click()"); t.mark('result'); t.run(45); t.save()

    if ok('list'):                                    # three things of today's checklist
        c.eval(fresh); go('#/sos', 0.5); go('#/dashboard', 2.6)
        c.eval("(()=>{const e=document.getElementById('plan');const w=e.closest('.wrap');w.style.paddingBottom='100vh';scrollTo(0,e.getBoundingClientRect().top+scrollY-120)})()"); c.pump(1.0)
        t = begin('list'); t.run(8)
        for k in range(3):
            t.js("(()=>{const b=document.querySelector('.plan-item:not(.clearing) .plan-check');document.querySelectorAll('[data-next]').forEach(x=>x.removeAttribute('data-next'));b.setAttribute('data-next','1')})()")
            t.tap('[data-next]'); t.mark('tick%d' % k); t.run(30)
        t.save()

    if ok('checkin'):                                 # the daily check-in: three answers
        c.eval(fresh); go('#/checkin', 2.4)
        t = begin('checkin'); t.run(6)
        for sel in ('[data-mood="3"]', '[data-diff="2"]', '[data-cr="1"]'):
            t.tap(sel); t.run(12)
        t.run(14); t.save()

    if ok('coach'):                                   # a question to the coach, typed, and its answer
        c.eval("(()=>{const s=BREATH.store,p=s.p();p.chat=[];s.save()})()"); high(960); go('#/coach', 2.6)
        q = '거절하는 말을 알려줘' if KO else 'How do I say no?'
        t = begin('coach'); t.run(4); t.tap('#ci'); t.run(4); t.mark('type')
        for s in keys(q):
            t.js("(()=>{const i=document.getElementById('ci');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))})()" % json.dumps(s)); t.run(1)
        t.mark('typed'); t.run(5); t.tap('.chat-send'); t.run(1); t.mark('sent')
        for _ in range(60):
            t.run(1)
            if not t.js("!!document.querySelector('.typing')"):
                break
        t.mark('answer'); t.run(60); t.save(); high(H)

    if ok('quiz'):                                    # a mini game: true or myth?
        go('#/play', 1.0)
        for k in range(60):                           # the statement the film began with comes first
            go('#/play?g=quiz&z=%d' % k, 0.25)
            if ('수증기' if KO else 'water vapor') in (c.eval("(document.querySelector('.qz-s')||{}).textContent||''") or ''):
                break
        else:
            raise RuntimeError('quiz: the statement never came first')
        c.pump(1.6); t = begin('quiz'); t.run(12); t.tap('[data-pick="myth"]'); t.mark('answer'); t.run(60); t.save()

    if ok('learn'):                                   # the short reads, and one of them opened
        go('#/learn', 2.4)
        t = begin('learn'); t.run(8); a = "a[href*='#/learn/']"; t.tap(a); t.run(6); t.mark('open'); t.run(50); t.save()

    if ok('teens'):                                   # the teen guide: its first words, then what one could say to someone
        go('#/teens', 2.4)
        y = c.eval("(()=>{const e=document.querySelector('.tp-say');return e.getBoundingClientRect().top+scrollY-170})()")
        t = begin('teens'); t.run(26); t.mark('roll')
        for k in range(24):
            f = (k + 1) / 24; f = 4 * f ** 3 if f < .5 else 1 - (-2 * f + 2) ** 3 / 2
            t.js('scrollTo({top:%f,behavior:"instant"})' % (y * f)); t.run(1)
        t.mark('say'); t.run(40); t.save()

    if ok('help'):                                    # the free lines
        go('#/teens', 2.0)
        c.eval("(()=>{const e=document.querySelector('.tp-help');scrollTo({top:e.getBoundingClientRect().top+scrollY-260,behavior:'instant'})})()"); c.pump(1.2)
        t = begin('help'); t.run(45); t.save()

    if ok('letter'):                                  # my reasons and a letter to myself
        go('#/community?tab=story', 2.2)
        c.eval("document.querySelectorAll('.res-sec.fold').forEach(s=>s.classList.add('open'))"); c.pump(0.6)
        t = begin('letter'); t.run(45); t.save()

    if ok('journey'):                                 # my journey: the week, the calendar, the badges
        go('#/journey', 2.6)
        t = begin('journey'); t.run(16); t.tap('.seg-bar .seg-b:nth-of-type(2)'); t.mark('cal'); t.run(32); t.tap('.seg-bar .seg-b:nth-of-type(3)'); t.mark('ach'); t.run(40); t.save()

    if ok('again'):                                   # starting again after a slip (last: it changes the records)
        go('#/journey', 2.0); c.eval("document.querySelector('.seg-bar .seg-b').click()"); go('#/journey?restart=1', 2.4)
        t = begin('again'); t.run(24); t.js("(()=>{const b=Array.from(document.querySelectorAll('.modal button, dialog button, [role=dialog] button')).find(b=>b.classList.contains('btn-primary'));b.setAttribute('data-film','1')})()")
        t.tap('[data-film]'); t.mark('again'); t.run(50); t.save()


ALL = ['sos', 'list', 'checkin', 'coach', 'quiz', 'learn', 'teens', 'help', 'letter', 'journey', 'again']


def main():
    flags = {'--lang', '--port', '--jobs'}
    want = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[i - 1] not in flags]
    port = render.arg('--port', 9371, int); jobs = render.arg('--jobs', 1, int); stills = '--stills' in sys.argv
    os.makedirs(OUT, exist_ok=True)
    if jobs > 1:                                      # the takes don't depend on each other: each Chrome has its own records
        todo = want or ALL; weight = {'sos': 9, 'coach': 4, 'teens': 3, 'journey': 3, 'list': 3}
        parts = [[] for _ in range(jobs)]; load = [0] * jobs
        for n in sorted(todo, key=lambda n: -weight.get(n, 2)):
            k = load.index(min(load)); parts[k].append(n); load[k] += weight.get(n, 2)
        ps = [subprocess.Popen([sys.executable, os.path.abspath(__file__), '--lang', LANG, '--port', str(port + k)] + (['--stills'] if stills else []) + p) for k, p in enumerate(parts) if p]
        if any([p.wait() for p in ps]):
            raise SystemExit('some takes failed')
        return
    base = render.serve(); c = render.chrome(port)
    c.call('Emulation.setDeviceMetricsOverride', {'width': W, 'height': H, 'deviceScaleFactor': DPR, 'mobile': True})
    c.call('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 5})
    c.call('Network.setCacheDisabled', {'cacheDisabled': True})
    c.call('Page.addScriptToEvaluateOnNewDocument', {'source': CLOCK % (NOW, LANG)})
    c.goto(base + '/index.html#/try', 2.5)
    c.eval("(()=>{const s=BREATH.store;const p=s.p();if(!p.onboarded){s.seedDemo();}Object.assign(s.p().vape,%s);s.save();})()" % json.dumps(HERO))
    c.eval("(()=>{const s=document.createElement('style');s.textContent='.vc-mist{display:none!important} *{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none}';document.head.appendChild(s)})()")
    c.eval("location.hash='#/dashboard'"); c.pump(2.5)
    t0 = time.time(); takes(c, want, stills)
    print(f'   {time.time() - t0:.0f} s')
    e = render.errors(c)
    if e:
        print('  page errors:', *e[:10], sep='\n    ')


if __name__ == '__main__':
    main()
