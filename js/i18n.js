/* BREATH — language (English / 한국어)
 *
 * English is the source language and lives right in the templates. Korean is a dictionary
 * keyed by the English text (js/i18n-ko*.js), so a missing translation simply stays English.
 *
 *   t('Text', vars)    strings built in JS (toasts, errors, data). Returns a plain string.
 *   th('Text', vars)   same, but returns trusted HTML and lets values be html`…` fragments
 *                      (use it when a sentence contains a link or <b>).
 *   Static markup is translated automatically after every render (a MutationObserver walks
 *   new text nodes and a few attributes), so most templates need no changes at all.
 *
 * Placeholders: {name} matches any text; {n}, {n1}, {n2}… match numbers only.
 * The same entry serves t() calls and strings that were already interpolated into the DOM:
 *   'Day {n} of your {goal}-day goal.'  →  '목표 {goal}일 중 {n}일째예요.'
 * Opt out of automatic translation with data-i18n-skip (chat bubbles use it: replies are
 * already written in the language the person used).
 */
(function () {
  const B = window.BREATH;
  const { html, esc, raw } = B.u;
  const Safe = raw('').constructor;

  const STORE_KEY = 'breath.lang';
  const LANGS = {
    en: { label: 'EN', name: 'English', locale: 'en-US' },
    ko: { label: '한국어', name: '한국어', locale: 'ko-KR' },
  };

  const dict = { ko: new Map() };
  const patterns = { ko: [] };
  const cache = new Map();
  const seen = new Set(); // inventory mode (used by the test crawler)
  let recording = false;

  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  const NUM = '\\d+(?:[.,]\\d+)?';

  function detect() {
    try { const s = localStorage.getItem(STORE_KEY); if (s && LANGS[s]) return s; } catch (e) { /* private mode */ }
    return /^ko\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'ko' : 'en';
  }
  let lang = detect();

  /* ---------- dictionary ---------- */
  function add(l, entries) {
    if (!dict[l]) { dict[l] = new Map(); patterns[l] = []; }
    for (const [en, tr] of Object.entries(entries)) {
      const key = norm(en);
      dict[l].set(key, tr);
      if (/\{\w+\}/.test(key)) {
        const names = [];
        const src = key.split(/(\{\w+\})/).map((part) => {
          const m = part.match(/^\{(\w+)\}$/);
          if (!m) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          names.push(m[1]);
          return `(${/^n\d*$/.test(m[1]) ? NUM : '.+?'})`;
        }).join('');
        const literal = key.replace(/\{\w+\}/g, '').length;
        patterns[l].push({ re: new RegExp('^' + src + '$'), names, tr, literal });
      }
    }
    patterns[l].sort((a, b) => b.literal - a.literal);
    cache.clear();
  }

  const fill = (tpl, vars, safe) => {
    if (!safe) return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return tpl.split(/(\{\w+\})/).map((part) => {
      const m = part.match(/^\{(\w+)\}$/);
      if (!m || !(m[1] in vars)) return esc(part);
      const v = vars[m[1]];
      return v instanceof Safe ? v.s : esc(v);
    }).join('');
  };

  /* look a normalized English string up in the active dictionary; null when there is none */
  function lookup(key, l = lang) {
    if (l === 'en') return null;
    const d = dict[l]; if (!d) return null;
    if (d.has(key)) return d.get(key);
    const ck = l + '|' + key;
    if (cache.has(ck)) return cache.get(ck);
    let out = null;
    for (const p of patterns[l] || []) {
      const m = p.re.exec(key); if (!m) continue;
      const vars = {};
      p.names.forEach((n, i) => { const raw = m[i + 1]; const tr = /^n\d*$/.test(n) ? null : lookup(norm(raw), l); vars[n] = tr == null ? raw : tr; });
      out = fill(p.tr, vars, false);
      break;
    }
    if (out == null && key.includes(', ')) { // "Stress, Breaks" → translate each item, only if every one is known
      const parts = key.split(', ').map((x) => lookup(x, l));
      if (parts.every((x) => x != null)) out = parts.join(', ');
    }
    cache.set(ck, out);
    return out;
  }
  /* translate into a given language no matter which one the UI shows (used by the coach) */
  const tl = (l, en, vars) => { const hit = l === 'en' ? null : lookup(norm(en), l); const s = hit != null ? hit : en; return vars ? fill(s, vars, false) : s; };

  function t(en, vars) {
    let s = en;
    if (lang !== 'en') { const hit = lookup(norm(en)); if (hit != null) s = hit; }
    return vars ? fill(s, vars, false) : s;
  }
  function th(en, vars = {}) {
    let s = en;
    if (lang !== 'en') { const hit = lookup(norm(en)); if (hit != null) s = hit; }
    return new Safe(fill(s, vars, true));
  }

  /* ---------- DOM pass ---------- */
  const SKIP = 'script,style,svg,[data-i18n-skip]'; // textarea content is skipped separately: its text is what the person typed
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const HAS_LATIN = /[A-Za-z]{2}/;

  function fixText(node) {
    const raw = node.nodeValue;
    if (!raw || !HAS_LATIN.test(raw)) return;
    const key = norm(raw);
    if (recording) seen.add(key);
    const tr = lookup(key);
    if (tr == null || tr === key) return;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    node.nodeValue = lead + tr + trail;
  }
  function fixAttr(el, name) {
    const raw = el.getAttribute(name);
    if (!raw || !HAS_LATIN.test(raw)) return;
    const key = norm(raw);
    if (recording) seen.add('@' + name + ': ' + key);
    const tr = lookup(key);
    if (tr != null && tr !== key) el.setAttribute(name, tr);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!root.parentElement || !root.parentElement.closest(SKIP + ',textarea')) fixText(root); return; }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const texts = [];
    const els = [root];
    while (tw.nextNode()) { const n = tw.currentNode; (n.nodeType === 3 ? texts : els).push(n); }
    texts.forEach((n) => { if (!n.parentElement.closest('textarea')) fixText(n); });
    els.forEach((el) => ATTRS.forEach((a) => el.hasAttribute(a) && fixAttr(el, a)));
  }

  let obs = null;
  function observe() {
    if (obs) return;
    obs = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'childList') r.addedNodes.forEach((n) => walk(n));
        else if (r.type === 'characterData') walk(r.target);
        else if (r.type === 'attributes') { if (!r.target.closest(SKIP)) fixAttr(r.target, r.attributeName); }
      }
      obs.takeRecords(); // our own edits are not news
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- switching ---------- */
  function applyChrome() {
    document.documentElement.lang = lang;
    const skip = document.querySelector('a.skip'); if (skip) skip.textContent = t('Skip to content');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('BREATH is a calm, private companion that helps you understand your habits, manage cravings and build a vape-free life — one day at a time.'));
  }
  function set(l) {
    if (!LANGS[l]) return;
    try { localStorage.setItem(STORE_KEY, l); } catch (e) { /* private mode */ } // remember an explicit choice even if it matches the detected default
    if (l === lang) return;
    lang = l; cache.clear();
    applyChrome();
    B.resetShell(); B.refresh();
  }

  function switcher(cls = '') {
    return html`<div class="lang ${cls}" role="group" aria-label="Language">${Object.entries(LANGS).map(([k, v]) => html`<button type="button" data-lang="${k}" lang="${k}" aria-pressed="${B.u.tf(k === lang)}">${v.label}</button>`)}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]'); if (!b) return;
    const l = b.dataset.lang;
    if (B.fx && B.fx.langSwap) B.fx.langSwap(b, () => set(l));       // the highlight runs over, then the words blur into the new language
    else set(l);
  });

  B.i18n = {
    add, t, th, tl, set, switcher, lookup, walk,
    lang: () => lang,
    locale: () => LANGS[lang].locale,
    langs: LANGS,
    isKo: () => lang === 'ko',
    record(on = true) { recording = on; if (on) observe(); },
    seen: () => Array.from(seen),
    start() { applyChrome(); observe(); walk(document.body); },
  };
  B.t = t; B.th = th;
})();
