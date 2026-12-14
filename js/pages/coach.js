/* BREATH — AI Coach page + reusable chat component (also used inside SOS) */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon, esc } = u;

  const fmt = (t) => esc(t).split(/\n\n+/).map((para) => `<p>${para.replace(/\n/g, '<br>')}</p>`).join('');

  function chat(host, opts = {}) {
    const p = B.store.p();
    let busy = false, alive = true;
    host.innerHTML = html`
      <div class="chat ${opts.compact ? 'chat-compact' : ''}">
        <div class="chat-log" id="log" role="log" aria-live="polite" aria-label="Conversation with your BREATH coach"></div>
        <form class="chat-form" id="cf">
          <textarea id="ci" rows="1" maxlength="600" placeholder="${opts.placeholder || 'Type what’s on your mind…'}" aria-label="Message"></textarea>
          <button class="chat-send" type="submit" aria-label="Send">${icon('send')}</button>
        </form>
      </div>`.s;
    const log = u.$('#log', host), input = u.$('#ci', host), form = u.$('#cf', host);

    function bubble(m, isLast) {
      if (m.meta && m.meta.greeting) { const g = B.coach.greeting(); m = Object.assign({}, m, { content: g.text, meta: Object.assign({}, m.meta, { chips: g.chips }) }); } // greeting follows the current language
      const mine = m.role === 'user';
      const chips = !mine && isLast && m.meta && m.meta.chips && m.meta.chips.length ? html`<div class="chat-chips">${m.meta.chips.map((c, i) => html`<button class="chip" data-chip="${i}">${c.go ? icon('arrow-right') : ''}${c.label}</button>`)}</div>` : '';
      return `<div class="msg ${mine ? 'me' : 'bot'}" data-i18n-skip>${mine ? '' : `<span class="msg-av">${u.logo().s.match(/<svg[\s\S]*?<\/svg>/)[0]}</span>`}<div class="msg-col"><div class="bubble">${fmt(m.content)}</div>${chips.s || chips}</div></div>`;
    }
    function draw() {
      const last = p.chat.length - 1;
      log.innerHTML = p.chat.map((m, i) => bubble(m, i === last)).join('');
      log.scrollTop = log.scrollHeight;
    }
    function typing(on) {
      const t = u.$('.typing', log);
      if (on && !t) { log.insertAdjacentHTML('beforeend', '<div class="msg bot typing"><div class="msg-col"><div class="bubble"><i></i><i></i><i></i></div></div></div>'); log.scrollTop = log.scrollHeight; }
      if (!on && t) t.remove();
    }
    async function send(text) {
      text = String(text || '').trim();
      if (!text || busy || !alive) return;
      const history = p.chat.slice();
      B.store.addChat({ role: 'user', content: text });
      draw(); busy = true; typing(true); input.value = ''; resize();
      let r;
      try { r = await B.coach.reply(text, history); } catch (e) { console.error(e); r = { text: B.t('Sorry — something went wrong on my side. You’re welcome to try again, or open SOS for a breathing exercise.'), chips: [{ label: B.t('Open SOS'), go: '#/sos' }] }; }
      if (!alive) return;
      typing(false);
      B.store.addChat({ role: 'assistant', content: r.text, meta: { chips: r.chips || [], offer: r.offer || null, source: r.source || 'local', safety: !!r.safety } });
      busy = false; draw();
      if (opts.onReply) opts.onReply(r);
      if (!opts.compact) input.focus({ preventScroll: true });
    }
    function resize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; }

    if (!p.chat.length) { const g = B.coach.greeting(); B.store.addChat({ role: 'assistant', content: g.text, meta: { chips: g.chips, offer: g.offer, greeting: true } }); }
    draw();

    form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
    input.addEventListener('input', resize);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } });
    log.addEventListener('click', (e) => {
      const b = e.target.closest('[data-chip]'); if (!b) return;
      const last = p.chat[p.chat.length - 1]; const c = last && last.meta && last.meta.chips[+b.dataset.chip]; if (!c) return;
      if (c.go) { if (opts.onGo) opts.onGo(c.go); else B.go(c.go); } else send(c.send || c.label);
    });
    if (opts.say) setTimeout(() => send(opts.say), 250);
    return { send, redraw: draw, destroy() { alive = false; } };
  }
  B.ui.chat = chat;

  function page(root, _params, query) {
    const p = B.store.p(); const usr = B.store.user();
    const connected = B.coach.connected();
    const pers = p.settings.aiPersonalize;
    const T = B.content.TRIGGERS;
    root.innerHTML = html`
    <div class="wrap wrap-chat">
      ${B.ui.header('AI BREATH Coach', 'A calm, non-judgmental space to talk things through.', html`<span class="tag ${connected ? 'tag-ok' : 'tag-demo'}" title="${connected ? 'Connected to your server-side AI.' : 'Runs on this device. No account, no API key, no cost.'}">${connected ? 'AI connected' : 'Demo mode · on-device coach'}</span>`)}
      <div class="coach-grid">
        <section class="card coach-card rise" style="--d:1" aria-label="Chat"><div id="chat-host" class="chat-host"></div>
          <p class="chat-foot xs muted">${icon('shield')}<span>The coach can’t diagnose, recommend medication or replace a professional. In an emergency call 119 / 112. Quit-line: <a class="link" href="tel:1544-9030">1544-9030</a>.</span></p>
        </section>
        <aside class="coach-side">
          <section class="card rise" style="--d:2">
            <div class="card-title">Try asking</div>
            <div class="suggest">
              ${['I’m stressed and I really want to vape.', 'I couldn’t follow my plan today.', 'How am I doing?', 'I’m bored and keep thinking about it.'].map((s) => html`<button class="suggest-btn" data-say="${B.t(s)}">${s}</button>`)}
            </div>
          </section>
          <section class="card rise" style="--d:3">
            <div class="card-title">Personalised with</div>
            ${pers ? html`<ul class="pers">
              ${(p.plan && p.plan.tags && p.plan.tags.length) ? html`<li>${icon('zap')}<span>Triggers: ${p.plan.tags.map((t) => (T.find((x) => x.id === t) || { label: t }).label).join(', ')}</span></li>` : ''}
              ${p.answers && p.answers.support ? html`<li>${icon('heart')}<span>Support style: ${B.plan.QUESTIONS[4].options.find((o) => o.id === p.answers.support)?.label || '—'}</span></li>` : ''}
              <li>${icon('calendar')}<span>Your journey and check-in totals</span></li>
              ${usr.guest ? '' : html`<li>${icon('user')}<span>Your name</span></li>`}
            </ul>` : html`<p class="muted small">Personalisation is off. The coach only sees what you type.</p>`}
            <a class="link small" href="#/settings">Change in Settings ${icon('arrow-right')}</a>
          </section>
          <section class="card rise" style="--d:4"><div class="card-title">Conversation</div><button class="btn btn-outline btn-sm" id="clear">${icon('trash')} Clear conversation</button></section>
        </aside>
      </div>
    </div>`.s;

    const c = chat(u.$('#chat-host', root), { say: query.say ? decodeURIComponent(query.say) : '' });
    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-say]'); if (s) { c.send(s.dataset.say); return; }
      if (e.target.closest('#clear')) u.confirm({ title: 'Clear this conversation?', body: html`<p class="muted">This removes the chat history from this device. Your check-ins and journey stay.</p>`, yes: 'Clear', danger: true }).then((ok) => { if (ok) { B.store.clearChat(); B.refresh(); u.toast('Conversation cleared.'); } });
    });
    return () => c.destroy();
  }

  B.route('/coach', { layout: 'app', title: 'AI Coach', auth: true, needsOnboarding: true, cls: 'v-coach', page });
})();
