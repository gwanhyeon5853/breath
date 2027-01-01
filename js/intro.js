/* BREATH — the loading screen of the intro page (about/).
 *
 * It is shown only while the page is really loading, and it goes away the moment the page is ready — no fixed length, no film to sit through.
 * What you see: a dark forest-green screen, ten rounded pieces drawing a ring that breathes slowly, the word BREATH inside it, and a count
 * that follows the REAL loading (page · fonts · 3D scene · everything else). When all of that is ready, the ten pieces close ranks into ONE
 * ring (the same thing the page's 3D ring does on the last screen) and the screen waits for you: a tap, a click, a scroll or a key and the
 * ring and the word burst into glittering dust that flies apart, twinkles and fades while the page comes up underneath.
 * A tap while it is still loading bursts it at once too. Nobody touching it: it bursts by itself WAIT seconds after it is ready.
 *
 * When it is used (the inline script in about/index.html's <head> decides and sets html.intro-on):
 *   on every load of the intro page opened without a #hash, not with reduced motion or data-saver, not inside a frame.
 *   ?intro in the address keeps it up for at least 2.4 s (to show it to someone).
 * Fail-safes: it never waits longer than MAX seconds for anything; an error while drawing ends it at once; a tab in the background gets
 * no show, just the page; if this script never runs, css/intro.css clears the screen after 16 s (the script moves that to 40 s).
 * The page (about/) talks to it through window.BreathIntro:  active · stageReady() · onReveal(fn).
 */
(function () {
  'use strict';
  var html = document.documentElement, el = document.getElementById('intro');
  var cbs = [], revealed = false;
  var api = window.BreathIntro = {
    active: false,
    stageReady: function () { fl.stage = true; },
    onReveal: function (fn) { if (revealed) { try { fn(); } catch (e) { /* ignore */ } } else cbs.push(fn); }
  };
  var fl = { dom: false, fonts: false, stage: false, load: false };
  if (!el || !html.classList.contains('intro-on')) { revealed = true; return; }            // not playing: the page is never kept waiting
  var cv = el.querySelector('.in-cv'), ctx = cv && cv.getContext && cv.getContext('2d');
  if (!ctx) { revealed = true; html.classList.remove('intro-on', 'intro-hold'); return; }
  api.active = true;

  var FORCE = /[?&]intro\b/.test(location.search);
  var TAU = Math.PI * 2, MIN = FORCE ? 2.4 : 1.35, MAX = 6, PERIOD = 2.4, T0 = 0.35, FUSE = 0.45, WAIT = 10, BURST = 1.9;
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var lerp = function (a, b, f) { return a + (b - a) * f; };
  var sstep = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var rgb = function (a, b, f) { return [Math.round(lerp(a[0], b[0], f)), Math.round(lerp(a[1], b[1], f)), Math.round(lerp(a[2], b[2], f))]; };
  var css = function (c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; };

  /* ---- language: the same choice the app makes (stored, else the browser's) ---- */
  var lang = 'en';
  try { lang = localStorage.getItem('breath.lang') || ''; } catch (e) { /* ignore */ }
  if (lang !== 'ko' && lang !== 'en') lang = /^ko/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'ko' : 'en';
  var touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var TXT = lang === 'ko'
    ? { inn: '들이쉬세요', out: '내쉬세요', tag: '잠시 숨을 고르세요.<br>주도권을 되찾으세요.', skip: touch ? '탭하면 건너뛰기' : '클릭하면 건너뛰기', go: touch ? '화면을 누르면 시작해요' : '클릭하면 시작해요' }
    : { inn: 'Breathe in', out: 'Breathe out', tag: 'Take a breath.<br>Take back control.', skip: touch ? 'Tap to skip' : 'Click to skip', go: touch ? 'Tap to begin' : 'Click to begin' };
  el.lang = lang;
  var cueEl = el.querySelector('.in-cue'), cueT = el.querySelector('.in-cue span'), tagEl = el.querySelector('.in-tag'), skipEl = el.querySelector('.in-skip'), cntEl = el.querySelector('.in-n');
  if (tagEl) tagEl.innerHTML = TXT.tag;
  var skipT = null;
  if (skipEl) { skipEl.innerHTML = '<span></span>'; skipT = skipEl.firstChild; skipT.textContent = TXT.skip; }
  el.style.animationDelay = '40s';                                                            // the script is alive: it clears the screen itself (the CSS 16 s is only for when it never ran)
  if (cueT) cueT.textContent = TXT.inn;

  /* ---- what "loaded" means: the page is drawn, the fonts are in, the 3D scene is ready (the page tells us), the window finished loading ---- */
  var prevOverflow = html.style.overflow; html.style.overflow = 'hidden';
  try {
    if (document.fonts && document.fonts.load) {
      var want = [document.fonts.load('700 40px "Space Grotesk"', 'BREATH')];
      want.push(document.fonts.load('600 16px "Pretendard Variable"', lang === 'ko' ? '들이쉬세요내쉬세요잠시숨을고르세요주도권을되찾으세요탭하면클릭건너뛰기화면누르시작해' : 'Breathe in out'));
      Promise.all(want).then(function () { fl.fonts = 'a'; }, function () { fl.fonts = 'a'; });
    } else fl.fonts = 'a';
  } catch (e) { fl.fonts = 'a'; }
  var fontsAll = function () { try { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { fl.fonts = true; }, function () { fl.fonts = true; }); } catch (e) { fl.fonts = true; } };
  var domOK = function () { fl.dom = true; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', domOK); else domOK();
  var loadOK = function () { fl.load = true; fontsAll(); };
  if (document.readyState === 'complete') loadOK(); else window.addEventListener('load', loadOK);

  /* ---- the picture ---- */
  var DPR = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, CX = 0, CY = 0, R = 100;
  function layout() {
    var w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
    if (w === W && h === H) return;
    W = w; H = h; cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    R = Math.max(66, Math.min(w * 0.33, h * 0.2, 210)); CX = w / 2; CY = h * 0.45;
    el.style.setProperty('--cx', CX + 'px'); el.style.setProperty('--cy', CY + 'px'); el.style.setProperty('--R', R + 'px');
  }
  var seed = 20241;
  var rnd = function () { seed = (seed + 0x6D2B79F5) >>> 0; var t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  var PN = (window.innerWidth > 700 ? 120 : 78), PT = [];
  for (var i = 0; i < PN; i++) PT.push({ a: rnd() * TAU, k: 1.17 + Math.pow(rnd(), 1.7) * 1.4, s: 0.7 + rnd() * 1.5, w: (0.02 + rnd() * 0.07) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * TAU, c: rnd() < 0.1 ? 1 : 0 });
  var GREEN = [25, 179, 116], GREEN2 = [47, 203, 139], MINT = [169, 235, 203], CORAL = [255, 106, 77], PALE = [235, 255, 245];

  var t0 = -1, last = 0, shown = 0, fin = false, tFin = 0, outT = 0, outDur = 850, done = false, raf = 0, shownN = -1, wasIn = true, swT = 0;
  var forced = false, ready = false, tReady = 0, bursting = false, tB = 0, lastB = 0, cur = { Rr: 100, tw: 22, fuse: 0, spin: 0, drawIn: 0 };

  function frame(now) {
    if (done) return;
    raf = requestAnimationFrame(frame);
    try { step(now); } catch (e) { end(); }                                                     // never leave a broken screen over the page
  }
  function step(now) {
    if (t0 < 0) { t0 = now; last = now; }                                                       // the film's clock starts with its first drawn frame
    var t = (now - t0) / 1000, dt = clamp((now - last) / 1000, 0, 0.1); last = now;
    if (bursting) { var pn = performance.now(); drawDust(pn, clamp((pn - lastB) / 1000, 0, 0.05)); lastB = pn; return; }   // the dust runs on the page clock, frame by frame
    layout();
    if (t > MAX && !forced) { forced = true; fl.dom = fl.fonts = fl.stage = fl.load = true; }

    /* breath: 0 = all out, 1 = all in; the first breath in starts a moment after the ring has begun to draw */
    var x = (t - T0) / PERIOD, br = t < T0 ? 0 : 0.5 - 0.5 * Math.cos(TAU * x), inhale = t < T0 || (x - Math.floor(x)) < 0.5;
    var fuse = fin ? sstep(0, FUSE, (now - tFin) / 1000) : 0, brE = fin ? lerp(br, 0.72, fuse) : br;
    if (ready) brE = 0.72 + 0.14 * (0.5 - 0.5 * Math.cos(TAU * (now - tReady) / 3600));          // waiting for you: the whole ring keeps breathing, slowly

    /* the count is the real loading: page drawn, fonts in, window loaded, 3D scene ready */
    var all = fl.dom && fl.fonts === true && fl.stage && fl.load;
    var real = 0.08 + (fl.dom ? 0.25 : 0) + (fl.fonts ? 0.15 : 0) + (fl.load ? 0.2 : 0) + (fl.stage ? 0.32 : 0), tgt = all && t >= MIN ? 1 : Math.min(real, 0.96);
    if (outT) tgt = 1;
    shown += (tgt - shown) * (1 - Math.exp(-dt * (all ? 9 : 5))); if (shown > 0.9985) shown = 1;
    if (!fin && !outT && all && t >= MIN && shown >= 0.985) { fin = true; tFin = now; shown = 1; el.classList.add('fin'); }
    if (fin && !ready && !outT && (now - tFin) / 1000 > FUSE + 0.1) waitForYou(now);
    if (ready && !outT && (now - tReady) / 1000 > WAIT) { burst(); return; }

    el.style.setProperty('--br', brE.toFixed(3)); el.style.setProperty('--p', shown.toFixed(3));
    var n = fin || outT ? 100 : Math.floor(shown * 100);
    if (n !== shownN && cntEl) { shownN = n; cntEl.textContent = ('00' + n).slice(-3); }
    if (inhale !== wasIn && !fin && cueT && cueEl) {                                           // the label swaps with a short fade
      wasIn = inhale; cueEl.classList.add('sw'); clearTimeout(swT);
      swT = setTimeout(function () { cueT.textContent = inhale ? TXT.inn : TXT.out; cueEl.classList.remove('sw'); }, 230);
    }

    /* ---- draw ---- */
    var oe = outT ? Math.pow(clamp((now - outT) / outDur, 0, 1), 1.6) : 0, ak = 1 - oe;
    var Rr = R * (0.93 + 0.1 * brE) * (1 + 2.5 * oe * oe), tw = Rr * 0.22, capA = (tw / 2) / Rr;
    cur.Rr = Rr; cur.tw = tw; cur.fuse = fuse;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
    var gl = ctx.createRadialGradient(CX, CY, 0, CX, CY, Rr * 1.7);
    gl.addColorStop(0, 'rgba(70,180,135,' + ((0.26 + 0.16 * brE) * ak).toFixed(3) + ')'); gl.addColorStop(0.5, 'rgba(25,179,116,' + (0.09 * ak).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(25,179,116,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);

    /* particles: they gather on the ring while you breathe in and drift outward as you breathe out; at the end they all join the ring */
    var pe = sstep(0, 1, brE), drawIn = sstep(0.25, 1.45, t), fadeP = sstep(0.4, 1.4, t);
    for (var j = 0; j < PT.length; j++) {
      var q = PT[j], rad = Rr * lerp(q.k, 1.07, pe * 0.85) * (1 + 0.03 * Math.sin(t * 0.9 + q.ph)), ang = q.a + t * q.w;
      var a = (0.1 + 0.55 * pe) * fadeP * ak, edge = clamp(1.25 - (rad / Rr - 1) * 0.55, 0.15, 1);
      if (fuse > 0) { rad = lerp(rad, Rr, fuse * fuse); a *= 1 - sstep(0.55, 1, fuse); }
      a *= edge; if (a < 0.01) continue;
      var px = CX + Math.cos(ang) * rad, py = CY + Math.sin(ang) * rad, c = q.c ? CORAL : MINT;
      ctx.fillStyle = css(c, a * 0.22); ctx.beginPath(); ctx.arc(px, py, q.s * 3.2, 0, TAU); ctx.fill();
      ctx.fillStyle = css(c, a); ctx.beginPath(); ctx.arc(px, py, q.s * (0.8 + 0.4 * pe), 0, TAU); ctx.fill();
    }

    /* the ring: ten rounded pieces (one coral — the same ring as the 3D scene), lit one by one as the count rises; at the end they close into one smooth ring */
    var pitch = TAU / 10, dashA = Math.max(0.02, pitch * 0.84 - 2 * capA), spin = t * 0.05, UNI = [34, 190, 124], hs = sstep(0.45, 0.85, fuse);
    cur.spin = spin; cur.drawIn = drawIn;
    if (fuse > 0) {                                                                             // one even glow once the pieces overlap (no beads where their ends meet)
      var uf = fuse * ak * (0.5 + 0.5 * brE);
      ctx.strokeStyle = css(UNI, 0.07 * uf); ctx.lineWidth = tw * 2.3; ctx.beginPath(); ctx.arc(CX, CY, Rr, 0, TAU); ctx.stroke();
      ctx.strokeStyle = css(UNI, 0.13 * uf); ctx.lineWidth = tw * 1.6; ctx.beginPath(); ctx.arc(CX, CY, Rr, 0, TAU); ctx.stroke();
    }
    for (var k = 0; k < 10; k++) {
      var ap = clamp((drawIn * 1.25 - k / 10) * 6, 0, 1) * ak; if (ap <= 0.001) continue;
      var lit = fin ? 1 : clamp(shown * 10 - k + 0.35, 0, 1), mid = -Math.PI / 2 + (k + 0.5) * pitch + spin, half = lerp(dashA / 2, pitch / 2 + 0.012, fuse);
      var b0 = k === 5 ? rgb(CORAL, GREEN, sstep(0.25, 1, fuse)) : (k % 2 ? GREEN2 : GREEN), base = rgb(b0, UNI, fuse), col = rgb([60, 95, 82], base, lit), s0 = mid - half, s1 = mid + half;
      var gla = lit * ap * (0.5 + 0.5 * brE) * (1 - fuse);
      if (gla > 0.002) {
        ctx.strokeStyle = css(base, 0.07 * gla); ctx.lineWidth = tw * 2.3; ctx.beginPath(); ctx.arc(CX, CY, Rr, s0, s1); ctx.stroke();
        ctx.strokeStyle = css(base, 0.13 * gla); ctx.lineWidth = tw * 1.6; ctx.beginPath(); ctx.arc(CX, CY, Rr, s0, s1); ctx.stroke();
      }
      ctx.strokeStyle = css(col, (0.2 + 0.8 * lit) * ap); ctx.lineWidth = tw; ctx.beginPath(); ctx.arc(CX, CY, Rr, s0, s1); ctx.stroke();
    }
    /* the gloss: a thin light line along the outer-left edge of the tube, brighter toward the light (up and to the left); in short pieces so it reads as one smooth line once the ring is whole */
    ctx.lineCap = 'butt'; ctx.lineWidth = tw * 0.17;
    var hl = 60, hr = Rr - tw * 0.2;
    for (var h2 = 0; h2 < hl; h2++) {
      var ha = -Math.PI / 2 + (h2 + 0.5) * TAU / hl + spin, kk = Math.floor((((ha + Math.PI / 2 - spin) / pitch) % 10 + 10) % 10), pos = (((ha + Math.PI / 2 - spin) % pitch) + pitch) % pitch;
      var edge = Math.abs(pos - pitch / 2) / (pitch / 2), apk = clamp((drawIn * 1.25 - kk / 10) * 6, 0, 1) * ak, litk = fin ? 1 : clamp(shown * 10 - kk + 0.35, 0, 1);
      var onArc = edge < (dashA / 2 + capA * 0.4) / (pitch / 2) ? 1 : 0, vis = lerp(onArc, 1, hs); if (vis <= 0) continue;
      var lg = 0.35 + 0.65 * Math.max(0, Math.cos(ha + 2.356)), al = 0.42 * lg * litk * apk * vis; if (al < 0.01) continue;
      ctx.strokeStyle = css(PALE, al); ctx.beginPath(); ctx.arc(CX, CY, hr, ha - TAU / hl / 2 - 0.002, ha + TAU / hl / 2 + 0.002); ctx.stroke();
    }
    ctx.lineCap = 'round';
    if (fin) {                                                                                  // the moment the pieces become one: a soft flash and a ripple
      var fl2 = Math.sin(Math.PI * clamp(fuse * 1.1, 0, 1)), pp = clamp(((now - tFin) / 1000) / 0.9 - 0.45, 0, 1);
      if (fl2 > 0.01) { ctx.strokeStyle = css(PALE, 0.3 * fl2 * ak); ctx.lineWidth = tw * 0.9; ctx.beginPath(); ctx.arc(CX, CY, Rr, 0, TAU); ctx.stroke(); }
      if (pp > 0 && pp < 1) { ctx.strokeStyle = css(MINT, 0.5 * (1 - pp) * ak); ctx.lineWidth = 1 + 2 * (1 - pp); ctx.beginPath(); ctx.arc(CX, CY, Rr * (1.05 + 0.75 * (1 - Math.pow(1 - pp, 3))), 0, TAU); ctx.stroke(); }
    }
  }

  /* ---- hand over to the page ---- */
  function release() {
    if (revealed) return; revealed = true; html.classList.remove('intro-hold');
    var q = cbs.splice(0); for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) { /* ignore */ } }
  }
  /* ---- ready: the ring is whole, and the screen waits for you (the hint at the bottom changes) ---- */
  function waitForYou(now) {
    ready = true; tReady = now; el.classList.add('ready');
    if (skipEl && skipT) { skipEl.classList.add('sw'); setTimeout(function () { if (!bursting) { skipT.textContent = TXT.go; skipEl.classList.remove('sw'); } }, 260); }
  }

  /* ---- the burst: the ring and the word turn into glittering dust that flies apart, slows, twinkles and fades while the page comes up ----
   * The dust is kept in one list per colour (one fillStyle per colour, then only the alpha changes per grain).
   * Colours that read on the dark screen AND on the light page behind it: greens, mint, gold, white, the coral of the ring's one piece. */
  var DUST = ['#19B374', '#2FCB8B', '#A9EBCB', '#7FE0B0', '#FFD166', '#FFFFFF', '#FF6A4D', '#6E9684', '#0B7A4B'], bins = [], glow = [];
  function grain(x, y, vx, vy, ci, z, life, star) {
    (bins[ci] || (bins[ci] = [])).push({ x: x, y: y, vx: vx, vy: vy, z: z, life: life, ph: rnd() * TAU, f: 8 + rnd() * 18, st: star });
  }
  function halo(col) {                                                                          // a small soft light, drawn once per colour, stamped behind the brightest grains
    var g = document.createElement('canvas'), x = g.getContext('2d'), rg; g.width = g.height = 32;
    rg = x.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, col); rg.addColorStop(0.25, col); rg.addColorStop(1, 'rgba(255,255,255,0)');
    x.globalAlpha = 0.55; x.fillStyle = rg; x.fillRect(0, 0, 32, 32); return g;
  }
  function burst() {
    if (outT || done || bursting) return;
    bursting = true; outT = tB = lastB = performance.now();
    setTimeout(end, BURST * 1000 + 200);                                                        // first, so nothing below can keep the screen up
    el.classList.add('burst');
    html.style.overflow = prevOverflow;
    release();                                                                                  // the page's text and its 3D scene come in while the dust flies
    layout();
    var s = clamp(Math.min(W, H) / 760, 0.7, 1.5), phone = W < 700, pitch = TAU / 10, i;
    /* the ring: dust all along its tube, each grain in the colour of its piece (grey for a piece not lit yet, coral for the coral one) */
    var n = phone ? 900 : 1500;
    for (i = 0; i < DUST.length; i++) glow[i] = halo(DUST[i]);
    for (i = 0; i < n; i++) {
      var a = rnd() * TAU, k = Math.floor(((((a + Math.PI / 2 - cur.spin) / pitch) % 10) + 10) % 10);
      if (!fin && clamp((cur.drawIn * 1.25 - k / 10) * 6, 0, 1) < 0.5) continue;               // that piece had not been drawn yet
      var lit = fin ? 1 : clamp(shown * 10 - k + 0.35, 0, 1), u = rnd();
      var ci = lit < 0.5 ? 7 : (k === 5 && cur.fuse < 0.6) ? 6 : u < 0.14 ? 5 : u < 0.26 ? 4 : u < 0.36 ? 8 : Math.floor(rnd() * 4);
      var r = cur.Rr + (rnd() - 0.5) * cur.tw * 0.95, sp = (380 + Math.pow(rnd(), 0.6) * 1500) * s, sw = (rnd() - 0.5) * 420 * s;
      grain(CX + Math.cos(a) * r, CY + Math.sin(a) * r, Math.cos(a) * sp - Math.sin(a) * sw, Math.sin(a) * sp + Math.cos(a) * sw - 80 * s,
        ci, (1.1 + Math.pow(rnd(), 1.6) * 2.6) * (phone ? 1.15 : 1), 1.0 + rnd() * 1.0, rnd() < 0.2);
    }
    /* the word: each letter drawn where it is on screen right now, then sampled into grains */
    try {
      var ls = el.querySelectorAll('.in-word i'), er = el.getBoundingClientRect(), bx = [1e9, 1e9, -1e9, -1e9], boxes = [];
      for (i = 0; i < ls.length; i++) {
        var lr = ls[i].getBoundingClientRect(); if (!lr.width) continue;
        var b = { x: lr.left - er.left, y: lr.top - er.top, w: lr.width, h: lr.height, ch: ls[i].textContent, dot: ls[i].classList.contains('dot') };
        boxes.push(b); bx[0] = Math.min(bx[0], b.x); bx[1] = Math.min(bx[1], b.y); bx[2] = Math.max(bx[2], b.x + b.w); bx[3] = Math.max(bx[3], b.y + b.h);
      }
      if (boxes.length) {
        var ox = Math.floor(bx[0] - 10), oy = Math.floor(bx[1] - 10), ow = Math.ceil(bx[2] - ox + 10), oh = Math.ceil(bx[3] - oy + 10);
        var off = document.createElement('canvas'); off.width = ow; off.height = oh;
        var oc = off.getContext('2d'); oc.textAlign = 'center'; oc.textBaseline = 'middle';
        for (i = 0; i < boxes.length; i++) {
          var bb = boxes[i];
          oc.font = '700 ' + Math.round(bb.h) + 'px "Space Grotesk", "Pretendard Variable", system-ui, sans-serif';
          oc.fillStyle = bb.dot ? '#f00' : '#fff';
          oc.fillText(bb.ch, bb.x - ox + bb.w / 2, bb.y - oy + bb.h / 2);
        }
        var dd = oc.getImageData(0, 0, ow, oh).data, pts = [], stp = phone ? 2 : 1.6;
        for (var yy = 0; yy < oh; yy += stp) for (var xx = 0; xx < ow; xx += stp) {
          var ix = ((yy | 0) * ow + (xx | 0)) * 4;
          if (dd[ix + 3] > 150) pts.push(xx + ox, yy + oy, dd[ix + 1] < 100 ? 1 : 0);
        }
        var keep = Math.min(1, (phone ? 700 : 1100) / Math.max(1, pts.length / 3));
        for (i = 0; i < pts.length; i += 3) {
          if (rnd() > keep) continue;
          var px = pts[i], py = pts[i + 1], dx = px - CX, dy = py - CY, dl = Math.sqrt(dx * dx + dy * dy) || 1, sp2 = (220 + Math.pow(rnd(), 0.7) * 1000) * s;
          grain(px, py, dx / dl * sp2 + (rnd() - 0.5) * 260 * s, dy / dl * sp2 + (rnd() - 0.5) * 260 * s - 120 * s,
            pts[i + 2] ? 0 : rnd() < 0.62 ? 5 : rnd() < 0.5 ? 2 : 4, 0.9 + Math.pow(rnd(), 1.5) * 2.2, 0.9 + rnd() * 0.9, rnd() < 0.16);
        }
      }
    } catch (e) { /* the ring alone is enough */ }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function drawDust(now, dt) {
    var tt = Math.max(0, (now - tB) / 1000), i, c, p, list;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1;
    if (fin && tt < 0.1) {                                                                      // the whole ring goes in the first instant, as the dust leaves it
      var q = 1 - tt / 0.1;
      ctx.lineCap = 'round'; ctx.strokeStyle = css([34, 190, 124], 0.85 * q); ctx.lineWidth = cur.tw * q;
      ctx.beginPath(); ctx.arc(CX, CY, cur.Rr * (1 + 0.22 * (1 - q)), 0, TAU); ctx.stroke();
    }
    if (tt < 0.35) {                                                                            // and a soft flash where it was
      var fa = 0.34 * Math.pow(1 - tt / 0.35, 1.5), g = ctx.createRadialGradient(CX, CY, 0, CX, CY, cur.Rr * 1.9);
      g.addColorStop(0, 'rgba(235,255,245,' + fa.toFixed(3) + ')'); g.addColorStop(1, 'rgba(235,255,245,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    var drag = Math.exp(-dt * 2.3), grav = 110 * dt;
    for (c = 0; c < bins.length; c++) {
      list = bins[c]; if (!list) continue;
      ctx.fillStyle = DUST[c];
      for (i = 0; i < list.length; i++) {
        p = list[i]; var age = tt / p.life; if (age >= 1) continue;
        p.vx *= drag; p.vy = p.vy * drag + grav; p.x += p.vx * dt; p.y += p.vy * dt;
        var tw2 = 0.5 + 0.5 * Math.sin(tt * p.f + p.ph), al = Math.pow(1 - age, 1.1) * (0.4 + 0.6 * tw2);
        if (al < 0.02) continue;
        var sz = p.z * (1 - 0.35 * age);
        if (p.st && tw2 > 0.55) {                                                               // a glint: a soft light and a small cross of light
          var G = sz * 7; ctx.globalAlpha = al * tw2; ctx.drawImage(glow[c], p.x - G / 2, p.y - G / 2, G, G);
          var L = sz * 4.2, T = Math.max(0.6, sz * 0.32); ctx.fillRect(p.x - L / 2, p.y - T / 2, L, T); ctx.fillRect(p.x - T / 2, p.y - L / 2, T, L);
        }
        ctx.globalAlpha = al; ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  }

  function startOut(fast) {
    if (outT || done) return;
    outT = performance.now(); outDur = fast ? 350 : 550;
    el.classList.add('out'); if (fast) el.classList.add('fast');
    release();                                                                                  // the page's text and its 3D ring come in while the film dissolves
    setTimeout(end, outDur + 160);
  }
  function end() {
    if (done) return; done = true; cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    html.style.overflow = prevOverflow; html.classList.remove('intro-on', 'intro-hold'); api.active = false; release();
    if (el.parentNode) el.parentNode.removeChild(el);
  }
  /* every way in bursts it: a tap or click, a swipe, the mouse wheel, or a key (the keys that would scroll the page, Enter, Esc) */
  var KEYS = { Escape: 1, Enter: 1, ' ': 1, ArrowDown: 1, PageDown: 1, End: 1 }, ty0 = null;
  function onKey(e) { if (KEYS[e.key]) { e.preventDefault(); burst(); } }
  el.addEventListener('pointerdown', function () { burst(); });
  el.addEventListener('wheel', function () { burst(); }, { passive: true });
  el.addEventListener('touchstart', function (e) { ty0 = e.touches && e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
  el.addEventListener('touchmove', function (e) { if (ty0 != null && e.touches && e.touches[0] && Math.abs(e.touches[0].clientY - ty0) > 10) burst(); }, { passive: true });
  document.addEventListener('keydown', onKey, true);
  setTimeout(function () { if (!done && !outT) { fl.dom = fl.fonts = fl.stage = fl.load = true; forced = true; if (document.hidden) startOut(true); } }, (MAX + 1) * 1000);
  setTimeout(function () { if (!done && !ready && !outT) startOut(true); }, (MAX + 8) * 1000);  // animation frames never came (a tab in the background): the page is released

  layout(); raf = requestAnimationFrame(frame);
})();
