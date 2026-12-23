/* BREATH — display mode (light or dark).
   The choice is kept on this device under localStorage 'breath.theme'. Light is the default.
   A small script in index.html's <head> applies a saved 'dark' before the styles load, so a dark page never flashes white.
   The dark colours live in css/theme-dark.css (only the app loads it; the about page stays light).
   B.theme.switcher() draws the small sun | moon toggle; B.theme.prefs() puts it right after the language toggle, the two kept on one line. */
(function () {
  const B = window.BREATH;
  const KEY = 'breath.theme';
  const BAR = { light: '#F3F5F3', dark: '#0E1412' }; // the browser bar colour on phones (meta theme-color)
  const root = document.documentElement;
  let mode = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

  function apply() {
    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;
    const bar = document.querySelector('meta[name="theme-color"]'); if (bar) bar.setAttribute('content', BAR[mode]);
    document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', B.u.tf(b.dataset.themeSet === mode)));
  }
  function set(m) {
    if (!BAR[m]) return;
    try { localStorage.setItem(KEY, m); } catch (e) { /* private mode: it still changes for this visit */ }
    if (m === mode) return;
    mode = m; apply();
  }
  function switcher(cls = '') {
    const { html, icon, tf } = B.u;
    return html`<div class="lang theme-sw ${cls}" role="group" aria-label="Display mode">
      <button type="button" data-theme-set="light" aria-pressed="${tf(mode === 'light')}" aria-label="Light mode" title="Light mode">${icon('sun')}</button>
      <button type="button" data-theme-set="dark" aria-pressed="${tf(mode === 'dark')}" aria-label="Dark mode" title="Dark mode">${icon('moon')}</button>
    </div>`;
  }
  const prefs = (cls = '') => B.u.html`<span class="prefs ${cls}">${B.i18n.switcher()}${switcher()}</span>`;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme-set]'); if (b) set(b.dataset.themeSet);
  });

  B.theme = { get: () => mode, set, switcher, prefs };
  apply();
})();
