// ==========================
// konnekt-main.js - MAIN + REACTION + CONTACT + GROUP - CLEAN - NO CUT
// Load: Main JS -> New Chat JS -> Call JS
// FIX: Delete scope, Sticker vs Emoji, Hold, Call Pill, Gallery Send, Voice, Select
// FIX: All pops use hidden + .show, Lucide re-run
// ==========================
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

// ---------- ELEMENTS ----------
const chatLoadList = $('#chatLoadList');
const chatRightWrap = $('#chatRightWrap');
const chatBg = $('#chatBackground');
const chatContainer = $('#chatContainer');
const chatMessages = $('#chatMessages');
const chatEmptyState = $('#chatEmptyState');
const chatEmptyMobile = $('#chatEmptyStateMobile');
const searchInput = $('#searchChatInput');
const titleEl = $('#chatListTitle');
const midChatsText = $('#midChatsText');
const backBtn = $('#closeChatBtn') || $('.arrow-icon');
const tabs = $$('.tab-btn');
const msgInput = $('#msgInput');
const micBtn = $('#micSendBtn');
const chatInputBar = $('#chatInputBar');
const floatingDate = $('#floatingDate');
const scrollBtn = $('#scrollDownBtn');
const replyPreview = $('#replyPreview');
const poppedContainer = $('#poppedMessageContainer');
const poppedClone = $('#poppedClone');
const focusOverlay = $('#messageFocusOverlay');
const emojiReactBar = $('#emojiReactBar');
const emojiPickerPanel = $('#emojiPickerPanel');
const emojiPickerGrid = $('#emojiPickerGrid');
const reactionPopup = $('#reactionActionPopup');
const deleteBar = $('#deleteActionBar');
const deleteCountEl = $('#deleteSelectedCount');
const selectedPill = $('#selectedPill');
const selectedCount = $('#selectedCount');
const headerCancelBtn = $('#headerCancelBtn');
const toastEl = $('#toast');
const iosNotify = $('#iosNotifyPreview');
const moodFloat = $('#moodFloat');
const stickerPanel = $('#stickerBorderPanel');
const stickerSelectMode = $('#chatStickerSelectMode');

const IMG = 'konnekt-10-img.png';
const avatarGradients = ["linear-gradient(135deg,#FF6B6B,#EE5A24)","linear-gradient(135deg,#70A1FF,#1E90FF)","linear-gradient(135deg,#7BED9F,#2ED573)","linear-gradient(135deg,#FFA502,#FF7F50)","linear-gradient(135deg,#A29BFE,#6C5CE7)","linear-gradient(135deg,#7ED6DF,#0984E3)","linear-gradient(135deg,#FD79A8,#E84393)","linear-gradient(135deg,#55EFC4,#00B894)"];

let currentChat = null, selectedIds = new Set(), currentHoldRow = null, currentReactionRow = null, longPressTimer = null, isHolding = false, floatingTimeout = null, moodTimer = null, moodHideTimer = null, moodIndex = 0, moodCardOpen = false, hasSeenList = localStorage.getItem('konnekt_has_chats') === '1', currentMemberRow = null, currentMemberName = '', currentContactName = 'Faith Mike', currentContactHandle = '@fath_mike', pendingDeleteIsGroup = false, pendingPreviewFile = null;

// ---------- HELPERS ----------
function refreshIcons(){ if(window.lucide) lucide.createIcons(); }
function showToast(text){ if(!toastEl) return; const s = toastEl.querySelector('span'); if(s) s.textContent = text; toastEl.classList.add('show'); setTimeout(()=>toastEl.classList.remove('show'), 2200); }
function isMobile(){ return window.innerWidth <= 768; }
function nkShow(el){ if(!el) return; el.hidden = false; el.classList.remove('hidden'); el.classList.add('show'); el.style.display = ''; el.style.visibility = 'visible'; el.style.opacity = '1'; el.style.pointerEvents = 'auto'; }
function nkHide(el){ if(!el) return; el.hidden = true; el.classList.add('hidden'); el.classList.remove('show'); }
function nkHideAllInfo(){ $$('#contactInfoBg,#editContactBg,#addToGroupsBg,#groupInfoBg,#groupQrBg,#groupEditBg,#groupEditPhotoBg,#groupEditAboutBg,#reportGroupBg,#fullPicPreview').forEach(nkHide); }

// ---------- REAL POPUPS - hidden attr, NOT .hidden class only ----------
function nkShowPopup(id){ const el = $(id); if(!el) return; el.hidden = false; el.classList.remove('hidden'); el.classList.add('show'); el.style.display = ''; el.style.visibility = 'visible'; el.style.pointerEvents = 'auto'; refreshIcons(); }
function nkHidePopup(id){ const el = $(id); if(!el) return; el.hidden = true; el.classList.add('hidden'); el.classList.remove('show'); }
function nkHideAllPopups(){ $$('.nk-popup-overlay').forEach(el => { el.hidden = true; el.classList.remove('show'); }); }
function nkIsGroup(){ return !!chatBg?.classList.contains('is-group'); }
function nkGetIsAdmin(){ const meRow = $('.group-member-row[data-user-id="me"]'); if(meRow){ const role = (meRow.querySelector('.group-member-role')?.textContent || '').toLowerCase(); return role.includes('admin'); } return true; }
window.nkIsAdmin = nkGetIsAdmin;
function nkCurrentHandle(){ const item = $('.chat-item.active'); if(item && item.dataset.username) return '@' + item.dataset.username; const n = $('#contactUsername')?.textContent?.trim(); if(n) return n.startsWith('@') ? n : '@' + n.replace(/\s+/g,'_').toLowerCase(); return currentContactHandle; }
function nkCurrentName(){ return $('#chatHeaderName')?.textContent || currentContactName; }
function nkAvatarFromItem(item){ if(!item) return { hasImage:false, src:'', initials:'JD', bg:'#2a2a2a' }; const av = item.querySelector('.chat-avatar'); const name = item.querySelector('.chat-name')?.textContent || item.dataset.name || 'User'; const parts = name.trim().split(/\s+/); const initials = (parts.length === 1 ? parts[0][0] : parts[0][0] + parts[parts.length-1][0]).toUpperCase().slice(0,2); const img = av?.querySelector('img'); const hasImage = !!(av?.classList.contains('has-image') && img?.src); let bg = av?.style.background || av?.dataset.bg || '#2a2a2a'; if(av && getComputedStyle(av).backgroundImage !== 'none' && !hasImage) bg = getComputedStyle(av).backgroundImage; return { hasImage, src: img?.src || '', initials, bg, name }; }
function nkApplyAvatarTo(el, data){ if(!el) return; el.style.setProperty('--ava-bg', data.bg); el.style.background = data.bg; el.classList.toggle('has-image', data.hasImage); let img = el.querySelector('img'); if(data.hasImage){ if(!img){ img = document.createElement('img'); el.appendChild(img); } img.src = data.src; img.style.display = 'block'; } else if(img){ img.style.display = 'none'; } let sp = el.querySelector('.avatar-initials, .contact-round-initials, .profile-text'); if(sp) sp.textContent = data.initials; }
function nkIsMediaRow(row){ return !!row?.querySelector('.image-bubble, .video-bubble'); }
function nkIsStickerRow(row){ return !!row?.querySelector('.sticker-bubble'); }
function nkOpenMediaPreview(row){ const img = row.querySelector('.image-bubble img, .img-wrap img'); const vid = row.querySelector('.video-bubble video, .video-wrap video'); const ov = $('#imagePreviewOverlay'); const vOv = $('#videoFullOverlay'); if(img && ov){ const pi = $('#previewImage'); if(pi){ pi.src = img.src; pi.style.display = 'block'; } const pv = $('#previewVideo'); if(pv) pv.style.display = 'none'; ov.classList.add('show'); return; } if(vid && vOv){ const pv = $('#videoFullPlayer'); if(pv) pv.src = vid.src; vOv.classList.add('show'); return; } }
window.nkIsMediaRow = nkIsMediaRow; window.nkIsStickerRow = nkIsStickerRow; window.nkOpenMediaPreview = nkOpenMediaPreview; window.nkAvatarFromItem = nkAvatarFromItem; window.nkApplyAvatarTo = nkApplyAvatarTo; window.showToast = showToast; window.isMobile = isMobile; window.nkShowPopup = nkShowPopup; window.nkHidePopup = nkHidePopup;

// ---------- DRAFT - Gray ----------
let drafts = {}; try{ drafts = JSON.parse(localStorage.getItem('konnekt_drafts') || '{}') || {}; }catch(e){ drafts = {}; }
function saveDrafts(){ try{ localStorage.setItem('konnekt_drafts', JSON.stringify(drafts)); }catch(e){} }
function saveCurrentDraft(){ if(!currentChat) return; const v = msgInput ? msgInput.value : ''; if(v.trim()) drafts[currentChat] = v; else delete drafts[currentChat]; saveDrafts(); updateDraftInList(currentChat); }
function updateDraftInList(chatId){ const item = $(`.chat-item[data-chat="${chatId}"]`); if(!item) return; const lastEl = item.querySelector('.chat-last-message'); if(!lastEl) return; const d = drafts[chatId]; if(d){ item.classList.add('has-draft'); lastEl.classList.add('is-draft'); lastEl.textContent = 'Draft: ' + (d.length > 40 ? d.slice(0,40) + '...' : d); } else { item.classList.remove('has-draft'); lastEl.classList.remove('is-draft'); } }
function restoreDraft(chatId){ const d = drafts[chatId] || ''; if(msgInput){ msgInput.value = d; msgInput.classList.toggle('has-draft', !!d.trim()); autoGrow(); } }
function clearDraft(chatId){ delete drafts[chatId]; saveDrafts(); updateDraftInList(chatId); }
Object.keys(drafts).forEach(updateDraftInList);
window.saveCurrentDraft = saveCurrentDraft; window.clearDraft = clearDraft; window.restoreDraft = restoreDraft;

// ---------- 1. AVATAR - From chat list, NOT blue ----------
$$('.chat-avatar').forEach(el => { if(el.classList.contains('has-image')) return; const name = (el.dataset.name || el.closest('.chat-item')?.querySelector('.chat-name')?.textContent || 'User').trim(); const parts = name.split(/\s+/); let initials = parts.length === 1 ? parts[0][0] : parts[0][0] + parts[parts.length-1][0]; const span = el.querySelector('.avatar-initials') || document.createElement('span'); span.className = 'avatar-initials'; span.textContent = initials.toUpperCase().slice(0,2); if(!el.querySelector('.avatar-initials')) el.appendChild(span); let h = 0; for(let i = 0; i < name.length; i++) h += name.charCodeAt(i); el.style.background = avatarGradients[h % avatarGradients.length]; el.style.setProperty('--ava-bg', avatarGradients[h % avatarGradients.length]); });
$$('img').forEach(img => { if(img.src.includes('pravatar') || img.src.includes('konnekt.jfif') || img.src.includes('knnockt')) img.src = IMG; });

// ---------- 2. TOP BAR ----------
function applyTopBar(){ if(midChatsText) midChatsText.style.display = isMobile() ? 'flex' : 'none'; }
window.addEventListener('resize', applyTopBar); applyTopBar();

// ---------- 3. EMPTY STATE ----------
function applyEmptyState(){ const isFirst = !hasSeenList; if(chatEmptyMobile) chatEmptyMobile.classList.toggle('show', isFirst && isMobile()); if(chatContainer) chatContainer.style.display = (isFirst && isMobile()) ? 'none' : 'flex'; if(chatLoadList) chatLoadList.classList.toggle('is-empty-mobile', isFirst && isMobile()); }
applyEmptyState();
$$('#emptyStartChatBtnMobile, #emptyStartChatBtn, #openNewChatBtn, #startChatBtn').forEach(b => b?.addEventListener('click', () => { if(window.openNewChat) window.openNewChat(); else { const o = $('#nkNewChatOverlay'); if(o){ o.hidden = false; o.classList.add('open'); } } }));

// ---------- 4. SEARCH + TABS ----------
function applyFilters(){ const q = (searchInput?.value || '').toLowerCase().trim(); const active = $('.tab-btn.active')?.dataset.tab || 'all'; $$('.chat-item', chatContainer).forEach(item => { const name = item.querySelector('.chat-name')?.textContent.toLowerCase() || ''; const type = item.dataset.type; const matchSearch = !q || name.includes(q); const matchTab = active === 'all' || (active === 'chats' && type === 'chat') || (active === 'groups' && type === 'group'); item.classList.toggle('hidden-by-search', !matchSearch); item.classList.toggle('hidden-by-tab', !matchTab); }); if(titleEl) titleEl.textContent = active === 'all' ? 'All Chats' : active === 'chats' ? 'Chats' : 'Groups'; }
searchInput?.addEventListener('input', applyFilters);
tabs.forEach(btn => btn.addEventListener('click', () => { if(btn.dataset.tab === 'random') return; tabs.forEach(b => b.classList.remove('active')); btn.classList.add('active'); applyFilters(); }));
applyFilters(); window.applyFilters = applyFilters;

// ---------- 5. OPEN / CLOSE CHAT ----------
function openChat(item){ if(!item) return; if(item.dataset.blocked === 'true' || item.classList.contains('blocked-item')){ nkShowPopup('#unblockPopup'); const h = '@' + (item.dataset.username || 'user'); const un = $('#unblockPopupName'); if(un) un.textContent = h; return; } if(currentChat) saveCurrentDraft(); currentChat = item.dataset.chat || item.dataset.username || 'joshua'; localStorage.setItem('konnekt_has_chats', '1'); hasSeenList = true; applyEmptyState(); $$('.chat-item').forEach(i => i.classList.remove('active')); item.classList.add('active'); const name = item.querySelector('.chat-name')?.textContent || 'Joshua dayo'; currentContactName = name; currentContactHandle = '@' + (item.dataset.username || name.replace(/\s+/g,'_').toLowerCase()); const headerName = $('#chatHeaderName'); if(headerName) headerName.textContent = name; const isGroup = item.dataset.type === 'group'; chatBg?.classList.toggle('is-group', isGroup); const statusEl = $('#chatHeaderStatus'); if(statusEl){ if(isGroup){ statusEl.textContent = '12 members • 3 online'; statusEl.classList.add('group-status'); } else { statusEl.textContent = 'Online'; statusEl.classList.remove('group-status'); } } const avData = nkAvatarFromItem(item); const profBorder = $('.profile-border', chatBg); if(profBorder){ profBorder.classList.toggle('group-avatar', isGroup); nkApplyAvatarTo(profBorder, avData); } const contactProf = $('#contactInfoBg .contact-round-profile'); if(contactProf) nkApplyAvatarTo(contactProf, avData); if(chatEmptyState) chatEmptyState.hidden = true; if(chatBg) chatBg.hidden = false; if(chatRightWrap){ chatRightWrap.classList.add('open'); chatRightWrap.style.display = 'flex'; chatRightWrap.style.visibility = 'visible'; chatRightWrap.style.pointerEvents = 'auto'; } document.body.classList.add('chat-open'); if(isMobile() && chatLoadList) chatLoadList.classList.add('mobile-hide'); nkHideAllInfo(); closeStickerAndEmoji(); syncBlockUI(); restoreDraft(currentChat); applyGroupTabs(); requestAnimationFrame(()=>{ if(chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight; }); showTyping(); refreshIcons(); }
$$('.chat-item').forEach(item => item.addEventListener('click', () => openChat(item)));
function closeChat(){ if(currentChat) saveCurrentDraft(); document.body.classList.remove('chat-open'); if(isMobile()){ chatRightWrap?.classList.remove('open'); if(chatRightWrap) chatRightWrap.style.display = 'none'; chatLoadList?.classList.remove('mobile-hide'); if(chatLoadList){ chatLoadList.style.visibility = 'visible'; chatLoadList.style.pointerEvents = 'auto'; chatLoadList.style.transform = 'translateX(0)'; } } else { if(chatBg) chatBg.hidden = true; if(chatEmptyState) chatEmptyState.hidden = false; if(chatRightWrap){ chatRightWrap.classList.remove('open'); chatRightWrap.style.display = 'flex'; } } exitSelectMode(); closeStickerAndEmoji(); nkHideAllInfo(); nkHideAllPopups(); }
window.closeChat = closeChat; window.openChat = openChat; backBtn?.addEventListener('click', closeChat);

// ---------- BLOCK UI SYNC ----------
function syncBlockUI(){ const item = $('.chat-item.active'); const blocked = !!(item?.dataset.blocked === 'true' || item?.classList.contains('blocked-item')); chatBg?.classList.toggle('is-blocked', blocked); const bt = $('#blockedTakeover'); if(bt) bt.hidden = !blocked; if(chatInputBar) chatInputBar.style.display = blocked ? 'none' : 'flex'; const bn = $('#blockedName'); if(bn) bn.textContent = nkCurrentName(); const lbl = $('#contactBlockLabel'); if(lbl) lbl.textContent = (blocked ? 'Unblock ' : 'Block ') + nkCurrentHandle(); const cba = $('#contactBlockedActions'); if(cba) cba.hidden = !blocked; const ub = $('#contactUnblockBtn'); if(ub) ub.textContent = 'Unblock ' + nkCurrentHandle(); const db = $('#contactDeleteAfterBlockBtn'); if(db) db.textContent = 'Delete Chat'; }
window.syncBlockUI = syncBlockUI;

// ---------- 6. iOS NOTIFY ----------
iosNotify?.addEventListener('click', () => { const user = iosNotify.dataset.notifyUser || 'alex'; const item = $(`.chat-item[data-chat="${user}"]`) || $$('.chat-item')[1]; openChat(item); setTimeout(()=>{ msgInput?.focus(); }, 250); iosNotify.classList.add('hide'); setTimeout(()=>iosNotify.classList.remove('hide'), 300); });

// ---------- 7. MOOD ----------
const moodStates = [{ state:'playing', hasCard:true, title:'Asiwaju', artist:'Ruger', sub:'Playing now • Spotify' },{ state:'recent', hasCard:true, title:'Chilling', artist:'Last vibe', sub:'Played 2 hours ago' },{ state:'typed', hasCard:false, title:'', artist:'', sub:'' }];
function renderMood(i){ const pills = $$('.mood-pill-mini', moodFloat); if(!pills.length) return; pills.forEach((p, idx) => { p.classList.toggle('active', idx === i); p.style.display = idx === i ? 'flex' : 'none'; }); const d = moodStates[i]; if($('#moodCardTitle')) $('#moodCardTitle').textContent = d.title; if($('#moodCardArtist')) $('#moodCardArtist').textContent = d.artist; if($('#moodCardTime')) $('#moodCardTime').textContent = d.sub; if(moodFloat){ moodFloat.style.height = '28px'; moodFloat.style.minHeight = '28px'; moodFloat.style.maxHeight = '28px'; } refreshIcons(); }
function startMoodCycle(){ if(!moodFloat) return; renderMood(0); moodIndex = 0; moodTimer = setInterval(()=>{ if(moodCardOpen) return; moodIndex++; if(moodIndex >= moodStates.length){ moodFloat.style.opacity = '0'; moodFloat.style.pointerEvents = 'none'; moodHideTimer = setTimeout(()=>{ moodIndex = 0; moodFloat.style.opacity = '1'; moodFloat.style.pointerEvents = 'auto'; renderMood(0); }, 1000); moodIndex = moodStates.length - 1; } else renderMood(moodIndex); }, 3000); }
moodFloat?.addEventListener('click', e => { e.stopPropagation(); const active = $('.mood-pill-mini.active', moodFloat); if(!active) return; if(active.dataset.state === 'typed') return; moodCardOpen = !moodFloat.classList.contains('open'); moodFloat.classList.toggle('open', moodCardOpen); if(moodCardOpen) setTimeout(()=>{ moodFloat.classList.remove('open'); moodCardOpen = false; }, 3000); });
document.addEventListener('click', e => { if(moodFloat && !moodFloat.contains(e.target)){ moodFloat.classList.remove('open'); moodCardOpen = false; } });
startMoodCycle(); window.moodPill = { showState: renderMood, states: moodStates };

// ---------- 8. INPUT ----------
function autoGrow(){ if(!msgInput) return; msgInput.style.height = 'auto'; const h = Math.min(msgInput.scrollHeight, 100); msgInput.style.height = h + 'px'; if(chatInputBar) chatInputBar.style.minHeight = (62 + Math.max(0, h - 22)) + 'px'; micBtn?.classList.toggle('sending', msgInput.value.trim().length > 0); }
window.autoGrow = autoGrow;
msgInput?.addEventListener('input', () => { msgInput.classList.toggle('has-draft', !!msgInput.value.trim()); saveCurrentDraft(); autoGrow(); });
msgInput?.addEventListener('focus', autoGrow);
msgInput?.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); if(msgInput.value.trim()){ addMessage(msgInput.value.trim(), 'sender'); window.resetInputBar(); } } });
window.resetInputBar = () => { if(!msgInput) return; msgInput.value = ''; msgInput.classList.remove('has-draft'); msgInput.style.height = 'auto'; micBtn?.classList.remove('sending'); if(currentChat) clearDraft(currentChat); };
micBtn?.addEventListener('click', () => { if(!msgInput || !msgInput.value.trim()) return; addMessage(msgInput.value.trim(), 'sender'); window.resetInputBar(); });
$('#draftClearBtn')?.addEventListener('click', () => { if(msgInput) msgInput.value = ''; window.resetInputBar(); });

// ---------- 9. ADD MESSAGE ----------
function addMessage(text, owner, opts = {}){ if(!chatMessages) return; const id = 'msg' + Date.now(); const row = document.createElement('div'); row.className = `msg-row ${owner}`; row.dataset.messageId = id; row.dataset.owner = owner; row.dataset.msgType = 'text'; const isGroup = chatBg?.classList.contains('is-group'); const avData = opts.avatarData || { initials: opts.avatar || 'A' }; const groupAva = (isGroup && owner === 'receiver') ? `<div class="group-msg-avatar"><span>${avData.initials || 'A'}</span></div>` : ''; const quote = opts.quote ? `<div class="quoted-msg"><span class="quoted-name">${opts.quote.name || 'You'}</span><span class="quoted-text">${opts.quote.text || ''}</span></div>` : ''; const isLong = text.length > 180; row.innerHTML = `${groupAva}<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble ${owner === 'sender' ? 'sender-bubble' : 'receiver-bubble'}">${quote}<p class="msg-text ${isLong ? 'long-text' : ''}"></p>${isLong ? '<button class="read-more-btn show" data-target="">Read More</button>' : ''}<span class="msg-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`; const txtEl = row.querySelector('.msg-text'); txtEl.id = 'msgText-' + id; txtEl.textContent = text; const rm = row.querySelector('.read-more-btn'); if(rm) rm.dataset.target = txtEl.id; chatMessages.appendChild(row); chatMessages.scrollTop = chatMessages.scrollHeight; bindRow(row); refreshIcons(); setTimeout(()=>setTick(row, 'single'), 800); setTimeout(()=>setTick(row, 'double-grey'), 1800); setTimeout(()=>setTick(row, 'double-blue'), 3200); return row; }
function setTick(row, type){ const meta = row.querySelector('.msg-meta'); if(!meta) return; let icon = meta.querySelector('.tick-icon'); if(!icon){ icon = document.createElement('i'); meta.appendChild(icon); } icon.className = 'tick-icon ' + (type === 'single' ? 'single' : type === 'double-grey' ? 'grey' : 'blue'); icon.setAttribute('data-lucide', type === 'single' ? 'check' : 'check-check'); refreshIcons(); }
window.addMessage = addMessage; window.setTick = setTick;

// ---------- 10. FLOATING DATE ----------
function initFloating(){ if(!chatMessages || !floatingDate) return; const sticky = $('#stickyDateDivider'); if(sticky) sticky.remove(); chatMessages.addEventListener('scroll', () => { const seps = $$('.date-sep', chatMessages); let cur = null; seps.forEach(sep => { const r = sep.getBoundingClientRect(); const cr = chatMessages.getBoundingClientRect(); if(r.top <= cr.top + 100) cur = sep.dataset.date; }); if(cur){ floatingDate.textContent = cur; floatingDate.classList.add('show'); clearTimeout(floatingTimeout); floatingTimeout = setTimeout(()=>floatingDate.classList.remove('show'), 1500); } }, { passive:true }); chatMessages.addEventListener('scroll', () => { const nearBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 120; if(scrollBtn){ scrollBtn.hidden = nearBottom; scrollBtn.classList.toggle('show', !nearBottom); } }, { passive:true }); }
initFloating(); scrollBtn?.addEventListener('click', () => { if(chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight; });

// ---------- 11. TYPING ----------
window.showTyping = () => { const isGroup = chatBg?.classList.contains('is-group'); const one = $('#typingIndicator'); const grp = $('#groupTypingIndicator'); if(isGroup){ if(one) one.style.display = 'none'; if(grp){ grp.style.display = 'flex'; grp.classList.add('show'); } } else { if(grp) grp.style.display = 'none'; if(one){ one.classList.add('show', 'always-show'); one.style.display = 'flex'; } } if(chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight; };
window.hideTyping = () => { const one = $('#typingIndicator'); const grp = $('#groupTypingIndicator'); if(one) one.style.display = 'none'; if(grp) grp.style.display = 'none'; };
setTimeout(()=>window.showTyping(), 300);

// ---------- 12. READ MORE ----------
document.addEventListener('click', e => { const btn = e.target.closest('.read-more-btn'); if(!btn) return; const target = document.getElementById(btn.dataset.target); if(!target) return; const exp = target.classList.toggle('expanded'); btn.textContent = exp ? 'Read Less' : 'Read More'; });

// ---------- 13. HOLD PILL - FIX: Media / Sticker NO hold ----------
function positionPill(row){ if(!poppedContainer || !row) return; const text = row.querySelector('p')?.innerText || ''; const isLong = text.length > 80 || row.offsetHeight > 130; poppedContainer.classList.toggle('long-msg', isLong); poppedContainer.classList.toggle('short-msg', !isLong); const isMedia = !!row.querySelector('img,video'); const copyBtn = $('[data-action="copy"]', poppedContainer); const saveBtn = $('[data-action="save"]', poppedContainer); if(copyBtn) copyBtn.hidden = isMedia; if(saveBtn) saveBtn.hidden = !isMedia; const favBtn = $('[data-action="favorite"]', poppedContainer); if(favBtn) favBtn.style.display = row.querySelector('.sticker-bubble') ? 'flex' : 'none'; }
function openHold(row){ if(nkIsMediaRow(row)) return; if(nkIsStickerRow(row)) return; if(row.classList.contains('no-actions') || row.classList.contains('call-row') || row.classList.contains('deleted-row')) return; currentHoldRow = row; positionPill(row); if(poppedClone && row.querySelector('.bubble')) poppedClone.innerHTML = row.querySelector('.bubble').outerHTML; if(emojiReactBar) emojiReactBar.classList.add('show'); poppedContainer?.classList.add('active'); focusOverlay?.classList.add('active'); chatBg?.classList.add('focus-mode'); refreshIcons(); }
function closeHold(){ poppedContainer?.classList.remove('active'); focusOverlay?.classList.remove('active'); chatBg?.classList.remove('focus-mode'); emojiReactBar?.classList.remove('show'); emojiPickerPanel?.classList.remove('show'); currentHoldRow = null; }
window.openHold = openHold; window.closeHold = closeHold;
focusOverlay?.addEventListener('click', closeHold);
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeHold(); });
function bindRow(row){ if(row.dataset.bound) return; row.dataset.bound = '1'; row.addEventListener('click', e => { if(e.target.closest('.msg-reaction-badge')) return; if(chatBg?.classList.contains('select-mode')){ toggleSelect(row); return; } if(nkIsMediaRow(row)){ nkOpenMediaPreview(row); return; } }); row.addEventListener('contextmenu', e => { if(row.classList.contains('no-actions') || row.classList.contains('call-row') || row.classList.contains('deleted-row')) return; if(nkIsMediaRow(row)) return; if(nkIsStickerRow(row)) return; e.preventDefault(); openHold(row); }); row.addEventListener('touchstart', e => { if(row.classList.contains('no-actions')) return; if(nkIsMediaRow(row)) return; if(nkIsStickerRow(row)) return; isHolding = true; longPressTimer = setTimeout(()=>{ if(isHolding) openHold(row); }, 480); }, { passive:true }); row.addEventListener('touchend', () => { isHolding = false; clearTimeout(longPressTimer); }, { passive:true }); row.addEventListener('touchmove', () => { isHolding = false; clearTimeout(longPressTimer); }, { passive:true }); const badge = row.querySelector('.msg-reaction-badge'); badge?.addEventListener('click', e => { e.stopPropagation(); currentReactionRow = row; window.nkCurrentReactionRow = row; if(reactionPopup) reactionPopup.classList.add('show'); }); }
$$('.msg-row').forEach(bindRow); window.positionPillSmart = positionPill; window.bindRow = bindRow;

// ---------- 14. REACTION + EMOJI PICKER - FIX: Only from Hold Pill + ----------
const EMOJIS = ['❤️','😂','😮','😢','🙏','🔥','👍','👎','😍','😡','🥺','👏','💯','😅','🤔','🎉','😭','🙌','😇','🤣','😘','😴','👀','💔','✨','🌹','👋','🤝','😎','🫡'];
function buildEmojiGrid(){ if(!emojiPickerGrid) return; emojiPickerGrid.innerHTML = ''; EMOJIS.forEach(em => { const b = document.createElement('button'); b.textContent = em; b.type = 'button'; b.addEventListener('click', () => { if(currentReactionRow) setReaction(currentReactionRow, em); else if(currentHoldRow) setReaction(currentHoldRow, em); emojiPickerPanel?.classList.remove('show'); closeHold(); }); emojiPickerGrid.appendChild(b); }); }
buildEmojiGrid();
function setReaction(row, emoji){ const badge = row.querySelector('.msg-reaction-badge'); if(!badge) return; badge.textContent = emoji; badge.classList.add('show'); badge.dataset.reaction = emoji; }
function removeReaction(row){ const badge = row.querySelector('.msg-reaction-badge'); if(!badge) return; badge.textContent = ''; badge.classList.remove('show'); delete badge.dataset.reaction; }
window.setReaction = setReaction; window.removeReaction = removeReaction;
$$('.emoji-react-bar button[data-emoji]').forEach(b => b.addEventListener('click', () => { if(currentHoldRow) setReaction(currentHoldRow, b.dataset.emoji); closeHold(); }));
// FIX: Hold Pill + = Emoji picker ONLY
$('#emojiPlusBtn')?.addEventListener('click', () => { emojiPickerPanel?.classList.add('show'); chatBg?.classList.add('emoji-open'); });
// FIX: Input emoji icon = Sticker panel ONLY, NOT emoji picker
$('#emojiStickerBtn')?.addEventListener('click', (e) => { e.stopPropagation(); emojiPickerPanel?.classList.remove('show'); chatBg?.classList.remove('emoji-open'); if(stickerPanel){ const willShow = !stickerPanel.classList.contains('show'); stickerPanel.classList.toggle('show', willShow); chatBg?.classList.toggle('sticker-open', willShow); } });
$('#emojiPickerClose')?.addEventListener('click', () => { emojiPickerPanel?.classList.remove('show'); chatBg?.classList.remove('emoji-open'); });
function closeStickerAndEmoji(){ if(stickerPanel) stickerPanel.classList.remove('show'); if(emojiPickerPanel) emojiPickerPanel.classList.remove('show'); chatBg?.classList.remove('sticker-open', 'emoji-open'); }
window.closeStickerAndEmoji = closeStickerAndEmoji;
$$('[data-reaction-action]').forEach(b => b.addEventListener('click', () => { const row = currentReactionRow || window.nkCurrentReactionRow; if(!row) return; if(b.dataset.reactionAction === 'remove') removeReaction(row); else emojiPickerPanel?.classList.add('show'); reactionPopup?.classList.remove('show'); }));
document.addEventListener('click', e => { if(reactionPopup && !reactionPopup.contains(e.target) && !e.target.closest('.msg-reaction-badge')) reactionPopup.classList.remove('show'); });

// ---------- 15. ACTION PILL ----------
$$('#messageActionPill button').forEach(btn => btn.addEventListener('click', () => { const act = btn.dataset.action; const row = currentHoldRow; if(!row) return; if(act === 'copy'){ const t = row.querySelector('.msg-text')?.innerText || ''; navigator.clipboard?.writeText(t); showToast('Copied'); } if(act === 'save'){ showToast('Saved'); } if(act === 'reply'){ const t = row.querySelector('.msg-text')?.innerText || ''; const name = row.classList.contains('sender') ? 'You' : nkCurrentName(); const rn = $('#replyPreviewName'); if(rn) rn.textContent = name; const rt = $('#replyPreviewText'); if(rt) rt.textContent = t; replyPreview?.classList.add('show'); if(msgInput) msgInput.focus(); } if(act === 'react'){ emojiPickerPanel?.classList.add('show'); return; } if(act === 'select'){ enterSelectMode(); if(row) toggleSelect(row); closeHold(); return; } if(act === 'favorite'){ showToast('Added to favorites'); try{ localStorage.setItem('konnekt_fav_' + row.dataset.messageId, row.querySelector('.bubble')?.outerHTML || ''); }catch(e){} } if(act === 'delete'){ closeHold(); openDeleteBar([row]); return; } if(act !== 'react') closeHold(); }));
$('#replyPreviewClose')?.addEventListener('click', () => replyPreview?.classList.remove('show'));

// ---------- 16. SELECT MODE - FIX: Input replaced by Delete Bar ----------
function enterSelectMode(){ chatBg?.classList.add('select-mode', 'select-mode-active'); $$('.msg-row').forEach(r => r.classList.add('select-mode')); updateSelectedPill(); const cm = $('#chatMessages'); if(cm){ cm.style.overflowY = 'auto'; cm.style.pointerEvents = 'auto'; } }
function exitSelectMode(){ chatBg?.classList.remove('select-mode', 'select-mode-active'); $$('.msg-row').forEach(r => { r.classList.remove('select-mode', 'selected'); r.querySelector('.select-circle')?.classList.remove('selected'); }); selectedIds.clear(); updateSelectedPill(); if(deleteBar){ deleteBar.classList.remove('show'); deleteBar.hidden = true; } }
function toggleSelect(row){ const id = row.dataset.messageId; const sel = row.classList.toggle('selected'); row.querySelector('.select-circle')?.classList.toggle('selected', sel); if(sel) selectedIds.add(id); else selectedIds.delete(id); updateSelectedPill(); if(selectedIds.size === 0) exitSelectMode(); }
function updateSelectedPill(){ if(!selectedPill) return; selectedPill.classList.toggle('show', selectedIds.size > 0); if(selectedCount) selectedCount.textContent = selectedIds.size; if(deleteCountEl) deleteCountEl.textContent = selectedIds.size; }
headerCancelBtn?.addEventListener('click', exitSelectMode); window.enterSelectMode = enterSelectMode; window.exitSelectMode = exitSelectMode; window.toggleSelect = toggleSelect;

// ---------- 17. DELETE BAR - FIX: Correct scope ----------
function openDeleteBar(rows){ const owners = rows.map(r => r.dataset.owner); const hasSender = owners.includes('sender'); const hasReceiver = owners.includes('receiver'); let scope = 'sender-only'; if(!hasSender && hasReceiver) scope = 'receiver-only'; else if(hasSender && hasReceiver) scope = 'mixed'; else scope = 'sender-only'; if(deleteBar){ deleteBar.dataset.scope = scope; deleteBar.hidden = false; deleteBar.classList.add('show'); if(deleteCountEl) deleteCountEl.textContent = rows.length; } $$('.delete-opt', deleteBar).forEach(opt => { opt.onclick = () => { if(opt.dataset.delete === 'cancel'){ if(deleteBar){ deleteBar.classList.remove('show'); deleteBar.hidden = true; } exitSelectMode(); return; } if(opt.dataset.delete === 'me'){ rows.forEach(r => { const b = r.querySelector('.bubble'); if(b){ b.innerHTML = '<i data-lucide="trash-2"></i><p>This message was deleted</p>'; b.classList.add('deleted-bubble'); } r.classList.add('deleted-row'); }); } else if(opt.dataset.delete === 'everyone'){ rows.forEach(r => r.remove()); } if(deleteBar){ deleteBar.classList.remove('show'); deleteBar.hidden = true; } exitSelectMode(); refreshIcons(); }; }); }
window.openDeleteBar = openDeleteBar;
// Delete bar Cancel button (HTML static)
$('#deleteCancelBtn')?.addEventListener('click', () => { if(deleteBar){ deleteBar.classList.remove('show'); deleteBar.hidden = true; } exitSelectMode(); });

// ---------- 18. PLUS / STICKER / PREVIEW / SEND FILE / CREATE STICKER ----------
$('#inputPlusBtn')?.addEventListener('click', e => { e.stopPropagation(); $('#plusPillMenu')?.classList.toggle('show'); });
document.addEventListener('click', e => { if(!e.target.closest('#plusPillMenu') && !e.target.closest('#inputPlusBtn')) $('#plusPillMenu')?.classList.remove('show'); });
$$('#plusPillMenu [data-action]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.action; $('#plusPillMenu')?.classList.remove('show'); if(a === 'send-file'){ const sf = $('#sendFileBg'); if(sf) sf.hidden = false; } if(a === 'camera' || a === 'gallery'){ const inp = $('#cameraInput'); if(inp) inp.click(); } if(a === 'create-sticker'){ const cp = $('#createStickerPage'); if(cp) cp.classList.add('show'); } }));
$$('[data-close-send-file]').forEach(b => b.addEventListener('click', () => { const sf = $('#sendFileBg'); if(sf) sf.hidden = true; }));
$$('[data-open-gallery]').forEach(b => b.addEventListener('click', () => { $('#sendFileBg').hidden = true; $('#galleryInput')?.click(); }));
$$('[data-open-camera]').forEach(b => b.addEventListener('click', () => { $('#sendFileBg').hidden = true; $('#cameraInput')?.click(); }));
$('#stickerPanelClose')?.addEventListener('click', () => { stickerPanel?.classList.remove('show'); chatBg?.classList.remove('sticker-open'); });
$('#stickerAddBox')?.addEventListener('click', () => { stickerPanel?.classList.remove('show'); chatBg?.classList.remove('sticker-open'); const m = stickerSelectMode; if(m){ m.hidden = false; m.classList.add('active', 'show'); } });
$('#stickerSelectClose')?.addEventListener('click', () => { const m = stickerSelectMode; if(m){ m.hidden = true; m.classList.remove('active', 'show'); } });
$('#addStickerCancelX')?.addEventListener('click', () => { const m = stickerSelectMode; if(m){ m.hidden = true; m.classList.remove('active', 'show'); } });
$('#addStickerConfirmBtn')?.addEventListener('click', () => { showToast('Sticker added'); const m = stickerSelectMode; if(m){ m.hidden = true; m.classList.remove('active', 'show'); } });
$$('.sticker-item').forEach(it => it.addEventListener('click', () => { if(it.closest('#chatStickerSelectMode')){ it.classList.toggle('selected'); return; } const src = it.querySelector('img,video')?.src || it.dataset.src; if(!src) return; addStickerMessage(src); stickerPanel?.classList.remove('show'); chatBg?.classList.remove('sticker-open'); }));
function addStickerMessage(src){ if(!chatMessages) return; const id = 'msgSticker' + Date.now(); const row = document.createElement('div'); row.className = 'msg-row sender'; row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = 'sticker'; const isVid = /\.(mp4|webm|mov)(\?|$)/i.test(src); row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="bubble sticker-bubble"><div class="sticker-wrap">${isVid ? `<video src="${src}" autoplay loop muted playsinline></video>` : `<img src="${src}" alt="">`}</div><span class="msg-meta sticker-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`; chatMessages.appendChild(row); chatMessages.scrollTop = chatMessages.scrollHeight; bindRow(row); refreshIcons(); return row; }
window.addStickerMessage = addStickerMessage;
$('#previewClose')?.addEventListener('click', () => $('#imagePreviewOverlay')?.classList.remove('show'));
$('#previewCancelText')?.addEventListener('click', () => $('#imagePreviewOverlay')?.classList.remove('show'));
$('#previewSendBtn')?.addEventListener('click', () => { $('#imagePreviewOverlay')?.classList.remove('show'); if(pendingPreviewFile){ addMediaMessage(pendingPreviewFile); pendingPreviewFile = null; } else showToast('Sent'); });
$('#videoFullClose')?.addEventListener('click', () => $('#videoFullOverlay')?.classList.remove('show'));
$('#createStickerClose')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });
$('#createStickerBack')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });
$('#createCancelBtn')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });
$('#createAddBtn')?.addEventListener('click', () => { showToast('Sticker created'); $('#createStickerPage')?.classList.remove('show'); });

// ---------- 18B. MEDIA MESSAGE - FIX: Gallery actually sends ----------
function addMediaMessage(file){ if(!chatMessages) return; const id = 'msgMedia' + Date.now(); const isVid = file.type.startsWith('video'); const url = URL.createObjectURL(file); const row = document.createElement('div'); row.className = 'msg-row sender'; row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = isVid ? 'video' : 'image'; if(isVid){ row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="bubble video-bubble"><div class="video-wrap"><video src="${url}" playsinline></video><button class="video-play-center"><i data-lucide="play"></i></button></div><span class="msg-meta over-image"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`; } else { row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="bubble image-bubble"><div class="img-wrap"><img src="${url}" alt=""></div><span class="msg-meta over-image"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`; } chatMessages.appendChild(row); chatMessages.scrollTop = chatMessages.scrollHeight; bindRow(row); refreshIcons(); return row; }
window.addMediaMessage = addMediaMessage;

// ---------- 19. VOICE - FIX: Mic with text = send, empty = record ----------
let voiceStart = 0, voiceTimerInt = null, isRecording = false;
function startVoice(){ if(msgInput?.value.trim()) return; isRecording = true; voiceStart = Date.now(); $('#voiceRecordingOverlay')?.classList.add('show'); let s = 0; voiceTimerInt = setInterval(()=>{ s++; const t = $('#voiceTimer'); if(t) t.textContent = `${Math.floor(s/60)}:${String(s % 60).padStart(2,'0')}`; }, 1000); }
function stopVoice(sendIt){ if(!isRecording) return; isRecording = false; clearInterval(voiceTimerInt); const dur = (Date.now() - voiceStart) / 1000; $('#voiceRecordingOverlay')?.classList.remove('show'); if(sendIt && dur >= 1) addVoiceMessage(Math.round(dur)); }
micBtn?.addEventListener('mousedown', startVoice);
micBtn?.addEventListener('touchstart', startVoice, { passive:true });
document.addEventListener('mouseup', () => stopVoice(true));
document.addEventListener('touchend', () => stopVoice(true));
$('#voiceCancelBtn')?.addEventListener('click', () => stopVoice(false));
$('#voiceSendBtn')?.addEventListener('click', () => stopVoice(true));
$('#voiceStopBtn')?.addEventListener('click', () => stopVoice(false));
function addVoiceMessage(durSec){ if(!chatMessages) return; const id = 'msgVoice' + Date.now(); const row = document.createElement('div'); row.className = 'msg-row sender'; row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = 'voice'; row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble sender-bubble voice-bubble"><div class="voice-play-area"><button class="voice-play-btn"><i data-lucide="play"></i></button></div><div class="voice-wave"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div><span class="voice-duration">0:${String(durSec).padStart(2,'0')}</span><span class="msg-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span><audio src="" preload="auto"></audio></div>`; chatMessages.appendChild(row); chatMessages.scrollTop = chatMessages.scrollHeight; bindRow(row); refreshIcons(); return row; }
window.addVoiceMessage = addVoiceMessage;
document.addEventListener('click', e => { const pb = e.target.closest('.voice-play-btn'); if(!pb) return; const bubble = pb.closest('.voice-bubble'); if(!bubble) return; const ic = pb.querySelector('i'); if(ic){ const playing = pb.dataset.playing === '1'; pb.dataset.playing = playing ? '0' : '1'; ic.setAttribute('data-lucide', playing ? 'play' : 'pause'); refreshIcons(); } });

// ---------- 20. CONTACT / GROUP INFO ----------
function openContactOrGroupInfo(){ if(!chatBg || chatBg.hidden) return; const headerName = nkCurrentName(); const cName = $('#contactUsername'); if(cName) cName.textContent = headerName; const cId = $('#contactIdText'); if(cId) cId.textContent = nkCurrentHandle() + ' • ID 234567'; const cAbout = $('#contactAboutName'); if(cAbout) cAbout.textContent = nkCurrentHandle(); const gName = $('#groupInfoName'); if(gName) gName.textContent = headerName; const activeItem = $('.chat-item.active'); if(activeItem){ const d = nkAvatarFromItem(activeItem); const cp = $('#contactInfoBg .contact-round-profile'); if(cp) nkApplyAvatarTo(cp, d); const fp = $('#fullPicName'); if(fp) fp.textContent = nkCurrentHandle(); } if(nkIsGroup()){ nkHide($('#contactInfoBg')); nkShow($('#groupInfoBg')); applyGroupTabs(); } else { nkHide($('#groupInfoBg')); nkShow($('#contactInfoBg')); } syncBlockUI(); refreshIcons(); }
window.openContactOrGroupInfo = openContactOrGroupInfo;
$$('#openProfilePreviewBtn, #openProfilePreviewBtn2').forEach(b => b?.addEventListener('click', e => { e.stopPropagation(); openContactOrGroupInfo(); }));
// FIX: Profile click - only inside chat header, not inside pops
document.addEventListener('click', e => { if(e.target.closest('.arrow-icon, #headerCancelBtn, [data-action="call"], [data-action="video-call"], .call-btn, .video-btn, .header-actions, .mood-float, #moodFloat, .selected-pill, #selectedPill, .calls')) return; if(e.target.closest('#contactInfoBg,#editContactBg,#addToGroupsBg,#groupInfoBg,#groupQrBg,#groupEditBg,#groupEditPhotoBg,#groupEditAboutBg,#reportGroupBg,#fullPicPreview')) return; if(!chatBg || chatBg.hidden || !currentChat) return; const profileHit = e.target.closest('#openProfilePreviewBtn, #openProfilePreviewBtn2, .profile-border, .chat-header-profile, .chat-header-avatar, #chatHeaderName, #chatHeaderStatus, .header-profile, .profile-text, .chat-header-left, .chat-header-info, .chat-profile, .profile-extraBorder, .chat-header-name-wrap'); if(!profileHit) return; if(!profileHit.closest('#chatBackground')) return; e.preventDefault(); e.stopPropagation(); openContactOrGroupInfo(); }, true);
document.addEventListener('click', e => { const closeBtn = e.target.closest('[data-close-info]'); if(!closeBtn) return; const p = closeBtn.closest('#contactInfoBg,#editContactBg,#addToGroupsBg,#groupInfoBg,#groupQrBg,#groupEditBg,#groupEditPhotoBg,#groupEditAboutBg,#reportGroupBg,#fullPicPreview'); if(p) nkHide(p); });
document.addEventListener('click', e => { const b = e.target.closest('[data-contact-action]'); if(!b) return; const a = b.dataset.contactAction; if(a === 'call'){ const co = $('#callOverlay'); if(co) co.hidden = false; return; } if(a === 'video'){ const vw = $('#videoWaitlistOverlay'); if(vw) vw.classList.add('show'); return; } if(a === 'chat'){ nkHide($('#contactInfoBg')); if(msgInput) msgInput.focus(); return; } if(a === 'edit'){ nkHide($('#contactInfoBg')); nkShow($('#editContactBg')); return; } if(a === 'save'){ nkHide($('#editContactBg')); nkShow($('#contactInfoBg')); showToast('Contact saved'); return; } if(a === 'add-groups'){ nkHide($('#contactInfoBg')); nkShow($('#addToGroupsBg')); return; } });
$('#contactEditBtn')?.addEventListener('click', () => { nkHide($('#contactInfoBg')); nkShow($('#editContactBg')); });
function saveContactEdit(){ const fn = $('#editFirstName')?.value?.trim(); const ln = $('#editLastName')?.value?.trim(); const full = [fn, ln].filter(Boolean).join(' ') || nkCurrentName(); const cu = $('#contactUsername'); if(cu) cu.textContent = full; const hn = $('#chatHeaderName'); if(hn) hn.textContent = full; nkHide($('#editContactBg')); nkShow($('#contactInfoBg')); nkShowPopup('#changesPopup'); }
$('#editContactSaveBtn')?.addEventListener('click', saveContactEdit);
$('#editContactSaveBtnTop')?.addEventListener('click', saveContactEdit);
$('#openAddToGroupsBtn')?.addEventListener('click', () => { nkHide($('#contactInfoBg')); nkShow($('#addToGroupsBg')); });
$('#addToGroupsConfirmBtn')?.addEventListener('click', () => { nkHide($('#addToGroupsBg')); showToast('Added to groups'); addSystemMsg('Admin Faith added John'); });
$$('[data-open-add-groups]').forEach(b => b.addEventListener('click', () => { nkHide($('#contactInfoBg')); nkShow($('#addToGroupsBg')); }));
function addSystemMsg(text){ if(!chatMessages) return; const d = document.createElement('div'); d.className = 'system-msg'; d.innerHTML = `<span></span>`; d.querySelector('span').textContent = text; chatMessages.appendChild(d); chatMessages.scrollTop = chatMessages.scrollHeight; }
window.addSystemMsg = addSystemMsg;
function applyGroupTabs(){ const isAdmin = nkGetIsAdmin(); $$('.group-tab-mini').forEach(t => { if(t.dataset.groupTab === 'settings'){ t.style.display = isAdmin ? '' : 'none'; } if(t.dataset.groupTab === 'members'){ t.style.display = ''; } }); if(!isAdmin){ const memTab = $('.group-tab-mini[data-group-tab="members"]'); if(memTab) memTab.click(); } $$('[data-admin-only="true"]').forEach(el => { el.classList.toggle('hide-for-non-admin', !isAdmin); }); const grey = $('#groupAddMemberGreyBtn'); const normal = $('#groupAddMemberBtn'); if(grey) grey.hidden = isAdmin; if(normal) normal.hidden = !isAdmin; const del = $('#groupDeleteBtn'); if(del) del.hidden = !isAdmin; }
window.applyGroupTabs = applyGroupTabs;
document.addEventListener('click', e => { const b = e.target.closest('[data-group-action]'); if(!b) return; const a = b.dataset.groupAction; if(a === 'chat'){ nkHide($('#groupInfoBg')); if(msgInput) msgInput.focus(); return; } if(a === 'share'){ nkHide($('#groupInfoBg')); nkShow($('#groupQrBg')); const qn = $('#qrGroupName'); if(qn) qn.textContent = nkCurrentName(); return; } if(a === 'add'){ nkHide($('#groupInfoBg')); if(window.openAddMember) window.openAddMember(); else { const am = $('#addMemberBg'); if(am) am.hidden = false; } return; } if(a === 'exit'){ nkShowPopup('#exitGroupPopup'); return; } if(a === 'delete'){ pendingDeleteIsGroup = true; nkShowPopup('#deleteChatPopup'); return; } if(a === 'report'){ const r = $('#reportGroupBg'); if(r){ r.hidden = false; r.classList.remove('hidden'); } return; } if(a === 'clear'){ nkShowPopup('#clearChatPopup'); return; } if(a === 'edit'){ nkHide($('#groupInfoBg')); nkShow($('#groupEditBg')); return; } });
$('#groupEditBtn')?.addEventListener('click', () => { const p = $('#groupEditPill'); if(p){ p.hidden = !p.hidden; p.classList.toggle('hidden', !!p.hidden); } });
$$('[data-group-edit]').forEach(b => b.addEventListener('click', () => { const kind = b.dataset.groupEdit; nkHide($('#groupInfoBg')); if(kind === 'photo'){ nkShow($('#groupEditPhotoBg')); return; } if(kind === 'about'){ nkShow($('#groupEditAboutBg')); return; } nkShow($('#groupEditBg')); const t = $('#groupEditTitle'); if(t) t.textContent = kind === 'name' ? 'Change Group Name' : kind === 'photo' ? 'Edit Photo' : 'Edit Description'; }));
$$('.group-tab-mini').forEach(t => t.addEventListener('click', () => { if(t.dataset.groupTab === 'settings' && !nkGetIsAdmin()) return; $$('.group-tab-mini').forEach(x => x.classList.remove('active')); t.classList.add('active'); const tab = t.dataset.groupTab; const ms = $('#groupMembersSection'); if(ms) ms.hidden = tab !== 'members'; const ss = $('#groupSettingsSection'); if(ss) ss.hidden = tab !== 'settings'; }));
$('#groupInfoSaveBtn')?.addEventListener('click', () => { nkHide($('#groupInfoBg')); nkShowPopup('#changesPopup'); });
$('#groupEditSaveBtn')?.addEventListener('click', () => { const v = $('#groupEditInput')?.value?.trim(); if(v){ const gn = $('#groupInfoName'); if(gn) gn.textContent = v; const hn = $('#chatHeaderName'); if(hn) hn.textContent = v; } nkHide($('#groupEditBg')); nkShowPopup('#changesPopup'); });
$('#groupEditSaveBtn2')?.addEventListener('click', () => { const v = $('#groupEditInput')?.value?.trim(); if(v){ const gn = $('#groupInfoName'); if(gn) gn.textContent = v; const hn = $('#chatHeaderName'); if(hn) hn.textContent = v; } nkHide($('#groupEditBg')); nkShowPopup('#changesPopup'); });
$$('[data-save-group-photo]').forEach(b => b.addEventListener('click', () => { nkHide($('#groupEditPhotoBg')); nkShowPopup('#changesPopup'); }));
$$('[data-save-group-about]').forEach(b => b.addEventListener('click', () => { const v = $('#groupEditAboutInput')?.value?.trim(); if(v){ const d = $('#groupInfoDesc'); if(d) d.textContent = v; } nkHide($('#groupEditAboutBg')); nkShowPopup('#changesPopup'); }));
$$('[data-close-group-edit-photo]').forEach(b => b.addEventListener('click', () => nkHide($('#groupEditPhotoBg'))));
$$('[data-close-group-edit-about]').forEach(b => b.addEventListener('click', () => nkHide($('#groupEditAboutBg'))));
$$('[data-open-group-gallery]').forEach(b => b.addEventListener('click', () => $('#galleryInput')?.click()));
document.addEventListener('click', e => { const mRow = e.target.closest('.group-member-row'); if(!mRow) return; if(e.target.closest('[data-member-action]')) return; currentMemberRow = mRow; currentMemberName = mRow.querySelector('.group-member-name')?.textContent || 'Member'; const isMe = mRow.dataset.userId === 'me'; const nameEl = $('#memberSheetName'); if(isMe){ const ss = $('#selfSheet'); if(ss) nkShow(ss); return; } if(nameEl) nameEl.textContent = currentMemberName; const sh = $('#memberSheet'); if(sh) nkShow(sh); const isAdmin = nkGetIsAdmin(); $$('#memberSheet [data-member-action]').forEach(a => { if(a.dataset.memberAction === 'view-info'){ a.hidden = false; } else { a.hidden = !isAdmin; } }); if(currentMemberRow){ const role = (currentMemberRow.querySelector('.group-member-role')?.textContent || '').toLowerCase(); const mk = $('#memberSheet [data-member-action="make-admin"]'); const dm = $('#memberSheet [data-member-action="dismiss-admin"]'); if(mk) mk.hidden = !isAdmin || role.includes('admin'); if(dm) dm.hidden = !isAdmin || !role.includes('admin'); } });
$$('[data-close-self-sheet]').forEach(b => b.addEventListener('click', () => nkHide($('#selfSheet'))));
$('#memberSheetCancel')?.addEventListener('click', () => nkHide($('#memberSheet')));
document.addEventListener('click', e => { const b = e.target.closest('[data-member-action]'); if(!b) return; const a = b.dataset.memberAction; nkHide($('#memberSheet')); nkHide($('#selfSheet')); if(a === 'view-info'){ nkHide($('#groupInfoBg')); nkShow($('#contactInfoBg')); const cu = $('#contactUsername'); if(cu) cu.textContent = currentMemberName; return; } if(a === 'make-admin'){ if(currentMemberRow){ let role = currentMemberRow.querySelector('.group-member-role'); if(!role){ role = document.createElement('span'); role.className = 'group-member-role'; currentMemberRow.appendChild(role); } role.textContent = 'Admin'; currentMemberRow.dataset.role = 'admin'; showToast(currentMemberName + ' is now Admin'); addSystemMsg('Admin Josh added ' + nkCurrentHandle() + ' as admin'); } return; } if(a === 'dismiss-admin'){ if(currentMemberRow){ const role = currentMemberRow.querySelector('.group-member-role'); if(role) role.textContent = 'Member'; currentMemberRow.dataset.role = 'member'; showToast(currentMemberName + ' dismissed as Admin'); } return; } if(a === 'remove'){ if(currentMemberRow){ currentMemberRow.remove(); addSystemMsg(currentMemberName + ' has been removed by Admin Josh'); showToast('Member removed'); } return; } if(a === 'exit'){ nkShowPopup('#exitGroupPopup'); return; } if(a === 'delete-chats'){ nkShowPopup('#deleteChatPopup'); return; } if(a === 'clear-chats'){ nkShowPopup('#clearChatPopup'); return; } showToast('Done'); });
$('#groupQrBtn')?.addEventListener('click', () => { nkHide($('#groupInfoBg')); nkShow($('#groupQrBg')); const qn = $('#qrGroupName'); if(qn) qn.textContent = nkCurrentName(); });
$('#qrShareLinkBtn')?.addEventListener('click', () => { try{ navigator.clipboard?.writeText('https://konnekt.app/group/design-team'); }catch(err){} const h = $('#qrCopiedHint'); if(h) h.hidden = false; const m = $('#qrCopiedMsg'); if(m) m.hidden = false; nkShowPopup('#qrCopiedPopup'); });
$$('.report-opt').forEach(b => b.addEventListener('click', () => { $$('.report-opt').forEach(x => x.classList.remove('active')); b.classList.add('active'); }));
$('#reportSubmitBtn')?.addEventListener('click', () => { const rs = $('#reportSuccess'); if(rs){ rs.hidden = false; rs.classList.remove('hidden'); } const inp = $('#reportMoreInput'); if(inp) inp.value = ''; setTimeout(()=>{ const rg = $('#reportGroupBg'); if(rg) nkHide(rg); if(rs){ rs.hidden = true; rs.classList.add('hidden'); } }, 1200); });
$('#reportGroupClose')?.addEventListener('click', () => nkHide($('#reportGroupBg')));
$$('[data-open-full-pic]').forEach(b => b.addEventListener('click', () => { const f = $('#fullPicPreview'); if(f) nkShow(f); const fi = $('#fullPicImage'); const src = $('#contactProfileImage')?.src || IMG; if(fi) fi.src = src; }));
$('#fullPicClose')?.addEventListener('click', () => nkHide($('#fullPicPreview')));
$('#contactPicOpen')?.addEventListener('click', () => { const f = $('#fullPicPreview'); if(f) nkShow(f); });
document.addEventListener('click', e => { if(e.target.closest('#groupAddMemberBtn') || e.target.closest('[data-open-add-member]')){ nkHide($('#groupInfoBg')); if(window.openAddMember) window.openAddMember(); else { const am = $('#addMemberBg'); if(am) am.hidden = false; } } });

// ---------- 21. REAL POPUPS ----------
$$('[data-close-popup]').forEach(b => b.addEventListener('click', () => { const ov = b.closest('.nk-popup-overlay'); if(ov){ ov.hidden = true; ov.classList.remove('show'); } }));
$$('.nk-popup-overlay').forEach(ov => ov.addEventListener('click', e => { if(e.target === ov){ ov.hidden = true; ov.classList.remove('show'); } }));
$('#blockConfirmBtn')?.addEventListener('click', () => { nkHidePopup('#blockPopup'); const item = $('.chat-item.active'); if(item){ item.dataset.blocked = 'true'; item.classList.add('blocked-item'); const tag = item.querySelector('.chat-blocked-tag'); if(tag) tag.hidden = false; } chatBg?.classList.add('is-blocked'); const bt = $('#blockedTakeover'); if(bt) bt.hidden = false; if(chatInputBar) chatInputBar.style.display = 'none'; nkHide($('#contactInfoBg')); syncBlockUI(); showToast('Blocked'); });
$('#unblockConfirmBtn')?.addEventListener('click', () => { nkHidePopup('#unblockPopup'); const item = $('.chat-item.active'); if(item){ item.dataset.blocked = 'false'; item.classList.remove('blocked-item'); const tag = item.querySelector('.chat-blocked-tag'); if(tag) tag.hidden = true; } chatBg?.classList.remove('is-blocked'); const bt = $('#blockedTakeover'); if(bt) bt.hidden = true; if(chatInputBar) chatInputBar.style.display = 'flex'; syncBlockUI(); showToast('Unblocked'); });
$('#clearChatConfirmBtn')?.addEventListener('click', () => { nkHidePopup('#clearChatPopup'); if(chatMessages){ $$('.msg-row', chatMessages).forEach(r => { if(!r.id?.includes('typing')) r.remove(); }); } showToast('Chats cleared'); });
$('#deleteChatConfirmBtn')?.addEventListener('click', () => { nkHidePopup('#deleteChatPopup'); $$('.chat-item.active').forEach(i => i.remove()); closeChat(); showToast(pendingDeleteIsGroup ? 'Group deleted' : 'Chat deleted'); pendingDeleteIsGroup = false; });
$('#exitGroupConfirmBtn')?.addEventListener('click', () => { nkHidePopup('#exitGroupPopup'); chatBg?.classList.add('is-group-gone'); const gt = $('#groupGoneTakeover'); if(gt){ gt.hidden = false; gt.classList.remove('hidden'); gt.style.display = 'flex'; } if(chatInputBar) chatInputBar.style.display = 'none'; nkHide($('#groupInfoBg')); showToast('You left the group'); });
function openBlockPopup(){ const h = nkCurrentHandle(); const bn = $('#blockPopupName'); if(bn) bn.textContent = h; nkShowPopup('#blockPopup'); }
function openUnblockPopup(){ const h = nkCurrentHandle(); const un = $('#unblockPopupName'); if(un) un.textContent = h; nkShowPopup('#unblockPopup'); }
$('#contactBlockBtn')?.addEventListener('click', () => { const item = $('.chat-item.active'); if(item?.dataset.blocked === 'true' || item?.classList.contains('blocked-item')) openUnblockPopup(); else openBlockPopup(); });
$('#contactUnblockBtn')?.addEventListener('click', openUnblockPopup);
$('#contactDeleteAfterBlockBtn')?.addEventListener('click', () => { pendingDeleteIsGroup = false; nkShowPopup('#deleteChatPopup'); });
$('#contactClearChatsBtn')?.addEventListener('click', () => nkShowPopup('#clearChatPopup'));
$('#contactDeleteBtn')?.addEventListener('click', () => { pendingDeleteIsGroup = false; nkShowPopup('#deleteChatPopup'); });
$('#groupClearBtn')?.addEventListener('click', () => nkShowPopup('#clearChatPopup'));
$('#unblockBtn')?.addEventListener('click', openUnblockPopup);
$('#blockedDeleteBtn')?.addEventListener('click', () => { pendingDeleteIsGroup = false; nkShowPopup('#deleteChatPopup'); });
$$('[data-action="clear"]').forEach(b => b.addEventListener('click', () => nkShowPopup('#clearChatPopup')));
$$('[data-action="delete"]').forEach(b => b.addEventListener('click', () => { pendingDeleteIsGroup = false; nkShowPopup('#deleteChatPopup'); }));
$$('[data-action="block"]').forEach(b => b.addEventListener('click', openBlockPopup));
$$('[data-action="unblock"]').forEach(b => b.addEventListener('click', openUnblockPopup));
$$('[data-action="exit-group"]').forEach(b => b.addEventListener('click', () => nkShowPopup('#exitGroupPopup')));
$$('[data-action="delete-group"]').forEach(b => b.addEventListener('click', () => { pendingDeleteIsGroup = true; nkShowPopup('#deleteChatPopup'); }));
$('#groupGoneOkBtn')?.addEventListener('click', () => { const gt = $('#groupGoneTakeover'); if(gt) gt.hidden = true; closeChat(); });
window.openBlockPopup = openBlockPopup; window.openUnblockPopup = openUnblockPopup;

// ---------- 22. CALL UI + WAITLIST - FIX: Pill NO black ----------
function openFullCall(){ const co = $('#callOverlay'); if(co){ co.hidden = false; co.classList.add('show'); } document.body.classList.add('call-active'); const dp = $('#dynamicPill'); if(dp) dp.classList.add('hidden'); const ep = $('#expandedPill'); if(ep) ep.classList.add('hidden'); const cn = $('#callName'); if(cn) cn.textContent = nkCurrentName(); }
function minimizeToExpanded(){ const co = $('#callOverlay'); if(co){ co.hidden = true; co.classList.remove('show'); } document.body.classList.remove('call-active'); const dp = $('#dynamicPill'); if(dp) dp.classList.add('hidden'); const ep = $('#expandedPill'); if(ep) ep.classList.remove('hidden'); const en = $('#expandedName'); if(en) en.textContent = nkCurrentName(); }
function minimizeToDynamic(){ const co = $('#callOverlay'); if(co){ co.hidden = true; co.classList.remove('show'); } document.body.classList.remove('call-active'); const ep = $('#expandedPill'); if(ep) ep.classList.add('hidden'); const dp = $('#dynamicPill'); if(dp) dp.classList.remove('hidden'); const pn = $('#pillName'); if(pn) pn.textContent = nkCurrentName(); }
function endCallAll(){ const co = $('#callOverlay'); if(co){ co.hidden = true; co.classList.remove('show'); } document.body.classList.remove('call-active'); const ep = $('#expandedPill'); if(ep) ep.classList.add('hidden'); const dp = $('#dynamicPill'); if(dp) dp.classList.add('hidden'); }
window.openFullCall = openFullCall; window.minimizeToExpanded = minimizeToExpanded; window.minimizeToDynamic = minimizeToDynamic; window.endCallAll = endCallAll;
$('#startOutgoingCallBtn')?.addEventListener('click', openFullCall);
$('#callEndBtn')?.addEventListener('click', endCallAll);
$('#callGoList')?.addEventListener('click', minimizeToDynamic);
$('#dynamicPill')?.addEventListener('click', minimizeToExpanded);
$('#expandBackToCall')?.addEventListener('click', openFullCall);
$('#pillEndBtn')?.addEventListener('click', endCallAll);
$('#yourVideoBtn')?.addEventListener('click', () => { const vw = $('#videoWaitlistOverlay'); if(vw) vw.classList.add('show'); });
$('#waitlistCloseBtn')?.addEventListener('click', () => { const vw = $('#videoWaitlistOverlay'); if(vw) vw.classList.remove('show'); });
$('#waitlistReason')?.addEventListener('input', e => { const c = $('#waitlistCharCount'); if(c) c.textContent = e.target.value.length; });
$('#waitlistJoinBtn')?.addEventListener('click', () => { const btn = $('#waitlistJoinBtn'); const loader = $('.konnekt-waitlist-loader', btn); if(loader) loader.classList.remove('hidden'); setTimeout(()=>{ if(loader) loader.classList.add('hidden'); const chk = $('.konnekt-waitlist-check', btn); if(chk) chk.classList.remove('hidden'); $('#waitlistSuccess')?.classList.remove('hidden'); $('#waitlistSuccess')?.classList.add('show'); }, 1000); });
$$('.konnekt-call-mini.accept').forEach(b => b.addEventListener('click', () => { $$('.konnekt-incoming-tile').forEach(t => { t.hidden = true; t.classList.remove('show'); }); openFullCall(); }));
$$('.konnekt-call-mini.decline').forEach(b => b.addEventListener('click', () => { $$('.konnekt-incoming-tile').forEach(t => { t.hidden = true; t.classList.remove('show'); }); }));
$$('[data-action="call"]').forEach(b => b.addEventListener('click', openFullCall));
$$('[data-action="video-call"]').forEach(b => b.addEventListener('click', () => { const vw = $('#videoWaitlistOverlay'); if(vw) vw.classList.add('show'); }));

// ---------- 23. PREVENT ZOOM + EDGE SWIPE ----------
document.addEventListener('touchmove', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive:false });
let lastTouch = 0; document.addEventListener('touchend', e => { const now = Date.now(); if(now - lastTouch <= 300) e.preventDefault(); lastTouch = now; }, false);
(function(){ if(!chatBg || !chatLoadList) return; let sx = 0, sy = 0, edge = false; chatBg.addEventListener('touchstart', e => { if(e.touches.length !== 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; if(sx > 30){ edge = false; return; } if(e.target.closest('.msg-row') || e.target.closest('.bubble') || e.target.closest('.chat-input-bar')){ edge = false; return; } edge = true; }, { passive:true }); chatBg.addEventListener('touchmove', e => { if(!edge) return; const t = e.touches[0]; const dx = t.clientX - sx, dy = t.clientY - sy; if(Math.abs(dy) > 50){ edge = false; return; } if(dx > 90){ edge = false; closeChat(); } }, { passive:true }); })();

// ---------- 24. SCROLL BTN ----------
if(replyPreview && scrollBtn){ new MutationObserver(()=>{ if(replyPreview.classList.contains('show')) scrollBtn.style.bottom = '138px'; else scrollBtn.style.bottom = '80px'; }).observe(replyPreview, { attributes:true, attributeFilter:['class'] }); }

// ---------- 25. MEDIA LOADING ----------
window.setMediaLoading = (bubble, percent, isRetry = false) => { const ov = bubble?.querySelector('.media-loading-overlay'); if(!ov) return; ov.hidden = percent >= 100; ov.classList.toggle('is-retry', isRetry); const p = ov.querySelector('.media-loading-percent'); if(p) p.textContent = percent + '%'; const ring = ov.querySelector('.media-progress-fill'); if(ring) ring.style.strokeDashoffset = 126 - (126 * percent / 100); if(bubble.classList.contains('voice-bubble') || bubble.classList.contains('sticker-bubble')) bubble.classList.toggle('is-loading', percent < 100); if(percent >= 100) bubble.classList.remove('is-loading'); };
function simulateMediaLoading(bubble, done){ if(!bubble){ if(done) done(); return; } let p = 0; const iv = setInterval(()=>{ p += Math.floor(Math.random() * 18) + 8; if(p >= 100){ p = 100; clearInterval(iv); window.setMediaLoading(bubble, 100); if(done) done(); } else window.setMediaLoading(bubble, p); }, 180); const ov = bubble.querySelector('.media-loading-overlay'); if(ov){ ov.addEventListener('click', e => { if(ov.classList.contains('is-retry')){ ov.classList.remove('is-retry'); simulateMediaLoading(bubble, done); } }); } }
window.simulateMediaLoading = simulateMediaLoading; window.nkRunLoading = simulateMediaLoading;

// ---------- 26. GALLERY / CAMERA - FIX: Preview + Send ----------
function handlePickedFile(file){ if(!file) return; pendingPreviewFile = file; const ov = $('#imagePreviewOverlay'); if(ov) ov.classList.add('show'); const img = $('#previewImage'); const vid = $('#previewVideo'); if(file.type.startsWith('image')){ if(img){ img.src = URL.createObjectURL(file); img.style.display = 'block'; } if(vid) vid.style.display = 'none'; } if(file.type.startsWith('video')){ if(vid){ vid.src = URL.createObjectURL(file); vid.style.display = 'block'; } if(img) img.style.display = 'none'; } }
$('#galleryInput')?.addEventListener('change', e => { handlePickedFile(e.target.files[0]); e.target.value = ''; });
$('#cameraInput')?.addEventListener('change', e => { handlePickedFile(e.target.files[0]); e.target.value = ''; });

// ---------- 27. Info Borders Clickable ----------
(function(){ $$('#contactInfoBg,#editContactBg,#addToGroupsBg,#groupInfoBg,#groupQrBg,#groupEditBg,#groupEditPhotoBg,#groupEditAboutBg').forEach(el => { el.style.pointerEvents = 'auto'; }); $$('#openProfilePreviewBtn, #openProfilePreviewBtn2, .profile-border, #chatHeaderName, #chatHeaderStatus').forEach(el => { el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; }); })();

refreshIcons(); initFloating(); applyFilters();