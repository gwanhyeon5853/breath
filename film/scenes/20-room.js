/* BREATH film — the room where it is fought out: the light, the opponent and its shadow on the wall, its speech bubble, the captions, the days and the HP.
 *
 *   ROOM.mood(t, d, v)                      0 = the opponent's turn (dark, plum), 1 = mine (green), blended over d
 *   ROOM.lum(t, d, v)                       how bright it is
 *   ROOM.wall(t, d, { s, x, y, o })         its shadow on the wall: how large, where, how dark
 *   ROOM.quake(t, k)                        everything shakes once
 *   ROOM.caption(a, b, title, sub)          what this is, and how it helps (from a to b)
 *   ROOM.bubble(a, b, text)                 what the opponent says; a syllable at a time, each one moves its mouth
 *   ROOM.label(t, text)                     a short word of success next to it
 *   HUD.set(t, d, days, hp)                 days left until D-DAY and its HP (HP = days to go x 10, as in the app: 7 for a day without vaping, 1 for each tick of the checklist)
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, V = window.VILLAIN, { E, clamp, lerp, el, css, mix } = L;
  const A0 = TL.at('culprit'), A1 = TL.end('ko');
  const T = { mood: [], lum: [], wall: [], quakes: [], caps: [], bubbles: [], labels: [], hud: [] }, order = (a) => a.sort((p, q) => p.t - q.t);
  const track = (list, base, t) => { let r = Object.assign({}, base); for (const k of list) { if (t < k.t) break; const f = k.d > 0 ? E.inOutSine((t - k.t) / k.d) : 1; for (const n in k.v) r[n] = lerp(r[n], k.v[n], f); } return r; };
  const R = (window.ROOM = {
    T,
    mood(t, d, v) { T.mood.push({ t, d, v: { m: v } }); order(T.mood); }, lum(t, d, v) { T.lum.push({ t, d, v: { l: v } }); order(T.lum); },
    wall(t, d, v) { T.wall.push({ t, d, v }); order(T.wall); }, quake(t, k = 1) { T.quakes.push({ t, k }); },
    caption(a, b, title, sub, o) { T.caps.push(Object.assign({ a, b, title, sub }, o)); MARK('caption', a); },
    bubble(a, b, text, o) { T.bubbles.push(Object.assign({ a, b, text }, o)); },
    label(t, text, o) { T.labels.push(Object.assign({ t, text }, o)); },
    quakeAt(t) { let x = 0, y = 0; for (const q of T.quakes) { const u = t - q.t; if (u < 0 || u > 0.6) continue; const a = q.k * 17 * Math.exp(-u * 9); x += a * Math.sin(u * 97); y += a * Math.cos(u * 81); } return [x, y]; },
  });
  const H = (window.HUD = { set(t, d, days, hp, o) { T.hud.push(Object.assign({ t, d, days, hp }, o)); order(T.hud); }, from: 1e9, to: 1e9 });
  H.at = (t) => { let d = 30, hp = 300, g = 300, heal = 0; for (const k of T.hud) { if (t < k.t) break; const u = E.inOut3((t - k.t) / Math.max(0.001, k.d)), late = E.inOut3((t - k.t - 0.28) / Math.max(0.2, k.d)); d = lerp(d, k.days, u); g = k.hp > hp ? lerp(hp, k.hp, u) : lerp(g, k.hp, late); if (k.hp > hp + 1) heal = 1 - clamp((t - k.t - k.d) / 0.5); hp = lerp(hp, k.hp, u); } return { d, hp, g: Math.max(g, hp), heal }; };

  const style = document.createElement('style');
  style.textContent = `
  .rm-cap { position: absolute; left: 40px; right: 40px; text-align: center; white-space: nowrap; will-change: transform, opacity; }
  .rm-t { font-weight: 840; letter-spacing: -0.045em; line-height: 1; color: #fff; text-shadow: 0 6px 30px rgba(3, 16, 12, .45); }
  .rm-s { font-weight: 640; letter-spacing: -0.025em; line-height: 1; color: #A9F5E5; text-shadow: 0 4px 22px rgba(3, 16, 12, .5); }
  .rm-bub { position: absolute; left: 0; top: 0; will-change: transform; } .rm-bub svg { position: absolute; left: 0; top: 0; overflow: visible; filter: drop-shadow(0 22px 44px rgba(8, 0, 12, .5)); }
  .rm-bt { position: absolute; white-space: nowrap; font-weight: 860; letter-spacing: -0.04em; line-height: 1; color: #3A0F45; }
  .rm-lab { position: absolute; left: 0; top: 0; font-weight: 840; letter-spacing: -0.04em; font-size: 70px; line-height: 1; color: #A9F5E5; white-space: nowrap; text-shadow: 0 6px 24px rgba(3, 16, 12, .55); }
  .rm-hud { position: absolute; left: 80px; top: 232px; width: 920px; height: 110px; }
  .rm-d { position: absolute; left: 0; top: 0; font: 700 74px/1 'Space Grotesk', sans-serif; letter-spacing: -0.03em; color: #fff; white-space: nowrap; }
  .rm-h { position: absolute; right: 0; top: 6px; display: flex; align-items: baseline; gap: 14px; font: 700 66px/1 'Space Grotesk', sans-serif; letter-spacing: -0.02em; color: #fff; white-space: nowrap; } .rm-h span.l { font: 800 40px/1 'Pretendard Variable', sans-serif; color: #FFB19F; letter-spacing: 0; }
  .rm-b { position: absolute; left: 0; top: 84px; width: 920px; height: 26px; border-radius: 13px; background: rgba(255, 255, 255, .16); overflow: hidden; } .rm-b i { position: absolute; left: 0; top: 0; height: 100%; border-radius: 13px; }
  `;
  document.head.appendChild(style);

  /* ---------- the light in the room ---------- */
  const PLUM = ['#54195C', '#1B0822'], DIM = ['#1E5A48', '#06120F'], DAY = ['#4BB592', '#16493A'];
  let bg, wall, wg, host;
  F.scene({
    id: 'room', start: A0, end: A1, pre: 0, post: 0.4, z: 5,
    build(e) { bg = el('div', 'full', e); wall = el('canvas', 'cv', e); wall.width = 540; wall.height = 960; wg = wall.getContext('2d'); },
    frame(lt, t) {
      const m = track(T.mood, { m: 0 }, t).m, l = track(T.lum, { l: 0 }, t).l, c = V.poseAt(t).pose, q = R.quakeAt(t);
      const at = (k) => mix(PLUM[k], mix(DIM[k], DAY[k], clamp(l - 1)), m), dark = clamp(l) * (1 - 0.72 * 4 * m * (1 - m));       // (from plum to green through the dark, not through grey)
      const cy = clamp((c.floor - c.px * 1.15) / F.H) * 100, a = mix('#000000', at(0), dark), b = mix('#000000', at(1), dark);
      css(bg, { background: `radial-gradient(ellipse 88% 60% at ${(50 + (c.x - 540) / 21).toFixed(2)}% ${cy.toFixed(2)}%, ${a} 0%, ${mix(a, b, 0.52)} 46%, ${b} 100%)`, transform: `translate(${(q[0] * 0.4).toFixed(2)}px,${(q[1] * 0.4).toFixed(2)}px) scale(1.03)` }); css(this.el, { opacity: (1 - E.inOutSine((t - A1) / 0.2)).toFixed(3) });
    },
  });

  /* ---------- the opponent, and its shadow on the wall behind ---------- */
  F.scene({
    id: 'villain', start: A0, end: A1, pre: 0, post: 0.4, z: 20, uses3d: true,
    build(e) { host = el('div', 'full', e); },
    async enter() { await V.mount(host); },
    exit() { V.destroy(); },
    frame(lt, t) {
      const q = V.frame(t), k = R.quakeAt(t), w = track(T.wall, { s: 1.6, x: 0, y: -40, o: 0, crowd: 0 }, t); if (!q) return;
      css(host, { transform: `translate(${k[0].toFixed(2)}px,${k[1].toFixed(2)}px)`, opacity: (q.pose.o * (1 - E.inOutSine((t - A1 + 0.06) / 0.2))).toFixed(3), filter: q.lamp.dim < 0.995 ? `brightness(${q.lamp.dim.toFixed(3)})` : 'none' });
      const broken = V.A.brk && t >= V.A.brk.t;
      requestAnimationFrame(() => {                                          // after the 3D has drawn itself
        wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, 540, 960); if (w.o < 0.01 || broken || !V.canvas) return;
        wg.save(); wg.globalAlpha = w.o; wg.filter = `brightness(0) blur(${(5 * w.s).toFixed(1)}px)`; const s = w.s / 2, x = q.pose.x, y = q.pose.floor;
        for (const c of w.crowd > 0.01 ? [[-330, 30, 0.86], [330, 40, 0.84], [-620, 60, 0.8], [620, 70, 0.78], [0, 0, 1]] : [[0, 0, 1]]) { const z = s * (c[2] === 1 ? 1 : c[2]), ox = c[0] * (w.crowd || 0); wg.setTransform(z, 0, 0, z, (x + w.x + ox) / 2 - x * z, (y + w.y + c[1]) / 2 - y * z); wg.drawImage(V.canvas, 0, 0, F.W, F.H); }
        wg.restore();
      });
    },
  });

  /* ---------- words ---------- */
  /* which vowel each letter of a line is spoken with ('' = none: in English only the vowels count, one for each syllable) */
  const HAN = ['a', 'e', 'a', 'e', 'eo', 'e', 'eo', 'e', 'o', 'a', 'e', 'e', 'o', 'u', 'eo', 'e', 'i', 'u', 'eu', 'i', 'i'];
  const vowels = (s) => { const L2 = [...s].filter((c) => /[\p{L}\p{N}]/u.test(c)), all = [...s]; let prev = ''; const out = []; all.forEach((c, k) => { if (!/[\p{L}\p{N}]/u.test(c)) { prev = ''; return; } const h = c.charCodeAt(0) - 0xAC00; if (h >= 0 && h < 11172) { out.push(HAN[Math.floor(h / 28) % 21]); return; } const v = /[aeiouy]/i.test(c), last = !/[\p{L}]/u.test(all[k + 1] || ' '), mute = /e/i.test(c) && last && k > 1 && !/[aeiou]/i.test(all[k - 1]) && /[aeiouy]/i.test(all.slice(Math.max(0, k - 3), k - 1).join('')); out.push(v && !prev && !mute ? { a: 'a', e: 'e', i: 'i', o: 'o', u: 'eo', y: 'i' }[c.toLowerCase()] : ''); prev = v ? c : ''; }); return out.length === L2.length ? out : L2.map(() => 'a'); };
  const fit = (d, size, max) => { d.style.fontSize = size + 'px'; const w = d.scrollWidth || d.getBoundingClientRect().width; if (w > max) d.style.fontSize = (size * max / w).toFixed(2) + 'px'; };
  F.scene({
    id: 'words', start: A0, end: A1, pre: 0, post: 0.4, z: 40,
    build(e) {
      T.caps.forEach((c) => {
        c.e = el('div', 'full', e); c.te = el('div', 'rm-cap rm-t', c.e); c.te.textContent = c.title; if (c.mint) c.te.style.color = '#A9F5E5'; if (c.sub) { c.se = el('div', 'rm-cap rm-s', c.e); c.se.textContent = c.sub; }
      });
      T.bubbles.forEach((b) => {
        b.e = el('div', 'rm-bub', e); b.e.innerHTML = '<svg width="10" height="10"><path fill="#FFC4E2"/></svg>'; b.p = b.e.querySelector('path'); b.te = el('div', 'rm-bt', b.e); b.ch = L.split(b.te, b.text);
        const n = b.ch.filter((c) => !/sp/.test(c.className) && /[\p{L}\p{N}]/u.test(c.textContent)).length, per = b.per || Math.min(0.085, (b.b - b.a - 0.33) / Math.max(1, n)), from = b.a + (b.wait == null ? 0.06 : b.wait), says = [], vow = vowels(b.text); let i = 0;
        b.on = b.ch.map((c) => { const t = from + i * per; if (/[\p{L}\p{N}]/u.test(c.textContent)) { if (vow[i]) says.push([t, vow[i]]); i++; } return t; });
        V.say(says.map((x) => x[0])); says.forEach(([t, v], k) => MARK('blip', t, { k, n: says.length, v, ask: /\?\s*$/.test(b.text), big: !!b.shout, line: T.bubbles.indexOf(b) })); b.done = from + i * per;
      });
      T.labels.forEach((c) => { c.e = el('div', 'rm-lab', e); c.e.textContent = c.text; });
    },
    layout() {
      T.caps.forEach((c) => { fit(c.te, c.size || 90, 960); L.toBaseline(c.te, c.y || 438); if (c.se) { fit(c.se, c.sSize || 48, 960); L.toBaseline(c.se, (c.y || 438) + (c.sSize ? 84 : 72)); } });
      T.bubbles.forEach((b) => {
        fit(b.te, b.size || 88, 840); const w = Math.ceil(b.te.getBoundingClientRect().width), h = 168, W = w + 112, r = 44, x = clamp((b.x || 540) - W / 2, 46, F.W - 46 - W), y = b.y || 376, tip = b.tip || [560, y + h + 62], tx = clamp(tip[0] - x, r + 46, W - r - 46), ty = tip[1] - y, qx = tip[0] - x;
        b.p.setAttribute('d', `M${r} 0H${W - r}a${r} ${r} 0 0 1 ${r} ${r}V${h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${tx + 34}Q${tx + 14} ${h + 30} ${qx} ${ty}Q${tx - 30} ${h + 34} ${tx - 30} ${h}H${r}a${r} ${r} 0 0 1 ${-r} ${-r}V${r}a${r} ${r} 0 0 1 ${r} ${-r}Z`);
        css(b.te, { left: '56px', top: '0px' }); L.toBaseline(b.te, h / 2 + 31); b.at = [x, y]; b.org = [qx, ty];
      });
      T.labels.forEach((c) => { const max = c.max || 320; fit(c.e, 70, max); c.px = c.side < 0 ? (c.edge || 396) - c.e.getBoundingClientRect().width : c.edge || 690; });
    },
    frame(lt, t) {
      for (const c of T.caps) {
        const on = t >= c.a - 0.01 && t < c.b + 0.12; css(c.e, { display: on ? '' : 'none' }); if (!on) continue;
        const go = clamp((t - c.b) / 0.1), one = (d, at, hi) => { const u = (t - at) / 0.26; css(d, { opacity: (clamp(u * 2.4) * (1 - go)).toFixed(3), transform: `translate3d(0,${((1 - E.outBack(u, 1.6)) * hi).toFixed(2)}px,0)` }); };
        one(c.te, c.a, 34); if (c.se) one(c.se, c.a + 0.09, 26);
      }
      for (const b of T.bubbles) {
        const on = t >= b.a && t < b.b + 0.1; css(b.e, { display: on ? '' : 'none' }); if (!on) continue;
        const q = R.quakeAt(t), u = (t - b.a) / 0.24, s = (0.55 + 0.45 * E.outBack(u, 2.2)) * (1 - 0.35 * E.in2((t - b.b) / 0.1)), sh = b.shout && t < b.done + 0.1 ? 5 : 0;
        css(b.e, { transformOrigin: `${b.org[0].toFixed(1)}px ${b.org[1].toFixed(1)}px`, transform: `translate3d(${(b.at[0] + q[0] + sh * Math.sin(t * 90)).toFixed(2)}px,${(b.at[1] + q[1] + sh * Math.cos(t * 77)).toFixed(2)}px,0) scale(${s.toFixed(4)}) rotate(${(b.rot || 0) * clamp(u)}deg)`, opacity: (clamp(u * 3.5) * (1 - clamp((t - b.b) / 0.1))).toFixed(3) });
        b.ch.forEach((c, i) => css(c, { visibility: t >= b.on[i] - 0.001 ? 'visible' : 'hidden' }));
      }
      for (const c of T.labels) {
        const q = t - c.t, on = q >= 0 && q < (c.d || 0.95); css(c.e, { display: on ? '' : 'none' }); if (!on) continue;
        const u = E.outBack(q / 0.22, 2.4); css(c.e, { transform: `translate3d(${c.px.toFixed(1)}px,${((c.y || 700) - 46 * E.out3(q / 0.9)).toFixed(2)}px,0) scale(${(0.5 + 0.5 * u).toFixed(4)})`, transformOrigin: c.side < 0 ? '100% 100%' : '0 100%', opacity: (clamp(q / 0.07) * (1 - clamp((q - (c.d || 0.95) + 0.18) / 0.18))).toFixed(3) });
      }
    },
  });

  /* ---------- the days and the HP ---------- */
  let hd, hn, dn, dday, fill, ghost, bar, ho, doo, num;
  F.scene({
    id: 'hud', start: A0, end: A1, pre: 0, post: 0.4, z: 42,
    build(e) {
      hd = el('div', 'rm-hud', e); const d = el('div', 'rm-d', hd); d.appendChild(document.createTextNode('D-')); dn = el('span', '', d); doo = L.odo(dn, { digits: 2, blur: 3 }); dday = el('span', '', d); dday.textContent = 'DAY';
      const h = (num = el('div', 'rm-h', hd)); el('span', 'l', h).textContent = 'HP'; hn = el('span', '', h); ho = L.odo(hn, { digits: 3, blur: 2 });
      bar = el('div', 'rm-b', hd); ghost = el('i', '', bar, { background: '#fff' }); fill = el('i', '', bar, { background: 'linear-gradient(90deg, #FF5B3E, #FF9C86)' });
    },
    frame(lt, t) {
      const q = H.at(t), show = E.out3((t - H.from) / 0.3) * (1 - clamp((t - H.to) / 0.25)), k = R.quakeAt(t), zero = q.d < 0.5; css(hd, { opacity: show.toFixed(3), transform: `translate3d(${(k[0] * 0.5).toFixed(2)}px,${((1 - E.outBack((t - H.from) / 0.34, 1.4)) * -50 + k[1] * 0.5).toFixed(2)}px,0)` }); if (show <= 0) return;
      doo.set(q.d); ho.set(q.hp); css(dn, { display: zero ? 'none' : '' }); css(dday, { display: zero ? '' : 'none' });
      css(fill, { width: (q.hp / 3).toFixed(3) + '%', background: q.heal > 0.01 ? `linear-gradient(90deg, ${mix('#FF5B3E', '#D43BFF', q.heal)}, ${mix('#FF9C86', '#FF9CF0', q.heal)})` : 'linear-gradient(90deg, #FF5B3E, #FF9C86)' }); css(ghost, { width: (q.g / 3).toFixed(3) + '%' });
    },
  });
})();
