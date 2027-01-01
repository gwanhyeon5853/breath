/* BREATH — My Vape studio: design the vape you're beating.
 *
 * The type of vape, colours, pattern and flavour are all cosmetic (the flavour tints the liquid and, on the
 * refillable types, decides the e-liquid bottle that stands next to it). The few things that change how the
 * game plays are the goal, the start date and "stop completely" vs "cut down first". First visit comes
 * straight after onboarding (#/vape?first=1); after a victory the same screen starts the next, tougher
 * fight (#/vape?next=1).
 *
 * The preview is the same 3D stage as getting started and the intro page (js/vape3d.js, studio mode): your vape, with the 3D fruit of its
 * flavour beside it (ice cubes round it when ice is on); drag it round, tap it for a trick, the button in the corner opens it up close.
 * The flavour buttons carry little 3D photos of each fruit (js/fruit3d.js), baked one at a time. Without WebGL (or with data saver on)
 * the flat drawing of js/vape-art.js stands in, as before.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;

  function page(root, _params, query) {
    const p = B.store.p(); const usr = B.store.user();
    const A = B.vapeArt, V = B.vape;
    const first = !!query.first && !p.vape;
    const next = !!query.next && !!p.vape;
    const h = u.hash(usr.id || 'x');
    const pickable = A.FLAVORS.filter((f) => f.id !== 'other');
    const def = Object.assign({}, V.DEFAULTS, {
      design: A.DESIGNS[h % A.DESIGNS.length].id,
      color: A.PALETTE[(h >>> 3) % A.PALETTE.length].hex,
      accent: A.ACCENTS[(h >>> 7) % A.ACCENTS.length].hex,
      flavor: pickable[(h >>> 5) % pickable.length].id,
    });
    const d = Object.assign({}, def, p.vape || {});
    d.design = A.normDesign(d.design); d.color2 = d.color2 || ''; d.ice = !!d.ice; d.pattern = d.pattern || 'none';
    let fgroup = A.flavorOf(d.flavor).g;
    const oldStatus = next ? V.status(p) : null;
    const goalOptions = next ? [30, 60, 90, 180, 365].filter((g) => g > (oldStatus ? oldStatus.target : 0)) : [];
    let nextGoal = goalOptions[0] || ((oldStatus ? oldStatus.target : 30) * 2);
    let preview = 0, timers = [], stop = null;
    const seg = B.ui.seg(root, 'vape', [['type', 'Name & type'], ['flavor', 'Flavour'], ['color', 'Colours'], ['fight', 'Fight']]);     // phones: four short screens, the preview stays on top
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

    const look = (extra) => Object.assign({ design: d.design, color: d.color, color2: d.color2, accent: d.accent, pattern: d.pattern, flavor: d.flavor, ice: d.ice }, extra);
    const flName = () => A.flavorName(A.flavorOf(d.flavor), d.ice, B.t);
    const opts = (extra) => look(Object.assign({ flavorLabel: flName(), dmg: preview, seed: 5, label: B.t('Preview of your vape character') }, extra));
    const refillOf = (id) => !!(A.DESIGNS.find((x) => x.id === id) || {}).refill;
    const thumb = (id) => A.svg(look({ design: id, flavorLabel: flName(), dmg: 0, bottle: refillOf(id), shadow: false, label: '' }));

    const swatches = (list, key, label, solidOnly) => html`<div class="vs-swatches" role="radiogroup" aria-label="${label}">${list.map((c) => html`<button type="button" class="vs-sw" role="radio" style="--c:${c.hex}" aria-checked="${u.tf(same(d[key], c.hex) && (!solidOnly || !d.color2))}" aria-label="${c.name}" title="${c.name}" data-${key}="${c.hex}"></button>`)}</div>`;
    const tile = (x) => html`<button type="button" class="vs-tile" role="radio" aria-checked="${u.tf(d.design === x.id)}" data-design="${x.id}" aria-label="${B.t(x.label)}"><span class="vs-thumb" data-t="${x.id}">${raw(thumb(x.id))}</span></button>`;
    /* the flavour buttons: the fruit (a 3D photo once it is baked, the flat drawing until then) and its name, the same buttons as getting started */
    const flavorTiles = () => html`${A.FLAVORS.filter((f) => f.g === fgroup).map((f) => html`<button type="button" class="ob-fv" role="radio" data-flavor="${f.id}" style="--c:${f.color}" aria-checked="${u.tf(d.flavor === f.id)}"><span class="ob-fv-pic" aria-hidden="true">${raw(A.fruit(f.id, 44))}</span><span class="ob-fv-t">${f.label}</span></button>`)}`.s;

    function summaryLine() {
      const j = B.stats.journey(p);
      return html`<div class="vs-sum"><div><span class="muted small">Goal</span><b>${u.plural(p.goalDays || 30, 'day')}</b></div><div><span class="muted small">Start date</span><b>${j.state === 'none' ? B.t('Not set yet') : u.fmtDate(j.quitAt, { month: 'short', day: 'numeric', year: 'numeric' })}</b></div><button type="button" class="btn btn-outline btn-sm" id="vs-journey">${icon('pencil')} Change</button></div>`;
    }

    root.innerHTML = html`
    <div class="wrap vs${first ? ' vs-first' : ''}">
      <header class="page-head rise">
        <div>
          ${first ? html`<span class="pill pill-dot">One last step</span>` : ''}
          <h1>${first ? 'Meet your vape' : next ? 'A new challenger appears' : 'My Vape'}</h1>
          <p class="muted">${first ? 'This is the vape you’re leaving behind. Design it any way you like — then it becomes your sparring partner. Every day you stay on track, and every checklist item you tick, it takes damage.'
            : next ? B.t('You beat {name}! Pick a longer goal for the next fight. You’ve already banked {n} vape-free days, so this one starts a little cracked.', { name: oldStatus ? oldStatus.name : '', n: oldStatus ? oldStatus.j.days : 0 })
            : 'Change how your vape looks or how you want to fight it. It’s still the same character.'}</p>
        </div>
      </header>
      ${seg.bar()}

      <div class="vs-grid">
        <aside class="vs-stage card rise" style="--d:1" aria-label="Preview">
          <div class="vs-hold">
            <div class="vs-view" id="vs-view">
              <div class="vs-char" id="vs-char"><div class="vs-flat" id="vs-flat" role="button" tabindex="0" aria-label="See my vape up close">${raw(A.svg(opts({ anim: true })))}</div></div>
              <button type="button" class="vh-zoom vs-zoom" id="vs-zoom" aria-label="See my vape up close">${icon('expand')}</button>
            </div>
            <div class="vs-id"><b id="vs-nm" data-i18n-skip>${d.name || 'Puff'}</b><span id="vs-meta"></span><span class="vs-bhint" id="vs-bhint"></span></div>
          </div>
          <div class="vs-fight" data-seg="fight">
            <label for="vs-dmg">Preview the fight <span class="muted">(how it looks as the days pass)</span></label>
            <input type="range" id="vs-dmg" min="0" max="97" value="0" aria-valuetext="Fresh">
            <div class="vs-range"><span>Brand new</span><span>Almost broken</span></div>
            <div class="vs-btns"><button type="button" class="btn btn-outline btn-sm" id="vs-ko">${icon('play')} Play the K.O.</button><button type="button" class="btn btn-ghost btn-sm" id="vs-rand">${icon('shuffle')} Surprise me</button></div>
          </div>
        </aside>

        <div class="vs-form">
          <section class="card vs-sec rise" data-seg="type" style="--d:1"><h2>1 · Name it</h2>
            <p class="muted small">Give it a name you’ll enjoy beating. Skip it and it’s “Puff”.</p>
            <input class="input" id="vn" maxlength="20" placeholder="Puff" value="${d.name}" autocomplete="off" aria-label="Name">
          </section>

          <section class="card vs-sec rise" data-seg="type" style="--d:2"><h2>2 · Pick your vape</h2>
            <p class="muted small">Pick the type that looks most like the one you use.</p>
            <div id="vs-designs" role="radiogroup" aria-label="Type of vape"><div class="vs-designs">${[false, true].map((r) => { const list = A.DESIGNS.filter((x) => !!x.refill === r); return html`<div class="vs-dg" role="group" aria-label="${r ? 'Refillable with e-liquid' : 'Pre-filled — no refills'}" style="--n:${list.length}">${list.map(tile)}</div>`; })}</div></div>
          </section>

          <section class="card vs-sec rise" data-seg="flavor" style="--d:3"><h2>3 · Flavour</h2>
            <p class="muted small">Just for looks — it sets the colour of the liquid and, on the refillable types, the e-liquid bottle next to your vape. It also gives your character a personality.</p>
            <div class="vs-tabs" role="tablist" aria-label="Flavour type" id="vs-ftabs">${A.FLAVOR_GROUPS.map((g) => html`<button type="button" class="vs-tab" role="tab" aria-selected="${u.tf(fgroup === g.id)}" data-fg="${g.id}">${g.label}</button>`)}</div>
            <div class="ob-fl vs-flavors" role="radiogroup" aria-label="Flavour" id="vs-fl">${raw(flavorTiles())}</div>
            <label class="vs-ice"><input type="checkbox" id="vs-ice" ${d.ice ? 'checked' : ''}><span class="vs-ice-i">${raw(A.fruit('menthol', 26))}</span><span class="vs-ice-t"><b>Ice</b><small>A cool, icy finish — like Guava Ice or Blue Razz Ice.</small></span></label>
            <div class="vs-pick"><span class="vs-flname" id="vs-flname"></span><span class="vs-trait small" id="vs-trait"></span></div>
          </section>

          <section class="card vs-sec rise" data-seg="color" style="--d:4"><h2>4 · Colours</h2>
            <div class="label">Body</div>
            <div id="vs-body">${swatches(A.PALETTE, 'color', 'Body colour', true)}</div>
            <div class="label" style="margin-top:16px">Two-tone</div>
            <div id="vs-grad" class="vs-swatches" role="radiogroup" aria-label="Two-tone colour">${A.GRADIENTS.map((g, i) => html`<button type="button" class="vs-sw vs-sw-g" role="radio" style="--c:${g.hex};--c2:${g.hex2}" aria-checked="${u.tf(!!d.color2 && same(d.color, g.hex) && same(d.color2, g.hex2))}" aria-label="${g.name}" title="${g.name}" data-grad="${i}"></button>`)}</div>
            <label class="vs-custom"><input type="color" id="vc-body" value="${d.color}" aria-label="Custom body colour"><span>Mix your own</span></label>
            <div class="label" style="margin-top:18px">Details <span class="muted" style="font-weight:400">(bands, buttons, ring)</span></div>
            <div id="vs-acc">${swatches(A.ACCENTS, 'accent', 'Detail colour')}</div>
            <label class="vs-custom"><input type="color" id="vc-acc" value="${d.accent}" aria-label="Custom detail colour"><span>Mix your own</span></label>
            <div class="label" style="margin-top:18px">Pattern & finish</div>
            <div class="chips" role="radiogroup" aria-label="Pattern" id="vs-pat">${A.PATTERNS.map((x) => html`<button type="button" class="chip" role="radio" aria-pressed="${u.tf(d.pattern === x.id)}" data-pattern="${x.id}">${x.label}</button>`)}</div>
          </section>

          <section class="card vs-sec rise" data-seg="fight" style="--d:5"><h2>5 · How you’ll fight it</h2>
            ${next ? html`
              <div class="label">Your next goal</div>
              <div class="chips" id="vs-goal" role="radiogroup" aria-label="Goal in days">${goalOptions.map((g) => html`<button type="button" class="chip" role="radio" data-g="${g}" aria-pressed="${u.tf(nextGoal === g)}">${g} days</button>`)}</div>
              <div class="inline-in"><input class="input" id="vs-gc" type="number" min="1" max="3650" placeholder="Custom" style="max-width:130px" aria-label="Custom goal in days"><span class="muted small">days</span></div>`
              : html`<div id="vs-jsum">${summaryLine()}</div>`}
            <div class="label" style="margin-top:18px">Your approach</div>
            <div class="seg seg-wrap" role="radiogroup" aria-label="Approach" id="vs-style">
              <button type="button" role="radio" data-style="stop" aria-pressed="${u.tf(d.style !== 'cutdown')}">Stop completely</button>
              <button type="button" role="radio" data-style="cutdown" aria-pressed="${u.tf(d.style === 'cutdown')}">Cut down first</button>
            </div>
            <div id="vs-limit" ${d.style === 'cutdown' ? '' : 'hidden'} style="margin-top:14px">
              <div class="label">Most times a day, for now</div>
              <div class="chips" role="radiogroup" aria-label="Daily limit" id="vs-lim">${[1, 2, 3, 5, 10].map((n) => html`<button type="button" class="chip" role="radio" data-l="${n}" aria-pressed="${u.tf(+d.limit === n)}">${n}</button>`)}</div>
              <p class="xs muted" style="margin-top:8px">Until your start date, your checklist includes this daily limit. After that, the goal is zero.</p>
            </div>
          </section>

          <div class="vs-save rise" style="--d:6">
            <button type="button" class="btn btn-primary btn-lg" id="vs-save">${first ? 'Create my vape' : next ? 'Start the next fight' : 'Save changes'}</button>
            <button type="button" class="btn btn-ghost" id="vs-skip">${first ? 'Skip for now' : 'Cancel'}</button>
          </div>
          <p class="xs muted">${B.store.account() ? 'Your character is saved to your account.' : 'Your character lives only on this device.'} The look is cosmetic and the game never claims anything medical — your real progress is what counts.</p>
        </div>
      </div>
    </div>`.s;

    seg.apply();

    /* ---------- the preview: 3D when the device can, the flat drawing otherwise ---------- */
    const view = u.$('#vs-view', root), charEl = u.$('#vs-char', root), flat = u.$('#vs-flat', root);
    let v3 = null, v3Busy = false, v3Fail = false, alive = true, ko = false, dirty = false, drawT = 0, drawAt = 0;
    function paint() {
      ko = false;
      if (v3) { v3.update(opts({ anim: false })); return; }
      if (stop) { stop(); stop = null; }
      flat.innerHTML = A.svg(opts({ anim: true }));
    }
    /* a colour-wheel drag or the fight slider fires many times a second: the 3D model is rebuilt about eight times a second at most */
    function drawPreview() {
      if (!v3) { dirty = true; paint(); return; }
      if (drawT) return;
      drawT = setTimeout(() => { drawT = 0; drawAt = performance.now(); if (alive) paint(); }, Math.max(0, 120 - (performance.now() - drawAt)));
    }
    /* the fruit of the flavour stands beside the vape (js/fruit3d.js is fetched the first time) */
    const fruit = () => { if (v3) B.vape3d.fruit().then(() => { if (v3 && alive) v3.setFruit(d.flavor, d.ice); }, () => { /* the vape alone is fine */ }); };
    function mount3d() {
      if (v3 || v3Busy || v3Fail || !(B.vape3d && B.vape3d.available())) return;
      v3Busy = true; dirty = false;
      B.vape3d.mount({ host: charEl, opts: opts({ anim: false }), tint: B.tint || '#19B374', studio: true, className: 'vs-canvas', calm: u.reduceMotion(), isAlive: () => alive }).then((api) => {
        v3Busy = false;
        if (!api) { v3Fail = true; return; }
        if (!alive) { api.destroy(); return; }
        if (stop) { stop(); stop = null; }
        v3 = api; view.classList.add('is-3d'); flat.hidden = true;
        if (dirty) api.update(opts({ anim: false }));          // anything chosen while it was loading
        api.intro(); fruit();
        B.vape3d.fruit().then(() => later(bakeNext, 300), () => { /* the flat fruit stays on the buttons */ });
      }).catch(() => { v3Busy = false; v3Fail = true; });
    }

    /* the fruit photos on the flavour buttons: baked one at a time, the open group first */
    const baked = {}, failed = new Set(); let baking = false;
    function paintFruit(id) {
      const pic = root.querySelector('#vs-fl [data-flavor="' + id + '"] .ob-fv-pic'); if (!pic || !baked[id] || pic.querySelector('img')) return;
      const img = new Image(); img.alt = ''; img.draggable = false; img.src = baked[id]; pic.appendChild(img); requestAnimationFrame(() => pic.classList.add('is3d'));
    }
    const paintAll = () => Object.keys(baked).forEach(paintFruit);
    function bakeNext() {
      if (baking || !alive || !v3 || !B.fruit3d || !B.fruit3d.available()) return;
      const f = A.FLAVORS.filter((x) => x.g === fgroup).concat(A.FLAVORS).find((x) => !baked[x.id] && !failed.has(x.id));
      if (!f) return;
      baking = true;
      B.fruit3d.thumb(f.id, 144).then((url) => { baked[f.id] = url; paintFruit(f.id); }, () => { failed.add(f.id); }).then(() => { baking = false; if (alive) later(bakeNext, 40); });
    }

    /* the corner button (or a tap on the flat drawing) → it comes up big on its own stage; the stage here rests meanwhile */
    const zoomIt = () => {
      if (v3) v3.pause();
      B.ui.spotlight({ svg: () => A.svg(opts({ anim: true })), name: u.$('#vs-nm', root).textContent, sub: flName(), tint: d.color, vape3d: () => opts({}), fruit: () => ({ id: d.flavor, ice: d.ice }),
        onClose: () => { if (v3 && alive) v3.resume(); } });
    };
    u.$('#vs-zoom', root).addEventListener('click', zoomIt);
    flat.addEventListener('click', zoomIt);
    flat.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoomIt(); } });
    /* the K.O. preview: it bursts into pieces, then comes back */
    function knockOut() {
      if (v3) {
        if (ko) return;
        ko = true; clearTimeout(drawT); drawT = 0;
        v3.shatter(() => {
          A.confetti(view.parentElement); if (v3) v3.cheer();
          later(() => { if (alive && v3 && ko) { ko = false; v3.update(opts({ anim: false })).then(() => { if (alive && v3) v3.intro(); }); } }, 2600);
        });
        return;
      }
      if (stop) { stop(); stop = null; }
      stop = A.shatter(flat, opts({ dmg: 1, seed: 5 }), () => { stop = null; A.confetti(view.parentElement); later(() => paint(), 2600); });
    }
    const drawThumbs = () => u.$$('.vs-thumb', root).forEach((el) => { el.innerHTML = thumb(el.dataset.t); });
    const meta = () => {
      const des = A.designOf(d.design), fl = A.flavorOf(d.flavor);
      u.$('#vs-meta', root).textContent = flName();
      u.$('#vs-bhint', root).textContent = B.t(des.refill ? 'Refillable — comes with an e-liquid bottle.' : 'Pre-filled — no bottle needed.');
      u.$('#vs-flname', root).textContent = flName();
      u.$('#vs-trait', root).textContent = B.t('Personality: {t}', { t: B.t(fl.trait) });
    };
    const mark = (group, attr, val, prop = 'aria-checked') => u.$$(group + ' [' + attr + ']', root).forEach((b) => b.setAttribute(prop, String(String(b.getAttribute(attr)).toLowerCase() === String(val).toLowerCase())));
    const markBody = () => {
      u.$$('#vs-body [data-color]', root).forEach((b) => b.setAttribute('aria-checked', String(!d.color2 && same(b.dataset.color, d.color))));
      u.$$('#vs-grad [data-grad]', root).forEach((b) => { const g = A.GRADIENTS[+b.dataset.grad]; b.setAttribute('aria-checked', String(!!d.color2 && same(g.hex, d.color) && same(g.hex2, d.color2))); });
      u.$('#vc-body', root).value = d.color;
    };
    const showFlavors = () => {
      u.$$('#vs-ftabs [data-fg]', root).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.fg === fgroup)));
      u.$('#vs-fl', root).innerHTML = flavorTiles(); paintAll(); bakeNext();
    };
    const refresh = (thumbs) => { drawPreview(); if (thumbs) drawThumbs(); meta(); };
    meta(); mount3d();

    root.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.design) { d.design = b.dataset.design; mark('#vs-designs', 'data-design', d.design); refresh(false); }
      else if (b.dataset.color) { d.color = b.dataset.color; d.color2 = ''; markBody(); refresh(true); }
      else if (b.dataset.grad) { const g = A.GRADIENTS[+b.dataset.grad]; d.color = g.hex; d.color2 = g.hex2; markBody(); refresh(true); }
      else if (b.dataset.accent) { d.accent = b.dataset.accent; mark('#vs-acc', 'data-accent', d.accent); u.$('#vc-acc', root).value = d.accent; refresh(true); }
      else if (b.dataset.pattern) { d.pattern = b.dataset.pattern; mark('#vs-pat', 'data-pattern', d.pattern, 'aria-pressed'); refresh(true); }
      else if (b.dataset.fg) { fgroup = b.dataset.fg; showFlavors(); }
      else if (b.dataset.flavor) { d.flavor = b.dataset.flavor; mark('#vs-fl', 'data-flavor', d.flavor); refresh(true); fruit(); }
      else if (b.dataset.style) { d.style = b.dataset.style; mark('#vs-style', 'data-style', d.style, 'aria-pressed'); u.$('#vs-limit', root).hidden = d.style !== 'cutdown'; }
      else if (b.dataset.l) { d.limit = +b.dataset.l; mark('#vs-lim', 'data-l', d.limit, 'aria-pressed'); }
      else if (b.dataset.g) { nextGoal = +b.dataset.g; u.$('#vs-gc', root).value = ''; mark('#vs-goal', 'data-g', nextGoal, 'aria-pressed'); }
      else if (b.id === 'vs-journey') B.flows.editJourney(() => { u.$('#vs-jsum', root).innerHTML = summaryLine().s; });
      else if (b.id === 'vs-rand') {
        const r = (a) => a[Math.floor(Math.random() * a.length)];
        d.design = r(A.DESIGNS).id;
        if (Math.random() < 0.3) { const g = r(A.GRADIENTS); d.color = g.hex; d.color2 = g.hex2; } else { d.color = r(A.PALETTE).hex; d.color2 = ''; }
        d.accent = r(A.ACCENTS).hex; d.pattern = Math.random() < 0.5 ? 'none' : r(A.PATTERNS).id;
        d.flavor = r(pickable).id; d.ice = Math.random() < 0.3; fgroup = A.flavorOf(d.flavor).g;
        mark('#vs-designs', 'data-design', d.design); markBody(); mark('#vs-acc', 'data-accent', d.accent);
        mark('#vs-pat', 'data-pattern', d.pattern, 'aria-pressed'); showFlavors();
        u.$('#vs-ice', root).checked = d.ice; u.$('#vc-acc', root).value = d.accent;
        refresh(true); fruit();
      }
      else if (b.id === 'vs-ko') knockOut();
      else if (b.id === 'vs-skip') B.go('#/dashboard');
      else if (b.id === 'vs-save') save();
    });
    u.$('#vc-body', root).addEventListener('input', (e) => { d.color = e.target.value; d.color2 = ''; markBody(); refresh(true); });
    u.$('#vc-acc', root).addEventListener('input', (e) => { d.accent = e.target.value; mark('#vs-acc', 'data-accent', d.accent); refresh(true); });
    u.$('#vs-ice', root).addEventListener('change', (e) => { d.ice = !!e.target.checked; refresh(true); fruit(); });
    u.$('#vn', root).addEventListener('input', (e) => { d.name = e.target.value; u.$('#vs-nm', root).textContent = e.target.value.trim() || 'Puff'; });
    const gc = u.$('#vs-gc', root); if (gc) gc.addEventListener('input', () => u.$$('#vs-goal .chip', root).forEach((x) => x.setAttribute('aria-pressed', 'false')));
    const rng = u.$('#vs-dmg', root);
    rng.addEventListener('input', () => {
      preview = +rng.value / 100;
      const w = preview < 0.12 ? 'Fresh' : preview < 0.5 ? 'Cracking' : preview < 0.85 ? 'Falling apart' : 'About to break';
      rng.setAttribute('aria-valuetext', B.t(w));
      drawPreview();
    });

    function save() {
      const patch = { name: u.$('#vn', root).value, design: d.design, color: d.color, color2: d.color2 || '', accent: d.accent, pattern: d.pattern || 'none', flavor: d.flavor, ice: !!d.ice, style: d.style === 'cutdown' ? 'cutdown' : 'stop', limit: d.limit };
      if (next) {
        const custom = parseInt((gc && gc.value) || '', 10);
        p.goalDays = u.clamp(custom > 0 ? custom : nextGoal, 1, 3650);
        V.saveDesign(p, patch, { fresh: true });
        u.toast('A new challenger has arrived.', { icon: 'zap' });
      } else {
        V.saveDesign(p, patch);
        u.toast(first ? 'Your vape is ready. Let the fight begin.' : 'Saved.', { icon: first ? 'zap' : 'check-circle' });
      }
      B.go('#/dashboard');
    }

    return () => { alive = false; timers.forEach(clearTimeout); clearTimeout(drawT); if (stop) stop(); if (v3) { v3.destroy(); v3 = null; } seg.destroy(); };
  }

  B.route('/vape', { layout: 'app', title: 'My Vape', auth: true, needsOnboarding: true, page });
})();
