// NEW CHAT JS CLEAN
(()=>{function nkNewChatInit(){if(window.__nkNewChat)return;

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const overlay=$('#nkNewChatOverlay'),chatBox=$('#chatContainer')||$('.chat-container');
const list=$('#chatLoadList'),newId=$('#nkNewIdOverlay'),profile=$('#nkUserProfileOverlay');
if(!overlay||!chatBox){console.log('NK NEW CHAT: overlay or chatBox missing',!!overlay,!!chatBox);return}
window.__nkNewChat=true;
let popup=$('#nkPopupOverlay'),popTitle=$('#nkPopupTitle'),popDesc=$('#nkPopupDesc');
let pendingUser=null,selectedUser=null,pendingBlocked=null,submitting=false,results=[],searchTimer=null;
// users
const USERS=[
{name:'James K',username:'james_k',id:'482917',usernameOn:1,idOn:1,pic:null},
{name:'Jola O',username:'jola_o',id:'739201',usernameOn:1,idOn:0,pic:'https://i.pravatar.cc/100?img=47'},
{name:'Jude M',username:'jude_m',id:'260487',usernameOn:1,idOn:1,pic:'https://i.pravatar.cc/100?img=12'},
{name:'Zara K',username:'zara_k',id:'482918',usernameOn:1,idOn:1,pic:null},
{name:'Mide O',username:'mide_o',id:'817395',usernameOn:1,idOn:0,pic:null},
{name:'Chidi O',username:'chidi_o',id:'915284',usernameOn:0,idOn:1,pic:'https://i.pravatar.cc/100?img=33'}];
// helpers
const icons=()=>window.lucide&&lucide.createIcons();
const mobile=()=>innerWidth<=768;
const toast=t=>window.showToast?showToast(t):console.log(t);
function show(el){if(el){el.hidden=false;el.classList.remove('hidden');el.classList.add('show');icons()}}
function hide(el){if(el){el.hidden=true;el.classList.add('hidden');el.classList.remove('show')}}
function lock(){document.body.classList.add('nk-lock-scroll')}
function unlock(){if(!$('.nk-newchat-overlay.show'))document.body.classList.remove('nk-lock-scroll')}
const GRAD=['linear-gradient(135deg,#FF6B6B,#EE5A24)','linear-gradient(135deg,#70A1FF,#1E90FF)','linear-gradient(135deg,#7BED9F,#2ED573)','linear-gradient(135deg,#FFA502,#FF7F50)','linear-gradient(135deg,#A29BFE,#6C5CE7)','linear-gradient(135deg,#FD79A8,#E84393)'];
function grad(u){let h=0;for(const c of(u.username||u.name))h=(h*31+c.charCodeAt(0))>>>0;return GRAD[h%GRAD.length]}
function initials(n){const p=n.trim().split(/\s+/);return(p.length>1?p[0][0]+p.at(-1)[0]:p[0].slice(0,2)).toUpperCase()}
function avatar(el,u){if(!el||!u)return;el.innerHTML='';
 if(u.pic){el.style.background='';el.classList.add('has-image');el.innerHTML=`<img src="${u.pic}" alt="${u.name}">`}
 else{el.classList.remove('has-image');el.style.background=grad(u);el.innerHTML=`<span>${initials(u.name)}</span>`}}
window.nkApplyAvatar=avatar;
// all users
function allUsers(){const map=new Map(USERS.map(u=>[u.username,{...u}]));
 $$('#nkRecentsList .nk-recent-row').forEach(r=>{const name=r.querySelector('.nk-recent-name')?.textContent.trim();if(!name)return;
  const username=name.toLowerCase().replace(/\s+/g,'_');if(map.has(username))return;
  map.set(username,{name,username,id:r.dataset.userId||username,usernameOn:1,idOn:0,
   pic:r.querySelector('.nk-recent-ava img')?.src||null,blocked:r.dataset.blocked==='true'})});
 chatBox.querySelectorAll('.chat-item:not(.hide-group)').forEach(i=>{const name=i.querySelector('.chat-name')?.textContent.trim();
  const username=(i.dataset.username||'').toLowerCase();if(!name||!username||map.has(username))return;
  map.set(username,{name,username,id:i.dataset.userId||username,usernameOn:1,idOn:0,
   pic:i.querySelector('.chat-avatar img')?.src||null,blocked:i.dataset.blocked==='true'||i.classList.contains('blocked-item')})});
 return[...map.values()]}
// popup center + buttons fix
function showPopup(title,desc,mode=''){
 if(!popup){toast(title+': '+desc);return}
 document.body.appendChild(popup);
 if(popTitle)popTitle.textContent=title;if(popDesc)popDesc.textContent=desc;
 popup.dataset.mode=mode;popup.hidden=false;
 popup.classList.remove('hidden');popup.classList.add('show','nk-popup-front','nk-popup-center');
 popup.style.cssText='position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;visibility:visible;opacity:1;pointer-events:auto';
 const card=popup.firstElementChild;
 if(card)card.style.cssText+=';position:relative;top:auto;left:auto;right:auto;bottom:auto;margin:auto;transform:none;align-self:center;justify-self:center';
 const confirmBtn=$('#nkPopupBtn,[data-popup-btn],[data-confirm-unblock]');
 const cancelBtn=$('#nkPopupCancelBtn,[data-popup-cancel]');
 if(mode==='unblock'){
  if(confirmBtn){confirmBtn.hidden=false;confirmBtn.style.display='';confirmBtn.textContent='Unblock'}
  if(cancelBtn){cancelBtn.hidden=false;cancelBtn.style.display='';cancelBtn.textContent='Cancel'}
 }else{
  // ID error etc: only Cancel, no Unblock
  if(confirmBtn){confirmBtn.hidden=true;confirmBtn.style.display='none'}
  if(cancelBtn){cancelBtn.hidden=false;cancelBtn.style.display='';cancelBtn.textContent='Cancel'}
 }
 icons()}
function hidePopup(){if(!popup)return;popup.hidden=true;popup.classList.add('hidden');
 popup.classList.remove('show','nk-popup-front','nk-popup-center');popup.style.display='none';popup.dataset.mode=''}
function blockedPopup(user,row){pendingBlocked={...user,row};
 showPopup('Blocked profile',`You blocked ${user.name}. Unblock to start chat.`,'unblock')}
// small loading
function spinner(btn,on){if(!btn)return;let s=btn.parentElement.querySelector('.nk-mini-loading');
 if(on&&!s){s=document.createElement('span');s.className='nk-mini-loading';
  s.style.cssText='display:block;width:14px;height:14px;margin:6px auto 0;border:2px solid rgba(255,255,255,.25);border-top-color:#fff;border-radius:50%;animation:nkSpin .7s linear infinite';
  btn.insertAdjacentElement('afterend',s);
  if(!$('#nkSpinStyle')){const st=document.createElement('style');st.id='nkSpinStyle';
   st.textContent='@keyframes nkSpin{to{transform:rotate(360deg)}}';document.head.appendChild(st)}}
 if(s)s.style.display=on?'block':'none';btn.disabled=on;btn.style.opacity=on?'.65':''}
function continueBtn(){return $('#nkNewIdConfirmBtn')||[...(newId?.querySelectorAll('button')||[])]
 .find(b=>/continue|konnekt|next/i.test(b.textContent))}
// sidebar
function sidebar(open){if(!list)return;
 list.classList.toggle('mobile-hide',open&&mobile());list.classList.toggle('nk-newchat-hide',open&&mobile());
 overlay.classList.toggle('mobile-full',open&&mobile());overlay.classList.toggle('desktop-side',open&&!mobile())}
addEventListener('resize',()=>overlay.classList.contains('show')&&sidebar(true));
// search
const recents=()=>$('#nkRecentsList');
const searchInput=()=>$('#nkMainSearchInput')||overlay.querySelector('input');
function resultsBox(){let b=$('#nkMainSearchResults');if(b)return b;
 b=document.createElement('div');b.id='nkMainSearchResults';b.className='nk-recents-list';
 (overlay.querySelector('.nk-plus-scroll-area')||overlay).prepend(b);return b}
function hideResults(){const b=$('#nkMainSearchResults');if(b){b.hidden=true;b.classList.add('hidden');b.innerHTML=''}results=[]}
function renderResults(users){const box=resultsBox();results=users;box.hidden=false;box.classList.remove('hidden');
 box.innerHTML='<p class="nk-recents-title">People you may know</p>'+(users.length?'':'<p class="nk-recents-empty">No user found</p>');
 users.forEach((u,i)=>{const row=document.createElement('button');row.type='button';
  row.className='nk-recent-row nk-search-row';row.dataset.searchIdx=i;
  row.innerHTML=`<span class="nk-recent-ava"></span><span class="nk-recent-name-wrap">
   <span class="nk-recent-name">${u.name}</span><span class="nk-recent-username">@${u.username}</span></span>
   <span class="nk-recent-blocked" ${u.blocked||u.idOn?'':'hidden'}>${u.blocked?'Blocked':u.idOn?'Requires ID':''}</span>`;
  avatar(row.querySelector('.nk-recent-ava'),u);box.appendChild(row)});icons()}
function onSearch(v){const q=v.trim(),r=recents();
 if(!q||q==='@'){hideResults();if(r){r.hidden=false;r.classList.remove('hidden');
  r.querySelectorAll('.nk-recent-row').forEach(x=>x.style.display='')}return}
 if(!q.startsWith('@')){hideResults();if(r){r.hidden=false;r.classList.remove('hidden');
  r.querySelectorAll('.nk-recent-row').forEach(x=>x.style.display=
   x.querySelector('.nk-recent-name')?.textContent.toLowerCase().includes(q.toLowerCase())?'':'none')}return}
 clearTimeout(searchTimer);searchTimer=setTimeout(()=>{
  if(r){r.hidden=true;r.classList.add('hidden')}
  renderResults(allUsers().filter(u=>u.usernameOn&&u.username.startsWith(q.slice(1).toLowerCase())))},60)}
// open close
function openNewChat(){if(searchInput())searchInput().value='';hideResults();hidePopup();
 const r=recents();if(r){r.hidden=false;r.classList.remove('hidden')}syncRecents();
 show(overlay);sidebar(true);lock();setTimeout(()=>searchInput()?.focus(),80)}
function closeAll(){[overlay,newId,profile].forEach(hide);hidePopup();hideResults();sidebar(false);unlock();
 submitting=false;spinner(continueBtn(),false)}
window.openNewChat=openNewChat;window.closeNewChat=closeAll;
// chat create/open
function createItem(u){let item=chatBox.querySelector(`.chat-item[data-chat="${u.username}"]`)
  ||chatBox.querySelector(`.chat-item[data-user-id="${u.id}"]`);
 if(item){avatar(item.querySelector('.chat-avatar'),u);return item}
 const tpl=chatBox.querySelector('.chat-item:not(.hide-group)')||window.__nkChatTemplate;if(!tpl)return null;
 item=tpl.cloneNode(true);item.hidden=false;item.style.display='';
 item.classList.remove('active','unread','blocked-item','hide-group','hidden-by-search','hidden-by-tab');
 Object.assign(item.dataset,{type:'chat',chat:u.username,userId:u.id,username:u.username,blocked:'false'});
 avatar(item.querySelector('.chat-avatar'),u);
 if(item.querySelector('.chat-name'))item.querySelector('.chat-name').textContent=u.name;
 if(item.querySelector('.chat-date'))item.querySelector('.chat-date').textContent='now';
 const last=item.querySelector('.chat-last-message');if(last)last.textContent='Say hi 👋';
 item.querySelector('.chat-unread')?.remove();chatBox.prepend(item);return item}
function openItem(item,u){if(!item)return;
 avatar($('#chatHeaderAvatar')||$('.chat-header-avatar'),u);
 if(window.openChat)return openChat(item);
 list?.classList.add('mobile-hide');$('.chat-right-wrap')?.classList.add('open');
 document.body.classList.add('chat-open');
 if($('#chatHeaderName'))$('#chatHeaderName').textContent=item.querySelector('.chat-name')?.textContent||''}
function startChat(u){
 try{localStorage.removeItem('konnekt_chats_deleted_at');localStorage.removeItem('konnekt_chats_cleared_at')}catch(e){}
 const item=createItem(u);if(!item)return toast('Could not create chat');
 window.nkMarkHasChats&&nkMarkHasChats();
 closeAll();openItem(item,u)}
window.nkStartNewChat=(name,id,username)=>startChat({name,id,username:username||name.toLowerCase().replace(/\s+/g,'_')});
// new id
function showFound(u){const wrap=$('#nkFoundWrap');if(wrap){wrap.hidden=false;wrap.classList.remove('hidden');wrap.classList.add('show')}
 if($('#nkFoundName'))$('#nkFoundName').textContent=u.name;
 if($('#nkFoundUsername'))$('#nkFoundUsername').textContent='@'+u.username;
 avatar($('#nkProfileBigCircle'),u);
 const tag=$('#nkFoundRequiresId');if(tag){tag.hidden=!u.idOn;tag.textContent=u.idOn?'Requires ID':''}}
function openNewId(u){selectedUser=u||null;pendingUser=u||null;
 if(u)showFound(u);else{const w=$('#nkFoundWrap');if(w){w.hidden=true;w.classList.add('hidden')}}
 const inp=$('#nkNewIdInput');if(inp)inp.value='';
 hide(overlay);hide(profile);hideResults();show(newId);
 newId?.classList.toggle('mobile-full',mobile());newId?.classList.toggle('desktop-side',!mobile());
 lock();setTimeout(()=>inp?.focus(),80)}
window.nkOpenNewIdForUser=openNewId;
async function submitId(){if(submitting)return;
 const inp=$('#nkNewIdInput'),id=(inp?.value||'').trim(),btn=continueBtn();
 if(!id)return showPopup('Please enter ID','Please enter 6 digit ID to continue.','new-id-error');
 if(!/^\d{6}$/.test(id))return showPopup('Invalid ID','ID must be 6 numbers only.','new-id-error');
 submitting=true;spinner(btn,true);
 await new Promise(r=>setTimeout(r,250));
 const found=allUsers().find(u=>String(u.id)===id);
 submitting=false;spinner(btn,false);
 if(!found)return showPopup('Invalid ID','User does not exist. Check ID and try again.','new-id-error');
 if(selectedUser&&found.username!==selectedUser.username)
  return showPopup('Invalid ID','Wrong ID for @'+selectedUser.username,'new-id-error');
 if(found.blocked)return blockedPopup(found);
 pendingUser=found;startChat(found)}
window.nkSubmitNewId=submitId;
// recents
function syncRecents(){$$('#nkRecentsList .nk-recent-row').forEach(row=>{
 const item=row.dataset.userId?chatBox.querySelector(`.chat-item[data-user-id="${row.dataset.userId}"]`):null;
 if(item){const b=item.dataset.blocked==='true'||item.classList.contains('blocked-item');
  row.dataset.blocked=b;row.classList.toggle('blocked-row',b);
  const tag=row.querySelector('.nk-recent-blocked');if(tag){tag.hidden=!b;tag.textContent=b?'Blocked':''}}})}
function recentClick(row){const name=row.querySelector('.nk-recent-name')?.textContent.trim();if(!name)return;
 const u=allUsers().find(x=>x.name===name)||{name,username:name.toLowerCase().replace(/\s+/g,'_'),id:row.dataset.userId};
 if(row.dataset.blocked==='true'||row.classList.contains('blocked-row')||u.blocked)return blockedPopup(u,row);
 if(u.idOn&&u.usernameOn)return openNewId(u);startChat(u)}
// clicks
document.addEventListener('click',e=>{const t=e.target;
 const searchRow=t.closest('[data-search-idx]');
 if(searchRow&&overlay.contains(searchRow)){e.preventDefault();e.stopPropagation();
  const u=results[+searchRow.dataset.searchIdx];if(!u)return;
  if(u.blocked)return blockedPopup(u,searchRow);
  hideResults();u.idOn?openNewId(u):startChat(u);return}
 const recent=t.closest('#nkRecentsList .nk-recent-row');
 if(recent){e.preventDefault();e.stopPropagation();recentClick(recent);return}
 if(t.closest('#openNewChatBtn,[data-open-new-chat],#emptyStartChatBtn,#emptyStartChatBtnMobile')){
  e.preventDefault();openNewChat();return}
 if(t.closest('#nkNewChatClose,#nkNewChatBackDesktop,[data-close-new-chat]')){
  hide(overlay);hidePopup();hideResults();sidebar(false);unlock();return}
 if(t.closest('#nkNewIdRow,[data-open-new-id]')){e.preventDefault();openNewId(null);return}
 if(t.closest('#nkNewIdBack,[data-close-new-id],#nkUserProfileBack')){
  hide(newId);hide(profile);show(overlay);return}
 if(t.closest('#nkUserProfileClose')){closeAll();return}
 if(t.closest('#nkNewIdConfirmBtn,[data-submit-new-id]')||
   (newId?.contains(t)&&t.closest('button')&&/^(continue|konnekt|next)$/i.test(t.closest('button').textContent.trim()))){
  e.preventDefault();e.stopPropagation();submitId();return}
 if(t.closest('#nkPopupBtn,[data-popup-btn],[data-confirm-unblock]')){
  if(popup?.dataset.mode!=='unblock'){hidePopup();return}
  hidePopup();if(pendingBlocked){const u=pendingBlocked;pendingBlocked=null;
   if(u.row){u.row.dataset.blocked='false';u.row.classList.remove('blocked-row')}
   const item=chatBox.querySelector(`.chat-item[data-user-id="${u.id}"]`);
   if(item){item.dataset.blocked='false';item.classList.remove('blocked-item')}
   syncRecents();startChat(u)}return}
 if(t.closest('#nkPopupCancelBtn,[data-popup-cancel]')){hidePopup();pendingBlocked=null;return}
 if(t.closest('#nkNewGroupRow'))e.preventDefault();
});
// inputs
document.addEventListener('input',e=>{const t=e.target;if(t.tagName!=='INPUT')return;
 if(t.id==='nkNewIdInput'){t.value=t.value.replace(/\D/g,'').slice(0,6);return}
 if(overlay.contains(t))onSearch(t.value)});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;
 if(newId?.contains(e.target)){e.preventDefault();submitId()}
 else if(overlay.contains(e.target)&&results.length===1){e.preventDefault();
  const u=results[0];u.blocked?blockedPopup(u):u.idOn?openNewId(u):startChat(u)}});
// backdrop
[overlay,newId,profile].forEach(el=>el?.addEventListener('click',e=>{
 if(e.target!==el)return;hide(el);el===overlay?(sidebar(false),unlock()):show(overlay)}));
popup?.addEventListener('click',e=>{if(e.target===popup)hidePopup()});
[overlay,newId,profile].forEach(hide);hidePopup();icons();
console.log('NK NEW CHAT POPUP CENTER FIXED');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',nkNewChatInit);
else nkNewChatInit();
})();6