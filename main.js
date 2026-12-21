// KONNEKT MAIN JS FULL CLEAN3
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const chatLoadList=$('#chatLoadList'),chatRightWrap=$('#chatRightWrap'),chatBg=$('#chatBackground'),chatContainer=$('#chatContainer'),chatMessages=$('#chatMessages'),chatEmptyState=$('#chatEmptyState'),chatEmptyMobile=$('#chatEmptyStateMobile'),searchInput=$('#searchChatInput'),titleEl=$('#chatListTitle'),midChatsText=$('#midChatsText'),backBtn=$('#closeChatBtn'),tabs=$$('.tab-btn'),msgInput=$('#msgInput'),micBtn=$('#micSendBtn'),chatInputBar=$('#chatInputBar'),floatingDate=$('#floatingDate'),scrollBtn=$('#scrollDownBtn'),replyPreview=$('#replyPreview'),poppedContainer=$('#poppedMessageContainer'),poppedClone=$('#poppedClone'),focusOverlay=$('#messageFocusOverlay'),emojiReactBar=$('#emojiReactBar'),emojiPickerPanel=$('#emojiPickerPanel'),emojiPickerGrid=$('#emojiPickerGrid'),reactionPopup=$('#reactionActionPopup'),deleteBar=$('#deleteActionBar'),selectedPill=$('#selectedPill'),selectedCount=$('#selectedCount'),headerCancelBtn=$('#headerCancelBtn'),toastEl=$('#toast'),iosNotify=$('#iosNotifyPreview'),moodFloat=$('#moodFloat'),stickerPanel=$('#stickerBorderPanel');
const IMG='konnekt-10-img.png',avatarGradients=["linear-gradient(135deg,#FF6B6B,#EE5A24)","linear-gradient(135deg,#70A1FF,#1E90FF)","linear-gradient(135deg,#7BED9F,#2ED573)","linear-gradient(135deg,#FFA502,#FF7F50)","linear-gradient(135deg,#A29BFE,#6C5CE7)","linear-gradient(135deg,#7ED6DF,#0984E3)","linear-gradient(135deg,#FD79A8,#E84393)","linear-gradient(135deg,#55EFC4,#00B894)"];
let currentChat=null,selectedIds=new Set(),currentHoldRow=null,currentReactionRow=null,longPressTimer=null,isHolding=false,floatingTimeout=null,moodTimer=null,moodHideTimer=null,moodIndex=0,moodCardOpen=false,hasSeenList=false,currentContactName='Faith Mike',currentContactHandle='@fath_mike',pendingReply=null,lastValidInput='',stickerJustOpenedAt=0,deleteTargetRows=[];
try{hasSeenList=localStorage.getItem('konnekt_has_chats')==='1'}catch(e){}
// helpers
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function refreshIcons(){window.lucide&&lucide.createIcons()}
function showToast(t){if(!toastEl)return;const s=toastEl.querySelector('span');if(s)s.textContent=t;toastEl.classList.add('show');setTimeout(()=>toastEl.classList.remove('show'),2200)}
function isMobile(){return innerWidth<=768}
function nkShow(el){if(el){el.hidden=false;el.classList.remove('hidden');el.classList.add('show')}}
function nkHide(el){if(el){el.hidden=true;el.classList.add('hidden');el.classList.remove('show')}}
function nkHideAllInfo(){$$('#contactInfoBg,#editContactBg,#fullPicPreview').forEach(nkHide)}
function nkShowPopup(id){const el=$(id);if(el){exitSelectMode();nkShow(el);refreshIcons()}}
function nkHidePopup(id){nkHide($(id))}
function nkHideAllPopups(){$$('.nk-popup-overlay').forEach(el=>{if(!el.classList.contains('hide-group'))nkHide(el)})}
function nkIsGroupItem(i){return i?.dataset.type==='group'||i?.classList.contains('hide-group')}
function nkCurrentHandle(){const i=$('.chat-item.active');if(i?.dataset.username)return'@'+i.dataset.username;const n=$('#contactUsername')?.textContent?.trim();return n?(n.startsWith('@')?n:'@'+n.replace(/\s+/g,'_').toLowerCase()):currentContactHandle}
function nkCurrentName(){return $('#chatHeaderName')?.textContent||currentContactName}
function nkAvatarFromItem(item){if(!item)return{hasImage:false,src:'',initials:'JD',bg:'#2a2a2a',name:'User'};const av=item.querySelector('.chat-avatar'),name=item.querySelector('.chat-name')?.textContent||item.dataset.name||'User',p=name.trim().split(/\s+/),img=av?.querySelector('img');return{hasImage:!!(av?.classList.contains('has-image')&&img?.src),src:img?.src||'',initials:(p.length===1?p[0][0]:p[0][0]+p.at(-1)[0]).toUpperCase().slice(0,2),bg:av?.style.background||'#2a2a2a',name}}
function nkApplyAvatarTo(el,d){if(!el)return;el.style.setProperty('--ava-bg',d.bg);el.style.background=d.bg;el.classList.toggle('has-image',d.hasImage);let img=el.querySelector('img');if(d.hasImage){if(!img){img=document.createElement('img');el.appendChild(img)}img.src=d.src;img.style.display='block'}else if(img)img.style.display='none';const sp=el.querySelector('.avatar-initials,.contact-round-initials,.profile-text');if(sp)sp.textContent=d.initials}
const nkIsMediaRow=r=>!!r?.querySelector('.image-bubble,.video-bubble'),nkIsStickerRow=r=>!!r?.querySelector('.sticker-bubble'),nkIsVoiceRow=r=>!!r?.querySelector('.voice-bubble'),nkIsTextRow=r=>!nkIsMediaRow(r)&&!nkIsStickerRow(r)&&!nkIsVoiceRow(r),nkCanCopyRow=nkIsTextRow;
// view media
function nkOpenMediaPreview(row){const img=row.querySelector('.image-bubble img,.img-wrap img'),vid=row.querySelector('.video-bubble video,.video-wrap video'),ov=$('#imagePreviewOverlay');if(img&&ov){ov.classList.remove('sending');ov.classList.add('viewing');const pi=$('#previewImage'),pv=$('#previewVideo');if(pi){pi.src=img.src;pi.style.display='block'}if(pv){pv.pause?.();pv.style.display='none'}nkShow(ov);return}if(vid){const o=$('#videoFullOverlay'),pv=$('#videoFullPlayer');if(o&&pv){pv.src=vid.src;nkShow(o)}}}
function closeImagePreview(){const o=$('#imagePreviewOverlay');if(o){o.classList.remove('show','sending','viewing');o.hidden=true;$('#previewVideo')?.pause?.()}}
$('#imagePreviewOverlay')?.addEventListener('click',e=>{if(e.currentTarget.classList.contains('viewing')&&!e.target.closest('button,input'))closeImagePreview()});
async function nkSaveMedia(row){const src=row.querySelector('.image-bubble img,.img-wrap img')?.src||row.querySelector('video')?.src;if(!src)return showToast('Nothing to save');try{const b=await(await fetch(src)).blob(),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='konnekt-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}catch(e){const a=document.createElement('a');a.href=src;a.download='konnekt-'+Date.now();a.click()}showToast('Saved to gallery')}
function nkIsFavSticker(r){try{return!!localStorage.getItem('konnekt_fav_'+r.dataset.messageId)}catch(e){return false}}
function nkToggleFavSticker(r){const k='konnekt_fav_'+r.dataset.messageId,w=nkIsFavSticker(r);try{w?localStorage.removeItem(k):localStorage.setItem(k,r.querySelector('.bubble')?.outerHTML||'')}catch(e){}return!w}
Object.assign(window,{nkIsMediaRow,nkIsStickerRow,nkIsVoiceRow,nkCanCopyRow,nkOpenMediaPreview,nkSaveMedia,nkAvatarFromItem,nkApplyAvatarTo,showToast,isMobile,nkShowPopup,nkHidePopup,closeImagePreview});
function setIcon(b,n){if(b){b.innerHTML=`<i data-lucide="${n}"></i>`;refreshIcons()}}
document.addEventListener('copy',e=>{const r=e.target.closest?.('.msg-row');if(r&&!nkCanCopyRow(r)){e.preventDefault();showToast('You cannot copy image / sticker / voice')}},true);
// draft
let drafts={};try{drafts=JSON.parse(localStorage.getItem('konnekt_drafts')||'{}')}catch(e){}
function saveDrafts(){try{localStorage.setItem('konnekt_drafts',JSON.stringify(drafts))}catch(e){}}
function updateDraftInList(id){const i=$(`.chat-item[data-chat="${id}"]`);if(!i||nkIsGroupItem(i))return;const l=i.querySelector('.chat-last-message');if(!l)return;const d=drafts[id];i.classList.toggle('has-draft',!!d);l.classList.toggle('is-draft',!!d);if(d)l.textContent='Draft: '+(d.length>40?d.slice(0,40)+'...':d)}
function saveCurrentDraft(){if(!currentChat)return;const v=msgInput?.value||'';v.trim()?drafts[currentChat]=v:delete drafts[currentChat];saveDrafts();updateDraftInList(currentChat)}
function restoreDraft(id){const d=drafts[id]||'';if(msgInput){msgInput.value=d;lastValidInput=d;msgInput.classList.toggle('has-draft',!!d.trim());autoGrow()}}
function clearDraft(id){delete drafts[id];saveDrafts();updateDraftInList(id)}
Object.keys(drafts).forEach(updateDraftInList);Object.assign(window,{saveCurrentDraft,clearDraft,restoreDraft});
// avatar list search
$$('.chat-avatar').forEach(el=>{if(el.classList.contains('has-image'))return;const name=(el.dataset.name||el.closest('.chat-item')?.querySelector('.chat-name')?.textContent||'User').trim(),p=name.split(/\s+/);let s=el.querySelector('.avatar-initials');if(!s){s=document.createElement('span');s.className='avatar-initials';el.appendChild(s)}s.textContent=(p.length===1?p[0][0]:p[0][0]+p.at(-1)[0]).toUpperCase().slice(0,2);let h=0;for(const c of name)h+=c.charCodeAt(0);el.style.background=avatarGradients[h%8];el.style.setProperty('--ava-bg',avatarGradients[h%8])});
function applyTopBar(){if(midChatsText)midChatsText.style.display=isMobile()?'flex':'none'}
addEventListener('resize',applyTopBar);applyTopBar();
chatContainer?.addEventListener('scroll',()=>{const sc=chatContainer.scrollTop>40;chatLoadList?.classList.toggle('scrolled',sc);document.body.classList.toggle('chat-list-scrolled',sc)},{passive:true});
function applyEmptyState(){const f=!hasSeenList;chatEmptyMobile?.classList.toggle('show',f&&isMobile());if(chatContainer)chatContainer.style.display=f&&isMobile()?'none':'flex';chatLoadList?.classList.toggle('is-empty-mobile',f&&isMobile())}
applyEmptyState();
function applyFilters(){const q=(searchInput?.value||'').toLowerCase().trim(),a=$('.tab-btn.active')?.dataset.tab||'all';$$('.chat-item',chatContainer).forEach(i=>{if(nkIsGroupItem(i))return;i.classList.toggle('hidden-by-search',!!q&&!(i.querySelector('.chat-name')?.textContent.toLowerCase().includes(q)||(i.dataset.username||'').toLowerCase().includes(q)));i.classList.toggle('hidden-by-tab',!(a==='all'||a==='chats'))});if(titleEl)titleEl.textContent=a==='chats'?'Chats':'All Chats'}
searchInput?.addEventListener('input',applyFilters);tabs.forEach(b=>b.addEventListener('click',()=>{if(['groups','random'].includes(b.dataset.tab))return;tabs.forEach(x=>x.classList.remove('active'));b.classList.add('active');applyFilters()}));applyFilters();window.applyFilters=applyFilters;
// open close chat
function openChat(item){if(!item||nkIsGroupItem(item))return;if(currentChat)saveCurrentDraft();currentChat=item.dataset.chat||item.dataset.username||'joshua';try{localStorage.setItem('konnekt_has_chats','1')}catch(e){}hasSeenList=true;applyEmptyState();$$('.chat-item').forEach(i=>i.classList.remove('active'));item.classList.add('active');const name=item.querySelector('.chat-name')?.textContent||'Joshua dayo';currentContactName=name;currentContactHandle='@'+(item.dataset.username||name.replace(/\s+/g,'_').toLowerCase());if($('#chatHeaderName'))$('#chatHeaderName').textContent=name;if($('#chatHeaderStatus'))$('#chatHeaderStatus').textContent='Online';const d=nkAvatarFromItem(item);nkApplyAvatarTo($('.profile-border',chatBg),d);nkApplyAvatarTo($('#contactInfoBg .contact-round-profile'),d);if(chatEmptyState)chatEmptyState.hidden=true;if(chatBg)chatBg.hidden=false;chatRightWrap?.classList.add('open');document.body.classList.add('chat-open');if(isMobile())chatLoadList?.classList.add('mobile-hide');nkHideAllInfo();closeStickerAndEmoji();syncBlockUI();restoreDraft(currentChat);requestAnimationFrame(()=>chatMessages&&(chatMessages.scrollTop=chatMessages.scrollHeight));showTyping();refreshIcons()}
function closeChat(){if(currentChat)saveCurrentDraft();document.body.classList.remove('chat-open');chatRightWrap?.classList.remove('open');if(isMobile())chatLoadList?.classList.remove('mobile-hide');else{if(chatBg)chatBg.hidden=true;if(chatEmptyState)chatEmptyState.hidden=false}exitSelectMode();closeStickerAndEmoji();nkHideAllInfo();nkHideAllPopups()}
window.openChat=openChat;window.closeChat=closeChat;backBtn?.addEventListener('click',closeChat);
chatContainer?.addEventListener('click',e=>{const i=e.target.closest('.chat-item');if(i&&!nkIsGroupItem(i))openChat(i)});
function syncBlockUI(){const i=$('.chat-item.active'),b=!!(i?.dataset.blocked==='true'||i?.classList.contains('blocked-item'));chatBg?.classList.toggle('is-blocked',b);if($('#blockedTakeover'))$('#blockedTakeover').hidden=!b;if(chatInputBar)chatInputBar.style.display=b?'none':'flex';if($('#blockedName'))$('#blockedName').textContent=nkCurrentName();if($('#contactBlockedActions'))$('#contactBlockedActions').hidden=!b}
window.syncBlockUI=syncBlockUI;
iosNotify?.addEventListener('click',()=>{const i=$(`.chat-item[data-chat="${iosNotify.dataset.notifyUser||'alex'}"]`)||$$('.chat-item:not(.hide-group)')[1];if(i)openChat(i);setTimeout(()=>msgInput?.focus(),250)});
// mood
const moodStates=[{state:'playing',title:'Asiwaju',artist:'Ruger',sub:'Playing now • Spotify'},{state:'recent',title:'Chilling',artist:'Last vibe',sub:'Played 2 hours ago'},{state:'typed',title:'',artist:'',sub:''}];
function renderMood(i){$$('.mood-pill-mini',moodFloat).forEach((p,idx)=>{p.classList.toggle('active',idx===i);p.classList.toggle('playing',idx===i&&moodStates[i].state==='playing');p.classList.toggle('waving',idx===i&&moodStates[i].state==='playing');p.style.display=idx===i?'flex':'none'});moodFloat?.classList.toggle('is-playing',moodStates[i].state==='playing');if($('#moodCardTitle'))$('#moodCardTitle').textContent=moodStates[i].title;if($('#moodCardArtist'))$('#moodCardArtist').textContent=moodStates[i].artist;if($('#moodCardTime'))$('#moodCardTime').textContent=moodStates[i].sub;refreshIcons()}
if(moodFloat){renderMood(0);moodTimer=setInterval(()=>{if(moodCardOpen)return;moodIndex++;if(moodIndex>=3){moodFloat.style.opacity='0';moodHideTimer=setTimeout(()=>{moodIndex=0;moodFloat.style.opacity='1';renderMood(0)},1000);moodIndex=2}else renderMood(moodIndex)},3000)}
moodFloat?.addEventListener('click',e=>{e.stopPropagation();if($('.mood-pill-mini.active',moodFloat)?.dataset.state==='typed')return;moodCardOpen=!moodFloat.classList.contains('open');moodFloat.classList.toggle('open',moodCardOpen);if(moodCardOpen)setTimeout(()=>{moodFloat.classList.remove('open');moodCardOpen=false},3000)});
document.addEventListener('click',e=>{if(moodFloat&&!moodFloat.contains(e.target)){moodFloat.classList.remove('open');moodCardOpen=false}});
// input
function autoGrow(){if(!msgInput)return;msgInput.style.height='auto';const h=Math.min(msgInput.scrollHeight,100);msgInput.style.height=h+'px';msgInput.style.overflowY=msgInput.scrollHeight>100?'auto':'hidden';micBtn?.classList.toggle('sending',!!msgInput.value.trim())}
window.autoGrow=autoGrow;
msgInput?.addEventListener('input',()=>{if(msgInput.value.length>2000){msgInput.value=msgInput.value.slice(0,2000);nkShowPopup('#tooLongPopup')}lastValidInput=msgInput.value;msgInput.classList.toggle('has-draft',!!msgInput.value.trim());saveCurrentDraft();autoGrow()});
msgInput?.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(msgInput.value.trim()){sendTextMessage(msgInput.value.trim());resetInputBar()}}});
window.resetInputBar=()=>{if(msgInput){msgInput.value='';msgInput.style.height='auto'}lastValidInput='';micBtn?.classList.remove('sending');if(currentChat)clearDraft(currentChat)};
$('#draftClearBtn')?.addEventListener('click',()=>resetInputBar());
document.addEventListener('click',e=>{const b=e.target.closest('#tooLongPopup [data-too-long]');if(b){if(b.dataset.tooLong==='cancel'&&msgInput)msgInput.value=lastValidInput;nkHidePopup('#tooLongPopup');autoGrow()}});
function getQuote(){return pendingReply||window.getCurrentReplyData?.()||null}
function clearQuote(){pendingReply=null;window.clearReplyData?.();nkHide(replyPreview)}
function sendTextMessage(text){addMessage(text,'sender',{quote:getQuote()});clearQuote()}
window.sendTextMessage=sendTextMessage;
// add message tick
function quoteHtml(q){return q?`<div class="quoted-reply">${q.thumb?`<img class="quoted-thumb" src="${esc(q.thumb)}">`:''}<div class="quoted-content"><span class="quoted-name">${esc(q.name||'You')}</span><span class="quoted-text">${esc(q.text||'')}</span></div></div>`:''}
function addMessage(text,owner,opts={}){if(!chatMessages)return null;const id='msg'+Date.now()+Math.floor(Math.random()*1000),row=document.createElement('div');row.className=`msg-row ${owner}`;row.dataset.messageId=id;row.dataset.owner=owner;const long=text.length>180;row.innerHTML=`<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble ${owner==='sender'?'sender-bubble':'receiver-bubble'}">${quoteHtml(opts.quote)}<p class="msg-text ${long?'long-text':''}" id="msgText-${id}"></p>${long?`<button class="read-more-btn show" data-target="msgText-${id}">Read More</button>`:''}<span class="msg-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge"></span></div>`;row.querySelector('.msg-text').textContent=text;const t=$('#typingIndicator');t?chatMessages.insertBefore(row,t):chatMessages.appendChild(row);chatMessages.scrollTop=chatMessages.scrollHeight;bindRow(row);refreshIcons();if(owner==='sender'){setTimeout(()=>setTick(row,'single'),800);setTimeout(()=>setTick(row,'double-grey'),1800);setTimeout(()=>setTick(row,'double-blue'),3200)}return row}
function setTick(row,type){if(!row?.isConnected)return;const m=row.querySelector('.msg-meta');if(!m)return;let i=m.querySelector('.tick-icon');if(!i){i=document.createElement('i');m.appendChild(i)}i.className='tick-icon '+(type==='single'?'single':type==='double-grey'?'grey':'blue');i.setAttribute('data-lucide',type==='single'?'check':'check-check');refreshIcons()}
window.addMessage=addMessage;window.setTick=setTick;
// scroll typing readmore
function initFloating(){if(!chatMessages)return;chatMessages.addEventListener('scroll',()=>{let cur=null;$$('.date-sep',chatMessages).forEach(s=>{if(s.getBoundingClientRect().top<=chatMessages.getBoundingClientRect().top+100)cur=s.dataset.date});if(cur&&floatingDate){floatingDate.textContent=cur;floatingDate.classList.add('show');clearTimeout(floatingTimeout);floatingTimeout=setTimeout(()=>floatingDate.classList.remove('show'),1500)}const near=chatMessages.scrollHeight-chatMessages.scrollTop-chatMessages.clientHeight<120;if(scrollBtn){scrollBtn.hidden=near;scrollBtn.classList.toggle('show',!near)}},{passive:true})}
initFloating();scrollBtn?.addEventListener('click',()=>chatMessages&&(chatMessages.scrollTop=chatMessages.scrollHeight));
window.showTyping=()=>{const o=$('#typingIndicator');if(o){o.classList.add('show');o.style.display='flex'}};window.hideTyping=()=>{const o=$('#typingIndicator');if(o)o.style.display='none'};setTimeout(showTyping,300);
document.addEventListener('click',e=>{const b=e.target.closest('.read-more-btn');if(!b)return;const t=document.getElementById(b.id==='contactAboutReadMore'?'contactAboutText':b.dataset.target);if(t)b.textContent=t.classList.toggle('expanded')?'Read Less':'Read More'});
// hold pill
function positionPill(row){if(!poppedContainer)return;const media=nkIsMediaRow(row),sticker=nkIsStickerRow(row),text=nkIsTextRow(row);poppedContainer.classList.toggle('long-msg',(row.querySelector('p')?.innerText||'').length>80||row.offsetHeight>130);const c=$('[data-action="copy"]',poppedContainer),s=$('[data-action="save"]',poppedContainer),f=$('[data-action="favorite"]',poppedContainer);if(c){c.hidden=!text;c.style.display=text?'flex':'none'}if(s){s.hidden=!media;s.style.display=media?'flex':'none'}if(f){f.hidden=!sticker;f.style.display=sticker?'flex':'none';if(sticker)(f.querySelector('span')||f).textContent=nkIsFavSticker(row)?'Remove Sticker from Favorites':'Add Sticker to Favorites'}}
function openHold(row){if(!row||row.classList.contains('no-actions')||row.classList.contains('call-row')||row.classList.contains('deleted-row'))return;currentHoldRow=row;window.nkCurrentHoldRow=row;positionPill(row);if(poppedClone)poppedClone.innerHTML=row.querySelector('.bubble')?.outerHTML||'';emojiReactBar?.classList.add('show');poppedContainer?.classList.add('active');focusOverlay?.classList.add('active');chatBg?.classList.add('focus-mode');refreshIcons()}
function closeHold(){poppedContainer?.classList.remove('active');focusOverlay?.classList.remove('active');chatBg?.classList.remove('focus-mode');emojiReactBar?.classList.remove('show');emojiPickerPanel?.classList.remove('show');currentHoldRow=null;window.nkCurrentHoldRow=null}
window.openHold=openHold;window.closeHold=closeHold;window.nkCloseHoldPill=closeHold;focusOverlay?.addEventListener('click',closeHold);
function bindRow(row){if(!row||row.dataset.bound)return;row.dataset.bound='1';row.addEventListener('click',e=>{if(e.target.closest('.msg-reaction-badge,button,a'))return;if(chatBg?.classList.contains('select-mode'))return toggleSelect(row);if(nkIsMediaRow(row))return nkOpenMediaPreview(row);if(!isMobile())openHold(row)});row.addEventListener('contextmenu',e=>{e.preventDefault();openHold(row)});row.addEventListener('touchstart',()=>{isHolding=true;longPressTimer=setTimeout(()=>isHolding&&openHold(row),480)},{passive:true});['touchend','touchmove','touchcancel'].forEach(ev=>row.addEventListener(ev,()=>{isHolding=false;clearTimeout(longPressTimer)},{passive:true}));row.querySelector('.msg-reaction-badge')?.addEventListener('click',e=>{e.stopPropagation();currentReactionRow=row;window.nkCurrentReactionRow=row;reactionPopup?.classList.add('show')})}
$$('.msg-row').forEach(bindRow);window.bindRow=bindRow;window.positionPillSmart=positionPill;
// reaction emoji
const EMOJIS=['❤️','😂','😮','😢','🙏','🔥','👍','👎','😍','😡','🥺','👏','💯','😅','🤔','🎉','😭','🙌','😇','🤣','😘','😴','👀','💔','✨','🌹','👋','🤝','😎','🫡'];
if(emojiPickerGrid){emojiPickerGrid.innerHTML='';EMOJIS.forEach(em=>{const b=document.createElement('button');b.textContent=em;b.onclick=()=>{setReaction(currentReactionRow||currentHoldRow,em);emojiPickerPanel?.classList.remove('show');closeHold()};emojiPickerGrid.appendChild(b)})}
function setReaction(r,em){const b=r?.querySelector('.msg-reaction-badge');if(b){b.textContent=em;b.classList.add('show');b.dataset.reaction=em}}
function removeReaction(r){const b=r?.querySelector('.msg-reaction-badge');if(b){b.textContent='';b.classList.remove('show');delete b.dataset.reaction}}
window.setReaction=setReaction;window.removeReaction=removeReaction;
$$('.emoji-react-bar button[data-emoji]').forEach(b=>b.onclick=()=>{setReaction(currentHoldRow,b.dataset.emoji);closeHold()});
$('#emojiPlusBtn')?.addEventListener('click',()=>emojiPickerPanel?.classList.add('show'));
$('#emojiStickerBtn')?.addEventListener('click',e=>{e.stopPropagation();stickerJustOpenedAt=Date.now();emojiPickerPanel?.classList.remove('show');const show=!stickerPanel?.classList.contains('show');stickerPanel?.classList.toggle('show',show);chatBg?.classList.toggle('sticker-open',show);if(show){msgInput?.blur();window.renderStickers?.();refreshIcons()}});
$('#emojiPickerClose')?.addEventListener('click',()=>emojiPickerPanel?.classList.remove('show'));
function closeStickerAndEmoji(){stickerPanel?.classList.remove('show');emojiPickerPanel?.classList.remove('show');chatBg?.classList.remove('sticker-open','emoji-open')}
window.closeStickerAndEmoji=closeStickerAndEmoji;
$$('[data-reaction-action]').forEach(b=>b.onclick=()=>{const r=currentReactionRow||window.nkCurrentReactionRow;if(r&&b.dataset.reactionAction==='remove')removeReaction(r);else emojiPickerPanel?.classList.add('show');reactionPopup?.classList.remove('show')});
document.addEventListener('click',e=>{if(reactionPopup&&!reactionPopup.contains(e.target)&&!e.target.closest('.msg-reaction-badge'))reactionPopup.classList.remove('show')});
// action pill
$$('#messageActionPill button').forEach(btn=>btn.addEventListener('click',()=>{const act=btn.dataset.action,row=currentHoldRow;if(!row)return;if(act==='copy'){if(!nkCanCopyRow(row))showToast('You cannot copy image / sticker / voice');else{navigator.clipboard?.writeText(row.querySelector('.msg-text')?.innerText||'');showToast('Copied')}}if(act==='save')nkSaveMedia(row);if(act==='reply'){if(window.triggerSwipeReply)window.triggerSwipeReply(row);else{pendingReply={name:row.classList.contains('sender')?'You':nkCurrentName(),text:row.querySelector('.msg-text,.img-caption-text')?.innerText||'Photo'};if($('#replyPreviewName'))$('#replyPreviewName').textContent=pendingReply.name;if($('#replyPreviewText'))$('#replyPreviewText').textContent=pendingReply.text;nkShow(replyPreview);msgInput?.focus()}}if(act==='react')return emojiPickerPanel?.classList.add('show');if(act==='select'){enterSelectMode();toggleSelect(row)}if(act==='favorite'&&nkIsStickerRow(row)){showToast(nkToggleFavSticker(row)?'Added to Favorites':'Removed from Favorites');window.renderStickers?.()}if(act==='delete'){closeHold();return openDeleteBar([row])}closeHold()}));
$('#replyPreviewClose')?.addEventListener('click',clearQuote);
// select delete
function getSelectedRows(){const r=$$('.msg-row',chatMessages).filter(x=>selectedIds.has(x.dataset.messageId));return r.length?r:$$('.msg-row.selected',chatMessages)}
function enterSelectMode(){chatBg?.classList.add('select-mode','select-mode-active');$$('.msg-row').forEach(r=>r.classList.add('select-mode'));updateSelectedPill()}
function exitSelectMode(){chatBg?.classList.remove('select-mode','select-mode-active');$$('.msg-row').forEach(r=>{r.classList.remove('select-mode','selected');r.querySelector('.select-circle')?.classList.remove('selected')});selectedIds.clear();updateSelectedPill();if(deleteBar)nkHide(deleteBar);deleteTargetRows=[]}
function toggleSelect(row){const sel=row.classList.toggle('selected');row.querySelector('.select-circle')?.classList.toggle('selected',sel);sel?selectedIds.add(row.dataset.messageId):selectedIds.delete(row.dataset.messageId);updateSelectedPill();if(!selectedIds.size)exitSelectMode()}
function updateSelectedPill(){selectedPill?.classList.toggle('show',selectedIds.size>0);if(selectedCount)selectedCount.textContent=selectedIds.size}
headerCancelBtn?.addEventListener('click',exitSelectMode);
document.addEventListener('click',e=>{if(e.target.closest('#selectedPill [data-action="delete"],#selectedPill .delete-btn,[data-open-delete-bar]')){const r=getSelectedRows();r.length?openDeleteBar(r):showToast('Select a message first')}});
Object.assign(window,{enterSelectMode,exitSelectMode,toggleSelect,getSelectedRows});
function openDeleteBar(rows){const list=rows?.length?rows:getSelectedRows();if(!list.length)return showToast('Select a message first');deleteTargetRows=list;const scope=list.every(r=>r.dataset.owner==='sender')?'sender-only':list.every(r=>r.dataset.owner!=='sender')?'receiver-only':'mixed',bar=$('#deleteActionBar');if(!bar)return;bar.dataset.scope=scope;nkShow(bar);const ev=bar.querySelector('[data-delete="everyone"]');if(ev){ev.hidden=scope!=='sender-only';ev.style.display=scope==='sender-only'?'':'none'}refreshIcons()}
window.openDeleteBar=openDeleteBar;
function doDelete(kind){const rows=deleteTargetRows.length?deleteTargetRows:getSelectedRows(),target=kind==='everyone'?rows.filter(r=>r.dataset.owner==='sender'):rows;target.forEach(r=>{const b=r.querySelector('.bubble');if(b){b.innerHTML=`<i data-lucide="trash-2"></i><p>${kind==='everyone'?'This message was deleted':'You deleted this message'}</p>`;b.classList.add('deleted-bubble');r.classList.add('deleted-row')}});showToast(kind==='everyone'?'Deleted for everyone':'Deleted for you');exitSelectMode();refreshIcons()}
window.doDeleteForMe=()=>doDelete('me');window.doDeleteForEveryone=()=>doDelete('everyone');
document.addEventListener('click',e=>{const b=e.target.closest('#deleteActionBar [data-delete],#deleteActionBar [data-close-delete]');if(!b)return;e.preventDefault();b.dataset.delete==='cancel'||b.hasAttribute('data-close-delete')?(nkHide($('#deleteActionBar')),deleteTargetRows=[]):doDelete(b.dataset.delete)});
// plus file
$('#inputPlusBtn')?.addEventListener('click',e=>{e.stopPropagation();$('#plusPillMenu')?.classList.toggle('show')});
document.addEventListener('click',e=>{if(!e.target.closest('#plusPillMenu,#inputPlusBtn'))$('#plusPillMenu')?.classList.remove('show');if(stickerPanel?.classList.contains('show')&&Date.now()-stickerJustOpenedAt>300&&!e.target.closest('#stickerBorderPanel,#emojiStickerBtn,#chatInputBar')){stickerPanel.classList.remove('show');chatBg?.classList.remove('sticker-open')}});
$$('#plusPillMenu [data-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.action;$('#plusPillMenu')?.classList.remove('show');if(a==='camera')$('#cameraInput')?.click();else if(a==='create-sticker')$('#createStickerPage')?.classList.add('show');else $('#galleryInput')?.click()});
$$('[data-close-send-file]').forEach(b=>b.onclick=()=>{const s=$('#sendFileBg');if(s)s.hidden=true});
$$('[data-open-gallery]').forEach(b=>b.onclick=()=>{const s=$('#sendFileBg');if(s)s.hidden=true;$('#galleryInput')?.click()});
$$('[data-open-camera]').forEach(b=>b.onclick=()=>{const s=$('#sendFileBg');if(s)s.hidden=true;$('#cameraInput')?.click()});
$('#stickerPanelClose')?.addEventListener('click',closeStickerAndEmoji);
$('#previewClose')?.addEventListener('click',closeImagePreview);$('#previewCancelText')?.addEventListener('click',closeImagePreview);
$('#videoFullClose')?.addEventListener('click',()=>nkHide($('#videoFullOverlay')));
['createStickerClose','createStickerBack','createCancelBtn'].forEach(id=>document.getElementById(id)?.addEventListener('click',()=>$('#createStickerPage')?.classList.remove('show')));
// add sticker from chat
function closeStickerSelect(){const m=$('#chatStickerSelectMode');if(m){m.hidden=true;m.classList.remove('active','show')}}
window.nkRenderChatStickersSelect=function(){const mode=$('#chatStickerSelectMode');if(!mode)return;if(chatBg&&mode.parentElement!==chatBg)chatBg.appendChild(mode);mode.hidden=false;mode.classList.add('active','show','middle-chat');let grid=mode.querySelector('.chat-sticker-select-grid,.sticker-select-grid');if(!grid){grid=document.createElement('div');grid.className='chat-sticker-select-grid';mode.appendChild(grid)}let bar=mode.querySelector('.chat-sticker-select-bar');if(!bar){bar=document.createElement('div');bar.className='chat-sticker-select-bar';bar.innerHTML='<button data-sticker-select-cancel>Cancel</button><button data-sticker-select-add>Add</button><button data-sticker-select-close><i data-lucide="x"></i></button>';mode.appendChild(bar)}const seen=new Set(),stickers=[];$$('#chatMessages .sticker-bubble img,#chatMessages .sticker-wrap img').forEach(img=>{const src=img.currentSrc||img.src;if(src&&!seen.has(src)){seen.add(src);stickers.push(src)}});grid.innerHTML=stickers.length?'':'<p>No sticker in this chat yet</p>';stickers.forEach(src=>{const item=document.createElement('button');item.className='chat-sticker-select-item';item.dataset.src=src;item.innerHTML=`<img src="${src}"><span class="sticker-select-check"><i data-lucide="check"></i></span>`;item.onclick=()=>item.classList.toggle('selected');grid.appendChild(item)});bar.querySelector('[data-sticker-select-cancel]').onclick=closeStickerSelect;bar.querySelector('[data-sticker-select-close]').onclick=closeStickerSelect;bar.querySelector('[data-sticker-select-add]').onclick=()=>{const selected=$$('.chat-sticker-select-item.selected',mode).map(x=>x.dataset.src);if(!selected.length)return showToast('Select a sticker first');let saved=[];try{saved=JSON.parse(localStorage.getItem('konnekt_my_stickers')||'[]')}catch(e){}selected.forEach(s=>{if(!saved.includes(s))saved.push(s)});try{localStorage.setItem('konnekt_my_stickers',JSON.stringify(saved))}catch(e){}window.nkMyStickers=saved;closeStickerSelect();stickerPanel?.classList.add('show');chatBg?.classList.add('sticker-open');if(window.renderStickers)window.renderStickers();showToast(selected.length+' sticker added');refreshIcons()};refreshIcons()};
$('#stickerAddBox')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();closeStickerAndEmoji();nkRenderChatStickersSelect()});
// gallery media
function handlePickedFile(file){if(!file)return;window.nkPendingPreviewFile=file;const ov=$('#imagePreviewOverlay');if(ov){ov.classList.add('sending');ov.classList.remove('viewing');nkShow(ov)}const img=$('#previewImage'),vid=$('#previewVideo');if(file.type.startsWith('image')){if(img){img.src=URL.createObjectURL(file);img.style.display='block'}if(vid)vid.style.display='none'}else if(file.type.startsWith('video')){if(vid){vid.src=URL.createObjectURL(file);vid.style.display='block'}if(img)img.style.display='none'}}
$('#galleryInput')?.addEventListener('change',e=>{handlePickedFile(e.target.files[0]);e.target.value=''});
$('#cameraInput')?.addEventListener('change',e=>{handlePickedFile(e.target.files[0]);e.target.value=''});
$('#previewSendBtn')?.addEventListener('click',()=>{if(window.nkReactionPreviewHandled)return;const f=window.nkPendingPreviewFile;closeImagePreview();if(f){addMediaMessage(f);window.nkPendingPreviewFile=null}});
const loadingHtml=`<div class="media-loading-overlay"><div class="media-loading-circle"><i data-lucide="download"></i><i data-lucide="rotate-ccw"></i><svg class="media-progress-ring" viewBox="0 0 48 48"><circle class="media-progress-bg" cx="24" cy="24" r="20"></circle><circle class="media-progress-fill" cx="24" cy="24" r="20"></circle></svg><span class="media-loading-percent">0%</span></div></div>`;
function addMediaMessage(file){const id='msgMedia'+Date.now(),isVid=file.type.startsWith('video'),url=URL.createObjectURL(file),caption=$('#captionInput')?.value?.trim()||'',row=document.createElement('div');row.className='msg-row sender';row.dataset.messageId=id;row.dataset.owner='sender';row.innerHTML=`<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble ${isVid?'video-bubble':'image-bubble'} with-caption is-loading">${quoteHtml(getQuote())}<div class="${isVid?'video-wrap':'img-wrap'}">${isVid?`<video src="${url}" playsinline></video><button class="video-play-center"><i data-lucide="play"></i></button>`:`<img src="${url}">`}${loadingHtml}</div>${caption?'<div class="img-caption-wrap"><p class="img-caption-text"></p></div>':''}<span class="msg-meta over-image"><span class="msg-time">${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge"></span></div>`;if(caption)row.querySelector('.img-caption-text').textContent=caption;const t=$('#typingIndicator');t?chatMessages.insertBefore(row,t):chatMessages.appendChild(row);chatMessages.scrollTop=chatMessages.scrollHeight;bindRow(row);refreshIcons();if($('#captionInput'))$('#captionInput').value='';clearQuote();simulateMediaLoading(row.querySelector('.bubble'),()=>{setTimeout(()=>setTick(row,'single'),300);setTimeout(()=>setTick(row,'double-grey'),1200);setTimeout(()=>setTick(row,'double-blue'),2400)});return row}
window.addMediaMessage=addMediaMessage;
// voice
let voiceRecorder=null,voiceChunks=[],voiceStream=null,voiceTimerInt=null,isRecording=false,voiceStart=0,voiceSec=0;
async function startVoice(){if(msgInput?.value.trim()){sendTextMessage(msgInput.value.trim());resetInputBar();return}if(isRecording)return;const ov=$('#voiceRecordingOverlay');ov?.classList.add('show');try{voiceStream=await navigator.mediaDevices.getUserMedia({audio:true});voiceChunks=[];voiceSec=0;voiceStart=Date.now();voiceRecorder=new MediaRecorder(voiceStream);voiceRecorder.ondataavailable=e=>e.data.size&&voiceChunks.push(e.data);voiceRecorder.start(100);isRecording=true;voiceTimerInt=setInterval(()=>{voiceSec=Math.floor((Date.now()-voiceStart)/1000);if($('#voiceTimer'))$('#voiceTimer').textContent=`${Math.floor(voiceSec/60)}:${String(voiceSec%60).padStart(2,'0')}`;$$('#voiceWaveBig span').forEach(s=>s.style.height=8+Math.random()*22+'px')},200)}catch(e){showToast('Mic permission denied');ov?.classList.remove('show')}}
function cleanupVoice(){voiceStream?.getTracks().forEach(t=>t.stop());voiceStream=null;clearInterval(voiceTimerInt)}
function stopVoice(send){const sec=voiceSec,rec=voiceRecorder;$('#voiceRecordingOverlay')?.classList.remove('show');if(!rec||rec.state==='inactive'){cleanupVoice();isRecording=false;return}rec.onstop=()=>{cleanupVoice();isRecording=false;if(send&&sec>=1&&voiceChunks.length)sendVoiceMessage(URL.createObjectURL(new Blob(voiceChunks,{type:rec.mimeType||'audio/webm'})),sec);else if(send)showToast('Hold a little longer');voiceChunks=[];voiceRecorder=null};rec.stop()}
function sendVoiceMessage(url,sec){const row=document.createElement('div');row.className='msg-row sender';row.dataset.messageId='msgVoice'+Date.now();row.dataset.owner='sender';row.innerHTML=`<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble sender-bubble voice-bubble is-loading">${quoteHtml(getQuote())}<div class="voice-play-area"><button class="voice-play-btn" data-playing="0"><i data-lucide="play"></i></button>${loadingHtml}</div><div class="voice-wave">${'<span></span>'.repeat(8)}</div><span class="voice-duration">0:00</span><span class="msg-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge"></span><audio src="${url}"></audio></div>`;chatMessages.appendChild(row);bindRow(row);refreshIcons();clearQuote();simulateMediaLoading(row.querySelector('.bubble'),()=>{row.querySelector('.voice-duration').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;setTick(row,'single')});return row}
window.addVoiceMessage=sendVoiceMessage;micBtn?.addEventListener('click',e=>{e.preventDefault();startVoice()});
$('#voiceCancelBtn')?.addEventListener('click',()=>stopVoice(false));$('#voiceSendBtn')?.addEventListener('click',()=>stopVoice(true));$('#voiceStopBtn')?.addEventListener('click',()=>stopVoice(false));
document.addEventListener('click',e=>{const pb=e.target.closest('.voice-play-btn');if(!pb)return;const audio=pb.closest('.voice-bubble')?.querySelector('audio');if(!audio)return;const playing=pb.dataset.playing==='1';$$('.voice-bubble audio').forEach(a=>a!==audio&&a.pause());if(playing){audio.pause();pb.dataset.playing='0';setIcon(pb,'play')}else{audio.play();pb.dataset.playing='1';setIcon(pb,'pause')}audio.onended=()=>{pb.dataset.playing='0';setIcon(pb,'play')}});
// contact call pic
function openContactOrGroupInfo(){if(!chatBg||chatBg.hidden)return;exitSelectMode();closeHold();if($('#contactUsername'))$('#contactUsername').textContent=nkCurrentName();if($('#contactIdText'))$('#contactIdText').textContent=nkCurrentHandle()+' • ID 234567';const item=$('.chat-item.active');if(item)nkApplyAvatarTo($('#contactInfoBg .contact-round-profile'),nkAvatarFromItem(item));const mood=$('#contactInfoBg .mood-share-border,#contactInfoBg .share-mood-border');if(mood)mood.style.display=mood.textContent.trim()?'':'none';nkShow($('#contactInfoBg'));syncBlockUI();refreshIcons()}
window.openContactOrGroupInfo=openContactOrGroupInfo;
document.addEventListener('click',e=>{if(e.target.closest('.arrow-icon,#headerCancelBtn,[data-action="call"],[data-action="video-call"],.header-actions,#moodFloat,#selectedPill,#contactInfoBg,#editContactBg,#fullPicPreview'))return;const hit=e.target.closest('.profile-border,#chatHeaderName,#chatHeaderStatus,.chat-header-left,.chat-header-info');if(hit?.closest('#chatBackground')&&currentChat){e.preventDefault();openContactOrGroupInfo()}},true);
document.addEventListener('click',e=>{const c=e.target.closest('[data-close-info]');if(c)nkHide(c.closest('#contactInfoBg,#editContactBg,#fullPicPreview'))});
function nkStartCall(){if(window.openFullCall)return openFullCall(nkCurrentName(),nkCurrentHandle());if(window.nkOpenCall)return nkOpenCall(nkCurrentName());const ov=$('.konnekt-call-overlay,#callOverlay');if(ov){ov.hidden=false;ov.classList.remove('hidden','minimized');ov.classList.add('show');document.body.classList.add('call-active')}else showToast('Calling '+nkCurrentName())}
window.nkStartCall=nkStartCall;
document.addEventListener('click',e=>{const b=e.target.closest('[data-contact-action]');if(!b?.closest('#contactInfoBg'))return;if(b.dataset.contactAction==='call')nkStartCall();if(b.dataset.contactAction==='video')openWaitlist();if(b.dataset.contactAction==='chat'){nkHide($('#contactInfoBg'));msgInput?.focus()}});
document.addEventListener('click',e=>{if(e.target.closest('[data-action="call"],#headerCallBtn,.phone-call-btn')){e.preventDefault();nkStartCall()}});
$('#contactEditBtn')?.addEventListener('click',()=>{nkHide($('#contactInfoBg'));nkShow($('#editContactBg'))});
function saveContactEdit(){const full=[$('#editFirstName')?.value?.trim(),$('#editLastName')?.value?.trim()].filter(Boolean).join(' ')||nkCurrentName();if($('#contactUsername'))$('#contactUsername').textContent=full;if($('#chatHeaderName'))$('#chatHeaderName').textContent=full;const n=$('.chat-item.active .chat-name');if(n)n.textContent=full;nkHide($('#editContactBg'));nkShow($('#contactInfoBg'));showToast('Saved')}
$('#editContactSaveBtn')?.addEventListener('click',saveContactEdit);$('#editContactSaveBtnTop')?.addEventListener('click',saveContactEdit);
$('#syncContactToggle')?.addEventListener('click',()=>{const b=$('#syncContactToggle'),on=b.dataset.on==='true';b.dataset.on=on?'false':'true';b.classList.toggle('on',!on);showToast(!on?'Sync on':'Sync off')});
function openFullPic(){const prof=$('#contactInfoBg .contact-round-profile'),img=prof?.querySelector('img');if(!prof?.classList.contains('has-image')||!img?.src||img.style.display==='none')return;const f=$('#fullPicPreview');if(f&&$('#contactInfoBg')&&f.parentElement!==$('#contactInfoBg'))$('#contactInfoBg').appendChild(f);if($('#fullPicImage'))$('#fullPicImage').src=img.src;f?.classList.add('inside-contact');nkShow(f)}
$$('[data-open-full-pic],#contactPicOpen').forEach(b=>b.addEventListener('click',openFullPic));
$('#contactInfoBg .contact-round-profile')?.addEventListener('click',openFullPic);
$('#fullPicClose')?.addEventListener('click',()=>nkHide($('#fullPicPreview')));
// popups block
$$('[data-close-popup]').forEach(b=>b.onclick=()=>nkHide(b.closest('.nk-popup-overlay')));
$$('.nk-popup-overlay').forEach(o=>o.addEventListener('click',e=>e.target===o&&nkHide(o)));
$('#nkPopupBtn')?.addEventListener('click',()=>nkHidePopup('#nkPopupOverlay'));$('#nkPopupCancelBtn')?.addEventListener('click',()=>nkHidePopup('#nkPopupOverlay'));
document.addEventListener('click',e=>{
 if(e.target.closest('[data-confirm-block]')){nkHidePopup('#blockUserPopup');const i=$('.chat-item.active');if(i){i.dataset.blocked='true';i.classList.add('blocked-item')}nkHide($('#contactInfoBg'));syncBlockUI();showToast('Blocked')}
 if(e.target.closest('[data-confirm-unblock]')){nkHidePopup('#unblockPopup');const i=$('.chat-item.active');if(i){i.dataset.blocked='false';i.classList.remove('blocked-item')}syncBlockUI();showToast('Unblocked')}
 if(e.target.closest('[data-confirm-clear]')){nkHidePopup('#clearChatsPopup');$$('.msg-row',chatMessages).forEach(r=>r.remove());nkHide($('#contactInfoBg'))}
 if(e.target.closest('[data-confirm-delete-chat]')){nkHidePopup('#deleteChatPopup');$('.chat-item.active')?.remove();nkHideAllInfo();closeChat()}
});
function openBlockPopup(){const t=$('#blockUserPopup .nk-popup-title');if(t)t.textContent=`Do you want to block ${nkCurrentHandle()}?`;nkShowPopup('#blockUserPopup')}
function openUnblockPopup(){nkShowPopup('#unblockPopup')}
window.openBlockPopup=openBlockPopup;window.openUnblockPopup=openUnblockPopup;
$('#contactBlockBtn')?.addEventListener('click',()=>$('.chat-item.active')?.dataset.blocked==='true'?openUnblockPopup():openBlockPopup());
$('#contactUnblockBtn')?.addEventListener('click',openUnblockPopup);$('#unblockBtn')?.addEventListener('click',openUnblockPopup);
$('#contactClearChatsBtn')?.addEventListener('click',()=>nkShowPopup('#clearChatsPopup'));
$('#contactDeleteBtn')?.addEventListener('click',()=>nkShowPopup('#deleteChatPopup'));$('#blockedDeleteBtn')?.addEventListener('click',()=>nkShowPopup('#deleteChatPopup'));$('#contactDeleteAfterBlockBtn')?.addEventListener('click',()=>nkShowPopup('#deleteChatPopup'));
document.addEventListener('click',e=>{const b=e.target.closest('#contactInfoBg [data-action="clear"],#contactInfoBg [data-action="delete"],#contactInfoBg [data-action="block"]');if(!b)return;if(b.dataset.action==='clear')nkShowPopup('#clearChatsPopup');if(b.dataset.action==='delete')nkShowPopup('#deleteChatPopup');if(b.dataset.action==='block')openBlockPopup()});
// waitlist lock hand
let nkWaitlistJoining=false,nkWaitlistTimers=[];
const nkWaitlistJoined=()=>{try{return localStorage.getItem('konnekt_waitlist_joined')==='1'}catch(e){return false}};
function nkWaitlistEls(){const vw=$('#videoWaitlistOverlay');return{vw,btn:$('#waitlistJoinBtn'),succ:$('#waitlistSuccess'),loader:vw?.querySelector('.konnekt-waitlist-loader'),check:vw?.querySelector('.konnekt-waitlist-check'),reason:$('#waitlistReason')}}
function nkShowWaitlistJoined(){const{btn,succ,loader,check,reason}=nkWaitlistEls();if(loader){loader.classList.add('hidden');loader.style.display='none'}if(check){check.classList.remove('hidden');check.classList.add('show','joined-hand');check.style.display='grid'}if(succ){succ.hidden=false;succ.classList.remove('hidden');succ.classList.add('show')}if(btn){btn.disabled=true;btn.classList.add('joined');btn.style.pointerEvents='none';btn.style.opacity='.55';const l=btn.querySelector('span');if(l)l.textContent='Joined'}if(reason)reason.disabled=true;refreshIcons()}
function nkResetWaitlist(){nkWaitlistTimers.forEach(clearTimeout);nkWaitlistTimers=[];nkWaitlistJoining=false;const{btn,succ,loader,check,reason}=nkWaitlistEls();if(loader){loader.classList.add('hidden');loader.style.display='none'}if(check){check.classList.add('hidden');check.classList.remove('show');check.style.display='none'}if(succ){succ.hidden=true;succ.classList.remove('show')}if(btn){btn.disabled=false;btn.classList.remove('joined','loading');btn.style.pointerEvents='auto';btn.style.opacity=''}if(reason)reason.disabled=false;refreshIcons()}
function openWaitlist(){const{vw}=nkWaitlistEls();if(!vw)return;vw.hidden=false;vw.classList.remove('hidden');vw.classList.add('show');nkWaitlistJoined()?nkShowWaitlistJoined():nkResetWaitlist()}
function closeWaitlist(){const{vw}=nkWaitlistEls();if(!vw)return;nkWaitlistTimers.forEach(clearTimeout);nkWaitlistJoining=false;vw.classList.remove('show');vw.hidden=true}
window.openWaitlist=openWaitlist;window.closeWaitlist=closeWaitlist;
document.addEventListener('click',e=>{if(e.target.closest('#waitlistCloseBtn')||e.target.id==='videoWaitlistOverlay'){e.preventDefault();closeWaitlist();return}if(e.target.closest('[data-action="video-call"],[data-waitlist-video],#contactVideoBtn')){e.preventDefault();openWaitlist()}},true);
document.addEventListener('keydown',e=>e.key==='Escape'&&closeWaitlist());
$('#waitlistReason')?.addEventListener('input',e=>{if($('#waitlistCharCount'))$('#waitlistCharCount').textContent=e.target.value.length});
$('#waitlistJoinBtn')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(nkWaitlistJoined()||nkWaitlistJoining)return;nkWaitlistJoining=true;const{btn,loader,check,succ}=nkWaitlistEls();if(btn){btn.disabled=true;btn.classList.add('loading');btn.style.pointerEvents='none'}if(check)check.style.display='none';if(succ)succ.hidden=true;if(!document.getElementById('nkWaitSpinStyle')){const st=document.createElement('style');st.id='nkWaitSpinStyle';st.textContent='@keyframes konnektWaitSpin{to{transform:rotate(360deg)}}.konnekt-waitlist-loader.rotating svg{animation:konnektWaitSpin .8s linear infinite}';document.head.appendChild(st)}if(loader){loader.classList.remove('hidden');loader.classList.add('show','rotating');loader.style.display='grid'}refreshIcons();showToast('Joining waitlist...');nkWaitlistTimers.push(setTimeout(()=>{try{localStorage.setItem('konnekt_waitlist_joined','1')}catch(err){}nkWaitlistJoining=false;nkShowWaitlistJoined();showToast("You're on the list!")},1400))},true);
// zoom edge loading bridge
document.addEventListener('touchmove',e=>e.touches.length>1&&e.preventDefault(),{passive:false});
let edgeX=0,edgeY=0,edgeOn=false;chatBg?.addEventListener('touchstart',e=>{edgeX=e.touches[0].clientX;edgeY=e.touches[0].clientY;edgeOn=edgeX<=30&&!e.target.closest('.msg-row,.bubble,.chat-input-bar')},{passive:true});
chatBg?.addEventListener('touchmove',e=>{if(edgeOn&&e.touches[0].clientX-edgeX>90&&Math.abs(e.touches[0].clientY-edgeY)<50){edgeOn=false;closeChat()}},{passive:true});
if(replyPreview&&scrollBtn)new MutationObserver(()=>scrollBtn.style.bottom=replyPreview.classList.contains('show')?'138px':'80px').observe(replyPreview,{attributes:true,attributeFilter:['class']});
window.setMediaLoading=(bubble,p)=>{const ov=bubble?.querySelector('.media-loading-overlay');if(!ov)return;ov.hidden=p>=100;const t=ov.querySelector('.media-loading-percent');if(t)t.textContent=p+'%';const r=ov.querySelector('.media-progress-fill');if(r)r.style.strokeDashoffset=126-126*p/100;bubble.classList.toggle('is-loading',p<100)};
function simulateMediaLoading(bubble,done){if(!bubble)return done?.();let p=0;const iv=setInterval(()=>{p+=Math.floor(Math.random()*18)+8;if(p>=100){clearInterval(iv);setMediaLoading(bubble,100);done?.()}else setMediaLoading(bubble,p)},180)}
window.simulateMediaLoading=simulateMediaLoading;window.nkRunLoading=simulateMediaLoading;
window.nkOpenChatById=(id,name,user)=>{const i=$(`.chat-item[data-chat="${id}"]`)||$(`.chat-item[data-username="${user}"]`);if(i){openChat(i);return true}return false};
window.nkCloseNewChatOverlay=()=>{nkHide($('#nkNewChatOverlay'));nkHide($('#nkNewchatOverlay'))};
window.nkStartChatFromNewChat=d=>{nkCloseNewChatOverlay();if(!nkOpenChatById(d.chatId,d.name,d.username))setTimeout(()=>nkOpenChatById(d.chatId,d.name,d.username),100)};
window.nkReactionBridge={setTick,bindRow,getSelectedRows,openDeleteBar,canCopy:nkCanCopyRow};
refreshIcons();applyFilters();
console.log('KONNEKT MAIN FULL CLEAN');


// chat list scroll - konnekt + plus fixed, chats mid show
function nkChatListScroll(){
  const top=Math.max(chatLoadList?.scrollTop||0,chatContainer?.scrollTop||0);
  const scrolled=top>90; /* search + tabs don pass */
  chatLoadList?.classList.toggle('scrolled',scrolled);
  document.body.classList.toggle('chat-list-scrolled',scrolled);
}
chatLoadList?.addEventListener('scroll',nkChatListScroll,{passive:true});
chatContainer?.addEventListener('scroll',nkChatListScroll,{passive:true});
nkChatListScroll();

/* STICKER SELECT REAL HTML + TOO LONG FIX */
(function(){
  /* too long */
  if(msgInput){
    msgInput.removeAttribute('maxlength');
    let beforeTooLong='';
    msgInput.addEventListener('beforeinput',()=>{beforeTooLong=msgInput.value});
    msgInput.addEventListener('paste',e=>{
      const text=(e.clipboardData||window.clipboardData)?.getData('text')||'';
      if(msgInput.value.length+text.length>2000){
        e.preventDefault();
        beforeTooLong=msgInput.value;
        msgInput.value=(msgInput.value+text); /* keep full, popup decide */
        msgInput.dispatchEvent(new Event('input',{bubbles:true}));
      }
    });
    msgInput.addEventListener('input',()=>{
      if(msgInput.value.length>2000){
        window.nkTooLongText=msgInput.value;
        window.nkBeforeTooLong=beforeTooLong||lastValidInput||'';
        const p=$('#tooLongPopup');
        if(p){p.hidden=false;p.classList.remove('hidden');p.classList.add('show')}
        refreshIcons();
      }else{
        lastValidInput=msgInput.value;
      }
    },true);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('#tooLongPopup [data-too-long]');if(!b)return;
    e.preventDefault();e.stopPropagation();
    const p=$('#tooLongPopup');
    if(b.dataset.tooLong==='ok'){
      if(msgInput)msgInput.value=(window.nkTooLongText||msgInput.value).slice(0,2000);
    }else{
      if(msgInput)msgInput.value=window.nkBeforeTooLong||'';
    }
    if(p){p.hidden=true;p.classList.add('hidden');p.classList.remove('show')}
    lastValidInput=msgInput?.value||'';
    saveCurrentDraft();autoGrow();msgInput?.focus();
  },true);

  /* sticker select exact HTML */
  const mode=$('#chatStickerSelectMode'),grid=$('#stickerSelectGrid');
  function closeStickerSelect(){
    if(mode){mode.hidden=true;mode.classList.remove('active','show')}
  }
  function panelStickerSrcs(){
    const set=new Set();
    $$('#stickerGrid img,#stickerBorderPanel img').forEach(img=>set.add(img.currentSrc||img.src));
    try{JSON.parse(localStorage.getItem('konnekt_my_stickers')||'[]').forEach(s=>set.add(s))}catch(e){}
    return set;
  }
  window.nkRenderChatStickersSelect=function(){
    if(!mode||!grid)return;
    if(chatBg&&mode.parentElement!==chatBg)chatBg.appendChild(mode);
    mode.hidden=false;mode.classList.add('active','show','middle-chat');

    const inPanel=panelStickerSrcs(),seen=new Set(),stickers=[];
    /* exact chat sticker HTML: data-msg-type=sticker .sticker-wrap img */
    $$('#chatMessages .msg-row[data-msg-type="sticker"] .sticker-wrap img,#chatMessages .sticker-bubble .sticker-wrap img')
      .forEach(img=>{
        const src=img.currentSrc||img.src;
        if(src&&!seen.has(src)){seen.add(src);stickers.push(src)}
      });

    grid.innerHTML=stickers.length?'':'<p>No sticker in this chat yet</p>';
    stickers.forEach(src=>{
      const item=document.createElement('button');
      item.type='button';item.dataset.src=src;
      /* auto select only stickers wey never dey panel */
      item.className='sticker-select-item'+(inPanel.has(src)?' in-panel':' selected');
      item.innerHTML=`<img src="${src}" alt=""><span class="sticker-select-check"><i data-lucide="check"></i></span>`;
      item.onclick=()=>item.classList.toggle('selected');
      grid.appendChild(item);
    });
    refreshIcons();
  };

  $('#stickerAddBox')?.addEventListener('click',e=>{
    e.preventDefault();e.stopPropagation();
    closeStickerAndEmoji();
    nkRenderChatStickersSelect();
  },true);
  $('#stickerSelectClose')?.addEventListener('click',closeStickerSelect);
  $('#addStickerCancelX')?.addEventListener('click',closeStickerSelect);
  $('#addStickerConfirmBtn')?.addEventListener('click',()=>{
    const selected=$$('#stickerSelectGrid .sticker-select-item.selected').map(x=>x.dataset.src);
    if(!selected.length)return showToast('Select a sticker first');
    let saved=[];try{saved=JSON.parse(localStorage.getItem('konnekt_my_stickers')||'[]')}catch(e){}
    selected.forEach(src=>{if(!saved.includes(src))saved.push(src)});
    try{localStorage.setItem('konnekt_my_stickers',JSON.stringify(saved))}catch(e){}
    window.nkMyStickers=saved;
    closeStickerSelect();
    stickerPanel?.classList.add('show');chatBg?.classList.add('sticker-open');
    if(window.renderStickers)window.renderStickers();
    else selected.forEach(src=>{
      const g=$('#stickerGrid');
      if(g&&!g.querySelector(`img[src="${src}"]`)){
        const b=document.createElement('button');b.className='sticker-item';
        b.innerHTML=`<img src="${src}" alt="">`;
        b.onclick=()=>window.sendSticker?.(src);
        g.appendChild(b);
      }
    });
    showToast(selected.length+' sticker added');
    refreshIcons();
  });
})();

/* ============================================================
 KONNEKT MAIN JS FIX PATCH - paste for bottom of Main JS
 Fixes: sound, loading resume, typing no-select, video play,
 preview tap-outside, sticker trim drag max 6s
============================================================ */
(function(){
"use strict";

/* ---------- 1. GENERATED SOUND, NO MP3 ---------- */
let nkAudioCtx=null;
function nkUnlockSound(){
  try{
    if(!nkAudioCtx)nkAudioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(nkAudioCtx.state==='suspended')nkAudioCtx.resume();
  }catch(e){}
}
document.addEventListener('pointerdown',nkUnlockSound,{once:false,passive:true});
document.addEventListener('touchstart',nkUnlockSound,{once:false,passive:true});

function nkTone(freq,start,dur,type='sine',vol=.12){
  if(localStorage.getItem('konnekt_sound_off')==='1')return;
  nkUnlockSound();if(!nkAudioCtx)return;
  const t=nkAudioCtx.currentTime+start;
  const o=nkAudioCtx.createOscillator(),g=nkAudioCtx.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+.012);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(nkAudioCtx.destination);
  o.start(t);o.stop(t+dur+.03);
}
/* Send tick: short pop */
window.nkPlaySendSound=()=>{nkTone(880,0,.07,'sine',.10);nkTone(1320,.045,.06,'sine',.07)};
/* New message: soft ding */
window.nkPlayNotifySound=()=>{nkTone(1046,0,.14,'sine',.10);nkTone(1568,.09,.16,'sine',.07)};

/* Send sound on text send */
document.addEventListener('click',e=>{
  if(e.target.closest('#micSendBtn')&&msgInput?.value.trim())nkPlaySendSound();
},true);
msgInput?.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&msgInput.value.trim())nkPlaySendSound();
},true);

/* Notify sound when receiver message enter */
if(chatMessages){
  new MutationObserver(muts=>{
    muts.forEach(m=>m.addedNodes.forEach(n=>{
      if(n.nodeType===1&&n.classList?.contains('msg-row')&&n.dataset.owner==='receiver'&&!n.classList.contains('typing-row')){
        nkPlayNotifySound();
      }
    }));
  }).observe(chatMessages,{childList:true});
}

/* ---------- 2. TYPING / SYSTEM NO SELECT ---------- */
const nkNoSelectSel='#typingIndicator,.typing-row,[data-no-select="true"],.date-sep,.system-msg,.unread-sep,.encryption-notice,.call-row,.deleted-row';
window.nkIsNoSelectRow=row=>!!row?.matches?.(nkNoSelectSel);
['touchstart','contextmenu','mousedown'].forEach(ev=>{
  document.addEventListener(ev,e=>{
    if(e.target.closest(nkNoSelectSel)){
      if(ev==='contextmenu')e.preventDefault();
      e.stopPropagation();
    }
  },true);
});
document.addEventListener('click',e=>{
  const row=e.target.closest(nkNoSelectSel);
  if(row&&chatBg?.classList.contains('select-mode')){
    e.preventDefault();e.stopPropagation();
    row.classList.remove('selected');
    row.querySelector('.select-circle')?.classList.remove('selected');
    if(row.dataset.messageId)selectedIds.delete(row.dataset.messageId);
  }
},true);

/* ---------- 3. LOADING FLOW: queued / % / retry / resume ---------- */
window.nkSetSendState=(row,state)=>{
  if(!row)return;
  row.dataset.sendState=state;
  const bubble=row.querySelector('.bubble');
  bubble?.classList.toggle('is-loading',state==='queued'||state==='sending');
  bubble?.classList.toggle('sending',state==='queued'||state==='sending');
  const ov=bubble?.querySelector('.media-loading-overlay');
  if(ov){
    ov.hidden=state==='sent';
    ov.classList.toggle('is-retry',state==='failed');
  }
};
/* Override old simulate: offline pause, online resume same % */
window.simulateMediaLoading=function(bubble,done){
  if(!bubble)return done?.();
  const row=bubble.closest('.msg-row');
  let p=Number(bubble.dataset.loadPercent||0);
  bubble.dataset.loadPercent=p;
  nkSetSendState(row,navigator.onLine?'sending':'queued');
  window.setMediaLoading?.(bubble,p);

  clearInterval(bubble._nkLoadTimer);
  bubble._nkLoadTimer=setInterval(()=>{
    if(!bubble.isConnected){clearInterval(bubble._nkLoadTimer);return}
    if(!navigator.onLine){
      nkSetSendState(row,'queued');
      window.setMediaLoading?.(bubble,p); /* keep % */
      return;
    }
    nkSetSendState(row,'sending');
    p+=Math.floor(Math.random()*16)+7;
    if(p>=100){
      p=100;clearInterval(bubble._nkLoadTimer);
      bubble.dataset.loadPercent=100;
      window.setMediaLoading?.(bubble,100);
      nkSetSendState(row,'sent');
      nkPlaySendSound();
      done?.();
    }else{
      bubble.dataset.loadPercent=p;
      window.setMediaLoading?.(bubble,p);
    }
  },200);
};
window.nkRunLoading=window.simulateMediaLoading;

/* Retry tap when failed */
document.addEventListener('click',e=>{
  const ov=e.target.closest('.media-loading-overlay.is-retry');
  if(!ov)return;
  e.preventDefault();e.stopPropagation();
  const bubble=ov.closest('.bubble');
  simulateMediaLoading(bubble,()=>{
    const row=bubble.closest('.msg-row');
    if(row)setTick(row,'single');
  });
},true);

/* Internet return: resume queued */
addEventListener('online',()=>{
  $$('.msg-row[data-send-state="queued"] .bubble').forEach(bubble=>{
    simulateMediaLoading(bubble,()=>{
      const row=bubble.closest('.msg-row');
      if(row)setTick(row,'single');
    });
  });
  showToast('Back online');
});
addEventListener('offline',()=>showToast('No internet, message queued'));

/* Text tick only when online, else queued */
const nkOldAddMessage=window.addMessage;
if(nkOldAddMessage){
  window.addMessage=function(text,owner,opts){
    const row=nkOldAddMessage(text,owner,opts);
    if(row&&owner==='sender'){
      row.dataset.msgType='text';
      if(!navigator.onLine){
        nkSetSendState(row,'queued');
        const resume=()=>{
          removeEventListener('online',resume);
          nkSetSendState(row,'sent');setTick(row,'single');
        };
        addEventListener('online',resume);
      }else nkSetSendState(row,'sent');
    }
    return row;
  };
}

/* ---------- 4. VIDEO ONE-TAP PLAY INSIDE CHAT ---------- */
function nkPrepareVideo(video){
  if(!video||video.dataset.nkReady)return;
  video.dataset.nkReady='1';
  video.setAttribute('playsinline','');
  video.setAttribute('webkit-playsinline','');
  const bubble=video.closest('.video-bubble');
  const showPlay=()=>{
    if(bubble&&!bubble.classList.contains('is-loading'))bubble.classList.remove('is-playing');
  };
  video.addEventListener('loadeddata',showPlay);
  video.addEventListener('canplay',showPlay);
  video.addEventListener('pause',()=>bubble?.classList.remove('is-playing'));
  video.addEventListener('play',()=>bubble?.classList.add('is-playing'));
  video.addEventListener('ended',()=>bubble?.classList.remove('is-playing'));
}
$$('.video-bubble video,.video-wrap video').forEach(nkPrepareVideo);
if(chatMessages)new MutationObserver(()=>$$('.video-bubble video',chatMessages).forEach(nkPrepareVideo))
  .observe(chatMessages,{childList:true,subtree:true});

document.addEventListener('click',e=>{
  const playBtn=e.target.closest('.video-play-center');
  const wrap=e.target.closest('.video-wrap');
  if(!wrap)return;
  const bubble=wrap.closest('.video-bubble');
  if(bubble?.classList.contains('is-loading'))return;
  const video=wrap.querySelector('video');
  if(!video)return;
  /* Tap play icon or video = play/pause. Long-press pill still separate */
  if(playBtn||e.target===video){
    e.preventDefault();e.stopPropagation();
    nkPrepareVideo(video);
    if(video.paused)video.play().catch(()=>nkOpenMediaPreview?.(wrap.closest('.msg-row')));
    else video.pause();
  }
},true);

/* ---------- 5. VIDEO PREVIEW TAP OUTSIDE CLOSE ---------- */
window.nkCloseVideoFull=()=>{
  const o=$('#videoFullOverlay'),v=$('#videoFullPlayer');
  v?.pause?.();if(v)v.removeAttribute('src'),v.load?.();
  if(o){o.hidden=true;o.classList.remove('show')}
};
document.addEventListener('click',e=>{
  if(e.target.closest('#videoFullClose')){e.preventDefault();nkCloseVideoFull();return}
  const ov=$('#videoFullOverlay');
  if(!ov||ov.hidden)return;
  if(e.target.closest('#videoFullPlayer'))return; /* tap video no close */
  if(e.target.closest('[data-close-video-full]')||e.target===ov){
    e.preventDefault();nkCloseVideoFull();
  }
},true);
/* Open preview: play after open, no autoplay for HTML */
const nkOldOpenMedia=window.nkOpenMediaPreview;
if(nkOldOpenMedia){
  window.nkOpenMediaPreview=function(row){
    nkOldOpenMedia(row);
    const ov=$('#videoFullOverlay'),v=$('#videoFullPlayer');
    if(ov&&v&&row.querySelector('video')){
      ov.hidden=false;ov.classList.add('show');
      v.setAttribute('playsinline','');
      v.play?.().catch(()=>{});
    }
  };
}

/* ---------- 6. CREATE STICKER OPEN/CLOSE NEW HTML ---------- */
document.addEventListener('click',e=>{
  if(e.target.closest('[data-action="create-sticker"]')){
    const p=$('#createStickerPage');
    if(p){p.hidden=false;p.classList.add('show')}
  }
  if(e.target.closest('#createStickerClose,#createStickerBack,#createCancelBtn')){
    const p=$('#createStickerPage');
    if(p){p.hidden=true;p.classList.remove('show')}
    $('#createStickerVideo')?.pause?.();
  }
},true);

/* ---------- 7. STICKER TRIM DRAG, MAX 6s ---------- */
const nkTrim={
  start:0,end:6,duration:6,
  wrap:$('#stickerTrimWrap'),
  film:$('#stickerTrimFilmstrip'),
  sel:$('#stickerTrimSelection'),
  left:$('#stickerTrimHandleLeft'),
  right:$('#stickerTrimHandleRight'),
  video:$('#createStickerVideo')
};
window.nkStickerTrim=nkTrim;
window.nkGetStickerTrim=()=>({start:nkTrim.start,end:nkTrim.end,duration:+(nkTrim.end-nkTrim.start).toFixed(2)});

function nkRenderTrim(){
  if(!nkTrim.sel)return;
  const d=nkTrim.duration||6;
  nkTrim.sel.style.left=(nkTrim.start/d*100)+'%';
  nkTrim.sel.style.width=((nkTrim.end-nkTrim.start)/d*100)+'%';
  if($('#stickerTrimStartLabel'))$('#stickerTrimStartLabel').textContent=nkTrim.start.toFixed(1)+'s';
  if($('#stickerTrimEndLabel'))$('#stickerTrimEndLabel').textContent=nkTrim.end.toFixed(1)+'s';
  if($('#stickerTrimDurLabel'))$('#stickerTrimDurLabel').textContent=(nkTrim.end-nkTrim.start).toFixed(1)+'s';
  if($('#trimLabel'))$('#trimLabel').textContent=`${nkTrim.start.toFixed(1)}s - ${nkTrim.end.toFixed(1)}s (max 6s)`;
}
window.nkInitStickerTrim=function(video){
  nkTrim.video=video||nkTrim.video;
  const dur=nkTrim.video?.duration;
  nkTrim.duration=isFinite(dur)&&dur>0?dur:6;
  nkTrim.start=0;
  nkTrim.end=Math.min(6,nkTrim.duration);
  if(nkTrim.wrap)nkTrim.wrap.hidden=false;
  nkRenderTrim();
  if(nkTrim.video){
    nkTrim.video.currentTime=nkTrim.start;
    nkTrim.video.play?.().catch(()=>{});
  }
};
/* When sticker video load, init trim */
nkTrim.video?.addEventListener('loadedmetadata',()=>nkInitStickerTrim(nkTrim.video));
/* Loop selected part only */
nkTrim.video?.addEventListener('timeupdate',()=>{
  if(nkTrim.video.currentTime>=nkTrim.end||nkTrim.video.currentTime<nkTrim.start){
    nkTrim.video.currentTime=nkTrim.start;
  }
});

function nkDragHandle(handle,side){
  if(!handle||!nkTrim.film)return;
  handle.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();
    handle.setPointerCapture?.(e.pointerId);
    const move=ev=>{
      const r=nkTrim.film.getBoundingClientRect();
      let t=(ev.clientX-r.left)/r.width*nkTrim.duration;
      t=Math.max(0,Math.min(nkTrim.duration,t));
      if(side==='left'){
        nkTrim.start=Math.min(t,nkTrim.end-.3);
        if(nkTrim.end-nkTrim.start>6)nkTrim.end=nkTrim.start+6;
      }else{
        nkTrim.end=Math.max(t,nkTrim.start+.3);
        if(nkTrim.end-nkTrim.start>6)nkTrim.start=nkTrim.end-6;
      }
      nkRenderTrim();
      if(nkTrim.video)nkTrim.video.currentTime=side==='left'?nkTrim.start:nkTrim.end-.05;
    };
    const up=()=>{
      removeEventListener('pointermove',move);
      removeEventListener('pointerup',up);
      if(nkTrim.video){nkTrim.video.currentTime=nkTrim.start;nkTrim.video.play?.().catch(()=>{})}
    };
    addEventListener('pointermove',move);
    addEventListener('pointerup',up);
  });
}
nkDragHandle(nkTrim.left,'left');
nkDragHandle(nkTrim.right,'right');
nkRenderTrim();

console.log('KONNEKT MAIN FIX PATCH LOADED');
})();
/* Tick sound: only blue tick */
(function(){
  const oldSetTick=window.setTick;
  if(!oldSetTick||window.nkTickSoundReady)return;
  window.nkTickSoundReady=true;

  window.setTick=function(row,type){
    const before=row?.querySelector('.tick-icon')?.className||'';
    oldSetTick(row,type);

    if(type==='double-blue'&&!before.includes('blue')){
      /* small soft tick, different from send sound */
      if(window.nkTone){
        nkTone(1568,0,.06,'sine',.05);
      }else if(window.nkPlaySendSound){
        /* fallback if nkTone no expose */
        nkPlaySendSound();
      }
    }
  };
})();

/* IN-APP NOTIFICATION SOUND V2 */

/* KONNEKT LOADING PATCH - add at end only */
(function(){
  function fixLoadingIcons(root){
    (root||document).querySelectorAll('.media-loading-circle').forEach(c=>{
      const icons=c.querySelectorAll('i,svg');
      icons.forEach(ic=>{
        const name=ic.getAttribute('data-lucide')||'';
        if(name==='download')ic.classList.add('media-download-icon');
        if(name==='rotate-ccw')ic.classList.add('media-retry-icon');
      });
      // lucide replaces <i> with <svg>, first svg is download, second is retry
      const svgs=c.querySelectorAll(':scope > svg:not(.media-progress-ring)');
      if(svgs[0])svgs[0].classList.add('media-download-icon');
      if(svgs[1])svgs[1].classList.add('media-retry-icon');
    });
  }
  fixLoadingIcons(document);
  new MutationObserver(()=>fixLoadingIcons(document)).observe(document.body,{childList:true,subtree:true});

  window.setMediaLoading=function(bubble,p,state){
    const ov=bubble?.querySelector('.media-loading-overlay');
    if(!ov)return;
    fixLoadingIcons(bubble);
    if(state==='retry'){
      bubble.classList.add('is-loading');
      ov.hidden=false;
      ov.classList.add('is-retry');
      ov.classList.remove('is-progress');
      return;
    }
    ov.classList.remove('is-retry');
    ov.classList.toggle('is-progress',p>0&&p<100);
    ov.hidden=p>=100;
    const t=ov.querySelector('.media-loading-percent');
    if(t)t.textContent=p+'%';
    const r=ov.querySelector('.media-progress-fill');
    if(r)r.style.strokeDashoffset=126-126*p/100;
    bubble.classList.toggle('is-loading',p<100);
  };
/* KONNEKT LOADING - follows internet connection */
window.simulateMediaLoading=function(bubble,done){
  if(!bubble)return done&&done();
  clearInterval(bubble._nkLoadingTimer);
  let p=bubble._nkLoadingP||0;

  function speed(){
    const c=navigator.connection;
    if(!c)return 14;
    if(c.saveData)return 5;
    if(c.effectiveType==='slow-2g')return 3;
    if(c.effectiveType==='2g')return 5;
    if(c.effectiveType==='3g')return 9;
    return 16; // 4g / fast
  }

  function tick(){
    if(!bubble.isConnected){clearInterval(bubble._nkLoadingTimer);return;}

    if(!navigator.onLine){
      setMediaLoading(bubble,p,'retry');
      return; // pause here, do not increase p
    }

    p+=Math.floor(Math.random()*speed())+4;
    bubble._nkLoadingP=p;

    if(p>=100){
      clearInterval(bubble._nkLoadingTimer);
      bubble._nkLoadingP=0;
      setMediaLoading(bubble,100);
      done&&done();
    }else{
      setMediaLoading(bubble,p);
    }
  }

  if(!navigator.onLine){
    setMediaLoading(bubble,p,'retry');
  }else{
    setMediaLoading(bubble,p);
  }

  bubble._nkLoadingTimer=setInterval(tick,220);

  if(!bubble._nkOnlineBound){
    bubble._nkOnlineBound=true;
    window.addEventListener('online',()=>{
      if(bubble.classList.contains('is-loading'))tick();
    });
    window.addEventListener('offline',()=>{
      if(bubble.classList.contains('is-loading'))setMediaLoading(bubble,bubble._nkLoadingP||0,'retry');
    });
  }
};
window.nkRunLoading=window.simulateMediaLoading;

  // Tap retry = restart loading
  document.addEventListener('click',e=>{
    const ov=e.target.closest('.media-loading-overlay.is-retry');
    if(!ov)return;
    e.preventDefault();e.stopPropagation();
    const bubble=ov.closest('.bubble');
    simulateMediaLoading(bubble,()=>{
      const row=bubble.closest('.msg-row');
      if(row&&window.setTick)setTick(row,'single');
    });
  },true);

  // Sticker send with same loading flow
  window.nkSendStickerLoading=function(src){
    const chatMessages=document.querySelector('#chatMessages');
    if(!chatMessages||!src)return null;
    const isVid=/\.(mp4|webm|mov)(\?|$)/i.test(src);
    const row=document.createElement('div');
    row.className='msg-row sender';
    row.dataset.messageId='msgSticker'+Date.now();
    row.dataset.owner='sender';
    row.dataset.msgType='sticker';
    row.innerHTML=`<div class="select-circle"><i data-lucide="check"></i></div><div class="swipe-reply-icon"><i data-lucide="reply"></i></div><div class="bubble sticker-bubble is-loading"><div class="sticker-wrap">${isVid?`<video src="${src}" autoplay loop muted playsinline></video>`:`<img src="${src}" alt="sticker">`}<div class="media-loading-overlay sticker-loading-overlay"><div class="media-loading-circle"><i data-lucide="download" class="media-download-icon"></i><i data-lucide="rotate-ccw" class="media-retry-icon"></i><svg class="media-progress-ring" viewBox="0 0 48 48"><circle class="media-progress-bg" cx="24" cy="24" r="20"></circle><circle class="media-progress-fill" cx="24" cy="24" r="20"></circle></svg><span class="media-loading-percent">0%</span></div></div></div><span class="msg-meta sticker-meta right-meta"><span class="msg-time">${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span><i data-lucide="clock-3" class="tick-icon clock"></i></span><span class="msg-reaction-badge"></span></div>`;
    const t=document.querySelector('#typingIndicator');
    t?chatMessages.insertBefore(row,t):chatMessages.appendChild(row);
    chatMessages.scrollTop=chatMessages.scrollHeight;
    if(window.bindRow)bindRow(row);
    if(window.lucide)lucide.createIcons();
    simulateMediaLoading(row.querySelector('.bubble'),()=>{
      if(window.setTick){setTick(row,'single');setTimeout(()=>setTick(row,'double-grey'),900);setTimeout(()=>setTick(row,'double-blue'),2000);}
    });
    return row;
  };
})();
/* KONNEKT NOTIFY SURE - add at very end, remove other notify patches */
(function(){
  let banner=document.querySelector('#nkSureNotify');
  if(!banner){
    banner=document.createElement('div');
    banner.id='nkSureNotify';
    banner.innerHTML='<div id="nkSureAva" style="width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#0a84ff,#5ac8fa);display:grid;place-items:center;color:#fff;font-weight:700;flex-shrink:0">JD</div><div style="flex:1;min-width:0"><div id="nkSureName" style="color:#fff;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Konnekt</div><div id="nkSureMsg" style="color:rgba(255,255,255,.82);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">New message</div></div><span style="color:rgba(255,255,255,.48);font-size:11px;font-weight:600">now</span>';
    banner.style.cssText='position:fixed;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%) translateY(-16px);width:calc(100% - 20px);max-width:380px;background:rgba(50,50,52,.88);backdrop-filter:blur(18px);border:.5px solid rgba(255,255,255,.16);border-radius:22px;padding:12px 14px;display:none;align-items:center;gap:11px;z-index:2147483647;cursor:pointer;opacity:0;transition:all .3s;font-family:inherit';
    document.body.appendChild(banner);
  }

  let ctx=null;
  function unlock(){
    try{
      ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended')ctx.resume();
    }catch(e){}
  }
  document.addEventListener('pointerdown',unlock,{passive:true});
  document.addEventListener('touchstart',unlock,{passive:true});

  function playSound(){
    unlock();if(!ctx)return;
    [1318,1760].forEach((f,i)=>{
      const t=ctx.currentTime+i*.14;
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type='sine';o.frequency.value=f;
      g.gain.setValueAtTime(.0001,t);
      g.gain.exponentialRampToValueAtTime(.25,t+.015);
      g.gain.exponentialRampToValueAtTime(.0001,t+.22);
      o.connect(g);g.connect(ctx.destination);
      o.start(t);o.stop(t+.25);
    });
    try{navigator.vibrate&&navigator.vibrate(70)}catch(e){}
  }

  let timer=null,last=0;
  window.nkShowIosNotify=function(name,msg,user,initials){
    if(Date.now()-last<500)return;
    last=Date.now();
    document.querySelector('#nkSureName').textContent=name||'Konnekt';
    document.querySelector('#nkSureMsg').textContent=msg||'New message';
    if(initials)document.querySelector('#nkSureAva').textContent=initials;
    banner.dataset.notifyUser=user||'alex';
    banner.style.display='flex';
    requestAnimationFrame(()=>{
      banner.style.opacity='1';
      banner.style.transform='translateX(-50%) translateY(0)';
    });
    playSound();
    clearTimeout(timer);
    timer=setTimeout(()=>{
      banner.style.opacity='0';
      banner.style.transform='translateX(-50%) translateY(-16px)';
      setTimeout(()=>banner.style.display='none',300);
    },4000);
  };

  banner.onclick=function(){
    const item=document.querySelector('.chat-item[data-chat="'+banner.dataset.notifyUser+'"]');
    banner.style.display='none';
    if(item&&window.openChat)openChat(item);
  };

  /* Receiver message auto show */
  const box=document.querySelector('#chatMessages');
  if(box&&!window.nkSureNotifyBound){
    window.nkSureNotifyBound=true;
    new MutationObserver(muts=>{
      muts.forEach(mu=>mu.addedNodes.forEach(node=>{
        if(node.nodeType!==1||!node.classList?.contains('msg-row'))return;
        if(node.dataset.owner!=='receiver'||node.classList.contains('typing-row'))return;
        const text=node.querySelector('.msg-text')?.textContent||
          node.querySelector('.img-caption-text')?.textContent||'New message';
        const name=document.querySelector('#chatHeaderName')?.textContent||'Konnekt';
        const user=document.querySelector('.chat-item.active')?.dataset.chat||'alex';
        nkShowIosNotify(name,text,user,'JD');
      }));
    }).observe(box,{childList:true});
  }

  console.log('NK SURE NOTIFY READY');
})();
/* UI DEMO INCOMING MESSAGE - no backend yet */
(function(){
  if(window.nkDemoIncomingBound)return;
  window.nkDemoIncomingBound=true;

  const replies=[
    'Bro how far',
    'I don see am',
    'Okay na, we go talk',
    'Send the picture make I see',
    'No wahala'
  ];
  let idx=0,timer=null;

  const oldSend=window.sendTextMessage;
  if(oldSend){
    window.sendTextMessage=function(text){
      oldSend(text);
      clearTimeout(timer);

      timer=setTimeout(()=>{
        if(window.showTyping)showTyping();
      },900);

      timer=setTimeout(()=>{
        if(window.hideTyping)hideTyping();
        const reply=replies[idx++%replies.length];
        const row=window.addMessage?addMessage(reply,'receiver'):null;
        if(row)row.dataset.owner='receiver';

        const name=document.querySelector('#chatHeaderName')?.textContent||'Joshua dayo';
        const user=document.querySelector('.chat-item.active')?.dataset.chat||'alex';
        const initials=name.trim().split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
        if(window.nkShowIosNotify)nkShowIosNotify(name,reply,user,initials);
      },2600);
    };
  }

  /* Demo incoming when you dey chat list, after 6 seconds */
  window.nkDemoNotify=function(){
    nkShowIosNotify('Joshua dayo','Bro you dey online?','alex','JD');
  };

  console.log('NK DEMO INCOMING READY');
})();

/* FULL PREVIEW + TRIM DRAG PATCH */
(function(){
  const imgOv=document.querySelector('#imagePreviewOverlay');
  const vidOv=document.querySelector('#videoFullOverlay');
  if(imgOv)document.body.appendChild(imgOv);
  if(vidOv)document.body.appendChild(vidOv);

  function closeImg(){
    if(!imgOv)return;
    imgOv.hidden=true;imgOv.classList.remove('show','viewing','sending');
    document.querySelector('#previewVideo')?.pause?.();
  }
  function closeVid(){
    if(!vidOv)return;
    const v=document.querySelector('#videoFullPlayer');
    v?.pause?.();
    vidOv.hidden=true;vidOv.classList.remove('show');
  }
  window.nkCloseImageFull=closeImg;
  window.nkCloseVideoFull=closeVid;

  document.addEventListener('click',e=>{
    if(e.target.closest('#previewClose,#previewCancelText')){e.preventDefault();closeImg();return;}
    if(e.target.closest('#videoFullClose')){e.preventDefault();closeVid();return;}

    /* Tap outside media closes */
    if(imgOv&&!imgOv.hidden&&e.target===imgOv){closeImg();return;}
    if(vidOv&&!vidOv.hidden&&e.target===vidOv){closeVid();return;}

    const row=e.target.closest('.msg-row');
    if(!row||row.closest('#poppedMessageContainer'))return;
    if(document.querySelector('#chatBackground')?.classList.contains('select-mode'))return;
    if(e.target.closest('.msg-reaction-badge,.select-circle'))return;

    const bubble=row.querySelector('.image-bubble,.video-bubble');
    if(!bubble||bubble.classList.contains('is-loading'))return;

    const img=bubble.querySelector('img');
    const vid=bubble.querySelector('video');

    if(vid&&e.target.closest('.video-bubble')){
      e.preventDefault();e.stopPropagation();
      const player=document.querySelector('#videoFullPlayer');
      if(!vidOv||!player)return;
      vid.pause();
      player.src=vid.currentSrc||vid.src;
      player.setAttribute('playsinline','');
      player.controls=true;
      const cap=document.querySelector('.video-full-caption');
      if(cap)cap.textContent=bubble.querySelector('.img-caption-text')?.textContent||'';
      vidOv.hidden=false;vidOv.classList.add('show');
      player.play().catch(()=>{});
      return;
    }

    if(img&&e.target.closest('.image-bubble')){
      e.preventDefault();e.stopPropagation();
      const pi=document.querySelector('#previewImage');
      const pv=document.querySelector('#previewVideo');
      if(!imgOv||!pi)return;
      pi.src=img.currentSrc||img.src;
      pi.style.display='block';
      if(pv){pv.pause?.();pv.style.display='none';}
      imgOv.classList.remove('sending');
      imgOv.classList.add('viewing','show');
      imgOv.hidden=false;
    }
  },true);

  /* Sticker trim drag, max 6s */
  const film=document.querySelector('#stickerTrimFilmstrip');
  const sel=document.querySelector('#stickerTrimSelection');
  const left=document.querySelector('#stickerTrimHandleLeft');
  const right=document.querySelector('#stickerTrimHandleRight');
  const video=document.querySelector('#createStickerVideo');
  if(!film||!sel||!left||!right)return;

  let start=0,end=6,dur=6;
  window.nkGetStickerTrim=()=>({start,end,duration:+(end-start).toFixed(2)});

  function render(){
    sel.style.left=(start/dur*100)+'%';
    sel.style.width=((end-start)/dur*100)+'%';
    left.style.left='calc('+(start/dur*100)+'% )';
    right.style.left='calc('+(end/dur*100)+'% - 24px)';
    const a=document.querySelector('#stickerTrimStartLabel');
    const b=document.querySelector('#stickerTrimEndLabel');
    const c=document.querySelector('#stickerTrimDurLabel');
    if(a)a.textContent=start.toFixed(1)+'s';
    if(b)b.textContent=end.toFixed(1)+'s';
    if(c)c.textContent=(end-start).toFixed(1)+'s';
  }
  function init(){
    dur=isFinite(video?.duration)&&video.duration>0?video.duration:6;
    start=0;end=Math.min(6,dur);
    const wrap=document.querySelector('#stickerTrimWrap');
    if(wrap)wrap.hidden=false;
    render();
  }
  video?.addEventListener('loadedmetadata',init);
  video?.addEventListener('timeupdate',()=>{
    if(video.currentTime>=end||video.currentTime<start)video.currentTime=start;
  });

  function drag(handle,side){
    handle.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();
      handle.setPointerCapture?.(e.pointerId);
      const move=ev=>{
        const r=film.getBoundingClientRect();
        let t=(ev.clientX-r.left)/r.width*dur;
        t=Math.max(0,Math.min(dur,t));
        if(side==='left'){
          start=Math.min(t,end-.3);
          if(end-start>6)end=start+6;
        }else{
          end=Math.max(t,start+.3);
          if(end-start>6)start=end-6;
        }
        render();
        if(video)video.currentTime=side==='left'?start:Math.max(start,end-.05);
      };
      const up=()=>{
        removeEventListener('pointermove',move);
        removeEventListener('pointerup',up);
        if(video){video.currentTime=start;video.play().catch(()=>{});}
      };
      addEventListener('pointermove',move);
      addEventListener('pointerup',up);
    });
  }
  drag(left,'left');drag(right,'right');render();
  console.log('NK FULL PREVIEW + TRIM READY');
})();


/* STICKER CUT FIX - capture file + blob video */
(function(){
  /* Capture file even if input no dey inside create page */
  document.addEventListener('change',e=>{
    if(!e.target.matches('input[type="file"]'))return;
    const f=e.target.files?.[0];
    if(!f||!f.type.startsWith('video'))return;
    const page=document.querySelector('#createStickerPage');
    const video=document.querySelector('#createStickerVideo');
    if(page?.classList.contains('show')||video){
      window.nkCreateStickerFile=f;
      console.log('NK STICKER FILE CAPTURED',f.name,f.type);
      if(video&&!video.src){
        video.src=URL.createObjectURL(f);
        video.muted=true;video.playsInline=true;
        video.onloadedmetadata=()=>{
          window.nkInitStickerTrim&&nkInitStickerTrim(video);
          video.play().catch(()=>{});
        };
      }
    }
  },true);

  /* Force blob sticker to render as video */
  const oldSend=window.nkSendStickerLoading;
  if(oldSend&&!oldSend._nkBlobFix){
    const wrapped=function(src){
      const isBlobVideo=String(src).startsWith('blob:');
      return oldSend(isBlobVideo?src+'#.mp4':src);
    };
    wrapped._nkBlobFix=true;
    window.nkSendStickerLoading=wrapped;
  }

  /* If Add button id/class different, catch by text inside create page */
  document.addEventListener('click',e=>{
    const btn=e.target.closest('#createStickerPage button');
    if(!btn)return;
    console.log('NK CREATE BTN',btn.id,btn.className,btn.textContent.trim());
  },true);

  console.log('NK STICKER CUT FIX READY');
})();
/* VOICE ABOVE TYPING FIX */
(function(){
  const box=document.querySelector('#chatMessages');
  if(!box||window.nkVoiceOrderBound)return;
  window.nkVoiceOrderBound=true;

  function fixOrder(){
    const typing=document.querySelector('#typingIndicator');
    if(!typing||typing.parentElement!==box)return;
    [...box.querySelectorAll('.msg-row')].forEach(row=>{
      if(row.compareDocumentPosition(typing)&Node.DOCUMENT_POSITION_PRECEDING){
        box.insertBefore(row,typing);
      }
    });
    box.scrollTop=box.scrollHeight;
  }

  new MutationObserver(fixOrder).observe(box,{childList:true});
  fixOrder();
  console.log('NK VOICE ORDER READY');
})();

/* RECEIVER NO TICK + VOICE TICK FLOW */
(function(){
  if(window.nkTickFlowBound)return;
  window.nkTickFlowBound=true;

  function fixRow(row){
    if(!row)return;
    const isReceiver=row.dataset.owner==='receiver'||row.classList.contains('receiver');
    if(isReceiver){
      row.querySelectorAll('.tick-icon').forEach(t=>t.remove());
      return;
    }
    const bubble=row.querySelector('.voice-bubble');
    if(!bubble||row._nkVoiceTickDone)return;
    if(bubble.classList.contains('is-loading'))return;
    row._nkVoiceTickDone=true;
    if(window.setTick){
      setTick(row,'single');
      setTimeout(()=>setTick(row,'double-grey'),900);
      setTimeout(()=>setTick(row,'double-blue'),2100);
    }
  }

  const box=document.querySelector('#chatMessages');
  if(box){
    box.querySelectorAll('.msg-row').forEach(fixRow);
    new MutationObserver(()=>{
      box.querySelectorAll('.msg-row').forEach(fixRow);
    }).observe(box,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  }
  console.log('NK TICK FLOW READY');
})();
/* STICKER PANEL LOAD FROM INDEXEDDB */
(function(){
  if(window.nkStickerPanelDbBound)return;
  window.nkStickerPanelDbBound=true;
  const urlCache=new Map();

  function openDb(){
    return new Promise((res,rej)=>{
      const req=indexedDB.open('konnekt-stickers',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('stickers',{keyPath:'id'});
      req.onsuccess=()=>res(req.result);
      req.onerror=()=>rej(req.error);
    });
  }

  async function getDbStickers(){
    const db=await openDb();
    return new Promise((res,rej)=>{
      const req=db.transaction('stickers').objectStore('stickers').getAll();
      req.onsuccess=()=>res(req.result||[]);
      req.onerror=()=>rej(req.error);
    });
  }

  window.nkRenderDbStickers=async function(){
    const grid=document.querySelector('#stickerGrid');
    if(!grid)return;
    const items=await getDbStickers();
    console.log('NK DB STICKERS',items.length);

    items.forEach(item=>{
      if(grid.querySelector('[data-db-sticker="'+item.id+'"]'))return;
      if(!urlCache.has(item.id))urlCache.set(item.id,URL.createObjectURL(item.file));
      const url=urlCache.get(item.id);
      const isVid=(item.type||item.file.type||'').startsWith('video');

      const btn=document.createElement('button');
      btn.type='button';
      btn.className='sticker-item';
      btn.dataset.dbSticker=item.id;
      btn.innerHTML=isVid
        ? '<video src="'+url+'" autoplay loop muted playsinline style="width:64px;height:64px;object-fit:contain"></video>'
        : '<img src="'+url+'" alt="sticker" style="width:64px;height:64px;object-fit:contain">';
      btn.onclick=()=>{
        if(window.nkSendStickerLoading)nkSendStickerLoading(isVid?url+'#.mp4':url);
        else if(window.sendSticker)sendSticker(url);
      };
      grid.appendChild(btn);
    });
  };

  /* Wrap renderStickers so DB stickers show after normal render */
  const oldRender=window.renderStickers;
  window.renderStickers=function(){
    if(oldRender)oldRender();
    nkRenderDbStickers();
  };

  /* Load on start and every time panel open */
  nkRenderDbStickers();
  document.addEventListener('click',e=>{
    if(e.target.closest('#emojiStickerBtn')){
      setTimeout(nkRenderDbStickers,80);
    }
  },true);

  console.log('NK STICKER PANEL DB READY');
})();


if (window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) {
  document.body.classList.add('pwa');
}
/* PATCH: no play until video don load finish */
(function () {
  function markReady(video) {
    if (video.readyState >= 3) video.dataset.loaded = '1';
  }

  function watch(video) {
    if (video.dataset.watchLoad) return;
    video.dataset.watchLoad = '1';
    markReady(video);
    video.addEventListener('canplay', () => video.dataset.loaded = '1');
    video.addEventListener('canplaythrough', () => video.dataset.loaded = '1');
    video.addEventListener('loadstart', () => delete video.dataset.loaded);
  }

  document.querySelectorAll('video').forEach(watch);

  new MutationObserver(() => {
    document.querySelectorAll('video').forEach(watch);
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', function (e) {
    const video = e.target.closest('video') ||
      e.target.closest('.video-wrap, .media-wrap, .video-container')?.querySelector('video');

    if (!video) return;

    markReady(video);

    if (!video.dataset.loaded) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return false;
    }
    // loaded: do nothing, make your normal play JS handle am
  }, true); // true = catch click before your play JS
})();
// ===== PATCH D FINAL: SETTINGS -> CHAT =====
localStorage.removeItem('konnekt_chat_bg_image');
localStorage.removeItem('konnekt_chat_bg_color');

function nkGetSettings(){try{return JSON.parse(localStorage.getItem('konnekt_settings')||'{}')}catch(e){return{}}}
function nkSetSettings(s){localStorage.setItem('konnekt_settings',JSON.stringify(s))}

function nkApplySettingsToChat(){
  const s=nkGetSettings();
  let st=document.getElementById('nkSettingsStyle');
  if(!st){st=document.createElement('style');st.id='nkSettingsStyle';document.head.appendChild(st)}
  const sender=s.senderBubble?.color,receiver=s.receiverBubble?.color;
  st.textContent=
    (sender?`.sender-bubble{background:${sender}!important}`:'')+
    (receiver?`.receiver-bubble{background:${receiver}!important}`:'');
  if(chatMessages){
    const img=s.chatTheme?.backgroundImage, col=s.chatColor?.color;
    chatMessages.style.setProperty('background-image',img?`url("${img}")`:'none','important');
    chatMessages.style.setProperty('background-size',img?'cover':'','important');
    chatMessages.style.setProperty('background-position',img?'center':'','important');
    chatMessages.style.setProperty('background-repeat',img?'no-repeat':'','important');
    chatMessages.style.setProperty('background-color',(!img&&col)?col:'','important');
  }
}
nkApplySettingsToChat();
addEventListener('konnekt:settings-saved',nkApplySettingsToChat);
addEventListener('konnekt:settings-reset',nkApplySettingsToChat);

/* Chat colour pick = clear image */
document.addEventListener('click',e=>{
  const circle=e.target.closest('#chatColorList .color-circle');
  if(!circle)return;
  const color=circle.getAttribute('aria-label');
  const s=nkGetSettings();
  s.chatColor={...(s.chatColor||{}),color};
  if(s.chatTheme)delete s.chatTheme.backgroundImage;
  nkSetSettings(s);
  window.__konnektChanged=window.__konnektChanged||{};
  window.__konnektChanged.chatTheme={backgroundImage:null};
  window.__konnektChanged.chatColor={color};
  nkApplySettingsToChat();
},true);

/* Chat background image pick = appended input, direct save */
document.addEventListener('click',e=>{
  if(!e.target.closest('#openChatBackground'))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();

  const input=document.createElement('input');
  input.type='file';input.accept='image/*';
  input.style.display='none';
  document.body.appendChild(input);

  input.addEventListener('change',()=>{
    const file=input.files?.[0];
    input.remove();
    if(!file)return;

    const reader=new FileReader();
    reader.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        for(const max of [720,480]){
          const scale=Math.min(1,max/Math.max(img.width,img.height));
          const cv=document.createElement('canvas');
          cv.width=Math.round(img.width*scale);
          cv.height=Math.round(img.height*scale);
          cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
          const data=cv.toDataURL('image/jpeg',.7);
          try{
            const s=nkGetSettings();
            s.chatTheme={...(s.chatTheme||{}),backgroundImage:data};
            if(s.chatColor)delete s.chatColor.color;
            nkSetSettings(s);
            window.__konnektChanged=window.__konnektChanged||{};
            window.__konnektChanged.chatTheme={backgroundImage:data};
            window.__konnektChanged.chatColor={color:null};
            nkApplySettingsToChat();
            return;
          }catch(err){}
        }
        alert('Image too large. Pick smaller image.');
      };
      img.onerror=()=>alert('That image could not be opened. Pick another image.');
      img.src=reader.result;
    };
    reader.onerror=()=>alert('That image could not be opened. Pick another image.');
    reader.readAsDataURL(file);
  });

  input.addEventListener('cancel',()=>input.remove());
  input.click();
},true);

function nkClearAllMessages(){
  $$('.msg-row',chatMessages).forEach(r=>r.remove());
  $$('.chat-item .chat-last-message').forEach(el=>el.textContent='');
}
function nkDeleteAllChats(){
  const first=$('.chat-item:not(.hide-group)',chatContainer);
  if(first)window.__nkChatTemplate=first.cloneNode(true);
  nkClearAllMessages();
  $$('.chat-item',chatContainer).forEach(i=>{if(!nkIsGroupItem(i))i.remove()});
  drafts={};saveDrafts();
  hasSeenList=false;
  try{localStorage.removeItem('konnekt_has_chats')}catch(e){}
  applyEmptyState();closeChat();
}
addEventListener('konnekt:clear-all-chats',nkClearAllMessages);
addEventListener('konnekt:delete-all-chats',nkDeleteAllChats);
window.nkMarkHasChats=function(){
  hasSeenList=true;
  try{localStorage.setItem('konnekt_has_chats','1')}catch(e){}
  applyEmptyState();
  if(chatContainer)chatContainer.style.display='flex';
};
try{
  if(localStorage.getItem('konnekt_chats_deleted_at'))nkDeleteAllChats();
  else if(localStorage.getItem('konnekt_chats_cleared_at'))nkClearAllMessages();
}catch(e){}
nkApplySettingsToChat();
addEventListener('konnekt:settings-saved',nkApplySettingsToChat);
addEventListener('konnekt:settings-reset',nkApplySettingsToChat);

/* PATCH I v4: pick chat colour = clear saved background image */
document.addEventListener('click',e=>{
  const circle=e.target.closest('#chatColorList .color-circle');
  if(!circle)return;
  const color=circle.getAttribute('aria-label');
  /* Clear image for saved settings + pending Save */
  try{
    const s=nkGetSettings();
    if(s.chatTheme)delete s.chatTheme.backgroundImage;
    localStorage.setItem('konnekt_settings',JSON.stringify(s));
  }catch(err){}
  window.__konnektChanged=window.__konnektChanged||{};
  window.__konnektChanged.chatTheme={backgroundImage:null};
  window.__konnektChanged.chatColor={color};
  /* Preview immediately */
  if(chatMessages){
    chatMessages.style.setProperty('background-image','none','important');
    chatMessages.style.setProperty('background-color',color,'important');
  }
},true);
nkApplySettingsToChat();
addEventListener('konnekt:settings-saved',nkApplySettingsToChat);

function nkClearAllMessages(){
  $$('.msg-row',chatMessages).forEach(r=>r.remove());
  $$('.chat-item .chat-last-message').forEach(el=>el.textContent='');
}
function nkDeleteAllChats(){
  const first=$('.chat-item:not(.hide-group)',chatContainer);
  if(first)window.__nkChatTemplate=first.cloneNode(true);
  nkClearAllMessages();
  $$('.chat-item',chatContainer).forEach(i=>{if(!nkIsGroupItem(i))i.remove()});
  drafts={};saveDrafts();
  hasSeenList=false;
  try{localStorage.removeItem('konnekt_has_chats')}catch(e){}
  applyEmptyState();closeChat();
}
addEventListener('konnekt:clear-all-chats',nkClearAllMessages);
addEventListener('konnekt:delete-all-chats',nkDeleteAllChats);
window.nkMarkHasChats=function(){
  hasSeenList=true;
  try{localStorage.setItem('konnekt_has_chats','1')}catch(e){}
  applyEmptyState();
  if(chatContainer)chatContainer.style.display='flex';
};
// If delete/clear happen before chat JS load, apply am on load
try{
  if(localStorage.getItem('konnekt_chats_deleted_at'))nkDeleteAllChats();
  else if(localStorage.getItem('konnekt_chats_cleared_at'))nkClearAllMessages();
}catch(e){}

/* PATCH E2: IN-APP SOUND / VIBRATE / SHOW GATE */
(function(){
  if(window.__nkNotifGate)return;window.__nkNotifGate=true;
  const getS=()=>{try{return JSON.parse(localStorage.getItem('konnekt_settings')||'{}')}catch(e){return{}}};
  const on=k=>getS().notifications?.[k]!==false;
  window.nkInAppOn=on;
  const isPWA=()=>window.navigator.standalone||matchMedia('(display-mode: standalone)').matches;

  /* All vibrate follow inapp-vibrate, including call */
  if(navigator.vibrate&&!navigator.__nkVibrateGate){
    const oldVibrate=navigator.vibrate.bind(navigator);
    navigator.vibrate=p=>on('inapp-vibrate')?oldVibrate(p):false;
    navigator.__nkVibrateGate=true;
  }
  const oldSend=window.nkPlaySendSound;
  if(oldSend)window.nkPlaySendSound=()=>{if(on('inapp-sound'))oldSend()};
  const oldNotify=window.nkPlayNotifySound;
  if(oldNotify)window.nkPlayNotifySound=()=>{if(on('inapp-sound'))oldNotify()};

  const oldShow=window.nkShowIosNotify;
  if(oldShow)window.nkShowIosNotify=function(name,msg,user,initials){
    if(document.hidden&&isPWA()&&getS().notifications?.['msg-show']===true&&'Notification'in window&&Notification.permission==='granted'){
      try{new Notification(name||'Konnekt',{body:msg||'New message',silent:!on('msg-sound')})}catch(e){}
      return;
    }
    if(!on('inapp-show'))return;
    if(on('inapp-sound'))return oldShow(name,msg,user,initials);
    const banner=document.querySelector('#nkSureNotify');if(!banner)return;
    document.querySelector('#nkSureName').textContent=name||'Konnekt';
    document.querySelector('#nkSureMsg').textContent=msg||'New message';
    if(initials)document.querySelector('#nkSureAva').textContent=initials;
    banner.dataset.notifyUser=user||'alex';banner.style.display='flex';
    requestAnimationFrame(()=>{banner.style.opacity='1';banner.style.transform='translateX(-50%) translateY(0)'});
    if(on('inapp-vibrate'))try{navigator.vibrate(70)}catch(e){}
    clearTimeout(banner._nkTimer);
    banner._nkTimer=setTimeout(()=>{banner.style.opacity='0';banner.style.transform='translateX(-50%) translateY(-16px)';setTimeout(()=>banner.style.display='none',300)},4000);
  };
  console.log('NK NOTIF GATE READY');
})();
/* PATCH F: BUBBLE TAIL COLOUR FOLLOW SETTINGS */
(function(){
  function applyBubbleTail(){
    let s={};
    try{s=JSON.parse(localStorage.getItem('konnekt_settings')||'{}')}catch(e){}
    const root=document.documentElement;
    if(s.senderBubble?.color)root.style.setProperty('--nk-sender-bubble',s.senderBubble.color);
    else root.style.removeProperty('--nk-sender-bubble');
    if(s.receiverBubble?.color)root.style.setProperty('--nk-receiver-bubble',s.receiverBubble.color);
    else root.style.removeProperty('--nk-receiver-bubble');
  }
  applyBubbleTail();
  addEventListener('konnekt:settings-saved',applyBubbleTail);
  addEventListener('konnekt:settings-reset',applyBubbleTail);
  console.log('NK BUBBLE TAIL READY');
})();
/* PATCH G: DELETED/CLEARED CHATS NO COME BACK */
(function(){
  if(window.__nkNoComeBack)return;window.__nkNoComeBack=true;
  const deleted=()=>!!localStorage.getItem('konnekt_chats_deleted_at');
  const cleared=()=>!!localStorage.getItem('konnekt_chats_cleared_at');
  let busy=false;

  function enforce(){
    if(busy)return;busy=true;
    try{
      if(deleted()){
        document.querySelectorAll('.chat-item').forEach(el=>el.remove());
      }
      if(cleared()){
        document.querySelectorAll('.chat-messages').forEach(box=>{
          box.querySelectorAll('.msg-row').forEach(el=>el.remove());
        });
        document.querySelectorAll('.chat-item .chat-last-message').forEach(el=>{
          if(el.textContent.trim())el.textContent='';
        });
        document.querySelectorAll('.chat-item .chat-unread').forEach(el=>el.remove());
      }
    }finally{busy=false}
  }
  enforce();
  new MutationObserver(()=>{if(deleted()||cleared())enforce()})
    .observe(document.body,{childList:true,subtree:true});

  /* Your own new message end the cleared state */
  document.addEventListener('click',e=>{
    if(e.target.closest('#sendBtn,.send-btn,[data-send]')){
      localStorage.removeItem('konnekt_chats_cleared_at');
    }
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.closest('#msgInput,.msg-input')){
      localStorage.removeItem('konnekt_chats_cleared_at');
    }
  },true);
  console.log('NK NO COME BACK READY');
})();

/* NK BADGES PREVIEW - connection JS go call these later */
window.nkSetChatsCount=function(n){
  const b=document.getElementById('chatsCountBadge');
  if(!b)return;
  n=Number(n)||0;
  b.hidden=n<=0;
  b.textContent=n>99?'99+':String(n);
};
window.nkSetMomentsDot=function(show){
  const d=document.getElementById('momentsDotBadge');
  if(d)d.hidden=!show;
};

/* Preview only, remove when connection JS enter */
nkSetChatsCount(5);
nkSetMomentsDot(true);