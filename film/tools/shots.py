#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""BREATH film — real screens of the app for the film, taken from this repository's app in a headless Chrome:
a phone 390 x 844 points at 3x (1170 x 2532 pixels), with the demo records (D-12, day 18 of 30, HP 127 / 300) and the character the film designs
(a box mod with a tank of grape liquid, pink to violet, gold buttons). The pages see the date the film's calendar was taken on (1 January 2027).

  python3 film/tools/shots.py [dark|light] [--lang ko|en] [name ...]      → film/shots/<name>_<theme>.jpg (Korean), <name>_<theme>_en.jpg (English)

Names: home home_full home_fan sos sos_breath sos_breath1..6 checkin journey_week journey_cal journey_ach coach learn play support teens
       vape_type vape_flavor vape_color vape_fight search.  With no names, all of them.
"""
import base64, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render  # noqa: E402  (the local server and Chrome helpers)

OUT = os.path.join(render.FILM, 'shots')
LANG = render.arg('--lang', 'ko')
SUFFIX = '' if LANG == 'ko' else '_' + LANG
NOW = '2027-01-01T21:10:00+09:00'                       # the day the film's screens are taken on: a later render keeps the same calendar
HERO = {'name': 'Puff', 'design': 'boxmod', 'color': '#FFB3D9', 'color2': '#B779F2', 'accent': '#E3B13C', 'pattern': 'none', 'flavor': 'grape', 'ice': False}   # = PARTS.HERO (film/parts.js)
theme = 'dark' if 'dark' in sys.argv[1:] else 'light'
want = [a for i, a in enumerate(sys.argv[1:], 1) if a not in ('dark', 'light') and not a.startswith('--') and not sys.argv[i - 1].startswith('--')]


def main():
    os.makedirs(OUT, exist_ok=True)
    base = render.serve()
    c = render.chrome(render.arg('--port', 9341, int))
    c.call('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': 844, 'deviceScaleFactor': 3, 'mobile': True})
    c.call('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 5})
    c.call('Network.setCacheDisabled', {'cacheDisabled': True})
    c.call('Page.addScriptToEvaluateOnNewDocument', {'source': "(()=>{const D=Date,o=D.parse('%s')-D.now();class F extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+o);}static now(){return D.now()+o;}}window.Date=F;})();try{localStorage.setItem('breath.lang','%s');localStorage.setItem('breath.theme','%s');sessionStorage.setItem('breath.film','1');}catch(e){}" % (NOW, LANG, theme)})
    c.goto(base + '/index.html#/try', 2.5)
    c.eval("(()=>{const s=BREATH.store;const p=s.p();if(!p.onboarded){s.seedDemo();}Object.assign(s.p().vape,%s);s.save();})()" % json.dumps(HERO))
    c.eval("location.hash='#/dashboard'"); c.pump(2.5)

    def ok(name):
        return not want or name in want

    def snap(name, full=False):
        c.eval("(()=>{if(!document.getElementById('no-mist')){const s=document.createElement('style');s.id='no-mist';s.textContent='.vc-mist{display:none!important}';document.head.appendChild(s);}})()")   # the film never shows vapour
        if full:
            h = c.eval("Math.min(6000, document.documentElement.scrollHeight)")
            c.call('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': h, 'deviceScaleFactor': 3, 'mobile': True}); c.pump(1.2)
        r = c.call('Page.captureScreenshot', {'format': 'jpeg', 'quality': 92}, timeout=60)
        open(os.path.join(OUT, f'{name}_{theme}{SUFFIX}.jpg'), 'wb').write(base64.b64decode(r['data']))
        if full:
            c.call('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': 844, 'deviceScaleFactor': 3, 'mobile': True}); c.pump(0.8)
        print('  ', name)

    def go(route, wait=2.2):
        c.eval("location.hash='%s'" % route); c.eval('scrollTo(0,0)'); c.pump(wait)

    def seg(i, wait=2.2):
        c.eval("document.querySelectorAll('.seg-bar .seg-b')[%d].click()" % i); c.eval('scrollTo(0,0)'); c.pump(wait)

    def tap(sel, wait=0.8):
        r = c.eval("(()=>{const e=document.querySelector(%s);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()" % json.dumps(sel))
        if not r:
            raise RuntimeError('no ' + sel)
        c.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': r[0], 'y': r[1], 'id': 1}]})
        c.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); c.pump(wait)

    go('#/dashboard', 2.5)
    if ok('home'): snap('home')
    if ok('home_full'): snap('home_full', True)
    if ok('home_fan'):
        tap('#fan-btn', 1.6); snap('home_fan'); tap('#fan-btn', 1.0)
    if ok('sos'): go('#/sos', 2.0); snap('sos')
    if any(ok(n) for n in ['sos_breath'] + ['sos_breath%d' % k for k in range(1, 7)]):
        go('#/sos?activity=breathing', 3.0)
        if ok('sos_breath'): snap('sos_breath')
        tap('.feel', 2.5)
        if ok('sos_breath0'): snap('sos_breath0')
        has = c.eval("(()=>{const b=Array.from(document.querySelectorAll('.pv button')).find(b=>/시작|Start|Begin/.test(b.textContent));if(b){b.setAttribute('data-zz','1');return true}return false})()")
        if has:
            tap('[data-zz]', 2.2)
            for k in range(1, 7):
                if ok('sos_breath%d' % k): snap('sos_breath%d' % k)
                c.pump(1.3)
    if ok('checkin'): go('#/checkin', 2.2); snap('checkin')
    if any(ok(n) for n in ('journey_week', 'journey_cal', 'journey_ach')):
        go('#/journey', 2.5)
        for i, n in ((0, 'journey_week'), (1, 'journey_cal'), (2, 'journey_ach')):
            if ok(n): seg(i, 2.2); snap(n)
    for route, n in (('#/coach', 'coach'), ('#/learn', 'learn'), ('#/play', 'play'), ('#/community', 'support'), ('#/teens', 'teens')):
        if ok(n):
            go(route, 2.2)
            if n == 'coach' and LANG == 'en':               # the English replies take one row each: 50 points up, the coach's question is in view and the last reply is wholly out of it
                c.eval("document.getElementById('log').scrollTop -= 50"); c.pump(0.6)
            snap(n)
    if any(ok(n) for n in ('vape_type', 'vape_flavor', 'vape_color', 'vape_fight')):
        go('#/vape', 3.5)
        for i, n in ((0, 'vape_type'), (1, 'vape_flavor'), (2, 'vape_color'), (3, 'vape_fight')):
            if ok(n): seg(i, 3.0); snap(n)
    if ok('search'):
        go('#/dashboard', 2.0); tap('.srch-b', 0.8)
        c.eval("(()=>{const i=document.getElementById('srch-in');i.value='알림';i.dispatchEvent(new Event('input',{bubbles:true}));})()"); c.pump(1.0); snap('search')
    e = render.errors(c)
    if e:
        print('  page errors:', *e[:10], sep='\n    ')


if __name__ == '__main__':
    main()
