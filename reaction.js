// REACTION JS CLEAN - after Main
(function(){
'use strict';
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const chatMessages=$('#chatMessages'),chatBg=$('#chatBackground');
if(!chatMessages||!chatBg)return;
const stickerPanel=$('#stickerBorderPanel'),stickerGrid=$('#stickerGrid'),stickerAddBox=$('#stickerAddBox');
const selectMode=$('#chatStickerSelectMode'),selectGrid=$('#stickerSelectGrid');
const createPage=$('#createStickerPage'),createImage=$('#createStickerImage'),createVideo=$('#createStickerVideo');
const createCanvas=$('#createCanvas'),createPlaceholder=$('#createPlaceholder'),stickerFileInput=$('#stickerFileInput');
const textOverlay=$('#textOverlay'),textWrap=$('#textOverlayWrapper'),videoTrimBar=$('#videoTrimBar');
const trimStart=$('#trimStart'),trimEnd=$('#trimEnd'),trimLabel=$('#trimLabel'),cuttingLoader=$('#cuttingLoader');
// state
let stickers=[];
try{stickers=JSON.parse(localStorage.getItem('konnekt_my_stickers')||localStorage.getItem('my_stickers')||'[]').map(s=>typeof s==='string'?{src:s,type:'image'}:s)}catch(e){}
let memoryVideos=[],cropScale=1,cropX=0,cropY=0,lastDist=0,lastX=0,lastY=0,textScale=1,originalVideoFile=null;
const clean=src=>(src||'').split('#')[0];
const refresh=()=>window.lucide&&lucide.createIcons();
const toast=m=>window.showToast?.(m);
const isDesktop=()=>innerWidth>768;
function saveStickers(){try{localStorage.setItem('konnekt_my_stickers',JSON.stringify(stickers))}catch(e){}}
saveStickers();
// panel add remove
const allPanel=()=>[...memoryVideos,...stickers];
const isInPanel=src=>allPanel().some(s=>clean(s.src)===clean(src));
const rowStickerSrc=row=>clean(row?.querySelector('.sticker-wrap img,.sticker-bubble img,.sticker-wrap video,.sticker-bubble video')?.src||'');
const rowStickerType=row=>row?.querySelector('.sticker-wrap video,.sticker-bubble video')?'video':'image';
function addToPanel(src,type='image'){src=clean(src);if(!src||isInPanel(src))return false;
  if(type==='video'&&src.startsWith('blob:'))memoryVideos.push({src,type});
  else{stickers.push({src,type});saveStickers()}renderStickers();return true}
function removeFromPanel(src){src=clean(src);stickers=stickers.filter(s=>clean(s.src)!==src);
  memoryVideos=memoryVideos.filter(s=>clean(s.src)!==src);saveStickers();renderStickers()}
window.nkIsStickerInPanel=isInPanel;
// hold pill add/remove label
function updateHoldBtn(row){
  const btn=$('#favActionBtn');if(!btn)return;
  const isSticker=row?.dataset.msgType==='sticker'||row?.querySelector('.sticker-bubble');
  btn.hidden=!isSticker;btn.style.display=isSticker?'flex':'none';
  if(isSticker&&$('#favText'))$('#favText').textContent=isInPanel(rowStickerSrc(row))?'Remove sticker':'Add to sticker';
}
const mainOpenHold=window.openHold;
if(mainOpenHold&&!mainOpenHold.nkWrapped){
  window.openHold=row=>{mainOpenHold(row);updateHoldBtn(row)};
  window.openHold.nkWrapped=true;
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('#favActionBtn');if(!btn)return;
  const row=window.nkCurrentHoldRow;
  if(!row||!(row.dataset.msgType==='sticker'||row.querySelector('.sticker-bubble')))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  const src=rowStickerSrc(row);
  if(isInPanel(src)){removeFromPanel(src);toast('Sticker removed')}
  else{addToPanel(src,rowStickerType(row));toast('Sticker added')}
  window.closeHold?.();
},true);
// desktop click pill, double click reply
let clickTimer=null,lastClickRow=null,lastClickTime=0;
function replyRow(row){
  if(window.triggerSwipeReply)return window.triggerSwipeReply(row);
  const isSender=row.classList.contains('sender');
  const data={
    name:isSender?'You':($('#chatHeaderName')?.textContent||'Contact'),
    text:row.querySelector('.msg-text,.img-caption-text')?.innerText?.trim()
      ||(row.dataset.msgType==='sticker'?'Sticker':row.dataset.msgType==='voice'?'Voice message':row.dataset.msgType==='video'?'Video':row.dataset.msgType==='image'?'Photo':'Message'),
    thumb:row.querySelector('.img-wrap img,.sticker-wrap img,.video-wrap video')?.src||''
  };
  if(window.nkSetReplyData)return window.nkSetReplyData(data);
  window.pendingReply=data;
  if($('#replyPreviewName'))$('#replyPreviewName').textContent=data.name;
  if($('#replyPreviewText'))$('#replyPreviewText').textContent=data.text;
  const th=$('#replyPreviewThumb');if(th){th.src=data.thumb;th.style.display=data.thumb?'block':'none'}
  const p=$('#replyPreview');if(p){p.hidden=false;p.classList.remove('hidden');p.classList.add('show')}
  $('#msgInput')?.focus();
}
window.nkReplyRow=replyRow;
chatMessages.addEventListener('click',e=>{
  if(!isDesktop())return;
  const row=e.target.closest('.msg-row');if(!row)return;
  if(row.classList.contains('no-actions')||row.classList.contains('deleted-row')||row.classList.contains('hide-group'))return;
  if(e.target.closest('.msg-reaction-badge,button,a,.voice-play-btn'))return;
  if(chatBg.classList.contains('select-mode'))return; // Main select
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  const now=Date.now();
  const isDouble=lastClickRow===row&&now-lastClickTime<350;
  lastClickRow=row;lastClickTime=now;
  if(isDouble){
    clearTimeout(clickTimer);clickTimer=null;lastClickRow=null;
    window.closeHold?.();replyRow(row);return;
  }
  clearTimeout(clickTimer);
  clickTimer=setTimeout(()=>{
    clickTimer=null;
    if(row.dataset.msgType==='image'||row.dataset.msgType==='video')window.nkOpenMediaPreview?.(row);
    else window.openHold?.(row);
  },260);
},true);
chatMessages.addEventListener('dblclick',e=>{
  if(!isDesktop())return;
  const row=e.target.closest('.msg-row');if(!row)return;
  e.preventDefault();e.stopPropagation();
},true);
// no callout
const style=document.createElement('style');
style.textContent='.msg-row,.msg-row *{-webkit-touch-callout:none!important}';
document.head.appendChild(style);
// loading reuse Main
function runLoading(bubble,done){
  if(window.simulateMediaLoading)return window.simulateMediaLoading(bubble,done);
  bubble?.classList.remove('is-loading');done?.();
}
const loadingHtml=`<div class="media-loading-overlay sticker-loading-overlay"><div class="media-loading-circle"><i data-lucide="download"></i><i data-lucide="rotate-ccw"></i><svg class="media-progress-ring" viewBox="0 0 48 48"><circle class="media-progress-bg" cx="24" cy="24" r="20"></circle><circle class="media-progress-fill" cx="24" cy="24" r="20"></circle></svg><span class="media-loading-percent">0%</span></div></div>`;
function bindReactionRow(row){
  if(!row||row.dataset.reactionBound)return;row.dataset.reactionBound='1';
  const v=row.querySelector('.sticker-wrap video,.sticker-bubble video');
  if(v){v.muted=true;v.loop=true;v.playsInline=true;v.play().catch(()=>{})}
}
$$('.msg-row').forEach(bindReactionRow);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{
  if(n.nodeType===1&&n.classList?.contains('msg-row'))bindReactionRow(n);
}))).observe(chatMessages,{childList:true});
// render panel
function forcePlay(){$$('#stickerGrid video,.sticker-bubble video').forEach(v=>{v.muted=true;v.playsInline=true;if(v.paused)v.play().catch(()=>{})})}
function renderStickers(){
  if(!stickerGrid||!stickerAddBox)return;
  stickerGrid.querySelectorAll('.sticker-item').forEach(e=>e.remove());
  const seen=new Set();
  allPanel().forEach(item=>{
    const src=clean(item.src);if(!src||seen.has(src))return;seen.add(src);
    const div=document.createElement('div');div.className='sticker-item';div.dataset.src=src;
    div.innerHTML=item.type==='video'?`<video src="${src}" muted loop autoplay playsinline></video>`:`<img src="${src}">`;
    div.onclick=()=>sendSticker(src,item.type||'image');
    stickerGrid.insertBefore(div,stickerAddBox);
  });refresh();setTimeout(forcePlay,300);
}
window.renderStickers=renderStickers;
// send sticker
function quoteHtml(){const q=window.getCurrentReplyData?.()||window.pendingReply;if(!q)return'';
  return `<div class="quoted-msg">${q.thumb?`<img class="quoted-thumb" src="${q.thumb}">`:''}<span class="quoted-name">${q.name||'You'}</span><span class="quoted-text">${q.text||''}</span></div>`}
function sendSticker(src,type='image'){
  src=clean(src);const id='msgSticker'+Date.now(),row=document.createElement('div');
  row.className='msg-row sender';row.dataset.messageId=id;row.dataset.owner='sender';row.dataset.msgType='sticker';
  row.innerHTML=`<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble sticker-bubble is-loading">${quoteHtml()}<div class="sticker-wrap">${type==='video'?`<video src="${src}" muted loop autoplay playsinline></video>`:`<img src="${src}">`}${loadingHtml}</div><span class="msg-meta sticker-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge"></span></div>`;
  const typing=$('#typingIndicator');typing?chatMessages.insertBefore(row,typing):chatMessages.appendChild(row);
  window.bindRow?.(row);bindReactionRow(row);refresh();chatMessages.scrollTop=chatMessages.scrollHeight;
  stickerPanel?.classList.remove('show');chatBg.classList.remove('sticker-open');
  window.clearReplyData?.();window.pendingReply=null;
  const rp=$('#replyPreview');if(rp){rp.hidden=true;rp.classList.remove('show')}
  runLoading(row.querySelector('.bubble'),()=>{
    setTimeout(()=>window.setTick?.(row,'single'),200);
    setTimeout(()=>window.setTick?.(row,'double-grey'),1000);
    setTimeout(()=>window.setTick?.(row,'double-blue'),2000);
  });return row;
}
window.sendSticker=sendSticker;
// select from chat
function closeSelect(){if(selectMode){selectMode.hidden=true;selectMode.classList.remove('active','show')}}
function renderChatStickersSelect(){
  if(!selectMode||!selectGrid)return;
  if(selectMode.parentElement!==chatBg)chatBg.appendChild(selectMode);
  selectMode.hidden=false;selectMode.classList.add('active','show','middle-chat');
  const seen=new Set(),items=[];
  $$('#chatMessages .msg-row[data-msg-type="sticker"] .sticker-wrap img,#chatMessages .msg-row[data-msg-type="sticker"] .sticker-wrap video')
    .forEach(el=>{const src=clean(el.currentSrc||el.src);if(src&&!seen.has(src)){seen.add(src);items.push({src,type:el.tagName==='VIDEO'?'video':'image'})}});
  selectGrid.innerHTML=items.length?'':'<p>No sticker in this chat yet</p>';
  items.forEach(({src,type})=>{
    const div=document.createElement('button');div.type='button';div.dataset.src=src;div.dataset.type=type;
    div.className='sticker-select-item'+(isInPanel(src)?' in-panel':' selected');
    div.innerHTML=(type==='video'?`<video src="${src}" muted loop autoplay playsinline></video>`:`<img src="${src}">`)+'<span class="sticker-select-check"><i data-lucide="check"></i></span>';
    div.onclick=()=>div.classList.toggle('selected');selectGrid.appendChild(div);
  });refresh();
}
window.nkRenderChatStickersSelect=renderChatStickersSelect;
document.addEventListener('click',e=>{
  if(e.target.closest('#stickerAddBox')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();window.closeStickerAndEmoji?.();renderChatStickersSelect();return}
  if(e.target.closest('#stickerSelectClose,#addStickerCancelX')){e.preventDefault();e.stopPropagation();closeSelect();return}
  if(e.target.closest('#addStickerConfirmBtn')){
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    const sel=$$('#stickerSelectGrid .sticker-select-item.selected');
    if(!sel.length)return toast('Select a sticker first');
    let added=0;sel.forEach(el=>{if(addToPanel(el.dataset.src,el.dataset.type))added++});
    closeSelect();stickerPanel?.classList.add('show');chatBg.classList.add('sticker-open');
    toast(added?added+' sticker added':'Already in sticker panel');
  }
},true);
// real 6s cut by recording trim part
async function cutVideo6s(file,start,end){
  const duration=Math.min(6,Math.max(.2,end-start));
  cuttingLoader?.classList.add('show');
  const txt=cuttingLoader?.querySelector('.cut-text');
  if(txt)txt.textContent=`Cutting video to ${duration.toFixed(1)}s...`;
  try{
    const url=URL.createObjectURL(file);
    const video=document.createElement('video');
    video.src=url;video.muted=true;video.playsInline=true;video.preload='auto';
    await new Promise((res,rej)=>{video.onloadedmetadata=res;video.onerror=rej});
    video.currentTime=start;
    await new Promise(res=>{video.onseeked=res});
    const stream=video.captureStream?video.captureStream():video.mozCaptureStream?.();
    if(!stream)throw new Error('capture not supported');
    let mime='';
    if(MediaRecorder.isTypeSupported('video/webm;codecs=vp9'))mime='video/webm;codecs=vp9';
    else if(MediaRecorder.isTypeSupported('video/webm'))mime='video/webm';
    else if(MediaRecorder.isTypeSupported('video/mp4'))mime='video/mp4';
    const rec=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
    const chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
    const done=new Promise(res=>rec.onstop=res);
    rec.start(100);await video.play();
    await new Promise(res=>{
      const check=setInterval(()=>{
        if(video.currentTime>=start+duration||video.ended){clearInterval(check);res()}
      },50);
      setTimeout(()=>{clearInterval(check);res()},(duration+.5)*1000);
    });
    video.pause();rec.stop();await done;
    URL.revokeObjectURL(url);
    if(!chunks.length)throw new Error('empty cut');
    return URL.createObjectURL(new Blob(chunks,{type:rec.mimeType||'video/webm'}));
  }finally{cuttingLoader?.classList.remove('show')}
}
window.cutVideoWithFFmpeg=cutVideo6s;
// create sticker
function closeCreate(){
  createPage?.classList.remove('show');
  if(createImage){createImage.src='';createImage.style.display='none'}
  if(createVideo){createVideo.pause();createVideo.src='';createVideo.style.display='none';createVideo.ontimeupdate=null}
  if(createPlaceholder)createPlaceholder.style.display='flex';
  if(textOverlay)textOverlay.textContent='';
  if(textWrap)textWrap.style.display='none';
  if(videoTrimBar)videoTrimBar.style.display='none';
  if(stickerFileInput)stickerFileInput.value='';
  cropScale=1;cropX=0;cropY=0;textScale=1;originalVideoFile=null;
}
['createStickerClose','createStickerBack','createCancelBtn'].forEach(id=>document.getElementById(id)?.addEventListener('click',closeCreate));
createPlaceholder?.addEventListener('click',()=>stickerFileInput?.click());
stickerFileInput?.addEventListener('change',e=>{
  const file=e.target.files[0];if(!file)return;
  originalVideoFile=file.type.startsWith('video/')?file:null;
  const url=URL.createObjectURL(file);cropScale=1;cropX=0;cropY=0;
  if(originalVideoFile){
    createImage.style.display='none';createVideo.src=url;createVideo.style.display='block';createVideo.muted=true;
    videoTrimBar.style.display='flex';trimStart.value=0;trimEnd.value=6;
    createVideo.addEventListener('loadedmetadata',()=>{
      trimStart.max=createVideo.duration;trimEnd.max=createVideo.duration;
      trimEnd.value=Math.min(createVideo.duration,6);
      trimLabel.textContent=`0.0s - ${(+trimEnd.value).toFixed(1)}s`;
      createVideo.currentTime=0;createVideo.play().catch(()=>{});
      createVideo.ontimeupdate=()=>{if(createVideo.currentTime>=+trimEnd.value)createVideo.currentTime=+trimStart.value};
    },{once:true});
  }else{
    createVideo.style.display='none';createImage.src=url;createImage.style.display='block';videoTrimBar.style.display='none';
  }
  createPlaceholder.style.display='none';
  if(textWrap){textWrap.style.display='flex';textWrap.style.left='50%';textWrap.style.top='55%';textWrap.style.transform='translate(-50%,-50%)'}
});
function trimChanged(){
  let s=+trimStart.value,en=+trimEnd.value;
  if(en-s>6){trimEnd.value=(s+6).toFixed(1);toast('Max 6 seconds')}
  if(+trimEnd.value<=s+.2)trimEnd.value=(s+.2).toFixed(1);
  trimLabel.textContent=`${(+trimStart.value).toFixed(1)}s - ${(+trimEnd.value).toFixed(1)}s`;
  if(createVideo)createVideo.currentTime=+trimStart.value;
}
trimStart?.addEventListener('input',trimChanged);trimEnd?.addEventListener('input',trimChanged);
$('#addTextBtn')?.addEventListener('click',()=>{textWrap.style.display='flex';textOverlay.focus()});
$('#boldTextBtn')?.addEventListener('click',()=>{const b=textOverlay.classList.toggle('bold');textOverlay.style.fontWeight=b?'900':'800'});
$('#zoomTextBtn')?.addEventListener('click',()=>{textScale=textScale>=1.8?1:textScale+.2;textOverlay.style.transform=`scale(${textScale})`});
$('#cropBtn')?.addEventListener('click',()=>toast('Drag and pinch to crop'));
function updateCrop(){const t=`translate(${cropX}px,${cropY}px) scale(${cropScale})`;
  if(createImage.style.display!=='none')createImage.style.transform=t;
  if(createVideo.style.display!=='none')createVideo.style.transform=t;}
createCanvas?.addEventListener('touchstart',e=>{
  if(e.target.closest('#textOverlayWrapper'))return;
  if(e.touches.length===1){lastX=e.touches[0].clientX;lastY=e.touches[0].clientY}
  if(e.touches.length===2)lastDist=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
},{passive:true});
createCanvas?.addEventListener('touchmove',e=>{
  if(e.target.closest('#textOverlayWrapper'))return;e.preventDefault();
  if(e.touches.length===1){cropX+=e.touches[0].clientX-lastX;cropY+=e.touches[0].clientY-lastY;lastX=e.touches[0].clientX;lastY=e.touches[0].clientY}
  if(e.touches.length===2){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(lastDist)cropScale=Math.max(1,Math.min(3,cropScale*d/lastDist));lastDist=d}
  updateCrop();
},{passive:false});
let dragText=false,dx=0,dy=0,sl=0,st=0;
textWrap?.addEventListener('touchstart',e=>{dragText=true;dx=e.touches[0].clientX;dy=e.touches[0].clientY;const r=textWrap.getBoundingClientRect(),p=createCanvas.getBoundingClientRect();sl=r.left-p.left;st=r.top-p.top},{passive:true});
textWrap?.addEventListener('touchmove',e=>{if(!dragText)return;e.preventDefault();textWrap.style.left=sl+e.touches[0].clientX-dx+'px';textWrap.style.top=st+e.touches[0].clientY-dy+'px';textWrap.style.transform='none'},{passive:false});
textWrap?.addEventListener('touchend',()=>dragText=false);
function bake(src,cb){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d'),img=new Image();img.src=src;
  img.onload=()=>{
    const rect=createCanvas.getBoundingClientRect(),ratio=512/rect.width;
    ctx.save();ctx.translate(256+cropX*ratio,256+cropY*ratio);ctx.scale(cropScale,cropScale);
    ctx.drawImage(img,-256,-256,512,512);ctx.restore();
    if(textOverlay.textContent.trim()){
      const w=textWrap.getBoundingClientRect();
      const x=((w.left+w.width/2)-rect.left)/rect.width*512;
      const y=((w.top+w.height/2)-rect.top)/rect.height*512;
      ctx.font=`${textOverlay.classList.contains('bold')?'900':'800'} ${Math.round(22*textScale)}px sans-serif`;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='black';ctx.fillStyle='white';
      ctx.strokeText(textOverlay.textContent,x,y);ctx.fillText(textOverlay.textContent,x,y);
    }cb(canvas.toDataURL('image/png'));
  };img.onerror=()=>cb(src);
}
$('#createAddBtn')?.addEventListener('click',async e=>{
  const btn=e.currentTarget,hasImage=createImage.src&&createImage.style.display!=='none';
  const hasVideo=createVideo.src&&createVideo.style.display!=='none';
  if(!hasImage&&!hasVideo)return toast('Select image or video first');
  btn.disabled=true;btn.textContent='Cutting...';
  try{
    if(hasVideo){
      if(!originalVideoFile)throw new Error('no file');
      const src=await cutVideo6s(originalVideoFile,+trimStart.value||0,+trimEnd.value||6);
      addToPanel(src,'video');closeCreate();toast('Video sticker added 6s');
    }else bake(createImage.src,src=>{addToPanel(src,'image');closeCreate();toast('Sticker added')});
    stickerPanel?.classList.add('show');chatBg.classList.add('sticker-open');
  }catch(err){console.error(err);toast('Cut failed, use Chrome HTTPS')}
  finally{btn.disabled=false;btn.textContent='Add to pack';renderStickers()}
});
setInterval(forcePlay,2500);renderStickers();refresh();
console.log('REACTION CLEAN DESKTOP CLICK DOUBLE REPLY 6S CUT');
})();