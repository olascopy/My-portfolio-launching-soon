// SWIPE TO REPLY CLEAN - after Main, before Reaction
(function(){
'use strict';
const chatMessages=document.getElementById('chatMessages');
const replyPreview=document.getElementById('replyPreview');
const replyName=document.getElementById('replyPreviewName');
const replyText=document.getElementById('replyPreviewText');
const replyThumb=document.getElementById('replyPreviewThumb');
const replyClose=document.getElementById('replyPreviewClose');
const msgInput=document.getElementById('msgInput');
if(!chatMessages||!replyPreview)return;
let currentReplyData=null;
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// quote html single, same as html
function buildQuotedHtml(data=currentReplyData){
  if(!data)return'';
  return `<div class="quoted-msg">${data.thumb?`<img class="quoted-thumb" src="${esc(data.thumb)}">`:''}<span class="quoted-name">${esc(data.name)}</span><span class="quoted-text">${esc(data.text)}</span></div>`;
}
window.nkBuildQuotedHtml=buildQuotedHtml;
// set reply swipe + hold pill same
function setReply(row){
  if(!row||row.classList.contains('no-actions')||row.classList.contains('call-row')||row.classList.contains('deleted-row')||row.classList.contains('hide-group'))return;
  const bubble=row.querySelector('.bubble');if(!bubble)return;
  const type=row.dataset.msgType||'';
  let text=bubble.querySelector('.msg-text')?.innerText?.trim()
    ||bubble.querySelector('.img-caption-text')?.innerText?.trim()||'';
  if(!text){
    if(type==='sticker'||bubble.classList.contains('sticker-bubble'))text='Sticker';
    else if(type==='voice'||bubble.classList.contains('voice-bubble'))text='Voice message '+(row.querySelector('.voice-duration')?.innerText||'');
    else if(type==='video'||bubble.classList.contains('video-bubble'))text='Video';
    else if(type==='image'||bubble.classList.contains('image-bubble'))text='Photo';
    else text='Message';
  }
  const img=bubble.querySelector('.img-wrap img,.sticker-wrap img');
  const vid=bubble.querySelector('.video-wrap video');
  const thumb=img?.src||vid?.poster||'';
  const name=row.classList.contains('sender')?'You':(document.getElementById('chatHeaderName')?.textContent?.trim()||'Contact');
  currentReplyData={name,text:text.slice(0,80),thumb,rowId:row.dataset.messageId||'',type};
  if(replyName)replyName.textContent=name;
  if(replyText)replyText.textContent=currentReplyData.text;
  if(replyThumb){
    replyThumb.src=thumb;
    replyThumb.style.display=thumb?'block':'none';
  }
  // fix show border
  replyPreview.hidden=false;
  replyPreview.classList.remove('hidden');
  replyPreview.classList.add('show');
  const scrollBtn=document.getElementById('scrollDownBtn');
  if(scrollBtn)scrollBtn.style.bottom='138px';
  window.closeHold?.();
  msgInput?.focus();
  window.lucide&&lucide.createIcons();
}
function clearReplyData(){
  currentReplyData=null;
  replyPreview.hidden=true;
  replyPreview.classList.add('hidden');
  replyPreview.classList.remove('show');
  if(replyThumb)replyThumb.style.display='none';
  const scrollBtn=document.getElementById('scrollDownBtn');
  if(scrollBtn)scrollBtn.style.bottom='80px';
}
window.triggerSwipeReply=setReply;
window.setReplyRow=setReply;
window.nkSetReplyForRow=setReply;
window.getCurrentReplyData=()=>currentReplyData;
window.nkGetReplyData=()=>currentReplyData;
window.clearReplyData=clearReplyData;
window.nkClearReply=clearReplyData;
replyClose?.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();clearReplyData();
});
// hold pill reply same border
document.addEventListener('click',e=>{
  const btn=e.target.closest('#messageActionPill [data-action="reply"]');
  if(!btn)return;
  const row=window.nkCurrentHoldRow;
  if(!row)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  setReply(row);
},true);
// swipe gesture mobile
let sX=0,sY=0,cX=0,cY=0,curRow=null,swiping=false,horizontal=null,vibrated=false;
chatMessages.addEventListener('touchstart',e=>{
  const row=e.target.closest('.msg-row');
  if(!row||row.classList.contains('no-actions')||row.classList.contains('call-row')||row.classList.contains('deleted-row'))return;
  if(document.getElementById('chatBackground')?.classList.contains('select-mode'))return;
  if(document.querySelector('.popped-message-container.active'))return;
  curRow=row;sX=e.touches[0].clientX;sY=e.touches[0].clientY;
  cX=0;cY=0;swiping=false;horizontal=null;vibrated=false;
  row.classList.remove('releasing');
},{passive:true});
chatMessages.addEventListener('touchmove',e=>{
  if(!curRow)return;
  cX=e.touches[0].clientX-sX;cY=e.touches[0].clientY-sY;
  if(horizontal===null){
    if(Math.abs(cX)<6&&Math.abs(cY)<6)return;
    horizontal=Math.abs(cX)>Math.abs(cY);
    if(!horizontal){curRow=null;return} // vertical scroll
  }
  if(!horizontal)return;
  const move=Math.max(0,Math.min(80,cX));
  if(move>8){
    swiping=true;curRow.classList.add('swiping');
    const bubble=curRow.querySelector('.bubble');
    if(bubble){bubble.style.transition='none';bubble.style.transform=`translateX(${move}px)`}
    const icon=curRow.querySelector('.swipe-reply-icon');
    if(icon)icon.style.opacity=move>30?'1':'0';
    if(move>55&&!vibrated){navigator.vibrate?.(15);vibrated=true}
    if(e.cancelable)e.preventDefault();
  }
},{passive:false});
function endSwipe(){
  if(!curRow)return;
  const row=curRow,bubble=row.querySelector('.bubble'),icon=row.querySelector('.swipe-reply-icon');
  if(bubble){bubble.style.transition='transform .3s ease';bubble.style.transform='translateX(0px)'}
  if(icon)icon.style.opacity='';
  row.classList.remove('swiping');row.classList.add('releasing');
  if(swiping&&horizontal&&cX>50)setReply(row);
  setTimeout(()=>{row.classList.remove('releasing');if(bubble)bubble.style.transition=''},320);
  curRow=null;cX=0;cY=0;swiping=false;horizontal=null;
}
chatMessages.addEventListener('touchend',endSwipe,{passive:true});
chatMessages.addEventListener('touchcancel',endSwipe,{passive:true});
// desktop swipe icon only, double click na Reaction
chatMessages.addEventListener('click',e=>{
  const icon=e.target.closest('.swipe-reply-icon');if(!icon)return;
  const row=icon.closest('.msg-row');if(row)setReply(row);
});
console.log('SWIPE REPLY CLEAN BORDER FIXED');
})();