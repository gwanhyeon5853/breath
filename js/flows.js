/* BREATH — reusable modal flows (edit journey, restart, add reason) */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;

  function editJourney(done) {
    const p = B.store.p();
    let goal = p.goalDays || 30;
    const m = u.modal({
      title: 'Your journey',
      body: html`
        <p class="muted" style="margin-bottom:18px">Set the date you started (or will start) and a goal that feels right. You can change these any time.</p>
        <div class="field"><label for="qd">Start date</label><input class="input" type="date" id="qd" value="${p.quitAt || ''}"><span class="hint">Leave empty if you’d rather just track check-ins for now.</span></div>
        <div class="field" style="margin-top:18px"><span class="label">Goal</span>
          <div class="chips" id="gc" role="radiogroup" aria-label="Goal in days">${[7, 14, 30, 60, 90].map((d) => html`<button class="chip" role="radio" data-d="${d}" aria-pressed="${u.tf(goal === d)}">${d} days</button>`)}</div>
          <div class="inline-in"><input class="input" id="gcustom" type="number" min="1" max="3650" placeholder="Custom" style="max-width:130px" value="${[7, 14, 30, 60, 90].includes(goal) ? '' : goal}"><span class="muted small">days</span></div>
        </div>
        <div class="field" style="margin-top:18px"><label for="ws">Weekly spend on vaping <span class="muted" style="font-weight:400">(optional)</span></label>
          <input class="input" id="ws" type="number" min="0" step="1" placeholder="e.g. 20000" style="max-width:200px" value="${p.weeklySpend || ''}"><span class="hint">${B.store.account() ? 'Only used to show how much you’ve kept. Saved to your account. Currency is up to you.' : 'Only used to show how much you’ve kept. Stored on this device. Currency is up to you.'}</span></div>`,
      actions: [{ label: 'Cancel', kind: 'btn-outline' }, {
        label: 'Save', kind: 'btn-primary',
        onClick: (box) => {
          const qd = u.$('#qd', box).value;
          const custom = parseInt(u.$('#gcustom', box).value, 10);
          const g = custom > 0 ? custom : goal;
          p.goalDays = u.clamp(g, 1, 3650);
          const ws = parseFloat(u.$('#ws', box).value);
          p.weeklySpend = ws > 0 ? ws : null;
          B.store.setQuitDate(qd || null);
          B.stats.checkBadges();
          u.toast('Journey updated.');
          if (done) done();
        },
      }],
    });
    u.$('#gc', m.el).addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]'); if (!b) return; goal = +b.dataset.d; u.$('#gcustom', m.el).value = '';
      u.$$('#gc .chip', m.el).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    u.$('#gcustom', m.el).addEventListener('input', () => u.$$('#gc .chip', m.el).forEach((x) => x.setAttribute('aria-pressed', 'false')));
  }

  function restart(done) {
    const p = B.store.p();
    const j = B.stats.journey(p);
    u.modal({
      title: 'Start again — whenever you’re ready',
      body: html`
        <p class="muted">A hard day doesn’t erase your progress. Starting again begins a fresh count from today. Your check-ins, badges and insights stay exactly as they are${j.days > 0 ? html` — and your ${j.days}-day stretch stays in your history` : ''}.</p>
        <div class="field" style="margin-top:18px"><label for="rn">What would you like to remember from this time? <span class="muted" style="font-weight:400">(optional)</span></label><textarea class="textarea" id="rn" maxlength="200" placeholder="e.g. Late nights with friends are the hardest."></textarea></div>`,
      actions: [{ label: 'Not now', kind: 'btn-outline' }, {
        label: 'Start again today', kind: 'btn-primary',
        onClick: (box) => {
          B.store.restart(u.$('#rn', box).value.trim());
          B.stats.checkBadges();
          u.toast('A fresh start. You’re still here — that matters.', { icon: 'sprout', ms: 4200 });
          if (done) done();
        },
      }],
    });
  }

  function addReason(done) {
    const p = B.store.p();
    u.modal({
      title: 'Why does this matter to you?',
      body: html`<p class="muted" style="margin-bottom:14px">One honest sentence. It will be there for you on harder days.</p><textarea class="textarea" id="rs" maxlength="160" placeholder="e.g. I want to run without getting out of breath."></textarea>`,
      actions: [{ label: 'Cancel', kind: 'btn-outline' }, {
        label: 'Save', kind: 'btn-primary',
        onClick: (box) => {
          const v = u.$('#rs', box).value.trim();
          if (!v) { u.$('#rs', box).focus(); return false; }
          p.reasons.unshift(v); B.store.save(); u.toast('Saved to your reasons.', { icon: 'heart' });
          if (done) done();
        },
      }],
    });
  }

  B.flows = { editJourney, restart, addReason };
})();
