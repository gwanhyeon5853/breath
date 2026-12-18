/* BREATH — runtime configuration.
 *
 * aiEndpoint
 *   ''            → DEMO MODE. The coach runs on-device (rule-based). Free, no API key,
 *                   works offline.
 *   '/api/coach'  → CONNECTED MODE. Requests go to the serverless function in
 *                   api/coach.js, which holds the API key on the server and calls Claude.
 *                   Set ANTHROPIC_API_KEY in your hosting provider's environment settings
 *                   (never in this file — anything here is public).
 */
window.BREATH_CONFIG = {
  aiEndpoint: '',
  // Account server (see server/README.md).
  //   ''                       → no accounts on a server: everything stays in this browser (demo).
  //   'https://api.example.kr' → sign-up / log-in / sync across devices go to server/app.py.
  apiBase: '',
  // Shown on the privacy page when apiBase is set, e.g. 'South Korea (Seoul)'. Leave '' until it is known.
  serverRegion: '',
  // Shown in the landing footer, Settings and the privacy page. Change here only.
  contactEmail: 'gwanhyeon5853@gmail.com',
  credits: { developer: '안관현', idea: '안관현, 윤준혁', design: '안관현' },
  linksCheckedOn: '2026-12-18', // when the external links in content.js were last opened and checked
};
