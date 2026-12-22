/* ============================================================
   connect-for-loops-page.js
   Job of this file, only 3 things:
   1. SEND wey loops.js no send: appeal, refresh, my-loops, first feed
   2. RECEIVE backend/WebSocket events from core
   3. FORWARD them enter loops.js through LoopFeed.applyEvent()
   E no render, e no touch campus, e no touch popup.
   Post/vote/comment/delete/tab: loops.js send through
   ConnectLoops.send (sendCore), so them enter queue too.
   No double send: this file no send them again.
============================================================ */
(function () {
  // ===== 1. SEND HELPER + QUEUE =====
  // If core never load, queue am. When core ready, flush queue.
  // Loops.js sendCore call this same send(), so post/vote/comment
  // wey user tap before core ready no lose again.
  const pendingSend = [];
  function send(action, payload) {
    if (window.Konnekt?.send) window.Konnekt.send(action, payload);
    else pendingSend.push({ action, payload });
  }

  // Which feed user dey? Switch decide campus, this file only read.
  // No campus = general, always.
  // Campus NAME no dey payload: backend use token know campus.
  // General = everybody, campus = only same campus, backend decide.
  const activeFeed = () =>
    window.CampusSwitch?.hasCampus()
      ? (localStorage.getItem('loop_active') || 'general')
      : 'general';

  // Core ready first time: flush queue + load first feed
  window.addEventListener('konnekt:ready', () => {
    pendingSend.splice(0).forEach(m => window.Konnekt?.send(m.action, m.payload));
    send('loops.feed', { feed: activeFeed() });
  });

  // NEW: WebSocket die, core reconnect am, core fire this event.
  // While socket die, user miss new posts/votes/comments.
  // So ask backend full feed + my loops again, patch replace
  // array with truth. No manual refresh, no polling.
  window.addEventListener('konnekt:reconnected', () => {
    pendingSend.splice(0).forEach(m => window.Konnekt?.send(m.action, m.payload));
    send('loops.feed', { feed: activeFeed() });
    send('loops.mine', {});
  });

  // ===== 2. BUTTONS WEY LOOPS.JS NO SEND =====
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-connect]');
    if (!el) return;
    const action = el.dataset.connect;

    // Appeal: loops.js open popup + remember post id.
    // This file collect text + id, send go core.
    if (action === 'loops.appeal') {
      const loopId = window.LoopFeed?.getAppealPostId();
      const text = document.querySelector('[data-field="text"][data-form="loops-appeal"]')?.value.trim();
      if (!loopId || !text) return;
      el.disabled = true; // prevent double tap
      send('loops.appeal', { loopId, text });
    }
    // Manual refresh fallback: socket still die or user wan force am
    if (action === 'loops.refresh') send('loops.feed', { feed: activeFeed() });
    if (action === 'loops.mine') send('loops.mine', {});
  });

  // Campus change/skip/tab from switch.js:
  // reload correct feed from backend. Dedupe: switch fire
  // this event plenty times, no spam backend same feed.
  let lastFeedAsk = { feed: '', at: 0 };
  window.addEventListener('konnekt:campusChanged', () => {
    const feed = activeFeed();
    if (feed === lastFeedAsk.feed && Date.now() - lastFeedAsk.at < 800) return;
    lastFeedAsk = { feed, at: Date.now() };
    send('loops.feed', { feed });
  });

  // ===== 3. RECEIVE + FORWARD =====
  // Backend event reach core through WebSocket,
  // core dispatch window event, this file forward enter
  // loops.js patch, loops.js render. No refresh.
  // If loops.js never ready yet, queue event, no lose am.
  const pendingEvents = [];
  function forward(type, detail) {
    if (window.LoopFeed?.applyEvent) window.LoopFeed.applyEvent(type, detail || {});
    else pendingEvents.push({ type, detail });
  }
  document.addEventListener('DOMContentLoaded', () => {
    pendingEvents.splice(0).forEach(ev => forward(ev.type, ev.detail));
  });

  // These 5 na the WebSocket live events:
  // loops:new         new post, patch show new-pill
  // loops:voteUpdated count change, down=3 patch hide card
  // loops:commentNew  comment enter, count increase
  // loops:deleted     post comot everywhere
  // loops:feedData    full feed answer, patch setData + render
  ['loops:new', 'loops:voteUpdated', 'loops:commentNew', 'loops:deleted', 'loops:feedData']
    .forEach(type => window.addEventListener(type, e => forward(type, e.detail)));

  // My Loops answer + comments answer no be applyEvent shape,
  // convert them to setData shape first.
  window.addEventListener('loops:myData', e =>
    window.LoopFeed?.setData({ myLoops: e.detail?.myLoops || [] }));
  window.addEventListener('loops:commentsData', e =>
    window.LoopFeed?.setData({ commentsData: e.detail?.commentsData || {} }));

  // Appeal success: enable button back, close popup through loops.js
  window.addEventListener('loops:appealSent', () => {
    const btn = document.querySelector('[data-connect="loops.appeal"]');
    if (btn) btn.disabled = false;
    window.LoopFeed?.closeAppeal();
  });

  // Backend error for any loops action
  window.addEventListener('konnekt:error', (e) => {
    const { action, message } = e.detail || {};
    if (!action?.startsWith('loops.')) return;
    const btn = document.querySelector('[data-connect="loops.appeal"]');
    if (btn) btn.disabled = false;
    if (message) alert(message);
  });

  window.ConnectLoops = { send, activeFeed };
})();