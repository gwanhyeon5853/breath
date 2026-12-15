/* BREATH — My Vape studio: design the vape you're beating.
 *
 * Shape, colour, pattern and flavour are all cosmetic (the flavour only tints the juice window and
 * the little puffs of mist). The few things that change how the game plays are the goal, the start
 * date and "stop completely" vs "cut down first". First visit comes straight after onboarding
 * (#/vape?first=1); after a victory the same screen starts the next, tougher fight (#/vape?next=1).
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
    const def = Object.assign({}, V.DEFAULTS, {
      design: A.DESIGNS[h % A.DESIGNS.length].id,
      color: A.PALETTE[(h >>> 3) % A.PALETTE.length].hex,
      accent: A.ACCENTS[(h >>> 7) % A.ACCENTS.length].hex,
      flavor: A.FLAVORS[(h >>> 5) % (A.FLAVORS.length - 1)].id,
    });
    const d = Object.assign({}, def, p.vape || {});
    const oldStatus = next ? V.status(p) : null;
    const goalOptions = next ? [30, 60, 90, 180, 365].filter((g) => g > (oldStatus ? oldStatus.target : 0)) : [];
    let nextGoal = goalOptions[0] || ((oldStatus ? oldStatus.target : 30) * 2);
    let preview = 0, timers = [], stop = null;
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

    const opts = (extra) => Object.assign({ design: d.design, color: d.color, accent: d.accent, pattern: d.pattern, flavor: d.flavor, dmg: preview, seed: 5, label: B.t('Preview of your vape character') }, extra);
    const thumb = (id) => A.svg({ design: id, color: d.color, accent: d.accent, pattern: d.pattern, flavor: d.flavor, dmg: 0, shadow: false, label: '' });

    const swatches = (list, key, label) => html`<div class="vs-swatches" role="radiogroup" aria-label="${label}">${list.map((c) => html`<button type="button" class="vs-sw" role="radio" style="--c:${c.hex}" aria-checked="${u.tf(same(d[key], c.hex))}" aria-label="${c.name}" title="${c.name}" data-${key}="${c.hex}"></button>`)}</div>`;

    function summaryLine() {
      const j = B.stats.journey(p);
      return html`<div class="vs-sum"><div><span class="muted small">Goal</span><b>${u.plural(p.goalDays || 30, 'day')}</b></div><div><span class="muted small">Start date</span><b>${j.state === 'none' ? B.t('Not set yet') : u.fmtDate(j.quitAt, { month: 'short', day: 'numeric', year: 'numeric' })}</b></div><button type="button" class="btn btn-outline btn-sm" id="vs-journey">${icon('pencil')} Change</button></div>`;
    }

    root.innerHTML = html`
    <div class="wrap vs">
      <header class="page-head rise">
        <div>
          ${first ? html`<span class="pill pill-dot">One last step</span>` : ''}
          <h1>${first ? 'Meet your vape' : next ? 'A new challenger appears' : 'My Vape'}</h1>
          <p class="muted">${first ? 'This is the vape you’re leaving behind. Design it any way you like — then it becomes your sparring partner. Every day you stay on track, and every checklist item you tick, it takes damage.'
            : next ? B.t('You beat {name}! Pick a longer goal for the next fight. You’ve already banked {n} vape-free days, so this one starts a little cracked.', { name: oldStatus ? oldStatus.name : '', n: oldStatus ? oldStatus.j.days : 0 })
            : 'Change how your vape looks or how you want to fight it. It’s still the same character.'}</p>
        </div>
      </header>

      <div class="vs-grid">
        <aside class="vs-stage card rise" style="--d:1" aria-label="Preview">
          <div class="vs-view" id="vs-view">${raw(A.svg(opts({ anim: true })))}</div>
          <div class="vs-id"><b id="vs-nm" data-i18n-skip>${d.name || 'Puff'}</b><span id="vs-meta"></span></div>
          <div class="vs-fight">
            <label for="vs-dmg">Preview the fight <span class="muted">— how it looks as the days pass</span></label>
            <input type="range" id="vs-dmg" min="0" max="97" value="0" aria-valuetext="Fresh">
            <div class="vs-range"><span>Brand new</span><span>Almost broken</span></div>
            <div class="vs-btns"><button type="button" class="btn btn-outline btn-sm" id="vs-ko">${icon('play')} Play the K.O.</button><button type="button" class="btn btn-ghost btn-sm" id="vs-rand">${icon('sparkles')} Surprise me</button></div>
          </div>
        </aside>

        <div class="vs-form">
          <section class="card vs-sec rise" style="--d:1"><h2>1 · Name it</h2>
            <p class="muted small">Give it a name you’ll enjoy beating. Skip it and it’s “Puff”.</p>
            <input class="input" id="vn" maxlength="20" placeholder="Puff" value="${d.name}" autocomplete="off" aria-label="Name">
          </section>

          <section class="card vs-sec rise" style="--d:2"><h2>2 · Pick a shape</h2>
            <p class="muted small">Whichever looks most like the one you use.</p>
            <div class="vs-designs" role="radiogroup" aria-label="Shape" id="vs-designs">${A.DESIGNS.map((x) => html`<button type="button" class="vs-tile" role="radio" aria-checked="${u.tf(d.design === x.id)}" data-design="${x.id}"><span class="vs-thumb" data-t="${x.id}">${raw(thumb(x.id))}</span><b>${x.label}</b><small>${x.blurb}</small></button>`)}</div>
          </section>

          <section class="card vs-sec rise" style="--d:3"><h2>3 · Colours</h2>
            <div class="label">Body</div>
            <div id="vs-body">${swatches(A.PALETTE, 'color', 'Body colour')}</div>
            <label class="vs-custom"><input type="color" id="vc-body" value="${d.color}" aria-label="Custom body colour"><span>Mix your own</span></label>
            <div class="label" style="margin-top:18px">Details <span class="muted" style="font-weight:400">(bands, buttons, ring)</span></div>
            <div id="vs-acc">${swatches(A.ACCENTS, 'accent', 'Detail colour')}</div>
            <label class="vs-custom"><input type="color" id="vc-acc" value="${d.accent}" aria-label="Custom detail colour"><span>Mix your own</span></label>
            <div class="label" style="margin-top:18px">Pattern</div>
            <div class="chips" role="radiogroup" aria-label="Pattern" id="vs-pat">${A.PATTERNS.map((x) => html`<button type="button" class="chip" role="radio" aria-pressed="${u.tf((d.pattern || 'none') === x.id)}" data-pattern="${x.id}">${x.label}</button>`)}</div>
          </section>

          <section class="card vs-sec rise" style="--d:4"><h2>4 · Flavour</h2>
            <p class="muted small">Just for looks — it tints the juice window and the puffs of mist, and gives your character a personality.</p>
            <div class="chips" role="radiogroup" aria-label="Flavour" id="vs-fl">${A.FLAVORS.map((x) => html`<button type="button" class="chip vs-fchip" role="radio" aria-pressed="${u.tf(d.flavor === x.id)}" data-flavor="${x.id}"><i style="background:${x.color}"></i>${x.label}</button>`)}</div>
            <p class="vs-trait small" id="vs-trait"></p>
          </section>

          <section class="card vs-sec rise" style="--d:5"><h2>5 · How you’ll fight it</h2>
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
            <button type="button" class="btn btn-primary btn-lg" id="vs-save">${first ? 'Create my vape' : next ? 'Start the next fight' : 'Save changes'} ${icon('arrow-right')}</button>
            <button type="button" class="btn btn-ghost" id="vs-skip">${first ? 'Skip for now' : 'Cancel'}</button>
          </div>
          <p class="xs muted">${B.store.account() ? 'Your character is saved to your account.' : 'Your character lives only on this device.'} The look is cosmetic and the game never claims anything medical — your real progress is what counts.</p>
        </div>
      </div>
    </div>`.s;

    /* ---------- live updates ---------- */
    const view = u.$('#vs-view', root);
    const drawPreview = (o) => { if (stop) { stop(); stop = null; } view.innerHTML = A.svg(opts(Object.assign({ anim: true }, o))); };
    const drawThumbs = () => u.$$('.vs-thumb', root).forEach((el) => { el.innerHTML = thumb(el.dataset.t); });
    const meta = () => {
      const des = A.designOf(d.design), fl = A.flavorOf(d.flavor);
      u.$('#vs-meta', root).textContent = `${B.t(des.label)} · ${B.t(fl.label)}`;
      u.$('#vs-trait', root).textContent = B.t('Personality: {t}', { t: B.t(fl.trait) });
    };
    const mark = (group, attr, val, prop = 'aria-checked') => u.$$(group + ' [' + attr + ']', root).forEach((b) => b.setAttribute(prop, String(String(b.getAttribute(attr)).toLowerCase() === String(val).toLowerCase())));
    const refresh = (thumbs) => { drawPreview(); if (thumbs) drawThumbs(); meta(); };
    meta();

    root.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.design) { d.design = b.dataset.design; mark('#vs-designs', 'data-design', d.design); refresh(false); }
      else if (b.dataset.color) { d.color = b.dataset.color; mark('#vs-body', 'data-color', d.color); u.$('#vc-body', root).value = d.color; refresh(true); }
      else if (b.dataset.accent) { d.accent = b.dataset.accent; mark('#vs-acc', 'data-accent', d.accent); u.$('#vc-acc', root).value = d.accent; refresh(true); }
      else if (b.dataset.pattern) { d.pattern = b.dataset.pattern; mark('#vs-pat', 'data-pattern', d.pattern, 'aria-pressed'); refresh(true); }
      else if (b.dataset.flavor) { d.flavor = b.dataset.flavor; mark('#vs-fl', 'data-flavor', d.flavor, 'aria-pressed'); refresh(true); }
      else if (b.dataset.style) { d.style = b.dataset.style; mark('#vs-style', 'data-style', d.style, 'aria-pressed'); u.$('#vs-limit', root).hidden = d.style !== 'cutdown'; }
      else if (b.dataset.l) { d.limit = +b.dataset.l; mark('#vs-lim', 'data-l', d.limit, 'aria-pressed'); }
      else if (b.dataset.g) { nextGoal = +b.dataset.g; u.$('#vs-gc', root).value = ''; mark('#vs-goal', 'data-g', nextGoal, 'aria-pressed'); }
      else if (b.id === 'vs-journey') B.flows.editJourney(() => { u.$('#vs-jsum', root).innerHTML = summaryLine().s; });
      else if (b.id === 'vs-rand') {
        const r = (a) => a[Math.floor(Math.random() * a.length)];
        d.design = r(A.DESIGNS).id; d.color = r(A.PALETTE).hex; d.accent = r(A.ACCENTS).hex; d.pattern = r(A.PATTERNS).id; d.flavor = r(A.FLAVORS.slice(0, -1)).id;
        mark('#vs-designs', 'data-design', d.design); mark('#vs-body', 'data-color', d.color); mark('#vs-acc', 'data-accent', d.accent);
        mark('#vs-pat', 'data-pattern', d.pattern, 'aria-pressed'); mark('#vs-fl', 'data-flavor', d.flavor, 'aria-pressed');
        u.$('#vc-body', root).value = d.color; u.$('#vc-acc', root).value = d.accent;
        refresh(true);
      }
      else if (b.id === 'vs-ko') {
        if (stop) { stop(); stop = null; }
        stop = A.shatter(view, opts({ dmg: 1, seed: 5 }), () => { stop = null; A.confetti(view.parentElement); later(() => drawPreview(), 2600); });
      }
      else if (b.id === 'vs-skip') B.go('#/dashboard');
      else if (b.id === 'vs-save') save();
    });
    u.$('#vc-body', root).addEventListener('input', (e) => { d.color = e.target.value; mark('#vs-body', 'data-color', d.color); refresh(true); });
    u.$('#vc-acc', root).addEventListener('input', (e) => { d.accent = e.target.value; mark('#vs-acc', 'data-accent', d.accent); refresh(true); });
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
      const patch = { name: u.$('#vn', root).value, design: d.design, color: d.color, accent: d.accent, pattern: d.pattern || 'none', flavor: d.flavor, style: d.style === 'cutdown' ? 'cutdown' : 'stop', limit: d.limit };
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

    return () => { timers.forEach(clearTimeout); if (stop) stop(); };
  }

  B.route('/vape', { layout: 'app', title: 'My Vape', auth: true, needsOnboarding: true, page });
})();
