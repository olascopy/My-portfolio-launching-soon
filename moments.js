// MOMENTS JS CLEAN
(()=>{if(window.__momentsLoaded)return;window.__momentsLoaded=true;
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)];
const isMobile=innerWidth<=768,MAX_SECONDS=60,MAX_MOMENTS=10;
let myMoments=[],blockedUsers=[],selectedFiles=[],currentPreviewIndex=0;
let viewerIndex=0,currentViewerUser='me',currentViewerName='My moments';
let progressTimer=null,isHolding=false,isPlaying=true,pendingDeleteIndex=null,pendingDeleteSource=null,blockedTarget=null;
let trimStart=0,trimEnd=60,videoDuration=0,dragMode=null,fi=0;
const fonts=[{f:'-apple-system,sans-serif',w:'700',s:'36px'},{f:'Georgia,serif',w:'800',s:'40px'},{f:'Impact,sans-serif',w:'900',s:'44px'}];
let currentFont=fonts[0];
const fakeViewers=[{name:'Blessing Adeyemi',avatar:'konnect2.jfif'},{name:'David Okon',avatar:'konnect2.jfif'},{name:'Sarah Johnson',avatar:'konnect2.jfif'}];
try{myMoments=JSON.parse(localStorage.getItem('myMoments')||'[]').filter(m=>m.src&&!m.src.startsWith('blob:')||m.type==='text')}catch(e){}
try{blockedUsers=JSON.parse(localStorage.getItem('blockedUsers')||'[]')}catch(e){}
// helpers
const icons=()=>window.lucide&&lucide.createIcons();
function save(){try{localStorage.setItem('myMoments',JSON.stringify(myMoments.filter(m=>!m.src?.startsWith('blob:'))))}catch(e){}
 $('myAvatarBorder')?.classList.toggle('has-moments',myMoments.length>0)}
function saveBlocked(){localStorage.setItem('blockedUsers',JSON.stringify(blockedUsers))}
function toast(el){if(el){el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2300)}}
function closeSheets(){$$('.slide-sheet').forEach(s=>s.classList.remove('show'))}
function closePops(){['morePop','plusPop','miniPop','palWrap','previewMiniPop','viewerMorePopMe','viewerMorePopOther','viewersPop']
 .forEach(id=>$(id)?.classList.remove('show'));$('moreBtn')?.classList.remove('active');$('plusBtn')?.classList.remove('active')}
function gallery(accept='image/*,video/*'){const inp=$('galleryInput');if(!inp)return;inp.accept=accept;inp.multiple=true;inp.click()}
save();icons();
// top buttons delegation
document.addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('#moreBtn')){e.stopPropagation();const o=$('morePop')?.classList.contains('show');closePops();closeSheets();if(!o){$('morePop')?.classList.add('show');$('moreBtn').classList.add('active')}return}
 if(t.closest('#plusBtn')){e.stopPropagation();const o=$('plusPop')?.classList.contains('show');closePops();closeSheets();if(!o){$('plusPop')?.classList.add('show');$('plusBtn').classList.add('active')}return}
 if(t.closest('#plusPhoto,#myProfilePhoto,#hubPlus,#previewAddMore,#konnektPhotoBtn')){e.stopPropagation();closePops();gallery('image/*,video/*');return}
 if(t.closest('#konnektVideoBtn')){e.stopPropagation();closePops();gallery('video/*');return}
 if(t.closest('#konnektMediaBtn')){e.stopPropagation();closePops();gallery();return}
 if(t.closest('#plusText,#myProfileText,#konnektTextBtn')){e.stopPropagation();closePops();$('myProfilePop')?.classList.remove('show');$('myGalleryUnder')?.classList.remove('show');openText();return}
 if(t.closest('#morePop .pop-item')){closePops();$('privacyPage')?.classList.add('open');return}
 if(t.closest('#backPrivacy')){$('privacyPage')?.classList.remove('open');return}
 if(t.closest('#closeHub')){closeHub();return}
 if(t.closest('#closePreview')){selectedFiles=[];closePreview();return}
 if(t.closest('#previewNext')){saveCaption();if(currentPreviewIndex<selectedFiles.length-1){currentPreviewIndex++;renderPreview()}return}
 if(t.closest('#previewSend')){sendPreview();return}
 if(t.closest('#closeText')){closeText();return}
 if(t.closest('#sendBtn')){sendText();return}
 if(t.closest('#closeViewer')){closeViewer();return}
 if(t.closest('#nextMoment,#tapRight')){nextViewer();return}
 if(t.closest('#prevMoment,#tapLeft')){prevViewer();return}
 if(t.closest('#playPauseBtn')){togglePlay(e);return}
 if(t.closest('#muteBtn')){toggleMute(e);return}
 if(t.closest('#viewerMoreBtn')){e.stopPropagation();const id=currentViewerUser==='me'?'viewerMorePopMe':'viewerMorePopOther';const o=$(id)?.classList.contains('show');closePops();closeSheets();if(!o)$(id)?.classList.add('show');return}
 if(t.closest('#viewerDeleteBtn')){pendingDeleteIndex=viewerIndex;pendingDeleteSource='viewer';closePops();$('deleteConfirmSheet')?.classList.add('show');return}
 if(t.closest('#confirmDeleteBtn')){confirmDelete();return}
 if(t.closest('#closeDeleteSheet,#cancelDeleteBtn,#deleteSheetOverlay')){$('deleteConfirmSheet')?.classList.remove('show');return}
 if(t.closest('#viewerReportBtn')){blockedTarget=currentViewerName;closePops();if($('reportUserName'))$('reportUserName').textContent=blockedTarget;$('reportSheet')?.classList.add('show');return}
 if(t.closest('#reportReasonsList .sheet-list-item')){$('reportSheet')?.classList.remove('show');toast($('toastReported'));return}
 if(t.closest('#closeReportSheet,#reportSheetOverlay')){$('reportSheet')?.classList.remove('show');return}
 if(t.closest('#viewerBlockBtn')){blockedTarget=currentViewerName;closePops();if($('blockUserName'))$('blockUserName').textContent=blockedTarget;$('blockSheet')?.classList.add('show');return}
 if(t.closest('#confirmBlockBtn')){if(blockedTarget&&!blockedUsers.includes(blockedTarget.toLowerCase()))blockedUsers.push(blockedTarget.toLowerCase());saveBlocked();$('blockSheet')?.classList.remove('show');closeViewer();toast($('toastBlocked'));applyBlocked();return}
 if(t.closest('#closeBlockSheet,#cancelBlockBtn,#blockSheetOverlay')){$('blockSheet')?.classList.remove('show');return}
 if(t.closest('#confirmUnblockBtn')){blockedUsers=blockedUsers.filter(u=>u!==blockedTarget?.toLowerCase());saveBlocked();$('unblockSheet')?.classList.remove('show');toast($('toastUnblocked'));applyBlocked();return}
 if(t.closest('#closeUnblockSheet,#cancelUnblockBtn,#unblockSheetOverlay')){$('unblockSheet')?.classList.remove('show');return}
 if(t.closest('#viewerViews')){showViewers(e);return}
 if(t.closest('#closeViewersPop')){$('viewersPop')?.classList.remove('show');return}
 if(t.closest('#aaBtn')){fi=(fi+1)%fonts.length;currentFont=fonts[fi];const i=$('input');if(i)Object.assign(i.style,{fontFamily:currentFont.f,fontWeight:currentFont.w,fontSize:currentFont.s});return}
 if(t.closest('#palBtn')){e.stopPropagation();$('palWrap')?.classList.toggle('show');return}
 if(t.closest('#pill')){e.stopPropagation();$('miniPop')?.classList.toggle('show');return}
 if(t.closest('#previewPill')){e.stopPropagation();$('previewMiniPop')?.classList.toggle('show');return}
 const mini=t.closest('#miniPop .mini-item,#previewMiniPop .pop-item');
 if(mini){const v=mini.dataset.v||mini.textContent.trim();const txt=v.includes('contacts')?'Moments - My contacts':'Moments - Everyone';
  if($('pillText'))$('pillText').textContent=txt;if($('previewPillText'))$('previewPillText').textContent=txt;closePops();return}
 const row=t.closest('.moments-scroll .row');
 if(row&&row.id!=='myMomentsRow'){openOther(row);return}
 if(!t.closest('#myMomentsRow,#myProfilePop,#myGalleryUnder')){$('myProfilePop')?.classList.remove('show');$('myGalleryUnder')?.classList.remove('show')}
 if(!t.closest('#moreBtn,#morePop,#plusBtn,#plusPop,#pill,#miniPop,#previewPill,#previewMiniPop,#viewerMoreBtn,#viewerMorePopMe,#viewerMorePopOther'))closePops();
});
// privacy
$$('.privacy-option').forEach(o=>o.onclick=()=>{$$('.privacy-option').forEach(x=>x.classList.remove('active'));o.classList.add('active');localStorage.setItem('momentsPrivacy',o.dataset.value)});
document.querySelector(`.privacy-option[data-value="${localStorage.getItem('momentsPrivacy')||'contacts'}"]`)?.classList.add('active');
// my row hub
$('myMomentsRow')?.addEventListener('click',e=>{e.stopPropagation();closePops();closeSheets();
 if(!myMoments.length){const o=$('myProfilePop')?.classList.contains('show');$('myProfilePop')?.classList.toggle('show',!o);
  if(!o&&isMobile)renderGalleryUnder();else $('myGalleryUnder')?.classList.remove('show')}
 else{$('myProfilePop')?.classList.remove('show');$('myGalleryUnder')?.classList.remove('show');openHub()}});
function renderGalleryUnder(){const g=$('myGalleryUnder');if(!g)return;g.innerHTML='';g.classList.add('show');
 const src=document.querySelector('#myAvatarBorder img')?.src||'konnect2.jfif';
 for(let i=0;i<6;i++){const d=document.createElement('div');d.className='gallery-thumb';d.innerHTML=`<img src="${src}">`;d.onclick=()=>gallery();g.appendChild(d)}}
function openHub(){$('myHubPage')?.classList.add('open');document.body.classList.add('hub-open');renderHub()}
function closeHub(){$('myHubPage')?.classList.remove('open');document.body.classList.remove('hub-open')}
function renderHub(){const big=$('hubBigCircle'),list=$('hubList');if(!big||!list)return;
 if(!myMoments.length){big.innerHTML='<div style="font-size:12px;opacity:.6">No moments</div>';list.innerHTML='';return}
 let sel=renderHub.sel??myMoments.length-1;sel=Math.min(sel,myMoments.length-1);renderHub.sel=sel;
 const cur=myMoments[sel];
 big.innerHTML=cur.type==='image'?`<img src="${cur.src}">`:cur.type==='video'?`<video src="${cur.src}" muted loop autoplay playsinline></video>`
 :`<div style="width:100%;height:100%;border-radius:50%;background:${cur.bg};display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px">${(cur.text||'').slice(0,20)}</div>`;
 big.onclick=()=>openViewer('me',sel,'My moments');list.innerHTML='';
 [...myMoments].reverse().forEach((m,r)=>{const idx=myMoments.length-1-r,item=document.createElement('div');item.className='hub-item';
  const media=m.type==='image'?`<img src="${m.src}" style="width:48px;height:48px;border-radius:10px;object-fit:cover">`
   :m.type==='video'?`<video src="${m.src}" muted playsinline style="width:48px;height:48px;border-radius:10px;object-fit:cover"></video>`
   :`<div style="width:48px;height:48px;border-radius:10px;background:${m.bg};display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px">Text</div>`;
  item.innerHTML=`${media}<div class="hub-item-info"><div class="s">${new Date(m.time).toLocaleTimeString()} • ${m.privacy||'Everyone'}</div><div style="font-size:12px;color:#fff">${m.caption||m.text||'No caption'}</div><div class="hub-status ${m.status}">${m.status==='posting'?'Adding...':'Added'}</div></div><button class="hub-delete-btn"><i data-lucide="trash-2"></i></button>`;
  item.onclick=e=>{if(!e.target.closest('.hub-delete-btn'))openViewer('me',idx,'My moments')};
  item.querySelector('.hub-delete-btn').onclick=e=>{e.stopPropagation();pendingDeleteIndex=idx;pendingDeleteSource='hub';$('deleteConfirmSheet')?.classList.add('show')};
  list.appendChild(item)});icons()}
// gallery pick
$('galleryInput')?.addEventListener('change',async e=>{
 const files=[...e.target.files];e.target.value='';if(!files.length)return;
 if(selectedFiles.length+files.length>MAX_MOMENTS){alert(`Only ${MAX_MOMENTS} moments`);return}
 for(const file of files){
  if(file.type.startsWith('video')){const src=URL.createObjectURL(file),v=document.createElement('video');v.src=src;
   await new Promise(r=>{v.onloadedmetadata=r;v.onerror=r});
   selectedFiles.push({type:'video',src,file,caption:'',duration:v.duration||5,trimStart:0,trimEnd:Math.min(v.duration||5,MAX_SECONDS)})}
  else{const src=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(file)});
   selectedFiles.push({type:'image',src,file,caption:'',duration:5})}}
 currentPreviewIndex=Math.max(0,selectedFiles.length-files.length);openPreview()});
// preview trim
function openPreview(){$('previewPage')?.classList.add('open');document.body.classList.add('preview-open');renderPreview();initTrim()}
function closePreview(){const bg=$('previewBg');bg?.querySelector('video')?.pause();if(bg)bg.innerHTML='';
 $('previewPage')?.classList.remove('open');document.body.classList.remove('preview-open')}
function renderPreview(){const m=selectedFiles[currentPreviewIndex],bg=$('previewBg');if(!m||!bg)return;
 if($('previewCounter'))$('previewCounter').textContent=`${selectedFiles.length}/${MAX_MOMENTS}`;
 bg.innerHTML=m.type==='image'?`<img src="${m.src}" style="width:100%;height:100%;object-fit:contain">`
  :`<video src="${m.src}" muted autoplay playsinline style="width:100%;height:100%;object-fit:contain"></video>`;
 const wrap=$('whatsappTrimWrap');if(wrap)wrap.style.display=m.type==='video'?'block':'none';
 if(m.type==='video'){videoDuration=m.duration;trimStart=m.trimStart||0;trimEnd=m.trimEnd||Math.min(MAX_SECONDS,videoDuration);
  const v=bg.querySelector('video');v.onloadedmetadata=()=>{videoDuration=v.duration;v.currentTime=trimStart;v.play().catch(()=>{});updateTrim()};
  v.ontimeupdate=()=>{if(v.currentTime>=trimEnd)v.currentTime=trimStart}}
 if($('captionInput'))$('captionInput').value=m.caption||'';
 const cc=$('previewCenterCaption');if(cc){cc.textContent=m.caption||'';cc.style.display=m.caption?'block':'none'}
 const borders=$('previewBorders');if(borders){borders.innerHTML='';selectedFiles.forEach((f,i)=>{const d=document.createElement('div');
  d.style.cssText=`width:48px;height:48px;border-radius:10px;overflow:hidden;flex-shrink:0;${i===currentPreviewIndex?'border:2px solid #0A84FF':''}`;
  d.innerHTML=f.type==='image'?`<img src="${f.src}" style="width:100%;height:100%;object-fit:cover">`:`<video src="${f.src}" muted style="width:100%;height:100%;object-fit:cover"></video>`;
  d.onclick=()=>{saveCaption();currentPreviewIndex=i;renderPreview()};borders.appendChild(d)})}}
function saveCaption(){const m=selectedFiles[currentPreviewIndex];if(m)m.caption=$('captionInput')?.value||''}
$('captionInput')?.addEventListener('input',saveCaption);
function updateTrim(){const sel=$('trimSelection');if(!sel||!videoDuration)return;
 sel.style.left=(trimStart/videoDuration*100)+'%';sel.style.width=((trimEnd-trimStart)/videoDuration*100)+'%';
 if($('trimStartLabel'))$('trimStartLabel').textContent=Math.floor(trimStart)+'s';
 if($('trimEndLabel'))$('trimEndLabel').textContent=Math.floor(trimEnd)+'s';
 if($('trimDurLabel'))$('trimDurLabel').textContent=Math.round(trimEnd-trimStart)+'s';
 const m=selectedFiles[currentPreviewIndex];if(m){m.trimStart=trimStart;m.trimEnd=trimEnd}}
let trimReady=false;
function initTrim(){if(trimReady)return;trimReady=true;const strip=$('trimFilmstrip');if(!strip)return;
 const start=(mode,e)=>{dragMode=mode;e.preventDefault()};
 $('trimHandleLeft')?.addEventListener('pointerdown',e=>start('left',e));
 $('trimHandleRight')?.addEventListener('pointerdown',e=>start('right',e));
 addEventListener('pointermove',e=>{if(!dragMode)return;const r=strip.getBoundingClientRect();
  let sec=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*videoDuration;
  if(dragMode==='left')trimStart=Math.max(trimEnd-MAX_SECONDS,Math.min(sec,trimEnd-1));
  else trimEnd=Math.min(videoDuration,trimStart+MAX_SECONDS,Math.max(sec,trimStart+1));
  const v=$('previewBg')?.querySelector('video');if(v)v.currentTime=dragMode==='left'?trimStart:trimEnd-.2;updateTrim()});
 addEventListener('pointerup',()=>{if(!dragMode)return;dragMode=null;const v=$('previewBg')?.querySelector('video');
  if(v){v.currentTime=trimStart;v.play().catch(()=>{})}})}
function sendPreview(){if(!selectedFiles.length)return;saveCaption();const send=[...selectedFiles];selectedFiles=[];closePreview();
 send.forEach(f=>myMoments.push({id:Date.now()+Math.random(),type:f.type,src:f.src,caption:f.caption,
  privacy:($('previewPillText')?.textContent||'Everyone').replace('Moments - ',''),time:Date.now(),views:0,status:'posting',
  duration:f.type==='video'?f.trimEnd-f.trimStart:5,trimStart:f.trimStart||0,trimEnd:f.trimEnd||5}));
 save();renderHub.sel=myMoments.length-1;openHub();
 setTimeout(()=>{myMoments.forEach(m=>m.status='posted');save();renderHub()},800)}
// text moment
function openText(){$('textPage')?.classList.add('open');document.body.classList.add('text-open');setTimeout(()=>$('input')?.focus(),50);checkText()}
function closeText(){$('textPage')?.classList.remove('open');document.body.classList.remove('text-open')}
function checkText(){const t=$('input')?.innerText.trim()||'';
 if($('placeholder'))$('placeholder').style.display=t?'none':'block';
 if($('cursor'))$('cursor').style.display=t?'none':'block';
 $('sendBtn')?.classList.toggle('on',!!t)}
$('input')?.addEventListener('input',checkText);$('centerBox')?.addEventListener('click',()=>$('input')?.focus());
const colors=['#000','#075E54','#128C7E','#25D366','#0A84FF','#5856D6','#AF52DE','#FF2D55','#FF9500','#FFCC00','linear-gradient(135deg,#667eea,#764ba2)','linear-gradient(135deg,#f093fb,#f5576c)'];
if($('palWrap')){$('palWrap').innerHTML='';colors.forEach(c=>{const d=document.createElement('div');d.className='dot';d.style.background=c;
 d.onclick=e=>{e.stopPropagation();if($('textPage'))$('textPage').style.background=c;$('palWrap').classList.remove('show')};$('palWrap').appendChild(d)})}
function sendText(){const text=$('input')?.innerText.trim();if(!text)return;
 myMoments.push({id:Date.now(),type:'text',text,bg:$('textPage')?.style.background||'#075E54',caption:'',
  privacy:($('pillText')?.textContent||'Everyone').replace('Moments - ',''),time:Date.now(),views:0,status:'posting',duration:5});
 save();$('input').innerText='';checkText();closeText();renderHub.sel=myMoments.length-1;openHub();
 setTimeout(()=>{myMoments.at(-1).status='posted';save();renderHub()},800)}
// viewer
let viewerList=[];
function openViewer(user,index,name,list){currentViewerUser=user;viewerIndex=index;currentViewerName=name;
 viewerList=list||myMoments;$('viewerPage')?.classList.add('open');document.body.classList.add('viewer-open');renderViewer();startProgress()}
function renderViewer(){const m=viewerList[viewerIndex];if(!m)return;
 const lines=$('viewerLines');if(lines){lines.innerHTML='';viewerList.forEach((_,i)=>{const d=document.createElement('div');
  d.className='line '+(i===viewerIndex?'active':i<viewerIndex?'filled':'');d.innerHTML=`<div class="fill" style="width:${i<viewerIndex?100:0}%"></div>`;lines.appendChild(d)})}
 if($('viewerName'))$('viewerName').textContent=currentViewerName;
 if($('viewerTime'))$('viewerTime').textContent=new Date(m.time).toLocaleString();
 ['viewerImage','viewerVideo','viewerText'].forEach(id=>{if($(id))$(id).style.display='none'});
 $('viewerVideo')?.pause();
 if($('muteBtn'))$('muteBtn').style.display=m.type==='video'?'flex':'none';
 if($('playPauseBtn'))$('playPauseBtn').style.display=m.type==='video'?'flex':'none';
 if(m.type==='image'&&$('viewerImage')){$('viewerImage').src=m.src;$('viewerImage').style.display='block'}
 if(m.type==='video'&&$('viewerVideo')){const v=$('viewerVideo');v.src=m.src;v.style.display='block';v.muted=false;
  v.onloadedmetadata=()=>{v.currentTime=m.trimStart||0;v.play().catch(()=>{})};
  v.ontimeupdate=()=>{if(v.currentTime>=(m.trimEnd||MAX_SECONDS))nextViewer()};isPlaying=true}
 if(m.type==='text'&&$('viewerText')){$('viewerText').style.display='flex';$('viewerText').textContent=m.text;$('viewerText').style.background=m.bg}
 const cap=$('viewerCaption');if(cap){cap.textContent=m.caption||'';cap.style.display=m.caption?'inline-block':'none'}
 const views=$('viewerViews');if(views){views.style.display=currentViewerUser==='me'?'flex':'none';
  if($('viewerViewsCount'))$('viewerViewsCount').textContent=m.views||0}icons()}
function startProgress(){clearInterval(progressTimer);const fill=document.querySelector('#viewerLines .line.active .fill'),m=viewerList[viewerIndex];
 if(!fill||!m)return;let w=0,dur=Math.min(m.duration||5,MAX_SECONDS)*1000;
 progressTimer=setInterval(()=>{if(isHolding)return;const v=$('viewerVideo');if(m.type==='video'&&v?.paused)return;
  w+=100/(dur/100);fill.style.width=w+'%';if(w>=100)nextViewer()},100)}
function closeViewer(){clearInterval(progressTimer);$('viewerVideo')?.pause();$('viewerPage')?.classList.remove('open');
 document.body.classList.remove('viewer-open');closePops();closeSheets()}
function nextViewer(){clearInterval(progressTimer);if(viewerIndex<viewerList.length-1){viewerIndex++;renderViewer();startProgress()}else closeViewer()}
function prevViewer(){clearInterval(progressTimer);if(viewerIndex>0){viewerIndex--;renderViewer();startProgress()}}
function togglePlay(e){e.stopPropagation();const v=$('viewerVideo');if(!v)return;
 if(v.paused){v.play();isPlaying=true;startProgress()}else{v.pause();isPlaying=false;clearInterval(progressTimer)}
 if($('pauseIcon'))$('pauseIcon').style.display=v.paused?'none':'block';
 if($('playIcon'))$('playIcon').style.display=v.paused?'block':'none'}
function toggleMute(e){e.stopPropagation();const v=$('viewerVideo');if(!v)return;v.muted=!v.muted;
 $('muteBtn').innerHTML=`<i data-lucide="${v.muted?'volume-x':'volume-2'}"></i>`;icons()}
function confirmDelete(){if(pendingDeleteIndex==null)return;myMoments.splice(pendingDeleteIndex,1);save();
 $('deleteConfirmSheet')?.classList.remove('show');toast($('toastDeleted'));
 if(pendingDeleteSource==='viewer')closeViewer();renderHub();pendingDeleteIndex=null}
function showViewers(e){e.stopPropagation();if(currentViewerUser!=='me')return;const list=$('viewersList');
 if(list)list.innerHTML=fakeViewers.map(v=>`<div style="display:flex;gap:10px;align-items:center;padding:10px 0"><img src="${v.avatar}" style="width:36px;height:36px;border-radius:50%"><div style="color:#fff;font-size:13px">${v.name}</div></div>`).join('');
 $('viewersPop')?.classList.add('show')}
function openOther(row){const name=row.dataset.name||row.querySelector('.name')?.textContent.trim()||'Blessing Adeyemi';
 if(blockedUsers.includes(name.toLowerCase())){blockedTarget=name;if($('unblockUserName'))$('unblockUserName').textContent=name;$('unblockSheet')?.classList.add('show');return}
 openViewer('other',0,name,[{type:'image',src:'konnect2.jfif',caption:'',time:Date.now(),views:0,duration:5}])}
function applyBlocked(){$$('.moments-scroll .row').forEach(row=>{const name=(row.dataset.name||row.querySelector('.name')?.textContent||'').toLowerCase();
 row.style.opacity=blockedUsers.includes(name)?'.5':'1'})}
applyBlocked();
// hold swipe
const center=$('viewerCenter');let startX=0;
center?.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;isHolding=true;$('viewerVideo')?.pause()},{passive:true});
center?.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-startX;isHolding=false;
 if(isPlaying)$('viewerVideo')?.play().catch(()=>{});startProgress();
 if(Math.abs(dx)>60)dx<0?nextViewer():prevViewer()},{passive:true});
window.hideNoMomentsPopup=()=>$('boostNoMomentsPopup')?.classList.remove('show');
window.doPostMomentPill=()=>{hideNoMomentsPopup();gallery()};
console.log('MOMENTS CLEAN READY');
})})();