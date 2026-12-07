// ================================================================
// konnekt-main.js - MAIN - CLEAN - NO CUT - NO DUPLICATE - NO GROUPS
// Load: Main -> New Chat -> Reaction -> Call
// Main owns: List, Open/Close, Draft, Input, Hold, Reaction, Select/Delete,
//            Plus, Voice REAL, Media Loading, Contact, Edit, Full Pic,
//            Popups, Blocked, Waitlist, Prevent Zoom, Edge Swipe,
//            + New Chat functions + Reaction bridge (so Delete/Tick no break)
// Main does NOT own: Sticker/FFmpeg/Create/Preview Send, Call Pill/Full
// FIX THIS TURN:
//  - Delete For Me / Delete For Everyone NOW WORKS - delegation, not onclick
//  - Delete For Me = "You deleted this message" (only you)
//  - Delete For Everyone = "This message was deleted" (both)
//  - Select Mode -> Delete Bar uses selectedIds -> real rows
//  - Hold Pill Delete -> Select Mode -> Delete Bar (same flow)
//  - Tick STAYS GLOBAL - no IIFE, so HTML onclick no break
//  - Image/Video get Loading State like Sticker/Voice BEFORE ticks
//  - Hold: Image/Sticker/Voice = NO COPY. Image=Save, Sticker=Fav, Voice=No Copy
// ================================================================
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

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
const backBtn = $('#closeChatBtn');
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
const selectedPill = $('#selectedPill');
const selectedCount = $('#selectedCount');
const headerCancelBtn = $('#headerCancelBtn');
const toastEl = $('#toast');
const iosNotify = $('#iosNotifyPreview');
const moodFloat = $('#moodFloat');
const stickerPanel = $('#stickerBorderPanel');

const IMG = 'konnekt-10-img.png';
const avatarGradients = ["linear-gradient(135deg,#FF6B6B,#EE5A24)","linear-gradient(135deg,#70A1FF,#1E90FF)","linear-gradient(135deg,#7BED9F,#2ED573)","linear-gradient(135deg,#FFA502,#FF7F50)","linear-gradient(135deg,#A29BFE,#6C5CE7)","linear-gradient(135deg,#7ED6DF,#0984E3)","linear-gradient(135deg,#FD79A8,#E84393)","linear-gradient(135deg,#55EFC4,#00B894)"];

let currentChat = null, selectedIds = new Set(), currentHoldRow = null, currentReactionRow = null, longPressTimer = null, isHolding = false, floatingTimeout = null, moodTimer = null, moodHideTimer = null, moodIndex = 0, moodCardOpen = false, hasSeenList = false;
try { hasSeenList = localStorage.getItem('konnekt_has_chats') === '1'; } catch(e) {}
let currentContactName = 'Faith Mike', currentContactHandle = '@fath_mike', pendingReply = null, lastValidInput = '', stickerJustOpenedAt = 0;
let deleteTargetRows = []; // FIX: rows we go delete - from Hold or from Select

// ---------- HELPERS ----------
function refreshIcons(){ if(window.lucide) window.lucide.createIcons(); }
function showToast(text){ if(!toastEl) return; const s = toastEl.querySelector('span'); if(s) s.textContent = text; toastEl.classList.add('show'); setTimeout(()=> toastEl.classList.remove('show'), 2200); }
function isMobile(){ return window.innerWidth <= 768; }
function nkShow(el){ if(!el) return; el.hidden = false; el.classList.remove('hidden'); el.classList.add('show'); }
function nkHide(el){ if(!el) return; el.hidden = true; el.classList.add('hidden'); el.classList.remove('show'); }
function nkHideAllInfo(){ $$('#contactInfoBg,#editContactBg,#fullPicPreview').forEach(nkHide); }
function nkShowPopup(id){ const el = $(id); if(!el) return; exitSelectMode(); el.hidden = false; el.classList.remove('hidden'); el.classList.add('show'); refreshIcons(); }
function nkHidePopup(id){ const el = $(id); if(!el) return; el.hidden = true; el.classList.add('hidden'); el.classList.remove('show'); }
function nkHideAllPopups(){ $$('.nk-popup-overlay').forEach(el => { if(!el.classList.contains('hide-group')){ el.hidden = true; el.classList.remove('show'); } }); }
function nkIsGroupItem(item){ return item?.dataset.type === 'group' || item?.classList.contains('hide-group'); }
function nkCurrentHandle(){
  const item = $('.chat-item.active'); if(item && item.dataset.username) return '@' + item.dataset.username;
  const n = $('#contactUsername')?.textContent?.trim(); if(n) return n.startsWith('@') ? n : '@' + n.replace(/\s+/g,'_').toLowerCase();
  return currentContactHandle;
}
function nkCurrentName(){ return $('#chatHeaderName')?.textContent || currentContactName; }
function nkAvatarFromItem(item){
  if(!item) return { hasImage:false, src:'', initials:'JD', bg:'#2a2a2a', name:'User' };
  const av = item.querySelector('.chat-avatar');
  const name = item.querySelector('.chat-name')?.textContent || item.dataset.name || 'User';
  const parts = name.trim().split(/\s+/);
  const initials = (parts.length === 1 ? parts[0][0] : parts[0][0] + parts[parts.length-1][0]).toUpperCase().slice(0,2);
  const img = av?.querySelector('img');
  const hasImage = !!(av?.classList.contains('has-image') && img?.src);
  const bg = av?.style.background || av?.dataset.bg || '#2a2a2a';
  return { hasImage, src: img?.src || '', initials, bg, name };
}
function nkApplyAvatarTo(el, data){
  if(!el) return;
  el.style.setProperty('--ava-bg', data.bg); el.style.background = data.bg;
  el.classList.toggle('has-image', data.hasImage);
  let img = el.querySelector('img');
  if(data.hasImage){ if(!img){ img = document.createElement('img'); el.appendChild(img); } img.src = data.src; img.style.display = 'block'; }
  else if(img){ img.style.display = 'none'; }
  const sp = el.querySelector('.avatar-initials, .contact-round-initials, .profile-text');
  if(sp) sp.textContent = data.initials;
}
function nkIsMediaRow(row){ return !!row?.querySelector('.image-bubble, .video-bubble'); }
function nkIsStickerRow(row){ return !!row?.querySelector('.sticker-bubble'); }
function nkIsVoiceRow(row){ return !!row?.querySelector('.voice-bubble'); }
function nkIsTextRow(row){ return !nkIsMediaRow(row) && !nkIsStickerRow(row) && !nkIsVoiceRow(row); }
function nkCanCopyRow(row){ return nkIsTextRow(row); }
function nkOpenMediaPreview(row){
  const img = row.querySelector('.image-bubble img, .img-wrap img');
  const vid = row.querySelector('.video-bubble video, .video-wrap video');
  if(img){
    const ov = $('#imagePreviewOverlay'); if(!ov) return;
    const pi = $('#previewImage'); if(pi){ pi.src = img.src; pi.style.display = 'block'; pi.dataset.zoom='1'; pi.style.transform='scale(1)'; }
    const pv = $('#previewVideo'); if(pv) pv.style.display = 'none';
    nkShow(ov); return;
  }
  if(vid){
    const vOv = $('#videoFullOverlay'); if(!vOv) return;
    const pv = $('#videoFullPlayer'); if(pv) pv.src = vid.src;
    nkShow(vOv); return;
  }
}
async function nkSaveMedia(row){
  const img = row.querySelector('.image-bubble img, .img-wrap img');
  const vid = row.querySelector('.video-bubble video, .video-wrap video');
  const src = img?.src || vid?.src;
  if(!src){ showToast('Nothing to save'); return; }
  try{
    const res = await fetch(src); const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'konnekt-' + Date.now() + (vid ? '.mp4' : '.png');
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=> URL.revokeObjectURL(url), 2000);
    showToast('Saved to gallery');
  }catch(e){
    const a = document.createElement('a'); a.href = src; a.download = 'konnekt-' + Date.now() + (vid ? '.mp4' : '.png');
    document.body.appendChild(a); a.click(); a.remove(); showToast('Saved to gallery');
  }
}
function nkIsFavSticker(row){ try{ return !!localStorage.getItem('konnekt_fav_' + row.dataset.messageId); }catch(e){ return false; } }
function nkToggleFavSticker(row){
  const key = 'konnekt_fav_' + row.dataset.messageId;
  const was = nkIsFavSticker(row);
  try{ if(was) localStorage.removeItem(key); else localStorage.setItem(key, row.querySelector('.bubble')?.outerHTML || ''); }catch(e){}
  return !was;
}
window.nkIsMediaRow = nkIsMediaRow; window.nkIsStickerRow = nkIsStickerRow; window.nkIsVoiceRow = nkIsVoiceRow; window.nkCanCopyRow = nkCanCopyRow;
window.nkOpenMediaPreview = nkOpenMediaPreview; window.nkSaveMedia = nkSaveMedia;
window.nkAvatarFromItem = nkAvatarFromItem; window.nkApplyAvatarTo = nkApplyAvatarTo;
window.showToast = showToast; window.isMobile = isMobile; window.nkShowPopup = nkShowPopup; window.nkHidePopup = nkHidePopup;
function setIcon(btn, name){ if(!btn) return; btn.innerHTML = `<i data-lucide="${name}"></i>`; refreshIcons(); }

// FIX: Block copy for Image / Sticker / Voice - global, even Ctrl+C
document.addEventListener('copy', (e)=>{
  const row = e.target.closest?.('.msg-row');
  if(row && !nkCanCopyRow(row)){ e.preventDefault(); e.stopPropagation(); showToast('You cannot copy image / sticker / voice'); return false; }
}, true);
document.addEventListener('cut', (e)=>{
  const row = e.target.closest?.('.msg-row');
  if(row && !nkCanCopyRow(row)){ e.preventDefault(); return false; }
}, true);

// ---------- DRAFT ----------
let drafts = {}; try{ drafts = JSON.parse(localStorage.getItem('konnekt_drafts') || '{}') || {}; }catch(e){ drafts = {}; }
function saveDrafts(){ try{ localStorage.setItem('konnekt_drafts', JSON.stringify(drafts)); }catch(e){} }
function saveCurrentDraft(){ if(!currentChat) return; const v = msgInput ? msgInput.value : ''; if(v.trim()) drafts[currentChat] = v; else delete drafts[currentChat]; saveDrafts(); updateDraftInList(currentChat); }
function updateDraftInList(chatId){
  const item = $(`.chat-item[data-chat="${chatId}"]`); if(!item || nkIsGroupItem(item)) return;
  const lastEl = item.querySelector('.chat-last-message'); if(!lastEl) return;
  const d = drafts[chatId];
  if(d){ item.classList.add('has-draft'); lastEl.classList.add('is-draft'); lastEl.textContent = 'Draft: ' + (d.length > 40 ? d.slice(0,40) + '...' : d); }
  else { item.classList.remove('has-draft'); lastEl.classList.remove('is-draft'); }
}
function restoreDraft(chatId){ const d = drafts[chatId] || ''; if(msgInput){ msgInput.value = d; lastValidInput = d; msgInput.classList.toggle('has-draft', !!d.trim()); autoGrow(); } }
function clearDraft(chatId){ delete drafts[chatId]; saveDrafts(); updateDraftInList(chatId); }
Object.keys(drafts).forEach(updateDraftInList);
window.saveCurrentDraft = saveCurrentDraft; window.clearDraft = clearDraft; window.restoreDraft = restoreDraft;

// ---------- 1. AVATAR ----------
$$('.chat-avatar').forEach(el => {
  if(el.classList.contains('has-image')) return;
  const name = (el.dataset.name || el.closest('.chat-item')?.querySelector('.chat-name')?.textContent || 'User').trim();
  const parts = name.split(/\s+/);
  const initials = parts.length === 1 ? parts[0][0] : parts[0][0] + parts[parts.length-1][0];
  let span = el.querySelector('.avatar-initials');
  if(!span){ span = document.createElement('span'); span.className = 'avatar-initials'; el.appendChild(span); }
  span.textContent = initials.toUpperCase().slice(0,2);
  let h = 0; for(let i = 0; i < name.length; i++) h += name.charCodeAt(i);
  el.style.background = avatarGradients[h % avatarGradients.length];
  el.style.setProperty('--ava-bg', avatarGradients[h % avatarGradients.length]);
});
$$('img').forEach(img => { if(img.src.includes('pravatar') || img.src.includes('konnekt.jfif') || img.src.includes('knnockt')) img.src = IMG; });

// ---------- 2. TOP BAR + 3-STATE PILL ----------
function applyTopBar(){ if(midChatsText) midChatsText.style.display = isMobile() ? 'flex' : 'none'; const t = $('.chat-tabs'); if(t) t.style.transform = 'none'; }
window.addEventListener('resize', applyTopBar); applyTopBar();

// ---------- 3. EMPTY STATE ----------
function applyEmptyState(){
  const isFirst = !hasSeenList;
  if(chatEmptyMobile) chatEmptyMobile.classList.toggle('show', isFirst && isMobile());
  if(chatContainer) chatContainer.style.display = (isFirst && isMobile()) ? 'none' : 'flex';
  if(chatLoadList) chatLoadList.classList.toggle('is-empty-mobile', isFirst && isMobile());
}
applyEmptyState();

// ---------- 4. SEARCH + TABS ----------
function applyFilters(){
  const q = (searchInput?.value || '').toLowerCase().trim();
  const active = $('.tab-btn.active')?.dataset.tab || 'all';
  $$('.chat-item', chatContainer).forEach(item => {
    if(nkIsGroupItem(item)) return;
    const name = item.querySelector('.chat-name')?.textContent.toLowerCase() || '';
    const user = (item.dataset.username || '').toLowerCase();
    const matchSearch = !q || name.includes(q) || user.includes(q);
    const matchTab = active === 'all' || active === 'chats';
    item.classList.toggle('hidden-by-search', !matchSearch);
    item.classList.toggle('hidden-by-tab', !matchTab);
  });
  if(titleEl) titleEl.textContent = active === 'chats' ? 'Chats' : 'All Chats';
}
searchInput?.addEventListener('input', applyFilters);
tabs.forEach(btn => btn.addEventListener('click', () => {
  if(btn.dataset.tab === 'groups') return;
  if(btn.dataset.tab === 'random') return;
  tabs.forEach(b => b.classList.remove('active')); btn.classList.add('active'); applyFilters();
}));
applyFilters(); window.applyFilters = applyFilters;

// ---------- 5. OPEN / CLOSE CHAT ----------
function openChat(item){
  if(!item) return;
  if(nkIsGroupItem(item)) return;
  if(currentChat) saveCurrentDraft();
  currentChat = item.dataset.chat || item.dataset.username || item.dataset.userId || 'joshua';
  try{ localStorage.setItem('konnekt_has_chats', '1'); }catch(e){} hasSeenList = true; applyEmptyState();
  $$('.chat-item').forEach(i => i.classList.remove('active')); item.classList.add('active');
  const name = item.querySelector('.chat-name')?.textContent || 'Joshua dayo';
  currentContactName = name; currentContactHandle = '@' + (item.dataset.username || name.replace(/\s+/g,'_').toLowerCase());
  const headerName = $('#chatHeaderName'); if(headerName) headerName.textContent = name;
  const statusEl = $('#chatHeaderStatus');
  if(statusEl){ statusEl.textContent = 'Online'; statusEl.classList.remove('group-status'); }
  const avData = nkAvatarFromItem(item);
  const profBorder = $('.profile-border', chatBg);
  if(profBorder) nkApplyAvatarTo(profBorder, avData);
  const contactProf = $('#contactInfoBg .contact-round-profile'); if(contactProf) nkApplyAvatarTo(contactProf, avData);
  if(chatEmptyState) chatEmptyState.hidden = true;
  if(chatBg) chatBg.hidden = false;
  if(chatRightWrap) chatRightWrap.classList.add('open');
  document.body.classList.add('chat-open');
  if(isMobile() && chatLoadList) chatLoadList.classList.add('mobile-hide');
  nkHideAllInfo(); closeStickerAndEmoji(); syncBlockUI(); restoreDraft(currentChat);
  requestAnimationFrame(()=>{ if(chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight; });
  showTyping(); refreshIcons();
}
function closeChat(){
  if(currentChat) saveCurrentDraft();
  document.body.classList.remove('chat-open');
  if(isMobile()){ chatRightWrap?.classList.remove('open'); chatLoadList?.classList.remove('mobile-hide'); }
  else { if(chatBg) chatBg.hidden = true; if(chatEmptyState) chatEmptyState.hidden = false; chatRightWrap?.classList.remove('open'); }
  exitSelectMode(); closeStickerAndEmoji(); nkHideAllInfo(); nkHideAllPopups();
}
window.closeChat = closeChat; window.openChat = openChat;
backBtn?.addEventListener('click', closeChat);
chatContainer?.addEventListener('click', e => {
  const item = e.target.closest('.chat-item'); if(!item) return;
  if(nkIsGroupItem(item)) return;
  openChat(item);
});

// ---------- BLOCK UI ----------
function syncBlockUI(){
  const item = $('.chat-item.active');
  const blocked = !!(item?.dataset.blocked === 'true' || item?.classList.contains('blocked-item'));
  chatBg?.classList.toggle('is-blocked', blocked);
  const bt = $('#blockedTakeover'); if(bt) bt.hidden = !blocked;
  if(chatInputBar) chatInputBar.style.display = blocked ? 'none' : 'flex';
  const bn = $('#blockedName'); if(bn) bn.textContent = nkCurrentName();
  const cba = $('#contactBlockedActions'); if(cba) cba.hidden = !blocked;
}
window.syncBlockUI = syncBlockUI;

// ---------- 6. iOS NOTIFY ----------
iosNotify?.addEventListener('click', () => {
  const user = iosNotify.dataset.notifyUser || 'alex';
  const item = $(`.chat-item[data-chat="${user}"]`) || $$('.chat-item:not(.hide-group)')[1];
  if(item) openChat(item);
  setTimeout(()=>{ msgInput?.focus(); }, 250);
  iosNotify.classList.add('hide'); setTimeout(()=> iosNotify.classList.remove('hide'), 300);
});

// ---------- 7. MOOD ----------
const moodStates = [
  { state:'playing', title:'Asiwaju', artist:'Ruger', sub:'Playing now • Spotify' },
  { state:'recent', title:'Chilling', artist:'Last vibe', sub:'Played 2 hours ago' },
  { state:'typed', title:'', artist:'', sub:'' }
];
function renderMood(i){
  const pills = $$('.mood-pill-mini', moodFloat); if(!pills.length) return;
  pills.forEach((p, idx) => { p.classList.toggle('active', idx === i); p.style.display = idx === i ? 'flex' : 'none'; });
  const d = moodStates[i];
  if($('#moodCardTitle')) $('#moodCardTitle').textContent = d.title;
  if($('#moodCardArtist')) $('#moodCardArtist').textContent = d.artist;
  if($('#moodCardTime')) $('#moodCardTime').textContent = d.sub;
  refreshIcons();
}
function startMoodCycle(){
  if(!moodFloat) return;
  renderMood(0); moodIndex = 0;
  moodTimer = setInterval(()=>{
    if(moodCardOpen) return;
    moodIndex++;
    if(moodIndex >= moodStates.length){
      moodFloat.style.opacity = '0'; moodFloat.style.pointerEvents = 'none';
      moodHideTimer = setTimeout(()=>{ moodIndex = 0; moodFloat.style.opacity = '1'; moodFloat.style.pointerEvents = 'auto'; renderMood(0); }, 1000);
      moodIndex = moodStates.length - 1;
    } else renderMood(moodIndex);
  }, 3000);
}
moodFloat?.addEventListener('click', e => {
  e.stopPropagation();
  const active = $('.mood-pill-mini.active', moodFloat); if(!active) return;
  if(active.dataset.state === 'typed') return;
  moodCardOpen = !moodFloat.classList.contains('open');
  moodFloat.classList.toggle('open', moodCardOpen);
  if(moodCardOpen) setTimeout(()=>{ moodFloat.classList.remove('open'); moodCardOpen = false; }, 3000);
});
document.addEventListener('click', e => { if(moodFloat && !moodFloat.contains(e.target)){ moodFloat.classList.remove('open'); moodCardOpen = false; } });
startMoodCycle(); window.moodPill = { showState: renderMood, states: moodStates };

// ---------- 8. INPUT ----------
function autoGrow(){
  if(!msgInput) return;
  msgInput.style.height = 'auto';
  const h = Math.min(msgInput.scrollHeight, 100);
  msgInput.style.height = h + 'px';
  if(chatInputBar) chatInputBar.style.minHeight = (62 + Math.max(0, h - 22)) + 'px';
  micBtn?.classList.toggle('sending', msgInput.value.trim().length > 0);
}
window.autoGrow = autoGrow;
msgInput?.addEventListener('input', () => {
  if(msgInput.value.length > 2000){
    msgInput.value = msgInput.value.slice(0, 2000);
    nkShowPopup('#tooLongPopup');
    autoGrow(); return;
  }
  lastValidInput = msgInput.value;
  msgInput.classList.toggle('has-draft', !!msgInput.value.trim());
  saveCurrentDraft(); autoGrow();
});
msgInput?.addEventListener('focus', autoGrow);
msgInput?.addEventListener('keydown', e => {
  if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); if(msgInput.value.trim()){ sendTextMessage(msgInput.value.trim()); window.resetInputBar(); } }
});
window.resetInputBar = () => { if(!msgInput) return; msgInput.value = ''; lastValidInput = ''; msgInput.classList.remove('has-draft'); msgInput.style.height = 'auto'; micBtn?.classList.remove('sending'); if(currentChat) clearDraft(currentChat); };
$('#draftClearBtn')?.addEventListener('click', () => { if(msgInput) msgInput.value = ''; window.resetInputBar(); });
function sendTextMessage(text){
  // FIX: Use Reaction reply if Main pendingReply empty - Reaction owns reply state
  let quote = null;
  if(pendingReply) quote = { name: pendingReply.name, text: pendingReply.text, thumb: pendingReply.thumb };
  else if(window.getCurrentReplyData){
    const r = window.getCurrentReplyData();
    if(r) quote = { name: r.name, text: r.text, thumb: r.thumb };
  }
  pendingReply = null;
  if(window.clearReplyData) window.clearReplyData();
  replyPreview?.classList.remove('show');
  replyPreview?.classList.add('hidden');
  if(replyPreview) replyPreview.hidden = true;
  addMessage(text, 'sender', { quote });
}
window.sendTextMessage = sendTextMessage;
document.addEventListener('click', e => {
  const b = e.target.closest('#tooLongPopup [data-too-long]'); if(!b) return;
  if(b.dataset.tooLong === 'cancel'){ if(msgInput) msgInput.value = lastValidInput; }
  nkHidePopup('#tooLongPopup');
});

// ---------- 9. ADD MESSAGE + TICK - GLOBAL, NO IIFE ----------
function addMessage(text, owner, opts = {}){
  if(!chatMessages) return null;
  const id = 'msg' + Date.now() + Math.floor(Math.random()*1000);
  const row = document.createElement('div');
  row.className = `msg-row ${owner}`; row.dataset.messageId = id; row.dataset.owner = owner; row.dataset.msgType = 'text';
  const quote = opts.quote ? `<div class="quoted-msg"><span class="quoted-name">${opts.quote.name || 'You'}</span><span class="quoted-text">${opts.quote.text || ''}</span></div>` : '';
  const isLong = text.length > 180;
  row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble ${owner === 'sender' ? 'sender-bubble' : 'receiver-bubble'}">${quote}<p class="msg-text ${isLong ? 'long-text' : ''}"></p>${isLong ? '<button class="read-more-btn show" data-target="">Read More</button>' : ''}<span class="msg-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`;
  const txtEl = row.querySelector('.msg-text'); txtEl.id = 'msgText-' + id; txtEl.textContent = text;
  const rm = row.querySelector('.read-more-btn'); if(rm) rm.dataset.target = txtEl.id;
  const typing = $('#typingIndicator');
  if(typing) chatMessages.insertBefore(row, typing); else chatMessages.appendChild(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  bindRow(row); refreshIcons();
  // FIX TICK: Always schedule, even if row removed later setTick guards null
  setTimeout(()=> setTick(row, 'single'), 800);
  setTimeout(()=> setTick(row, 'double-grey'), 1800);
  setTimeout(()=> setTick(row, 'double-blue'), 3200);
  return row;
}
function setTick(row, type){
  if(!row || !row.isConnected) return;
  const meta = row.querySelector('.msg-meta'); if(!meta) return;
  let icon = meta.querySelector('.tick-icon');
  if(!icon){ icon = document.createElement('i'); meta.appendChild(icon); }
  icon.className = 'tick-icon ' + (type === 'single' ? 'single' : type === 'double-grey' ? 'grey' : 'blue');
  icon.setAttribute('data-lucide', type === 'single' ? 'check' : 'check-check');
  refreshIcons();
}
window.addMessage = addMessage; window.setTick = setTick;

// ---------- 10. FLOATING DATE + SCROLL ----------
function initFloating(){
  if(!chatMessages || !floatingDate) return;
  const sticky = $('#stickyDateDivider'); if(sticky) sticky.remove();
  chatMessages.addEventListener('scroll', () => {
    const seps = $$('.date-sep', chatMessages); let cur = null;
    seps.forEach(sep => { const r = sep.getBoundingClientRect(); const cr = chatMessages.getBoundingClientRect(); if(r.top <= cr.top + 100) cur = sep.dataset.date; });
    if(cur){ floatingDate.textContent = cur; floatingDate.classList.add('show'); clearTimeout(floatingTimeout); floatingTimeout = setTimeout(()=> floatingDate.classList.remove('show'), 1500); }
  }, { passive:true });
  chatMessages.addEventListener('scroll', () => {
    const nearBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 120;
    if(scrollBtn){ scrollBtn.hidden = nearBottom; scrollBtn.classList.toggle('show', !nearBottom); }
    const sc = $('#scrollNewCount'); if(nearBottom && sc) sc.textContent = '0';
  }, { passive:true });
}
initFloating();
scrollBtn?.addEventListener('click', () => { if(chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight; });

// ---------- 11. TYPING ----------
window.showTyping = () => {
  const one = $('#typingIndicator');
  if(one){ one.classList.add('show', 'always-show'); one.style.display = 'flex'; }
  if(chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight;
};
window.hideTyping = () => { const one = $('#typingIndicator'); if(one) one.style.display = 'none'; };
setTimeout(()=> window.showTyping(), 300);

// ---------- 12. READ MORE ----------
document.addEventListener('click', e => {
  const btn = e.target.closest('.read-more-btn'); if(!btn) return;
  if(btn.id === 'contactAboutReadMore'){
    const target = document.getElementById('contactAboutText'); if(!target) return;
    const exp = target.classList.toggle('expanded');
    btn.textContent = exp ? 'Read Less' : 'Read More';
    return;
  }
  if(btn.id === 'groupAboutReadMore') return;
  const target = document.getElementById(btn.dataset.target); if(!target) return;
  const exp = target.classList.toggle('expanded');
  btn.textContent = exp ? 'Read Less' : 'Read More';
});

// ---------- 13. HOLD - NO COPY FOR IMAGE / STICKER / VOICE ----------
function positionPill(row){
  if(!poppedContainer || !row) return;
  const text = row.querySelector('p')?.innerText || '';
  const isLong = text.length > 80 || row.offsetHeight > 130;
  poppedContainer.classList.toggle('long-msg', isLong);
  poppedContainer.classList.toggle('short-msg', !isLong);
  const isMedia = nkIsMediaRow(row);
  const isSticker = nkIsStickerRow(row);
  const isVoice = nkIsVoiceRow(row);
  const isText = nkIsTextRow(row);
  const copyBtn = $('[data-action="copy"]', poppedContainer);
  const saveBtn = $('[data-action="save"]', poppedContainer);
  const favBtn = $('[data-action="favorite"]', poppedContainer);
  if(copyBtn) copyBtn.hidden = !isText;
  if(saveBtn) saveBtn.hidden = !isMedia;
  if(favBtn){
    favBtn.style.display = isSticker ? 'flex' : 'none';
    favBtn.hidden = !isSticker;
    if(isSticker){
      const isFav = nkIsFavSticker(row);
      const label = favBtn.querySelector('span') || favBtn;
      label.textContent = isFav ? 'Remove Sticker from Favorites' : 'Add Sticker to Favorites';
      favBtn.dataset.favState = isFav ? 'remove' : 'add';
    }
  }
  poppedContainer.dataset.holdType = isMedia ? 'media' : isSticker ? 'sticker' : isVoice ? 'voice' : 'text';
}
function openHold(row){
  if(!row) return;
  if(row.classList.contains('no-actions') || row.classList.contains('call-row') || row.classList.contains('deleted-row')) return;
  if(row.classList.contains('hide-group')) return;
  currentHoldRow = row; window.nkCurrentHoldRow = row;
  positionPill(row);
  if(poppedClone && row.querySelector('.bubble')) poppedClone.innerHTML = row.querySelector('.bubble').outerHTML;
  if(emojiReactBar) emojiReactBar.classList.add('show');
  poppedContainer?.classList.add('active');
  focusOverlay?.classList.add('active');
  chatBg?.classList.add('focus-mode');
  refreshIcons();
}
function closeHold(){
  poppedContainer?.classList.remove('active');
  focusOverlay?.classList.remove('active');
  chatBg?.classList.remove('focus-mode');
  emojiReactBar?.classList.remove('show');
  emojiPickerPanel?.classList.remove('show');
  currentHoldRow = null; window.nkCurrentHoldRow = null;
}
window.openHold = openHold; window.closeHold = closeHold; window.nkCloseHoldPill = closeHold;
focusOverlay?.addEventListener('click', closeHold);
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeHold(); });
function bindRow(row){
  if(!row || row.dataset.bound) return; row.dataset.bound = '1';
  row.addEventListener('click', e => {
    if(e.target.closest('.msg-reaction-badge')) return;
    if(chatBg?.classList.contains('select-mode')){ toggleSelect(row); return; }
    if(nkIsMediaRow(row)){ nkOpenMediaPreview(row); return; }
  });
  row.addEventListener('contextmenu', e => {
    if(row.classList.contains('no-actions') || row.classList.contains('call-row') || row.classList.contains('deleted-row')) return;
    e.preventDefault(); openHold(row);
  });
  row.addEventListener('touchstart', e => {
    if(row.classList.contains('no-actions')) return;
    isHolding = true; longPressTimer = setTimeout(()=>{ if(isHolding) openHold(row); }, 480);
  }, { passive:true });
  row.addEventListener('touchend', () => { isHolding = false; clearTimeout(longPressTimer); }, { passive:true });
  row.addEventListener('touchmove', () => { isHolding = false; clearTimeout(longPressTimer); }, { passive:true });
  const badge = row.querySelector('.msg-reaction-badge');
  badge?.addEventListener('click', e => { e.stopPropagation(); currentReactionRow = row; window.nkCurrentReactionRow = row; if(reactionPopup) reactionPopup.classList.add('show'); });
}
$$('.msg-row').forEach(bindRow);
window.positionPillSmart = positionPill; window.bindRow = bindRow;

// ---------- 14. REACTION + EMOJI PICKER ----------
const EMOJIS = ['❤️','😂','😮','😢','🙏','🔥','👍','👎','😍','😡','🥺','👏','💯','😅','🤔','🎉','😭','🙌','😇','🤣','😘','😴','👀','💔','✨','🌹','👋','🤝','😎','🫡'];
function buildEmojiGrid(){
  if(!emojiPickerGrid) return;
  emojiPickerGrid.innerHTML = '';
  EMOJIS.forEach(em => {
    const b = document.createElement('button'); b.textContent = em; b.type = 'button';
    b.addEventListener('click', () => { if(currentReactionRow) setReaction(currentReactionRow, em); else if(currentHoldRow) setReaction(currentHoldRow, em); emojiPickerPanel?.classList.remove('show'); closeHold(); });
    emojiPickerGrid.appendChild(b);
  });
}
buildEmojiGrid();
function setReaction(row, emoji){ const badge = row.querySelector('.msg-reaction-badge'); if(!badge) return; badge.textContent = emoji; badge.classList.add('show'); badge.dataset.reaction = emoji; }
function removeReaction(row){ const badge = row.querySelector('.msg-reaction-badge'); if(!badge) return; badge.textContent = ''; badge.classList.remove('show'); delete badge.dataset.reaction; }
window.setReaction = setReaction; window.removeReaction = removeReaction;
$$('.emoji-react-bar button[data-emoji]').forEach(b => b.addEventListener('click', () => { if(currentHoldRow) setReaction(currentHoldRow, b.dataset.emoji); closeHold(); }));
$('#emojiPlusBtn')?.addEventListener('click', () => { emojiPickerPanel?.classList.add('show'); chatBg?.classList.add('emoji-open'); });
$('#emojiStickerBtn')?.addEventListener('click', (e) => {
  e.preventDefault(); e.stopPropagation();
  stickerJustOpenedAt = Date.now();
  emojiPickerPanel?.classList.remove('show'); chatBg?.classList.remove('emoji-open');
  if(!stickerPanel) { showToast('Sticker panel not found'); return; }
  const willShow = !stickerPanel.classList.contains('show');
  stickerPanel.classList.toggle('show', willShow);
  chatBg?.classList.toggle('sticker-open', willShow);
  if(willShow){
    if(msgInput) msgInput.blur();
    if(window.renderStickers) window.renderStickers();
    refreshIcons();
  }
});
$('#emojiPickerClose')?.addEventListener('click', () => { emojiPickerPanel?.classList.remove('show'); chatBg?.classList.remove('emoji-open'); });
function closeStickerAndEmoji(){ if(stickerPanel) stickerPanel.classList.remove('show'); if(emojiPickerPanel) emojiPickerPanel.classList.remove('show'); chatBg?.classList.remove('sticker-open', 'emoji-open'); }
window.closeStickerAndEmoji = closeStickerAndEmoji;
$$('[data-reaction-action]').forEach(b => b.addEventListener('click', () => {
  const row = currentReactionRow || window.nkCurrentReactionRow; if(!row) return;
  if(b.dataset.reactionAction === 'remove') removeReaction(row); else emojiPickerPanel?.classList.add('show');
  reactionPopup?.classList.remove('show');
}));
document.addEventListener('click', e => { if(reactionPopup && !reactionPopup.contains(e.target) && !e.target.closest('.msg-reaction-badge')) reactionPopup.classList.remove('show'); });

// ---------- 15. ACTION PILL ----------
$$('#messageActionPill button').forEach(btn => btn.addEventListener('click', () => {
  const act = btn.dataset.action; const row = currentHoldRow; if(!row) return;
  if(act === 'copy'){
    if(!nkCanCopyRow(row)){ showToast('You cannot copy image / sticker / voice'); closeHold(); return; }
    const t = row.querySelector('.msg-text')?.innerText || '';
    navigator.clipboard?.writeText(t); showToast('Copied');
  }
  if(act === 'save'){
    if(!nkIsMediaRow(row)){ showToast('Nothing to save'); closeHold(); return; }
    nkSaveMedia(row);
  }
  if(act === 'reply'){
    const t = row.querySelector('.msg-text')?.innerText || row.querySelector('.img-caption-text')?.innerText || '';
    const name = row.classList.contains('sender') ? 'You' : nkCurrentName();
    pendingReply = { name, text: t || 'Photo' };
    const rn = $('#replyPreviewName'); if(rn) rn.textContent = name;
    const rt = $('#replyPreviewText'); if(rt) rt.textContent = t || 'Photo';
    const rth = $('#replyPreviewThumb'); if(rth) rth.style.display = 'none';
    if(replyPreview){ replyPreview.hidden = false; replyPreview.classList.remove('hidden'); replyPreview.classList.add('show'); }
    if(msgInput) msgInput.focus();
  }
  if(act === 'react'){ emojiPickerPanel?.classList.add('show'); return; }
  if(act === 'select'){ enterSelectMode(); if(row) toggleSelect(row); closeHold(); return; }
  if(act === 'favorite'){
    if(!nkIsStickerRow(row)){ showToast('Only stickers can be favorited'); closeHold(); return; }
    const nowFav = nkToggleFavSticker(row);
    if(window.renderStickers) window.renderStickers();
    showToast(nowFav ? 'Added to Favorites' : 'Removed from Favorites');
    positionPill(row);
  }
  if(act === 'delete'){ closeHold(); openDeleteBar([row]); return; }
  if(act !== 'react' && act !== 'favorite') closeHold();
  if(act === 'favorite') closeHold();
}));
$('#replyPreviewClose')?.addEventListener('click', () => { pendingReply = null; if(window.clearReplyData) window.clearReplyData(); if(replyPreview){ replyPreview.hidden = true; replyPreview.classList.add('hidden'); replyPreview.classList.remove('show'); } });

// ---------- 16. SELECT MODE ----------
function getSelectedRows(){
  // FIX: Map selectedIds -> real DOM rows, in DOM order
  const rows = [];
  $$('.msg-row', chatMessages).forEach(r => { if(selectedIds.has(r.dataset.messageId)) rows.push(r); });
  // Fallback: if selectedIds empty but rows have .selected class
  if(!rows.length){
    $$('.msg-row.selected', chatMessages).forEach(r => rows.push(r));
  }
  return rows;
}
function enterSelectMode(){
  chatBg?.classList.add('select-mode', 'select-mode-active');
  $$('.msg-row').forEach(r => { if(!r.classList.contains('hide-group')) r.classList.add('select-mode'); });
  updateSelectedPill();
  // Show delete bar hint only when at least 1 selected - delete bar itself opens on Delete tap
}
function exitSelectMode(){
  chatBg?.classList.remove('select-mode', 'select-mode-active');
  $$('.msg-row').forEach(r => { r.classList.remove('select-mode', 'selected'); r.querySelector('.select-circle')?.classList.remove('selected'); });
  selectedIds.clear(); updateSelectedPill();
  if(deleteBar){ deleteBar.classList.remove('show'); deleteBar.hidden = true; }
  deleteTargetRows = [];
}
function toggleSelect(row){
  const id = row.dataset.messageId;
  const sel = row.classList.toggle('selected');
  row.querySelector('.select-circle')?.classList.toggle('selected', sel);
  if(sel) selectedIds.add(id); else selectedIds.delete(id);
  updateSelectedPill();
  if(selectedIds.size === 0) exitSelectMode();
}
function updateSelectedPill(){
  if(!selectedPill) return;
  selectedPill.classList.toggle('show', selectedIds.size > 0);
  if(selectedCount) selectedCount.textContent = selectedIds.size;
}
headerCancelBtn?.addEventListener('click', exitSelectMode);
// FIX: Selected Pill has Delete button in HTML - clicking it must open Delete Bar with selected rows
document.addEventListener('click', e => {
  const delBtn = e.target.closest('#selectedPill [data-action="delete"], #selectedPill .delete-btn, [data-open-delete-bar]');
  if(!delBtn) return;
  e.preventDefault(); e.stopPropagation();
  const rows = getSelectedRows();
  if(!rows.length){ showToast('Select a message first'); return; }
  openDeleteBar(rows);
});
window.enterSelectMode = enterSelectMode; window.exitSelectMode = exitSelectMode; window.toggleSelect = toggleSelect; window.getSelectedRows = getSelectedRows;

// ---------- 17. DELETE BAR - FIXED - DELEGATION, NOT onclick ----------
// WHY OLD FAILED: opt.onclick was set once at load, when deleteBar was hidden / null.
// NEW: One document listener for [data-delete] inside #deleteActionBar.
// Works for: Hold Pill Delete (1 row) + Select Mode Delete (many rows) + HTML static buttons.
function openDeleteBar(rows){
  const list = (rows && rows.length) ? rows : getSelectedRows();
  if(!list.length){ showToast('Select a message first'); return; }
  deleteTargetRows = list;
  const owners = list.map(r => r.dataset.owner);
  const hasSender = owners.includes('sender');
  const hasReceiver = owners.includes('receiver');
  let scope = 'sender-only';
  if(!hasSender && hasReceiver) scope = 'receiver-only';
  else if(hasSender && hasReceiver) scope = 'mixed';
  const bar = $('#deleteActionBar') || deleteBar;
  if(!bar){ showToast('Delete bar not found'); return; }
  bar.dataset.scope = scope;
  bar.hidden = false;
  bar.classList.remove('hidden');
  bar.classList.add('show');
  // Show / hide Everyone button based on scope - use query inside bar, not stale var
  const everyBtn = bar.querySelector('[data-delete="everyone"]');
  if(everyBtn){
    // Only your own message(s) can go to Everyone. If any receiver msg dey, hide Everyone.
    everyBtn.style.display = (scope === 'receiver-only' || scope === 'mixed') ? 'none' : '';
    everyBtn.hidden = (scope === 'receiver-only' || scope === 'mixed');
  }
  const meBtn = bar.querySelector('[data-delete="me"]');
  if(meBtn){ meBtn.style.display = ''; meBtn.hidden = false; }
  refreshIcons();
}
window.openDeleteBar = openDeleteBar;

function doDeleteForMe(){
  const rows = deleteTargetRows.length ? deleteTargetRows : getSelectedRows();
  if(!rows.length) return;
  rows.forEach(r => {
    const b = r.querySelector('.bubble'); if(!b) return;
    // FIX: Delete For Me = "You deleted this message" - only you see am
    b.innerHTML = '<i data-lucide="trash-2"></i><p>You deleted this message</p>';
    b.classList.add('deleted-bubble');
    r.classList.add('deleted-row');
    r.dataset.deletedFor = 'me';
  });
  showToast('Deleted for you');
  closeDeleteBarAndExit();
}
function doDeleteForEveryone(){
  const rows = deleteTargetRows.length ? deleteTargetRows : getSelectedRows();
  if(!rows.length) return;
  const bar = $('#deleteActionBar') || deleteBar;
  const scope = bar?.dataset.scope || 'sender-only';
  // Safety: If scope says receiver-only / mixed, only sender rows can go to Everyone
  const target = (scope === 'mixed') ? rows.filter(r => r.dataset.owner === 'sender') : rows;
  target.forEach(r => {
    const b = r.querySelector('.bubble'); if(!b) return;
    // FIX: Delete For Everyone = "This message was deleted" - both see am
    b.innerHTML = '<i data-lucide="trash-2"></i><p>This message was deleted</p>';
    b.classList.add('deleted-bubble');
    r.classList.add('deleted-row');
    r.dataset.deletedFor = 'everyone';
  });
  showToast('Deleted for everyone');
  closeDeleteBarAndExit();
}
function closeDeleteBarAndExit(){
  const bar = $('#deleteActionBar') || deleteBar;
  if(bar){ bar.classList.remove('show'); bar.hidden = true; bar.classList.add('hidden'); }
  // Keep selected rows visible as deleted, but exit select mode UI
  const wasSelecting = selectedIds.size > 0;
  exitSelectMode();
  refreshIcons();
  if(!wasSelecting && deleteTargetRows.length) deleteTargetRows = [];
}
// FIX: Delegation - this is the ONLY handler for Delete buttons. No onclick anywhere else.
document.addEventListener('click', (e) => {
  const btn = e.target.closest('#deleteActionBar [data-delete], #deleteActionBar .delete-opt');
  if(!btn) return;
  e.preventDefault(); e.stopPropagation();
  const kind = btn.dataset.delete || (btn.textContent.toLowerCase().includes('everyone') ? 'everyone' : 'me');
  if(kind === 'me') doDeleteForMe();
  else if(kind === 'everyone') doDeleteForEveryone();
  else if(btn.dataset.delete === 'cancel' || btn.classList.contains('delete-cancel')){
    const bar = $('#deleteActionBar') || deleteBar;
    if(bar){ bar.classList.remove('show'); bar.hidden = true; }
    deleteTargetRows = [];
  }
});
// FIX: Close Delete Bar with X / Cancel / backdrop
document.addEventListener('click', (e) => {
  const closeBtn = e.target.closest('#deleteActionBar [data-close-delete], #deleteActionBar [data-delete="cancel"]');
  if(!closeBtn) return;
  e.preventDefault(); e.stopPropagation();
  const bar = $('#deleteActionBar') || deleteBar;
  if(bar){ bar.classList.remove('show'); bar.hidden = true; }
  deleteTargetRows = [];
});
window.doDeleteForMe = doDeleteForMe; window.doDeleteForEveryone = doDeleteForEveryone;

// ---------- 18. PLUS / SEND FILE ----------
$('#inputPlusBtn')?.addEventListener('click', e => { e.stopPropagation(); $('#plusPillMenu')?.classList.toggle('show'); });
document.addEventListener('click', e => {
  if(e.target.closest('#plusPillMenu') || e.target.closest('#inputPlusBtn')) return;
  if(stickerPanel?.classList.contains('show') && Date.now() - stickerJustOpenedAt < 300) return;
  $('#plusPillMenu')?.classList.remove('show');
  if(stickerPanel?.classList.contains('show') && !e.target.closest('#stickerBorderPanel') && !e.target.closest('#emojiStickerBtn') && !e.target.closest('#chatInputBar')){
    stickerPanel.classList.remove('show'); chatBg?.classList.remove('sticker-open');
  }
});
$$('#plusPillMenu [data-action]').forEach(b => b.addEventListener('click', () => {
  const a = b.dataset.action; $('#plusPillMenu')?.classList.remove('show');
  if(a === 'send-file'){ $('#galleryInput')?.click(); return; }
  if(a === 'create-file'){ $('#galleryInput')?.click(); return; }
  if(a === 'camera'){ const inp = $('#cameraInput'); if(inp) inp.click(); }
  if(a === 'create-sticker'){ const cp = $('#createStickerPage'); if(cp) cp.classList.add('show'); }
}));
$$('[data-close-send-file]').forEach(b => b.addEventListener('click', () => { const sf = $('#sendFileBg'); if(sf) sf.hidden = true; }));
$$('[data-open-gallery]').forEach(b => b.addEventListener('click', () => { const sf = $('#sendFileBg'); if(sf) sf.hidden = true; $('#galleryInput')?.click(); }));
$$('[data-open-camera]').forEach(b => b.addEventListener('click', () => { const sf = $('#sendFileBg'); if(sf) sf.hidden = true; $('#cameraInput')?.click(); }));
$('#stickerPanelClose')?.addEventListener('click', () => { stickerPanel?.classList.remove('show'); chatBg?.classList.remove('sticker-open'); });
$('#stickerAddBox')?.addEventListener('click', () => {
  stickerPanel?.classList.remove('show'); chatBg?.classList.remove('sticker-open');
  const m = $('#chatStickerSelectMode'); if(m){ m.hidden = false; m.classList.add('active', 'show'); }
  if(window.nkRenderChatStickersSelect) window.nkRenderChatStickersSelect();
});
$('#previewClose')?.addEventListener('click', () => { const o = $('#imagePreviewOverlay'); if(o){ o.classList.remove('show'); o.hidden = true; } });
$('#previewCancelText')?.addEventListener('click', () => { const o = $('#imagePreviewOverlay'); if(o){ o.classList.remove('show'); o.hidden = true; } });
$('#videoFullClose')?.addEventListener('click', () => $('#videoFullOverlay')?.classList.remove('show'));
$('#createStickerClose')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });
$('#createStickerBack')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });
$('#createCancelBtn')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });

// ---------- 18B. GALLERY / CAMERA + IMAGE LOADING ----------
// FIX: Image/Video get Loading State like Sticker/Voice BEFORE ticks.
function handlePickedFile(file){
  if(!file) return;
  window.nkPendingPreviewFile = file;
  const ov = $('#imagePreviewOverlay'); if(ov) nkShow(ov);
  const img = $('#previewImage'); const vid = $('#previewVideo');
  if(file.type.startsWith('image')){ if(img){ img.src = URL.createObjectURL(file); img.style.display = 'block'; } if(vid) vid.style.display = 'none'; }
  if(file.type.startsWith('video')){ if(vid){ vid.src = URL.createObjectURL(file); vid.style.display = 'block'; } if(img) img.style.display = 'none'; }
}
$('#galleryInput')?.addEventListener('change', e => { handlePickedFile(e.target.files[0]); e.target.value = ''; });
$('#cameraInput')?.addEventListener('change', e => { handlePickedFile(e.target.files[0]); e.target.value = ''; });
$('#previewSendBtn')?.addEventListener('click', () => {
  if(window.nkReactionPreviewHandled) return;
  const ov = $('#imagePreviewOverlay'); if(ov){ ov.classList.remove('show'); ov.hidden = true; }
  const f = window.nkPendingPreviewFile;
  if(f){ addMediaMessage(f); window.nkPendingPreviewFile = null; } else showToast('Sent');
});
function addMediaMessage(file){
  if(!chatMessages) return null;
  const id = 'msgMedia' + Date.now() + Math.floor(Math.random()*1000);
  const isVid = file.type.startsWith('video');
  const url = URL.createObjectURL(file);
  const row = document.createElement('div');
  row.className = 'msg-row sender'; row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = isVid ? 'video' : 'image';
  const caption = $('#captionInput')?.value?.trim() || '';
  const loadingHtml = `<div class="media-loading-overlay"><div class="media-loading-circle"><i data-lucide="download" class="media-download-icon"></i><i data-lucide="rotate-ccw" class="media-retry-icon"></i><svg class="media-progress-ring" viewBox="0 0 48 48"><circle class="media-progress-bg" cx="24" cy="24" r="20"></circle><circle class="media-progress-fill" cx="24" cy="24" r="20"></circle></svg><span class="media-loading-percent">0%</span></div></div>`;
  if(isVid){
    row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble video-bubble with-caption is-loading"><div class="video-wrap"><video src="${url}" playsinline></video><button class="video-play-center"><i data-lucide="play"></i></button>${loadingHtml}</div>${caption ? `<div class="img-caption-wrap"><p class="img-caption-text"></p></div>` : ''}<span class="msg-meta over-image"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`;
  } else {
    row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble image-bubble with-caption is-loading"><div class="img-wrap"><img src="${url}" alt="">${loadingHtml}</div>${caption ? `<div class="img-caption-wrap"><p class="img-caption-text"></p></div>` : ''}<span class="msg-meta over-image"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`;
  }
  if(caption){ const capEl = row.querySelector('.img-caption-text'); if(capEl) capEl.textContent = caption; }
  const typing = $('#typingIndicator');
  if(typing) chatMessages.insertBefore(row, typing); else chatMessages.appendChild(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  bindRow(row); refreshIcons();
  if($('#captionInput')) $('#captionInput').value = '';
  // FIX: Loading BEFORE ticks - same as Sticker/Voice
  const bubble = row.querySelector('.bubble');
  if(window.simulateMediaLoading){
    window.simulateMediaLoading(bubble, () => {
      setTimeout(()=> setTick(row, 'single'), 300);
      setTimeout(()=> setTick(row, 'double-grey'), 1200);
      setTimeout(()=> setTick(row, 'double-blue'), 2400);
    });
  } else {
    setTimeout(()=> setTick(row, 'single'), 800);
    setTimeout(()=> setTick(row, 'double-grey'), 1800);
    setTimeout(()=> setTick(row, 'double-blue'), 3200);
  }
  return row;
}
window.addMediaMessage = addMediaMessage;

// ---------- 19. VOICE - CLICK ONCE, REAL, Play=Pause ----------
let voiceRecorder = null, voiceChunks = [], voiceStream = null, voiceTimerInt = null, isRecording = false, voiceStart = 0, voiceSec = 0;
function animateVoiceWave(){
  const wave = $('#voiceWaveBig'); if(!wave) return;
  wave.querySelectorAll('span').forEach(sp => { sp.style.height = (8 + Math.random() * 22) + 'px'; });
}
async function startVoice(){
  if(msgInput?.value.trim()){ sendTextMessage(msgInput.value.trim()); window.resetInputBar(); return; }
  if(isRecording){ showToast('Already recording - tap Send'); return; }
  const ov = $('#voiceRecordingOverlay'); if(ov) ov.classList.add('show');
  const t0 = $('#voiceTimer'); if(t0) t0.textContent = '0:00';
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ showToast('Mic not supported - use HTTPS / Chrome'); if(ov) ov.classList.remove('show'); return; }
  try{
    const stream = await navigator.mediaDevices.getUserMedia({ audio:true });
    voiceStream = stream; voiceChunks = []; voiceSec = 0; voiceStart = Date.now();
    let mime = '';
    if(window.MediaRecorder && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mime = 'audio/webm;codecs=opus';
    else if(window.MediaRecorder && MediaRecorder.isTypeSupported('audio/webm')) mime = 'audio/webm';
    else if(window.MediaRecorder && MediaRecorder.isTypeSupported('audio/mp4')) mime = 'audio/mp4';
    voiceRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    voiceRecorder.ondataavailable = e => { if(e.data && e.data.size > 0) voiceChunks.push(e.data); };
    voiceRecorder.onerror = () => { showToast('Recording error - try again'); };
    voiceRecorder.start(100);
    isRecording = true;
    showToast('Recording... tap Send to send');
    if(voiceTimerInt) clearInterval(voiceTimerInt);
    voiceTimerInt = setInterval(()=>{
      voiceSec = Math.floor((Date.now() - voiceStart) / 1000);
      const m = Math.floor(voiceSec / 60), s = voiceSec % 60;
      const timerEl = $('#voiceTimer'); if(timerEl) timerEl.textContent = `${m}:${String(s).padStart(2,'0')}`;
      animateVoiceWave();
    }, 200);
    if(navigator.vibrate) navigator.vibrate(30);
  }catch(err){
    showToast('Mic permission denied - allow mic, then try again');
    isRecording = false;
    if(ov) ov.classList.remove('show');
    cleanupVoiceStream();
  }
}
function cleanupVoiceStream(){
  if(voiceStream){ try{ voiceStream.getTracks().forEach(t => t.stop()); }catch(e){} voiceStream = null; }
  if(voiceTimerInt) clearInterval(voiceTimerInt);
  voiceTimerInt = null;
}
function stopVoice(sendIt){
  if(!isRecording && !voiceRecorder){ const ov = $('#voiceRecordingOverlay'); if(ov) ov.classList.remove('show'); return; }
  const shouldSend = sendIt;
  const sec = voiceSec;
  const rec = voiceRecorder;
  if(!rec || rec.state === 'inactive'){
    cleanupVoiceStream(); isRecording = false;
    const ov2 = $('#voiceRecordingOverlay'); if(ov2) ov2.classList.remove('show');
    if(shouldSend && sec >= 1 && voiceChunks.length > 0){
      const blob = new Blob(voiceChunks, { type:'audio/webm' });
      sendVoiceMessage(URL.createObjectURL(blob), sec);
    }
    voiceChunks = []; voiceSec = 0; return;
  }
  rec.onstop = () => {
    cleanupVoiceStream(); isRecording = false;
    const ov = $('#voiceRecordingOverlay'); if(ov) ov.classList.remove('show');
    if(shouldSend && sec >= 1 && voiceChunks.length > 0){
      const blob = new Blob(voiceChunks, { type: rec.mimeType || 'audio/webm' });
      sendVoiceMessage(URL.createObjectURL(blob), sec);
    } else if(shouldSend && sec < 1){ showToast('Hold a little longer'); }
    voiceChunks = []; voiceSec = 0; voiceRecorder = null;
  };
  try{ rec.stop(); }catch(e){ cleanupVoiceStream(); isRecording = false; }
}
function sendVoiceMessage(url, sec){
  if(!chatMessages) return null;
  const id = 'msgVoice' + Date.now() + Math.floor(Math.random()*1000);
  const timeStr = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2,'0')}`;
  const row = document.createElement('div');
  row.className = 'msg-row sender'; row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = 'voice';
  row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble sender-bubble voice-bubble is-loading"><div class="voice-play-area"><button class="voice-play-btn" data-playing="0"><i data-lucide="play"></i></button><div class="media-loading-overlay voice-loading-overlay"><div class="media-loading-circle"><i data-lucide="download" class="media-download-icon"></i><i data-lucide="rotate-ccw" class="media-retry-icon"></i><svg class="media-progress-ring" viewBox="0 0 48 48"><circle class="media-progress-bg" cx="24" cy="24" r="20"></circle><circle class="media-progress-fill" cx="24" cy="24" r="20"></circle></svg><span class="media-loading-percent">0%</span></div></div></div><div class="voice-wave"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div><span class="voice-duration">0:00</span><span class="msg-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span><audio src="${url}" preload="auto"></audio></div>`;
  const typing = $('#typingIndicator'); if(typing) chatMessages.insertBefore(row, typing); else chatMessages.appendChild(row);
  bindRow(row); refreshIcons(); chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior:'smooth' });
  const bubble = row.querySelector('.bubble');
  if(window.simulateMediaLoading) window.simulateMediaLoading(bubble, () => {
    const durEl = row.querySelector('.voice-duration'); if(durEl) durEl.textContent = timeStr;
    setTimeout(()=> setTick(row, 'single'), 300); setTimeout(()=> setTick(row, 'double-grey'), 1200); setTimeout(()=> setTick(row, 'double-blue'), 2400);
  });
  else { const durEl = row.querySelector('.voice-duration'); if(durEl) durEl.textContent = timeStr; }
  return row;
}
window.addVoiceMessage = sendVoiceMessage;
micBtn?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); startVoice(); });
$('#voiceCancelBtn')?.addEventListener('click', (e) => { e.stopPropagation(); stopVoice(false); });
$('#voiceSendBtn')?.addEventListener('click', (e) => { e.stopPropagation(); stopVoice(true); });
$('#voiceStopBtn')?.addEventListener('click', (e) => { e.stopPropagation(); stopVoice(false); });
document.addEventListener('click', e => {
  const pb = e.target.closest('.voice-play-btn'); if(!pb) return;
  e.stopPropagation();
  const bubble = pb.closest('.voice-bubble'); if(!bubble) return;
  const audio = bubble.querySelector('audio');
  if(!audio || !audio.src){ showToast('No voice file'); return; }
  const isPlaying = pb.dataset.playing === '1';
  $$('.voice-bubble audio').forEach(a => { if(a !== audio) a.pause(); });
  $$('.voice-play-btn').forEach(b => { if(b !== pb){ b.dataset.playing = '0'; setIcon(b, 'play'); } });
  if(isPlaying){ audio.pause(); pb.dataset.playing = '0'; setIcon(pb, 'play'); }
  else { audio.play().catch(()=> showToast('Tap again to play')); pb.dataset.playing = '1'; setIcon(pb, 'pause'); }
  audio.onended = () => { pb.dataset.playing = '0'; setIcon(pb, 'play'); };
});

// ---------- 20. CONTACT INFO ----------
function openContactOrGroupInfo(){
  if(!chatBg || chatBg.hidden) return;
  exitSelectMode(); closeHold();
  const headerName = nkCurrentName();
  const cName = $('#contactUsername'); if(cName) cName.textContent = headerName;
  const cId = $('#contactIdText'); if(cId) cId.textContent = nkCurrentHandle() + ' • ID 234567';
  const cAbout = $('#contactAboutName'); if(cAbout) cAbout.textContent = nkCurrentHandle();
  const activeItem = $('.chat-item.active');
  if(activeItem){
    const d = nkAvatarFromItem(activeItem);
    const cp = $('#contactInfoBg .contact-round-profile'); if(cp) nkApplyAvatarTo(cp, d);
    const fp = $('#fullPicName'); if(fp) fp.textContent = nkCurrentHandle();
  }
  nkShow($('#contactInfoBg'));
  syncBlockUI(); refreshIcons();
}
window.openContactOrGroupInfo = openContactOrGroupInfo;
document.addEventListener('click', e => {
  if(e.target.closest('.arrow-icon, #headerCancelBtn, [data-action="call"], [data-action="video-call"], .call-btn, .video-btn, .header-actions, .mood-float, #moodFloat, .selected-pill, #selectedPill, .calls')) return;
  if(e.target.closest('#contactInfoBg,#editContactBg,#fullPicPreview,#nkNewChatOverlay,#callOverlay,#videoWaitlistOverlay')) return;
  if(!chatBg || chatBg.hidden || !currentChat) return;
  const profileHit = e.target.closest('#openProfilePreviewBtn, #openProfilePreviewBtn2, .profile-border, .chat-header-profile, .chat-header-avatar, #chatHeaderName, #chatHeaderStatus, .header-profile, .profile-text, .chat-header-left, .chat-header-info, .chat-profile, .profile-extraBorder, .chat-header-name-wrap');
  if(!profileHit) return;
  if(!profileHit.closest('#chatBackground')) return;
  e.preventDefault(); e.stopPropagation(); openContactOrGroupInfo();
}, true);
document.addEventListener('click', e => {
  const closeBtn = e.target.closest('[data-close-info]'); if(!closeBtn) return;
  const p = closeBtn.closest('#contactInfoBg,#editContactBg,#fullPicPreview');
  if(p) nkHide(p);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-contact-action]'); if(!b) return;
  if(!b.closest('#contactInfoBg')) return;
  const a = b.dataset.contactAction;
  if(a === 'call'){ if(window.openFullCall) window.openFullCall(nkCurrentName(), nkCurrentHandle()); else if(window.nkOpenCall) window.nkOpenCall(nkCurrentName()); return; }
  if(a === 'video'){ const vw = $('#videoWaitlistOverlay'); if(vw){ vw.classList.add('show'); vw.hidden = false; } return; }
  if(a === 'chat'){ nkHide($('#contactInfoBg')); if(msgInput) msgInput.focus(); return; }
});
$('#contactEditBtn')?.addEventListener('click', () => { nkHide($('#contactInfoBg')); nkShow($('#editContactBg')); });
function saveContactEdit(){
  const fn = $('#editFirstName')?.value?.trim(); const ln = $('#editLastName')?.value?.trim();
  const full = [fn, ln].filter(Boolean).join(' ') || nkCurrentName();
  const cu = $('#contactUsername'); if(cu) cu.textContent = full;
  const hn = $('#chatHeaderName'); if(hn) hn.textContent = full;
  const itemName = $('.chat-item.active .chat-name'); if(itemName) itemName.textContent = full;
  nkHide($('#editContactBg')); nkShow($('#contactInfoBg'));
  const t = $('#nkPopupTitle'); if(t) t.textContent = 'Saved';
  const d = $('#nkPopupDesc'); if(d) d.textContent = 'Your changes has been made successful';
  nkShowPopup('#nkPopupOverlay');
}
$('#editContactSaveBtn')?.addEventListener('click', saveContactEdit);
$('#editContactSaveBtnTop')?.addEventListener('click', saveContactEdit);
$('#syncContactToggle')?.addEventListener('click', () => {
  const btn = $('#syncContactToggle');
  const on = btn.dataset.on === 'true';
  btn.dataset.on = on ? 'false' : 'true';
  btn.classList.toggle('on', !on);
  showToast(!on ? 'Sync on' : 'Sync off');
});
$$('[data-open-full-pic]').forEach(b => b.addEventListener('click', () => {
  const f = $('#fullPicPreview'); if(f) nkShow(f);
  const fi = $('#fullPicImage'); const src = $('#contactProfileImage')?.src || IMG; if(fi) fi.src = src;
}));
$('#fullPicClose')?.addEventListener('click', () => nkHide($('#fullPicPreview')));
$('#contactPicOpen')?.addEventListener('click', () => { const f = $('#fullPicPreview'); if(f) nkShow(f); });

// ---------- 21. REAL POPUPS ----------
$$('[data-close-popup]').forEach(b => b.addEventListener('click', () => { const ov = b.closest('.nk-popup-overlay'); if(ov){ ov.hidden = true; ov.classList.remove('show'); } }));
$$('.nk-popup-overlay').forEach(ov => ov.addEventListener('click', e => { if(e.target === ov){ ov.hidden = true; ov.classList.remove('show'); } }));
$('#nkPopupBtn')?.addEventListener('click', () => nkHidePopup('#nkPopupOverlay'));
$('#nkPopupCancelBtn')?.addEventListener('click', () => nkHidePopup('#nkPopupOverlay'));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-confirm-block]'); if(!b) return;
  nkHidePopup('#blockUserPopup');
  const item = $('.chat-item.active');
  if(item){ item.dataset.blocked = 'true'; item.classList.add('blocked-item'); const tag = item.querySelector('.chat-blocked-tag'); if(tag) tag.hidden = false; }
  chatBg?.classList.add('is-blocked');
  const bt = $('#blockedTakeover'); if(bt) bt.hidden = false;
  if(chatInputBar) chatInputBar.style.display = 'none';
  nkHide($('#contactInfoBg')); syncBlockUI(); showToast('Blocked');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-confirm-unblock]'); if(!b) return;
  nkHidePopup('#unblockPopup');
  const item = $('.chat-item.active') || document.querySelector('.chat-item.blocked-item');
  if(item){ item.dataset.blocked = 'false'; item.classList.remove('blocked-item'); const tag = item.querySelector('.chat-blocked-tag'); if(tag) tag.hidden = true; }
  chatBg?.classList.remove('is-blocked');
  const bt = $('#blockedTakeover'); if(bt) bt.hidden = true;
  if(chatInputBar) chatInputBar.style.display = 'flex';
  syncBlockUI(); showToast('Unblocked');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-confirm-clear]'); if(!b) return;
  nkHidePopup('#clearChatsPopup');
  if(chatMessages){ $$('.msg-row', chatMessages).forEach(r => r.remove()); }
  nkHide($('#contactInfoBg'));
  showToast('Chats cleared');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-confirm-delete-chat]'); if(!b) return;
  nkHidePopup('#deleteChatPopup');
  $$('.chat-item.active').forEach(i => i.remove());
  nkHideAllInfo();
  closeChat();
  showToast('Chat deleted');
});
function openBlockPopup(){
  const t = $('#blockUserPopup .nk-popup-title'); if(t) t.textContent = `Do you want to block ${nkCurrentHandle()}?`;
  nkShowPopup('#blockUserPopup');
}
function openUnblockPopup(name){
  const t = $('#unblockPopup .nk-popup-title'); if(t) t.textContent = `Unblock ${name || nkCurrentHandle()}?`;
  nkShowPopup('#unblockPopup');
}
$('#contactBlockBtn')?.addEventListener('click', () => {
  const item = $('.chat-item.active');
  if(item?.dataset.blocked === 'true' || item?.classList.contains('blocked-item')) openUnblockPopup(); else openBlockPopup();
});
$('#contactUnblockBtn')?.addEventListener('click', () => openUnblockPopup());
$('#contactDeleteAfterBlockBtn')?.addEventListener('click', () => nkShowPopup('#deleteChatPopup'));
$('#contactClearChatsBtn')?.addEventListener('click', () => nkShowPopup('#clearChatsPopup'));
$('#contactDeleteBtn')?.addEventListener('click', () => nkShowPopup('#deleteChatPopup'));
$('#unblockBtn')?.addEventListener('click', () => openUnblockPopup());
$('#blockedDeleteBtn')?.addEventListener('click', () => nkShowPopup('#deleteChatPopup'));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action="clear"]'); if(!b || b.closest('.hide-group')) return;
  if(!b.closest('#contactInfoBg')) return;
  nkShowPopup('#clearChatsPopup');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action="delete"]'); if(!b || b.closest('.hide-group')) return;
  if(!b.closest('#contactInfoBg')) return;
  nkShowPopup('#deleteChatPopup');
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action="block"]'); if(!b || b.closest('.hide-group')) return;
  if(!b.closest('#contactInfoBg')) return;
  openBlockPopup();
});
window.openBlockPopup = openBlockPopup; window.openUnblockPopup = openUnblockPopup;

// ---------- 22. WAITLIST ----------
let waitlistJoining = false;
function openWaitlist(){
  const vw = $('#videoWaitlistOverlay'); if(!vw) return;
  vw.hidden = false; vw.classList.add('show');
  const succ = $('#waitlistSuccess'); if(succ){ succ.hidden = true; succ.classList.remove('show'); }
  const chk = $('.konnekt-waitlist-check'); if(chk) chk.classList.add('hidden');
  const loader = $('.konnekt-waitlist-loader'); if(loader) loader.classList.add('hidden');
  waitlistJoining = false;
  const btn = $('#waitlistJoinBtn'); if(btn) btn.disabled = false;
  refreshIcons();
}
function closeWaitlist(){
  const vw = $('#videoWaitlistOverlay'); if(!vw) return;
  vw.classList.remove('show'); vw.hidden = true;
  const succ = $('#waitlistSuccess'); if(succ){ succ.hidden = true; succ.classList.remove('show'); }
}
window.openWaitlist = openWaitlist; window.closeWaitlist = closeWaitlist;
$('#waitlistCloseBtn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); closeWaitlist(); });
document.addEventListener('click', e => {
  if(e.target.closest('#waitlistCloseBtn')){ e.preventDefault(); e.stopPropagation(); closeWaitlist(); return; }
  if(e.target.id === 'videoWaitlistOverlay'){ closeWaitlist(); return; }
  if(e.target.closest('[data-action="video-call"]') || e.target.closest('[data-waitlist-video]')){ openWaitlist(); return; }
  if(e.target.closest('#contactVideoBtn')){ openWaitlist(); return; }
});
document.addEventListener('keydown', e => { if(e.key === 'Escape'){ const vw = $('#videoWaitlistOverlay'); if(vw && vw.classList.contains('show')) closeWaitlist(); } });
$('#waitlistReason')?.addEventListener('input', e => {
  const c = $('#waitlistCharCount'); if(c) c.textContent = e.target.value.length;
});
$('#waitlistJoinBtn')?.addEventListener('click', (e) => {
  e.preventDefault(); e.stopPropagation();
  if(waitlistJoining) return;
  waitlistJoining = true;
  const btn = $('#waitlistJoinBtn'); if(btn) btn.disabled = true;
  const loader = $('.konnekt-waitlist-loader', btn || document);
  const loader2 = $('#videoWaitlistOverlay .konnekt-waitlist-loader');
  if(loader) loader.classList.remove('hidden');
  if(loader2) loader2.classList.remove('hidden');
  showToast('Joining waitlist...');
  setTimeout(()=>{
    if(loader) loader.classList.add('hidden');
    if(loader2) loader2.classList.add('hidden');
    const chk = $('.konnekt-waitlist-check');
    const chk2 = $('#videoWaitlistOverlay .konnekt-waitlist-check');
    if(chk) chk.classList.remove('hidden');
    if(chk2) chk2.classList.remove('hidden');
    const succ = $('#waitlistSuccess');
    if(succ){ succ.hidden = false; succ.classList.remove('hidden'); succ.classList.add('show'); }
    showToast("You're on the list!");
    refreshIcons();
    setTimeout(()=>{ closeWaitlist(); waitlistJoining = false; if(btn) btn.disabled = false; }, 1800);
  }, 1000);
});

// ---------- 23. CALL - Forward only ----------
document.addEventListener('click', e => {
  const callBtn = e.target.closest('[data-action="call"], .phone-call-btn, #headerCallBtn, .chat-header-call-btn');
  if(callBtn){
    e.preventDefault(); e.stopPropagation();
    if(window.openFullCall) window.openFullCall(nkCurrentName(), nkCurrentHandle());
    else if(window.nkOpenCall) window.nkOpenCall(nkCurrentName());
    else showToast('Calling ' + nkCurrentName());
    return;
  }
});

// ---------- 24. PREVENT ZOOM + EDGE SWIPE ----------
document.addEventListener('touchmove', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive:false });
let lastTouch = 0; document.addEventListener('touchend', e => { const now = Date.now(); if(now - lastTouch <= 300) e.preventDefault(); lastTouch = now; }, false);
(function(){
  if(!chatBg || !chatLoadList) return;
  let sx = 0, sy = 0, edge = false;
  chatBg.addEventListener('touchstart', e => {
    if(e.touches.length !== 1) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    if(sx > 30){ edge = false; return; }
    if(e.target.closest('.msg-row') || e.target.closest('.bubble') || e.target.closest('.chat-input-bar')){ edge = false; return; }
    edge = true;
  }, { passive:true });
  chatBg.addEventListener('touchmove', e => {
    if(!edge) return;
    const t = e.touches[0]; const dx = t.clientX - sx, dy = t.clientY - sy;
    if(Math.abs(dy) > 50){ edge = false; return; }
    if(dx > 90){ edge = false; closeChat(); }
  }, { passive:true });
})();

// ---------- 25. SCROLL BTN ----------
if(replyPreview && scrollBtn){
  new MutationObserver(()=>{
    if(replyPreview.classList.contains('show')) scrollBtn.style.bottom = '138px'; else scrollBtn.style.bottom = '80px';
  }).observe(replyPreview, { attributes:true, attributeFilter:['class'] });
}

// ---------- 26. MEDIA LOADING - SHARED WITH REACTION JS ----------
// FIX: Do NOT let Reaction JS overwrite this with a version that never calls done().
// Main owns simulateMediaLoading. Reaction should reuse it. If Reaction already set it,
// we keep Main version (this file loads first, Reaction loads after, so we guard).
(function guardLoading(){
  const mainLoading = window.simulateMediaLoading;
  // Re-assert after a tick - if Reaction overwrote it, restore Main version
  setTimeout(()=>{ if(window.simulateMediaLoading !== mainLoading) window.simulateMediaLoading = mainLoading; }, 500);
})();
window.setMediaLoading = (bubble, percent, isRetry = false) => {
  if(!bubble) return;
  const ov = bubble.querySelector('.media-loading-overlay'); if(!ov) return;
  ov.hidden = percent >= 100;
  ov.classList.toggle('is-retry', isRetry);
  const p = ov.querySelector('.media-loading-percent'); if(p) p.textContent = percent + '%';
  const ring = ov.querySelector('.media-progress-fill'); if(ring) ring.style.strokeDashoffset = 126 - (126 * percent / 100);
  if(bubble.classList.contains('voice-bubble') || bubble.classList.contains('sticker-bubble') || bubble.classList.contains('image-bubble') || bubble.classList.contains('video-bubble')) bubble.classList.toggle('is-loading', percent < 100);
  if(percent >= 100) bubble.classList.remove('is-loading');
};
function simulateMediaLoading(bubble, done){
  if(!bubble){ if(done) done(); return; }
  let p = 0;
  const iv = setInterval(()=>{
    p += Math.floor(Math.random() * 18) + 8;
    if(p >= 100){ p = 100; clearInterval(iv); window.setMediaLoading(bubble, 100); if(done) done(); }
    else window.setMediaLoading(bubble, p);
  }, 180);
  const ov = bubble.querySelector('.media-loading-overlay');
  if(ov && !ov.dataset.mainRetryBound){
    ov.dataset.mainRetryBound = '1';
    ov.addEventListener('click', () => { if(ov.classList.contains('is-retry')){ ov.classList.remove('is-retry'); simulateMediaLoading(bubble, done); } });
  }
}
window.simulateMediaLoading = simulateMediaLoading; window.nkRunLoading = simulateMediaLoading;

// ---------- 27. INFO BORDERS CLICKABLE ----------
(function(){
  $$('#contactInfoBg,#editContactBg').forEach(el => { el.style.pointerEvents = 'auto'; });
  $$('#openProfilePreviewBtn, #openProfilePreviewBtn2, .profile-border, #chatHeaderName, #chatHeaderStatus').forEach(el => { el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; });
  $$('#emojiStickerBtn, #micSendBtn, #waitlistCloseBtn, #waitlistJoinBtn, #voiceSendBtn, #voiceCancelBtn, #voiceStopBtn').forEach(el => { el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; });
})();

// ---------- 28. NEW CHAT FUNCTIONS - BRIDGE (New Chat JS owns UI, Main owns open) ----------
// New Chat JS file still loads separately. These bridges let New Chat call Main safely.
window.nkOpenChatById = function(chatId, name, username){
  const item = $(`.chat-item[data-chat="${chatId}"]`) || $(`.chat-item[data-username="${username}"]`);
  if(item){ openChat(item); return true; }
  // If no list item yet, create a temp open state (New Chat will create item, then call again)
  if(name){
    const headerName = $('#chatHeaderName'); if(headerName) headerName.textContent = name;
    currentContactName = name; currentContactHandle = username ? '@' + username : currentContactHandle;
    if(chatBg) chatBg.hidden = false;
    if(chatRightWrap) chatRightWrap.classList.add('open');
    document.body.classList.add('chat-open');
    if(isMobile() && chatLoadList) chatLoadList.classList.add('mobile-hide');
  }
  return false;
};
window.nkCloseNewChatOverlay = function(){
  const ov = $('#nkNewChatOverlay'); if(ov){ ov.hidden = true; ov.classList.remove('show'); }
  const ov2 = $('#nkNewchatOverlay'); if(ov2){ ov2.hidden = true; ov2.classList.remove('show'); }
};
window.nkStartChatFromNewChat = function(data){
  // data: { chatId, name, username }
  window.nkCloseNewChatOverlay();
  if(!window.nkOpenChatById(data.chatId, data.name, data.username)){
    // Retry after New Chat creates the list item
    setTimeout(()=> window.nkOpenChatById(data.chatId, data.name, data.username), 100);
  }
};

// ---------- 29. REACTION BRIDGE - Reaction JS owns sticker/ffmpeg, Main owns ticks/delete ----------
// Reaction JS will call these. If Reaction JS not loaded yet, Main still works alone.
window.nkReactionBridge = {
  setTick: (row, type) => setTick(row, type),
  bindRow: (row) => bindRow(row),
  getSelectedRows: () => getSelectedRows(),
  openDeleteBar: (rows) => openDeleteBar(rows),
  canCopy: (row) => nkCanCopyRow(row)
};

refreshIcons(); initFloating(); applyFilters();
console.log('KONNEKT MAIN JS - CLEAN - DELETE FIXED - TICK GLOBAL - IMAGE LOADING - NO COPY MEDIA/STICKER/VOICE');