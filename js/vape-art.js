/* BREATH — "My Vape": the character's artwork
 *
 * The whole character is drawn as inline SVG from a handful of choices (design, colours, pattern,
 * flavour, damage). There are no images, no libraries and nothing is downloaded. The same drawing
 * serves the small design tiles, the big preview, the home screen and the final shatter.
 *
 *   B.vapeArt.svg({ design, color, accent, pattern, flavor, dmg, hp, anim, label })  -> '<svg …>'
 *   B.vapeArt.shatter(host, opts, onDone)   plays "crack → burst → pieces fall" and leaves the pile
 *   B.vapeArt.pile(opts)                    the finished pile of pieces, as a static '<svg …>'
 *
 * dmg is 0 (brand new) … 1 (about to break); the face and the cracks follow it. hp is the juice level.
 * Everything cosmetic: the flavour only tints the juice window and the little puffs of mist.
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

  /* ---------- the choices ---------- */
  const PALETTE = [
    ['Black', '#202428'], ['Graphite', '#59626A'], ['Silver', '#C3CAD0'], ['Pearl', '#F2F3F1'],
    ['Burgundy', '#7A2438'], ['Cherry', '#E2434B'], ['Coral', '#FF7A66'], ['Peach', '#FFC2A1'],
    ['Tangerine', '#FF9A3D'], ['Amber', '#F5B83D'], ['Gold', '#D4A83A'], ['Sunny', '#F7DA4B'],
    ['Lime', '#B7DB4E'], ['Leaf', '#4FB36B'], ['Forest', '#2F6B4A'], ['Mint', '#7ED4B6'],
    ['Teal', '#2FA39A'], ['Aqua', '#4FC3E0'], ['Sky', '#6CB6F2'], ['Blue', '#3F7BE8'],
    ['Navy', '#1F2D5C'], ['Indigo', '#5B5FD6'], ['Violet', '#8C5BD6'], ['Lavender', '#B9A7E8'],
    ['Orchid', '#C257C9'], ['Pink', '#F287B7'], ['Rose', '#E9728E'], ['Brown', '#8B5E3C'],
    ['Sand', '#D9C3A0'], ['Slate', '#6F8798'], ['Olive', '#7C8A3E'], ['Sage', '#A9BFA2'],
  ].map(([name, hex]) => ({ name, hex }));

  const ACCENTS = [
    ['White', '#FFFFFF'], ['Black', '#1F2326'], ['Gold', '#E3B13C'], ['Silver', '#D6DCE0'],
    ['Coral', '#FF6F61'], ['Orange', '#FF8A2B'], ['Lime', '#A6D63B'], ['Teal', '#1FA89D'],
    ['Sky', '#4EA8F5'], ['Violet', '#8C5BD6'], ['Pink', '#F06CA6'], ['Red', '#E0373F'],
  ].map(([name, hex]) => ({ name, hex }));

  const PATTERNS = [
    { id: 'none', label: 'Plain' }, { id: 'stripes', label: 'Stripes' }, { id: 'dots', label: 'Dots' },
    { id: 'checks', label: 'Checks' }, { id: 'zigzag', label: 'Zigzag' },
  ];

  /* flavour = a juice colour and a one-word personality. Deliberately plain categories. */
  const FLAVORS = [
    { id: 'mint', label: 'Mint', color: '#7ED8BE', trait: 'Cool-headed' },
    { id: 'menthol', label: 'Menthol', color: '#A8E3F0', trait: 'Icy' },
    { id: 'tobacco', label: 'Tobacco', color: '#B98B5E', trait: 'Old-school' },
    { id: 'fruit', label: 'Mixed fruit', color: '#FF9F6B', trait: 'Chatty' },
    { id: 'berry', label: 'Berry', color: '#C0467F', trait: 'Sweet-talker' },
    { id: 'citrus', label: 'Citrus', color: '#F4C542', trait: 'Zesty' },
    { id: 'tropical', label: 'Tropical', color: '#FF8A3D', trait: 'Laid-back' },
    { id: 'grape', label: 'Grape', color: '#8E5BD0', trait: 'Dramatic' },
    { id: 'melon', label: 'Watermelon', color: '#FF6B7D', trait: 'Cheerful' },
    { id: 'coffee', label: 'Coffee', color: '#8A5A3B', trait: 'Grumpy' },
    { id: 'vanilla', label: 'Vanilla / dessert', color: '#F1DFAE', trait: 'Smooth' },
    { id: 'cola', label: 'Cola', color: '#6B4033', trait: 'Fizzy' },
    { id: 'other', label: 'Other / not sure', color: '#9FB3AA', trait: 'Mysterious' },
  ];
  const flavorOf = (id) => FLAVORS.find((f) => f.id === id) || FLAVORS[FLAVORS.length - 1];

  /* ---------- the six bodies ----------
   * parts are drawn in order; `body` is the main shape (cracks, pattern and gloss follow it).
   * face = [centre x, centre y, half the eye distance, scale]   win = the juice window [x,y,w,h,r]
   * notch = bites that appear when it is nearly broken: [x, y, outward dx, dy, depth, width]  */
  const D = {
    stick: {
      label: 'Long & slim', blurb: 'Tall and sleek',
      parts: [
        { k: 'tip', x: 104, y: 16, w: 32, h: 38, rt: 11, rb: 3 },
        { k: 'body', x: 86, y: 46, w: 68, h: 250, rt: 26, rb: 20 },
      ],
      face: [120, 128, 18, 0.95], win: [108, 188, 24, 70, 10], mist: [120, 12], led: [120, 71],
      bandage: [132, 94, -25], narrow: true,
      notch: [[154, 196, 1, 0, 9, 10], [86, 254, -1, 0, 8, 9], [146, 52, 0.7, -0.7, 8, 9]],
      gloss: '<rect x="95" y="64" width="8" height="120" rx="4"/>',
      details: (a) => `<rect x="80" y="62" width="80" height="16" fill="${a}"/><rect x="80" y="274" width="80" height="8" fill="${a}"/><circle cx="120" cy="170" r="6.5" fill="${a}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>`,
    },
    mini: {
      label: 'Small & chubby', blurb: 'Short and cuddly',
      parts: [
        { k: 'tip', x: 102, y: 92, w: 36, h: 36, rt: 12, rb: 3 },
        { k: 'body', x: 60, y: 118, w: 120, h: 178, rt: 42, rb: 30 },
      ],
      face: [120, 208, 24, 1.15], win: [84, 138, 72, 22, 10], mist: [120, 88], led: [160, 150],
      bandage: [150, 178, 25],
      notch: [[180, 176, 1, 0, 12, 12], [60, 268, -1, 0, 11, 11], [70, 130, -0.7, -0.7, 9, 10]],
      gloss: '<rect x="70" y="170" width="9" height="86" rx="4.5"/>',
      details: (a) => `<circle cx="120" cy="276" r="8" fill="${a}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>`,
    },
    orb: {
      label: 'Round', blurb: 'A perfect little ball',
      parts: [
        { k: 'tip', x: 102, y: 80, w: 36, h: 44, rt: 12, rb: 3 },
        { k: 'base', x: 84, y: 282, w: 72, h: 14, rt: 4, rb: 7, fill: 'accent' },
        { k: 'body', c: [120, 198, 92] },
      ],
      face: [120, 210, 30, 1.35], win: [104, 120, 32, 32, 16], mist: [120, 74],
      bandage: [166, 160, 30],
      notch: [[190.5, 139, 0.766, -0.643, 14, 13], [33.6, 229.5, -0.94, 0.342, 13, 12], [151.5, 284.5, 0.342, 0.94, 11, 12]],
      gloss: '<ellipse cx="80" cy="152" rx="13" ry="30" transform="rotate(38 80 152)"/>',
      details: (a) => `<circle cx="120" cy="136" r="21" fill="none" stroke="${a}" stroke-width="5"/>`,
    },
    box: {
      label: 'Box & tank', blurb: 'Boxy, with a glass tank',
      parts: [
        { k: 'tip', x: 108, y: 50, w: 24, h: 34, rt: 8, rb: 2 },
        { k: 'tank', x: 92, y: 80, w: 56, h: 86, rt: 14, rb: 6, fill: 'glass' },
        { k: 'ring', x: 86, y: 158, w: 68, h: 16, rt: 6, rb: 4, fill: 'accent' },
        { k: 'btn', x: 180, y: 198, w: 9, h: 16, rt: 4, rb: 4, fill: 'accent' },
        { k: 'btn', x: 180, y: 222, w: 9, h: 16, rt: 4, rb: 4, fill: 'accent' },
        { k: 'body', x: 58, y: 168, w: 124, h: 128, rt: 24, rb: 22 },
      ],
      face: [120, 246, 24, 1.0], win: [98, 90, 44, 66, 10], mist: [120, 44],
      bandage: [140, 128, -25],
      notch: [[182, 232, 1, 0, 12, 12], [58, 270, -1, 0, 11, 11], [148, 112, 1, 0, 6, 8]],
      gloss: '<rect x="68" y="182" width="8" height="84" rx="4"/>',
      details: (a) => `<rect x="94" y="182" width="52" height="22" rx="6" fill="#1D2623"/><rect x="100" y="190" width="14" height="6" rx="3" fill="${a}"/><rect x="118" y="190" width="9" height="6" rx="3" fill="${a}" opacity=".7"/><rect x="131" y="190" width="9" height="6" rx="3" fill="${a}" opacity=".45"/>`,
    },
    pod: {
      label: 'Flat pod', blurb: 'Slim and flat',
      parts: [
        { k: 'tip', x: 98, y: 62, w: 44, h: 40, rt: 12, rb: 3 },
        { k: 'body', x: 70, y: 96, w: 100, h: 200, rt: 28, rb: 26 },
      ],
      face: [120, 234, 22, 1.05], win: [88, 114, 64, 50, 12], mist: [120, 56], led: [120, 184],
      bandage: [148, 182, 20],
      notch: [[170, 150, 1, 0, 10, 11], [70, 252, -1, 0, 10, 10], [78, 104, -0.7, -0.7, 8, 9]],
      gloss: '<rect x="79" y="176" width="8" height="90" rx="4"/>',
      details: (a) => `<rect x="70" y="170" width="100" height="6" fill="${a}" opacity=".9"/><circle cx="120" cy="278" r="7" fill="${a}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>`,
    },
    capsule: {
      label: 'Chunky', blurb: 'Big and soft',
      parts: [
        { k: 'tip', x: 102, y: 48, w: 36, h: 36, rt: 11, rb: 3 },
        { k: 'body', x: 62, y: 76, w: 116, h: 220, rt: 58, rb: 40 },
      ],
      face: [120, 234, 26, 1.2], win: [92, 140, 56, 34, 14], mist: [120, 42],
      bandage: [152, 192, 25],
      notch: [[161, 93, 0.707, -0.707, 11, 12], [62, 240, -1, 0, 10, 11], [178, 262, 1, 0, 10, 10]],
      gloss: '<rect x="76" y="132" width="9" height="104" rx="4.5"/>',
      details: (a) => `<rect x="60" y="108" width="120" height="14" fill="${a}"/><circle cx="96" cy="281" r="4.5" fill="${a}"/><circle cx="120" cy="281" r="4.5" fill="${a}"/><circle cx="144" cy="281" r="4.5" fill="${a}"/>`,
    },
  };
  const DESIGNS = Object.keys(D).map((id) => ({ id, label: D[id].label, blurb: D[id].blurb }));
  const designOf = (id) => D[id] || D.orb;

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
  Object.keys(D).forEach((k) => { D[k].body = D[k].parts.find((p) => p.k === 'body'); D[k].bbox = unionBox(D[k]); });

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

  function patternDef(id, u, color) {
    const o = 0.32;
    if (id === 'stripes') return `<pattern id="${u}p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="16" fill="${color}" opacity="${o}"/></pattern>`;
    if (id === 'dots') return `<pattern id="${u}p" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="3.4" fill="${color}" opacity="${o + 0.12}"/></pattern>`;
    if (id === 'checks') return `<pattern id="${u}p" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${color}" opacity="${o}"/><rect x="12" y="12" width="12" height="12" fill="${color}" opacity="${o}"/></pattern>`;
    if (id === 'zigzag') return `<pattern id="${u}p" width="24" height="14" patternUnits="userSpaceOnUse"><path d="M0 10L6 3L12 10L18 3L24 10" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" opacity="${o + 0.12}"/></pattern>`;
    return '';
  }

  /* ---------- assembling one character ---------- */
  let seq = 0;
  function ctx(o) {
    const d = designOf(o.design);
    const c = o.color || '#7ED4B6', a = o.accent || '#FFFFFF';
    const dmg = clamp(o.dmg || 0, 0, 1);
    const stage = o.stage != null ? o.stage : stageOf(dmg);
    const hp = o.hp != null ? clamp(o.hp, 0, 1) : 1 - dmg;
    const fl = flavorOf(o.flavor);
    const u = 'vc' + (++seq) + '-';
    const dark = lum(c) < 0.2;
    return {
      o, d, c, a, dmg, stage, hp, fl, u, dark,
      ink: dark ? '#F2F7F4' : '#1B2824',
      edge: shade(c, -0.3, 0.05),
      tipC: mix(c, '#2B3236', 0.62),
      fresh0: o.fresh0 || 0, fresh1: o.fresh1 || 0,
      pattern: o.pattern || 'none',
    };
  }

  function defsOf(k) {
    const { d, c, u } = k;
    const hi = shade(c, 0.12, 0.02), lo = shade(c, -0.16, 0.02);
    const th = shade(k.tipC, 0.1), tl = shade(k.tipC, -0.1);
    const sil = d.parts.map((p) => `<path d="${pathOf(p)}"/>`).join('');
    const notches = k.stage >= 4 ? d.notch.slice(0, k.stage >= 5 ? 3 : 2).map((n) => `<polygon points="${notchPoly(n)}" fill="#000"/>`).join('') : '';
    return `<linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
      <linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${th}"/><stop offset="1" stop-color="${tl}"/></linearGradient>
      <linearGradient id="${u}v" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
      <clipPath id="${u}s">${sil}</clipPath><clipPath id="${u}b"><path d="${pathOf(d.body)}"/></clipPath>
      <mask id="${u}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${notches}</mask>
      ${patternDef(k.pattern, u, k.a)}`;
  }

  function windowSvg(k) {
    const { d, fl, hp, u } = k; const [x, y, w, h, r] = d.win;
    const lvl = 0.1 + 0.9 * hp, ly = y + h * (1 - lvl);
    return `<clipPath id="${u}w"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="rgba(18,30,28,.55)"/>
      <g clip-path="url(#${u}w)"><rect x="${x}" y="${f1(ly)}" width="${w}" height="${h}" fill="${fl.color}"/><rect x="${x}" y="${f1(ly)}" width="${w}" height="3" fill="#fff" opacity=".4"/><circle cx="${f1(x + w * 0.3)}" cy="${f1(ly + h * 0.35 * lvl + 6)}" r="2" fill="#fff" opacity=".45"/><circle cx="${f1(x + w * 0.66)}" cy="${f1(ly + h * 0.6 * lvl + 6)}" r="1.5" fill="#fff" opacity=".4"/></g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2"/>`;
  }

  function innerOf(k) {
    const { d, c, a, u } = k;
    let s = '';
    d.parts.forEach((p) => {
      const path = pathOf(p);
      if (p.k === 'glass') return;
      const fill = p.k === 'body' ? `url(#${u}g)` : p.k === 'tip' ? `url(#${u}t)` : p.fill === 'accent' ? a : p.fill === 'glass' ? 'rgba(255,255,255,.2)' : k.tipC;
      const stroke = p.fill === 'glass' ? 'rgba(255,255,255,.7)' : k.edge;
      s += `<path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="${p.fill === 'glass' ? 2 : 3}" stroke-linejoin="round"/>`;
    });
    const bp = pathOf(d.body);
    if (k.pattern !== 'none') s += `<path d="${bp}" fill="url(#${u}p)"/>`;
    s += `<path d="${bp}" fill="url(#${u}v)"/>`;
    s += `<g clip-path="url(#${u}b)"><g fill="#fff" opacity=".26">${d.gloss}</g>${d.details(a, k)}</g>`;
    s += windowSvg(k);
    if (d.led) s += `<circle class="vc-led" cx="${d.led[0]}" cy="${d.led[1]}" r="3.6" fill="#FFF2A8" opacity="${f1(0.25 + 0.75 * k.hp)}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`;
    s += `<g clip-path="url(#${u}s)">${cracksSvg(boxOf(d.body), k.dmg, k.fresh0, k.fresh1)}</g>`;
    s += faceSvg(k.stage, d.face, k.ink, d.narrow && true);
    if (k.stage >= 3) s += bandageSvg(d.bandage);
    return s;
  }

  function mistSvg(k) {
    const [mx, my] = k.d.mist; const col = mix(k.fl.color, '#ffffff', 0.62);
    const op = f1(0.15 + 0.5 * k.hp);
    return `<g class="vc-mist" fill="${col}" opacity="${op}"><circle class="vc-puff" cx="${mx - 5}" cy="${my}" r="7"/><circle class="vc-puff" cx="${mx + 5}" cy="${my - 6}" r="9"/><circle class="vc-puff" cx="${mx}" cy="${my - 14}" r="6"/></g>`;
  }
  function crumbleSvg(k) {
    const n = k.d.notch.slice(0, 2); const col = k.c;
    return `<g class="vc-crumble">${n.map((q, i) => `<polygon class="vc-crumb" style="animation-delay:${i * 1.3}s" points="${P(q[0] + q[2] * 4, q[1] + q[3] * 4)} ${P(q[0] + q[2] * 4 + 6, q[1] + q[3] * 4 + 3)} ${P(q[0] + q[2] * 4 + 1, q[1] + q[3] * 4 + 8)}" fill="${col}" stroke="${k.edge}" stroke-width="1.5" stroke-linejoin="round"/>`).join('')}</g>`;
  }

  function svg(o = {}) {
    const k = ctx(o);
    const bb = k.d.bbox; const cls = ['vc', 'vc-s' + k.stage, o.anim ? 'vc-anim' : '', o.hit ? 'vc-hit' : ''].filter(Boolean).join(' ');
    return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(o.label || 'Your vape character')}" focusable="false">
      <defs>${defsOf(k)}</defs>
      ${o.shadow === false ? '' : `<ellipse class="vc-shadow" cx="120" cy="${GROUND + 2}" rx="${f1(bb[2] * 0.6)}" ry="7" fill="rgba(23,36,33,.16)"/>`}
      <g class="vc-bob"><g class="vc-char" mask="url(#${k.u}m)">${innerOf(k)}</g>${o.anim ? mistSvg(k) : ''}${o.anim && k.stage >= 4 ? crumbleSvg(k) : ''}</g>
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
    out.forEach((sh) => {
      const dx = sh.cx - fx, dy = sh.cy - fy, len = Math.hypot(dx, dy) || 1;
      sh.burst = { x: (dx / len) * (36 + rnd() * 44), y: (dy / len) * (28 + rnd() * 30) - 22 - rnd() * 36, r: (rnd() - 0.5) * 200 };
      const fcx = clamp(120 + (sh.cx - 120) * 1.12 + (rnd() - 0.5) * 56, 26, 214);
      const mound = 30 * Math.max(0, 1 - Math.abs(fcx - 120) / 90) * (0.35 + rnd() * 0.65);
      sh.rest = { x: fcx - sh.cx, y: GROUND - 3 - sh.rad * (0.28 + rnd() * 0.25) - rnd() * 7 - mound - sh.cy, r: (rnd() < 0.5 ? -1 : 1) * (30 + rnd() * 140) };
      sh.delay = Math.floor(rnd() * 70);
    });
    return out;
  }
  const tf = (p) => `translate(${f1(p.x)}px,${f1(p.y)}px) rotate(${f1(p.r)}deg)`;

  function shardsSvg(o, plan, final) {
    const k = ctx(Object.assign({}, o, { dmg: 1, stage: 5, hp: 0.04, fresh0: 0, fresh1: 0 }));
    const clips = plan.map((s, i) => `<clipPath id="${k.u}k${i}"><polygon points="${s.pts}"/></clipPath>`).join('');
    const gs = plan.map((s, i) => `<g class="vc-shard" data-i="${i}" clip-path="url(#${k.u}k${i})" style="transform-origin:${f1(s.cx)}px ${f1(s.cy)}px;${final ? 'transform:' + tf(s.rest) : ''}"><use href="#${k.u}ch"/></g>`).join('');
    const bb = k.d.bbox;
    return `<svg class="vc vc-ko" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(o.label || 'Your vape character, broken into pieces')}" focusable="false">
      <defs>${defsOf(k)}${clips}<g id="${k.u}ch" mask="url(#${k.u}m)">${innerOf(k)}</g></defs>
      <ellipse class="vc-shadow" cx="120" cy="${GROUND + 2}" rx="${f1(final ? 100 : bb[2] * 0.6)}" ry="7" fill="rgba(23,36,33,.16)"/>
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

  B.vapeArt = { DESIGNS, PALETTE, ACCENTS, PATTERNS, FLAVORS, flavorOf, designOf, svg, pile, shatter, confetti, stageOf, crackCount, STAGE_LABELS, CRACK_COUNT: CRACKS.length, shade, mix, lum };
})();
