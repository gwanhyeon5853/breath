/* BREATH — the opening film of the app's front page (the "loading screen").
 *
 * What you see: a dark forest-green screen, ten rounded pieces drawing a ring, a breath in and a breath out (particles gather on the
 * ring, then drift away), the word BREATH inside it, a count that follows the REAL loading (page · fonts · 3D scene · everything else),
 * and, when all of that is ready, the ten pieces close ranks into ONE ring — the same thing the page's 3D ring does on the last screen —
 * and the film dissolves into the page, whose ring then builds itself.
 *
 * When it plays (the inline script in index.html's <head> decides and sets html.intro-on):
 *   once per browser session, only when the page is opened on its front page (#/ or no hash), not with reduced motion or data-saver.
 *   The intro page (about/) plays the same film too — on its own session mark (data-key on #intro), only when opened without a #hash.
 *   ?intro in the address forces it again (to show it to someone).  A tap, click, Esc, Enter or Space skips it.
 * Fail-safes: it never waits longer than MAX seconds for anything; if this script dies, css/intro.css clears the screen after 16 s.
 * The page (js/pages/landing.js) talks to it through window.BreathIntro:  active · stageReady() · onReveal(fn).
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
  try { sessionStorage.setItem(el.getAttribute('data-key') || 'breath.intro', '1'); } catch (e) { /* private mode */ }       // each page (the app, the intro page) has its own "already shown" mark

  var TAU = Math.PI * 2, MIN = 2.0, MAX = 8, PERIOD = 2.4, T0 = 0.35;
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
    ? { inn: '들이쉬세요', out: '내쉬세요', tag: '잠시 숨을 고르세요.<br>주도권을 되찾으세요.', skip: touch ? '탭하면 건너뛰기' : '클릭하면 건너뛰기' }
    : { inn: 'Breathe in', out: 'Breathe out', tag: 'Take a breath.<br>Take back control.', skip: touch ? 'Tap to skip' : 'Click to skip' };
  el.lang = lang;
  var cueEl = el.querySelector('.in-cue'), cueT = el.querySelector('.in-cue span'), tagEl = el.querySelector('.in-tag'), skipEl = el.querySelector('.in-skip'), cntEl = el.querySelector('.in-n');
  if (tagEl) tagEl.innerHTML = TXT.tag;
  if (skipEl) skipEl.textContent = TXT.skip;
  if (cueT) cueT.textContent = TXT.inn;

  /* ---- what "loaded" means: the page is drawn, the fonts are in, the 3D scene is ready (js/pages/landing.js tells us), the window finished loading ---- */
  var prevOverflow = html.style.overflow; html.style.overflow = 'hidden';
  try {
    if (document.fonts && document.fonts.load) {
      var want = [document.fonts.load('700 40px "Space Grotesk"', 'BREATH')];
      want.push(document.fonts.load('600 16px "Pretendard Variable"', lang === 'ko' ? '들이쉬세요내쉬세요잠시숨을고르세요주도권을되찾으세요탭하면클릭건너뛰기' : 'Breathe in out'));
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
  var forced = false;

  function frame(now) {
    if (done) return;
    raf = requestAnimationFrame(frame);
    if (t0 < 0) { t0 = now; last = now; }                                                       // the film's clock starts with its first drawn frame
    var t = (now - t0) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now;
    layout();
    if (t > MAX && !forced) { forced = true; fl.dom = fl.fonts = fl.stage = fl.load = true; }

    /* breath: 0 = all out, 1 = all in; the first breath in starts a moment after the ring has begun to draw */
    var x = (t - T0) / PERIOD, br = t < T0 ? 0 : 0.5 - 0.5 * Math.cos(TAU * x), inhale = t < T0 || (x - Math.floor(x)) < 0.5;
    var fuse = fin ? sstep(0, 0.75, (now - tFin) / 1000) : 0, brE = fin ? lerp(br, 0.72, fuse) : br;

    /* the count follows the real loading, but never runs ahead of the film; the last stretch waits for everything */
    var all = fl.dom && fl.fonts === true && fl.stage && fl.load;
    var real = 0.1 + (fl.dom ? 0.28 : 0) + (fl.fonts ? 0.2 : 0) + (fl.stage ? 0.32 : 0), cap = 0.9 * sstep(0.1, MIN, t), tgt = Math.min(cap, real);
    if (all && t >= MIN) tgt = 1; else if (t >= MIN) tgt = Math.min(real, 0.9 + 0.07 * (1 - Math.exp(-(t - MIN) / 2.5)));
    if (outT) tgt = 1;
    shown += (tgt - shown) * (1 - Math.exp(-dt * (all && t >= MIN ? 6.5 : 4.5))); if (shown > 0.9985) shown = 1;   // once everything is ready the last stretch is quicker
    if (!fin && !outT && all && t >= MIN && shown >= 0.985) { fin = true; tFin = now; shown = 1; el.classList.add('fin'); }
    if (fin && !outT && (now - tFin) / 1000 > 1.05) startOut(false);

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
  function startOut(fast) {
    if (outT || done) return;
    outT = performance.now(); outDur = fast ? 450 : 850;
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
  function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startOut(true); } }
  el.addEventListener('click', function () { startOut(true); });
  document.addEventListener('keydown', onKey, true);
  setTimeout(function () { if (!done && !outT) { fl.dom = fl.fonts = fl.stage = fl.load = true; forced = true; if (document.hidden) startOut(true); } }, (MAX + 1) * 1000);
  setTimeout(function () { if (!done) startOut(true); }, (MAX + 8) * 1000);                    // even if animation frames never come (background tab), the page is released

  layout(); raf = requestAnimationFrame(frame);
})();
