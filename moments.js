// moments.js - UI + queue only. Connection send core, backend truth.
(function () {
  const momRoot = document.getElementById('pageMoments');
  if (!momRoot) return;
  const mom$ = id => document.getElementById(id);
  const mom$$ = (s, p = momRoot) => [...p.querySelectorAll(s)];
  const MOM_MAX_SECONDS = 60, MOM_MAX_MOMENTS = 10;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tempId = () => 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

  // QUEUE: moments.js -> connection -> core -> backend
  function momQueue(action, payload) {
    window.dispatchEvent(new CustomEvent('moments:queue', { detail: { action, payload } }));
  }

  // FFmpeg trim
  let momFfmpeg = null, momFfmpegLoading = false;
  async function momGetFFmpeg() {
    if (momFfmpeg) return momFfmpeg;
    if (momFfmpegLoading) { while (momFfmpegLoading) await new Promise(r => setTimeout(r, 200)); return momFfmpeg; }
    momFfmpegLoading = true;
    try {
      if (!window.FFmpeg) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/ffmpeg.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      if (!window.FFmpegUtil) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/umd/index.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      const ff = new window.FFmpeg.FFmpeg(); await ff.load();
      ff.fetchFile = window.FFmpegUtil.fetchFile; momFfmpeg = ff;
    } catch (e) { console.log('mom ffmpeg fail', e); }
    momFfmpegLoading = false; return momFfmpeg;
  }
  async function momExportTrimmedVideo(file, start, end) {
    try {
      const ffmpeg = await momGetFFmpeg(); if (!ffmpeg) return file;
      await ffmpeg.writeFile('in.mp4', await ffmpeg.fetchFile(file));
      await ffmpeg.exec(['-i','in.mp4','-ss',start.toFixed(2),'-t',(end-start).toFixed(2),'-c:v','libx264','-c:a','aac','-preset','ultrafast','out.mp4']);
      const data = await ffmpeg.readFile('out.mp4');
      return new File([new Blob([data.buffer], { type: 'video/mp4' })], file.name, { type: 'video/mp4' });
    } catch (e) { console.log('mom cut fail', e); return file; }
  }

  // DOM
  const momMoreBtn=mom$('momMoreBtn'),momMorePop=mom$('momMorePop'),momPlusBtn=mom$('momPlusBtn'),momPlusPop=mom$('momPlusPop'),
  momGalleryInput=mom$('momGalleryInput'),momPrivacyPage=mom$('momPrivacyPage'),momTextPage=mom$('momTextPage'),
  momTextInput=mom$('momTextInput'),momPlaceholder=mom$('momPlaceholder'),momCursor=mom$('momCursor'),
  momSendTextBtn=mom$('momSendTextBtn'),momCenterBox=mom$('momCenterBox'),momPalWrap=mom$('momPalWrap'),
  momMiniPop=mom$('momMiniPop'),momHubPage=mom$('momHubPage'),momViewerPage=mom$('momViewerPage'),
  momPreviewPage=mom$('momPreviewPage'),momMyRow=mom$('momMyRow'),momMyProfilePop=mom$('momMyProfilePop'),
  momViewerImage=mom$('momViewerImage'),momViewerVideo=mom$('momViewerVideo'),momViewerText=mom$('momViewerText'),
  momViewerCaption=mom$('momViewerCaption'),momViewerViews=mom$('momViewerViews'),momViewerViewsCount=mom$('momViewerViewsCount'),
  momViewerMoreBtn=mom$('momViewerMoreBtn'),momViewerMorePopMe=mom$('momViewerMorePopMe'),momViewerMorePopOther=mom$('momViewerMorePopOther'),
  momPlayPauseBtn=mom$('momPlayPauseBtn'),momMuteBtn=mom$('momMuteBtn');

  // STATE: backend data only, no localStorage, no fake
  let momMyMoments = [];        // mine: {id,tempId,type,src,text,bg,caption,privacy,time,views,viewers,status,duration}
  let momFeedUsers = [];        // [{userId,name,avatar,seen,blocked,moments:[...]}] blocked user moments empty from backend
  let momSelectedFiles = [], momPreviewIndex = 0;
  let momViewerList = [], momViewerIndex = 0, momViewerUserId = 'me', momViewerName = 'My moments', momViewerAvatar = '';
  let momViewerTimer = null, momIsHolding = false, momIsPlaying = true;
  let momPendingDeleteId = null, momPendingDeleteSource = null, momTargetUser = null; // {userId,name}
  let momTrimStart = 0, momTrimEnd = 60, momVideoDuration = 0, momDragMode = null, momHubSelectedIndex = 0;

  const momIcons = () => { try { lucide.createIcons({ attrs: { 'stroke-width': 1.8 } }); } catch (e) {} };
  const momHasMoments = () => momMyMoments.length > 0;
  const momOpenGallery = () => momGalleryInput?.click();
  const momCurrent = () => momViewerList[momViewerIndex] || null;
  function momShowToast(el){ if(!el)return; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),2300); }
  function momCloseSheets(){ mom$$('.mom-sheet').forEach(s=>s.classList.remove('show')); }
  function momClosePops(){
    [momMorePop,momPlusPop,momMiniPop,momPalWrap,mom$('momPreviewMiniPop'),momViewerMorePopMe,momViewerMorePopOther,mom$('momViewersPop')]
      .forEach(p=>p?.classList.remove('show'));
    momMoreBtn?.classList.remove('active'); momPlusBtn?.classList.remove('active');
  }
  function momSyncMyRow(){
    mom$('momMyAvatarBorder')?.classList.toggle('has-moments', momHasMoments());
  }
  function momAudience(pillId){
    return (mom$(pillId)?.innerText.replace('Moments - ','').trim() === 'My contacts') ? 'contacts' : 'everyone';
  }

  // ===== FEED RENDER (backend data) =====
  function momRenderFeed(){
    const scroll = momRoot.querySelector('.mom-scroll'); if(!scroll) return;
    scroll.querySelectorAll('.mom-row,.mom-section').forEach(el=>el.remove());
    const recents = momFeedUsers.filter(u=>!u.seen && !u.blocked);
    const viewed  = momFeedUsers.filter(u=> u.seen && !u.blocked);
    const blocked = momFeedUsers.filter(u=> u.blocked);
    const addSection = (title, users, dim) => {
      if(!users.length) return;
      const sec=document.createElement('div'); sec.className='mom-section'; sec.textContent=title; scroll.appendChild(sec);
      users.forEach(u=>{
        const row=document.createElement('div'); row.className='mom-row'; row.dataset.userId=u.userId;
        if(dim||u.blocked) row.style.opacity='0.55';
        const latest=u.moments?.[u.moments.length-1];
        row.innerHTML=`<div class="mom-avatar"><img src="${esc(u.avatar||'')}" alt="">`+
          `<div class="mom-ring"${dim?' style="border-color:#3A3A3C"':''}></div>`+
          `${u.blocked?'<span class="mom-blocked-badge">Blocked</span>':''}</div>`+
          `<div class="mom-info"><div class="mom-name">${esc(u.name)}</div>`+
          `<div class="mom-time">${u.blocked?'Tap to unblock':esc(latest?.timeLabel||'')}</div></div>`;
        row.onclick=()=>{
          if(u.blocked){ momOpenUnblockSheet({userId:u.userId,name:u.name}); return; }
          if(!u.moments?.length) return;
          momOpenViewer(u.userId, u.moments, 0, u.name, u.avatar);
        };
        scroll.appendChild(row);
      });
    };
    addSection('Recents', recents, false);
    addSection('Just viewed', viewed, true);
    addSection('Blocked', blocked, true);
    momSyncMyRow();
  }

  // ===== TOP BAR / PRIVACY =====
  momMoreBtn?.addEventListener('click',e=>{e.stopPropagation();const o=momMorePop?.classList.contains('show');momClosePops();momCloseSheets();momMyProfilePop?.classList.remove('show');if(!o){momMorePop?.classList.add('show');momMoreBtn.classList.add('active');}});
  momPlusBtn?.addEventListener('click',e=>{e.stopPropagation();const o=momPlusPop?.classList.contains('show');momClosePops();momCloseSheets();momMyProfilePop?.classList.remove('show');if(!o){momPlusPop?.classList.add('show');momPlusBtn.classList.add('active');}});
  mom$('momPrivacyItem')?.addEventListener('click',e=>{e.stopPropagation();momClosePops();momPrivacyPage?.classList.add('open');});
  mom$('momBackPrivacy')?.addEventListener('click',()=>momPrivacyPage?.classList.remove('open'));
  mom$$('.mom-privacy-option').forEach(opt=>{ opt.onclick=()=>{
    mom$$('.mom-privacy-option').forEach(o=>o.classList.remove('active')); opt.classList.add('active');
    momQueue('moments.privacy.set',{ value: opt.dataset.value }); // contacts | everyone, backend save
  };});
  mom$('momPlusPhoto')?.addEventListener('click',e=>{e.stopPropagation();momClosePops();momOpenGallery();});
  mom$('momPlusText')?.addEventListener('click',e=>{e.stopPropagation();momClosePops();momOpenTextPage();});

  // ===== MY ROW / HUB =====
  momMyRow?.addEventListener('click',e=>{e.stopPropagation();
    if(!momHasMoments()){const o=momMyProfilePop?.classList.contains('show');momClosePops();momCloseSheets();momMyProfilePop?.classList.toggle('show',!o);}
    else{momClosePops();momCloseSheets();momMyProfilePop?.classList.remove('show');momOpenHub();}
  });
  mom$('momMyProfilePhoto')?.addEventListener('click',e=>{e.stopPropagation();momClosePops();momMyProfilePop?.classList.remove('show');momOpenGallery();});
  mom$('momMyProfileText')?.addEventListener('click',e=>{e.stopPropagation();momClosePops();momMyProfilePop?.classList.remove('show');momOpenTextPage();});
  function momOpenHub(){ momHubPage?.classList.add('open'); document.body.classList.add('mom-hub-open'); momRenderHub(); }
  function momCloseHub(){ momHubPage?.classList.remove('open'); document.body.classList.remove('mom-hub-open'); }
  mom$('momCloseHub')?.addEventListener('click',momCloseHub);
  mom$('momHubPlus')?.addEventListener('click',momOpenGallery);

  function momRenderHub(){
    const big=mom$('momHubBigCircle'),list=mom$('momHubList'); if(!big||!list)return;
    momSyncMyRow();
    if(!momMyMoments.length){ big.innerHTML='<div style="font-size:12px;opacity:.6">No moments</div>'; list.innerHTML=''; return; }
    momHubSelectedIndex=Math.min(momHubSelectedIndex,momMyMoments.length-1);
    const cur=momMyMoments[momHubSelectedIndex];
    big.innerHTML = cur.type==='image' ? `<img src="${esc(cur.src)}">`
      : cur.type==='video' ? `<video src="${esc(cur.src)}" muted loop autoplay playsinline></video>`
      : `<div style="width:100%;height:100%;border-radius:50%;background:${esc(cur.bg||'#075E54')};display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px">${esc((cur.text||'').slice(0,20))}</div>`;
    big.onclick=()=>momOpenViewer('me',momMyMoments,momHubSelectedIndex,'My moments','');
    list.innerHTML='';
    [...momMyMoments].reverse().forEach((m,revIdx)=>{
      const idx=momMyMoments.length-1-revIdx, item=document.createElement('div');
      item.className='mom-hub-item'; item.style.cursor='pointer';
      const st=m.status==='posting'?['mom-posting','Adding...']:m.status==='failed'?['mom-posting','Failed']:['mom-posted','Added'];
      const media=m.type==='image'?`<img src="${esc(m.src)}">`:m.type==='video'?`<video src="${esc(m.src)}" muted playsinline></video>`
        :`<div style="width:48px;height:48px;border-radius:10px;background:${esc(m.bg||'#075E54')};display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;flex-shrink:0">Text</div>`;
      item.innerHTML=`${media}<div class="mom-hub-item-info">`+
        `<div class="mom-s">${new Date(m.time).toLocaleTimeString()} • ${esc(m.privacy||'Everyone')}</div>`+
        `<div style="font-size:12px;color:#fff;margin-top:2px;word-break:break-word;font-weight:500">${esc(m.caption||m.text||'No caption')}</div>`+
        `<div class="mom-hub-status ${st[0]}">${st[1]}</div></div>`+
        `<button class="mom-hub-delete-btn"><i data-lucide="trash-2" style="width:14px"></i></button>`;
      item.onclick=e=>{ if(e.target.closest('.mom-hub-delete-btn'))return; momOpenViewer('me',momMyMoments,idx,'My moments',''); };
      item.querySelector('.mom-hub-delete-btn').onclick=e=>{e.stopPropagation();momPendingDeleteId=m.id||m.tempId;momPendingDeleteSource='hub';momOpenDeleteSheet();};
      list.appendChild(item);
    });
    momIcons();
  }

  // ===== TRIM =====
  const momPreviewVideo=()=>mom$('momPreviewBg')?.querySelector('video');
  function momUpdateTrim(){
    const sel=mom$('momTrimSelection'); if(!sel||!momVideoDuration)return;
    sel.style.left=(momTrimStart/momVideoDuration*100)+'%';
    sel.style.width=((momTrimEnd-momTrimStart)/momVideoDuration*100)+'%';
    mom$('momTrimStartLabel').innerText=Math.floor(momTrimStart)+'s';
    mom$('momTrimEndLabel').innerText=Math.floor(momTrimEnd)+'s';
    mom$('momTrimDurLabel').innerText=Math.round(momTrimEnd-momTrimStart)+'s';
    if(momSelectedFiles[momPreviewIndex]){momSelectedFiles[momPreviewIndex].trimStart=momTrimStart;momSelectedFiles[momPreviewIndex].trimEnd=momTrimEnd;}
  }
  let momTrimDragReady=false;
  function momInitTrimDrag(){
    if(momTrimDragReady)return; momTrimDragReady=true;
    const left=mom$('momTrimHandleLeft'),right=mom$('momTrimHandleRight'),strip=mom$('momTrimFilmstrip');
    if(!left||!right||!strip)return;
    const move=e=>{ if(!momDragMode)return; e.preventDefault();
      const rect=strip.getBoundingClientRect(),cx=e.touches?e.touches[0].clientX:e.clientX;
      const sec=Math.max(0,Math.min(rect.width,cx-rect.left))/rect.width*momVideoDuration, v=momPreviewVideo();
      if(momDragMode==='left'){ momTrimStart=Math.max(0,Math.min(sec,momTrimEnd-1)); if(momTrimEnd-momTrimStart>MOM_MAX_SECONDS)momTrimStart=momTrimEnd-MOM_MAX_SECONDS; if(v)v.currentTime=momTrimStart; }
      else{ momTrimEnd=Math.min(momVideoDuration,Math.max(sec,momTrimStart+1)); if(momTrimEnd-momTrimStart>MOM_MAX_SECONDS)momTrimEnd=momTrimStart+MOM_MAX_SECONDS; if(v)v.currentTime=momTrimEnd-0.2; }
      momUpdateTrim();
    };
    const up=()=>{ if(!momDragMode)return; momDragMode=null; const v=momPreviewVideo(); if(v){v.currentTime=momTrimStart;v.play().catch(()=>{});} };
    left.addEventListener('touchstart',e=>{momDragMode='left';e.preventDefault();},{passive:false});
    right.addEventListener('touchstart',e=>{momDragMode='right';e.preventDefault();},{passive:false});
    left.addEventListener('mousedown',()=>momDragMode='left');
    right.addEventListener('mousedown',()=>momDragMode='right');
    window.addEventListener('touchmove',move,{passive:false}); window.addEventListener('mousemove',move);
    window.addEventListener('touchend',up); window.addEventListener('mouseup',up);
  }

  // ===== GALLERY / PREVIEW =====
  async function momHandleFiles(e){
    const files=Array.from(e.target.files||[]); if(!files.length)return;
    if(momSelectedFiles.length+files.length>MOM_MAX_MOMENTS){
      const t=document.createElement('div');t.className='mom-toast show';t.innerText=`You can only post ${MOM_MAX_MOMENTS} moments at once`;
      momRoot.appendChild(t);setTimeout(()=>t.remove(),2500);e.target.value='';return;
    }
    for(const file of files){
      if(file.type.startsWith('video')){
        const url=URL.createObjectURL(file),v=document.createElement('video');v.src=url;
        await new Promise(r=>v.onloadedmetadata=r);
        momSelectedFiles.push({type:'video',src:url,file,caption:'',duration:v.duration,trimStart:0,trimEnd:Math.min(v.duration,MOM_MAX_SECONDS)});
      }else momSelectedFiles.push({type:'image',src:URL.createObjectURL(file),file,caption:'',duration:0});
    }
    momPreviewIndex=Math.max(0,momSelectedFiles.length-files.length);
    momOpenPreview(); e.target.value='';
  }
  momGalleryInput?.addEventListener('change',momHandleFiles);
  mom$('momGalleryInput2')?.addEventListener('change',momHandleFiles);
  function momOpenPreview(){ momPreviewPage?.classList.add('open');document.body.classList.add('mom-preview-open');momRenderPreview();momInitTrimDrag(); }
  function momClosePreview(){ const bg=mom$('momPreviewBg');bg?.querySelector('video')?.pause();if(bg)bg.innerHTML='';momPreviewPage?.classList.remove('open');document.body.classList.remove('mom-preview-open'); }
  mom$('momClosePreview')?.addEventListener('click',()=>{momSelectedFiles=[];momClosePreview();});
  mom$('momPreviewAddMore')?.addEventListener('click',momOpenGallery);
  mom$('momPreviewPlusBtn')?.addEventListener('click',momOpenGallery);
  mom$('momPreviewNext')?.addEventListener('click',()=>{momSaveCaption();if(momPreviewIndex<momSelectedFiles.length-1){momPreviewIndex++;momRenderPreview();}});
  function momRenderPreview(){
    if(!momSelectedFiles.length)return;
    const m=momSelectedFiles[momPreviewIndex],bg=mom$('momPreviewBg'); if(!bg||!m)return;
    if(mom$('momPreviewCounter'))mom$('momPreviewCounter').innerText=`${momSelectedFiles.length}/${MOM_MAX_MOMENTS}`;
    mom$('momPreviewPlusBtn')?.classList.toggle('disabled',momSelectedFiles.length>=MOM_MAX_MOMENTS);
    bg.innerHTML='';
    if(m.type==='image'){const img=document.createElement('img');img.src=m.src;bg.appendChild(img);if(mom$('momTrimWrap'))mom$('momTrimWrap').style.display='none';}
    else{
      const vid=document.createElement('video');vid.src=m.src;vid.muted=true;vid.autoplay=true;vid.playsInline=true;bg.appendChild(vid);
      momVideoDuration=m.duration||90;momTrimStart=m.trimStart??0;momTrimEnd=m.trimEnd??Math.min(MOM_MAX_SECONDS,momVideoDuration);
      if(mom$('momTrimWrap')){mom$('momTrimWrap').style.display='block';setTimeout(momUpdateTrim,50);}
      vid.onloadedmetadata=()=>{momVideoDuration=vid.duration;vid.currentTime=momTrimStart;vid.play().catch(()=>{});};
      vid.ontimeupdate=()=>{if(vid.currentTime>=momTrimEnd||vid.currentTime<momTrimStart-0.2)vid.currentTime=momTrimStart;};
    }
    const cc=mom$('momPreviewCenterCaption'); if(cc){cc.innerText=m.caption||'';cc.style.display=m.caption?'block':'none';}
    if(mom$('momCaptionInput'))mom$('momCaptionInput').value=m.caption||'';
    const wrap=mom$('momPreviewBorders');
    if(wrap){wrap.innerHTML='';momSelectedFiles.forEach((f,i)=>{
      const d=document.createElement('div');
      d.className='mom-preview-border-item'+(i===momPreviewIndex?' active':'')+(f.caption?' has-caption':'');
      d.innerHTML=f.type==='image'?`<img src="${esc(f.src)}">`:`<video src="${esc(f.src)}" muted playsinline></video>`;
      d.onclick=()=>{momSaveCaption();momPreviewIndex=i;momRenderPreview();};wrap.appendChild(d);
    });}
  }
  function momSaveCaption(){
    const f=momSelectedFiles[momPreviewIndex]; if(!f)return;
    f.caption=mom$('momCaptionInput')?.value||'';
    const cc=mom$('momPreviewCenterCaption'); if(cc){cc.innerText=f.caption;cc.style.display=f.caption?'block':'none';}
  }
  mom$('momCaptionInput')?.addEventListener('input',momSaveCaption);
  mom$('momPreviewPill')?.addEventListener('click',e=>{e.stopPropagation();mom$('momPreviewMiniPop')?.classList.toggle('show');});
  mom$$('#momPreviewMiniPop .mom-pop-item').forEach(it=>{it.onclick=()=>{
    mom$$('#momPreviewMiniPop .mom-pop-item').forEach(i=>i.classList.remove('active'));it.classList.add('active');
    if(mom$('momPreviewPillText'))mom$('momPreviewPillText').innerText=it.dataset.v==='My contacts'?'Moments - My contacts':'Moments - Everyone';
    mom$('momPreviewMiniPop')?.classList.remove('show');
  };});

  // SEND MEDIA: trim first -> hub Adding -> queue trimmed file -> backend confirm markPosted
  mom$('momPreviewSend')?.addEventListener('click',async()=>{
    if(!momSelectedFiles.length)return; momSaveCaption();
    const toSend=[...momSelectedFiles], audience=momAudience('momPreviewPillText');
    momSelectedFiles=[]; momClosePreview();
    for(const f of toSend){
      const moment={tempId:tempId(),id:null,type:f.type,src:f.src,caption:f.caption,
        privacy:audience==='contacts'?'My contacts':'Everyone',time:Date.now(),views:0,viewers:[],
        status:'posting',duration:f.type==='video'?(f.trimEnd-f.trimStart):5};
      momMyMoments.push(moment); momHubSelectedIndex=momMyMoments.length-1; momOpenHub();
      let file=f.file;
      if(f.type==='video'&&f.trimEnd-f.trimStart<f.duration-0.2){
        file=await momExportTrimmedVideo(f.file,f.trimStart,f.trimEnd); // trimmed file na im backend receive
        if(file!==f.file){moment.src=URL.createObjectURL(file);momRenderHub();}
      }
      momQueue('moments.create.media',{tempId:moment.tempId,type:f.type,file,caption:f.caption,audience,duration:moment.duration});
    }
  });

  // ===== TEXT MOMENT =====
  function momOpenTextPage(){momTextPage?.classList.add('open');document.body.classList.add('mom-text-open');setTimeout(()=>momTextInput?.focus(),50);momCheckText();}
  function momCloseTextPage(){momTextPage?.classList.remove('open');document.body.classList.remove('mom-text-open');}
  mom$('momCloseText')?.addEventListener('click',momCloseTextPage);
  function momCheckText(){
    if(!momTextInput)return; const has=momTextInput.innerText.trim().length>0;
    if(momPlaceholder)momPlaceholder.style.display=has?'none':'block';
    if(momCursor)momCursor.style.display=has?'none':'block';
    momSendTextBtn?.classList.toggle('on',has);
  }
  momTextInput?.addEventListener('input',momCheckText);
  momCenterBox?.addEventListener('click',()=>momTextInput?.focus());
  const momFonts=[{f:'-apple-system, sans-serif',w:'700',s:'36px'},{f:'Georgia, serif',w:'800',s:'40px'},{f:'Impact, sans-serif',w:'900',s:'44px'}];
  let momFontIndex=0,momCurrentFont=momFonts[0];
  mom$('momAaBtn')?.addEventListener('click',e=>{e.stopPropagation();momFontIndex=(momFontIndex+1)%momFonts.length;momCurrentFont=momFonts[momFontIndex];
    if(momTextInput){momTextInput.style.fontFamily=momCurrentFont.f;momTextInput.style.fontWeight=momCurrentFont.w;momTextInput.style.fontSize=momCurrentFont.s;}});
  const momColors=['#000000','#075E54','#128C7E','#25D366','#34B7F1','#0A84FF','#5856D6','#AF52DE','#FF2D55','#FF3B30','#FF9500','#FFCC00','#4CD964','#5AC8FA','#007AFF','#8E8E93','#FF6B6B','linear-gradient(135deg,#667eea,#764ba2)','linear-gradient(135deg,#f093fb,#f5576c)','linear-gradient(135deg,#4facfe,#00f2fe)'];
  if(momPalWrap){momPalWrap.innerHTML='';momColors.forEach(c=>{const d=document.createElement('div');d.className='mom-dot';d.style.background=c;
    d.onclick=e=>{e.stopPropagation();if(momTextPage)momTextPage.style.background=c;momPalWrap.classList.remove('show');};momPalWrap.appendChild(d);});}
  mom$('momPalBtn')?.addEventListener('click',e=>{e.stopPropagation();momPalWrap?.classList.toggle('show');});
  mom$('momTextPill')?.addEventListener('click',e=>{e.stopPropagation();momMiniPop?.classList.toggle('show');});
  mom$$('.mom-mini-item',momMiniPop||momRoot).forEach(it=>{it.onclick=()=>{
    mom$$('.mom-mini-item',momMiniPop).forEach(i=>{i.classList.remove('active');const ch=i.querySelector('.mom-check');if(ch)ch.style.opacity='0';});
    it.classList.add('active');const ch=it.querySelector('.mom-check');if(ch)ch.style.opacity='1';
    if(mom$('momTextPillText'))mom$('momTextPillText').innerText=it.dataset.v==='My contacts'?'Moments - My contacts':'Moments - Everyone';
    momMiniPop?.classList.remove('show');
  };});
  momSendTextBtn?.addEventListener('click',()=>{
    const text=momTextInput?.innerText.trim(); if(!text)return;
    const audience=momAudience('momTextPillText');
    const moment={tempId:tempId(),id:null,type:'text',text,bg:momTextPage?.style.background||'#075E54',
      fontF:momCurrentFont.f,fontW:momCurrentFont.w,fontS:momCurrentFont.s,caption:'',
      privacy:audience==='contacts'?'My contacts':'Everyone',time:Date.now(),views:0,viewers:[],status:'posting',duration:5};
    momMyMoments.push(moment);
    momQueue('moments.create.text',{tempId:moment.tempId,text,bg:moment.bg,fontF:moment.fontF,fontW:moment.fontW,fontS:moment.fontS,audience});
    momTextInput.innerText='';momCheckText();momCloseTextPage();
    momHubSelectedIndex=momMyMoments.length-1;momOpenHub();
  });

  // ===== VIEWER (per-user list) =====
  function momOpenViewer(userId,list,index,name,avatar){
    if(!list?.length)return;
    momViewerUserId=userId;momViewerList=list;momViewerIndex=index;momViewerName=name;momViewerAvatar=avatar||'';
    momViewerPage?.classList.add('open');document.body.classList.add('mom-viewer-open');
    momRenderViewer();momStartProgress();
  }
  function momRenderViewer(){
    const m=momCurrent(); if(!m)return;
    const lines=mom$('momViewerLines');
    if(lines){lines.innerHTML='';momViewerList.forEach((_,i)=>{
      const d=document.createElement('div');d.className='mom-line '+(i===momViewerIndex?'active':i<momViewerIndex?'filled':'');
      const fill=document.createElement('div');fill.className='mom-fill';if(i<momViewerIndex)fill.style.width='100%';
      d.appendChild(fill);lines.appendChild(d);});}
    if(mom$('momViewerName'))mom$('momViewerName').innerText=momViewerName;
    if(mom$('momViewerAvatar')&&momViewerAvatar)mom$('momViewerAvatar').src=momViewerAvatar;
    if(mom$('momViewerTime'))mom$('momViewerTime').innerText=m.timeLabel||new Date(m.time).toLocaleString();
    momViewerVideo?.pause();
    [momViewerImage,momViewerVideo,momViewerText,momMuteBtn,momPlayPauseBtn].forEach(el=>{if(el)el.style.display='none';});
    if(m.type==='image'){momViewerImage.src=m.src;momViewerImage.style.display='block';}
    else if(m.type==='video'){
      momViewerVideo.src=m.src;momViewerVideo.style.display='block';momViewerVideo.muted=false;
      if(momMuteBtn)momMuteBtn.style.display='flex'; if(momPlayPauseBtn)momPlayPauseBtn.style.display='flex';
      momIsPlaying=true;
      if(mom$('momPauseIcon'))mom$('momPauseIcon').style.display='block';
      if(mom$('momPlayIcon'))mom$('momPlayIcon').style.display='none';
      momViewerVideo.play().catch(()=>{});
      momViewerVideo.onloadedmetadata=()=>{m.duration=Math.min(momViewerVideo.duration,MOM_MAX_SECONDS);};
      momViewerVideo.ontimeupdate=()=>{if(momViewerVideo.currentTime>=MOM_MAX_SECONDS)momNextViewer();};
    }else{
      momViewerText.style.display='flex';momViewerText.innerText=m.text||'';
      momViewerText.style.background=m.bg||'#075E54';momViewerText.style.fontFamily=m.fontF||'';
      momViewerText.style.fontWeight=m.fontW||'';momViewerText.style.fontSize=m.fontS||'';
    }
    if(momViewerCaption){const has=m.caption?.trim();momViewerCaption.innerText=has?m.caption:'';momViewerCaption.style.display=has?'inline-block':'none';}
    if(momViewerViews){const mine=momViewerUserId==='me';momViewerViews.style.display=mine?'flex':'none';momViewerViews.classList.toggle('hidden',!mine);
      if(mine&&momViewerViewsCount)momViewerViewsCount.innerText=m.views||0;}
    // Viewed: other person moment, once per open
    if(momViewerUserId!=='me'&&m.id&&!m._viewSent){m._viewSent=true;momQueue('moments.viewed',{momentId:m.id,ownerId:momViewerUserId});}
    momIcons();
  }
  function momStartProgress(){
    clearInterval(momViewerTimer);
    const fill=momRoot.querySelector('#momViewerLines .mom-line.active .mom-fill'),m=momCurrent();
    if(!fill||!m)return;
    const duration=Math.min((m.duration||5)*1000,MOM_MAX_SECONDS*1000); let width=parseFloat(fill.style.width)||0;
    momViewerTimer=setInterval(()=>{
      if(momIsHolding)return; if(m.type==='video'&&momViewerVideo?.paused)return;
      width+=100/(duration/100); fill.style.width=width+'%';
      if(width>=100){clearInterval(momViewerTimer);momNextViewer();}
    },100);
  }
  function momCloseViewer(){clearInterval(momViewerTimer);momIsHolding=false;momViewerPage?.classList.remove('open');document.body.classList.remove('mom-viewer-open');momViewerVideo?.pause();mom$('momViewersPop')?.classList.remove('show');momClosePops();momCloseSheets();}
  mom$('momCloseViewer')?.addEventListener('click',momCloseViewer);
  function momNextViewer(){clearInterval(momViewerTimer);momViewerVideo?.pause();
    if(momViewerIndex<momViewerList.length-1){momViewerIndex++;momRenderViewer();momStartProgress();}else momCloseViewer();}
  function momPrevViewer(){clearInterval(momViewerTimer);momViewerVideo?.pause();
    if(momViewerIndex>0){momViewerIndex--;momRenderViewer();momStartProgress();}}
  mom$('momNextMoment')?.addEventListener('click',momNextViewer);
  mom$('momPrevMoment')?.addEventListener('click',momPrevViewer);
  mom$('momTapRight')?.addEventListener('click',momNextViewer);
  mom$('momTapLeft')?.addEventListener('click',momPrevViewer);
  momPlayPauseBtn?.addEventListener('click',e=>{e.stopPropagation();if(!momViewerVideo)return;
    if(momViewerVideo.paused)momViewerVideo.play().then(()=>{momIsPlaying=true;mom$('momPauseIcon').style.display='block';mom$('momPlayIcon').style.display='none';momStartProgress();}).catch(()=>{});
    else{momViewerVideo.pause();momIsPlaying=false;mom$('momPauseIcon').style.display='none';mom$('momPlayIcon').style.display='block';clearInterval(momViewerTimer);}
    momIcons();});
  momMuteBtn?.addEventListener('click',e=>{e.stopPropagation();if(!momViewerVideo)return;
    momViewerVideo.muted=!momViewerVideo.muted;
    momMuteBtn.innerHTML=momViewerVideo.muted?'<i data-lucide="volume-x"></i>':'<i data-lucide="volume-2"></i>';momIcons();});
  momViewerMoreBtn?.addEventListener('click',e=>{e.stopPropagation();
    const pop=momViewerUserId==='me'?momViewerMorePopMe:momViewerMorePopOther,o=pop?.classList.contains('show');
    momClosePops();momCloseSheets();if(!o)pop?.classList.add('show');});

  // ===== DELETE / REPORT / BLOCK / UNBLOCK =====
  function momOpenDeleteSheet(){momClosePops();mom$('momDeleteSheet')?.classList.add('show');momIcons();}
  function momCloseDeleteSheet(){mom$('momDeleteSheet')?.classList.remove('show');momPendingDeleteId=null;momPendingDeleteSource=null;}
  mom$('momViewerDeleteBtn')?.addEventListener('click',e=>{e.stopPropagation();const m=momCurrent();momPendingDeleteId=m?.id||m?.tempId;momPendingDeleteSource='viewer';momOpenDeleteSheet();});
  mom$('momCloseDeleteSheet')?.addEventListener('click',momCloseDeleteSheet);
  mom$('momCancelDeleteBtn')?.addEventListener('click',momCloseDeleteSheet);
  mom$('momDeleteSheetOverlay')?.addEventListener('click',momCloseDeleteSheet);
  mom$('momConfirmDeleteBtn')?.addEventListener('click',()=>{
    if(!momPendingDeleteId)return;
    const id=momPendingDeleteId,source=momPendingDeleteSource;
    const m=momMyMoments.find(x=>(x.id||x.tempId)===id);
    if(m?.id)momQueue('moments.delete',{momentId:m.id}); // posting temp moment: just remove local
    momMyMoments=momMyMoments.filter(x=>(x.id||x.tempId)!==id);
    momHubSelectedIndex=Math.min(momHubSelectedIndex,momMyMoments.length-1);
    momCloseDeleteSheet(); if(source==='viewer')momCloseViewer();
    momShowToast(mom$('momToastDeleted'));
    if(momMyMoments.length)momRenderHub(); else{momCloseHub();momRenderHub();}
  });

  // Report: backend take reportedUserId+momentId+reason, email admin
  function momOpenReportSheet(){momClosePops();momTargetUser={userId:momViewerUserId,name:momViewerName};
    if(mom$('momReportUserName'))mom$('momReportUserName').innerText=momViewerName;
    if(mom$('momReportUserAvatar')&&momViewerAvatar)mom$('momReportUserAvatar').src=momViewerAvatar;
    mom$('momReportSheet')?.classList.add('show');}
  mom$('momViewerReportBtn')?.addEventListener('click',e=>{e.stopPropagation();momOpenReportSheet();});
  mom$('momCloseReportSheet')?.addEventListener('click',()=>mom$('momReportSheet')?.classList.remove('show'));
  mom$('momReportSheetOverlay')?.addEventListener('click',()=>mom$('momReportSheet')?.classList.remove('show'));
  mom$$('#momReportReasonsList .mom-sheet-list-item').forEach(item=>{item.onclick=()=>{
    momQueue('moments.report',{reportedUserId:momTargetUser?.userId,momentId:momCurrent()?.id||null,reason:item.dataset.reason});
    mom$('momReportSheet')?.classList.remove('show'); momShowToast(mom$('momToastReported'));
  };});

  // Block: mutual. Backend hide my moments from them + their moments from me until unblock.
  function momOpenBlockSheet(){momClosePops();momTargetUser={userId:momViewerUserId,name:momViewerName};
    if(mom$('momBlockUserName'))mom$('momBlockUserName').innerText=momViewerName;
    mom$('momBlockSheet')?.classList.add('show');}
  mom$('momViewerBlockBtn')?.addEventListener('click',e=>{e.stopPropagation();momOpenBlockSheet();});
  const momCloseBlock=()=>mom$('momBlockSheet')?.classList.remove('show');
  mom$('momCloseBlockSheet')?.addEventListener('click',momCloseBlock);
  mom$('momCancelBlockBtn')?.addEventListener('click',momCloseBlock);
  mom$('momBlockSheetOverlay')?.addEventListener('click',momCloseBlock);
  mom$('momConfirmBlockBtn')?.addEventListener('click',()=>{
    if(!momTargetUser?.userId)return;
    momQueue('moments.block',{blockedUserId:momTargetUser.userId});
    const u=momFeedUsers.find(x=>x.userId===momTargetUser.userId);
    if(u){u.blocked=true;u.moments=[];} // optimistic, backend enforce mutual
    momCloseBlock();momCloseViewer();momRenderFeed();momShowToast(mom$('momToastBlocked'));
  });

  function momOpenUnblockSheet(user){momTargetUser=user;
    if(mom$('momUnblockUserName'))mom$('momUnblockUserName').innerText=user.name;
    mom$('momUnblockSheet')?.classList.add('show');}
  const momCloseUnblock=()=>mom$('momUnblockSheet')?.classList.remove('show');
  mom$('momCloseUnblockSheet')?.addEventListener('click',momCloseUnblock);
  mom$('momCancelUnblockBtn')?.addEventListener('click',momCloseUnblock);
  mom$('momUnblockSheetOverlay')?.addEventListener('click',momCloseUnblock);
  mom$('momConfirmUnblockBtn')?.addEventListener('click',()=>{
    if(!momTargetUser?.userId)return;
    momQueue('moments.unblock',{blockedUserId:momTargetUser.userId});
    const u=momFeedUsers.find(x=>x.userId===momTargetUser.userId);
    if(u)u.blocked=false; // moments return when backend push fresh feed
    momCloseUnblock();momRenderFeed();momShowToast(mom$('momToastUnblocked'));
  });

  // ===== VIEWERS (backend list for current my moment) =====
  momViewerViews?.addEventListener('click',e=>{e.stopPropagation();if(momViewerUserId!=='me')return;
    const list=mom$('momViewersList'),m=momCurrent();
    if(list){list.innerHTML='';
      (m?.viewers||[]).forEach(v=>{const div=document.createElement('div');
        div.style.cssText='display:flex;gap:10px;align-items:center;padding:10px 0';
        div.innerHTML=`<img src="${esc(v.avatar||'')}" style="width:36px;height:36px;border-radius:50%">`+
          `<div><div style="font-size:13px;color:#fff">${esc(v.name)}</div><div style="font-size:11px;opacity:.6;color:#fff">${esc(v.timeLabel||'')}</div></div>`;
        list.appendChild(div);});
      if(!m?.viewers?.length)list.innerHTML='<div style="padding:10px 0;font-size:13px;color:#fff;opacity:.6">No views yet</div>';
    }
    mom$('momViewersPop')?.classList.add('show');
  });
  mom$('momCloseViewersPop')?.addEventListener('click',()=>mom$('momViewersPop')?.classList.remove('show'));

  // Hold / swipe
  const momViewerCenter=mom$('momViewerCenter');
  if(momViewerCenter){let startX=0;
    momViewerCenter.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;momIsHolding=true;clearInterval(momViewerTimer);momViewerVideo?.pause();},{passive:true});
    momViewerCenter.addEventListener('touchend',e=>{const diffX=e.changedTouches[0].clientX-startX;momIsHolding=false;
      if(momViewerVideo&&momIsPlaying)momViewerVideo.play().catch(()=>{});
      momStartProgress(); if(Math.abs(diffX)>60)diffX<0?momNextViewer():momPrevViewer();},{passive:true});
  }

  // Right buttons
  mom$('momTextBtn')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();momClosePops();momCloseSheets();momOpenTextPage();});
  mom$('momMediaBtn')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();momClosePops();momCloseSheets();
    if(momGalleryInput){momGalleryInput.accept='image/*,video/*';momGalleryInput.multiple=true;} momOpenGallery();});

  document.addEventListener('click',e=>{
    if(!momRoot.contains(e.target))return;
    if(!momMyRow?.contains(e.target)&&!momMyProfilePop?.contains(e.target))momMyProfilePop?.classList.remove('show');
    if(!momMoreBtn?.contains(e.target)&&!momMorePop?.contains(e.target)&&!momPlusBtn?.contains(e.target)&&!momPlusPop?.contains(e.target)
      &&!mom$('momPreviewPill')?.contains(e.target)&&!mom$('momPreviewMiniPop')?.contains(e.target)
      &&!mom$('momTextPill')?.contains(e.target)&&!momMiniPop?.contains(e.target)
      &&!momViewerMoreBtn?.contains(e.target)&&!momViewerMorePopMe?.contains(e.target)&&!momViewerMorePopOther?.contains(e.target))
      momClosePops();
  });

  // ===== API FOR CONNECTION =====
  window.MomentsUI = {
    // backend feed: {mine:[], users:[{userId,name,avatar,seen,blocked,moments:[]}], privacy}
    setFeed(data = {}) {
      if (Array.isArray(data.mine)) {
        const posting = momMyMoments.filter(m => m.status === 'posting');
        momMyMoments = [...data.mine.map(m => ({ status:'posted', viewers:[], ...m })), ...posting];
      }
      if (Array.isArray(data.users)) momFeedUsers = data.users;
      if (data.privacy) this.setPrivacy(data.privacy);
      momRenderFeed(); momRenderHub();
    },
    setPrivacy(value){
      mom$$('.mom-privacy-option').forEach(o=>o.classList.toggle('active',o.dataset.value===value));
    },
    // backend confirm post: replace temp with real id + media url
    markPosted({ tempId, momentId, mediaUrl } = {}) {
      const m = momMyMoments.find(x => x.tempId === tempId); if (!m) return;
      m.id = momentId; if (mediaUrl) m.src = mediaUrl; m.status = 'posted'; momRenderHub();
    },
    markFailed({ tempId } = {}) {
      const m = momMyMoments.find(x => x.tempId === tempId); if (!m) return;
      m.status = 'failed'; momRenderHub();
    },
    // backend push viewers for my moment
    setViewers({ momentId, views, viewers } = {}) {
      const m = momMyMoments.find(x => x.id === momentId); if (!m) return;
      if (views != null) m.views = views;
      if (Array.isArray(viewers)) m.viewers = viewers;
      if (momViewerUserId==='me' && momCurrent()?.id===momentId && momViewerViewsCount)
        momViewerViewsCount.innerText = m.views || 0;
    },
    // backend confirm block/unblock (mutual enforcement backend side)
    applyBlock({ blockedUserId, blocked } = {}) {
      const u = momFeedUsers.find(x => x.userId === blockedUserId); if (!u) return;
      u.blocked = !!blocked; if (blocked) u.moments = [];
      momRenderFeed();
    }
  };

  momRenderFeed();
  momIcons();
  console.log('MOMENTS JS QUEUE READY');
})();