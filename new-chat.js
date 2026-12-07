// ================================================================
// konnekt-newchat.js - NEW CHAT - LOGIC ONLY - NO DUPLICATE
// RULES:
//  - HTML owns overlay. JS only show/hide. No createElement for overlay.
//  - Search: @ alone = NOTHING. @j = ONLY users starting with j. No includes.
//  - Search list = Recents UI: nk-recent-row, nk-recent-ava, nk-recent-name.
//    Beside profile: "Requires ID" for Both ON, else nothing.
//  - Typing: Recents HIDE, Search / People you may know SHOW.
//    Clear input: Search HIDE, Recents SHOW.
//  - Requires ID click: Opens NEW ID BACKGROUND ONLY, not Profile overlay.
//    New ID bg shows name + @username + Requires ID, type ID there, Continue -> start.
//  - Avatar: Pic -> <img>, Letter -> letter + gradient. Same everywhere.
// TEST USERS:
//  @james_k / James K / 482917 / Both ON / LETTER -> Requires ID -> New ID bg
//  @jola_o / Jola O / 739201 / Username only / PIC -> tap -> start straight
//  @jude_m / Jude M / 260487 / Both ON / PIC -> Requires ID -> New ID bg
//  @zara_k / Zara K / 482918 / Both ON / LETTER -> Requires ID -> New ID bg
//  @mide_o / Mide O / 817395 / Username only / LETTER -> tap -> start straight
//  @chidi_o / Chidi O / 915284 / ID only / PIC -> search no result, New ID 915284 works
//  Wrong: 000000, 999999 -> Invalid ID
// ================================================================
(function () {
  'use strict';

  /* ------------------------------------------------------------
     1. FIND ELEMENTS - Use real HTML IDs first
  ------------------------------------------------------------ */
  function findEl(list) {
    for (const s of list) {
      const el = document.querySelector(s);
      if (el) return el;
    }
    return null;
  }

  const newChatOverlay = findEl(['#nkNewChatOverlay', '.nk-newchat-overlay']);
  const chatContainer = findEl(['#chatContainer', '.chat-container', '.chat-list']);
  const chatLoadList = findEl(['#chatLoadList', '.chat-load-list', '.chat-list-wrap']);
  if (!newChatOverlay || !chatContainer) return;

  const popupOverlay = findEl(['#nkPopupOverlay', '.nk-popup-overlay', '[data-popup="generic"]']);
  const popupTitle = findEl(['#nkPopupTitle', '.nk-popup-title', '[data-popup-title]']);
  const popupDesc = findEl(['#nkPopupDesc', '.nk-popup-desc', '[data-popup-desc]']);

  // FIX: Use exact HTML IDs - #nkNewIdOverlay, #nkUserProfileOverlay
  let newIdOverlay = findEl(['#nkNewIdOverlay', '[data-overlay="new-id"]', '.nk-new-id-overlay']);
  let profileOverlay = findEl(['#nkUserProfileOverlay', '[data-overlay="profile-id"]', '.nk-user-profile-overlay']);

  // Fallback: if IDs missing, pick by order (never create new overlay)
  const allOverlays = Array.from(document.querySelectorAll('.nk-newchat-overlay, .nk-overlay, [data-overlay]'));
  if (!newIdOverlay && allOverlays[1]) newIdOverlay = allOverlays[1];
  if (!profileOverlay && allOverlays[2]) profileOverlay = allOverlays[2];

  /* ------------------------------------------------------------
     2. HELPERS - Search input, Recents list
  ------------------------------------------------------------ */
  function getSearchInput() {
    let el = document.getElementById('nkMainSearchInput');
    if (el) return el;
    const inputs = Array.from(newChatOverlay.querySelectorAll('input'));
    const visible = inputs.filter(i => i.offsetParent !== null || i === document.activeElement);
    return visible[0] || inputs[0] || null;
  }

  function getRecentsList() {
    return document.getElementById('nkRecentsList') || newChatOverlay.querySelector('.nk-recents-list, [data-recents]');
  }

  /* ------------------------------------------------------------
     3. STATE
  ------------------------------------------------------------ */
  let selectedProfileUser = null;
  let pendingRecentUser = null;
  let pendingFoundUser = null;
  let isSubmitting = false;
  let currentKonnektingName = '';
  let lastSearchResults = [];

  /* ------------------------------------------------------------
     4. SMALL UTILS
  ------------------------------------------------------------ */
  function isMobile() { return window.innerWidth <= 768; }
  function refreshIcons() { if (window.lucide) window.lucide.createIcons(); }
  function lockBody() { document.body.classList.add('nk-lock-scroll'); }
  function unlockBody() {
    if (!document.querySelector('.nk-newchat-overlay.show')) document.body.classList.remove('nk-lock-scroll');
  }
  function showOverlay(el) {
    if (!el) return;
    el.hidden = false;
    el.classList.remove('hidden');
    el.classList.add('show');
    refreshIcons();
  }
  function hideOverlay(el) {
    if (!el) return;
    el.hidden = true;
    el.classList.add('hidden');
    el.classList.remove('show');
  }
  function isGroupEl(el) { return el?.classList?.contains('hide-group'); }
  function showToast(t) { if (window.showToast) window.showToast(t); else console.log(t); }

  /* ------------------------------------------------------------
     5. AVATAR - Pic vs Letter
     Pic -> <img>, Letter -> letter + gradient. Same everywhere.
  ------------------------------------------------------------ */
  const GRADIENTS = [
    'linear-gradient(135deg,#FF6B6B,#EE5A24)',
    'linear-gradient(135deg,#70A1FF,#1E90FF)',
    'linear-gradient(135deg,#7BED9F,#2ED573)',
    'linear-gradient(135deg,#FFA502,#FF7F50)',
    'linear-gradient(135deg,#A29BFE,#6C5CE7)',
    'linear-gradient(135deg,#FD79A8,#E84393)',
    'linear-gradient(135deg,#00CEC9,#00B894)',
    'linear-gradient(135deg,#FDCB6E,#E17055)',
  ];

  function getGradientFor(username, name) {
    const key = (username || name || 'user').toLowerCase();
    let h = 0;
    for (let i = 0; i < key.length; i++) { h = (h * 31 + key.charCodeAt(i)) >>> 0; }
    return GRADIENTS[h % GRADIENTS.length];
  }

  function getInitials(name) {
    const p = (name || 'User').trim().split(/\s+/);
    if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
    return (p[0][0] + p[p.length - 1][0]).toUpperCase();
  }

  function applyAvatar(avaEl, user) {
    if (!avaEl || !user) return;
    const hasPic = !!(user.pic || user.hasImage);
    const oldImg = avaEl.querySelector('img');
    const oldLetter = avaEl.querySelector('span');

    if (hasPic) {
      avaEl.style.background = '';
      avaEl.classList.add('has-image');
      if (oldLetter) oldLetter.style.display = 'none';
      if (oldImg) {
        oldImg.src = user.pic;
        oldImg.style.display = '';
        oldImg.alt = user.name;
      } else {
        const img = document.createElement('img');
        img.src = user.pic;
        img.alt = user.name;
        img.className = 'nk-ava-img';
        avaEl.prepend(img);
      }
    } else {
      avaEl.classList.remove('has-image');
      avaEl.style.background = getGradientFor(user.username, user.name);
      if (oldImg) oldImg.remove();
      if (oldLetter) {
        oldLetter.style.display = '';
        oldLetter.textContent = getInitials(user.name);
      } else {
        const span = document.createElement('span');
        span.textContent = getInitials(user.name);
        span.className = avaEl.classList.contains('nk-recent-ava') ? 'nk-recent-ava-letter' : 'avatar-initials';
        avaEl.appendChild(span);
      }
    }
    avaEl.dataset.name = user.name;
  }
  window.nkApplyAvatar = applyAvatar;
  window.nkGetGradientFor = getGradientFor;

  /* ------------------------------------------------------------
     6. POPUP - Center
  ------------------------------------------------------------ */
  function showPopup(title, desc, mode) {
    if (!popupOverlay) { showToast(title + ': ' + desc); return; }
    if (popupTitle) popupTitle.textContent = title;
    if (popupDesc) popupDesc.textContent = desc;
    if (mode) popupOverlay.dataset.mode = mode;
    popupOverlay.style.zIndex = '99999';
    popupOverlay.style.position = 'fixed';
    popupOverlay.style.inset = '0';
    popupOverlay.classList.add('nk-popup-front', 'nk-popup-center', 'show');
    popupOverlay.classList.remove('hidden');
    popupOverlay.hidden = false;
    [newChatOverlay, newIdOverlay, profileOverlay].forEach(el => {
      if (el) { el.style.zIndex = '9000'; el.classList.add('nk-behind-popup'); }
    });
    refreshIcons();
  }

  function hidePopup() {
    if (!popupOverlay) return;
    popupOverlay.hidden = true;
    popupOverlay.classList.add('hidden');
    popupOverlay.classList.remove('show', 'nk-popup-front', 'nk-popup-center');
    popupOverlay.dataset.mode = '';
    popupOverlay.style.zIndex = '';
    [newChatOverlay, newIdOverlay, profileOverlay].forEach(el => {
      if (el) { el.style.zIndex = ''; el.classList.remove('nk-behind-popup'); }
    });
  }

  function isPopupOpen() {
    return popupOverlay && !popupOverlay.hidden && popupOverlay.classList.contains('show');
  }

  /* ------------------------------------------------------------
     7. TEST USERS - Remove when backend is live
  ------------------------------------------------------------ */
  const TEST_USERS = [
    { name: 'James K', username: 'james_k', id: '482917', usernameOn: true, idOn: true, pic: null, hasImage: false },
    { name: 'Jola O', username: 'jola_o', id: '739201', usernameOn: true, idOn: false, pic: 'https://i.pravatar.cc/100?img=47', hasImage: true },
    { name: 'Jude M', username: 'jude_m', id: '260487', usernameOn: true, idOn: true, pic: 'https://i.pravatar.cc/100?img=12', hasImage: true },
    { name: 'Zara K', username: 'zara_k', id: '482918', usernameOn: true, idOn: true, pic: null, hasImage: false },
    { name: 'Mide O', username: 'mide_o', id: '817395', usernameOn: true, idOn: false, pic: null, hasImage: false },
    { name: 'Chidi O', username: 'chidi_o', id: '915284', usernameOn: false, idOn: true, pic: 'https://i.pravatar.cc/100?img=33', hasImage: true },
  ];

  function getAllKnownUsers() {
    const map = new Map();
    TEST_USERS.forEach(u => map.set(u.username.toLowerCase(), { ...u }));

    // From Recents
    const recents = getRecentsList();
    if (recents) recents.querySelectorAll('.nk-recent-row').forEach(row => {
      const name = row.querySelector('.nk-recent-name')?.textContent?.trim() || '';
      const uid = row.dataset.userId || '';
      if (!name) return;
      const username = name.toLowerCase().replace(/\s+/g, '_');
      if (map.has(username)) return;
      const img = row.querySelector('.nk-recent-ava img');
      const pic = img ? img.src : null;
      map.set(username, { name, username, id: uid || username, usernameOn: true, idOn: false, pic, hasImage: !!pic });
    });

    // From Chat List
    chatContainer.querySelectorAll('.chat-item').forEach(item => {
      if (isGroupEl(item)) return;
      const name = item.querySelector('.chat-name')?.textContent?.trim() || '';
      const username = (item.dataset.username || '').toLowerCase();
      if (!name || !username) return;
      if (map.has(username)) return;
      const img = item.querySelector('.chat-avatar img');
      const pic = img ? img.src : null;
      map.set(username, { name, username, id: item.dataset.userId || username, usernameOn: true, idOn: false, pic, hasImage: !!pic });
    });

    return Array.from(map.values());
  }

  async function backendCheckId(id) {
    await new Promise(r => setTimeout(r, 400));
    return getAllKnownUsers().find(u => String(u.id) === String(id)) || null;
  }

  async function backendCheckUsername(username) {
    await new Promise(r => setTimeout(r, 300));
    const clean = username.replace('@', '').toLowerCase();
    const found = getAllKnownUsers().find(u => u.username.toLowerCase() === clean);
    if (!found) return null;
    if (!found.usernameOn) return { ...found, blockedByPrivacy: true };
    return found;
  }
  window.nkBackendCheckId = backendCheckId;
  window.nkBackendCheckUsername = backendCheckUsername;
  window.nkTestUsers = TEST_USERS;

  /* ------------------------------------------------------------
     8. HIDE ON LOAD
  ------------------------------------------------------------ */
  hideOverlay(newChatOverlay);
  if (newIdOverlay) hideOverlay(newIdOverlay);
  if (profileOverlay) hideOverlay(profileOverlay);

  /* ------------------------------------------------------------
     9. SIDEBAR - Mobile hide list, Desktop side panel
  ------------------------------------------------------------ */
  function applySidebarForNewChat(open) {
    if (!chatLoadList) return;
    if (open) {
      if (isMobile()) {
        chatLoadList.classList.add('mobile-hide', 'nk-newchat-hide');
        newChatOverlay.classList.add('mobile-full');
        newChatOverlay.classList.remove('desktop-side');
      } else {
        chatLoadList.classList.remove('mobile-hide', 'nk-newchat-hide');
        newChatOverlay.classList.add('desktop-side');
        newChatOverlay.classList.remove('mobile-full');
      }
    } else {
      chatLoadList.classList.remove('mobile-hide', 'nk-newchat-hide');
      newChatOverlay.classList.remove('mobile-full', 'desktop-side');
    }
  }
  window.addEventListener('resize', () => {
    if (newChatOverlay.classList.contains('show')) applySidebarForNewChat(true);
  });

  /* ------------------------------------------------------------
     10. KONNEKTING - Loading state
  ------------------------------------------------------------ */
  function showKonnekting(wrap) {
    if (wrap) { wrap.hidden = false; wrap.classList.remove('hidden'); wrap.classList.add('show'); }
    const nameEl = document.getElementById('nkKonnektingName') || (newIdOverlay ? newIdOverlay.querySelector('[data-konnekting-name]') : null);
    if (nameEl && currentKonnektingName) nameEl.textContent = currentKonnektingName;
    if (newIdOverlay) newIdOverlay.querySelectorAll('button, [role="button"]').forEach(b => {
      if (/continue|konnekt|next/i.test(b.textContent || '')) b.setAttribute('disabled', '');
    });
  }

  function hideKonnekting(wrap) {
    if (wrap) { wrap.hidden = true; wrap.classList.add('hidden'); wrap.classList.remove('show'); }
    if (newIdOverlay) newIdOverlay.querySelectorAll('button, [role="button"]').forEach(b => b.removeAttribute('disabled'));
    if (profileOverlay) profileOverlay.querySelectorAll('button, [role="button"]').forEach(b => b.removeAttribute('disabled'));
  }

  function getKonnektingWrap() {
    return document.getElementById('nkKonnektingWrap') || (newIdOverlay ? newIdOverlay.querySelector('[data-konnekting], .nk-konnekting-wrap') : null);
  }
  function getProfileKonnektingWrap() {
    return document.getElementById('nkProfileKonnektingWrap') || (profileOverlay ? profileOverlay.querySelector('[data-konnekting], .nk-konnekting-wrap') : null);
  }

  /* ------------------------------------------------------------
     11. FIND NEW ID INPUTS
     FIX: HTML uses #nkNewIdInput + #nkNewIdConfirmBtn.
     Old code looked for #nkIdInput which does not exist.
     Now: Real HTML ID first, fallback to legacy IDs.
  ------------------------------------------------------------ */
  function getNewIdInputs() {
    // Real HTML IDs - from regenerated HTML
    const realIdInput = document.getElementById('nkNewIdInput')
      || document.getElementById('nkIdInput')
      || document.getElementById('nkProfileIdInput');

    // Legacy first/last name inputs - if they exist in future HTML
    const first = document.getElementById('nkFirstName') || null;
    const last = document.getElementById('nkLastName') || null;

    // If New ID overlay has only one input, that one IS the ID input
    let idEl = realIdInput;
    if (!idEl && newIdOverlay) {
      const inputs = Array.from(newIdOverlay.querySelectorAll('input')).filter(i => i.type !== 'hidden' && i.type !== 'checkbox' && i.type !== 'file');
      if (inputs.length) idEl = inputs[inputs.length - 1];
    }

    return { first, last, idEl };
  }

  function getProfileIdInput() {
    if (profileOverlay) {
      const inputs = Array.from(profileOverlay.querySelectorAll('input')).filter(i => i.type !== 'hidden');
      if (inputs.length) return inputs[inputs.length - 1];
    }
    return document.getElementById('nkProfileIdInput') || document.getElementById('nkNewIdInput');
  }

  function isIdInput(el) {
    if (!el) return false;
    if (el.id === 'nkNewIdInput' || el.id === 'nkIdInput' || el.id === 'nkProfileIdInput') return true;
    if (newIdOverlay && newIdOverlay.contains(el)) {
      const inputs = Array.from(newIdOverlay.querySelectorAll('input')).filter(i => i.type !== 'hidden');
      if (inputs[inputs.length - 1] === el) return true;
    }
    if (profileOverlay && profileOverlay.contains(el)) {
      const inputs = Array.from(profileOverlay.querySelectorAll('input')).filter(i => i.type !== 'hidden');
      if (inputs[inputs.length - 1] === el) return true;
    }
    return false;
  }

  /* ------------------------------------------------------------
     12. SEARCH RESULTS - Same UI as Recents
     Header: "People you may know" when typing @, else Recents.
  ------------------------------------------------------------ */
  function getResultsBox() {
    let box = document.getElementById('nkMainSearchResults');
    if (box) return box;
    box = newChatOverlay.querySelector('[data-search-results]');
    if (box) return box;
    // Fallback: create only if HTML truly missing it (HTML owns it normally)
    box = document.createElement('div');
    box.id = 'nkMainSearchResults';
    box.setAttribute('data-search-results', '');
    box.className = 'nk-recents-list nk-main-search-results';
    const scrollArea = newChatOverlay.querySelector('.nk-plus-scroll-area') || newChatOverlay;
    scrollArea.prepend(box);
    return box;
  }

  function hideResultsBox() {
    const box = document.getElementById('nkMainSearchResults');
    if (box) { box.hidden = true; box.classList.add('hidden'); box.innerHTML = ''; }
    lastSearchResults = [];
  }

  function renderSearchResults(users) {
    const box = getResultsBox();
    if (!users.length) {
      box.hidden = false;
      box.classList.remove('hidden');
      box.innerHTML = '<p class="nk-recents-title">People you may know</p><p class="nk-recents-empty">No user found</p>';
      lastSearchResults = [];
      refreshIcons();
      return;
    }

    lastSearchResults = users;
    box.hidden = false;
    box.classList.remove('hidden');
    box.innerHTML = '';

    // Header - People you may know
    const head = document.createElement('p');
    head.className = 'nk-recents-title';
    head.textContent = 'People you may know';
    box.appendChild(head);

    users.forEach((u, idx) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'nk-recent-row nk-search-row';
      row.dataset.searchIdx = String(idx);
      row.dataset.username = u.username;
      row.dataset.userId = u.id;
      row.dataset.requiresId = u.idOn ? 'true' : 'false';

      const ava = document.createElement('span');
      ava.className = 'nk-recent-ava';
      applyAvatar(ava, u);

      const nameWrap = document.createElement('span');
      nameWrap.className = 'nk-recent-name-wrap';
      const nameEl = document.createElement('span');
      nameEl.className = 'nk-recent-name';
      nameEl.textContent = u.name;
      const userEl = document.createElement('span');
      userEl.className = 'nk-recent-username';
      userEl.textContent = '@' + u.username;
      nameWrap.appendChild(nameEl);
      nameWrap.appendChild(userEl);

      // Beside profile: Requires ID - only for Both ON
      const badge = document.createElement('span');
      badge.className = 'nk-recent-blocked';
      if (u.idOn) {
        badge.textContent = 'Requires ID';
        badge.hidden = false;
      } else {
        badge.textContent = '';
        badge.hidden = true;
      }

      row.appendChild(ava);
      row.appendChild(nameWrap);
      row.appendChild(badge);
      box.appendChild(row);
    });
    refreshIcons();
  }

  // Click search result - Username only = start straight, Requires ID = New ID bg ONLY
  document.addEventListener('click', (e) => {
    const row = e.target.closest('[data-search-idx]');
    if (!row) return;
    e.preventDefault();
    e.stopPropagation();
    const idx = parseInt(row.dataset.searchIdx, 10);
    const user = lastSearchResults[idx];
    if (!user) return;
    hideResultsBox();
    if (user.idOn) {
      openNewIdForUser({ username: user.username, name: user.name, id: user.id, pic: user.pic, hasImage: user.hasImage });
    } else {
      startNewChat(user.name, user.id, user.username);
    }
  });

  /* ------------------------------------------------------------
     13. SHOW FOUND PERSON
  ------------------------------------------------------------ */
  function showFoundPerson(user) {
    const wrap = document.getElementById('nkFoundWrap') || (newIdOverlay ? newIdOverlay.querySelector('[data-found]') : null);
    const nameEl = document.getElementById('nkFoundName') || document.getElementById('nkProfileName');
    const userEl = document.getElementById('nkFoundUsername') || document.getElementById('nkProfileUsername');
    if (wrap) { wrap.hidden = false; wrap.classList.remove('hidden'); wrap.classList.add('show'); }
    if (nameEl) nameEl.textContent = user.name;
    if (userEl) userEl.textContent = '@' + user.username;

    const bigCircle = document.getElementById('nkProfileBigCircle');
    if (bigCircle) applyAvatar(bigCircle, user);

    const profileInitial = document.getElementById('nkProfileInitial');
    if (profileInitial) {
      if (user.pic || user.hasImage) profileInitial.style.display = 'none';
      else { profileInitial.style.display = ''; profileInitial.textContent = getInitials(user.name); }
    }

    // New ID bg also shows Requires ID tag if user requires ID
    const reqTag = document.getElementById('nkFoundRequiresId');
    if (reqTag) { reqTag.hidden = !user.idOn; reqTag.textContent = user.idOn ? 'Requires ID' : ''; }

    const { first, last } = getNewIdInputs();
    const parts = user.name.trim().split(/\s+/);
    if (first) first.value = parts[0] || '';
    if (last) last.value = parts.slice(1).join(' ') || '';
    showToast('Found: ' + user.name + ' @' + user.username);
  }

  /* ------------------------------------------------------------
     14. OPEN / CLOSE
  ------------------------------------------------------------ */
  function openNewChat() {
    const sInput = getSearchInput();
    if (sInput) sInput.value = '';
    hideResultsBox();
    const recents = getRecentsList();
    if (recents) { recents.hidden = false; recents.classList.remove('hidden'); }
    if (recents) recents.querySelectorAll('.nk-recent-row').forEach(r => { r.style.display = ''; r.classList.remove('search-match'); });
    showOverlay(newChatOverlay);
    applySidebarForNewChat(true);
    lockBody();
    syncRecentsFromList();
    if (window.closeStickerAndEmoji) window.closeStickerAndEmoji();
    setTimeout(() => getSearchInput()?.focus(), 150);
  }

  function closeAllNewChat() {
    [newChatOverlay, newIdOverlay, profileOverlay].forEach(hideOverlay);
    hideKonnekting(getKonnektingWrap());
    hideKonnekting(getProfileKonnektingWrap());
    hidePopup();
    hideResultsBox();
    applySidebarForNewChat(false);
    unlockBody();
    isSubmitting = false;
    pendingFoundUser = null;
    selectedProfileUser = null;
  }
  window.openNewChat = openNewChat;
  window.closeNewChat = closeAllNewChat;

  /* ------------------------------------------------------------
     15. CREATE CHAT ITEM
  ------------------------------------------------------------ */
  function createChatItem(name, id, username) {
    const cleanId = String(id || name).trim();
    const cleanUser = (username || name.toLowerCase().replace(/\s+/g, '_')).replace('@', '');
    const known = getAllKnownUsers().find(u => u.username === cleanUser || u.id === cleanId);
    const userObj = known || { name, username: cleanUser, id: cleanId, pic: null, hasImage: false };

    let existing = chatContainer.querySelector(`.chat-item[data-chat="${cleanUser}"]`);
    if (existing) {
      const av = existing.querySelector('.chat-avatar');
      if (av) applyAvatar(av, userObj);
      return existing;
    }
    existing = chatContainer.querySelector(`.chat-item[data-user-id="${cleanId}"]`);
    if (existing) {
      const av = existing.querySelector('.chat-avatar');
      if (av) applyAvatar(av, userObj);
      return existing;
    }
    existing = Array.from(chatContainer.querySelectorAll('.chat-item')).find(it => (it.querySelector('.chat-name')?.textContent || '').trim() === name);
    if (existing) return existing;

    const template = chatContainer.querySelector('.chat-item:not(.hide-group)');
    if (!template) return null;
    const div = template.cloneNode(true);
    div.classList.remove('active', 'unread', 'blocked-item', 'hide-group');
    div.dataset.type = 'chat';
    div.dataset.chat = cleanUser;
    div.dataset.userId = cleanId;
    div.dataset.username = cleanUser;
    div.dataset.hasImage = userObj.hasImage ? 'true' : 'false';
    const avatar = div.querySelector('.chat-avatar');
    if (avatar) applyAvatar(avatar, userObj);
    const nameEl = div.querySelector('.chat-name');
    if (nameEl) nameEl.textContent = name;
    const dateEl = div.querySelector('.chat-date');
    if (dateEl) dateEl.textContent = 'now';
    const lastEl = div.querySelector('.chat-last-message');
    if (lastEl) { lastEl.textContent = 'Say hi 👋'; lastEl.classList.remove('deleted-preview', 'is-draft'); }
    const unreadEl = div.querySelector('.chat-unread');
    if (unreadEl) unreadEl.remove();
    const blockedTag = div.querySelector('.chat-blocked-tag');
    if (blockedTag) blockedTag.hidden = true;
    chatContainer.prepend(div);
    return div;
  }

  function openChatItem(item) {
    if (!item) return;
    const username = item.dataset.username || '';
    const name = item.querySelector('.chat-name')?.textContent || '';
    const known = getAllKnownUsers().find(u => u.username === username);
    const userObj = known || { name, username, pic: null, hasImage: false };
    const headerAva = document.querySelector('#chatHeaderAvatar, .chat-header-avatar, [data-chat-header-avatar], .profile-headerchatBackground .chat-avatar');
    if (headerAva) applyAvatar(headerAva, userObj);
    if (window.openChat) { window.openChat(item); return; }
    document.querySelector('.chat-load-list')?.classList.add('mobile-hide');
    document.querySelector('.chat-right-wrap')?.classList.add('open');
    document.body.classList.add('chat-open');
    const headerName = document.querySelector('#chatHeaderName');
    if (headerName) headerName.textContent = name;
  }

  function startNewChat(name, id, username) {
    const item = createChatItem(name, id, username);
    if (!item) { showToast('Could not create chat'); return; }
    closeAllNewChat();
    setTimeout(() => openChatItem(item), 80);
  }
  window.nkStartNewChat = startNewChat;

  /* ------------------------------------------------------------
     16. SEARCH AS YOU TYPE
     @ alone = NOTHING. @j = ONLY startsWith j.
     Typing = Recents HIDE, Search SHOW. Clear = Recents SHOW.
  ------------------------------------------------------------ */
  let searchTimer = null;

  function onSearchInput(value) {
    const q = (value || '').trim();
    if (isPopupOpen()) hidePopup();
    const recents = getRecentsList();

    if (!q) {
      // Clear input -> Search hide, Recents show
      hideResultsBox();
      if (recents) {
        recents.hidden = false;
        recents.classList.remove('hidden');
        recents.querySelectorAll('.nk-recent-row').forEach(r => { r.style.display = ''; r.classList.remove('search-match'); });
      }
      return;
    }

    if (!q.startsWith('@')) {
      // Name search, not @ - hide search results, filter Recents by name
      hideResultsBox();
      if (recents) {
        recents.hidden = false;
        recents.classList.remove('hidden');
        recents.querySelectorAll('.nk-recent-row').forEach(row => {
          const name = row.querySelector('.nk-recent-name')?.textContent.toLowerCase() || '';
          row.style.display = (!q || name.includes(q.toLowerCase())) ? '' : 'none';
          row.classList.remove('search-match');
        });
      }
      return;
    }

    // @ search
    const term = q.replace('@', '').toLowerCase();
    if (!term) {
      // @ alone = NOTHING - Show Recents again, no search list
      hideResultsBox();
      if (recents) {
        recents.hidden = false;
        recents.classList.remove('hidden');
        recents.querySelectorAll('.nk-recent-row').forEach(r => { r.style.display = ''; });
      }
      return;
    }

    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const all = getAllKnownUsers();
      // ONLY startsWith, not includes. @j -> only j...
      const matched = all.filter(u => u.usernameOn && u.username.toLowerCase().startsWith(term));
      // Typing @ -> Recents HIDE, Search / People you may know SHOW
      if (recents) { recents.hidden = true; recents.classList.add('hidden'); }
      renderSearchResults(matched);
    }, 120);
  }

  function handleSearchEnter() {
    if (lastSearchResults.length === 1) {
      const user = lastSearchResults[0];
      hideResultsBox();
      if (!user.idOn) startNewChat(user.name, user.id, user.username);
      else openNewIdForUser({ username: user.username, name: user.name, id: user.id, pic: user.pic, hasImage: user.hasImage });
      return;
    }
  }

  /* ------------------------------------------------------------
     17. NEW ID - Continue
  ------------------------------------------------------------ */
  async function submitNewId() {
    if (isSubmitting) return;
    const { first, last, idEl } = getNewIdInputs();
    const idVal = (idEl?.value || '').trim();
    if (!idVal) { showPopup('Please enter ID', 'Please enter 6 digit ID', 'new-id-error'); return; }
    if (idVal.length !== 6 || !/^\d+$/.test(idVal)) { showPopup('Invalid ID', 'ID must be 6 numbers only', 'new-id-error'); return; }

    // If we already found this user, and ID matches - start chat
    if (pendingFoundUser && pendingFoundUser.id === idVal) {
      const firstVal = first?.value.trim() || '';
      const lastVal = last?.value.trim() || '';
      const finalName = `${firstVal} ${lastVal}`.trim() || pendingFoundUser.name;
      isSubmitting = true;
      currentKonnektingName = finalName;
      showKonnekting(getKonnektingWrap());
      setTimeout(() => {
        hideKonnekting(getKonnektingWrap());
        isSubmitting = false;
        const user = pendingFoundUser;
        pendingFoundUser = null;
        if (first) first.value = '';
        if (last) last.value = '';
        if (idEl) idEl.value = '';
        startNewChat(finalName, user.id, user.username);
      }, 1200);
      return;
    }

    isSubmitting = true;
    currentKonnektingName = 'Checking ID...';
    showKonnekting(getKonnektingWrap());
    const found = await backendCheckId(idVal);
    hideKonnekting(getKonnektingWrap());
    isSubmitting = false;

    if (!found) {
      showPopup('Invalid ID', 'User does not exist. Please check ID and try again.', 'new-id-error');
      pendingFoundUser = null;
      return;
    }

    pendingFoundUser = found;
    showFoundPerson(found);
    showToast('Found: ' + found.name + ' - Tap Continue to start chat');
  }
  window.nkSubmitNewId = submitNewId;

  /* ------------------------------------------------------------
     18. NEW ID BACKGROUND - For Requires ID click
     This is the ONLY flow for Requires ID: Opens New ID bg, not Profile overlay.
  ------------------------------------------------------------ */
  function openNewIdForUser(user) {
    if (!user || !newIdOverlay) return;
    selectedProfileUser = user;
    pendingFoundUser = user;
    // Show name + @username + Requires ID inside New ID bg
    showFoundPerson(user);
    const headerTitle = document.getElementById('nkNewIdHeaderTitle') || document.getElementById('nkUserProfileHeaderTitle');
    if (headerTitle) headerTitle.textContent = `New @${user.username}`;
    // Clear ID input, user must type ID for this user
    const { idEl } = getNewIdInputs();
    if (idEl) idEl.value = '';
    // Hide New Chat, show New ID bg ONLY
    hideOverlay(newChatOverlay);
    hideResultsBox();
    if (profileOverlay) hideOverlay(profileOverlay);
    showOverlay(newIdOverlay);
    if (isMobile()) newIdOverlay.classList.add('mobile-full');
    else newIdOverlay.classList.add('desktop-side');
    lockBody();
    setTimeout(() => { const { idEl: id2 } = getNewIdInputs(); id2?.focus(); }, 150);
  }
  window.nkOpenProfileIdRequired = openNewIdForUser;
  window.nkOpenNewIdForUser = openNewIdForUser;

  /* ------------------------------------------------------------
     19. PROFILE ID - Kept for old calls, redirects to New ID bg
  ------------------------------------------------------------ */
  async function submitProfileId() {
    if (!selectedProfileUser) { showPopup('No user', 'Select user first', 'profile-id-error'); return; }
    const idEl = getProfileIdInput() || getNewIdInputs().idEl;
    const entered = (idEl?.value || '').trim();
    if (!entered) { showPopup('Please enter ID', 'Please enter 6 digit ID', 'profile-id-error'); return; }
    if (entered.length !== 6 || !/^\d+$/.test(entered)) { showPopup('Invalid ID', 'ID must be 6 numbers', 'profile-id-error'); return; }
    const found = await backendCheckId(entered);
    if (!found || found.username !== selectedProfileUser.username) {
      showPopup('Invalid ID', 'Wrong ID for @' + selectedProfileUser.username, 'profile-id-error');
      return;
    }
    currentKonnektingName = selectedProfileUser.name;
    showKonnekting(getProfileKonnektingWrap() || getKonnektingWrap());
    setTimeout(() => {
      hideKonnekting(getProfileKonnektingWrap() || getKonnektingWrap());
      const user = selectedProfileUser;
      selectedProfileUser = null;
      pendingFoundUser = null;
      startNewChat(user.name, user.id, user.username);
    }, 1200);
  }

  /* ------------------------------------------------------------
     20. RECENTS
  ------------------------------------------------------------ */
  function openChatFromRecent(row) {
    if (!row || isGroupEl(row)) return;
    const isBlocked = row.dataset.blocked === 'true' || row.classList.contains('blocked-row');
    if (isBlocked) {
      pendingRecentUser = { userId: row.dataset.userId, name: row.querySelector('.nk-recent-name')?.textContent?.trim() || '', row };
      if (window.openUnblockPopup) window.openUnblockPopup(pendingRecentUser.name);
      else showPopup('Blocked', 'Unblock to chat', 'unblock');
      return;
    }

    const name = row.querySelector('.nk-recent-name')?.textContent.trim();
    const username = name.toLowerCase().replace(/\s+/g, '_');
    const known = getAllKnownUsers().find(u => u.username === username || u.name === name);
    if (known && known.idOn && known.usernameOn) {
      // Recents Requires ID -> New ID bg ONLY
      openNewIdForUser({ username: known.username, name: known.name, id: known.id, pic: known.pic, hasImage: known.hasImage });
      return;
    }

    let found = null;
    chatContainer.querySelectorAll('.chat-item').forEach(item => {
      if ((item.querySelector('.chat-name')?.textContent || '').trim() === name) found = item;
    });
    closeAllNewChat();
    if (found) openChatItem(found);
    else if (name) startNewChat(name, row.dataset.userId || name, name.toLowerCase().replace(/\s+/g, '_'));
  }

  function bindRecentRow(row) {
    if (row.dataset.ncBound) return;
    row.dataset.ncBound = '1';
    row.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openChatFromRecent(row);
    });
  }
  const recents0 = getRecentsList();
  if (recents0) recents0.querySelectorAll('.nk-recent-row').forEach(bindRecentRow);
  window.openChatFromRecent = openChatFromRecent;

  // Unblock confirm
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-confirm-unblock]');
    if (!b) return;
    if (!pendingRecentUser) return;
    const { userId, row } = pendingRecentUser;
    pendingRecentUser = null;
    if (row) {
      row.dataset.blocked = 'false';
      row.classList.remove('blocked-row');
      const tag = row.querySelector('.nk-recent-blocked');
      if (tag) tag.hidden = true;
    }
    const item = userId ? document.querySelector(`.chat-item[data-user-id="${userId}"]`) : null;
    if (item) {
      item.dataset.blocked = 'false';
      item.classList.remove('blocked-item');
      const tag = item.querySelector('.chat-blocked-tag');
      if (tag) tag.hidden = true;
    }
    setTimeout(() => {
      closeAllNewChat();
      if (item) openChatItem(item);
      else if (row) openChatFromRecent(row);
    }, 150);
  });

  /* ------------------------------------------------------------
     21. SYNC RECENTS
  ------------------------------------------------------------ */
  function syncRecentsFromList() {
    const recents = getRecentsList();
    if (!recents) return;
    recents.querySelectorAll('.nk-recent-row').forEach(row => {
      const uid = row.dataset.userId;
      const item = uid ? document.querySelector(`.chat-item[data-user-id="${uid}"]`) : null;
      if (item) {
        const blocked = item.dataset.blocked === 'true' || item.classList.contains('blocked-item');
        row.dataset.blocked = blocked ? 'true' : 'false';
        row.classList.toggle('blocked-row', blocked);
        const tag = row.querySelector('.nk-recent-blocked');
        if (tag) tag.hidden = !blocked;
      }
      const ava = row.querySelector('.nk-recent-ava');
      const nm = row.querySelector('.nk-recent-name')?.textContent?.trim() || '';
      const img = ava?.querySelector('img');
      if (ava && !img) {
        const username = nm.toLowerCase().replace(/\s+/g, '_');
        const known = getAllKnownUsers().find(u => u.username === username);
        if (known) applyAvatar(ava, known);
        else ava.style.background = getGradientFor(username, nm);
      }
    });
  }
  window.syncRecentsFromList = syncRecentsFromList;

  /* ------------------------------------------------------------
     22. CONTINUE / PROFILE NEXT DETECTION
  ------------------------------------------------------------ */
  function isContinueButton(el) {
    if (!el) return false;
    const txt = (el.textContent || '').trim().toLowerCase();
    const id = (el.id || '').toLowerCase();
    // FIX: Real HTML IDs first
    if (id === 'nknewidconfirmbtn' || id === 'nknewidmark' || id === 'nknewidcontinue' || id === 'nknewidsubmit') return true;
    if (el.dataset && el.dataset.submitNewId !== undefined) return true;
    if (newIdOverlay && newIdOverlay.contains(el) && /^(continue|konnekt|next|start chat|create)$/i.test(txt)) return true;
    return false;
  }

  function isProfileNextButton(el) {
    if (!el) return false;
    if (el.id === 'nkProfileNextBtn') return true;
    if (profileOverlay && profileOverlay.contains(el) && /^(continue|next|konnekt)$/i.test((el.textContent || '').trim())) return true;
    return false;
  }

  function findClickable(e) { return e.target.closest('button, [role="button"], a, div, span'); }

  /* ------------------------------------------------------------
     23. CLICKS - All New Chat clicks in one place
  ------------------------------------------------------------ */
  document.addEventListener('click', (e) => {
    // Open New Chat
    if (e.target.closest('#openNewChatBtn, [data-open-new-chat], #emptyStartChatBtnMobile, #emptyStartChatBtn')) {
      e.preventDefault(); e.stopPropagation();
      openNewChat();
      return;
    }

    // Close New Chat
    if (e.target.closest('#nkNewChatClose, #nkNewChatBackDesktop, [data-close-new-chat]')) {
      e.preventDefault(); e.stopPropagation();
      hideOverlay(newChatOverlay);
      hidePopup();
      hideResultsBox();
      applySidebarForNewChat(false);
      unlockBody();
      return;
    }

    // New ID Row - Open New ID bg empty
    const newIdRow = e.target.closest('#nkNewIdRow, [data-open-new-id]');
    if (newIdRow) {
      e.preventDefault(); e.stopPropagation();
      if (!newIdOverlay) return;
      pendingFoundUser = null;
      selectedProfileUser = null;
      hideResultsBox();
      const { first, last, idEl } = getNewIdInputs();
      if (first) first.value = '';
      if (last) last.value = '';
      if (idEl) idEl.value = '';
      const foundWrap = document.getElementById('nkFoundWrap');
      if (foundWrap) { foundWrap.hidden = true; foundWrap.classList.add('hidden'); }
      showOverlay(newIdOverlay);
      if (isMobile()) newIdOverlay.classList.add('mobile-full');
      else newIdOverlay.classList.add('desktop-side');
      lockBody();
      setTimeout(() => { const { idEl: id2 } = getNewIdInputs(); id2?.focus(); }, 150);
      return;
    }

    // Back from New ID -> New Chat
    if (e.target.closest('#nkNewIdBack, [data-close-new-id]')) {
      e.preventDefault();
      hideOverlay(newIdOverlay);
      showOverlay(newChatOverlay);
      return;
    }

    // Continue button in New ID
    const clickable = findClickable(e);
    if (clickable && isContinueButton(clickable)) {
      e.preventDefault(); e.stopPropagation();
      submitNewId();
      return;
    }

    // Profile back / close
    if (e.target.closest('#nkUserProfileBack')) {
      hideOverlay(profileOverlay);
      showOverlay(newChatOverlay);
      return;
    }
    if (e.target.closest('#nkUserProfileClose')) {
      closeAllNewChat();
      return;
    }
    if (clickable && isProfileNextButton(clickable)) {
      e.preventDefault(); e.stopPropagation();
      submitProfileId();
      return;
    }

    // Popup buttons
    if (e.target.closest('#nkPopupBtn, #nkPopupCancelBtn, [data-popup-btn], [data-popup-cancel]')) {
      const mode = popupOverlay?.dataset.mode || '';
      if (mode === 'new-id-error' || mode === 'profile-id-error' || mode === 'unblock' || mode === 'new-id') {
        hidePopup();
        return;
      }
      return;
    }

    // Waitlist close
    if (e.target.closest('#waitlistCloseBtn, [data-close-waitlist]')) {
      hideKonnekting(getKonnektingWrap());
      hideKonnekting(getProfileKonnektingWrap());
      return;
    }

    // Global username row
    const globalRow = e.target.closest('[data-global-username]');
    if (globalRow) {
      e.preventDefault(); e.stopPropagation();
      const username = globalRow.dataset.globalUsername;
      const name = globalRow.querySelector('.nk-row-title')?.textContent.trim() || username;
      const requiresId = globalRow.dataset.requiresId === 'true';
      const userId = globalRow.dataset.userId || '';
      if (requiresId) openNewIdForUser({ username, name, id: userId });
      else {
        currentKonnektingName = name;
        showKonnekting(getKonnektingWrap());
        setTimeout(() => { hideKonnekting(getKonnektingWrap()); startNewChat(name, userId || ('@' + username), username); }, 1000);
      }
      return;
    }

    // New Group - V1 hidden, do nothing
    if (e.target.closest('#nkNewGroupRow')) { e.preventDefault(); return; }
  });

  /* ------------------------------------------------------------
     24. INPUTS + ENTER
  ------------------------------------------------------------ */
  document.addEventListener('input', (e) => {
    const target = e.target;
    if (!target || target.tagName !== 'INPUT') return;
    if (newChatOverlay.contains(target) && !(newIdOverlay && newIdOverlay.contains(target)) && !(profileOverlay && profileOverlay.contains(target))) {
      onSearchInput(target.value);
      return;
    }
    if (isIdInput(target)) {
      target.value = target.value.replace(/\D/g, '').slice(0, 6);
      if (pendingFoundUser) pendingFoundUser = null;
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const target = e.target;
    if (newChatOverlay.contains(target) && !(newIdOverlay && newIdOverlay.contains(target))) {
      e.preventDefault();
      handleSearchEnter();
      return;
    }
    if (newIdOverlay && newIdOverlay.contains(target)) { e.preventDefault(); submitNewId(); return; }
    if (profileOverlay && profileOverlay.contains(target)) { e.preventDefault(); submitProfileId(); return; }
  });

  /* ------------------------------------------------------------
     25. OVERLAY BACKDROP CLICKS
  ------------------------------------------------------------ */
  newChatOverlay.addEventListener('click', (e) => {
    if (e.target === newChatOverlay) { hideOverlay(newChatOverlay); hidePopup(); hideResultsBox(); applySidebarForNewChat(false); unlockBody(); }
  });
  if (newIdOverlay) newIdOverlay.addEventListener('click', (e) => {
    if (e.target === newIdOverlay) { hideOverlay(newIdOverlay); showOverlay(newChatOverlay); }
  });
  if (profileOverlay) profileOverlay.addEventListener('click', (e) => {
    if (e.target === profileOverlay) { hideOverlay(profileOverlay); showOverlay(newChatOverlay); }
  });
  if (popupOverlay) popupOverlay.addEventListener('click', (e) => {
    if (e.target === popupOverlay) { hidePopup(); }
  });

  window.openAddMember = function () { return; };
  refreshIcons();
  console.log('NK NEW CHAT JS - @ ALONE NOTHING - @j ONLY j - RECENTS HIDE - NEW ID BG ONLY - FIXED');
})();