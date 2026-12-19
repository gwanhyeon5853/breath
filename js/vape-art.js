/* BREATH — "My Vape": the character's artwork
 *
 * The whole character is drawn as inline SVG from a handful of choices (type of vape, colours, pattern,
 * flavour, damage). There are no images, no libraries and nothing is downloaded. The same drawing
 * serves the small design tiles, the big preview, the home screen and the final shatter.
 *
 *   B.vapeArt.svg({ design, color, color2, accent, pattern, flavor, ice, flavorLabel, dmg, hp, anim, label, bottle })  -> '<svg …>'
 *   B.vapeArt.shatter(host, opts, onDone)   plays "crack → burst → pieces fall" and leaves the pile
 *   B.vapeArt.pile(opts)                    the finished pile of pieces, as a static '<svg …>'
 *   B.vapeArt.fruit(flavorId, px)           the little fruit picture used on the bottle and in the flavour chips
 *
 * The seven types are the ones people really call them (disposable, pod system, pod mod, box mod, pen kit,
 * tube mod). Refillable ones come with an e-liquid bottle next to them whose label, colour and fruit follow
 * the flavour. dmg is 0 (brand new) … 1 (about to break); the face and the cracks follow it. hp is the liquid
 * level. Everything cosmetic — no brand names, nothing medical.
 */
(function () {
  const B = window.BREATH;
  const W = 240, H = 320, GROUND = 296;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const f1 = (n) => String(Math.round(n * 10) / 10);
  const P = (x, y) => f1(x) + ',' + f1(y);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- colour maths ---------- */
  const hex2rgb = (h) => {
    h = String(h || '#888888').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return isNaN(n) ? [136, 136, 136] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    if (s === 0) { const v = l * 255; return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = ((t % 1) + 1) % 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }
  const shade = (hex, dl, ds = 0) => { const [h, s, l] = rgb2hsl(...hex2rgb(hex)); return rgb2hex(...hsl2rgb(h, clamp(s + ds, 0, 1), clamp(l + dl, 0, 1))); };
  const mix = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  const lum = (hex) => { const [r, g, b] = hex2rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const prng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ---------- colours: eight to a row, one family per row ---------- */
  const PALETTE = [
    ['Black', '#202428'], ['Gunmetal', '#3A424A'], ['Graphite', '#59626A'], ['Titanium', '#8E9AA3'], ['Slate', '#6F8798'], ['Silver', '#C3CAD0'], ['Pearl', '#F2F3F1'], ['Cream', '#F6EBD2'],
    ['Maroon', '#5C1A2B'], ['Burgundy', '#7A2438'], ['Ruby', '#E2434B'], ['Rust', '#B5502F'], ['Coral', '#FF7A66'], ['Blush', '#FFC2A1'], ['Baby Pink', '#F9C6D9'], ['Rose Gold', '#E0A99A'],
    ['Hot Pink', '#F0489B'], ['Neon Pink', '#FF4FD8'], ['Fuchsia', '#C2268A'], ['Pink', '#F287B7'], ['Rose', '#E9728E'], ['Orchid', '#C257C9'], ['Mauve', '#B08AA6'], ['Violet', '#8C5BD6'],
    ['Lilac', '#D3B8F0'], ['Lavender', '#B9A7E8'], ['Indigo', '#5B5FD6'], ['Navy', '#1F2D5C'], ['Cobalt', '#2D5BD6'], ['Blue', '#3F7BE8'], ['Electric Blue', '#1F8BFF'], ['Sky', '#6CB6F2'],
    ['Ice Blue', '#BFE3F7'], ['Aqua', '#4FC3E0'], ['Turquoise', '#2BC9C0'], ['Teal', '#2FA39A'], ['Seafoam', '#A8E6CF'], ['Mint', '#7ED4B6'], ['Pistachio', '#C6E2A0'], ['Sage', '#A9BFA2'],
    ['Neon Green', '#5CFF7A'], ['Lime', '#B7DB4E'], ['Leaf', '#4FB36B'], ['Emerald', '#178F5B'], ['Forest', '#2F6B4A'], ['Olive', '#7C8A3E'], ['Sand', '#D9C3A0'], ['Champagne', '#E8D3B0'],
    ['Neon Orange', '#FF7A1A'], ['Tangerine', '#FF9A3D'], ['Amber', '#F5B83D'], ['Gold', '#D4A83A'], ['Sunny', '#F7DA4B'], ['Butter', '#FBE67A'], ['Brown', '#8B5E3C'], ['Mocha', '#6B4A3A'],
  ].map(([name, hex]) => ({ name, hex }));

  /* two-tone fades: top colour → bottom colour */
  const GRADIENTS = [
    ['Sky Fade', '#9ED8FF', '#2F6BE0'], ['Sunset', '#FFB36B', '#E2434B'], ['Pink Haze', '#FFB3D9', '#B779F2'], ['Peach Glow', '#FFD6A5', '#FF7A9C'],
    ['Mint Frost', '#D5FFF0', '#3BC9A8'], ['Lime Fade', '#E4F88A', '#2FBF71'], ['Violet Dusk', '#C9A7FF', '#5B3FB5'], ['Ocean', '#5EE0E8', '#1F4FBF'],
    ['Aurora', '#6FF2C5', '#7A5CF2'], ['Lava', '#FFC24D', '#D12F3C'], ['Midnight', '#5B6B9A', '#12162B'], ['Pastel Sky', '#FFC8F0', '#8FD2FF'],
    ['Mango Glow', '#FFE066', '#FF6A3D'], ['Rose Gold Fade', '#F8D3C4', '#C98A8A'],
    ['Black & White', '#F4F4F1', '#1F2326'], ['Steel', '#E6EBEF', '#5E6C78'], ['Champagne Gold', '#FFF0C7', '#C9962E'], ['Espresso', '#E9CDA8', '#5A3621'],
    ['Cherry Cola', '#FF5470', '#4A1222'], ['Neon Night', '#FF4FD8', '#2A1A66'], ['Tropic Fade', '#FFE14D', '#13A89A'], ['Melon Pop', '#FF7088', '#3DBE6E'],
    ['Fire & Ice', '#FF5A3C', '#4EB8FF'], ['Matcha Latte', '#F3ECD8', '#6E9B4C'],
  ].map(([name, hex, hex2]) => ({ name, hex, hex2 }));

  const ACCENTS = [
    ['White', '#FFFFFF'], ['Black', '#1F2326'], ['Gold', '#E3B13C'], ['Silver', '#D6DCE0'], ['Rose Gold', '#E0A99A'], ['Bronze', '#B77A45'],
    ['Coral', '#FF6F61'], ['Pumpkin', '#FF8A2B'], ['Lime', '#A6D63B'], ['Neon Green', '#6BFF7F'], ['Mint', '#7ED4B6'], ['Teal', '#1FA89D'],
    ['Sky', '#4EA8F5'], ['Electric Blue', '#2D9BFF'], ['Violet', '#8C5BD6'], ['Pink', '#F06CA6'], ['Hot Pink', '#FF4FA3'], ['Red', '#E0373F'],
  ].map(([name, hex]) => ({ name, hex }));

  const PATTERNS = [
    { id: 'none', label: 'Plain' }, { id: 'stripes', label: 'Stripes' }, { id: 'dots', label: 'Dots' }, { id: 'checks', label: 'Checks' },
    { id: 'zigzag', label: 'Zigzag' }, { id: 'brushed', label: 'Brushed metal' }, { id: 'carbon', label: 'Carbon' }, { id: 'camo', label: 'Camo' },
    { id: 'hearts', label: 'Hearts' }, { id: 'stars', label: 'Stars' }, { id: 'waves', label: 'Waves' }, { id: 'grid', label: 'Grid' },
    { id: 'plaid', label: 'Plaid' }, { id: 'terrazzo', label: 'Terrazzo' }, { id: 'marble', label: 'Marble' }, { id: 'holo', label: 'Holographic' },
    { id: 'clear', label: 'See-through' },
  ];

  /* ---------- little fruit pictures: 44 × 44, centred on 0,0 ---------- */
  const GR = '#4FAE5A', GR2 = '#2F8A4A', BRN = '#6B4B2A';
  const hl = (x, y, rx, ry, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".5" transform="rotate(${rot == null ? -30 : rot} ${x} ${y})"/>`;
  const lf = (x, y, rot, s, c) => `<path d="M0,0C${f1(s * 0.4)},${f1(-s * 0.8)} ${f1(s * 1.1)},${f1(-s * 0.7)} ${f1(s * 1.5)},0C${f1(s * 1.1)},${f1(s * 0.7)} ${f1(s * 0.4)},${f1(s * 0.8)} 0,0Z" fill="${c}" stroke="${shade(c, -0.15)}" stroke-width=".8" transform="translate(${x} ${y}) rotate(${rot})"/>`;
  const dot = (x, y, r, c, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o ? ` opacity="${o}"` : ''}/>`;
  const oval = (x, y, rx, ry, c, rot, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}${o ? ` opacity="${o}"` : ''}/>`;
  const ringOf = (n, r, f) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 - Math.PI / 2; return f(f1(Math.cos(t) * r), f1(Math.sin(t) * r), t); }).join('');
  const stem = (x, y, x2, y2) => `<path d="M${x},${y}Q${x},${y2 + 2} ${x2},${y2}" fill="none" stroke="${BRN}" stroke-width="2" stroke-linecap="round"/>`;
  const sk = (c, w) => `stroke="${shade(c, -0.22)}" stroke-width="${w || 1.6}" stroke-linejoin="round"`;

  const IC = {
    round: (c, o) => {                                 // apple, plum, peach, persimmon, pomegranate, mandarin, yuzu …
      o = o || {};
      let s = `<path d="M0,-12C6,-18 19,-14 18,-1C17,11 8,19 0,17C-8,19 -17,11 -18,-1C-19,-14 -6,-18 0,-12Z" fill="${c}" ${sk(c)}/>`;
      if (o.blush) s += `<path d="M7,-12C14,-9 18,-4 18,-1C17,11 8,19 0,17C9,12 12,0 7,-12Z" fill="${o.blush}" opacity=".55"/>`;
      if (o.cleft) s += `<path d="M0,-12C-5,-5 -5,6 0,16" fill="none" stroke="${shade(c, -0.2)}" stroke-width="1.4" opacity=".6" stroke-linecap="round"/>`;
      if (o.dots) s += [[-8, -2], [0, 3], [8, -3], [-3, 10], [6, 9], [-9, 6]].map(([x, y]) => dot(x, y, 1, shade(c, -0.2), 0.45)).join('');
      s += hl(-9, -3, 3, 6.5);
      if (o.crown) s += `<path d="M-7,-14L-5,-21L-2,-15L1,-22L4,-15L7,-20L8,-13Z" fill="${shade(c, -0.2)}"/>`;
      else if (o.cap) s += `<path d="M-10,-12L-3,-16L0,-12L3,-16L10,-12L5,-8L0,-10L-5,-8Z" fill="${o.cap}" stroke="${shade(o.cap, -0.15)}" stroke-width=".8" stroke-linejoin="round"/>`;
      else s += stem(0, -12, 3, -21);
      if (o.leaf) s += lf(2, -17, -30, 9, o.leaf);
      return s;
    },
    strawberry: (c) => {
      let s = `<path d="M0,19C-8,15 -17,5 -16,-5C-15,-12 -7,-15 0,-11C7,-15 15,-12 16,-5C17,5 8,15 0,19Z" fill="${c}" ${sk(c)}/>`;
      [[-8, -4], [0, -6], [8, -4], [-10, 3], [-3, 2], [4, 2], [10, 3], [-6, 9], [1, 8], [7, 9], [-1, 14]].forEach(([x, y]) => { s += oval(x, y, 1.3, 2, '#FFE9A0', 0, 0.95); });
      return s + hl(-9, -4, 2.6, 5.5) + `<path d="M0,-11L-9,-17L-4,-11L-10,-9L-2,-8L0,-3L2,-8L10,-9L4,-11L9,-17Z" fill="${GR}" stroke="${GR2}" stroke-width=".9" stroke-linejoin="round"/>`;
    },
    berries: (c) => {                                  // three round berries, each with a little crown
      const one = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${sk(c, 1.4)}/><path d="M${x - 2.6},${f1(y - r * 0.5)}L${x},${f1(y - r * 0.2)}L${x + 2.6},${f1(y - r * 0.5)}L${x},${f1(y - r * 0.85)}Z" fill="${shade(c, -0.25)}" opacity=".75"/>${hl(f1(x - r * 0.42), f1(y + r * 0.1), r * 0.2, r * 0.38)}`;
      return one(8, 5, 10) + one(-8, 6, 10) + one(0, -7, 10.5) + lf(2, -17, -25, 7, GR);
    },
    drupes: (c) => {                                   // raspberry / blackberry / blue raz
      let s = ''; const dk = shade(c, -0.22);
      [[-9, [-6, 0, 6]], [-2, [-9, -3, 3, 9]], [5, [-7, 0, 7]], [11.5, [-3.5, 3.5]]].forEach(([y, xs]) => xs.forEach((x) => { s += `<circle cx="${x}" cy="${y}" r="5.2" fill="${c}" stroke="${dk}" stroke-width="1"/>${dot(x - 1.5, y - 1.7, 1.3, '#fff', 0.5)}`; }));
      return s + `<path d="M0,-12L-7,-17L-2,-13L-8,-10L0,-11L8,-10L2,-13L7,-17Z" fill="${GR}" stroke="${GR2}" stroke-width=".8" stroke-linejoin="round"/>`;
    },
    mixberry: () => `<g transform="translate(-7 2) scale(.7)">${IC.drupes('#D6336C')}</g><g transform="translate(9 3) scale(.68)">${IC.berries('#4B58C8')}</g>`,
    grapes: (c) => {
      let s = ''; const dk = shade(c, -0.22);
      [[0, 8], [-4.5, 1], [4.5, 1], [-9, -6], [0, -7], [9, -6]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="6.3" fill="${c}" stroke="${dk}" stroke-width="1.2"/>${dot(x - 2, y - 2.2, 1.5, '#fff', 0.55)}`; });
      return s + stem(0, -12, 2, -20) + lf(2, -16, -35, 9, GR);
    },
    cherry: (c) => `<path d="M-8,2Q-6,-10 3,-17M8,4Q8,-9 3,-17" fill="none" stroke="${GR2}" stroke-width="1.8" stroke-linecap="round"/><circle cx="-8" cy="9" r="8.6" fill="${c}" ${sk(c, 1.4)}/>${hl(-11, 6, 2, 3.4)}<circle cx="8" cy="11" r="8.6" fill="${c}" ${sk(c, 1.4)}/>${hl(5, 8, 2, 3.4)}${lf(3, -17, 20, 9, GR)}`,
    banana: (c) => `<path d="M-14,-13C-17,4 -3,19 16,10C19,8 18,5 15,6C3,11 -6,2 -7,-13Z" fill="${c}" ${sk(c)}/><path d="M-12,-8C-11,3 -3,11 8,11" fill="none" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/><path d="M-14,-13L-7,-13L-7.5,-18L-13.5,-18Z" fill="${BRN}"/><path d="M15,6C18,5 19,8 16,10Z" fill="${BRN}"/>`,
    pineapple: (c) => `<ellipse cx="0" cy="6" rx="12.5" ry="14.5" fill="${c}" ${sk(c)}/><path d="M-9,-3L7,18M-12,4L0,19M-3,-8L11,11M3,-8L12,3M9,-3L-7,18M12,4L0,19M3,-8L-11,11M-3,-8L-12,3" fill="none" stroke="${shade(c, -0.28)}" stroke-width="1" opacity=".55"/>${hl(-6, 1, 2, 5, -10)}<path d="M0,-8L-8,-19L-3,-14L-4,-22L0,-15L4,-22L3,-14L8,-19Z" fill="${GR}" stroke="${GR2}" stroke-width="1" stroke-linejoin="round"/>`,
    mango: (c) => `<path d="M-15,1C-15,-10 -3,-15 7,-12C17,-9 19,4 12,13C4,20 -15,14 -15,1Z" fill="${c}" ${sk(c)}/><path d="M7,-12C17,-9 19,4 12,13C14,2 12,-6 7,-12Z" fill="#FF6A4D" opacity=".5"/>${hl(-8, -2, 2.6, 6, -40)}${lf(-5, -12, -110, 9, GR)}`,
    pear: (c) => `<path d="M0,-15C5,-15 6,-9 8,-5C15,1 15,17 0,18C-15,17 -15,1 -8,-5C-6,-9 -5,-15 0,-15Z" fill="${c}" ${sk(c)}/>${hl(-8, 5, 2.4, 6, -12)}${stem(0, -15, 3, -22)}${lf(2, -18, -25, 8, GR)}`,
    lemon: (c) => `<g transform="rotate(-25)"><ellipse rx="17" ry="12.5" fill="${c}" ${sk(c)}/><ellipse cx="-17.5" rx="2.6" ry="2.6" fill="${c}" ${sk(c, 1.2)}/><ellipse cx="17.5" rx="2.6" ry="2.6" fill="${c}" ${sk(c, 1.2)}/>${hl(-7, -5, 3, 6, -10)}</g>${lf(6, -11, -60, 8, GR)}`,
    slice: (rind, flesh, o) => {                       // a round cut fruit: rind, pith, flesh, segments, core, seeds
      o = o || {}; const pith = o.pith || mix(flesh, '#ffffff', 0.6);
      let s = `<circle r="18" fill="${rind}" stroke="${shade(rind, -0.2)}" stroke-width="1.4"/><circle r="15.2" fill="${pith}"/><circle r="13.2" fill="${flesh}"/>`;
      for (let i = 0; i < (o.seg || 0); i++) { const t = (i / o.seg) * Math.PI * 2 + 0.2; s += `<path d="M0,0L${f1(Math.cos(t) * 13.2)},${f1(Math.sin(t) * 13.2)}" stroke="${pith}" stroke-width="1.5" stroke-linecap="round"/>`; }
      if (o.core) s += `<circle r="${o.coreR || 3.4}" fill="${o.core}"/>`;
      (o.seeds || []).forEach((q) => { s += ringOf(q.n, q.r, (x, y, t) => oval(x, y, q.rx || 1, q.ry || 1.6, q.c, t * 57.3 + 90)); });
      return s + `<path d="M-10,-8A13,13 0 0 1 -2,-13" fill="none" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
    },
    wedge: (rind, flesh) => `<g transform="translate(0 -2)"><path d="M-19,-8A19,19 0 0 0 19,-8Z" fill="${rind}" stroke="${shade(rind, -0.2)}" stroke-width="1.4" stroke-linejoin="round"/><path d="M-16,-8A16,16 0 0 0 16,-8Z" fill="#F4F7E6"/><path d="M-14.4,-8A14.4,14.4 0 0 0 14.4,-8Z" fill="${flesh}"/>${[[-7, -1, 15], [0, 3, 0], [7, -1, -15], [-3, 7, 8], [4, 8, -8]].map(([x, y, r]) => oval(x, y, 1.3, 2.3, '#241616', r)).join('')}<path d="M-14.4,-8H14.4" stroke="${shade(flesh, -0.12)}" stroke-width="1"/>${hl(-8, -2, 2, 4, 20)}</g>`,
    lychee: () => `<circle cx="-6" cy="4" r="11" fill="#E85A6A" stroke="#B83A4C" stroke-width="1.4"/>${[[-10, 0], [-4, -2], [-8, 6], [-2, 7], [-12, 7], [-5, 11], [0, 2]].map(([x, y]) => dot(x, y, 1.1, '#B83A4C', 0.6)).join('')}${hl(-10, -1, 2.2, 4.5)}<circle cx="8" cy="-3" r="9.5" fill="#FFF7EC" stroke="#E8D5C0" stroke-width="1.2"/><ellipse cx="9" cy="-2" rx="4" ry="5.2" fill="#6B3E26"/>${hl(5, -6, 1.8, 3.5)}${lf(-5, -8, -75, 7, GR)}`,
    papaya: () => `<ellipse rx="12.5" ry="18" fill="#B7D857" stroke="#7FA52E" stroke-width="1.5"/><ellipse rx="10.6" ry="16.2" fill="#FF9B4A"/><ellipse cy="1" rx="5.6" ry="9.6" fill="#F27A35"/>${[[-2, -3], [2, -4], [-3, 2], [1, 1], [3, 4], [-1, 6], [0, -7], [2, 8]].map(([x, y]) => oval(x, y, 1.2, 1.7, '#2A1A12')).join('')}${hl(-7, -6, 1.8, 5, -5)}`,
    koreanMelon: (c) => `<ellipse cx="0" cy="1" rx="12.5" ry="17" fill="${c}" ${sk(c)}/><path d="M-7,-14Q-11,1 -7,16M0,-16V18M7,-14Q11,1 7,16" fill="none" stroke="#FFF6D2" stroke-width="2" opacity=".85" stroke-linecap="round"/>${hl(-6, -5, 2.2, 6, -8)}${stem(0, -16, 3, -22)}${lf(2, -19, -35, 7, GR)}`,
    fig: (c) => `<path d="M0,-14C3,-14 4,-10 7,-6C14,1 13,16 0,17C-13,16 -14,1 -7,-6C-4,-10 -3,-14 0,-14Z" fill="${c}" ${sk(c)}/><path d="M-3,-7Q-6,3 -3,14M2,-8Q5,2 3,14" fill="none" stroke="${shade(c, 0.18)}" stroke-width="1.2" opacity=".8" stroke-linecap="round"/>${hl(-7, 2, 2.2, 5.5, -8)}${stem(0, -14, 3, -20)}`,
    basket: () => `<g transform="translate(-7 -3) scale(.62)">${IC.round('#E8453C', { leaf: GR })}</g><g transform="translate(8 2) scale(.62)">${IC.round('#FF9A2E', { cap: GR })}</g><g transform="translate(0 11) scale(.5)">${IC.berries('#5B6BD6')}</g>`,
    mint: (c) => `<path d="M0,17V-2" stroke="${GR2}" stroke-width="2" stroke-linecap="round"/>${lf(0, 5, -120, 13, c)}${lf(0, 5, -60, 13, c)}${lf(0, -1, -90, 10, shade(c, 0.12))}`,
    snow: (c) => { let s = ''; for (let i = 0; i < 3; i++) s += `<g transform="rotate(${i * 60})"><path d="M0,-17V17M-4.5,-12L0,-8L4.5,-12M-4.5,12L0,8L4.5,12" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`; return s + `<circle r="2.4" fill="#fff" stroke="${c}" stroke-width="1.4"/>`; },
    leafy: (c) => `<path d="M-15,13C-17,-5 -4,-17 16,-14C17,3 6,16 -15,13Z" fill="${c}" ${sk(c)}/><path d="M-14,12L11,-9M-5,5L-6,-4M2,-1L0,-10M-1,8L8,5M5,-4L11,-1" fill="none" stroke="${shade(c, -0.25)}" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>`,
    bean: (c) => `<g transform="rotate(-30)"><ellipse rx="11" ry="16" fill="${c}" stroke="${shade(c, -0.25)}" stroke-width="1.6"/><path d="M0,-15C-7,-6 7,6 0,15" fill="none" stroke="${shade(c, -0.35)}" stroke-width="2.4" stroke-linecap="round"/>${hl(-5, -6, 1.8, 4.5, -5)}</g>`,
    cone: (c) => `<path d="M-9,-1L9,-1L0,20Z" fill="#E9B26B" stroke="#C48A47" stroke-width="1.3" stroke-linejoin="round"/><path d="M-5,-1L3,15M0,-1L-3,16M5,-1L-3,9M-6.5,5L5,5" fill="none" stroke="#C48A47" stroke-width="1" opacity=".7"/><circle cy="-8" r="10.5" fill="${c}" ${sk(c, 1.5)}/><path d="M-10,-4Q-6,0 -2,-3T6,-3Q10,-1 10,-5" fill="none" stroke="${shade(c, -0.2)}" stroke-width="1.2" opacity=".7"/>${hl(-5, -12, 2, 3.4)}<circle cy="-19" r="3" fill="#E3384F"/>`,
    fizz: (c) => `<path d="M-10,-9L10,-9L8,17Q0,20 -8,17Z" fill="${c}" stroke="${shade(c, -0.3)}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-10,-9L10,-9" stroke="#fff" stroke-width="2.4" opacity=".6" stroke-linecap="round"/><path d="M4,-9L9,-20" stroke="#FF5A5A" stroke-width="2.4" stroke-linecap="round"/>${dot(-3, -1, 2, '#fff', 0.7)}${dot(3, 5, 1.6, '#fff', 0.6)}${dot(-2, 10, 1.3, '#fff', 0.55)}${dot(1, -14, 1.3, '#fff', 0.6)}${dot(-6, -14, 1, '#fff', 0.5)}`,
    question: (c) => `<circle r="16" fill="${c}" ${sk(c)}/><path d="M-5,-5C-5,-12 6,-12 6,-5C6,-1 0,-1 0,4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cy="9.5" r="1.9" fill="#fff"/>`,
  };
  const SEED = (n, r, c, rx, ry) => ({ n, r, c, rx, ry });
  const SLICES = {                                      // named cut fruits
    lime: ['#5FA83A', '#B5E05A', { seg: 8, pith: '#E9F5C4' }],
    orange: ['#FF8F1F', '#FFB347', { seg: 9, pith: '#FFE2B8' }],
    grapefruit: ['#F4A29C', '#FF7F7A', { seg: 9, pith: '#FFDCD8' }],
    kiwi: ['#8A6038', '#8ACF3C', { pith: '#C7E58A', core: '#EFF6D8', coreR: 4.4, seeds: [SEED(14, 7.4, '#2B2B1F', 0.9, 1.5)] }],
    guava: ['#9CCB5A', '#FF8FA3', { pith: '#FFD8E0', core: '#FFE6EA', coreR: 5.6, seeds: [SEED(10, 5.8, '#F5D77A', 0.9, 1.3)] }],
    passion: ['#7A3FA0', '#FFC233', { pith: '#F2E7C8', seeds: [SEED(12, 7, '#3B2A18', 1.2, 1.8), SEED(5, 2.8, '#3B2A18', 1.1, 1.6)] }],
    dragon: ['#E5398C', '#FFFFFF', { pith: '#FFD9EC', seeds: [SEED(16, 8.6, '#1B1B1B', 0.7, 0.7), SEED(9, 4.4, '#1B1B1B', 0.7, 0.7)] }],
    cantaloupe: ['#B9D88A', '#FFAE5A', { pith: '#E6F0C2', core: '#FFD9A8', coreR: 6.4, seeds: [SEED(9, 4, '#F4E6C0', 1, 1.6)] }],
    honeydew: ['#9CCF6A', '#D5EDA5', { pith: '#EEF7D0', core: '#F4FAE0', coreR: 6.4, seeds: [SEED(9, 4, '#E8E2B0', 1, 1.6)] }],
    coconut: ['#7A4A2B', '#FBF8F0', { pith: '#F1E8D6', core: '#E7DDC8', coreR: 7.5 }],
  };
  Object.keys(SLICES).forEach((id) => { IC[id] = () => IC.slice(SLICES[id][0], SLICES[id][1], SLICES[id][2]); });

  /* flavours: a juice colour, a one-word personality, a group and the picture */
  const FLAVOR_GROUPS = [
    { id: 'berry', label: 'Berries' }, { id: 'citrus', label: 'Citrus' }, { id: 'tropical', label: 'Tropical' },
    { id: 'orchard', label: 'Apple & stone fruit' }, { id: 'melon', label: 'Melon & grape' }, { id: 'mix', label: 'Fruit mixes' }, { id: 'classic', label: 'Classic' },
  ];
  const FL = (id, label, color, trait, g, ic) => ({ id, label, color, trait, g, ic });
  const FLAVORS = [
    FL('strawberry', 'Strawberry', '#F0506E', 'Sweet-talker', 'berry', ['strawberry', '#EE3F5E']),
    FL('blueberry', 'Blueberry', '#5561D6', 'Smooth', 'berry', ['berries', '#4B58C8']),
    FL('blue-razz', 'Blue Razz', '#2E9BFF', 'Fizzy', 'berry', ['drupes', '#2E9BFF']),
    FL('raspberry', 'Raspberry', '#D6336C', 'Dramatic', 'berry', ['drupes', '#D6336C']),
    FL('blackberry', 'Blackberry', '#5A2A6E', 'Mysterious', 'berry', ['drupes', '#4A2A66']),
    FL('cranberry', 'Cranberry', '#C2273A', 'Zesty', 'berry', ['berries', '#D12A3F']),
    FL('berry', 'Berry', '#C0467F', 'Sweet-talker', 'berry', ['mixberry']),
    FL('lemon', 'Lemon', '#F6DC3D', 'Zesty', 'citrus', ['lemon', '#F6D62E']),
    FL('lime', 'Lime', '#8DD13E', 'Fizzy', 'citrus', ['lime']),
    FL('orange', 'Orange', '#FF9A2E', 'Cheerful', 'citrus', ['orange']),
    FL('grapefruit', 'Grapefruit', '#FF7D6B', 'Grumpy', 'citrus', ['grapefruit']),
    FL('mandarin', 'Mandarin', '#FFAB3D', 'Chatty', 'citrus', ['round', '#FF9F2E', { cap: GR, dots: true }]),
    FL('yuzu', 'Yuzu', '#E9E27A', 'Cool-headed', 'citrus', ['round', '#F0DC5A', { leaf: GR, dots: true }]),
    FL('citrus', 'Citrus', '#F4C542', 'Zesty', 'citrus', ['lemon', '#F6D62E']),
    FL('mango', 'Mango', '#FFB52E', 'Laid-back', 'tropical', ['mango', '#FFB02E']),
    FL('pineapple', 'Pineapple', '#F7D23E', 'Chatty', 'tropical', ['pineapple', '#F5C72E']),
    FL('banana', 'Banana', '#F9E27D', 'Smooth', 'tropical', ['banana', '#FBDC4A']),
    FL('coconut', 'Coconut', '#F3EBDD', 'Laid-back', 'tropical', ['coconut']),
    FL('guava', 'Guava', '#FF7F9A', 'Sweet-talker', 'tropical', ['guava']),
    FL('passion-fruit', 'Passion fruit', '#FFAE1A', 'Dramatic', 'tropical', ['passion']),
    FL('lychee', 'Lychee', '#F6C9D0', 'Smooth', 'tropical', ['lychee']),
    FL('papaya', 'Papaya', '#FF8F4A', 'Cheerful', 'tropical', ['papaya']),
    FL('dragon-fruit', 'Dragon fruit', '#E5398C', 'Mysterious', 'tropical', ['dragon']),
    FL('kiwi', 'Kiwi', '#8CCB3C', 'Zesty', 'tropical', ['kiwi']),
    FL('tropical', 'Tropical', '#FF8A3D', 'Laid-back', 'tropical', ['pineapple', '#F5C72E']),
    FL('apple', 'Apple', '#E4474B', 'Cheerful', 'orchard', ['round', '#E4474B', { leaf: GR, cleft: false }]),
    FL('green-apple', 'Green apple', '#A6D43A', 'Zesty', 'orchard', ['round', '#9CCB3A', { leaf: GR }]),
    FL('pear', 'Pear', '#CCDD6A', 'Smooth', 'orchard', ['pear', '#C9D95C']),
    FL('peach', 'Peach', '#FFAA85', 'Sweet-talker', 'orchard', ['round', '#FFB38A', { cleft: true, blush: '#FF7C7C', leaf: GR }]),
    FL('apricot', 'Apricot', '#FFB96B', 'Cheerful', 'orchard', ['round', '#FFB65C', { cleft: true, blush: '#FF8A4D', leaf: GR }]),
    FL('plum', 'Plum', '#7B3FA0', 'Dramatic', 'orchard', ['round', '#7B3FA0', { leaf: GR }]),
    FL('cherry', 'Cherry', '#C8203C', 'Dramatic', 'orchard', ['cherry', '#D01E3C']),
    FL('fig', 'Fig', '#8B4A7A', 'Old-school', 'orchard', ['fig', '#7A3F6E']),
    FL('persimmon', 'Persimmon', '#FF8C2B', 'Old-school', 'orchard', ['round', '#FF8C2B', { cap: GR }]),
    FL('pomegranate', 'Pomegranate', '#C21F3E', 'Mysterious', 'orchard', ['round', '#C21F3E', { crown: true }]),
    FL('melon', 'Watermelon', '#FF6B7D', 'Cheerful', 'melon', ['wedge', '#3E9A55', '#FF5A6E']),
    FL('cantaloupe', 'Cantaloupe', '#FFB36B', 'Laid-back', 'melon', ['cantaloupe']),
    FL('honeydew', 'Honeydew', '#BFE08A', 'Smooth', 'melon', ['honeydew']),
    FL('korean-melon', 'Korean melon', '#F7DE5A', 'Chatty', 'melon', ['koreanMelon', '#F6D84A']),
    FL('grape', 'Grape', '#8E5BD0', 'Dramatic', 'melon', ['grapes', '#7B4FC4']),
    FL('green-grape', 'Green grape', '#A9D45A', 'Zesty', 'melon', ['grapes', '#9CCB3A']),
    FL('shine-muscat', 'Shine Muscat', '#D8E86A', 'Sweet-talker', 'melon', ['grapes', '#CFE15A']),
    FL('fruit', 'Mixed fruit', '#FF9F6B', 'Chatty', 'mix', ['basket']),
    FL('strawberry-banana', 'Strawberry Banana', '#F59AA8', 'Chatty', 'mix', ['mixpair', ['strawberry', '#EE3F5E'], ['banana', '#FBDC4A']]),
    FL('mango-peach', 'Mango Peach', '#FFAF66', 'Laid-back', 'mix', ['mixpair', ['mango', '#FFB02E'], ['round', '#FFB38A', { cleft: true, blush: '#FF7C7C' }]]),
    FL('strawberry-kiwi', 'Strawberry Kiwi', '#E86F7A', 'Fizzy', 'mix', ['mixpair', ['strawberry', '#EE3F5E'], ['kiwi']]),
    FL('pineapple-coconut', 'Pineapple Coconut', '#F6E58F', 'Laid-back', 'mix', ['mixpair', ['pineapple', '#F5C72E'], ['coconut']]),
    FL('mint', 'Mint', '#7ED8BE', 'Cool-headed', 'classic', ['mint', '#34B98A']),
    FL('menthol', 'Menthol', '#A8E3F0', 'Icy', 'classic', ['snow', '#5FC6E6']),
    FL('tobacco', 'Tobacco', '#B98B5E', 'Old-school', 'classic', ['leafy', '#B98B5E']),
    FL('coffee', 'Coffee', '#8A5A3B', 'Grumpy', 'classic', ['bean', '#7A4A30']),
    FL('vanilla', 'Vanilla / dessert', '#F1DFAE', 'Smooth', 'classic', ['cone', '#F8E9B5']),
    FL('cola', 'Cola', '#6B4033', 'Fizzy', 'classic', ['fizz', '#6B4033']),
    FL('other', 'Other / not sure', '#9FB3AA', 'Mysterious', 'classic', ['question', '#8FA79C']),
  ];
  IC.mixpair = (a, b) => `<g transform="translate(-7 3) scale(.62)">${iconByName(a)}</g><g transform="translate(8 -1) scale(.62)">${iconByName(b)}</g>`;
  const iconByName = (spec) => (IC[spec[0]] || IC.question).apply(null, spec.slice(1));
  const flavorOf = (id) => FLAVORS.find((f) => f.id === id) || FLAVORS[FLAVORS.length - 1];
  const flavorName = (f, ice, tr) => { const t = tr || ((s) => s); return t(f.label) + (ice ? ' ' + t('Ice') : ''); };
  const fruit = (id, px) => `<svg class="vf" viewBox="-22 -22 44 44" width="${px || 22}" height="${px || 22}" aria-hidden="true" focusable="false">${iconByName(flavorOf(id).ic)}</svg>`;

  /* ---------- the seven vapes ----------
   * parts are drawn in order; `body` is the main shape (cracks, pattern and gloss follow it).
   * face = [centre x, centre y, half the eye distance, scale]   win = the liquid window [x,y,w,h,r]
   * notch = bites that appear when it is nearly broken: [x, y, outward dx, dy, depth, width]
   * refill designs stand at cx 86 with the e-liquid bottle (centre bx) beside them.  */
  const BAR = (a, n, k, x0, y, w, gap, count) => Array.from({ length: count }, (_, i) => `<rect x="${x0 + i * gap}" y="${y}" width="${w}" height="7" rx="3.5" fill="${a}" opacity="${i < n ? f1(1 - i * 0.08) : 0.18}"/>`).join('');
  const D = {
    dbox: {
      label: 'Disposable (Box)', blurb: 'Pre-filled — no refills', group: 'disposable', refill: false,
      parts: [
        { k: 'tip', x: 90, y: 100, w: 60, h: 36, rt: 12, rb: 3 },
        { k: 'body', x: 60, y: 128, w: 120, h: 168, rt: 20, rb: 22 },
      ],
      face: [120, 228, 23, 1.1], win: [84, 142, 72, 28, 14], winStyle: 'dark', mist: [120, 94], led: [120, 276],
      bandage: [154, 200, 24],
      notch: [[180, 206, 1, 0, 10, 11], [60, 266, -1, 0, 9, 10], [156, 132, 0.7, -0.7, 8, 9]],
      gloss: '<rect x="70" y="156" width="8" height="100" rx="4"/>',
      details: (a) => `<rect x="60" y="182" width="120" height="5" fill="${a}" opacity=".9"/><rect x="100" y="284" width="40" height="5" rx="2.5" fill="rgba(0,0,0,.28)"/>`,
    },
    dpen: {
      label: 'Disposable (Pen)', blurb: 'Slim, pre-filled — no refills', group: 'disposable', refill: false, narrow: true,
      parts: [
        { k: 'tip', x: 96, y: 26, w: 48, h: 40, rt: 14, rb: 3 },
        { k: 'body', x: 88, y: 58, w: 64, h: 238, rt: 18, rb: 22 },
      ],
      face: [120, 140, 17, 0.92], win: [109, 200, 22, 62, 11], winStyle: 'dark', mist: [120, 20], led: [120, 282],
      bandage: [134, 104, -25],
      notch: [[152, 172, 1, 0, 9, 10], [88, 248, -1, 0, 8, 9], [146, 64, 0.7, -0.7, 8, 9]],
      gloss: '<rect x="97" y="80" width="7" height="104" rx="3.5"/>',
      details: (a) => `<rect x="86" y="86" width="68" height="11" fill="${a}"/><rect x="86" y="268" width="68" height="6" fill="${a}"/>`,
    },
    pod: {
      label: 'Pod System', blurb: 'Slim body with a snap-in pod', group: 'pod', refill: false,
      parts: [
        { k: 'tip', x: 100, y: 30, w: 40, h: 30, rt: 11, rb: 3 },
        { k: 'pod', x: 80, y: 52, w: 80, h: 82, rt: 22, rb: 6 },
        { k: 'body', x: 70, y: 124, w: 100, h: 172, rt: 20, rb: 28 },
      ],
      face: [120, 222, 22, 1.05], win: [90, 64, 60, 56, 14], winStyle: 'pod', coil: 0.8, mist: [120, 26], led: [120, 146],
      bandage: [148, 192, 20],
      notch: [[170, 178, 1, 0, 10, 11], [70, 264, -1, 0, 10, 10], [86, 132, -0.7, -0.7, 8, 9]],
      gloss: '<rect x="79" y="160" width="8" height="100" rx="4"/>',
      details: (a) => `<rect x="70" y="168" width="100" height="6" fill="${a}" opacity=".9"/><rect x="104" y="284" width="32" height="5" rx="2.5" fill="rgba(0,0,0,.28)"/>`,
    },
    podmod: {
      label: 'Pod Mod (Screen)', blurb: 'Refillable pod, round screen', group: 'pod', refill: true, cx: 86, bx: 180,
      parts: [
        { k: 'tip', x: 66, y: 30, w: 40, h: 30, rt: 11, rb: 3 },
        { k: 'pod', x: 46, y: 52, w: 80, h: 78, rt: 22, rb: 6 },
        { k: 'btn', x: 132, y: 196, w: 8, h: 30, rt: 4, rb: 4, fill: 'accent' },
        { k: 'body', x: 38, y: 122, w: 96, h: 174, rt: 22, rb: 28 },
      ],
      face: [86, 240, 22, 1.0], win: [54, 64, 64, 56, 14], winStyle: 'pod', coil: 0.8, mist: [86, 26],
      bandage: [112, 214, 22],
      notch: [[134, 192, 1, 0, 10, 11], [38, 264, -1, 0, 9, 10], [52, 130, -0.7, -0.7, 8, 9]],
      gloss: '<rect x="47" y="176" width="8" height="92" rx="4"/>',
      details: (a, k) => { const n = Math.round(k.hp * 3 + 0.35); return `<circle cx="86" cy="160" r="20" fill="#151B1A" stroke="${a}" stroke-width="3.5"/><rect x="73" y="153" width="24" height="14" rx="3.5" fill="none" stroke="#9FE8C8" stroke-width="1.6"/><rect x="97.5" y="157" width="3" height="6" rx="1.2" fill="#9FE8C8"/>${[0, 1, 2].map((i) => `<rect x="${75.5 + i * 7}" y="155.5" width="5" height="9" rx="1.2" fill="#9FE8C8" opacity="${i < n ? 1 : 0.16}"/>`).join('')}<rect x="72" y="284" width="28" height="5" rx="2.5" fill="rgba(0,0,0,.28)"/>`; },
    },
    boxmod: {
      label: 'Box Mod + Tank', blurb: 'Big battery box, glass tank', group: 'mod', refill: true, cx: 86, bx: 196,
      parts: [
        { k: 'tip', x: 72, y: 26, w: 28, h: 34, rt: 10, rb: 2 },
        { k: 'cap', x: 58, y: 54, w: 56, h: 16, rt: 6, rb: 3 },
        { k: 'tank', x: 52, y: 66, w: 68, h: 92, rt: 10, rb: 6, fill: 'glass' },
        { k: 'cap', x: 48, y: 152, w: 76, h: 14, rt: 5, rb: 5 },
        { k: 'btn', x: 148, y: 200, w: 9, h: 26, rt: 4, rb: 4, fill: 'accent' },
        { k: 'body', x: 24, y: 160, w: 124, h: 136, rt: 22, rb: 24 },
      ],
      face: [86, 252, 24, 1.0], win: [60, 76, 52, 72, 8], winStyle: 'tank', coil: 1, mist: [86, 20],
      bandage: [120, 228, -22],
      notch: [[148, 238, 1, 0, 12, 12], [24, 270, -1, 0, 11, 11], [140, 166, 0.7, -0.7, 8, 9]],
      gloss: '<rect x="34" y="180" width="8" height="92" rx="4"/>',
      details: (a, k) => `<rect x="52" y="174" width="68" height="28" rx="7" fill="#151B1A"/>${BAR(a, Math.round(k.hp * 4 + 0.3), k, 58, 182, 10, 13, 4)}`,
    },
    pen: {
      label: 'Vape Pen Kit', blurb: 'Slim battery, small tank', group: 'mod', refill: true, narrow: true, cx: 86, bx: 162,
      parts: [
        { k: 'tip', x: 74, y: 24, w: 24, h: 36, rt: 9, rb: 2 },
        { k: 'cap', x: 62, y: 54, w: 48, h: 14, rt: 5, rb: 3 },
        { k: 'tank', x: 60, y: 64, w: 52, h: 96, rt: 8, rb: 4, fill: 'glass' },
        { k: 'cap', x: 56, y: 154, w: 60, h: 14, rt: 4, rb: 4 },
        { k: 'body', x: 58, y: 162, w: 56, h: 134, rt: 10, rb: 24 },
      ],
      face: [86, 234, 14, 0.82], win: [66, 74, 40, 76, 6], winStyle: 'tank', coil: 0.85, mist: [86, 18],
      bandage: [108, 198, -25],
      notch: [[114, 216, 1, 0, 8, 9], [58, 270, -1, 0, 8, 8], [108, 168, 0.7, -0.7, 6, 8]],
      gloss: '<rect x="66" y="182" width="6" height="92" rx="3"/>',
      details: (a) => `<circle cx="86" cy="190" r="8.5" fill="${a}" stroke="rgba(0,0,0,.22)" stroke-width="1.5"/><rect x="58" y="278" width="56" height="8" fill="${a}"/>`,
    },
    tube: {
      label: 'Tube Mod', blurb: 'Round tube, wide tank', group: 'mod', refill: true, cx: 86, bx: 186,
      parts: [
        { k: 'tip', x: 70, y: 36, w: 32, h: 30, rt: 11, rb: 3 },
        { k: 'cap', x: 46, y: 62, w: 80, h: 14, rt: 6, rb: 3 },
        { k: 'tank', x: 40, y: 72, w: 92, h: 58, rt: 12, rb: 8, fill: 'glass' },
        { k: 'ring', x: 36, y: 124, w: 100, h: 16, rt: 6, rb: 6, fill: 'accent' },
        { k: 'btn', x: 136, y: 176, w: 9, h: 28, rt: 4, rb: 4, fill: 'accent' },
        { k: 'body', x: 42, y: 134, w: 88, h: 162, rt: 10, rb: 26 },
      ],
      face: [86, 234, 21, 1.0], win: [48, 82, 76, 40, 8], winStyle: 'tank', coil: 1, mist: [86, 30],
      bandage: [114, 198, -24],
      notch: [[130, 216, 1, 0, 10, 11], [42, 268, -1, 0, 9, 10], [118, 140, 0.7, -0.7, 7, 8]],
      gloss: '<rect x="50" y="154" width="7" height="118" rx="3.5"/>',
      details: (a) => `<rect x="42" y="164" width="88" height="3" fill="rgba(0,0,0,.2)"/><rect x="42" y="170" width="88" height="1.5" fill="rgba(255,255,255,.35)"/><rect x="42" y="278" width="88" height="7" fill="${a}"/>`,
    },
  };
  const DESIGN_GROUPS = [
    { id: 'disposable', label: 'Disposable', note: 'Use it up, then it’s done' },
    { id: 'pod', label: 'Pod systems', note: 'Slim, with a small pod' },
    { id: 'mod', label: 'Mods & tanks', note: 'Refillable with e-liquid' },
  ];
  const DESIGNS = Object.keys(D).map((id) => ({ id, label: D[id].label, blurb: D[id].blurb, group: D[id].group, refill: D[id].refill }));
  /* shapes saved by the first version of this screen */
  const LEGACY = { stick: 'dpen', mini: 'dbox', orb: 'dbox', box: 'boxmod', pod: 'pod', capsule: 'dbox' };
  const normDesign = (id) => (D[id] ? id : LEGACY[id] || 'pod');
  const designOf = (id) => D[normDesign(id)];

  /* geometry of the parts */
  const rpath = (x, y, w, h, rt, rb) => `M${x + rt},${y}H${x + w - rt}A${rt},${rt} 0 0 1 ${x + w},${y + rt}V${y + h - rb}A${rb},${rb} 0 0 1 ${x + w - rb},${y + h}H${x + rb}A${rb},${rb} 0 0 1 ${x},${y + h - rb}V${y + rt}A${rt},${rt} 0 0 1 ${x + rt},${y}Z`;
  const cpath = (cx, cy, r) => `M${cx - r},${cy}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;
  const pathOf = (p) => (p.c ? cpath(p.c[0], p.c[1], p.c[2]) : rpath(p.x, p.y, p.w, p.h, p.rt, p.rb));
  function inside(p, x, y) {
    if (p.c) return Math.hypot(x - p.c[0], y - p.c[1]) <= p.c[2];
    const r = y < p.y + p.h / 2 ? p.rt : p.rb;
    const dx = Math.max(Math.abs(x - (p.x + p.w / 2)) - (p.w / 2 - r), 0), dy = Math.max(Math.abs(y - (p.y + p.h / 2)) - (p.h / 2 - r), 0);
    return Math.abs(x - (p.x + p.w / 2)) <= p.w / 2 && Math.abs(y - (p.y + p.h / 2)) <= p.h / 2 && dx * dx + dy * dy <= r * r;
  }
  const boxOf = (p) => (p.c ? [p.c[0] - p.c[2], p.c[1] - p.c[2], p.c[2] * 2, p.c[2] * 2] : [p.x, p.y, p.w, p.h]);
  const unionBox = (d) => {
    const bs = d.parts.map(boxOf);
    const x0 = Math.min(...bs.map((b) => b[0])), y0 = Math.min(...bs.map((b) => b[1]));
    const x1 = Math.max(...bs.map((b) => b[0] + b[2])), y1 = Math.max(...bs.map((b) => b[1] + b[3]));
    return [x0, y0, x1 - x0, y1 - y0];
  };
  Object.keys(D).forEach((k) => { D[k].body = D[k].parts.find((p) => p.k === 'body'); D[k].bbox = unionBox(D[k]); D[k].cx = D[k].cx || 120; });

  /* ---------- damage: stages and cracks ---------- */
  const stageOf = (dmg) => (dmg < 0.12 ? 0 : dmg < 0.3 ? 1 : dmg < 0.5 ? 2 : dmg < 0.7 ? 3 : dmg < 0.88 ? 4 : 5);
  const STAGE_LABELS = ['feeling confident', 'a little nervous', 'worried', 'scared', 'dizzy', 'about to break'];

  /* crack lines are given across the body: [across, down] from 0 to 1 */
  const CRACKS = [
    { t: 0.06, p: [[[0.86, 0.2], [0.74, 0.27], [0.68, 0.25], [0.58, 0.34]]] },
    { t: 0.15, p: [[[0.1, 0.52], [0.22, 0.56], [0.3, 0.5], [0.42, 0.58]]] },
    { t: 0.27, p: [[[0.66, 0.9], [0.6, 0.82], [0.68, 0.76], [0.62, 0.68], [0.72, 0.6]]] },
    { t: 0.39, p: [[[0.2, 0.16], [0.3, 0.24], [0.36, 0.4], [0.32, 0.5], [0.43, 0.62], [0.4, 0.78]]] },
    { t: 0.51, p: [[[0.36, 0.4], [0.5, 0.37], [0.62, 0.45], [0.78, 0.41], [0.96, 0.47]]] },
    { t: 0.63, p: [[[0.5, 0.02], [0.47, 0.14], [0.54, 0.22], [0.5, 0.34]], [[0.47, 0.14], [0.35, 0.17]]] },
    { t: 0.75, p: [[[0.99, 0.7], [0.85, 0.66], [0.77, 0.74], [0.63, 0.72], [0.53, 0.85], [0.56, 0.99]]] },
    { t: 0.87, p: [[[0.22, 0.9], [0.3, 0.8], [0.42, 0.86], [0.46, 0.73]], [[0.04, 0.3], [0.17, 0.34], [0.22, 0.45]], [[0.7, 0.12], [0.82, 0.06]]] },
  ];
  const crackCount = (dmg) => CRACKS.filter((c) => dmg >= c.t).length;

  function cracksSvg(bb, dmg, f0, f1_) {
    const [x, y, w, h] = bb; let s = '';
    CRACKS.forEach((cr, i) => {
      if (dmg < cr.t) return;
      const fresh = i >= f0 && i < f1_;
      cr.p.forEach((pl) => {
        const pts = pl.map(([a, b]) => P(x + a * w, y + b * h)).join(' ');
        s += `<g class="vc-crack${fresh ? ' fresh' : ''}" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="${pts}" pathLength="1" stroke="rgba(255,255,255,.65)" stroke-width="1.6" transform="translate(1.3 1.3)"/><polyline points="${pts}" pathLength="1" stroke="rgba(18,28,26,.8)" stroke-width="2.7"/></g>`;
      });
    });
    return s;
  }

  /* ---------- the face ---------- */
  function faceSvg(stage, F, ink, narrow) {
    const [cx, cy, es, s] = F;
    const ey = cy - 6 * s, er = 8 * s, x1 = cx - es, x2 = cx + es, my = cy + 17 * s, mw = 9 * s;
    const sw = f1(Math.max(2.4, 2.9 * s));
    const ln = `fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
    const eye = (x, y, r, p, lx, ly) => `<g class="vc-eye"><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r)}" ry="${f1(r * 1.15)}" fill="#fff" stroke="rgba(23,36,33,.4)" stroke-width="1"/><circle cx="${f1(x + lx * r * 0.32)}" cy="${f1(y + ly * r * 0.32)}" r="${f1(r * p)}" fill="#1B2824"/><circle cx="${f1(x + lx * r * 0.32 - r * p * 0.34)}" cy="${f1(y + ly * r * 0.32 - r * p * 0.36)}" r="${f1(r * p * 0.3)}" fill="#fff"/></g>`;
    const drop = (x, y, sc, cls) => `<g transform="translate(${P(x, y)}) scale(${sc})"><path class="${cls || 'vc-sweat'}" d="M0,0C1,3.5 5,6.5 5,10A5,5 0 0 1 -5,10C-5,6.5 -1,3.5 0,0Z" fill="#8FD3F4" stroke="rgba(255,255,255,.8)" stroke-width=".9"/></g>`;
    const brow = (ax, ay, bx, by, qx, qy) => `<path d="M${P(ax, ay)}${qx == null ? 'L' : 'Q' + P(qx, qy) + ' '}${P(bx, by)}" ${ln}/>`;
    const swirl = (x, y, r) => `<g class="vc-spin"><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.12)}" fill="#fff" stroke="rgba(23,36,33,.4)" stroke-width="1"/><path d="M${P(x, y)}m${f1(-r * 0.16)},0a${f1(r * 0.16)},${f1(r * 0.16)} 0 1 1 ${f1(r * 0.32)},0a${f1(r * 0.38)},${f1(r * 0.38)} 0 1 1 ${f1(-r * 0.64)},0a${f1(r * 0.6)},${f1(r * 0.6)} 0 1 1 ${f1(r * 1.2)},0a${f1(r * 0.8)},${f1(r * 0.8)} 0 0 1 ${f1(-r * 1.4)},${f1(r * 0.35)}" fill="none" stroke="#1B2824" stroke-width="${f1(Math.max(1.4, r * 0.2))}" stroke-linecap="round"/></g>`;
    const cheeks = !narrow && stage <= 2 ? `<ellipse cx="${f1(x1 - er * 1.9)}" cy="${f1(ey + er * 1.6)}" rx="${f1(er * 0.75)}" ry="${f1(er * 0.48)}" fill="#FF8FA0" opacity=".38"/><ellipse cx="${f1(x2 + er * 1.9)}" cy="${f1(ey + er * 1.6)}" rx="${f1(er * 0.75)}" ry="${f1(er * 0.48)}" fill="#FF8FA0" opacity=".38"/>` : '';
    let eyes = '', brows = '', mouth = '', extra = '';
    if (stage === 0) {                                        // smug
      eyes = eye(x1, ey, er, 0.62, 1, -0.1) + eye(x2, ey, er, 0.62, 1, -0.1);
      brows = brow(x1 - er * 1.2, ey - er * 1.55, x1 + er * 1.15, ey - er * 1.6, x1, ey - er * 2.35) + brow(x2 - er * 1.15, ey - er * 1.3, x2 + er * 1.2, ey - er * 1.25, x2, ey - er * 1.8);
      mouth = `<path d="M${P(cx - mw, my)}Q${P(cx + 1, my + mw * 1.15)} ${P(cx + mw + 1, my - mw * 0.5)}" ${ln}/>`;
    } else if (stage === 1) {                                 // nervous
      eyes = eye(x1, ey, er, 0.52, -1, 0.5) + eye(x2, ey, er, 0.52, -1, 0.5);
      brows = brow(x1 - er * 1.1, ey - er * 1.35, x1 + er * 1.1, ey - er * 1.75) + brow(x2 - er * 1.1, ey - er * 1.75, x2 + er * 1.1, ey - er * 1.35);
      mouth = `<path d="M${P(cx - mw * 0.8, my)}Q${P(cx, my + mw * 0.65)} ${P(cx + mw * 0.8, my - 1)}" ${ln}/>`;
      extra = drop(x2 + er * 1.9, ey - er * 1.1, 0.9);
    } else if (stage === 2) {                                 // worried
      eyes = eye(x1, ey, er, 0.56, 0, 0.7) + eye(x2, ey, er, 0.56, 0, 0.7);
      brows = brow(x1 - er * 1.15, ey - er * 1.2, x1 + er * 1.15, ey - er * 2) + brow(x2 - er * 1.15, ey - er * 2, x2 + er * 1.15, ey - er * 1.2);
      mouth = `<path d="M${P(cx - mw, my + 1)}Q${P(cx - mw / 2, my - mw * 0.5)} ${P(cx, my + 1)}T${P(cx + mw, my + 1)}" ${ln}/>`;
      extra = drop(x2 + er * 2, ey - er * 1.2, 0.95) + drop(x1 - er * 2, ey + er * 0.5, 0.75);
    } else if (stage === 3) {                                 // scared
      const r3 = er * 1.2;
      eyes = eye(x1, ey, r3, 0.36, 0, 0) + eye(x2, ey, r3, 0.36, 0, 0);
      brows = brow(x1 - er * 1.3, ey - er * 2.2, x1 + er * 1.2, ey - er * 2.7, x1 - er * 0.1, ey - er * 3.2) + brow(x2 - er * 1.2, ey - er * 2.7, x2 + er * 1.3, ey - er * 2.2, x2 + er * 0.1, ey - er * 3.2);
      mouth = `<ellipse cx="${f1(cx)}" cy="${f1(my + 3)}" rx="${f1(mw * 0.5)}" ry="${f1(mw * 0.78)}" fill="#2B1519" stroke="${ink}" stroke-width="${f1(sw * 0.6)}"/>`;
      extra = drop(x2 + er * 2.1, ey - er * 1.3, 1) + drop(x1 - er * 2.1, ey - er * 0.2, 0.85);
    } else if (stage === 4) {                                 // dizzy
      eyes = swirl(x1, ey, er * 1.05) + swirl(x2, ey, er * 1.05);
      brows = brow(x1 - er * 1.2, ey - er * 1.7, x1 + er * 1.2, ey - er * 2.4) + brow(x2 - er * 1.2, ey - er * 2.4, x2 + er * 1.2, ey - er * 1.7);
      mouth = `<path d="M${P(cx - mw, my + 3)}Q${P(cx - mw / 2, my - mw * 0.55)} ${P(cx, my + 2)}T${P(cx + mw, my + 3)}" ${ln}/>`;
      extra = drop(x2 + er * 2.1, ey - er * 0.6, 0.9);
    } else {                                                  // about to break
      const sq = `fill="none" stroke="#1B2824" stroke-width="${f1(Math.max(2.6, 3.4 * s))}" stroke-linecap="round" stroke-linejoin="round"`;
      eyes = `<g class="vc-eye"><path d="M${P(x1 - er * 0.9, ey - er)}L${P(x1 + er * 0.8, ey)}L${P(x1 - er * 0.9, ey + er)}" ${sq}/><path d="M${P(x2 + er * 0.9, ey - er)}L${P(x2 - er * 0.8, ey)}L${P(x2 + er * 0.9, ey + er)}" ${sq}/></g>`;
      mouth = `<path d="M${P(cx - mw * 1.15, my - 1)}Q${P(cx, my + mw * 2)} ${P(cx + mw * 1.15, my - 1)}Z" fill="#2B1519" stroke="${ink}" stroke-width="${f1(sw * 0.6)}" stroke-linejoin="round"/><ellipse cx="${f1(cx)}" cy="${f1(my + mw * 0.78)}" rx="${f1(mw * 0.5)}" ry="${f1(mw * 0.3)}" fill="#F28B9B"/>`;
      extra = drop(x1 - er * 0.4, ey + er * 1.5, 0.9, 'vc-tear') + drop(x2 + er * 0.4, ey + er * 1.5, 0.9, 'vc-tear');
    }
    return `<g class="vc-face">${cheeks}${eyes}${brows}${mouth}${extra}</g>`;
  }

  const bandageSvg = (b) => `<g transform="translate(${b[0]} ${b[1]}) rotate(${b[2]})"><rect x="-15" y="-7" width="30" height="14" rx="7" fill="#F2D6B3" stroke="#C9A77E" stroke-width="1.2"/><rect x="-5" y="-7" width="10" height="14" fill="#E8C79C" opacity=".75"/><circle cx="-10" cy="-2" r="1" fill="#C9A77E"/><circle cx="-10" cy="2" r="1" fill="#C9A77E"/><circle cx="10" cy="-2" r="1" fill="#C9A77E"/><circle cx="10" cy="2" r="1" fill="#C9A77E"/></g>`;

  /* little bites out of the edge (used as a mask) */
  function notchPoly(n) {
    const [x, y, dx, dy, depth, w] = n; const len = Math.hypot(dx, dy) || 1; const ux = dx / len, uy = dy / len;
    const px = -uy, py = ux;
    return [[x + ux * 9 + px * w, y + uy * 9 + py * w], [x + ux * 9 - px * w, y + uy * 9 - py * w], [x - ux * depth, y - uy * depth]].map((q) => P(q[0], q[1])).join(' ');
  }

  function patternDef(k) {
    const id = k.pattern, u = k.u, color = k.a, o = 0.32, c = k.c;
    if (id === 'stripes') return `<pattern id="${u}p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="16" fill="${color}" opacity="${o}"/></pattern>`;
    if (id === 'dots') return `<pattern id="${u}p" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="3.4" fill="${color}" opacity="${o + 0.12}"/></pattern>`;
    if (id === 'checks') return `<pattern id="${u}p" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${color}" opacity="${o}"/><rect x="12" y="12" width="12" height="12" fill="${color}" opacity="${o}"/></pattern>`;
    if (id === 'zigzag') return `<pattern id="${u}p" width="24" height="14" patternUnits="userSpaceOnUse"><path d="M0 10L6 3L12 10L18 3L24 10" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" opacity="${o + 0.12}"/></pattern>`;
    if (id === 'brushed') return `<pattern id="${u}p" width="6" height="40" patternUnits="userSpaceOnUse"><rect width="1.1" height="40" fill="#fff" opacity=".24"/><rect x="2.3" width=".9" height="40" fill="#000" opacity=".1"/><rect x="4.4" width="1" height="40" fill="#fff" opacity=".12"/></pattern>
      <linearGradient id="${u}bs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".3"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>`;
    if (id === 'carbon') return `<pattern id="${u}p" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#0E1112" opacity=".55"/><path d="M0 0H4V4H0ZM4 4H8V8H4Z" fill="#000" opacity=".4"/><path d="M4 0H8V4H4ZM0 4H4V8H0Z" fill="#fff" opacity=".13"/></pattern>`;
    if (id === 'camo') {
      const d1 = shade(c, -0.2), d2 = shade(c, 0.16), d3 = mix(c, '#20281F', 0.5);
      return `<pattern id="${u}p" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M6,20Q20,2 38,14Q50,26 34,38Q14,44 6,20Z" fill="${d1}" opacity=".6"/><path d="M46,50Q62,34 76,48Q80,66 62,72Q44,70 46,50Z" fill="${d2}" opacity=".55"/><path d="M52,4Q68,-4 74,12Q70,26 56,22Q46,14 52,4Z" fill="${d3}" opacity=".6"/><path d="M4,56Q18,50 26,62Q22,76 8,74Q-2,68 4,56Z" fill="${d3}" opacity=".55"/><path d="M30,60Q40,52 46,62Q42,72 32,70Z" fill="${d1}" opacity=".5"/></pattern>`;
    }
    /* the newer finishes: small repeat tiles in the detail colour, a plaid and terrazzo built from the body colour, veined marble and a rainbow film */
    const heart = (x, y, s) => `<path d="M${f1(x)} ${f1(y + 5 * s)}C${f1(x - 3 * s)} ${f1(y + 2.6 * s)} ${f1(x - 6 * s)} ${f1(y + 0.6 * s)} ${f1(x - 6 * s)} ${f1(y - 2 * s)}A${f1(3 * s)} ${f1(3 * s)} 0 0 1 ${f1(x)} ${f1(y - 2 * s)}A${f1(3 * s)} ${f1(3 * s)} 0 0 1 ${f1(x + 6 * s)} ${f1(y - 2 * s)}C${f1(x + 6 * s)} ${f1(y + 0.6 * s)} ${f1(x + 3 * s)} ${f1(y + 2.6 * s)} ${f1(x)} ${f1(y + 5 * s)}Z"/>`;
    const star = (x, y, r) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const t = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return f1(x + Math.cos(t) * q) + ' ' + f1(y + Math.sin(t) * q); }).join('L')}Z"/>`;
    if (id === 'hearts') return `<pattern id="${u}p" width="26" height="24" patternUnits="userSpaceOnUse"><g fill="${color}" opacity="${o + 0.14}">${heart(7, 7, 0.72)}${heart(20, 19, 0.72)}</g></pattern>`;
    if (id === 'stars') return `<pattern id="${u}p" width="28" height="28" patternUnits="userSpaceOnUse"><g fill="${color}" opacity="${o + 0.16}">${star(7, 7.5, 4.6)}${star(21, 21.5, 4.6)}</g></pattern>`;
    if (id === 'waves') return `<pattern id="${u}p" width="28" height="13" patternUnits="userSpaceOnUse"><path d="M0 7Q7 1.5 14 7T28 7" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" opacity="${o + 0.14}"/></pattern>`;
    if (id === 'grid') return `<pattern id="${u}p" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 .8H14M.8 0V14" fill="none" stroke="${color}" stroke-width="1.6" opacity="${o + 0.12}"/></pattern>`;
    if (id === 'plaid') {
      const dk = shade(c, -0.32);
      return `<pattern id="${u}p" width="34" height="34" patternUnits="userSpaceOnUse"><rect y="5" width="34" height="9" fill="${color}" opacity=".3"/><rect x="5" width="9" height="34" fill="${color}" opacity=".3"/><rect y="22" width="34" height="2.4" fill="${dk}" opacity=".45"/><rect x="22" width="2.4" height="34" fill="${dk}" opacity=".45"/><rect y="28" width="34" height="1.2" fill="#fff" opacity=".35"/><rect x="28" width="1.2" height="34" fill="#fff" opacity=".35"/></pattern>`;
    }
    if (id === 'terrazzo') {
      const t1 = color, t2 = shade(c, -0.28), t3 = mix(c, '#ffffff', 0.62), t4 = '#FF6A4D';
      const chips = [[6, 8, 'l5-2 2 5-5 2z', t1], [22, 4, 'l7 1-2 5-6-1z', t2], [40, 10, 'l4 4-5 3-2-5z', t3], [54, 4, 'l5 2-3 4z', t4], [10, 26, 'l6-1 1 6-5 1z', t3], [30, 24, 'l4-3 4 4-4 3z', t1], [48, 28, 'l8 2-3 5-6-2z', t2], [4, 46, 'l5 1-1 5-5-1z', t4], [20, 44, 'l7-2 1 4-6 2z', t2], [38, 46, 'l5 3-4 4-3-4z', t1], [52, 50, 'l6-1 1 5-6 1z', t3], [26, 58, 'l4 1-2 3z', t1]];
      return `<pattern id="${u}p" width="64" height="64" patternUnits="userSpaceOnUse">${chips.map((q) => `<path d="M${q[0]} ${q[1]}${q[2]}" fill="${q[3]}" opacity=".72"/>`).join('')}</pattern>`;
    }
    if (id === 'marble') {
      const dk = shade(c, -0.3);
      return `<pattern id="${u}p" width="120" height="150" patternUnits="userSpaceOnUse"><path d="M-10 30C20 18 34 58 62 48S104 16 130 38" fill="none" stroke="#fff" stroke-width="2.4" opacity=".6"/><path d="M-10 104C26 92 44 132 80 116S112 96 130 110" fill="none" stroke="#fff" stroke-width="1.5" opacity=".5"/><path d="M24 -10C34 30 12 62 28 92S44 138 32 160" fill="none" stroke="${dk}" stroke-width="1.1" opacity=".35"/><path d="M84 -10C78 24 98 50 90 80" fill="none" stroke="#fff" stroke-width="1" opacity=".45"/></pattern>`;
    }
    if (id === 'holo') return `<linearGradient id="${u}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9AD5" stop-opacity=".46"/><stop offset=".3" stop-color="#9AE8FF" stop-opacity=".42"/><stop offset=".55" stop-color="#FFF4A0" stop-opacity=".4"/><stop offset=".8" stop-color="#B9A6FF" stop-opacity=".44"/><stop offset="1" stop-color="#9AFFD8" stop-opacity=".42"/></linearGradient>`;
    return '';
  }

  /* ---------- assembling one character ---------- */
  let seq = 0;
  const liquidOf = (fl, ice) => (ice ? mix(fl.color, '#CFEFFF', 0.28) : fl.color);
  function ctx(o) {
    const d = designOf(o.design);
    const c = o.color || '#7ED4B6', c2 = o.color2 || '', a = o.accent || '#FFFFFF';
    const dmg = clamp(o.dmg || 0, 0, 1);
    const stage = o.stage != null ? o.stage : stageOf(dmg);
    const hp = o.hp != null ? clamp(o.hp, 0, 1) : 1 - dmg;
    const fl = flavorOf(o.flavor), ice = !!o.ice;
    const u = 'vc' + (++seq) + '-';
    const pattern = o.pattern || 'none';
    const clear = pattern === 'clear';
    const fy = d.face[1], b = d.body;
    const under = c2 ? mix(c, c2, clamp((fy - b.y) / b.h, 0, 1)) : c;
    const dark = !clear && lum(under) < 0.2;
    return {
      o, d, c, c2, a, dmg, stage, hp, fl, ice, u, dark, clear, pattern,
      liquid: liquidOf(fl, ice),
      fname: o.flavorLabel || flavorName(fl, ice),
      bottle: !!d.refill && o.bottle !== false,
      ink: dark ? '#F2F7F4' : '#1B2824',
      edge: shade(c2 ? mix(c, c2, 0.5) : c, -0.3, 0.05),
      tipC: mix(c2 ? mix(c, c2, 0.5) : c, '#2B3236', 0.62),
      fresh0: o.fresh0 || 0, fresh1: o.fresh1 || 0,
    };
  }

  function defsOf(k) {
    const { d, c, c2, u } = k;
    const hi = shade(c, 0.12, 0.02), lo = shade(c, -0.16, 0.02);
    const th = shade(k.tipC, 0.1), tl = shade(k.tipC, -0.1);
    const sil = d.parts.map((p) => `<path d="${pathOf(p)}"/>`).join('');
    const notches = k.stage >= 4 ? d.notch.slice(0, k.stage >= 5 ? 3 : 2).map((n) => `<polygon points="${notchPoly(n)}" fill="#000"/>`).join('') : '';
    return `<linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
      ${c2 ? `<linearGradient id="${u}g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
      <linearGradient id="${u}gh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>` : ''}
      <linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${th}"/><stop offset="1" stop-color="${tl}"/></linearGradient>
      <linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F4F6F7"/><stop offset=".35" stop-color="#B4BCC1"/><stop offset=".7" stop-color="#E4E8EA"/><stop offset="1" stop-color="#8C969C"/></linearGradient>
      <linearGradient id="${u}v" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
      <clipPath id="${u}s">${sil}</clipPath><clipPath id="${u}b"><path d="${pathOf(d.body)}"/></clipPath>
      <mask id="${u}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${notches}</mask>
      ${patternDef(k)}`;
  }

  /* the liquid window: a pill on the body (disposables), the pod's inside, or the glass tank */
  function windowSvg(k) {
    const { d, hp, u } = k; const [x, y, w, h, r] = d.win;
    const lvl = 0.1 + 0.9 * hp, ly = y + h * (1 - lvl);
    const dk = d.winStyle === 'dark';
    const coil = d.coil ? `<g transform="translate(${f1(x + w / 2)} ${f1(y + h - 2)}) scale(${d.coil})"><rect x="-8" y="-17" width="16" height="17" rx="3.5" fill="#37424A" stroke="rgba(255,255,255,.55)" stroke-width="1"/><path d="M-4.5,-13V-3M0,-13V-3M4.5,-13V-3" stroke="#BCC6CC" stroke-width="1.4" stroke-linecap="round"/></g>` : '';
    return `<clipPath id="${u}w"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${dk ? 'rgba(18,30,28,.55)' : 'rgba(255,255,255,.14)'}"/>
      <g clip-path="url(#${u}w)"><rect x="${x}" y="${f1(ly)}" width="${w}" height="${h}" fill="${k.liquid}" opacity="${dk ? 1 : 0.95}"/><rect x="${x}" y="${f1(ly)}" width="${w}" height="3" fill="#fff" opacity=".4"/><circle cx="${f1(x + w * 0.3)}" cy="${f1(ly + h * 0.35 * lvl + 6)}" r="2" fill="#fff" opacity=".45"/><circle cx="${f1(x + w * 0.66)}" cy="${f1(ly + h * 0.6 * lvl + 6)}" r="1.5" fill="#fff" opacity=".4"/>${coil}</g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="${dk ? 2 : 1.6}"/>`;
  }

  /* what shows through a see-through body: a battery and a little circuit board */
  function innards(k, b) {
    const x = b.x, y = b.y, w = b.w, h = b.h, a = k.a;
    return `<g clip-path="url(#${k.u}b)"><rect x="${x + 10}" y="${f1(y + h * 0.5)}" width="${w - 20}" height="${f1(h * 0.42)}" rx="9" fill="#2C3538" opacity=".62"/><rect x="${x + 16}" y="${f1(y + h * 0.5 + 6)}" width="${f1((w - 32) * 0.45)}" height="5" rx="2.5" fill="#fff" opacity=".28"/><rect x="${x + 10}" y="${f1(y + h * 0.1)}" width="${w - 20}" height="${f1(h * 0.28)}" rx="6" fill="#2E8F66" opacity=".55"/>${[0, 1, 2, 3, 4].map((i) => dot(f1(x + 20 + i * ((w - 40) / 4)), f1(y + h * 0.1 + 11), 2.3, '#F3D27A', 0.9)).join('')}<path d="M${x + 14},${f1(y + h * 0.1 + 22)}H${f1(x + w * 0.55)}L${f1(x + w * 0.62)},${f1(y + h * 0.1 + 16)}H${x + w - 14}" fill="none" stroke="#F3D27A" stroke-width="1.4" opacity=".8"/>${dot(f1(x + w - 24), f1(y + h * 0.5 + 22), 3, a, 0.9)}</g>`;
  }

  function innerOf(k) {
    const { d, a, u } = k;
    let s = '', glassHi = '';
    d.parts.forEach((p) => {
      const path = pathOf(p);
      let fill, stroke = k.edge, sw = 3, extra = '';
      if (p.k === 'body') {
        if (k.clear) s += innards(k, p);
        fill = k.c2 ? `url(#${u}g2)` : k.o.flat3d ? k.c : `url(#${u}g)`;            // flat3d: no baked edge line or side shading — the 3D lighting does that
        if (k.o.flat3d) { stroke = 'none'; sw = 0; }
        if (k.clear) extra = ' fill-opacity=".5"';
      } else if (p.k === 'tip') fill = `url(#${u}t)`;
      else if (p.k === 'cap') { fill = `url(#${u}c)`; stroke = '#69737A'; sw = 2.4; }
      else if (p.fill === 'accent') fill = a;
      else if (p.fill === 'glass') { fill = 'rgba(255,255,255,.2)'; stroke = 'rgba(255,255,255,.75)'; sw = 2; glassHi += `<rect x="${p.x + 6}" y="${p.y + 10}" width="4" height="${f1(p.h - 30)}" rx="2" fill="#fff" opacity=".4"/>`; }
      else if (p.k === 'pod') { fill = mix(k.c, '#ffffff', 0.35); extra = ' fill-opacity=".34"'; stroke = 'rgba(255,255,255,.8)'; sw = 2.2; glassHi += `<rect x="${p.x + 7}" y="${p.y + 10}" width="4" height="${f1(p.h - 30)}" rx="2" fill="#fff" opacity=".4"/>`; }
      else fill = k.tipC;
      s += `<path d="${path}" fill="${fill}"${extra} stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      if (p.k === 'body' && k.c2 && !k.o.flat3d) s += `<path d="${path}" fill="url(#${u}gh)"/>`;
    });
    const bp = pathOf(d.body);
    if (k.pattern === 'brushed') s += `<path d="${bp}" fill="url(#${u}p)"/><path d="${bp}" fill="url(#${u}bs)"/>`;
    else if (k.pattern !== 'none' && k.pattern !== 'clear') s += `<path d="${bp}" fill="url(#${u}p)"/>`;
    if (!k.o.flat3d) s += `<path d="${bp}" fill="url(#${u}v)"/>`;
    s += `<g clip-path="url(#${u}b)">${k.o.flat3d ? '' : `<g fill="#fff" opacity="${k.clear ? 0.4 : 0.26}">${d.gloss}</g>`}${d.details(a, k)}</g>`;
    s += windowSvg(k) + glassHi;
    if (d.led) s += `<circle class="vc-led" cx="${d.led[0]}" cy="${d.led[1]}" r="3.6" fill="#FFF2A8" opacity="${f1(0.25 + 0.75 * k.hp)}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`;
    if (!k.o.faceless) s += `<g clip-path="url(#${u}s)">${cracksSvg(boxOf(d.body), k.dmg, k.fresh0, k.fresh1)}</g>`;
    if (k.clear && !k.o.faceless) { const [fx, fy, es, sc] = d.face; s += `<rect x="${f1(fx - es - 24 * sc)}" y="${f1(fy - 24 * sc)}" width="${f1((es + 24 * sc) * 2)}" height="${f1(50 * sc)}" rx="${f1(18 * sc)}" fill="#fff" opacity=".4"/>`; }
    if (!k.o.faceless) { s += faceSvg(k.stage, d.face, k.ink, d.narrow && true); if (k.stage >= 3) s += bandageSvg(d.bandage); }
    return s;
  }

  function mistSvg(k) {
    const [mx, my] = k.d.mist; const col = mix(k.liquid, k.ice ? '#DDF4FF' : '#ffffff', 0.62);
    const op = f1(0.15 + 0.5 * k.hp);
    return `<g class="vc-mist" fill="${col}" opacity="${op}"><circle class="vc-puff" cx="${mx - 5}" cy="${my}" r="7"/><circle class="vc-puff" cx="${mx + 5}" cy="${my - 6}" r="9"/><circle class="vc-puff" cx="${mx}" cy="${my - 14}" r="6"/></g>`;
  }
  function crumbleSvg(k) {
    const n = k.d.notch.slice(0, 2); const col = k.c;
    return `<g class="vc-crumble">${n.map((q, i) => `<polygon class="vc-crumb" style="animation-delay:${i * 1.3}s" points="${P(q[0] + q[2] * 4, q[1] + q[3] * 4)} ${P(q[0] + q[2] * 4 + 6, q[1] + q[3] * 4 + 3)} ${P(q[0] + q[2] * 4 + 1, q[1] + q[3] * 4 + 8)}" fill="${col}" stroke="${k.edge}" stroke-width="1.5" stroke-linejoin="round"/>`).join('')}</g>`;
  }

  /* ---------- the e-liquid bottle (standing next to a refillable vape) ---------- */
  const BODY_P = 'M-27,-12Q-27,0 -15,0H15Q27,0 27,-12V-62Q27,-76 12,-80L10,-84H-10L-12,-80Q-27,-76 -27,-62Z';
  const labelLines = (s) => {
    s = String(s || '').trim(); const ws = s.split(/\s+/);
    if (ws.length < 2 || s.length <= 9) return [s];
    let best = 1, bd = 1e9;
    for (let i = 1; i < ws.length; i++) { const dd = Math.abs(ws.slice(0, i).join(' ').length - ws.slice(i).join(' ').length); if (dd < bd) { bd = dd; best = i; } }
    return [ws.slice(0, best).join(' '), ws.slice(best).join(' ')];
  };
  const textW = (s, fs) => Array.from(s).reduce((n, ch) => n + (/[ᄀ-ᇿ㄰-㆏가-힯぀-ヿ一-鿿]/.test(ch) ? 1 : ch === ' ' ? 0.3 : 0.6) * fs, 0);

  function bottleSvg(k) {
    const { fl, u, ice } = k; const L = k.liquid;
    const lvl = 0.3 + 0.62 * k.hp, ly = -(10 + 68 * lvl);
    const edge = shade(fl.color, -0.36, 0.05), ink = shade(fl.color, -0.42, 0.08);
    const lines = labelLines(k.fname); const fs = lines.length > 1 ? 7.6 : 8.6;
    const txt = lines.map((ln, i) => {
      const y = lines.length > 1 ? -23.5 + i * 8.6 : -21.5;
      const tl = textW(ln, fs) > 46 ? ` textLength="46" lengthAdjust="spacingAndGlyphs"` : '';
      return `<text x="0" y="${y}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${ink}"${tl} data-i18n-skip>${esc(ln)}</text>`;
    }).join('');
    const cube = (x, y, sz, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" rx="2.6" fill="#DDF3FF" fill-opacity=".9" stroke="#fff" stroke-width="1.3"/><path d="M${-sz / 2 + 2.2},${-sz / 2 + 2.8}h${f1(sz * 0.4)}" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></g>`;
    let s = `<clipPath id="${u}bc"><path d="${BODY_P}"/></clipPath>
      <linearGradient id="${u}bf" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#E2F6FF" stop-opacity="0"/><stop offset="1" stop-color="#E2F6FF" stop-opacity=".6"/></linearGradient>
      <path d="${BODY_P}" fill="${mix(L, '#ffffff', 0.72)}" opacity=".5"/>
      <g clip-path="url(#${u}bc)"><rect x="-30" y="${f1(ly)}" width="60" height="${f1(-ly + 4)}" fill="${L}"/><rect x="-30" y="${f1(ly)}" width="60" height="3" fill="#fff" opacity=".45"/>
        <rect x="-30" y="-64" width="60" height="50" fill="${mix(fl.color, '#ffffff', 0.86)}"/><rect x="-30" y="-64" width="60" height="4.5" fill="${fl.color}"/><rect x="-30" y="-18.5" width="60" height="4.5" fill="${fl.color}"/>
        ${ice ? `<rect x="-30" y="-80" width="60" height="80" fill="url(#${u}bf)"/>` : ''}</g>
      <g transform="translate(0 -43) scale(.54)">${iconByName(fl.ic)}</g>${txt}
      ${ice ? `<g transform="translate(19 -56)"><circle r="6.4" fill="#E4F6FF" stroke="#7FD1EA" stroke-width="1"/><g transform="scale(.3)">${IC.snow('#4FB8DA')}</g></g>` : ''}
      <path d="${BODY_P}" fill="none" stroke="${edge}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="-22" y="-58" width="3.6" height="30" rx="1.8" fill="#fff" opacity=".5"/>
      <rect x="-12" y="-104" width="24" height="23" rx="5" fill="#2C3438" stroke="#171C1F" stroke-width="1.4"/>${[-6, -2, 2, 6].map((x) => `<rect x="${x - 0.6}" y="-101" width="1.2" height="17" rx=".6" fill="#fff" opacity=".18"/>`).join('')}
      <path d="M-3.4,-104L-2,-119H2L3.4,-104Z" fill="#2C3438" stroke="#171C1F" stroke-width="1.2" stroke-linejoin="round"/>
      ${ice ? cube(-31, -6, 11, -14) + cube(30, -5, 9, 12) : ''}`;
    return s;
  }
  /* standing → lying on its side, with a little spill */
  const bottleRest = (d) => `translate(${236 - d.bx}px,-27px) rotate(-84deg)`;
  function bottleWrap(k, lying) {
    const bx = k.d.bx;
    return `${lying ? `<ellipse cx="108" cy="${GROUND - 1}" rx="38" ry="5" fill="${k.liquid}" opacity=".55"/>` : ''}<g class="vc-bottle-w" style="transform-origin:${bx}px ${GROUND}px;${lying ? 'transform:' + bottleRest(k.d) : ''}"><g transform="translate(${bx} ${GROUND}) scale(1.1)" class="vc-bottle">${bottleSvg(k)}</g></g>`;
  }

  /* where the ground shadow goes, and where the picture starts */
  function frame(k, o) {
    const d = k.d, bb = d.bbox; const refill = !!d.refill;
    const gl = bb[0], gr = k.bottle ? d.bx + 31 : bb[0] + bb[2];
    return {
      vx: refill && !k.bottle ? d.cx - 120 : 0,
      shCx: refill ? (gl + gr) / 2 : 120,
      shRx: refill ? (gr - gl) / 2 + 8 : bb[2] * 0.6,
    };
  }

  /* the flat picture that is wrapped onto the 3D model (js/vape3d.js): no bites cut out (they become dark craters instead), no animation */
  function flat3dChips(k) {
    if (k.stage < 4) return '';
    const polys = k.d.notch.slice(0, k.stage >= 5 ? 3 : 2).map((n) => `<polygon points="${notchPoly(n)}" fill="#0F1614" opacity=".92"/>`).join('');
    return `<g clip-path="url(#${k.u}s)">${polys}</g>`;
  }
  /* everything js/vape3d.js needs to build the same vape in 3D: the same parts, colours and liquid level as the flat drawing */
  function model(o = {}) {
    const k = ctx(o), fr = frame(k, o), d = k.d;
    return {
      design: normDesign(o.design), parts: d.parts, body: d.body, refill: !!d.refill, narrow: !!d.narrow, bottle: k.bottle, bx: d.bx, face: d.face, win: d.win, winStyle: d.winStyle, coil: d.coil || 0,
      color: k.c, color2: k.c2, accent: k.a, tip: k.tipC, liquid: k.liquid, flavor: k.fl, ice: k.ice, clear: k.clear, dark: k.dark, hp: k.hp, stage: k.stage, dmg: k.dmg,
      vx: fr.vx, W, H, GROUND,
    };
  }

  function svg(o = {}) {
    const k = ctx(o); const fr = frame(k, o);
    const cls = ['vc', 'vc-s' + k.stage, o.anim ? 'vc-anim' : '', o.hit ? 'vc-hit' : ''].filter(Boolean).join(' ');
    return `<svg class="${cls}" viewBox="${fr.vx} 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(o.label || 'Your vape character')}" focusable="false">
      <defs>${defsOf(k)}</defs>
      ${o.shadow === false ? '' : `<ellipse class="vc-shadow" cx="${f1(fr.shCx)}" cy="${GROUND + 2}" rx="${f1(fr.shRx)}" ry="7" fill="rgba(23,36,33,.16)"/>`}
      ${k.bottle ? bottleWrap(k, false) : ''}
      <g class="vc-bob"><g class="vc-char"${o.flat3d ? '' : ` mask="url(#${k.u}m)"`}>${innerOf(k)}</g>${o.flat3d ? flat3dChips(k) : ''}${o.anim ? mistSvg(k) : ''}${o.anim && k.stage >= 4 ? crumbleSvg(k) : ''}</g>
    </svg>`;
  }

  /* ---------- breaking into pieces ---------- */
  const area = (poly) => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  function centroid(poly, A) {
    let cx = 0, cy = 0;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; const cr = p[0] * q[1] - q[0] * p[1]; cx += (p[0] + q[0]) * cr; cy += (p[1] + q[1]) * cr; }
    return [cx / (6 * A), cy / (6 * A)];
  }
  function clipPoly(poly, ax, ay, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const dp = ax * p[0] + ay * p[1] - c, dq = ax * q[0] + ay * q[1] - c;
      if (dp <= 0) out.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) { const t = dp / (dp - dq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
    }
    return out;
  }
  function voronoi(seeds, box) {
    return seeds.map((s, i) => {
      let poly = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
      for (let j = 0; j < seeds.length && poly.length; j++) {
        if (j === i) continue;
        const t = seeds[j]; const ax = t[0] - s[0], ay = t[1] - s[1];
        poly = clipPoly(poly, ax, ay, (ax * (s[0] + t[0]) + ay * (s[1] + t[1])) / 2);
      }
      return poly;
    });
  }

  /* where every piece starts, flies and finally lies — the same every time for the same seed */
  function shardPlan(o) {
    const d = designOf(o.design); const rnd = prng(((o.seed || 1) * 2654435761) >>> 0);
    const [fx, fy] = d.face; const bb = d.bbox;
    const seeds = [[fx, fy]];
    [[24, 5], [56, 8], [98, 11], [150, 14]].forEach(([r, n]) => {
      const off = rnd() * Math.PI * 2;
      for (let i = 0; i < n; i++) { const ang = off + (i / n) * Math.PI * 2 + (rnd() - 0.5) * ((Math.PI * 2) / n) * 0.7; const rad = r * (0.82 + rnd() * 0.36); seeds.push([fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad * 1.15]); }
    });
    const cells = voronoi(seeds, [bb[0] - 4, bb[1] - 4, bb[0] + bb[2] + 4, bb[1] + bb[3] + 4]);
    const out = [];
    cells.forEach((poly) => {
      if (poly.length < 3) return;
      const A = area(poly); if (Math.abs(A) < 40) return;
      const [cx, cy] = centroid(poly, A);
      const samples = [[cx, cy]]; poly.forEach((q) => { samples.push([(cx + q[0]) / 2, (cy + q[1]) / 2]); samples.push([(cx + q[0] * 3) / 4, (cy + q[1] * 3) / 4]); });
      if (!samples.some(([x, y]) => d.parts.some((p) => inside(p, x, y)))) return;
      out.push({ pts: poly.map((q) => P(q[0], q[1])).join(' '), cx, cy, rad: Math.max(...poly.map((q) => Math.hypot(q[0] - cx, q[1] - cy))) });
    });
    const c0 = d.cx, spread = d.refill ? 58 : 94;
    out.forEach((sh) => {
      const dx = sh.cx - fx, dy = sh.cy - fy, len = Math.hypot(dx, dy) || 1;
      sh.burst = { x: (dx / len) * (36 + rnd() * 44), y: (dy / len) * (28 + rnd() * 30) - 22 - rnd() * 36, r: (rnd() - 0.5) * 200 };
      const fcx = clamp(c0 + (sh.cx - c0) * 1.12 + (rnd() - 0.5) * 56, c0 - spread, c0 + spread);
      const mound = 30 * Math.max(0, 1 - Math.abs(fcx - c0) / 90) * (0.35 + rnd() * 0.65);
      sh.rest = { x: fcx - sh.cx, y: GROUND - 3 - sh.rad * (0.28 + rnd() * 0.25) - rnd() * 7 - mound - sh.cy, r: (rnd() < 0.5 ? -1 : 1) * (30 + rnd() * 140) };
      sh.delay = Math.floor(rnd() * 70);
    });
    return out;
  }
  const tf = (p) => `translate(${f1(p.x)}px,${f1(p.y)}px) rotate(${f1(p.r)}deg)`;

  function shardsSvg(o, plan, final) {
    const k = ctx(Object.assign({}, o, { dmg: 1, stage: 5, hp: 0.04, fresh0: 0, fresh1: 0 })); const fr = frame(k, o);
    const clips = plan.map((s, i) => `<clipPath id="${k.u}k${i}"><polygon points="${s.pts}"/></clipPath>`).join('');
    const gs = plan.map((s, i) => `<g class="vc-shard" data-i="${i}" clip-path="url(#${k.u}k${i})" style="transform-origin:${f1(s.cx)}px ${f1(s.cy)}px;${final ? 'transform:' + tf(s.rest) : ''}"><use href="#${k.u}ch"/></g>`).join('');
    return `<svg class="vc vc-ko" viewBox="${fr.vx} 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(o.label || 'Your vape character, broken into pieces')}" focusable="false">
      <defs>${defsOf(k)}${clips}<g id="${k.u}ch" mask="url(#${k.u}m)">${innerOf(k)}</g></defs>
      <ellipse class="vc-shadow" cx="${f1(fr.shCx)}" cy="${GROUND + 2}" rx="${f1(final ? 100 : fr.shRx)}" ry="7" fill="rgba(23,36,33,.16)"/>
      ${k.bottle ? bottleWrap(Object.assign({}, k, { hp: final ? 0.1 : 0.4 }), final) : ''}
      ${gs}
    </svg>`;
  }
  const pile = (o) => shardsSvg(o, shardPlan(o), true);

  function shatter(host, o, done) {
    const plan = shardPlan(o);
    host.innerHTML = shardsSvg(o, plan, false);
    const root = host.querySelector('svg');
    const reduce = B.u && B.u.reduceMotion && B.u.reduceMotion();
    const finish = () => { host.innerHTML = shardsSvg(o, plan, true); if (done) done(); };
    if (reduce || !root.animate) { finish(); return () => {}; }
    let alive = true; const timers = []; const anims = [];
    const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
    root.classList.add('vc-wind');
    later(() => {
      root.classList.remove('vc-wind');
      const flash = document.createElement('div'); flash.className = 'vc-flash'; host.appendChild(flash);
      flash.animate([{ opacity: 0.85, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(2.4)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
      later(() => flash.remove(), 600);
      const gs = Array.from(root.querySelectorAll('.vc-shard'));
      gs.forEach((g, i) => {
        const s = plan[i];
        anims.push(g.animate([
          { transform: 'translate(0px,0px) rotate(0deg)', offset: 0, easing: 'cubic-bezier(.08,.75,.25,1)' },
          { transform: tf(s.burst), offset: 0.2, easing: 'cubic-bezier(.55,0,.95,.55)' },
          { transform: tf(s.rest), offset: 0.74, easing: 'cubic-bezier(.2,.6,.4,1)' },
          { transform: tf({ x: s.rest.x, y: s.rest.y - 7, r: s.rest.r + 6 }), offset: 0.86, easing: 'cubic-bezier(.55,0,.95,.55)' },
          { transform: tf(s.rest), offset: 1 },
        ], { duration: 2100, delay: s.delay, fill: 'forwards' }));
      });
      const bt = root.querySelector('.vc-bottle-w'); const rest = bottleRest(designOf(o.design));
      if (bt) anims.push(bt.animate([
        { transform: 'translate(0px,0px) rotate(0deg)', offset: 0, easing: 'cubic-bezier(.08,.75,.25,1)' },
        { transform: 'translate(6px,-8px) rotate(12deg)', offset: 0.2, easing: 'cubic-bezier(.55,0,.95,.55)' },
        { transform: rest, offset: 0.78, easing: 'cubic-bezier(.2,.6,.4,1)' },
        { transform: `translate(${236 - designOf(o.design).bx}px,-31px) rotate(-80deg)`, offset: 0.88, easing: 'cubic-bezier(.55,0,.95,.55)' },
        { transform: rest, offset: 1 },
      ], { duration: 2100, delay: 40, fill: 'forwards' }));
      const sh = root.querySelector('.vc-shadow'); if (sh) sh.animate([{ rx: 60 }, { rx: 100 }], { duration: 1500, delay: 400, fill: 'forwards', easing: 'ease-out' });
      later(() => { finish(); }, 2300);
    }, 780);
    return () => { alive = false; timers.forEach(clearTimeout); anims.forEach((a) => { try { a.cancel(); } catch (e) { /* ignore */ } }); };
  }

  function confetti(host, n = 44) {
    if (B.u && B.u.reduceMotion && B.u.reduceMotion()) return;
    const box = document.createElement('div'); box.className = 'vc-confetti'; box.setAttribute('aria-hidden', 'true');
    const cols = ['#77B995', '#F5B83D', '#FF7A66', '#6CB6F2', '#C257C9', '#F7DA4B', '#FFFFFF', '#2E6B4C'];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); const sz = 6 + Math.random() * 7;
      p.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;top:-12px;width:${sz.toFixed(1)}px;height:${(sz * (Math.random() < 0.5 ? 1 : 0.5)).toFixed(1)}px;background:${cols[i % cols.length]};border-radius:${Math.random() < 0.3 ? '50%' : '2px'}`;
      box.appendChild(p);
      if (p.animate) p.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: `translate(${((Math.random() - 0.5) * 120).toFixed(0)}px,${(260 + Math.random() * 120).toFixed(0)}px) rotate(${((Math.random() - 0.5) * 900).toFixed(0)}deg)`, opacity: 0.9, offset: 0.8 }, { transform: `translate(${((Math.random() - 0.5) * 140).toFixed(0)}px,${(340 + Math.random() * 120).toFixed(0)}px) rotate(${((Math.random() - 0.5) * 1000).toFixed(0)}deg)`, opacity: 0 }], { duration: 2400 + Math.random() * 1600, delay: Math.random() * 600, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' });
    }
    host.appendChild(box);
    setTimeout(() => box.remove(), 5200);
  }

  B.vapeArt = {
    DESIGNS, DESIGN_GROUPS, PALETTE, GRADIENTS, ACCENTS, PATTERNS, FLAVORS, FLAVOR_GROUPS,
    flavorOf, flavorName, fruit, designOf, normDesign, svg, model, pile, shatter, confetti,
    stageOf, crackCount, STAGE_LABELS, CRACK_COUNT: CRACKS.length, shade, mix, lum,
  };
})();
