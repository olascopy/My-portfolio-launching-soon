/* ============================================================
   connect-for-moments-page.js - SLIM
   Moments.js = UI + trim + queue event.
   This file = postman only: queue event -> core,
   backend event -> MomentsUI.
   Offline queue na CORE work, no pendingSend here.
   Core script must load before this file.
============================================================ */
(function () {
  function send(action, payload) {
    window.Konnekt?.send(action, payload);
  }

  // Core ready/reconnected: ask backend for feed
  ['konnekt:ready', 'konnekt:reconnected'].forEach(ev =>
    window.addEventListener(ev, () => send('moments.feed.get', {})));

  // ===== MOMENTS.JS QUEUE -> CORE =====
  // moments.create.media {tempId,type,file(trimmed),caption,audience,duration}
  // moments.create.text  {tempId,text,bg,fontF,fontW,fontS,audience}
  // moments.delete {momentId}
  // moments.viewed {momentId,ownerId}
  // moments.report {reportedUserId,momentId,reason} -> backend email admin
  // moments.block {blockedUserId}   -> backend mutual hide
  // moments.unblock {blockedUserId} -> backend restore + push feed
  // moments.privacy.set {value: contacts|everyone}
  window.addEventListener('moments:queue', (e) => {
    const { action, payload } = e.detail || {};
    if (!action?.startsWith('moments.')) return;
    send(action, payload || {});
  });

  // ===== BACKEND EVENTS -> MOMENTS UI =====
  // {mine:[], users:[{userId,name,avatar,seen,blocked,moments:[]}], privacy}
  window.addEventListener('moments:feed', (e) => {
    window.MomentsUI?.setFeed(e.detail || {});
  });
  // {tempId, momentId, mediaUrl}
  window.addEventListener('moments:posted', (e) => {
    window.MomentsUI?.markPosted(e.detail || {});
  });
  // {momentId, views, viewers:[{userId,name,avatar,timeLabel}]}
  window.addEventListener('moments:viewers', (e) => {
    window.MomentsUI?.setViewers(e.detail || {});
  });
  // {blockedUserId, blocked:true|false}
  window.addEventListener('moments:blockUpdated', (e) => {
    window.MomentsUI?.applyBlock(e.detail || {});
  });
  // {value}
  window.addEventListener('moments:privacyUpdated', (e) => {
    if (e.detail?.value) window.MomentsUI?.setPrivacy(e.detail.value);
  });
  window.addEventListener('moments:reported', () => {});
  window.addEventListener('moments:deleted', () => {});

  window.addEventListener('konnekt:error', (e) => {
    const { action, message, tempId } = e.detail || {};
    if (!action?.startsWith('moments.')) return;
    if ((action === 'moments.create.media' || action === 'moments.create.text') && tempId) {
      window.MomentsUI?.markFailed({ tempId });
    }
    if (message) alert(message);
  });

  window.ConnectMoments = { send };
})();