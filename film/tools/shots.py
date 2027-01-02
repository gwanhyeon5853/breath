#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""BREATH film — real screens of the app for the film, taken from this repository's app in a headless Chrome:
a phone 390 x 844 points at 3x (1170 x 2532 pixels), with the demo records (D-12, day 18 of 30, HP 127 / 300) and the character the film designs
(a box mod with a tank of grape liquid, pink to violet, gold buttons). The pages see the date the film's calendar was taken on (1 January 2027).

  python3 film/tools/shots.py [dark|light] [--lang ko|en] [name ...]      → film/shots/<name>_<theme>.jpg (Korean), <name>_<theme>_en.jpg (English)
  … --phone      the same screens 778 points high, as film/shots/p_<name>_… : what fits in the film's 3D phone under its status bar (film/world.js)
  … --width 360  with --phone: the same phone set to larger text (fewer points across, as many pixels), so the words can be read in the film

Names: home home_full home_fan sos sos_breath sos_breath1..6 checkin journey_week journey_cal journey_ach coach learn play support teens
       vape_type vape_flavor vape_color vape_fight search.  With no names, all of them.
Only by name, for the film's page "today" (film/scenes/20-phone.js):
       list0 list1 list2 (with --phone)   home with only today's checklist in view: nothing, one and two things ticked
       ask0 ask1 (with --phone)           the daily check-in, before and after its first answer
       card_list0..2 card_ask0..1         the same checklist and the check-in's first question as cards, each element alone, large
"""
import base64, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render  # noqa: E402  (the local server and Chrome helpers)

OUT = os.path.join(render.FILM, 'shots')
LANG = render.arg('--lang', 'ko')
SUFFIX = '' if LANG == 'ko' else '_' + LANG
NOW = '2027-01-01T21:10:00+09:00'                       # the day the film's screens are taken on: a later render keeps the same calendar
HERO = {'name': 'Puff', 'design': 'boxmod', 'color': '#FFB3D9', 'color2': '#B779F2', 'accent': '#E3B13C', 'pattern': 'none', 'flavor': 'grape', 'ice': False}   # = PARTS.HERO (film/parts.js)
PHONE = '--phone' in sys.argv; WIDE = render.arg('--width', 390, int) if PHONE else 390
HIGH = round(778 * WIDE / 390) if PHONE else 844; DPR = 1170 / WIDE; PRE = 'p_' if PHONE else ''
MOOD = 2                                                # the answer of the check-in: "Okay", an ordinary day
TODAY = ['m-water', 'm-stretch', 'u-tea', 'u-ground', 'a-hands', 'e-checkin']      # six of the app's own ideas for a day (js/routine.js); it would pick others for another person
theme = 'dark' if 'dark' in sys.argv[1:] else 'light'
want = [a for i, a in enumerate(sys.argv[1:], 1) if a not in ('dark', 'light') and not a.startswith('--') and not sys.argv[i - 1].startswith('--')]


FILM = {'list0', 'list1', 'list2', 'ask0', 'ask1'}
CARDS = {'card_list0', 'card_list1', 'card_list2', 'card_ask0', 'card_ask1'}
CARD_WIDE = {'list': 340, 'ask': 360}                   # the cards are taken from a narrow phone: 860 pixels wide in the film, their words are then large enough (any narrower, the Korean answers take two lines)
STILL = "(()=>{const s=document.createElement('style');s.textContent='*{animation:none!important;transition:none!important}';document.head.appendChild(s)})()"
# a day that has just begun: nothing ticked, no check-in yet, and the day's six ideas as chosen above
FRESH = "(()=>{const s=BREATH.store,p=s.p(),t=BREATH.u.today();delete p.checkins[t];p.routine[t]={ids:%s,done:{},skipped:[],n:0};s.save()})()" % json.dumps(TODAY)
# k things ticked: the box as the app shows it under the finger, its own words for the count, and its bar.
# (In the app a ticked thing then slides out of the list; the film keeps it standing, so that one sees what was done.)
TICK = """((k)=>{const P=document.getElementById('plan'),n=%d;P.querySelector('.plan-count').textContent=BREATH.t(k+' of '+n+' done');P.querySelector('.plan-bar i').style.width=Math.round(k/n*100)+'%%';
  P.querySelectorAll('.plan-check').forEach((b,i)=>{b.style.cssText=i<k?'border-color:var(--accent);background:var(--accent-2);color:var(--accent-ink)':''})})""" % len(TODAY)
MOODED = "document.querySelector('[data-mood=\"%d\"]').click()" % MOOD


def film_phone(c, go, snap, ok):
    """what the film's phone shows behind the cards: home with nothing but today's checklist in view, and the daily check-in"""
    c.eval(FRESH)
    if any(ok('list%d' % k) for k in range(3)):
        go('#/sos', 0.6); go('#/dashboard', 2.5); c.eval(STILL)
        # the checklist right under the row of tabs; what stands above and below it on the page is left out of the picture
        c.eval("""(()=>{const e=document.getElementById('plan'),bar=document.querySelector('.seg-bar'),w=e.closest('.wrap');w.style.paddingBottom='100vh';
          const s=document.createElement('style');s.id='only-plan';s.textContent='.wrap.dash > *:not(.seg-bar){visibility:hidden} #plan, #plan *{visibility:visible}';document.head.appendChild(s);
          scrollTo(0,e.getBoundingClientRect().top+scrollY-200);scrollTo(0,e.getBoundingClientRect().top+scrollY-bar.getBoundingClientRect().bottom-14)})()"""); c.pump(0.8)
        for k in range(3):
            c.eval('%s(%d)' % (TICK, k)); c.pump(0.3)
            if ok('list%d' % k): snap('list%d' % k)
        c.eval("document.getElementById('only-plan').remove()")
    if ok('ask0') or ok('ask1'):
        go('#/checkin', 2.2); c.eval(STILL)
        # the first three questions; the ones further down would only show as cut words around the bar
        c.eval("document.querySelectorAll('.card.q').forEach((e,i)=>{if(i>2)e.style.visibility='hidden'})")
        # without "pick a mood to save": it goes with the first answer, and the button under it would jump down
        c.eval("document.getElementById('need').style.display='none'"); c.pump(0.3)
        if ok('ask0'): snap('ask0')
        c.eval(MOODED); c.pump(0.4)
        if ok('ask1'): snap('ask1')


def film_cards(c, go, ok):
    """the cards that stand in front of the phone: the app's own elements, each taken alone at 4x → film/shots/card_<name>_<theme>[_en].jpg"""
    wide = lambda w: c.call('Emulation.setDeviceMetricsOverride', {'width': w, 'height': 900, 'deviceScaleFactor': 4, 'mobile': True})
    c.eval(FRESH)

    def card(name, q, words):
        x, y, w, h, px = c.eval("(()=>{const e=document.querySelector(%s),r=e.getBoundingClientRect();return [r.left+scrollX,r.top+scrollY,r.width,r.height,parseFloat(getComputedStyle(e.querySelector(%s)).fontSize)*860/r.width]})()" % (json.dumps(q), json.dumps(words)))
        r = c.call('Page.captureScreenshot', {'format': 'jpeg', 'quality': 95, 'clip': {'x': x, 'y': y, 'width': w, 'height': h, 'scale': 1}}, timeout=60)
        open(os.path.join(OUT, f'{name}_{theme}{SUFFIX}.jpg'), 'wb').write(base64.b64decode(r['data']))
        print('  ', name, '%g x %g points, 860 x %d pixels in the film, its words %d pixels' % (w, h, round(860 * h / w), round(px)))

    # no outline and square corners in the picture: the film rounds the cards itself; what is round inside them gets the cards' own 20 pixels
    plain = lambda q: c.eval("((q)=>{const s=document.createElement('style');s.textContent=q+'{border-color:transparent!important;border-radius:0!important;box-shadow:none!important}'+q+' *{--r:'+(20*document.querySelector(q).offsetWidth/860)+'px}';document.head.appendChild(s)})(%s)" % json.dumps(q))
    if any(ok('card_list%d' % k) for k in range(3)):
        wide(CARD_WIDE['list']); go('#/sos', 0.6); go('#/dashboard', 2.5); c.eval(STILL); plain('#plan')
        # the title and the first two things, whole; the card closes right under them. Without "about 1 min", as the app shows its list in a low window (css/desktop.css)
        c.eval("(()=>{const s=document.createElement('style');s.textContent='#plan .plan-item:nth-child(n+3),#plan .plan-toggle,#plan .plan-done,#plan .plan-foot,#plan .plan-meta .tag{display:none!important}';document.head.appendChild(s);document.getElementById('plan').scrollIntoView({block:'center'})})()"); c.pump(0.5)
        for k in range(3):
            c.eval('%s(%d)' % (TICK, k)); c.pump(0.3)
            if ok('card_list%d' % k): card('card_list%d' % k, '#plan', '.plan-main h3')
    if ok('card_ask0') or ok('card_ask1'):
        wide(CARD_WIDE['ask']); go('#/checkin', 2.2); c.eval(STILL); plain('.card.q')
        c.eval("document.querySelectorAll('.card.q ~ *').forEach(e=>{e.style.display='none'})"); c.pump(0.3)
        if ok('card_ask0'): card('card_ask0', '.card.q', '.mood')
        c.eval(MOODED); c.pump(0.4)
        if ok('card_ask1'): card('card_ask1', '.card.q', '.mood')


def main():
    os.makedirs(OUT, exist_ok=True)
    base = render.serve()
    c = render.chrome(render.arg('--port', 9341, int))
    c.call('Emulation.setDeviceMetricsOverride', {'width': WIDE, 'height': HIGH, 'deviceScaleFactor': DPR, 'mobile': True})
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
        open(os.path.join(OUT, f'{PRE}{name}_{theme}{SUFFIX}.jpg'), 'wb').write(base64.b64decode(r['data']))
        if full:
            c.call('Emulation.setDeviceMetricsOverride', {'width': WIDE, 'height': HIGH, 'deviceScaleFactor': DPR, 'mobile': True}); c.pump(0.8)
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
    if PHONE and FILM & set(want):
        film_phone(c, go, snap, ok)
    if CARDS & set(want):
        film_cards(c, go, ok)
    e = render.errors(c)
    if e:
        print('  page errors:', *e[:10], sep='\n    ')


if __name__ == '__main__':
    main()
