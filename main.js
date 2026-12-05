// ================================================================
// konnekt-main.js - MAIN - CLEAN - NO CUT - NO DUPLICATE - NO GROUPS
// Load: Main -> New Chat -> Reaction -> Call
// Main owns: List, Open/Close, Draft, Input, Hold, Reaction, Select/Delete,
//            Plus, Voice REAL, Media Loading, Contact, Edit, Full Pic,
//            Popups, Blocked, Waitlist (FIX), Prevent Zoom, Edge Swipe
// Main does NOT own: New Chat UI, Sticker/FFmpeg/Create/Preview Send, Call Pill/Full
// FIX: Waitlist X + Join work. Voice real record + Play=Pause icon.
//      Emoji click once -> Sticker Panel, no instant close.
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

let currentChat = null, selectedIds = new Set(), currentHoldRow = null, currentReactionRow = null, longPressTimer = null, isHolding = false, floatingTimeout = null, moodTimer = null, moodHideTimer = null, moodIndex = 0, moodCardOpen = false, hasSeenList = localStorage.getItem('konnekt_has_chats') === '1', currentContactName = 'Faith Mike', currentContactHandle = '@fath_mike', pendingReply = null, lastValidInput = '', stickerJustOpenedAt = 0;

// ---------- HELPERS ----------
function refreshIcons(){ if(window.lucide) window.lucide.createIcons(); }
function showToast(text){ if(!toastEl) return; const s = toastEl.querySelector('span'); if(s) s.textContent = text; toastEl.classList.add('show'); setTimeout(()=> toastEl.classList.remove('show'), 2200); }
function isMobile(){ return window.innerWidth <= 768; }
function nkShow(el){ if(!el) return; el.hidden = false; el.classList.remove('hidden'); el.classList.add('show'); }
function nkHide(el){ if(!el) return; el.hidden = true; el.classList.add('hidden'); el.classList.remove('show'); }
function nkHideAllInfo(){ $$('#contactInfoBg,#editContactBg,#fullPicPreview').forEach(nkHide); }
function nkShowPopup(id){
  const el = $(id); if(!el) return;
  exitSelectMode();
  el.hidden = false; el.classList.remove('hidden'); el.classList.add('show');
  refreshIcons();
}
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
  if(!item) return { hasImage:false, src:'', initials:'JD', bg:'#2a2a2a' };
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
function nkOpenMediaPreview(row){
  const img = row.querySelector('.image-bubble img, .img-wrap img');
  const vid = row.querySelector('.video-bubble video, .video-wrap video');
  if(img){
    const ov = $('#imagePreviewOverlay'); if(!ov) return;
    const pi = $('#previewImage'); if(pi){ pi.src = img.src; pi.style.display = 'block'; }
    const pv = $('#previewVideo'); if(pv) pv.style.display = 'none';
    nkShow(ov); return;
  }
  if(vid){
    const vOv = $('#videoFullOverlay'); if(!vOv) return;
    const pv = $('#videoFullPlayer'); if(pv) pv.src = vid.src;
    nkShow(vOv); return;
  }
}
window.nkIsMediaRow = nkIsMediaRow; window.nkIsStickerRow = nkIsStickerRow; window.nkOpenMediaPreview = nkOpenMediaPreview;
window.nkAvatarFromItem = nkAvatarFromItem; window.nkApplyAvatarTo = nkApplyAvatarTo;
window.showToast = showToast; window.isMobile = isMobile; window.nkShowPopup = nkShowPopup; window.nkHidePopup = nkHidePopup;
// FIX: Icon swap that works after Lucide replaces <i> with <svg>
function setIcon(btn, name){
  if(!btn) return;
  btn.innerHTML = `<i data-lucide="${name}"></i>`;
  refreshIcons();
}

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

// ---------- 2. TOP BAR ----------
function applyTopBar(){ if(midChatsText) midChatsText.style.display = isMobile() ? 'flex' : 'none'; }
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
  localStorage.setItem('konnekt_has_chats', '1'); hasSeenList = true; applyEmptyState();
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
  const quote = pendingReply ? { name: pendingReply.name, text: pendingReply.text, thumb: pendingReply.thumb } : null;
  pendingReply = null; replyPreview?.classList.remove('show');
  addMessage(text, 'sender', { quote });
}
window.sendTextMessage = sendTextMessage;
document.addEventListener('click', e => {
  const b = e.target.closest('#tooLongPopup [data-too-long]'); if(!b) return;
  if(b.dataset.tooLong === 'cancel'){ if(msgInput) msgInput.value = lastValidInput; }
  nkHidePopup('#tooLongPopup');
});

// ---------- 9. ADD MESSAGE ----------
function addMessage(text, owner, opts = {}){
  if(!chatMessages) return;
  const id = 'msg' + Date.now();
  const row = document.createElement('div');
  row.className = `msg-row ${owner}`; row.dataset.messageId = id; row.dataset.owner = owner; row.dataset.msgType = 'text';
  const quote = opts.quote ? `<div class="quoted-msg"><span class="quoted-name">${opts.quote.name || 'You'}</span><span class="quoted-text">${opts.quote.text || ''}</span></div>` : '';
  const isLong = text.length > 180;
  row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble ${owner === 'sender' ? 'sender-bubble' : 'receiver-bubble'}">${quote}<p class="msg-text ${isLong ? 'long-text' : ''}"></p>${isLong ? '<button class="read-more-btn show" data-target="">Read More</button>' : ''}<span class="msg-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`;
  const txtEl = row.querySelector('.msg-text'); txtEl.id = 'msgText-' + id; txtEl.textContent = text;
  const rm = row.querySelector('.read-more-btn'); if(rm) rm.dataset.target = txtEl.id;
  chatMessages.appendChild(row); chatMessages.scrollTop = chatMessages.scrollHeight;
  bindRow(row); refreshIcons();
  setTimeout(()=> setTick(row, 'single'), 800);
  setTimeout(()=> setTick(row, 'double-grey'), 1800);
  setTimeout(()=> setTick(row, 'double-blue'), 3200);
  return row;
}
function setTick(row, type){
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

// ---------- 13. HOLD ----------
function positionPill(row){
  if(!poppedContainer || !row) return;
  const text = row.querySelector('p')?.innerText || '';
  const isLong = text.length > 80 || row.offsetHeight > 130;
  poppedContainer.classList.toggle('long-msg', isLong);
  poppedContainer.classList.toggle('short-msg', !isLong);
  const isMedia = !!row.querySelector('img,video');
  const copyBtn = $('[data-action="copy"]', poppedContainer);
  const saveBtn = $('[data-action="save"]', poppedContainer);
  if(copyBtn) copyBtn.hidden = isMedia;
  if(saveBtn) saveBtn.hidden = !isMedia;
  const favBtn = $('[data-action="favorite"]', poppedContainer);
  if(favBtn) favBtn.style.display = row.querySelector('.sticker-bubble') ? 'flex' : 'none';
}
function openHold(row){
  if(nkIsMediaRow(row)) return;
  if(nkIsStickerRow(row)) return;
  if(row.classList.contains('no-actions') || row.classList.contains('call-row') || row.classList.contains('deleted-row')) return;
  if(row.classList.contains('hide-group')) return;
  currentHoldRow = row; positionPill(row);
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
  currentHoldRow = null;
}
window.openHold = openHold; window.closeHold = closeHold;
focusOverlay?.addEventListener('click', closeHold);
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeHold(); });
function bindRow(row){
  if(row.dataset.bound) return; row.dataset.bound = '1';
  row.addEventListener('click', e => {
    if(e.target.closest('.msg-reaction-badge')) return;
    if(chatBg?.classList.contains('select-mode')){ toggleSelect(row); return; }
    if(nkIsMediaRow(row)){ nkOpenMediaPreview(row); return; }
  });
  row.addEventListener('contextmenu', e => {
    if(row.classList.contains('no-actions') || row.classList.contains('call-row') || row.classList.contains('deleted-row')) return;
    if(nkIsMediaRow(row)) return; if(nkIsStickerRow(row)) return;
    e.preventDefault(); openHold(row);
  });
  row.addEventListener('touchstart', e => {
    if(row.classList.contains('no-actions')) return;
    if(nkIsMediaRow(row)) return; if(nkIsStickerRow(row)) return;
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
// FIX: Input emoji - CLICK ONCE -> Sticker Panel, no instant close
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
  if(act === 'copy'){ const t = row.querySelector('.msg-text')?.innerText || ''; navigator.clipboard?.writeText(t); showToast('Copied'); }
  if(act === 'save'){ showToast('Saved'); }
  if(act === 'reply'){
    const t = row.querySelector('.msg-text')?.innerText || '';
    const name = row.classList.contains('sender') ? 'You' : nkCurrentName();
    pendingReply = { name, text: t };
    const rn = $('#replyPreviewName'); if(rn) rn.textContent = name;
    const rt = $('#replyPreviewText'); if(rt) rt.textContent = t;
    const rth = $('#replyPreviewThumb'); if(rth) rth.style.display = 'none';
    replyPreview?.classList.add('show'); if(msgInput) msgInput.focus();
  }
  if(act === 'react'){ emojiPickerPanel?.classList.add('show'); return; }
  if(act === 'select'){ enterSelectMode(); if(row) toggleSelect(row); closeHold(); return; }
  if(act === 'favorite'){ showToast('Added to favorites'); try{ localStorage.setItem('konnekt_fav_' + row.dataset.messageId, row.querySelector('.bubble')?.outerHTML || ''); }catch(e){} }
  if(act === 'delete'){ closeHold(); openDeleteBar([row]); return; }
  if(act !== 'react') closeHold();
}));
$('#replyPreviewClose')?.addEventListener('click', () => { pendingReply = null; replyPreview?.classList.remove('show'); });

// ---------- 16. SELECT MODE ----------
function enterSelectMode(){
  chatBg?.classList.add('select-mode', 'select-mode-active');
  $$('.msg-row').forEach(r => { if(!r.classList.contains('hide-group')) r.classList.add('select-mode'); });
  updateSelectedPill();
}
function exitSelectMode(){
  if(!chatBg?.classList.contains('select-mode') && selectedIds.size === 0) return;
  chatBg?.classList.remove('select-mode', 'select-mode-active');
  $$('.msg-row').forEach(r => { r.classList.remove('select-mode', 'selected'); r.querySelector('.select-circle')?.classList.remove('selected'); });
  selectedIds.clear(); updateSelectedPill();
  if(deleteBar){ deleteBar.classList.remove('show'); deleteBar.hidden = true; }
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
window.enterSelectMode = enterSelectMode; window.exitSelectMode = exitSelectMode; window.toggleSelect = toggleSelect;

// ---------- 17. DELETE BAR ----------
function openDeleteBar(rows){
  const owners = rows.map(r => r.dataset.owner);
  const hasSender = owners.includes('sender'); const hasReceiver = owners.includes('receiver');
  let scope = 'sender-only';
  if(!hasSender && hasReceiver) scope = 'receiver-only';
  else if(hasSender && hasReceiver) scope = 'mixed';
  if(deleteBar){ deleteBar.dataset.scope = scope; deleteBar.hidden = false; deleteBar.classList.add('show'); }
  const everyBtn = deleteBar?.querySelector('[data-delete="everyone"]');
  if(everyBtn) everyBtn.style.display = scope === 'receiver-only' ? 'none' : '';
  $$('.delete-opt', deleteBar).forEach(opt => {
    opt.onclick = () => {
      if(opt.dataset.delete === 'me'){
        rows.forEach(r => { const b = r.querySelector('.bubble'); if(b){ b.innerHTML = '<i data-lucide="trash-2"></i><p>This message was deleted</p>'; b.classList.add('deleted-bubble'); } r.classList.add('deleted-row'); });
      } else if(opt.dataset.delete === 'everyone'){
        if(scope === 'mixed') rows.filter(r => r.dataset.owner === 'sender').forEach(r => r.remove());
        else rows.forEach(r => r.remove());
      }
      if(deleteBar){ deleteBar.classList.remove('show'); deleteBar.hidden = true; }
      exitSelectMode(); refreshIcons();
    };
  });
}
window.openDeleteBar = openDeleteBar;

// ---------- 18. PLUS / SEND FILE = Gallery direct ----------
$('#inputPlusBtn')?.addEventListener('click', e => { e.stopPropagation(); $('#plusPillMenu')?.classList.toggle('show'); });
document.addEventListener('click', e => {
  if(e.target.closest('#plusPillMenu') || e.target.closest('#inputPlusBtn')) return;
  // FIX: Don't close sticker panel instantly after emoji click
  if(stickerPanel?.classList.contains('show') && Date.now() - stickerJustOpenedAt < 300) return;
  $('#plusPillMenu')?.classList.remove('show');
  // Click outside sticker panel closes it - but NOT when clicking input / emoji btn
  if(stickerPanel?.classList.contains('show') && !e.target.closest('#stickerBorderPanel') && !e.target.closest('#emojiStickerBtn') && !e.target.closest('#chatInputBar')){
    stickerPanel.classList.remove('show'); chatBg?.classList.remove('sticker-open');
  }
});
$$('#plusPillMenu [data-action]').forEach(b => b.addEventListener('click', () => {
  const a = b.dataset.action; $('#plusPillMenu')?.classList.remove('show');
  if(a === 'send-file'){ $('#galleryInput')?.click(); return; }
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
});
$('#previewClose')?.addEventListener('click', () => $('#imagePreviewOverlay')?.classList.remove('show'));
$('#previewCancelText')?.addEventListener('click', () => $('#imagePreviewOverlay')?.classList.remove('show'));
$('#videoFullClose')?.addEventListener('click', () => $('#videoFullOverlay')?.classList.remove('show'));
$('#createStickerClose')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });
$('#createStickerBack')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });
$('#createCancelBtn')?.addEventListener('click', () => { $('#createStickerPage')?.classList.remove('show'); });

// ---------- 18B. GALLERY / CAMERA ----------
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
  $('#imagePreviewOverlay')?.classList.remove('show');
  const f = window.nkPendingPreviewFile;
  if(f){ addMediaMessage(f); window.nkPendingPreviewFile = null; } else showToast('Sent');
});
function addMediaMessage(file){
  if(!chatMessages) return;
  const id = 'msgMedia' + Date.now();
  const isVid = file.type.startsWith('video');
  const url = URL.createObjectURL(file);
  const row = document.createElement('div');
  row.className = 'msg-row sender'; row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = isVid ? 'video' : 'image';
  const caption = $('#captionInput')?.value?.trim() || '';
  if(isVid){
    row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble video-bubble with-caption"><div class="video-wrap"><video src="${url}" playsinline></video><button class="video-play-center"><i data-lucide="play"></i></button></div>${caption ? `<div class="img-caption-wrap"><p class="img-caption-text"></p></div>` : ''}<span class="msg-meta over-image"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`;
  } else {
    row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble image-bubble with-caption"><div class="img-wrap"><img src="${url}" alt=""></div>${caption ? `<div class="img-caption-wrap"><p class="img-caption-text"></p></div>` : ''}<span class="msg-meta over-image"><span class="msg-time">${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge" data-reaction-for="${id}"></span></div>`;
  }
  if(caption){ const capEl = row.querySelector('.img-caption-text'); if(capEl) capEl.textContent = caption; }
  chatMessages.appendChild(row); chatMessages.scrollTop = chatMessages.scrollHeight;
  bindRow(row); refreshIcons();
  if($('#captionInput')) $('#captionInput').value = '';
  setTimeout(()=> setTick(row, 'single'), 1000); setTimeout(()=> setTick(row, 'double-grey'), 2000); setTimeout(()=> setTick(row, 'double-blue'), 3400);
  return row;
}
window.addMediaMessage = addMediaMessage;

// ---------- 19. VOICE - FIX: CLICK ONCE, REAL, Play=Pause ----------
// Click Mic once -> permission -> record. Leave finger does NOT stop.
let voiceRecorder = null, voiceChunks = [], voiceStream = null, voiceTimerInt = null, isRecording = false, voiceStart = 0, voiceSec = 0;
function animateVoiceWave(){
  const wave = $('#voiceWaveBig'); if(!wave) return;
  wave.querySelectorAll('span').forEach(sp => { sp.style.height = (8 + Math.random() * 22) + 'px'; });
}
async function startVoice(){
  if(msgInput?.value.trim()){
    sendTextMessage(msgInput.value.trim()); window.resetInputBar();
    return;
  }
  if(isRecording){ showToast('Already recording - tap Send'); return; }
  // FIX: Show overlay FIRST, so user see say e dey record even if permission delay
  const ov = $('#voiceRecordingOverlay'); if(ov) ov.classList.add('show');
  const t0 = $('#voiceTimer'); if(t0) t0.textContent = '0:00';
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    showToast('Mic not supported - use HTTPS / Chrome');
    if(ov) ov.classList.remove('show');
    return;
  }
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
    console.log('Mic denied', err);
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
  // If recorder already stopped, use chunks directly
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
    } else if(shouldSend && sec < 1){
      showToast('Hold a little longer');
    }
    voiceChunks = []; voiceSec = 0; voiceRecorder = null;
  };
  try{ rec.stop(); }catch(e){ cleanupVoiceStream(); isRecording = false; }
}
function sendVoiceMessage(url, sec){
  if(!chatMessages) return;
  const id = 'msgVoice' + Date.now();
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
// CLICK ONLY - no hold
micBtn?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); startVoice(); });
$('#voiceCancelBtn')?.addEventListener('click', (e) => { e.stopPropagation(); stopVoice(false); });
$('#voiceSendBtn')?.addEventListener('click', (e) => { e.stopPropagation(); stopVoice(true); });
$('#voiceStopBtn')?.addEventListener('click', (e) => { e.stopPropagation(); stopVoice(false); });
// FIX: Play -> Pause icon, Pause -> Play icon. You are right.
document.addEventListener('click', e => {
  const pb = e.target.closest('.voice-play-btn'); if(!pb) return;
  e.stopPropagation();
  const bubble = pb.closest('.voice-bubble'); if(!bubble) return;
  const audio = bubble.querySelector('audio');
  if(!audio || !audio.src){ showToast('No voice file'); return; }
  const isPlaying = pb.dataset.playing === '1';
  // Pause others first
  $$('.voice-bubble audio').forEach(a => { if(a !== audio) a.pause(); });
  $$('.voice-play-btn').forEach(b => { if(b !== pb){ b.dataset.playing = '0'; setIcon(b, 'play'); } });
  if(isPlaying){
    // Was playing -> Pause it -> show Play icon
    audio.pause(); pb.dataset.playing = '0'; setIcon(pb, 'play');
  } else {
    // Was paused -> Play it -> show Pause icon
    audio.play().catch(()=> showToast('Tap again to play'));
    pb.dataset.playing = '1'; setIcon(pb, 'pause');
  }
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
  if(a === 'call'){ if(window.openFullCall) window.openFullCall(); return; }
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

// ---------- 22. WAITLIST - FIX: X + Join + Char Count + Overlay ----------
// HTML: #videoWaitlistOverlay, #videoWaitlistSheet, #waitlistCloseBtn,
//       #waitlistReason, #waitlistCharCount, #waitlistJoinBtn,
//       .konnekt-waitlist-loader, .konnekt-waitlist-check, #waitlistSuccess
let waitlistJoining = false;
function openWaitlist(){
  const vw = $('#videoWaitlistOverlay'); if(!vw) return;
  vw.hidden = false; vw.classList.add('show');
  // Reset state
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
// X button - direct + delegation, so e no miss
$('#waitlistCloseBtn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); closeWaitlist(); });
document.addEventListener('click', e => {
  if(e.target.closest('#waitlistCloseBtn')){ e.preventDefault(); e.stopPropagation(); closeWaitlist(); return; }
  // Click overlay background (not sheet) closes
  if(e.target.id === 'videoWaitlistOverlay'){ closeWaitlist(); return; }
  // Video buttons open waitlist
  if(e.target.closest('[data-action="video-call"]') || e.target.closest('[data-waitlist-video]')){
    openWaitlist(); return;
  }
  if(e.target.closest('#contactVideoBtn')){
    // Already handled by contact-action, but ensure open if missed
    openWaitlist(); return;
  }
});
document.addEventListener('keydown', e => { if(e.key === 'Escape'){ const vw = $('#videoWaitlistOverlay'); if(vw && vw.classList.contains('show')) closeWaitlist(); } });
// Char count - 0/200
$('#waitlistReason')?.addEventListener('input', e => {
  const c = $('#waitlistCharCount'); if(c) c.textContent = e.target.value.length;
});
// Join - loader -> check -> success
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
    // Auto close after 1.8s so user see success
    setTimeout(()=>{ closeWaitlist(); waitlistJoining = false; if(btn) btn.disabled = false; }, 1800);
  }, 1000);
});

// ---------- 23. CALL - Forward only ----------
document.addEventListener('click', e => {
  if(e.target.closest('[data-action="call"]')){ if(window.openFullCall) window.openFullCall(); return; }
  // video-call handled by Waitlist above, don't double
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

// ---------- 26. MEDIA LOADING ----------
window.setMediaLoading = (bubble, percent, isRetry = false) => {
  if(!bubble) return;
  const ov = bubble.querySelector('.media-loading-overlay'); if(!ov) return;
  ov.hidden = percent >= 100;
  ov.classList.toggle('is-retry', isRetry);
  const p = ov.querySelector('.media-loading-percent'); if(p) p.textContent = percent + '%';
  const ring = ov.querySelector('.media-progress-fill'); if(ring) ring.style.strokeDashoffset = 126 - (126 * percent / 100);
  if(bubble.classList.contains('voice-bubble') || bubble.classList.contains('sticker-bubble')) bubble.classList.toggle('is-loading', percent < 100);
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
  if(ov){
    ov.addEventListener('click', () => { if(ov.classList.contains('is-retry')){ ov.classList.remove('is-retry'); simulateMediaLoading(bubble, done); } });
  }
}
window.simulateMediaLoading = simulateMediaLoading; window.nkRunLoading = simulateMediaLoading;

// ---------- 27. INFO BORDERS CLICKABLE ----------
(function(){
  $$('#contactInfoBg,#editContactBg').forEach(el => { el.style.pointerEvents = 'auto'; });
  $$('#openProfilePreviewBtn, #openProfilePreviewBtn2, .profile-border, #chatHeaderName, #chatHeaderStatus').forEach(el => { el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; });
  // FIX: Emoji + Mic + Waitlist buttons must be clickable, not blocked by overlay
  $$('#emojiStickerBtn, #micSendBtn, #waitlistCloseBtn, #waitlistJoinBtn, #voiceSendBtn, #voiceCancelBtn, #voiceStopBtn').forEach(el => { el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; });
})();

refreshIcons(); initFloating(); applyFilters();
console.log('KONNEKT MAIN JS - CLEAN - WAITLIST FIXED - VOICE REAL - PLAY=PAUSE - EMOJI STICKER FIXED');