/* ============================================================
   connect-switch.js
   UI = switch.js. Backend = this file. Core = konnekt-core.js.
   Actions sent:
     campus.set    { name, skipped:false, source:"signup"|"settings" }
     campus.skip   { skipped:true, source:"signup" }
     campus.change { name, skipped:false, source:"settings" }
   Backend/core reply events:
     konnekt:campusFromBackend  detail:{name,skipped,changeCount,lastChange}
     konnekt:error              detail:{action:"campus.change", message}
============================================================ */
(function () {
  let lastSentState = null;   // last state backend know
  let snapshotBefore = null;  // for rollback if backend reject
  let applyingBackend = false;
  let pending = [];           // queue if core never load yet

  const state = () => window.CampusSwitch?.getCampusState() || { name: '', skipped: false, changeCount: 0, lastChange: 0 };
  const same = (a, b) => a && b && a.name === b.name && !!a.skipped === !!b.skipped;

  function send(action, payload) {
    if (window.Konnekt?.send) window.Konnekt.send(action, payload);
    else pending.push({ action, payload });
  }
  window.addEventListener('konnekt:ready', () => {
    pending.splice(0).forEach(m => window.Konnekt?.send(m.action, m.payload));
  });

  // Remember source: which button cause the change
  let lastSource = 'settings';
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'skipCampusBtn' || btn.id === 'skipCampus' || btn.id === 'continueCampusBtn') lastSource = 'signup';
    else if (btn.id === 'confirmCampusBtn' || btn.getAttribute('data-save') === 'campus') lastSource = 'settings';
    // Snapshot BEFORE switch.js save, for rollback
    snapshotBefore = state();
  }, true); // capture: run before switch.js click handler

  // switch.js fire this after every save AND after tab switch.
  // Tab switch no change campus state, diff go ignore am.
  window.addEventListener('konnekt:campusChanged', () => {
    if (applyingBackend) return;
    const now = state();
    if (same(now, lastSentState)) return;
    if (!now.name && !now.skipped) return; // nothing chosen yet

    let action;
    if (now.skipped) action = 'campus.skip';
    else if (snapshotBefore?.name && snapshotBefore.name !== now.name) action = 'campus.change';
    else action = 'campus.set';

    send(action, { name: now.name, skipped: !!now.skipped, source: lastSource });
    lastSentState = { ...now };
  });

  // Backend truth after login / after save confirm.
  // Core/sign connection dispatch this, we apply without sending back.
  window.addEventListener('konnekt:campusFromBackend', (e) => {
    const s = e.detail;
    if (!s || !window.CampusSwitch) return;
    applyingBackend = true;
    window.CampusSwitch.saveCampusState({
      name: s.skipped ? '' : (s.name || ''),
      skipped: !!s.skipped,
      changeCount: s.changeCount || 0,
      lastChange: s.lastChange || 0
    });
    window.CampusSwitch.updateAll();
    lastSentState = state();
    applyingBackend = false;
  });

  // Backend reject, example change limit: rollback UI to before
  window.addEventListener('konnekt:error', (e) => {
    const { action, message } = e.detail || {};
    if (!action?.startsWith('campus.') || !snapshotBefore || !window.CampusSwitch) return;
    applyingBackend = true;
    window.CampusSwitch.saveCampusState(snapshotBefore);
    window.CampusSwitch.updateAll();
    lastSentState = state();
    applyingBackend = false;
    const err = document.getElementById('campusError') || document.getElementById('campusSetupError');
    if (err && message) { err.textContent = message; err.hidden = false; err.removeAttribute('hidden'); }
  });

  // Ask backend for campus when core ready, if user don login
  window.addEventListener('konnekt:ready', () => send('campus.get', {}));

  window.ConnectSwitch = {
    getState: state,
    applyFromBackend: (s) => window.dispatchEvent(new CustomEvent('konnekt:campusFromBackend', { detail: s }))
  };
})();