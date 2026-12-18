/* BREATH — Learn & Discover */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;
  const C = () => B.content;

  const catOf = (id) => C().CATEGORIES.find((c) => c.id === id);
  const CTA = {
    'crv-wave': { label: 'Practise with SOS', go: '#/sos?activity=break', ic: 'buoy' },
    'hab-breath': { label: 'Try a breathing exercise', go: '#/sos?activity=breathing', ic: 'wind' },
    'wd-help': { label: 'See support options', go: '#/community', ic: 'users' },
    'wd-slip': { label: 'Open My Journey', go: '#/journey', ic: 'mountain' },
    'stay-why': { label: 'Write your reasons', go: '#/community?tab=story', ic: 'pen' },
    'crv-trig': { label: 'Log a check-in', go: '#/checkin', ic: 'calendar-check' },
    'teen-awkward': { label: 'Open the teen guide', go: '#/teens', ic: 'users' },
    'teen-tell': { label: 'See what you could say', go: '#/teens', ic: 'message' },
    'teen-friends': { label: 'Practise with SOS', go: '#/sos', ic: 'buoy' },
    'body-cloud': { label: 'Do a 2-minute reality check', go: '#/sos?activity=facts', ic: 'info' },
    'body-heart': { label: 'Try a breathing exercise', go: '#/sos?activity=breathing', ic: 'wind' },
    'body-myths': { label: 'Ask the coach about it', go: '#/coach', ic: 'message' },
    'body-time': { label: 'See your progress', go: '#/journey', ic: 'mountain' },
    'body-others': { label: 'Write your reasons', go: '#/community?tab=story', ic: 'pen' },
    'body-better': { label: 'Log a check-in', go: '#/checkin', ic: 'calendar-check' },
    'wd-sleep': { label: 'Try a breathing exercise', go: '#/sos?activity=breathing', ic: 'wind' },
    'stay-drinks': { label: 'Ask the coach about it', go: '#/coach', ic: 'message' },
    'hlth-evali': { label: 'See support options', go: '#/community', ic: 'users' },
    'body-battery': { label: 'Open My Journey', go: '#/journey', ic: 'mountain' },
  };
  const LINK_TYPE = {
    video: { label: 'Video', ic: 'play' },
    campaign: { label: 'Campaign', ic: 'flag' },
    news: { label: 'News', ic: 'file' },
    report: { label: 'Report', ic: 'book' },
    tool: { label: 'Guide', ic: 'info' },
  };

  function list(root, _params, query) {
    const p = B.store.p();
    let cat = query.cat || 'all', q = '', onlySaved = false;
    let shown = 5;                                      // phones: five articles at a time (the list is long)
    const phone = () => !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches);
    const draw = () => {
      const items = C().ARTICLES.filter((a) => (cat === 'all' || a.cat === cat) && (!onlySaved || p.saved.includes(a.id)) && (!q || (a.title + ' ' + a.summary + ' ' + B.t(a.title) + ' ' + B.t(a.summary)).toLowerCase().includes(q)));
      const vis = phone() ? items.slice(0, shown) : items, left = items.length - vis.length;
      u.$('#grid', root).innerHTML = items.length ? vis.map((a) => html`
        <article class="art-card">
          <a href="#/learn/${a.id}" class="art-link" aria-label="${a.title}"></a>
          <div class="art-top"><span class="tag">${catOf(a.cat).title}</span><button class="bm ${p.saved.includes(a.id) ? 'on' : ''}" data-bm="${a.id}" aria-label="${p.saved.includes(a.id) ? 'Remove bookmark' : 'Save for later'}" aria-pressed="${u.tf(p.saved.includes(a.id))}">${icon('bookmark')}</button></div>
          <h3>${a.title}</h3><p class="muted">${a.summary}</p>
          <div class="art-foot xs muted">${icon('clock')} ${a.min} min read</div>
        </article>`).join('') + (left > 0 ? html`<button type="button" class="btn btn-outline btn-block art-more" data-more>${B.t('Show {n} more', { n: Math.min(5, left) })}</button>`.s : '') : html`<div class="empty-wide">${B.ui.empty('search', 'Nothing here yet', onlySaved ? 'Tap the bookmark on any article to save it.' : 'Try a different search or category.')}</div>`.s;
      u.$$('#cats [data-cat]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
      u.$('#links', root).hidden = !((cat === 'all' || cat === 'body') && !q && !onlySaved);
    };
    root.innerHTML = html`
    <div class="wrap">
      ${B.ui.header('Learn & Discover', 'Short, plain-language information from public health sources.')}
      <div class="learn-tools rise" style="--d:1">
        <label class="search">${icon('search')}<input id="s" type="search" placeholder="Search articles" aria-label="Search articles"></label>
        <button class="chip" id="saved" aria-pressed="false">${icon('bookmark')} Saved <span class="count">${p.saved.length}</span></button>
      </div>
      <div class="cats rise" style="--d:2" id="cats" role="group" aria-label="Categories">
        <button class="cat" data-cat="all" aria-pressed="true">${icon('grid')}<span>All topics</span></button>
        ${C().CATEGORIES.map((c) => html`<button class="cat" data-cat="${c.id}" aria-pressed="false">${icon(c.icon)}<span>${c.title}</span></button>`)}
      </div>
      <div class="art-grid rise" style="--d:3" id="grid"></div>
      <section class="links-sec rise" style="--d:4" id="links" aria-labelledby="links-h">
        <h2 id="links-h">Watch, read and check for yourself</h2>
        <p class="muted small">Videos, news and reports from health agencies and media. Each card opens the original page on another site in a new tab — BREATH doesn’t copy or host them, and we have no control over their content. Last checked ${u.fmtDate(B.cfg.linksCheckedOn, { year: 'numeric', month: 'short', day: 'numeric' })}; a page may have moved since.</p>
        <div class="link-grid" id="lg">
          ${C().LINKS.map((l) => html`<a class="link-card" href="${l.url}" target="_blank" rel="noopener noreferrer">
            <div class="link-top"><span class="tag">${icon(LINK_TYPE[l.type].ic)} ${LINK_TYPE[l.type].label}</span><span class="xs muted">${l.lang === 'ko' ? 'In Korean' : 'In English'}</span></div>
            <h3>${l.title}</h3>
            <p class="xs muted link-org">${l.org}</p>
            <p class="muted">${l.desc}</p>
            <span class="link-go xs">Opens another site ${icon('external')}</span>
          </a>`)}
        </div>
        ${C().LINKS.length > 3 ? html`<button type="button" class="btn btn-outline btn-block links-more" id="lmore">${B.t('Show all {n} links', { n: C().LINKS.length })}</button>` : ''}
      </section>
      <p class="xs muted learn-note">${icon('info')} General information, not medical advice. Where research is still developing, we say so. Please talk to a health professional about your own situation.</p>
    </div>`.s;
    draw();
    u.$('#s', root).addEventListener('input', u.debounce((e) => { q = e.target.value.trim().toLowerCase(); shown = 5; draw(); }, 120));
    u.$('#saved', root).addEventListener('click', (e) => { onlySaved = !onlySaved; shown = 5; e.currentTarget.setAttribute('aria-pressed', String(onlySaved)); draw(); });
    const lm = u.$('#lmore', root); if (lm) lm.addEventListener('click', () => { u.$('#lg', root).classList.add('all'); lm.remove(); });
    u.$('#cats', root).addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; shown = 5; draw(); } });
    u.$('#grid', root).addEventListener('click', (e) => {
      if (e.target.closest('[data-more]')) { shown += 5; draw(); return; }
      const b = e.target.closest('[data-bm]'); if (!b) return;
      e.preventDefault(); const id = b.dataset.bm; const i = p.saved.indexOf(id);
      i >= 0 ? p.saved.splice(i, 1) : p.saved.push(id); B.store.save();
      u.$('.count', root).textContent = p.saved.length; draw();
      if (i < 0) { const nb = u.$('[data-bm="' + id + '"]', root); if (nb) nb.classList.add('bm-pop'); }   // a small pop when something is saved
      u.toast(i >= 0 ? 'Removed from saved.' : 'Saved for later.', { icon: 'bookmark' });
    });
  }

  function article(root, params) {
    const p = B.store.p();
    const a = C().ARTICLES.find((x) => x.id === params.id);
    if (!a) { root.innerHTML = html`<div class="wrap">${B.ui.empty('search', 'Article not found', 'It may have moved.', html`<a class="btn btn-primary btn-sm" href="#/learn">Back to Learn</a>`)}</div>`.s; return; }
    const rel = C().ARTICLES.filter((x) => x.cat === a.cat && x.id !== a.id).slice(0, 2);
    const cta = CTA[a.id];
    const saved = () => p.saved.includes(a.id);
    root.innerHTML = html`
    <div class="wrap wrap-article">
      <a href="#/learn" class="back-link">${icon('arrow-left')} Learn & Discover</a>
      <article class="article rise">
        <div class="art-meta"><span class="tag">${catOf(a.cat).title}</span><span class="xs muted">${icon('clock')} ${a.min} min read</span></div>
        <h1>${a.title}</h1>
        <p class="lead muted">${a.summary}</p>
        <div class="art-body">
          ${a.body.map((b) => b.p ? html`<p>${b.p}</p>` : html`<ul>${b.ul.map((li) => html`<li>${li}</li>`)}</ul>`)}
        </div>
        <aside class="take"><div class="card-title" style="color:var(--accent-ink)">Key takeaways</div><ul>${a.take.map((t) => html`<li>${icon('check')}<span>${t}</span></li>`)}</ul></aside>
        ${cta ? html`<a class="btn btn-primary" href="${cta.go}">${icon(cta.ic)} ${cta.label}</a>` : ''}
        <div class="src"><div class="card-title">Sources & further reading</div><ul>${a.src.map((s) => html`<li>${s.url ? html`<a class="link" href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label} ${icon('external')}</a>` : html`<span>${s.label}</span>`}</li>`)}</ul>
          <p class="xs muted">General information, not medical advice. Written from public health guidance; please check the linked sources for the latest details.</p></div>
        <div class="row" style="margin-top:20px"><button class="btn btn-outline btn-sm" id="bm" aria-pressed="${u.tf(saved())}">${icon('bookmark')} <span>${saved() ? 'Saved' : 'Save for later'}</span></button></div>
      </article>
      ${rel.length ? html`<section class="rise" style="--d:2;margin-top:36px"><h2 style="font-size:20px;margin-bottom:14px">More in ${catOf(a.cat).title}</h2><div class="art-grid">${rel.map((r) => html`<article class="art-card"><a href="#/learn/${r.id}" class="art-link" aria-label="${r.title}"></a><h3>${r.title}</h3><p class="muted">${r.summary}</p><div class="art-foot xs muted">${icon('clock')} ${r.min} min read</div></article>`)}</div></section>` : ''}
    </div>`.s;
    u.$('#bm', root).addEventListener('click', (e) => {
      const i = p.saved.indexOf(a.id); i >= 0 ? p.saved.splice(i, 1) : p.saved.push(a.id); B.store.save();
      e.currentTarget.setAttribute('aria-pressed', String(saved())); e.currentTarget.lastElementChild.textContent = saved() ? 'Saved' : 'Save for later';
    });
  }

  B.route('/learn', { layout: 'app', title: 'Learn & Discover', auth: true, needsOnboarding: true, page: list });
  B.route('/learn/:id', { layout: 'app', title: 'Learn', auth: true, needsOnboarding: true, page: article });
})();
