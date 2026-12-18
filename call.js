// CALL JS CLEAN
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id);
const overlay=$('callOverlay'),pill=$('dynamicPill'),expanded=$('expandedPill');
const incomingList=$('incomingTileList'),incomingChat=$('incomingTileChat');
const chatLoadList=$('chatLoadList'),chatBg=$('chatBackground'),chatRight=document.querySelector('.chat-right-wrap');
const statusEl=$('callStatus'),ringtone=$('ringtoneAudio');
if(!overlay||!pill||!expanded)return;
[overlay,pill,expanded].forEach(el=>document.body.appendChild(el));
let state='idle',sec=0,timer=null,ringTimer=null,demoTimer=null,callType='audio';
// caller
function setCaller(name){
  const n=name||document.querySelector('#chatHeaderName')?.textContent?.trim()||'Joshua dayo';
  ['callName','pillName','expandedName','incomingNameList','incomingNameChat'].forEach(id=>{if($(id))$(id).textContent=n});
  const src=document.querySelector('#profileAvatarImg')?.src||'https://i.pravatar.cc/300?img=12';
  ['callBigAva','pillAva','expandedAva','incomingAvaList','incomingAvaChat'].forEach(id=>{if($(id))$(id).src=src});
  window.lucide&&lucide.createIcons();
}
// timer
function setTime(t){
  if(statusEl)statusEl.textContent=t;
  if($('pillTime'))$('pillTime').textContent=t;
  if($('expandedTime'))$('expandedTime').textContent=t+' • tap to return';
}
function startTimer(){clearInterval(timer);sec=0;setTime('00:00');
  timer=setInterval(()=>{sec++;setTime(String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'))},1000)}
function stopTimer(){clearInterval(timer);timer=null}
// view
function currentView(){
  if(innerWidth<=768&&chatLoadList?.classList.contains('mobile-hide'))return 'chat';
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
  document.querySelectorAll('#contactInfoBg,#editContactBg,#fullPicBg,.contact-info-bg,.edit-contact-bg,.full-pic-bg')
    .forEach(el=>{el.hidden=true;el.classList.remove('show','active')});
}
// full call
function showFullCall(){
  closeInfoOverlays();hideIncomingTiles();
  document.body.classList.add('call-active','konnekt-in-call');
  overlay.hidden=false;overlay.classList.add('show','konnekt-call-overlay');
  overlay.classList.remove('minimized','hidden');
  overlay.style.cssText='position:fixed;inset:0;z-index:999999;display:flex;visibility:visible;opacity:1;pointer-events:auto';
  pill.classList.add('hidden');pill.style.display='none';
  expanded.classList.add('hidden');expanded.style.display='none';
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
  window.lucide&&lucide.createIcons();
}
// incoming tile show correct place
function showTile(el){
  if(!el)return;
  el.hidden=false;el.classList.add('show');
  el.style.display='flex';el.style.visibility='visible';el.style.opacity='1';
  el.style.zIndex='90000';el.style.pointerEvents='auto';
}
function hideIncomingTiles(){
  [incomingList,incomingChat].forEach(el=>{
    if(el){el.classList.remove('show');el.style.display='none';el.hidden=true}
  });
}
function showIncoming(data={}){
  if(state==='connected'||state==='outgoing')return;
  setCaller(data.name);state='incoming';hideIncomingTiles();
  // show both, parent wey visible go show
  showTile(incomingList);showTile(incomingChat);
  if(incomingChat&&currentView()==='chat')incomingChat.classList.add('inside-chat');
  ringtone?.play().catch(()=>{});
  window.lucide&&lucide.createIcons();
}
function hideIncoming(){
  hideIncomingTiles();
  if(ringtone){ringtone.pause();ringtone.currentTime=0}
  if(state==='incoming')state='idle';
}
// call flow
function openOutgoing(name,type='audio'){
  stopDemo();callType=type;setCaller(name);state='outgoing';hideIncoming();
  showFullCall();if(statusEl)statusEl.textContent=type==='video'?'video calling...':'calling...';
  clearTimeout(ringTimer);
  ringTimer=setTimeout(()=>{if(state==='outgoing')onConnected()},2000);
}
function onConnected(){stopDemo();state='connected';hideIncoming();showFullCall();startTimer()}
function answerIncoming(){stopDemo();hideIncoming();state='connected';showFullCall();startTimer()}
function endCall(){
  clearTimeout(ringTimer);stopTimer();state='idle';sec=0;
  hideIncoming();hideFullCall();
  pill.classList.add('hidden');pill.style.display='none';
  expanded.classList.add('hidden');expanded.style.display='none';
  document.querySelectorAll('.konnekt-glass-btn,.konnekt-exp-btn')
    .forEach(b=>b.classList.remove('active','mute-active','wiggle'));
  startDemo(12000);
}
function minimizeTo(view,expandedMode=false){
  if(state==='idle')return;
  view==='list'?goList():goChat();
  showPill(expandedMode);
}
function toggleBtn(btn,isMute){
  btn.classList.remove('wiggle');void btn.offsetWidth;btn.classList.add('wiggle');
  btn.classList.toggle(isMute?'mute-active':'active');
  setTimeout(()=>btn.classList.remove('wiggle'),500);
}
// clicks delegation
document.addEventListener('click',e=>{
  const end=e.target.closest('#callEndBtn,#pillEndBtn,#expandedEndBtn,[data-call-end]');
  if(end){e.preventDefault();e.stopPropagation();endCall();return}
  if(e.target.closest('#callGoChat,[data-call-go="chat"]')){e.preventDefault();e.stopPropagation();minimizeTo('chat',false);return}
  if(e.target.closest('#callGoList,[data-call-go="list"]')){e.preventDefault();e.stopPropagation();minimizeTo('list',true);return}
  if(e.target.closest('#acceptCallList,#acceptCallChat')){e.stopPropagation();answerIncoming();return}
  if(e.target.closest('#declineCallList,#declineCallChat')){e.stopPropagation();hideIncoming();startDemo(12000);return}
  if(e.target.closest('#expandBackToCall,.konnekt-expanded-left,#expandedTime,#expandedName')&&state!=='idle'){
    e.stopPropagation();showFullCall();return;
  }
  if(e.target.closest('#dynamicPill')&&!e.target.closest('button')){
    const open=expanded.classList.contains('hidden');
    expanded.classList.toggle('hidden',!open);
    expanded.style.display=open?'flex':'none';return;
  }
  const mute=e.target.closest('#callMuteBtn,#pillMuteBtn,#expandedMuteBtn');
  if(mute){e.stopPropagation();toggleBtn(mute,true);return}
  const speaker=e.target.closest('#callSpeakerBtn,#pillSpeakerBtn,#expandedSpeakerBtn,#callVideoBtn');
  if(speaker){e.stopPropagation();toggleBtn(speaker,false);return}
  const video=e.target.closest('#startOutgoingVideoBtn,.chat-video-btn,[data-call="video"],.contact-video-btn,#contactVideoBtn');
  const audio=e.target.closest('#startOutgoingCallBtn,.phone-call-btn,[data-call="audio"],.contact-call-btn,#contactCallBtn');
  if(video||audio){
    e.preventDefault();e.stopPropagation();
    const name=document.querySelector('#contactInfoName')?.textContent?.trim()
      ||document.querySelector('#chatHeaderName')?.textContent?.trim();
    openOutgoing(name,video?'video':'audio');
  }
},true);
document.addEventListener('click',e=>{
  if(overlay.classList.contains('show')||expanded.classList.contains('hidden'))return;
  if(expanded.contains(e.target)||pill.contains(e.target))return;
  expanded.classList.add('hidden');expanded.style.display='none';
});
// incoming demo
function startDemo(delay=600){
  stopDemo();
  demoTimer=setTimeout(function loop(){
    if(state==='idle'){
      showIncoming({name:'Joshua dayo'});
      setTimeout(()=>{if(state==='incoming')hideIncoming()},3500);
    }
    demoTimer=setTimeout(loop,7000);
  },delay);
}
function stopDemo(){clearTimeout(demoTimer);demoTimer=null}
window.KonnektCall={showIncoming,hideIncoming,openOutgoing,onConnected,end:endCall,answer:answerIncoming,backToFull:showFullCall,goToList:()=>minimizeTo('list',true),goToChat:()=>minimizeTo('chat',false),getState:()=>state,startDemo,stopDemo};
window.showKonnektIncoming=showIncoming;
startDemo(600);
console.log('CALL CLEAN INCOMING FIXED');
});