// ================================================================
// reaction.js - REACTION + STICKER + PREVIEW + CREATE STICKER - CLEAN
// Load AFTER konnekt-main.js
// Main owns: Hold, Action Pill, Plus Pill, Input Limit, Read More, Voice, Select, Delete
// This file owns ONLY: Reaction badge, Sticker, Preview, Video Full, Create Sticker + FFmpeg 6s
// FIX:
//  - Hold for mobile: No copy / No select / No callout. Hold = pill only.
//  - Reply in Hold Pill: Tap Reply -> reply preview above input -> next send carries quoted reply.
//  - Emoji in input: Click -> Sticker Panel, not emoji picker.
//  - Create Sticker: Bold + Zoom work, touch no hide text, Real 6s cut.
//  - No duplicate Hold, No Plus, No Voice, No Limit. No inline display.
// ================================================================
(function () {
  'use strict';

  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const chatMessages = $('#chatMessages');
  const chatBackground = $('#chatBackground');
  if (!chatMessages || !chatBackground) return;

  /* ---------- ELEMENTS ---------- */
  const stickerBtn = $('#emojiStickerBtn');
  const stickerPanel = $('#stickerBorderPanel');
  const stickerGrid = $('#stickerGrid');
  const stickerAddBox = $('#stickerAddBox');
  const chatStickerSelectMode = $('#chatStickerSelectMode');
  const stickerSelectGrid = $('#stickerSelectGrid');
  const addStickerConfirmBtn = $('#addStickerConfirmBtn');
  const addStickerCancelX = $('#addStickerCancelX');
  const stickerSelectClose = $('#stickerSelectClose');
  const galleryInput = $('#galleryInput');
  const cameraInput = $('#cameraInput');
  const imagePreview = $('#imagePreviewOverlay');
  const previewImage = $('#previewImage');
  const previewVideo = $('#previewVideo');
  const previewClose = $('#previewClose');
  const previewCancelText = $('#previewCancelText');
  const captionInput = $('#captionInput');
  const previewSendBtn = $('#previewSendBtn');
  const videoFullOverlay = $('#videoFullOverlay');
  const videoFullPlayer = $('#videoFullPlayer');
  const videoFullCaption = $('#videoFullCaption');
  const videoFullClose = $('#videoFullClose');
  const createPage = $('#createStickerPage');
  const createClose = $('#createStickerClose');
  const createBack = $('#createStickerBack');
  const createCancelBtn = $('#createCancelBtn');
  const createImage = $('#createStickerImage');
  const createVideo = $('#createStickerVideo');
  const createCanvasEl = $('#createCanvas');
  const createPlaceholder = $('#createPlaceholder');
  const stickerFileInput = $('#stickerFileInput');
  const textOverlay = $('#textOverlay');
  const textOverlayWrapper = $('#textOverlayWrapper');
  const addTextBtn = $('#addTextBtn');
  const boldTextBtn = $('#boldTextBtn');
  const zoomTextBtn = $('#zoomTextBtn');
  const cropBtn = $('#cropBtn');
  const createAddBtn = $('#createAddBtn');
  const videoTrimBar = $('#videoTrimBar');
  const trimStart = $('#trimStart');
  const trimEnd = $('#trimEnd');
  const trimLabel = $('#trimLabel');
  const ffmpegLoader = $('#ffmpegLoader');
  const cuttingLoader = $('#cuttingLoader');
  const toast = $('#toast');
  const msgInput = $('#msgInput');

  /* ---------- STATE ---------- */
  let stickers = [];
  try {
    stickers = JSON.parse(localStorage.getItem('my_stickers') || '[]')
      .map(s => typeof s === 'string' ? { src: s, type: 'image' } : s);
  } catch (e) { stickers = []; }
  let memoryVideoStickers = [];
  let previewType = 'image';
  let previewObjectUrl = '';
  let cropScale = 1, cropX = 0, cropY = 0, lastDist = 0, lastX = 0, lastY = 0;
  let textScale = 1, isCropped = false;
  let originalVideoFile = null;
  let ffmpegInstance = null, ffmpegLoaded = false, ffmpegLoading = false;

  /* ---------- REPLY STATE - Hold Pill Reply -> Next Send ---------- */
  let currentReply = null; // { name, text, thumb, messageId }
  function getCurrentReplyData() { return currentReply; }
  function clearReplyData() {
    currentReply = null;
    const preview = $('#replyPreview');
    if (preview) { preview.hidden = true; preview.classList.add('hidden'); preview.classList.remove('show'); }
    if (window.nkClearReplyUI) window.nkClearReplyUI();
  }
  window.getCurrentReplyData = getCurrentReplyData;
  window.clearReplyData = clearReplyData;

  function setReplyData(data) {
    currentReply = data;
    const preview = $('#replyPreview');
    if (preview) {
      preview.hidden = false;
      preview.classList.remove('hidden');
      preview.classList.add('show');
      const nameEl = preview.querySelector('#replyPreviewName, [data-reply-name], .reply-name');
      const textEl = preview.querySelector('#replyPreviewText, [data-reply-text], .reply-text');
      const thumbEl = preview.querySelector('#replyPreviewThumb, [data-reply-thumb], .reply-thumb');
      if (nameEl) nameEl.textContent = data.name || '';
      if (textEl) textEl.textContent = data.text || '';
      if (thumbEl && data.thumb) { thumbEl.src = data.thumb; thumbEl.style.display = ''; }
      else if (thumbEl) thumbEl.style.display = 'none';
    }
    if (window.nkShowReplyUI) window.nkShowReplyUI(data);
    msgInput?.focus();
  }
  window.nkSetReplyData = setReplyData;

  function replyDataFromRow(row) {
    if (!row) return null;
    const isSender = row.classList.contains('sender');
    const name = isSender ? 'You' : (row.dataset.senderName || row.querySelector('.group-msg-name')?.textContent?.trim() || 'Contact');
    let text = row.querySelector('.msg-text, .img-caption-text')?.textContent?.trim() || '';
    let thumb = '';
    const img = row.querySelector('.image-bubble img, .img-wrap img, .sticker-bubble img');
    if (img) thumb = img.src;
    const vid = row.querySelector('video');
    if (vid && !thumb) thumb = vid.src || vid.poster || '';
    if (!text) {
      if (row.dataset.msgType === 'sticker') text = 'Sticker';
      else if (row.querySelector('video')) text = 'Video';
      else if (row.querySelector('img')) text = 'Photo';
      else if (row.querySelector('.voice-bubble')) text = 'Voice message';
      else text = 'Message';
    }
    return { name, text, thumb, messageId: row.dataset.messageId || '' };
  }
  window.nkReplyDataFromRow = replyDataFromRow;

  function setReplyForRow(row) {
    const data = replyDataFromRow(row);
    if (!data) return;
    setReplyData(data);
    if (window.closeHold) window.closeHold();
    showToast('Replying to ' + data.name);
  }
  window.nkSetReplyForRow = setReplyForRow;

  document.addEventListener('click', (e) => {
    if (e.target.closest('#replyPreviewClose, [data-reply-close], .reply-close')) {
      e.preventDefault(); e.stopPropagation();
      clearReplyData();
    }
  });

  /* ---------- HOLD FOR MOBILE - NO COPY / NO SELECT / NO CALLOUT ---------- */
  (function preventCopyOnHold() {
    const style = document.createElement('style');
    style.textContent = '.msg-row, .msg-row *, .bubble, .bubble * { -webkit-touch-callout: none !important; -webkit-user-select: none !important; user-select: none !important; } .msg-row input, .msg-row textarea { -webkit-user-select: text !important; user-select: text !important; }';
    document.head.appendChild(style);
    chatMessages.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); return false; });
    chatMessages.addEventListener('selectstart', (e) => { e.preventDefault(); return false; });
    chatMessages.addEventListener('copy', (e) => { e.preventDefault(); return false; });
    chatBackground.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.msg-row, .hold-pill, .action-pill')) { e.preventDefault(); e.stopPropagation(); return false; }
    });
  })();

  /* ---------- HOLD PILL - Reply button (Main builds pill, we catch Reply) ---------- */
  document.addEventListener('click', (e) => {
    const replyBtn = e.target.closest('[data-action="reply"], .hold-reply, .pill-reply, .action-reply, #holdReplyBtn');
    if (!replyBtn) return;
    let row = window.nkCurrentHoldRow || window.nkCurrentReactionRow || null;
    if (!row) {
      const pill = replyBtn.closest('.hold-pill, .action-pill, #holdPill, #actionPill');
      if (pill && pill.dataset.messageId) {
        row = chatMessages.querySelector(`.msg-row[data-message-id="${pill.dataset.messageId}"]`);
      }
    }
    if (!row) return;
    e.preventDefault(); e.stopPropagation();
    setReplyForRow(row);
  });

  function refresh() { if (window.lucide) window.lucide.createIcons(); }
  function showToast(msg = 'Added') {
    if (window.showToast && toast) { window.showToast(msg); return; }
    if (!toast) return;
    const sp = toast.querySelector('span'); if (sp) sp.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
    refresh();
  }
  function cleanSrc(src) { return (src || '').split('#')[0]; }
  function loadingHtml(cls) {
    return `<div class="media-loading-overlay ${cls}"><div class="media-loading-circle"><i data-lucide="download" class="media-download-icon"></i><i data-lucide="rotate-ccw" class="media-retry-icon"></i><svg class="media-progress-ring" viewBox="0 0 48 48"><circle class="media-progress-bg" cx="24" cy="24" r="20"></circle><circle class="media-progress-fill" cx="24" cy="24" r="20"></circle></svg><span class="media-loading-percent">0%</span></div></div>`;
  }

  /* ---------- LOADING ---------- */
  function runLoading(bubble, done) {
    if (!bubble) { if (done) done(); return; }
    bubble.classList.add('is-loading');
    const ov = bubble.querySelector('.media-loading-overlay');
    if (!ov) { bubble.classList.remove('is-loading'); if (done) done(); return; }
    ov.hidden = false; ov.classList.remove('is-retry');
    let p = 0;
    const iv = setInterval(() => {
      p += Math.floor(Math.random() * 18) + 8;
      if (p >= 100) {
        p = 100; clearInterval(iv);
        ov.hidden = true; bubble.classList.remove('is-loading');
        const pct = ov.querySelector('.media-loading-percent'); if (pct) pct.textContent = '100%';
        const ring = ov.querySelector('.media-progress-fill'); if (ring) ring.style.strokeDashoffset = 0;
        if (done) done(); return;
      }
      const pct = ov.querySelector('.media-loading-percent'); if (pct) pct.textContent = p + '%';
      const ring = ov.querySelector('.media-progress-fill');
      if (ring) ring.style.strokeDashoffset = 126 - (126 * p / 100);
    }, 180);
    if (!ov.dataset.retryBound) {
      ov.dataset.retryBound = '1';
      ov.addEventListener('click', () => {
        if (!ov.classList.contains('is-retry')) return;
        ov.classList.remove('is-retry'); runLoading(bubble, done);
      });
    }
  }
  window.nkRunLoading = runLoading;
  window.simulateMediaLoading = runLoading;

  /* ---------- REACTION BADGE ---------- */
  function setReactionBadge(row, emoji) {
    const badge = row?.querySelector('.msg-reaction-badge'); if (!badge) return;
    badge.textContent = emoji; badge.classList.add('show'); badge.dataset.reaction = emoji;
  }
  window.nkSetReactionBadge = setReactionBadge;
  document.addEventListener('click', e => {
    const badge = e.target.closest('.msg-reaction-badge'); if (!badge) return;
    const row = badge.closest('.msg-row'); if (!row) return;
    window.nkCurrentReactionRow = row;
    const pop = $('#reactionActionPopup');
    if (pop) pop.classList.add('show');
  });

  /* ---------- BIND ROW - Sticker / Video autoplay ---------- */
  function bindReactionRow(row) {
    if (!row || row.dataset.reactionBound) return;
    row.dataset.reactionBound = '1';
    row.style.webkitTouchCallout = 'none';
    row.style.webkitUserSelect = 'none';
    row.style.userSelect = 'none';
    const sv = row.querySelector('.sticker-bubble video');
    if (sv && !sv.dataset.boundSticker) {
      sv.dataset.boundSticker = '1';
      sv.muted = true; sv.playsInline = true; sv.preload = 'auto';
      sv.setAttribute('muted', ''); sv.setAttribute('playsinline', ''); sv.setAttribute('webkit-playsinline', '');
      sv.loop = true; sv.autoplay = true;
      const tryPlay = () => sv.play().catch(() => {});
      sv.addEventListener('canplay', tryPlay, { once: true });
      setTimeout(tryPlay, 200);
      sv.addEventListener('click', e => { e.stopPropagation(); openVideoFull(cleanSrc(sv.src), ''); });
    }
    const nv = row.querySelector('.video-bubble video, .video-wrap video');
    if (nv && !nv.dataset.boundNormal) {
      nv.dataset.boundNormal = '1'; nv.loop = false; nv.autoplay = false;
      nv.addEventListener('click', () => openVideoFull(cleanSrc(nv.src), row.querySelector('.img-caption-text')?.innerText || ''));
      const pc = row.querySelector('.video-play-center');
      if (pc && !pc.dataset.bound) {
        pc.dataset.bound = '1';
        pc.addEventListener('click', e => { e.stopPropagation(); openVideoFull(cleanSrc(nv.src), row.querySelector('.img-caption-text')?.innerText || ''); });
      }
    }
  }
  $$('.msg-row').forEach(bindReactionRow);
  new MutationObserver(muts => {
    muts.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType === 1 && n.classList?.contains('msg-row')) bindReactionRow(n);
    }));
  }).observe(chatMessages, { childList: true, subtree: true });
  window.bindReactionRow = bindReactionRow;

  /* ---------- STICKER ---------- */
  function forcePlayStickerVideos() {
    $$('.sticker-item video, .sticker-bubble video').forEach(v => {
      if (v.paused) {
        v.muted = true; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
        v.play().catch(() => {});
      }
    });
  }
  function renderStickers() {
    if (!stickerGrid || !stickerAddBox) return;
    stickerGrid.querySelectorAll('.sticker-item').forEach(e => e.remove());
    const seen = new Set();
    const all = [...memoryVideoStickers, ...stickers];
    all.forEach(item => {
      const src = cleanSrc(item.src);
      if (!src || seen.has(src)) return; seen.add(src);
      const type = item.type || 'image';
      const div = document.createElement('div');
      div.className = 'sticker-item' + (type === 'video' ? ' is-video' : '');
      div.style.position = 'relative'; div.style.overflow = 'hidden';
      div.style.background = '#000'; div.style.borderRadius = '12px';
      if (type === 'video') {
        const video = document.createElement('video');
        video.muted = true; video.playsInline = true; video.preload = 'auto';
        video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', ''); video.setAttribute('muted', '');
        video.style.width = '100%'; video.style.height = '100%';
        video.style.objectFit = 'cover'; video.style.borderRadius = '12px';
        video.src = src; video.loop = true; video.autoplay = true;
        const tryPlay = () => video.play().catch(() => {});
        video.addEventListener('canplay', tryPlay, { once: true });
        video.addEventListener('loadeddata', tryPlay, { once: true });
        setTimeout(tryPlay, 120);
        div.appendChild(video);
      } else {
        const img = document.createElement('img');
        img.src = src;
        img.style.width = '100%'; img.style.height = '100%'; img.style.objectFit = 'cover';
        div.appendChild(img);
      }
      div.onclick = () => sendSticker(src, type);
      stickerGrid.insertBefore(div, stickerAddBox);
    });
    refresh();
    setTimeout(forcePlayStickerVideos, 400);
  }
  window.renderStickers = renderStickers;

  function buildQuotedHtml() {
    if (!currentReply) return '';
    return `<div class="quoted-reply">${currentReply.thumb ? `<img class="quoted-thumb" src="${currentReply.thumb}">` : ''}<div class="quoted-content"><span class="quoted-name">${currentReply.name}</span><span class="quoted-text">${currentReply.text}</span></div></div>`;
  }
  window.nkBuildQuotedHtml = buildQuotedHtml;

  function sendSticker(src, type = 'image') {
    const id = 'msg_' + Date.now();
    const row = document.createElement('div');
    row.className = 'msg-row sender';
    row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = 'sticker';
    const clean = cleanSrc(src);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const quotedHtml = buildQuotedHtml();
    if (type === 'video') {
      row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble sticker-bubble is-loading">${quotedHtml}<div class="sticker-media-wrap">${loadingHtml('sticker-loading')}</div><span class="msg-meta sticker-meta right-meta"><span class="msg-time">${time}</span><i data-lucide="check-check" class="tick-icon blue"></i></span><span class="msg-reaction-badge" id="reaction-${id}"></span></div>`;
      const wrap = row.querySelector('.sticker-media-wrap');
      const video = document.createElement('video');
      video.src = clean; video.muted = true; video.playsInline = true; video.preload = 'auto';
      video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', ''); video.setAttribute('muted', '');
      video.style.borderRadius = '12px'; video.loop = true; video.autoplay = true;
      wrap.prepend(video);
      video.addEventListener('canplay', () => video.play().catch(() => {}), { once: true });
      setTimeout(() => video.play().catch(() => {}), 150);
      runLoading(row.querySelector('.bubble'));
    } else {
      row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble sticker-bubble is-loading">${quotedHtml}<div class="sticker-media-wrap"><img src="${clean}">${loadingHtml('sticker-loading')}</div><span class="msg-meta sticker-meta right-meta"><span class="msg-time">${time}</span><i data-lucide="check-check" class="tick-icon blue"></i></span><span class="msg-reaction-badge" id="reaction-${id}"></span></div>`;
      runLoading(row.querySelector('.bubble'));
    }
    const typing = $('#typingIndicator');
    if (typing) chatMessages.insertBefore(row, typing); else chatMessages.appendChild(row);
    if (window.bindRow) window.bindRow(row);
    bindReactionRow(row); refresh();
    chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
    stickerPanel?.classList.remove('show');
    chatBackground.classList.remove('sticker-open');
    clearReplyData();
  }
  window.sendSticker = sendSticker;

  function renderChatStickersSelect() {
    if (!stickerSelectGrid) return;
    stickerSelectGrid.innerHTML = '';
    const favSrcs = new Set([...stickers, ...memoryVideoStickers].map(s => cleanSrc(s.src)));
    $$('.image-bubble img, .video-bubble video, .sticker-bubble img, .sticker-bubble video').forEach(el => {
      const src = el.src || el.currentSrc; if (!src) return;
      const clean = cleanSrc(src); if (favSrcs.has(clean)) return;
      const div = document.createElement('div');
      div.className = 'sticker-item selectable selected';
      if (el.tagName === 'VIDEO') {
        const v = document.createElement('video');
        v.src = clean; v.muted = true; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        div.appendChild(v);
      } else {
        const img = document.createElement('img'); img.src = clean; div.appendChild(img);
      }
      div.dataset.src = clean;
      div.dataset.type = el.tagName === 'VIDEO' ? 'video' : 'image';
      div.onclick = () => div.classList.toggle('selected');
      stickerSelectGrid.appendChild(div);
    });
  }

  /* ---------- FULL VIDEO ---------- */
  function openVideoFull(src, caption) {
    if (!videoFullOverlay || !videoFullPlayer) return;
    videoFullPlayer.src = cleanSrc(src);
    if (videoFullCaption) videoFullCaption.textContent = caption || '';
    videoFullOverlay.classList.add('show');
    videoFullPlayer.loop = false; videoFullPlayer.muted = false;
    videoFullPlayer.play().catch(() => {});
    refresh();
  }
  function closeVideoFull() {
    videoFullOverlay?.classList.remove('show');
    if (videoFullPlayer) { videoFullPlayer.pause(); videoFullPlayer.src = ''; }
  }
  window.openVideoFull = openVideoFull;
  window.closeVideoFull = closeVideoFull;
  videoFullClose?.addEventListener('click', e => { e.stopPropagation(); closeVideoFull(); });
  videoFullOverlay?.addEventListener('click', e => {
    if (e.target === videoFullPlayer || e.target.closest('.video-full-caption') || e.target.closest('.preview-header')) return;
    closeVideoFull();
  });

  /* ---------- PREVIEW ---------- */
  function openPreview(src, type = 'image') {
    if (!imagePreview) return;
    previewType = type; previewObjectUrl = src;
    if (type === 'video') {
      if (previewImage) previewImage.style.display = 'none';
      if (previewVideo) { previewVideo.src = cleanSrc(src); previewVideo.style.display = 'block'; }
    } else {
      if (previewVideo) { previewVideo.style.display = 'none'; previewVideo.pause(); }
      if (previewImage) { previewImage.src = cleanSrc(src); previewImage.style.display = 'block'; }
    }
    imagePreview.classList.add('show');
    refresh();
  }
  function handleFile(file) {
    if (!file) return;
    openPreview(URL.createObjectURL(file), file.type.startsWith('video/') ? 'video' : 'image');
  }
  // NOTE: Main JS already handles galleryInput change -> handlePickedFile.
  // Reaction only handles cameraInput if Main missed it, to avoid double preview.
  if (cameraInput && !cameraInput.dataset.reactionBound) {
    cameraInput.dataset.reactionBound = '1';
    cameraInput.addEventListener('change', e => handleFile(e.target.files[0]));
  }
  function closePreview() {
    imagePreview?.classList.remove('show');
    if (previewVideo) { previewVideo.pause(); previewVideo.src = ''; }
    if (captionInput) captionInput.value = '';
  }
  previewClose?.addEventListener('click', closePreview);
  previewCancelText?.addEventListener('click', closePreview);
  imagePreview?.addEventListener('click', e => {
    if (e.target === imagePreview || e.target.classList.contains('preview-blur-bg')) closePreview();
  });
  previewSendBtn?.addEventListener('click', () => {
    const caption = captionInput?.value.trim() || '';
    const replyData = getCurrentReplyData();
    let quotedHtml = '';
    if (replyData) {
      quotedHtml = `<div class="quoted-reply">${replyData.thumb ? `<img class="quoted-thumb" src="${replyData.thumb}">` : ''}<div class="quoted-content"><span class="quoted-name">${replyData.name}</span><span class="quoted-text">${replyData.text}</span></div></div>`;
    }
    const id = 'msg_' + Date.now();
    const row = document.createElement('div');
    row.className = 'msg-row sender';
    row.dataset.messageId = id; row.dataset.owner = 'sender'; row.dataset.msgType = previewType;
    const clean = cleanSrc(previewObjectUrl);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (previewType === 'video') {
      row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble video-bubble with-caption is-loading">${quotedHtml}<div class="video-wrap"><video src="${clean}"></video><button class="video-play-center"><i data-lucide="play"></i></button><span class="video-duration">00:10</span>${loadingHtml('')}<span class="msg-meta over-image right-meta"><span class="msg-time">${time}</span><i data-lucide="check-check" class="tick-icon blue"></i></span></div>${caption ? `<div class="img-caption-wrap"><p class="img-caption-text">${caption}</p></div>` : ''}<span class="msg-reaction-badge" id="reaction-${id}"></span></div>`;
    } else if (caption) {
      row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble image-bubble with-caption is-loading">${quotedHtml}<div class="img-wrap"><img src="${clean}">${loadingHtml('')}<span class="msg-meta over-image right-meta"><span class="msg-time">${time}</span><i data-lucide="check-check" class="tick-icon blue"></i></span></div><div class="img-caption-wrap"><p class="img-caption-text">${caption}</p></div><span class="msg-reaction-badge" id="reaction-${id}"></span></div>`;
    } else {
      row.innerHTML = `<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble image-bubble is-loading">${quotedHtml}<div class="img-wrap"><img src="${clean}">${loadingHtml('')}<span class="msg-meta over-image right-meta"><span class="msg-time">${time}</span><i data-lucide="check-check" class="tick-icon blue"></i></span></div><span class="msg-reaction-badge" id="reaction-${id}"></span></div>`;
    }
    const typing = $('#typingIndicator');
    if (typing) chatMessages.insertBefore(row, typing); else chatMessages.appendChild(row);
    if (window.bindRow) window.bindRow(row);
    bindReactionRow(row); refresh(); closePreview(); runLoading(row.querySelector('.bubble'));
    if (galleryInput) galleryInput.value = '';
    if (cameraInput) cameraInput.value = '';
    clearReplyData();
    chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
  });

  /* ---------- STICKER PANEL - Emoji in input = Sticker ONLY ---------- */
  function openStickerPanel() {
    const emojiPicker = $('#emojiPickerPanel');
    emojiPicker?.classList.remove('show');
    chatBackground.classList.remove('emoji-open');
    const isShow = stickerPanel?.classList.contains('show');
    if (isShow) {
      stickerPanel.classList.remove('show');
      chatBackground.classList.remove('sticker-open');
    } else {
      renderStickers();
      if (msgInput) msgInput.blur();
      stickerPanel?.classList.add('show');
      chatBackground.classList.add('sticker-open');
      if (window.nkClosePlusMenu) window.nkClosePlusMenu();
      refresh();
      setTimeout(forcePlayStickerVideos, 400);
    }
  }
  window.nkOpenStickerPanel = openStickerPanel;
  // Main JS already binds #emojiStickerBtn. Reaction binds as fallback only if Main missed.
  // To avoid double toggle, we use capture + check: if Main already toggled in this tick, skip.
  // Simple rule: Reaction listens on document, Main listens on button. Document runs after button,
  // so we stop if panel already toggled in last 150ms.
  let lastStickerToggle = 0;
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-emoji-btn], .emoji-btn, #emojiBtn, #stickerBtn');
    if (!btn) return;
    if (btn.id === 'emojiStickerBtn') return; // Main owns it
    e.stopPropagation(); e.preventDefault();
    const now = Date.now();
    if (now - lastStickerToggle < 150) return;
    lastStickerToggle = now;
    openStickerPanel();
  });
  $('#stickerPanelClose')?.addEventListener('click', () => {
    stickerPanel?.classList.remove('show');
    chatBackground.classList.remove('sticker-open');
  });
  msgInput?.addEventListener('focus', () => {
    if (stickerPanel?.classList.contains('show')) {
      stickerPanel.classList.remove('show');
      chatBackground.classList.remove('sticker-open');
    }
  });
  stickerAddBox?.addEventListener('click', () => {
    renderChatStickersSelect();
    chatStickerSelectMode?.classList.add('show');
    stickerPanel?.classList.remove('show');
    chatBackground.classList.remove('sticker-open');
    refresh();
  });
  addStickerConfirmBtn?.addEventListener('click', () => {
    $$('.sticker-item.selected', chatStickerSelectMode).forEach(el => {
      const src = cleanSrc(el.dataset.src);
      const type = el.dataset.type || 'image';
      const exists = [...stickers, ...memoryVideoStickers].some(s => cleanSrc(s.src) === src);
      if (!exists) {
        if (type === 'video') memoryVideoStickers.push({ src, type });
        else { stickers.push({ src, type }); localStorage.setItem('my_stickers', JSON.stringify(stickers)); }
      }
    });
    renderStickers();
    chatStickerSelectMode?.classList.remove('show');
    if (msgInput) msgInput.blur();
    stickerPanel?.classList.add('show');
    chatBackground.classList.add('sticker-open');
    showToast('Sticker added');
    setTimeout(forcePlayStickerVideos, 300);
  });
  stickerSelectClose?.addEventListener('click', () => chatStickerSelectMode?.classList.remove('show'));
  addStickerCancelX?.addEventListener('click', () => chatStickerSelectMode?.classList.remove('show'));
  chatStickerSelectMode?.addEventListener('click', e => {
    if (e.target === chatStickerSelectMode) chatStickerSelectMode.classList.remove('show');
  });

  /* ---------- FFMPEG - Real 6s cut, no fake ---------- */
  async function ensureFFmpegLoaded() {
    if (ffmpegLoaded) return ffmpegInstance;
    if (ffmpegLoading) return null;
    ffmpegLoading = true;
    try {
      if (ffmpegLoader) ffmpegLoader.classList.add('show');
      if (!window.FFmpeg) {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/ffmpeg.min.js';
          s.onload = res; s.onerror = rej;
          document.head.appendChild(s);
        });
      }
      if (!window.FFmpeg) throw new Error('ffmpeg not loaded');
      const { createFFmpeg, fetchFile } = window.FFmpeg;
      window.FFmpeg.fetchFile = fetchFile;
      ffmpegInstance = createFFmpeg({
        log: false,
        corePath: 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js',
      });
      await ffmpegInstance.load();
      ffmpegLoaded = true;
      showToast('Editor ready');
    } catch (e) {
      console.log('ffmpeg fallback', e);
      ffmpegLoaded = false;
    } finally {
      ffmpegLoading = false;
      if (ffmpegLoader) ffmpegLoader.classList.remove('show');
    }
    return ffmpegInstance;
  }
  async function cutVideoWithFFmpeg(file, start, end) {
    const duration = Math.min(6, Math.max(0.2, end - start));
    if (cuttingLoader) {
      cuttingLoader.classList.add('show');
      const txt = cuttingLoader.querySelector('.cut-text');
      if (txt) txt.textContent = `Cutting video to ${duration.toFixed(1)}s...`;
    }
    try {
      const ffmpeg = await ensureFFmpegLoaded();
      if (!ffmpeg || !ffmpegLoaded) throw new Error('FFmpeg not ready - cannot fake cut');
      const input = 'input.mp4', output = 'output.mp4';
      ffmpeg.FS('writeFile', input, await window.FFmpeg.fetchFile(file));
      await ffmpeg.run('-ss', `${start}`, '-to', `${end}`, '-i', input, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-t', `${duration}`, '-movflags', '+faststart', output);
      const data = ffmpeg.FS('readFile', output);
      const blob = new Blob([data.buffer], { type: 'video/mp4' });
      try { ffmpeg.FS('unlink', input); ffmpeg.FS('unlink', output); } catch (e) {}
      return URL.createObjectURL(blob);
    } finally {
      if (cuttingLoader) cuttingLoader.classList.remove('show');
    }
  }
  window.cutVideoWithFFmpeg = cutVideoWithFFmpeg;
  window.ensureFFmpegLoaded = ensureFFmpegLoaded;

  /* ---------- CREATE STICKER ---------- */
  function closeCreatePage() {
    createPage?.classList.remove('show');
    if (createImage) { createImage.src = ''; createImage.style.display = 'none'; }
    if (createVideo) {
      createVideo.src = ''; createVideo.style.display = 'none';
      createVideo.pause(); createVideo.ontimeupdate = null;
    }
    if (createPlaceholder) createPlaceholder.style.display = 'flex';
    if (textOverlay) textOverlay.textContent = '';
    if (textOverlayWrapper) {
      textOverlayWrapper.style.display = 'none';
      textOverlayWrapper.style.left = '50%';
      textOverlayWrapper.style.top = '50%';
      textOverlayWrapper.style.transform = 'translate(-50%,-50%)';
    }
    if (videoTrimBar) videoTrimBar.style.display = 'none';
    if (stickerFileInput) stickerFileInput.value = '';
    cropScale = 1; cropX = 0; cropY = 0; originalVideoFile = null;
    if (createImage) createImage.style.transform = 'translate(0px,0px) scale(1)';
    if (createVideo) createVideo.style.transform = 'translate(0px,0px) scale(1)';
  }
  window.closeCreatePage = closeCreatePage;

  /* FIX: Text drag - touch no go hide text. Text stays visible while dragging. */
  let isDraggingText = false, sdX = 0, sdY = 0, sLeft = 0, sTop = 0;
  if (textOverlayWrapper) {
    const startDrag = (cx, cy) => {
      isDraggingText = true; sdX = cx; sdY = cy;
      const r = textOverlayWrapper.getBoundingClientRect();
      const pr = createCanvasEl.getBoundingClientRect();
      sLeft = r.left - pr.left; sTop = r.top - pr.top;
      textOverlayWrapper.style.opacity = '1'; // FIX: never hide on touch
      textOverlayWrapper.style.display = 'flex';
    };
    textOverlayWrapper.addEventListener('touchstart', e => {
      if (e.target.classList.contains('resize-handle')) return;
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    textOverlayWrapper.addEventListener('touchmove', e => {
      if (!isDraggingText) return;
      e.preventDefault();
      textOverlayWrapper.style.left = (sLeft + e.touches[0].clientX - sdX) + 'px';
      textOverlayWrapper.style.top = (sTop + e.touches[0].clientY - sdY) + 'px';
      textOverlayWrapper.style.opacity = '1';
    }, { passive: false });
    textOverlayWrapper.addEventListener('touchend', () => { isDraggingText = false; textOverlayWrapper.style.opacity = '1'; });
    textOverlayWrapper.addEventListener('mousedown', e => { startDrag(e.clientX, e.clientY); e.preventDefault(); });
    window.addEventListener('mousemove', e => {
      if (!isDraggingText) return;
      textOverlayWrapper.style.left = (sLeft + e.clientX - sdX) + 'px';
      textOverlayWrapper.style.top = (sTop + e.clientY - sdY) + 'px';
    });
    window.addEventListener('mouseup', () => isDraggingText = false);
  }

  function updateCropTransform() {
    const t = `translate(${cropX}px, ${cropY}px) scale(${cropScale})`;
    if (createImage && createImage.style.display !== 'none') createImage.style.transform = t;
    if (createVideo && createVideo.style.display !== 'none') createVideo.style.transform = t;
  }
  function initIphoneCrop() {
    if (!createCanvasEl || createCanvasEl.dataset.bound) return;
    createCanvasEl.dataset.bound = '1';
    let isDraggingCrop = false;
    createCanvasEl.addEventListener('touchstart', e => {
      if (e.target.closest('#textOverlayWrapper')) return;
      if (e.touches.length === 1) { isDraggingCrop = true; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY; }
      else if (e.touches.length === 2) {
        lastDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    }, { passive: true });
    createCanvasEl.addEventListener('touchmove', e => {
      if (e.target.closest('#textOverlayWrapper')) return;
      if (e.touches.length === 1 && isDraggingCrop) {
        const dx = e.touches[0].clientX - lastX, dy = e.touches[0].clientY - lastY;
        cropX += dx; cropY += dy; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
        updateCropTransform();
      } else if (e.touches.length === 2) {
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (lastDist > 0) {
          cropScale *= dist / lastDist;
          cropScale = Math.max(1, Math.min(3, cropScale));
          updateCropTransform();
        }
        lastDist = dist;
      }
      if (e.touches.length > 0) e.preventDefault();
    }, { passive: false });
    createCanvasEl.addEventListener('touchend', () => { isDraggingCrop = false; lastDist = 0; });
    createCanvasEl.addEventListener('mousedown', e => {
      if (e.target.closest('#textOverlayWrapper')) return;
      isDraggingCrop = true; lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('mousemove', e => {
      if (!isDraggingCrop) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      cropX += dx; cropY += dy; lastX = e.clientX; lastY = e.clientY;
      updateCropTransform();
    });
    window.addEventListener('mouseup', () => isDraggingCrop = false);
    createCanvasEl.addEventListener('wheel', e => {
      e.preventDefault();
      cropScale += e.deltaY < 0 ? 0.1 : -0.1;
      cropScale = Math.max(1, Math.min(3, cropScale));
      updateCropTransform();
    }, { passive: false });
  }
  initIphoneCrop();

  createPlaceholder?.addEventListener('click', () => stickerFileInput?.click());
  stickerFileInput?.addEventListener('change', e => {
    const file = e.target.files[0]; if (!file) return;
    originalVideoFile = file.type.startsWith('video/') ? file : null;
    const url = URL.createObjectURL(file);
    cropScale = 1; cropX = 0; cropY = 0;
    if (file.type.startsWith('video/')) {
      if (createImage) createImage.style.display = 'none';
      if (createVideo) {
        createVideo.src = url; createVideo.style.display = 'block';
        createVideo.load(); createVideo.style.transform = 'translate(0px,0px) scale(1)';
      }
      if (videoTrimBar) videoTrimBar.style.display = 'flex';
      if (trimStart) { trimStart.min = 0; trimStart.value = 0; }
      if (trimEnd) trimEnd.value = 6;
      if (trimLabel) trimLabel.textContent = '0.0s - 6.0s (max 6s)';
      if (createVideo) {
        createVideo.addEventListener('loadedmetadata', () => {
          const dur = createVideo.duration;
          if (trimStart) trimStart.max = dur;
          if (trimEnd) { trimEnd.max = dur; trimEnd.value = Math.min(dur, 6); }
          if (trimStart) trimStart.value = 0;
          if (trimLabel) trimLabel.textContent = `${parseFloat(trimStart.value).toFixed(1)}s - ${parseFloat(trimEnd.value).toFixed(1)}s`;
          createVideo.currentTime = 0;
          createVideo.ontimeupdate = () => {
            const s = parseFloat(trimStart.value) || 0, en = parseFloat(trimEnd.value) || 6;
            if (createVideo.currentTime >= en) createVideo.currentTime = s;
          };
        }, { once: true });
      }
      ensureFFmpegLoaded();
    } else {
      if (createVideo) { createVideo.style.display = 'none'; createVideo.pause(); createVideo.ontimeupdate = null; }
      if (createImage) {
        createImage.src = url; createImage.style.display = 'block';
        createImage.style.transform = 'translate(0px,0px) scale(1)';
      }
      if (videoTrimBar) videoTrimBar.style.display = 'none';
    }
    if (createPlaceholder) createPlaceholder.style.display = 'none';
    if (textOverlayWrapper) {
      textOverlayWrapper.style.display = 'flex';
      textOverlayWrapper.style.left = '50%';
      textOverlayWrapper.style.top = '55%';
      textOverlayWrapper.style.transform = 'translate(-50%,-50%)';
      textOverlayWrapper.style.opacity = '1';
    }
  });

  trimStart?.addEventListener('input', () => {
    let en = parseFloat(trimEnd.value);
    let s = parseFloat(trimStart.value);
    if (s >= en - 0.2) trimStart.value = (en - 0.2).toFixed(1);
    if ((parseFloat(trimEnd.value) - parseFloat(trimStart.value)) > 6) trimEnd.value = (parseFloat(trimStart.value) + 6).toFixed(1);
    if (trimLabel) trimLabel.textContent = `${parseFloat(trimStart.value).toFixed(1)}s - ${parseFloat(trimEnd.value).toFixed(1)}s`;
    if (createVideo) createVideo.currentTime = parseFloat(trimStart.value);
  });
  trimEnd?.addEventListener('input', () => {
    let s = parseFloat(trimStart.value);
    let en = parseFloat(trimEnd.value);
    if (en <= s + 0.2) trimEnd.value = (s + 0.2).toFixed(1);
    if ((parseFloat(trimEnd.value) - parseFloat(trimStart.value)) > 6) {
      trimEnd.value = (parseFloat(trimStart.value) + 6).toFixed(1);
      showToast('Max 6 seconds');
    }
    if (trimLabel) trimLabel.textContent = `${parseFloat(trimStart.value).toFixed(1)}s - ${parseFloat(trimEnd.value).toFixed(1)}s`;
  });

  addTextBtn?.addEventListener('click', () => {
    if (textOverlayWrapper) {
      textOverlayWrapper.style.display = 'flex';
      textOverlayWrapper.style.opacity = '1';
    }
    if (textOverlay) textOverlay.focus();
  });
  /* FIX: Bold go work - toggle class + keep text visible */
  boldTextBtn?.addEventListener('click', () => {
    if (!textOverlay) return;
    const isBold = textOverlay.classList.toggle('bold');
    textOverlay.style.fontWeight = isBold ? '900' : '800';
    textOverlay.style.opacity = '1';
    textOverlay.focus();
  });
  /* FIX: Zoom go work - scale text, not hide am */
  zoomTextBtn?.addEventListener('click', () => {
    textScale = textScale >= 1.8 ? 1 : textScale + 0.2;
    if (textOverlay) {
      textOverlay.style.transform = `scale(${textScale})`;
      textOverlay.style.opacity = '1';
    }
  });
  cropBtn?.addEventListener('click', () => {
    isCropped = !isCropped;
    showToast(isCropped ? 'Crop mode: drag & pinch image' : 'Crop reset');
    if (!isCropped) { cropScale = 1; cropX = 0; cropY = 0; updateCropTransform(); }
  });

  function bakeImageWithTextAndCrop(src, cb) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const img = new Image(); img.src = src;
    img.onload = () => {
      ctx.clearRect(0, 0, 512, 512); ctx.save();
      const rect = createCanvasEl.getBoundingClientRect();
      const ratio = 512 / rect.width;
      ctx.translate(256 + cropX * ratio, 256 + cropY * ratio);
      ctx.scale(cropScale, cropScale);
      ctx.drawImage(img, -256, -256, 512, 512);
      ctx.restore();
      if (textOverlay && textOverlay.textContent.trim() && textOverlayWrapper.style.display !== 'none') {
        const wRect = textOverlayWrapper.getBoundingClientRect();
        const cRect = createCanvasEl.getBoundingClientRect();
        const relX = ((wRect.left + wRect.width / 2) - cRect.left) / cRect.width * 512;
        const relY = ((wRect.top + wRect.height / 2) - cRect.top) / cRect.height * 512;
        const fontSize = Math.round(22 * textScale);
        ctx.font = `${textOverlay.classList.contains('bold') ? '900' : '800'} ${fontSize}px sans-serif`;
        ctx.fillStyle = 'white'; ctx.strokeStyle = 'black'; ctx.lineWidth = 4;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeText(textOverlay.textContent, relX, relY);
        ctx.fillText(textOverlay.textContent, relX, relY);
      }
      cb(canvas.toDataURL('image/png'));
    };
    img.onerror = () => cb(src);
  }

  createAddBtn?.addEventListener('click', async () => {
    const hasImage = createImage && createImage.src && createImage.style.display !== 'none' && createImage.src !== '';
    const hasVideo = createVideo && createVideo.src && createVideo.style.display !== 'none' && createVideo.src !== '';
    if (!hasImage && !hasVideo) { showToast('Select image or video first'); return; }
    createAddBtn.disabled = true; createAddBtn.textContent = 'Adding...';
    try {
      if (hasVideo) {
        const start = parseFloat(trimStart.value) || 0;
        const end = parseFloat(trimEnd.value) || 6;
        if ((end - start) > 6.1) { showToast('Max 6 seconds'); return; }
        if (!originalVideoFile) { showToast('No video file'); return; }
        const finalSrc = await cutVideoWithFFmpeg(originalVideoFile, start, end);
        memoryVideoStickers.push({ src: cleanSrc(finalSrc), type: 'video' });
        renderStickers(); closeCreatePage(); showToast('Video sticker added - 6s real cut');
      } else if (hasImage) {
        bakeImageWithTextAndCrop(createImage.src, (finalSrc) => {
          stickers.push({ src: finalSrc, type: 'image' });
          localStorage.setItem('my_stickers', JSON.stringify(stickers));
          renderStickers(); closeCreatePage(); showToast('Sticker added');
        });
        return;
      }
    } catch (err) {
      console.error(err);
      showToast('Error cutting - try again, FFmpeg needs https');
    } finally {
      createAddBtn.disabled = false; createAddBtn.textContent = 'Add';
      setTimeout(() => {
        if (stickerPanel) {
          stickerPanel.classList.add('show');
          chatBackground.classList.add('sticker-open');
        }
        refresh();
        setTimeout(forcePlayStickerVideos, 400);
      }, 150);
    }
  });
  createClose?.addEventListener('click', closeCreatePage);
  createBack?.addEventListener('click', closeCreatePage);
  createCancelBtn?.addEventListener('click', closeCreatePage);
  createPage?.addEventListener('click', e => { if (e.target === createPage) closeCreatePage(); });

  /* ---------- ESC ---------- */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (createPage?.classList.contains('show')) closeCreatePage();
    else if (videoFullOverlay?.classList.contains('show')) closeVideoFull();
    else if (imagePreview?.classList.contains('show')) closePreview();
  });

  setInterval(forcePlayStickerVideos, 2500);
  renderStickers();
  renderChatStickersSelect();
  setTimeout(forcePlayStickerVideos, 700);
  refresh();
  console.log('NK Reaction - CLEAN - Hold No Copy + Pill Reply + Emoji = Sticker + Real 6s Cut');
})();
