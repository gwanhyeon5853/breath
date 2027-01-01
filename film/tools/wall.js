/* BREATH film — the stills of the My Vape part (scenes/20-myvape.js): every vape type, every pattern and every flavour, photographed from the
 * film's own 3D vape and the app's own 3D fruit. tools/wall.py opens tools/wall.html and saves them to film/shots/wall/.
 *
 * WALL.bake() → { name: { url, w, h, q, ax, ay } }: a PNG, its size, q = its pixels per pixel of the live 3D canvas (1600 × 1155), and the middle of
 * the vape (ax) and its feet (ay) in the PNG. The film draws one at the live vape's own scale s with its feet at (X, Y):
 * k = s / q; drawImage(img, X − ax·k, Y − ay·k, w·k, h·k). The fruit is a 256 px square (url, w, h only).
 */
(function () {
  'use strict';
  const A = BREATH.vapeArt, P = window.PARTS, C = window.FILMCLOCK, AXIS = 792;   // AXIS: the vape's middle in the live canvas
  const host = document.getElementById('host');
  const base = { design: 'boxmod', color: '#C3CAD0', color2: '', accent: '#FFFFFF', pattern: 'none', flavor: 'grape', name: 'Puff', dmg: 0 };
  /* each pattern on one of the app's two-tones with one of its button colours */
  const PATTERNS = [['stripes', 'Pastel Sky', 'Electric Blue'], ['dots', 'Sunset', 'Silver'], ['checks', 'Mint Frost', 'Teal'],
    ['zigzag', 'Violet Dusk', 'Rose Gold'], ['brushed', 'Steel', 'Black'], ['carbon', 'Lava', 'Pumpkin'], ['camo', 'Lime Fade', 'Lime'],
    ['hearts', 'Peach Glow', 'Red'], ['none', 'Pink Haze', 'Gold'], ['stars', 'Midnight', 'Sky'],
    ['waves', 'Ocean', 'Mint'], ['grid', 'Mango Glow', 'Coral'], ['plaid', 'Melon Pop', 'Neon Green'], ['terrazzo', 'Sky Fade', 'Violet'],
    ['marble', 'Cherry Cola', 'Pink'], ['holo', 'Aurora', 'Hot Pink'], ['clear', 'Champagne Gold', 'Bronze']];
  const gradient = (n) => A.GRADIENTS.find((x) => x.name === n), accent = (n) => A.ACCENTS.find((x) => x.name === n).hex;

  /* the live canvas, copied, cut to what is drawn in it and made H px tall for a whole vape (845 canvas px) */
  function shoot(H) {
    C.flush();
    const cv = host.querySelector('canvas'), k = document.createElement('canvas'), W = (k.width = cv.width), h = (k.height = cv.height), g = k.getContext('2d');
    g.drawImage(cv, 0, 0);
    const d = g.getImageData(0, 0, W, h).data; let x0 = W, x1 = 0, y0 = h, y1 = 0, feet = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
      const a = d[(y * W + x) * 4 + 3];
      if (a > 6) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      if (a > 200) feet = Math.max(feet, y + 1);
    }
    const q = H / 845, o = document.createElement('canvas'), m = o.getContext('2d'); o.width = Math.ceil((x1 - x0) * q); o.height = Math.ceil((y1 - y0) * q);
    m.imageSmoothingQuality = 'high'; m.drawImage(k, x0, y0, x1 - x0, y1 - y0, 0, 0, (x1 - x0) * q, (y1 - y0) * q);
    return { url: o.toDataURL('image/png'), w: o.width, h: o.height, q, ax: +((AXIS - x0) * q).toFixed(2), ay: +((feet - y0) * q).toFixed(2) };
  }

  window.WALL = {
    async bake(only) {
      const out = {}, want = (n) => !only || only.includes(n);
      const v = P.vape(host, { tint: '#36D9C6', film: { ring: 0, flash: 0, pop: false, dpr: 1 } });
      const t0 = C.ms; await v.mount(base); v.lockFit(true); await C.to(t0 + 5200); C.flush();
      v.fx({ level: 0.02 });                                        // the types: silver, white details, an empty tank
      for (const d of A.DESIGNS) if (want('type_' + d.id)) { await v.look({ ...base, design: d.id, flavor: 'other' }); out['type_' + d.id] = shoot(600); }
      v.fx({ level: 1 });                                           // the patterns: box mods full of grape
      for (const [id, gr, ac] of PATTERNS) if (want('pat_' + id)) { const c = gradient(gr); await v.look({ ...base, pattern: id, accent: accent(ac), color: c.hex, color2: c.hex2 }); out['pat_' + id] = shoot(420); }
      v.destroy();
      for (const f of A.FLAVORS) if (want('fruit_' + f.id)) { const im = new Image(); im.src = await BREATH.fruit3d.thumb(f.id, 256); await im.decode(); out['fruit_' + f.id] = { url: im.src, w: im.naturalWidth, h: im.naturalHeight }; }
      return (WALL.out = out);
    },
  };
  window.WALL_READY = true;
})();
