/* BREATH — display mode (light or dark).
   The choice is kept on this device under localStorage 'breath.theme'. Light is the default.
   A small script in index.html's <head> applies a saved 'dark' before the styles load, so a dark page never flashes white.
   The dark colours live in css/theme-dark.css (only the app loads it; the about page stays light).
   B.theme.switcher() draws the switch: a small glass knob with the sun or the moon that slides across, stretching as it goes and squashing
   when it lands (squash and stretch). B.theme.prefs() puts it right after the language toggle, the two kept on one line. */
(function () {
  const B = window.BREATH;
  const KEY = 'breath.theme';
  const BAR = { light: '#EEF3F5', dark: '#041A2B' }; // the browser bar colour on phones (meta theme-color)
  const root = document.documentElement;
  let mode = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

  function apply() {
    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;
    const bar = document.querySelector('meta[name="theme-color"]'); if (bar) bar.setAttribute('content', BAR[mode]);
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      b.setAttribute('aria-checked', String(mode === 'dark'));
      b.title = B.t ? B.t(mode === 'dark' ? 'Light mode' : 'Dark mode') : '';
    });
  }
  function set(m) {
    if (!BAR[m]) return;
    try { localStorage.setItem(KEY, m); } catch (e) { /* private mode: it still changes for this visit */ }
    if (m === mode) return;
    mode = m; apply();
  }
  function switcher(cls = '') {
    const { html, icon } = B.u;
    const dark = mode === 'dark';
    return html`<button type="button" class="tsw ${cls}" role="switch" data-theme-toggle aria-checked="${dark ? 'true' : 'false'}" aria-label="Dark mode" title="${dark ? 'Light mode' : 'Dark mode'}"><span class="tsw-k"><span class="tsw-i tsw-sun">${icon('sun')}</span><span class="tsw-i tsw-moon">${icon('moon')}</span></span></button>`;
  }
  const prefs = (cls = '') => B.u.html`<span class="prefs ${cls}">${B.i18n.switcher()}${switcher()}</span>`;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme-toggle]'); if (!b) return;
    // the knob stretches while it travels and squashes when it lands (css/fx.css)
    document.querySelectorAll('[data-theme-toggle]').forEach((x) => { x.classList.remove('go'); void x.offsetWidth; x.classList.add('go'); x.addEventListener('animationend', () => x.classList.remove('go'), { once: true }); });
    set(mode === 'dark' ? 'light' : 'dark');
  });

  B.theme = { get: () => mode, set, switcher, prefs };
  apply();
})();
