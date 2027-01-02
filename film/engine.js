/* BREATH film — the timeline.
 *
 * Each scene registers itself with FILM.scene({ … }) (see film/scenes/). The film is a stack of scene layers, 1080 × 1920 film pixels.
 * Nothing moves by itself: FILM.frame(i) puts every scene at the moment i / 30 s, lets the app's 3D vape draw one frame on the film's clock
 * (film/clock.js) and resolves when the picture is ready to be taken. tools/render.py calls it for every frame in order and saves what the
 * screen shows; tools/encode.html turns those pictures and the sound (film/sound.js) into an MP4.
 *
 *   FILM.scene({
 *     id, start, end,            the seconds it is on screen; pre / post keep it a little longer on either side (for transitions)
 *     z,                         stacking order (higher is in front)
 *     stateful,                  true when it has animation state of its own (the 3D vape): it is then always stepped frame by frame from its start
 *     async build(el),           make its DOM once, inside its own full-frame layer el
 *     async enter(),             its first frame on screen (mount the 3D here)
 *     frame(lt, t),              draw it at local time lt = t − start (may be negative during pre)
 *     exit(),                    after its last frame
 *     cues: [[lt, name, opts]]   its sounds, at local times (film/sound.js makes them)
 *   })
 *
 * Two languages: index.html?lang=en is the English film (the default is Korean). F.tr(ko, en) picks a text, F.shot(name) a real app screen in
 * that language (film/shots/<name>.jpg or <name>_en.jpg). Timing, sound and pictures are the same in both.
 * F.shift: seconds added to every scene registered after it is set; such a scene keeps its own numbers (frame(lt, t) gets t without the shift).
 *
 * In a browser:  film/index.html?t=12.5 shows one moment, ?play=1 plays it (roughly, as fast as the computer can), ?safe=1 shows the Reels safe area.
 */
(function () {
  'use strict';
  const C = window.FILMCLOCK, L = window.FL;
  const Q = new URLSearchParams(location.search);
  const F = (window.FILM = {
    W: 1080, H: 1920, FPS: 30, DUR: TL.dur, shift: 0,
    scenes: [], cues: [], t: -1, i: -1,
    mode: Q.has('render') ? 'render' : Q.has('play') ? 'play' : 'preview',
    q: Q, lang: Q.get('lang') === 'en' ? 'en' : 'ko',
  });
  document.documentElement.lang = F.lang;
  F.tr = (ko, en) => (F.lang === 'en' ? en : ko);
  F.shot = (name) => `shots/${name}${F.lang === 'en' ? '_en' : ''}.jpg`;
  const stage = document.getElementById('film');

  /* ---------- scenes ---------- */
  const ONLY = Q.get('only') ? Q.get('only').split(',') : null;      // ?only=a,b builds just those scenes (to work on them quickly)
  F.scene = (def) => {
    if (ONLY && !ONLY.includes(def.id) && !def.always) return null;   // always: true keeps a scene in every ?only= build (the grain)
    const s = Object.assign({ pre: 0, post: 0, z: 10, stateful: false, cues: [] }, def);
    s.off = F.shift; s.start += s.off; s.end += s.off;                // (s.off is taken off again from the time the scene sees)
    s.el = L.el('div', 'sc sc-' + s.id, stage); s.el.style.zIndex = String(s.z); s.el.style.display = 'none'; s.on = false;
    F.scenes.push(s);
    return s;
  };
  F.cue = (t, name, opts) => F.cues.push([t, name, opts || {}]);

  /* once(key, condition): true the first frame the condition holds (for "at 2.4 s, make the vape do a trick") */
  const fired = new Set();
  F.once = (key, cond) => { if (!cond || fired.has(key)) return false; fired.add(key); return true; };
  /* frame() may start something that takes real time (a new vape texture, a fruit): the picture waits for it */
  let waits = [];
  F.wait = (p) => { if (p && p.then) waits.push(p.catch((e) => console.error('[film wait]', e))); return p; };

  /* ---------- getting ready: build every scene, load the fonts for every letter on screen, decode every picture ---------- */
  let readyP = null;
  F.ready = () => readyP || (readyP = (async () => {
    if (+Q.get('dur') > 0) F.DUR = Math.min(F.DUR, +Q.get('dur'));   // ?dur=S: only the first S seconds
    F.scenes.sort((a, b) => a.start - b.start);
    for (const s of F.scenes) {
      if (s.build) await s.build(s.el);
      for (const [lt, name, o] of s.cues) F.cues.push([s.start + lt, name, o]);
      for (const [a, b, n] of s.blur || []) F.blurAt.push([s.start + a, s.start + b, n, !!s.blurOwn]);
    }
    F.cues.sort((a, b) => a[0] - b[0]);
    await F.loadFonts();
    const imgs = Array.from(stage.querySelectorAll('img'));
    await Promise.all(imgs.map((im) => (im.complete && im.naturalWidth ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = r; })).then(() => im.decode && im.decode().catch(() => {}))));
    if (F.scenes.some((s) => s.uses3d) && window.BREATH && BREATH.vape3d) { try { await BREATH.vape3d.load(); await BREATH.vape3d.fruit(); } catch (e) { console.error('[film] 3D', e); } }
    /* layout(): measuring after the fonts are in. The layer is laid out (but not shown) while it runs, so sizes and positions are real */
    for (const s of F.scenes) if (s.layout) { s.el.style.visibility = 'hidden'; s.el.style.display = ''; try { await s.layout(); } finally { s.el.style.display = 'none'; s.el.style.visibility = ''; } }
    const bad = imgs.filter((im) => !im.naturalWidth).map((im) => im.getAttribute('src'));
    return { w: F.W, h: F.H, fps: F.FPS, dur: F.DUR, frames: Math.round(F.DUR * F.FPS), cues: F.cues.length, missing: bad };
  })());

  /* every letter used in the film, in every weight used, so no letter is drawn in a fallback face and then swapped */
  F.extraText = [];                                    // text drawn into canvases (scenes push it here)
  F.loadFonts = async () => {
    const txt = new Set();
    const add = (s) => { for (const ch of s) txt.add(ch); };
    add(stage.textContent); F.extraText.forEach(add); add('0123456789.,:+-%/·');
    const chars = Array.from(txt).join('');
    const jobs = [];
    for (const w of [300, 400, 500, 600, 700, 800, 900]) {
      jobs.push(document.fonts.load(`${w} 64px "Pretendard Variable"`, chars));
      jobs.push(document.fonts.load(`${w} 64px "Space Grotesk"`, chars.replace(/[^\x20-\x7E]/g, '') || 'A'));
    }
    await Promise.all(jobs.map((j) => j.catch(() => null)));
    await document.fonts.ready;
  };

  /* ---------- one moment ---------- */
  async function show(t) {
    await C.to(t * 1000);
    F.t = t;
    for (const s of F.scenes) {
      const on = t >= s.start - s.pre && t < s.end + s.post;
      if (on && !s.on) { s.on = true; s.el.style.display = ''; if (s.enter) await s.enter(); }
      else if (!on && s.on) { s.on = false; s.el.style.display = 'none'; if (s.exit) s.exit(); }
    }
    for (const s of F.scenes) if (s.on && s.frame) { try { s.frame(t - s.start, t - s.off); } catch (e) { console.error('[film ' + s.id + ']', e); } }
    for (let k = 0; k < 8 && waits.length; k++) { const w = waits; waits = []; await Promise.all(w); }
    C.flush();
    await C.paint();
  }
  F.at = (t) => show(t);                               // any moment (never earlier than the last one)
  F.frame = async (i) => { F.i = i; await show(i / F.FPS); return { i, t: F.t }; };

  /* motion blur where a scene asks for it (blur: [[from, to, pictures]] in its own time): several pictures a frame, spread over half a frame
     (a 180° shutter), averaged by the encoder. A scene with blurOwn: true blurs only its own things: it adds F.shutter (seconds) to the time it places
     them at, and everything else stands still, sharp, at the frame's own time */
  F.blurAt = []; F.shutter = 0;
  F.subsAt = (i) => { const t = i / F.FPS; let k = 1; for (const [a, b, n] of F.blurAt) if (t >= a && t < b) k = Math.max(k, n); return k; };
  F.sub = async (i, j, k) => {
    const t = i / F.FPS, d = (-0.25 + (0.5 * (j + 0.5)) / k) / F.FPS, own = F.blurAt.every(([a, b, n, o]) => o || t < a || t >= b);
    F.i = i; F.shutter = own ? d : 0; await show(Math.max(0, t + (own ? 0 : d))); F.shutter = 0; return { i, j, t: F.t };
  };

  /* jump to a moment for a look (preview): scenes with state of their own are stepped from their start, everything else simply drawn */
  F.seek = async (T) => {
    let from = T;
    for (const s of F.scenes) if (s.stateful && T >= s.start - s.pre && T < s.end + s.post) from = Math.min(from, s.start - s.pre);
    from = Math.max(0, from);
    const n = Math.floor((T - from) * F.FPS + 1e-6);
    for (let k = 0; k <= n; k++) await show(Math.min(T, from + k / F.FPS));
    if (F.t < T) await show(T);
  };

  /* go on to a later moment from where the film is now (several looks in one page: tools/render.py peek). Scenes with state of their own that are on
     screen anywhere between now and T are stepped frame by frame; anything else is simply drawn at T */
  F.go = async (T) => {
    if (F.t < 0) return F.seek(T);
    if (T < F.t) throw new Error('FILM.go: ' + T + ' is earlier than ' + F.t);
    let from = T;
    for (const s of F.scenes) if (s.stateful && T >= s.start - s.pre && F.t < s.end + s.post) from = Math.min(from, Math.max(F.t, s.start - s.pre));
    if (from > F.t + 1e-9) await show(from);
    const t0 = F.t, n = Math.floor((T - t0) * F.FPS + 1e-6);
    for (let k = 1; k <= n; k++) await show(Math.min(T, t0 + k / F.FPS));
    if (F.t < T) await show(T);
  };

  /* ---------- in a browser: look at a moment, or play it ---------- */
  function hud() {
    if (F.mode === 'render' || Q.has('raw')) return;   // no time label on the pictures tools/render.py peek takes
    const bar = L.el('div', 'hud', document.body);
    bar.innerHTML = '<span class="hud-t">0.00</span>';
    return bar.querySelector('.hud-t');
  }
  F.boot = async () => {
    const info = await F.ready();
    if (F.mode === 'render') { window.FILM_READY = info; return; }
    if (Q.has('safe')) document.body.classList.add('safe');
    const label = hud();
    const fit = () => { const k = Math.min(innerWidth / F.W, innerHeight / F.H); stage.style.transform = `scale(${k})`; };
    if (!Q.has('raw')) { document.body.classList.add('fitted'); fit(); addEventListener('resize', fit); }
    if (F.mode === 'play') {
      const t0 = C.realNow(); let busy = false;
      const loop = async () => {
        if (!busy) { busy = true; const t = ((C.realNow() - t0) / 1000) % F.DUR; if (t < F.t) { location.reload(); return; } await show(t); if (label) label.textContent = t.toFixed(2); busy = false; }
        C.realRAF(loop);
      };
      loop();
    } else {
      const T = +Q.get('t') || 0; await F.seek(T); if (label) label.textContent = T.toFixed(2);
    }
    window.FILM_READY = info;
  };
})();
