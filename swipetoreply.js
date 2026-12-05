// ===== SWIPE TO REPLY - FIXED - CLEAN - NO CUT =====
// FIX: Swipe reply MUST send with message - text AND image (previewSendBtn)
// FIX: Wrap window.addMessage so text send includes quote
// FIX: Keep reply data alive until image send finishes, don't clear early
// FIX: Select mode = no swipe, scroll still works. Vertical = scroll, Horizontal = swipe.
// Load AFTER konnekt-main.js, BEFORE reaction.js if possible
// ==========================
(() => {
  // ---------- DOM ----------
  const chatMessages = document.getElementById('chatMessages');
  const replyPreview = document.getElementById('replyPreview');
  const replyPreviewName = document.getElementById('replyPreviewName');
  const replyPreviewText = document.getElementById('replyPreviewText');
  const replyPreviewClose = document.getElementById('replyPreviewClose');
  const replyPreviewThumb = document.getElementById('replyPreviewThumb');
  const msgInputEl = document.getElementById('msgInput');
  const micBtnEl = document.getElementById('micSendBtn');
  const previewSendBtnEl = document.getElementById('previewSendBtn');
  if(!chatMessages) return;

  // ---------- STATE ----------
  let sX=0, sY=0, cX=0, cY=0;
  let curRow=null, swiping=false, isHorizontal=null, vib=false;
  let currentReplyData=null;
  let replyRow=null; // Keep row for thumb / type

  // ---------- HELPERS ----------
  function refreshIcons(){ if(window.lucide) lucide.createIcons(); }
  function escapeHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  // Build quoted HTML - same shape Main + Reaction use
  function buildQuotedHtml(){
    if(!currentReplyData) return '';
    const thumb = currentReplyData.thumb ? `<img class="quoted-thumb" src="${escapeHtml(currentReplyData.thumb)}" alt="">` : '';
    return `<div class="quoted-reply">${thumb}<div class="quoted-content"><span class="quoted-name">${escapeHtml(currentReplyData.name)}</span><span class="quoted-text">${escapeHtml(currentReplyData.text)}</span></div></div><div class="quoted-msg"><span class="quoted-name">${escapeHtml(currentReplyData.name)}</span><span class="quoted-text">${escapeHtml(currentReplyData.text)}</span></div>`;
  }
  window.nkBuildQuotedHtml = buildQuotedHtml;

  // ---------- SET REPLY - Used by swipe + hold pill ----------
  function setReply(row){
    if(!row) return;
    if(row.classList.contains('no-actions')) return;
    if(row.classList.contains('call-row')) return;
    const bubble=row.querySelector('.bubble'); if(!bubble) return;
    replyRow=row;

    // FIX: Get text correctly - text / image caption / video caption / sticker / voice
    const p=bubble.querySelector('p.msg-text, p:not(.img-caption-text)');
    const img=bubble.querySelector('.image-bubble img, .sticker-bubble img, .img-wrap img, .sticker-wrap img');
    const vid=bubble.querySelector('video');
    let txt='Message';
    if(p && p.innerText.trim()) txt=p.innerText.trim();
    else if(bubble.classList.contains('image-bubble')) txt=bubble.querySelector('.img-caption-text')?.innerText.trim() || 'Photo';
    else if(bubble.classList.contains('video-bubble')) txt=bubble.querySelector('.img-caption-text')?.innerText.trim() || 'Video';
    else if(bubble.classList.contains('sticker-bubble')) txt='Sticker';
    else if(bubble.classList.contains('voice-bubble')) txt='Voice message ' + (row.querySelector('.voice-duration')?.innerText || '');

    const isMe=row.classList.contains('sender');
    // FIX: Use real name - Main JS header name, not hardcoded Joshua
    const otherName=document.getElementById('chatHeaderName')?.textContent?.trim() || 'Joshua dayo';
    if(replyPreviewName) replyPreviewName.textContent=isMe?'You':otherName;
    if(replyPreviewText) replyPreviewText.textContent=txt.slice(0,80);

    // FIX: Thumb - image src OR video poster OR video src frame
    let thumbSrc='';
    if(img && img.src && !img.src.includes('data:')) thumbSrc=img.src;
    else if(vid && vid.poster) thumbSrc=vid.poster;
    else if(vid && vid.src) thumbSrc=vid.src;
    if(replyPreviewThumb){
      if(thumbSrc){ replyPreviewThumb.src=thumbSrc; replyPreviewThumb.style.display='block'; }
      else replyPreviewThumb.style.display='none';
    }

    // FIX: Save full data - name, text, thumb, type - for text AND image send
    currentReplyData={
      name: replyPreviewName?replyPreviewName.textContent:'You',
      text: txt.slice(0,80),
      thumb: thumbSrc,
      isImage: !!(img && bubble.classList.contains('image-bubble')),
      isVideo: !!vid,
      isSticker: bubble.classList.contains('sticker-bubble'),
      isVoice: bubble.classList.contains('voice-bubble'),
      rowId: row.dataset.messageId || ''
    };

    if(replyPreview) replyPreview.classList.add('show');
    const scrollBtn=document.getElementById('scrollDownBtn');
    if(scrollBtn) scrollBtn.style.bottom='138px';
    if(msgInputEl) msgInputEl.focus();
    refreshIcons();
  }

  // ---------- CLEAR ----------
  function clearReplyData(){
    currentReplyData=null; replyRow=null;
    if(replyPreview) replyPreview.classList.remove('show');
    if(replyPreviewThumb) replyPreviewThumb.style.display='none';
    const scrollBtn=document.getElementById('scrollDownBtn');
    if(scrollBtn) scrollBtn.style.bottom='80px';
  }
  window.triggerSwipeReply=setReply;
  window.setReplyRow=setReply;
  window.getCurrentReplyData=()=>currentReplyData;
  window.clearReplyData=clearReplyData;
  window.nkGetReplyData=()=>currentReplyData;
  window.nkClearReply=clearReplyData;

  // Close button
  if(replyPreviewClose && !replyPreviewClose.dataset.swipeBound){
    replyPreviewClose.dataset.swipeBound='1';
    replyPreviewClose.addEventListener('click',()=>{ clearReplyData(); });
  }

  // ---------- FIX: WRAP window.addMessage - Text send MUST include quote ----------
  // Main JS calls addMessage(text, owner) for text + Enter + mic send.
  // We wrap it once, so quote follows text automatically.
  (function wrapAddMessage(){
    if(window.__nkSwipeWrapped) return; window.__nkSwipeWrapped=true;
    // Wait for Main JS to define addMessage
    let tries=0;
    const tryWrap=()=>{
      tries++;
      if(typeof window.addMessage!=='function'){
        if(tries<50) setTimeout(tryWrap,100);
        return;
      }
      const orig=window.addMessage;
      window.addMessage=function(text, owner, opts={}){
        // FIX: If reply active, inject quote into opts
        if(currentReplyData && !opts.quote){
          opts={...opts, quote:{ name:currentReplyData.name, text:currentReplyData.text, thumb:currentReplyData.thumb }};
        }
        const row=orig.call(this, text, owner, opts);
        // FIX: If Main's addMessage no use opts.quote (old version), inject quoted HTML manually
        if(row && currentReplyData){
          const bubbleEl=row.querySelector('.bubble');
          if(bubbleEl && !bubbleEl.querySelector('.quoted-reply') && !bubbleEl.querySelector('.quoted-msg')){
            bubbleEl.insertAdjacentHTML('afterbegin', buildQuotedHtml());
          }
        }
        // FIX: Clear AFTER send, not before
        if(currentReplyData) clearReplyData();
        return row;
      };
    };
    tryWrap();
  })();

  // ---------- FIX: IMAGE SEND - Keep reply alive for previewSendBtn ----------
  // Reaction JS previewSendBtn reads getCurrentReplyData() at click time.
  // So we must NOT clear before it runs. We use capture + setTimeout clear.
  // If Reaction already handles quote, this just ensures data stays.
  if(previewSendBtnEl && !previewSendBtnEl.dataset.swipeBound){
    previewSendBtnEl.dataset.swipeBound='1';
    // Capture phase: do nothing, just let Reaction read data first.
    // Then clear AFTER Reaction has built the message (next tick).
    previewSendBtnEl.addEventListener('click',()=>{
      if(!currentReplyData) return;
      // FIX: Store copy, clear after 300ms so Reaction can read it
      const hadReply=true;
      setTimeout(()=>{ if(hadReply) clearReplyData(); }, 350);
    }, true);
  }

  // ---------- FIX: TEXT SEND BUTTON (B btn / micSendBtn) ----------
  // Main JS already sends via addMessage, wrapped above. This is backup:
  // If Main's mic button was bound before wrap, ensure Enter also works.
  // We do NOT double-send, we only ensure reply preview stays until send.
  if(msgInputEl && !msgInputEl.dataset.swipeEnterBound){
    msgInputEl.dataset.swipeEnterBound='1';
    msgInputEl.addEventListener('keydown', (e)=>{
      if(e.key==='Enter' && !e.shiftKey){
        // Let Main handle send, wrap will attach quote + clear.
        // No preventDefault here, Main does it.
      }
    });
  }

  // ---------- SWIPE GESTURE ----------
  chatMessages.addEventListener('touchstart', e=>{
    const row=e.target.closest('.msg-row'); if(!row) return;
    if(row.classList.contains('no-actions')) return;
    if(row.classList.contains('call-row')) return;
    if(document.querySelector('.popped-message-container.active')) return;
    if(row.classList.contains('select-mode') && e.touches.length>1) return;
    curRow=row; sX=e.touches[0].clientX; sY=e.touches[0].clientY; cX=0; cY=0; swiping=false; isHorizontal=null; vib=false;
    curRow.classList.remove('releasing');
  }, {passive:true});

  chatMessages.addEventListener('touchmove', e=>{
    if(!curRow) return;
    const touchX=e.touches[0].clientX; const touchY=e.touches[0].clientY;
    cX=touchX-sX; cY=touchY-sY;
    if(isHorizontal===null){
      if(Math.abs(cX)<5 && Math.abs(cY)<5) return;
      isHorizontal=Math.abs(cX)>Math.abs(cY);
      if(!isHorizontal){ curRow=null; return; } // Vertical = scroll
    }
    if(!isHorizontal) return;
    // Select mode = no swipe, allow scroll
    if(curRow.classList.contains('select-mode')){ curRow=null; isHorizontal=null; return; }
    if(cX<0) cX=0; if(cX>80) cX=80;
    if(cX>8){
      swiping=true; curRow.classList.add('swiping'); curRow.classList.remove('releasing');
      const bubble=curRow.querySelector('.bubble'); if(bubble) bubble.style.transform=`translateX(${cX}px)`;
      if(cX>55 && !vib){ if(navigator.vibrate) navigator.vibrate(15); vib=true; }
      if(e.cancelable && cX>12) e.preventDefault();
    }
  }, {passive:false});

  chatMessages.addEventListener('touchend', ()=>{
    if(!curRow){ isHorizontal=null; return; }
    const bubble=curRow.querySelector('.bubble');
    if(!bubble){ curRow=null; isHorizontal=null; return; }
    bubble.style.transition='transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    bubble.style.transform='translateX(0px)';
    curRow.classList.remove('swiping'); curRow.classList.add('releasing');
    if(cX>50 && swiping && isHorizontal){ setReply(curRow); }
    const rowRef=curRow;
    setTimeout(()=>{ rowRef.classList.remove('releasing'); if(rowRef.querySelector('.bubble')) rowRef.querySelector('.bubble').style.transition=''; },300);
    curRow=null; cX=0; cY=0; swiping=false; isHorizontal=null;
  }, {passive:true});

  chatMessages.addEventListener('touchcancel', ()=>{
    if(curRow){ const bubble=curRow.querySelector('.bubble'); if(bubble) bubble.style.transform='translateX(0px)'; curRow.classList.remove('swiping','releasing'); }
    curRow=null; isHorizontal=null;
  }, {passive:true});

  // ---------- DESKTOP: Double click + swipe icon ----------
  chatMessages.addEventListener('dblclick', e=>{
    const row=e.target.closest('.msg-row'); if(!row) return;
    if(row.classList.contains('no-actions')) return;
    if(row.classList.contains('call-row')) return;
    setReply(row);
  });
  chatMessages.addEventListener('click', e=>{
    const replyIcon=e.target.closest('.swipe-reply-icon'); if(!replyIcon) return;
    const row=replyIcon.closest('.msg-row'); if(row) setReply(row);
  });
})();