// CALL JS CLEAN FIXED - incoming keep showing, sweet ring+vibration,
// outgoing tuuu, end/mute/speaker sound, mute/speaker sync
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id);
const overlay=$('callOverlay'),pill=$('dynamicPill'),expanded=$('expandedPill');
const incomingList=$('incomingTileList'),incomingChat=$('incomingTileChat');
const chatLoadList=$('chatLoadList'),chatBg=$('chatBackground'),chatRight=document.querySelector('.chat-right-wrap');
const statusEl=$('callStatus');
if(!overlay||!pill||!expanded)return;
[overlay,pill,expanded].forEach(el=>document.body.appendChild(el));

let state='idle',sec=0,timer=null,ringTimer=null,demoTimer=null,callType='audio';
let isMuted=false,isSpeaker=false;

/* ===== GENERATED SOUND, NO MP3 ===== */
let callAudioCtx=null,callRingInt=null,callRingNodes=[];
function unlockCallSound(){
  try{
    if(!callAudioCtx)callAudioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(callAudioCtx.state==='suspended')callAudioCtx.resume();
  }catch(e){}
}
document.addEventListener('pointerdown',unlockCallSound,{passive:true});
document.addEventListener('touchstart',unlockCallSound,{passive:true});

function callTone(freq,start,dur,vol=.14){
try{if(JSON.parse(localStorage.getItem('konnekt_settings')||'{}').notifications?.['inapp-sound']===false)return}catch(e){}
  unlockCallSound();if(!callAudioCtx)return;
  const t=callAudioCtx.currentTime+start;
  const o=callAudioCtx.createOscillator(),g=callAudioCtx.createGain();
  o.type='sine';o.frequency.setValueAtTime(freq,t);
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+.02);
  g.gain.setValueAtTime(vol,t+dur-.03);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(callAudioCtx.destination);
  o.start(t);o.stop(t+dur+.03);callRingNodes.push(o);
}
function stopCallRing(){
  clearInterval(callRingInt);callRingInt=null;
  callRingNodes.forEach(o=>{try{o.stop()}catch(e){}});callRingNodes=[];
  try{navigator.vibrate?.(0)}catch(e){}
  const old=$('ringtoneAudio');if(old){old.pause();old.currentTime=0}
}
/* Incoming sweet marimba + vibration */
function startIncomingRing(){
  stopCallRing();unlockCallSound();
  const ring=()=>{
    callTone(523.25,0,.28,.13);
    callTone(659.25,.18,.28,.13);
    callTone(783.99,.36,.34,.14);
    callTone(659.25,.62,.28,.11);
    callTone(523.25,1.05,.28,.13);
    callTone(659.25,1.23,.28,.13);
    callTone(783.99,1.41,.42,.14);
    try{navigator.vibrate?.([180,90,180,90,320,700])}catch(e){}
  };
  ring();callRingInt=setInterval(ring,2400);
}
/* Outgoing tuuu */
function startOutgoingRing(){
  stopCallRing();unlockCallSound();
  const tuu=()=>callTone(425,0,1,.10);
  tuu();callRingInt=setInterval(tuu,3000);
}
/* End / mute / speaker sound */
function playEndCallSound(){
  unlockCallSound();
  callTone(659.25,0,.14,.10);
  callTone(523.25,.12,.18,.10);
  callTone(392,.26,.24,.08);
  try{navigator.vibrate?.(60)}catch(e){}
}
function playMuteSound(muted){
  unlockCallSound();
  if(muted){callTone(440,0,.09,.09);callTone(330,.07,.11,.08)}
  else{callTone(330,0,.09,.09);callTone(523.25,.07,.11,.09)}
  try{navigator.vibrate?.(35)}catch(e){}
}
function playSpeakerSound(on){
  unlockCallSound();
  if(on){callTone(523.25,0,.10,.09);callTone(783.99,.08,.14,.10)}
  else{callTone(783.99,0,.10,.09);callTone(523.25,.08,.12,.08)}
  try{navigator.vibrate?.(35)}catch(e){}
}

/* ===== MUTE / SPEAKER SYNC ===== */
const muteBtns=()=>document.querySelectorAll('#callMuteBtn,#pillMuteBtn,#expandedMuteBtn');
const speakerBtns=()=>document.querySelectorAll('#callSpeakerBtn,#pillSpeakerBtn,#expandedSpeakerBtn');
function syncCallButtons(){
  muteBtns().forEach(btn=>{
    btn.classList.toggle('mute-active',isMuted);
    btn.classList.toggle('active',isMuted);
    btn.setAttribute('aria-pressed',isMuted?'true':'false');
    btn.innerHTML=`<i data-lucide="${isMuted?'mic-off':'mic'}"></i>`;
  });
  speakerBtns().forEach(btn=>{
    btn.classList.toggle('active',isSpeaker);
    btn.classList.toggle('speaker-active',isSpeaker);
    btn.setAttribute('aria-pressed',isSpeaker?'true':'false');
    btn.innerHTML=`<i data-lucide="${isSpeaker?'volume-2':'volume-1'}"></i>`;
  });
  window.lucide&&lucide.createIcons();
}
function wiggleAll(btns){btns.forEach(b=>{b.classList.remove('wiggle');void b.offsetWidth;b.classList.add('wiggle');setTimeout(()=>b.classList.remove('wiggle'),500)})}
function toggleMute(){
  isMuted=!isMuted;syncCallButtons();wiggleAll(muteBtns());
  playMuteSound(isMuted);window.nkOnCallMute?.(isMuted);
}
function toggleSpeaker(){
  isSpeaker=!isSpeaker;syncCallButtons();wiggleAll(speakerBtns());
  playSpeakerSound(isSpeaker);window.nkOnCallSpeaker?.(isSpeaker);
}

/* ===== CALLER / TIMER ===== */
function setCaller(name){
  const n=name||document.querySelector('#chatHeaderName')?.textContent?.trim()||'Joshua dayo';
  ['callName','pillName','expandedName','incomingNameList','incomingNameChat'].forEach(id=>{if($(id))$(id).textContent=n});
  const src=document.querySelector('#chatHeaderAvatarImg')?.src||document.querySelector('#profileAvatarImg')?.src||'konnekt-10-img.png';
  ['callBigAva','pillAva','expandedAva','incomingAvaList','incomingAvaChat'].forEach(id=>{if($(id))$(id).src=src});
  window.lucide&&lucide.createIcons();
}
function setTime(t){
  if(statusEl)statusEl.textContent=t;
  if($('pillTime'))$('pillTime').textContent=t;
  if($('expandedTime'))$('expandedTime').textContent=t+' • tap to return';
}
function startTimer(){
  clearInterval(timer);sec=0;setTime('00:00');
  timer=setInterval(()=>{sec++;setTime(String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'))},1000);
}
function stopTimer(){clearInterval(timer);timer=null}

/* ===== VIEW ===== */
function currentView(){
  if(innerWidth<=768&&chatLoadList?.classList.contains('mobile-hide'))return'chat';
  return chatRight?.classList.contains('open')?'chat':'list';
}
function goList(){
  chatLoadList?.classList.remove('mobile-hide','hidden');
  if(chatLoadList){chatLoadList.style.display='';chatLoadList.style.visibility='visible'}
  chatRight?.classList.remove('open');document.body.classList.remove('chat-open');
}
function goChat(){
  if(innerWidth<=768)chatLoadList?.classList.add('mobile-hide');
  chatRight?.classList.add('open');chatBg?.classList.add('mobile-show');
  document.body.classList.add('chat-open');
}
function closeInfoOverlays(){
  document.querySelectorAll('#contactInfoBg,#editContactBg,#fullPicPreview,.contact-info-bg,.edit-contact-bg,.full-pic-bg')
  .forEach(el=>{el.hidden=true;el.classList.remove('show','active')});
}

/* ===== FULL / PILL ===== */
function showFullCall(){
  closeInfoOverlays();hideIncomingTiles();
  document.body.classList.add('call-active','konnekt-in-call');
  overlay.hidden=false;overlay.classList.add('show','konnekt-call-overlay');
  overlay.classList.remove('minimized','hidden');
  overlay.style.cssText='position:fixed;inset:0;z-index:999999;display:flex;visibility:visible;opacity:1;pointer-events:auto';
  pill.classList.add('hidden');pill.style.display='none';
  expanded.classList.add('hidden');expanded.style.display='none';
  syncCallButtons();
}
function hideFullCall(){
  overlay.classList.remove('show');overlay.classList.add('minimized');
  overlay.style.display='none';overlay.hidden=true;
  document.body.classList.remove('call-active','konnekt-in-call');
}
function showPill(expandedMode=false){
  hideFullCall();
  pill.classList.remove('hidden');pill.style.display='flex';pill.style.zIndex='1000000';
  expanded.classList.toggle('hidden',!expandedMode);
  expanded.style.display=expandedMode?'flex':'none';expanded.style.zIndex='1000000';
  syncCallButtons();
}

/* ===== INCOMING keep showing for flow check ===== */
function showTile(el){
  if(!el)return;
  el.hidden=false;el.classList.add('show');
  el.style.display='flex';el.style.visibility='visible';el.style.opacity='1';
  el.style.zIndex='90000';el.style.pointerEvents='auto';
}
function hideIncomingTiles(){
  [incomingList,incomingChat].forEach(el=>{
    if(!el)return;
    el.classList.remove('show');el.style.display='none';el.hidden=true;
  });
}
function showIncoming(data={}){
  if(state==='connected'||state==='outgoing')return;
  setCaller(data.name);state='incoming';
hideIncomingTiles();
let nkShow=true;try{nkShow=JSON.parse(localStorage.getItem('konnekt_settings')||'{}').notifications?.['inapp-show']!==false}catch(e){}
if(nkShow){showTile(incomingList);showTile(incomingChat)}8
  if(incomingChat&&currentView()==='chat')incomingChat.classList.add('inside-chat');
  startIncomingRing();
  window.lucide&&lucide.createIcons();
}
function hideIncoming(){
  hideIncomingTiles();stopCallRing();
  if(state==='incoming')state='idle';
}

/* ===== FLOW ===== */
function openOutgoing(name,type='audio'){
  if(type==='video'){window.openWaitlist?.();return}
  stopDemo();callType=type;setCaller(name);state='outgoing';
  isMuted=false;isSpeaker=false;
  hideIncoming();showFullCall();syncCallButtons();
  if(statusEl)statusEl.textContent='calling...';
  startOutgoingRing();
  clearTimeout(ringTimer);
  ringTimer=setTimeout(()=>{if(state==='outgoing')onConnected()},2000);
}
function onConnected(){
  stopDemo();stopCallRing();state='connected';
  hideIncoming();showFullCall();startTimer();syncCallButtons();
}
function answerIncoming(){
  stopDemo();stopCallRing();hideIncoming();
  isMuted=false;isSpeaker=false;
  state='connected';showFullCall();startTimer();syncCallButtons();
}
function endCall(){
  clearTimeout(ringTimer);stopTimer();stopCallRing();
  playEndCallSound();
  state='idle';sec=0;isMuted=false;isSpeaker=false;
  hideIncomingTiles();hideFullCall();
  pill.classList.add('hidden');pill.style.display='none';
  expanded.classList.add('hidden');expanded.style.display='none';
  syncCallButtons();
  startDemo(12000);
}
function minimizeTo(view,expandedMode=false){
  if(state==='idle')return;
  view==='list'?goList():goChat();
  showPill(expandedMode);
}

/* ===== CLICKS ===== */
document.addEventListener('click',e=>{
  if(e.target.closest('#callEndBtn,#pillEndBtn,#expandedEndBtn,[data-call-end]')){
    e.preventDefault();e.stopPropagation();endCall();return;
  }
  if(e.target.closest('#callGoChat,[data-call-go="chat"]')){
    e.preventDefault();e.stopPropagation();minimizeTo('chat',false);return;
  }
  if(e.target.closest('#callGoList,[data-call-go="list"]')){
    e.preventDefault();e.stopPropagation();minimizeTo('list',true);return;
  }
  if(e.target.closest('#acceptCallList,#acceptCallChat')){
    e.stopPropagation();answerIncoming();return;
  }
  if(e.target.closest('#declineCallList,#declineCallChat')){
    e.stopPropagation();hideIncoming();playEndCallSound();startDemo(12000);return;
  }
  if(e.target.closest('#expandBackToCall,.konnekt-expanded-left,#expandedTime,#expandedName')&&state!=='idle'){
    e.stopPropagation();showFullCall();return;
  }
  if(e.target.closest('#dynamicPill')&&!e.target.closest('button')){
    const open=expanded.classList.contains('hidden');
    expanded.classList.toggle('hidden',!open);
    expanded.style.display=open?'flex':'none';syncCallButtons();return;
  }
  if(e.target.closest('#callMuteBtn,#pillMuteBtn,#expandedMuteBtn')){
    e.stopPropagation();toggleMute();return;
  }
  if(e.target.closest('#callSpeakerBtn,#pillSpeakerBtn,#expandedSpeakerBtn')){
    e.stopPropagation();toggleSpeaker();return;
  }
  const video=e.target.closest('#callVideoBtn,#startOutgoingVideoBtn,.chat-video-btn,[data-call="video"],[data-action="video-call"],[data-contact-action="video"],[data-waitlist-video],.contact-video-btn,#contactVideoBtn');
  const audio=e.target.closest('#startOutgoingCallBtn,.phone-call-btn,[data-call="audio"],[data-action="call"],[data-contact-action="call"],#headerCallBtn,.contact-call-btn,#contactCallBtn');
  if(video){e.preventDefault();e.stopPropagation();window.openWaitlist?.();return}
  if(audio){
    e.preventDefault();e.stopPropagation();unlockCallSound();
    const name=document.querySelector('#contactUsername')?.textContent?.trim()||
               document.querySelector('#chatHeaderName')?.textContent?.trim();
    openOutgoing(name,'audio');
  }
},true);

document.addEventListener('click',e=>{
  if(overlay.classList.contains('show'))return;
  if(expanded.classList.contains('hidden'))return;
  if(expanded.contains(e.target)||pill.contains(e.target))return;
  expanded.classList.add('hidden');expanded.style.display='none';
});

/* ===== DEMO flow check, keep showing ===== */
function startDemo(delay=600){
  stopDemo();
  demoTimer=setTimeout(()=>{
    if(state==='idle')showIncoming({name:'Joshua dayo'});
  },delay);
}
function stopDemo(){clearTimeout(demoTimer);demoTimer=null}

/* ===== BRIDGE ===== */
window.openFullCall=name=>openOutgoing(name,'audio');
window.nkOpenCall=name=>openOutgoing(name,'audio');
window.KonnektCall={
  showIncoming,hideIncoming,openOutgoing,onConnected,
  end:endCall,answer:answerIncoming,backToFull:showFullCall,
  goToList:()=>minimizeTo('list',true),
  goToChat:()=>minimizeTo('chat',false),
  getState:()=>state,startDemo,stopDemo,
  toggleMute,toggleSpeaker,syncCallButtons,
  startIncomingRing,startOutgoingRing,stopCallRing,
  playEndCallSound,playMuteSound,playSpeakerSound
};
window.showKonnektIncoming=showIncoming;
syncCallButtons();
startDemo(600);

console.log('CALL CLEAN FIXED sound+vibration+sync');
});