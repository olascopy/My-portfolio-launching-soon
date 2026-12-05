// ================================================================
// NK NEW CHAT JS - FIXED - CLEAN - NO CUT - NO GROUP
// FIX: New ID border click MUST open First Name / Last Name / ID background
// FIX: Inject CSS with !important - CSS display:none was blocking overlay
// FIX: Direct click + delegation - both work, no dead bind
// ================================================================
(function(){
  // ---------- 1. INJECT CSS - FORCE OVERLAY TO SHOW ----------
  // Your CSS hides .nk-newchat-overlay, so JS must override with !important
  (function(){
    if(document.getElementById('nk-newchat-fix-css')) return;
    const s=document.createElement('style');
    s.id='nk-newchat-fix-css';
    s.textContent=`
      .nk-newchat-overlay{display:none !important;visibility:hidden !important;opacity:0 !important;pointer-events:none !important;}
      .nk-newchat-overlay.show,.nk-newchat-overlay.open{display:flex !important;visibility:visible !important;opacity:1 !important;pointer-events:auto !important;position:fixed !important;inset:0 !important;z-index:9999 !important;background:rgba(0,0,0,0.6) !important;}
      #nkNewIdOverlay.show,#nkNewIdOverlay.open{z-index:10000 !important;background:#000 !important;}
      #nkUserProfileOverlay.show,#nkUserProfileOverlay.open{z-index:10000 !important;background:#000 !important;}
      .nk-newchat-sheet{width:100%;max-width:520px;margin:auto;background:#0a0a0a;border-radius:20px 20px 0 0;overflow:hidden;display:flex;flex-direction:column;max-height:92vh;}
      @media(min-width:769px){ .nk-newchat-sheet{border-radius:20px;max-height:85vh;} }
      .nk-plus-scroll-area{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:16px;}
      .hide-group{display:none !important;}
      body.nk-lock-scroll{overflow:hidden !important;}
    `;
    document.head.appendChild(s);
  })();

  // ---------- 2. HELPERS ----------
  function refreshIcons(){ if(window.lucide) lucide.createIcons(); }
  function getGradient(name){ const g=["linear-gradient(135deg,#FF6B6B,#EE5A24)","linear-gradient(135deg,#70A1FF,#1E90FF)","linear-gradient(135deg,#7BED9F,#2ED573)","linear-gradient(135deg,#FFA502,#FF7F50)","linear-gradient(135deg,#A29BFE,#6C5CE7)"]; let h=0; const n=name||'User'; for(let i=0;i<n.length;i++) h+=n.charCodeAt(i); return g[h%g.length]; }
  function nkAvatarFromItem(item){
    if(!item) return {hasImage:false,src:'',initials:'U',bg:'#2a2a2a'};
    const av=item.querySelector('.chat-avatar'); const name=item.querySelector('.chat-name')?.textContent||'User';
    const parts=name.trim().split(/\s+/); const initials=(parts.length===1?parts[0][0]:parts[0][0]+parts[parts.length-1][0]).toUpperCase().slice(0,2);
    const img=av?.querySelector('img'); const hasImage=!!(av?.classList.contains('has-image')&&img?.src);
    return {hasImage,src:img?.src||'',initials,bg:av?.style.background||getGradient(name),name};
  }

  // ---------- 3. STATE ----------
  let fakeChats=[], fakeMessagesMap={}, selectedProfileUser=null;
  const mockGlobalUsers=[
    {username:"ola",name:"Ola John",requiresId:false,avatar:"O",id:"111111",gradient:"linear-gradient(135deg,#FF6B6B,#EE5A24)"},
    {username:"king",name:"King David",requiresId:true,avatar:"K",id:"123456",gradient:"linear-gradient(135deg,#70A1FF,#1E90FF)"},
    {username:"testuser",name:"Test User",requiresId:false,avatar:"T",id:"222222",gradient:"linear-gradient(135deg,#7BED9F,#2ED573)"},
    {username:"joshua",name:"joshua",requiresId:true,avatar:"j",id:"333333",gradient:"linear-gradient(135deg,#FFA502,#FF7F50)"},
    {username:"olarenwaju",name:"olarenwaju",requiresId:false,avatar:"o",id:"444444",gradient:"linear-gradient(135deg,#A29BFE,#6C5CE7)"},
  ];
  function searchUsers(q){ if(!q) return {type:"none",results:[]}; if(q.startsWith("@")){ const s=q.slice(1).toLowerCase(); return {type:"global",results:mockGlobalUsers.filter(u=>u.username.toLowerCase().includes(s))}; } return {type:"local",query:q}; }
  function getUserByUsername(u){ const c=(u||'').replace("@","").toLowerCase(); return mockGlobalUsers.find(x=>x.username.toLowerCase()===c)||null; }
  window.nkSearchUsers=searchUsers; window.nkGetUserByUsername=getUserByUsername;

  // ---------- 4. CREATE OVERLAYS IF HTML MISS THEM ----------
  // Your HTML no get these, so JS builds them. NO GROUP inside.
  function ensureOverlays(){
    // --- New Chat Overlay ---
    if(!document.getElementById('nkNewChatOverlay')){
      const d=document.createElement('div');
      d.id='nkNewChatOverlay'; d.className='nk-newchat-overlay'; d.hidden=true;
      d.innerHTML=`
      <div class="nk-newchat-sheet nk-plus-sheet">
        <div class="nk-newchat-header nk-glass-fixed">
          <button id="nkNewChatBackDesktop" class="nk-back-btn nk-desktop-only" type="button"><i data-lucide="arrow-left"></i></button>
          <p class="nk-newchat-title">New Chat</p>
          <button id="nkNewChatClose" class="nk-close-btn" type="button"><i data-lucide="x"></i></button>
        </div>
        <div class="nk-search-wrap nk-glass-fixed-search">
          <div class="nk-search-box nk-line-only"><i data-lucide="search" class="nk-search-icon"></i><input id="nkMainSearchInput" type="text" placeholder="Search @username, name" autocomplete="off"></div>
        </div>
        <div class="nk-plus-scroll-area">
          <div class="nk-up-section">
            <button id="nkNewIdRow" class="nk-newchat-row" type="button">
              <div class="nk-row-icon nk-round-icon"><div class="nk-icon-stack"><i data-lucide="user" class="nk-main-icon"></i><i data-lucide="plus" class="nk-plus-small"></i></div></div>
              <div class="nk-row-info"><p class="nk-row-title">New ID</p><p class="nk-row-sub">Add new contact with 6 digit ID</p></div><i data-lucide="chevron-right" class="nk-chevron"></i>
            </button>
          </div>
          <div id="nkMainSearchResults" class="nk-results" hidden></div>
          <p class="nk-section-title">Recents</p>
          <div class="nk-recents-list" id="nkRecentsList"></div>
          <div id="nkChattedPeopleList" class="nk-recents-list"></div>
        </div>
      </div>`;
      document.body.appendChild(d);
    }
    // --- New ID Overlay - First Name / Last Name / ID ---
    if(!document.getElementById('nkNewIdOverlay')){
      const d=document.createElement('div');
      d.id='nkNewIdOverlay'; d.className='nk-newchat-overlay'; d.hidden=true;
      d.innerHTML=`
      <div class="nk-newchat-sheet">
        <div class="nk-newchat-header">
          <button id="nkNewIdBack" class="nk-back-btn" type="button"><i data-lucide="arrow-left"></i></button>
          <p class="nk-newchat-title">New ID</p>
          <button class="nk-close-btn" data-close-new-id type="button"><i data-lucide="x"></i></button>
        </div>
        <div class="nk-plus-scroll-area">
          <div class="contact-section-border"><label class="nk-input-label">First Name</label><div class="nk-input-line-box"><input id="nkFirstName" type="text" placeholder="First name" autocomplete="off"></div></div>
          <div class="contact-section-border"><label class="nk-input-label">Last Name</label><div class="nk-input-line-box"><input id="nkLastName" type="text" placeholder="Last name" autocomplete="off"></div></div>
          <div class="contact-section-border"><label class="nk-input-label">6-Digit ID</label><div class="nk-input-line-box"><input id="nkIdInput" type="text" inputmode="numeric" placeholder="123456" maxlength="6" autocomplete="off"></div></div>
          <div id="nkKonnektingWrap" class="konnekt-waitlist-success" hidden><p style="color:#fff;font-weight:700;">Konnekting...</p></div>
          <button id="nkNewIdMark" class="nk-next-border" type="button">Konnekt</button>
        </div>
      </div>`;
      document.body.appendChild(d);
    }
    // --- Profile ID Required Overlay ---
    if(!document.getElementById('nkUserProfileOverlay')){
      const d=document.createElement('div');
      d.id='nkUserProfileOverlay'; d.className='nk-newchat-overlay'; d.hidden=true;
      d.innerHTML=`
      <div class="nk-newchat-sheet">
        <div class="nk-newchat-header">
          <button id="nkUserProfileBack" class="nk-back-btn" type="button"><i data-lucide="arrow-left"></i></button>
          <p class="nk-newchat-title" id="nkUserProfileHeaderTitle">New User</p>
          <button id="nkUserProfileClose" class="nk-close-btn" type="button"><i data-lucide="x"></i></button>
        </div>
        <div class="nk-plus-scroll-area" style="align-items:center;text-align:center;">
          <div id="nkProfileBigCircle" class="contact-round-profile"><span id="nkProfileInitial">U</span></div>
          <p id="nkProfileName" style="color:#fff;font-weight:700;margin:12px 0 0;">User</p>
          <p id="nkProfileUsername" style="color:#888;margin:4px 0 0;">@user</p>
          <div class="contact-section-border"><label class="nk-input-label">Enter 6-Digit ID</label><div class="nk-input-line-box"><input id="nkProfileIdInput" type="text" inputmode="numeric" placeholder="123456" maxlength="6" autocomplete="off"></div></div>
          <div id="nkProfileKonnektingWrap" class="konnekt-waitlist-success" hidden><p style="color:#fff;font-weight:700;">Konnekting...</p></div>
          <button id="nkProfileNextBtn" class="nk-next-border" type="button">Next</button>
        </div>
      </div>`;
      document.body.appendChild(d);
    }
    // --- Popup if missing ---
    if(!document.getElementById('nkPopupOverlay')){
      const d=document.createElement('div'); d.id='nkPopupOverlay'; d.className='nk-popup-overlay hidden'; d.hidden=true;
      d.innerHTML=`<div class="nk-popup-box"><p id="nkPopupTitle" class="nk-popup-title">Enter ID</p><p id="nkPopupDesc" class="nk-popup-desc">Please enter 6 digit ID</p><div class="nk-popup-actions"><button id="nkPopupCancelBtn" class="nk-popup-btn secondary">Cancel</button><button id="nkPopupBtn" class="nk-popup-btn">OK</button></div></div>`;
      document.body.appendChild(d);
    }
  }
  ensureOverlays();

  // ---------- 5. OVERLAY HELPERS ----------
  function nkShowOverlay(el){
    if(!el) return;
    el.hidden=false; el.removeAttribute('hidden');
    el.classList.remove('hidden'); el.classList.add('show','open');
    // Force inline too, so no CSS fit block am
    el.style.cssText='display:flex !important;visibility:visible !important;opacity:1 !important;pointer-events:auto !important;position:fixed !important;inset:0 !important;z-index:9999 !important;';
    refreshIcons();
  }
  function nkHideOverlay(el){
    if(!el) return;
    el.hidden=true; el.classList.add('hidden'); el.classList.remove('show','open');
    el.style.cssText='display:none !important;visibility:hidden !important;opacity:0 !important;pointer-events:none !important;';
  }
  function lockBody(){ document.body.classList.add('nk-lock-scroll'); }
  function unlockBody(){ if(!document.querySelector('.nk-newchat-overlay.show')) document.body.classList.remove('nk-lock-scroll'); }
  function showNewChatPopup(t,d){
    const pop=document.getElementById('nkPopupOverlay'); if(!pop) return;
    const pt=document.getElementById('nkPopupTitle'); if(pt) pt.textContent=t;
    const pd=document.getElementById('nkPopupDesc'); if(pd) pd.textContent=d;
    pop.hidden=false; pop.classList.remove('hidden'); pop.classList.add('show'); refreshIcons();
  }
  function hideNewChatPopup(){ const pop=document.getElementById('nkPopupOverlay'); if(!pop) return; pop.hidden=true; pop.classList.remove('show'); pop.classList.add('hidden'); }
  window.nkShowNewChatPopup=showNewChatPopup;

  // ---------- 6. HIDE GROUP EVERYWHERE - NO GROUP ----------
  (function(){
    ['nkNewGroupRow','nkCreateGroupOverlay','nkNewGroupOverlay','nkGroupCreateOverlay','nkGroupPermissionOverlay','emptyCreateGroupBtnMobile','emptyCreateGroupBtn','openCreateGroupWithContactBtn'].forEach(id=>{
      const el=document.getElementById(id); if(el){ el.classList.add('hide-group'); el.hidden=true; el.style.display='none'; }
    });
  })();
  window.openAddMember=function(){ return; };

  // ---------- 7. OPEN / CLOSE NEW CHAT ----------
  function openNewChat(){
    renderChattedList('');
    const si=document.getElementById('nkMainSearchInput'); if(si) si.value='';
    const sr=document.getElementById('nkMainSearchResults'); if(sr){ sr.hidden=true; sr.classList.add('hidden'); sr.innerHTML=''; }
    const rl=document.getElementById('nkRecentsList'); if(rl){ rl.hidden=false; rl.classList.remove('hidden'); rl.style.display=''; }
    const cl=document.getElementById('nkChattedPeopleList'); if(cl){ cl.hidden=false; cl.classList.remove('hidden'); }
    nkShowOverlay(document.getElementById('nkNewChatOverlay')); lockBody(); fixNewChatScroll();
  }
  function closeAllNewChat(){ document.querySelectorAll('.nk-newchat-overlay').forEach(o=>nkHideOverlay(o)); unlockBody(); }
  window.openNewChat=openNewChat; window.closeNewChat=closeAllNewChat;

  // ---------- 8. RENDER RECENTS ----------
  function renderChattedList(filter=''){
    const f=(filter||'').trim();
    const sr=document.getElementById('nkMainSearchResults');
    const rl=document.getElementById('nkRecentsList');
    const cl=document.getElementById('nkChattedPeopleList');
    // @username search
    if(f.startsWith("@")){
      const {results}=searchUsers(f);
      if(sr){ sr.hidden=false; sr.classList.remove('hidden'); sr.classList.add('show'); }
      if(rl) rl.hidden=true; if(cl) cl.hidden=true;
      if(sr){
        if(!results.length) sr.innerHTML=`<div class="nk-empty">No @username found for "${f}"</div>`;
        else {
          let html=''; results.forEach(u=>{
            const badge=u.requiresId?`<span style="font-size:11px;color:#ff9f0a;margin-left:6px;">• Requires ID</span>`:`<span style="font-size:11px;color:#0a84ff;margin-left:6px;">• Direct</span>`;
            html+=`<button class="nk-newchat-row nk-person-row" data-global-username="${u.username}"><div class="nk-row-icon nk-person-avatar" style="background:${u.gradient}"><span>${u.avatar}</span></div><div class="nk-row-info"><p class="nk-row-title">${u.name} ${badge}</p><p class="nk-row-sub">@${u.username}</p></div><i data-lucide="chevron-right"></i></button>`;
          });
          sr.innerHTML=html;
        }
      }
      refreshIcons(); fixNewChatScroll(); return;
    }
    // Normal recents
    if(sr){ sr.hidden=true; sr.classList.add('hidden'); }
    if(rl) rl.hidden=false; if(cl) cl.hidden=false;
    let html=''; const lower=f.toLowerCase();
    // Real chats from #chatContainer - image OR initials + colour, blocked = blur + tag
    document.querySelectorAll('#chatContainer .chat-item').forEach(item=>{
      const name=item.querySelector('.chat-name')?.textContent?.trim()||'User';
      const blocked=item.classList.contains('blocked-item')||item.dataset.blocked==='true';
      if(!lower||name.toLowerCase().includes(lower)){
        const av=nkAvatarFromItem(item);
        const avHtml=av.hasImage?`<span class="nk-recent-ava has-image" style="background:${av.bg}"><img src="${av.src}" alt=""><span>${av.initials}</span></span>`:`<span class="nk-recent-ava" style="background:${av.bg}"><span>${av.initials}</span></span>`;
        html+=`<button class="nk-recent-row ${blocked?'blocked-row':''}" data-chat-name="${name}" data-blocked="${blocked?'true':'false'}">${avHtml}<span class="nk-recent-name">${name}</span>${blocked?'<span class="nk-recent-blocked">Blocked</span>':''}</button>`;
      }
    });
    fakeChats.filter(c=>!lower||c.name.toLowerCase().includes(lower)).forEach(c=>{
      html+=`<button class="nk-recent-row" data-fake-id="${c.id}"><span class="nk-recent-ava" style="background:${c.gradient||getGradient(c.name)}"><span>${c.name[0].toUpperCase()}</span></span><span class="nk-recent-name">${c.name}</span></button>`;
    });
    if(rl) rl.innerHTML=html||(f?`<div class="nk-empty">No results for "${f}"</div>`:`<div class="nk-encryption-only"><p>Messages are end-to-end encrypted. No one outside of this chat, not even Konnekt, can read or listen to them.</p></div>`);
    if(cl) cl.innerHTML='';
    refreshIcons(); fixNewChatScroll();
  }
  window.nkRenderChattedList=renderChattedList;

  function createFakeChatElement(chatObj,subText){
    const initials=(chatObj.name||'U').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    const div=document.createElement('div'); div.className='chat-item nk-fake';
    div.dataset.chat=chatObj.id; div.dataset.type='chat'; div.dataset.userId=chatObj.id; div.dataset.username=chatObj.username||chatObj.name.toLowerCase().replace(/\s+/g,'_');
    div.innerHTML=`<div class="chat-avatar" style="background:${chatObj.gradient||getGradient(chatObj.name)}"><span class="avatar-initials">${initials}</span></div><div class="chat-info"><div class="chat-top-row"><p class="chat-name">${chatObj.name}</p><span class="chat-date">now</span></div><div class="chat-bottom-row"><p class="chat-last-message">${subText||''}</p></div></div>`;
    div.addEventListener('click',()=>{ if(window.openChat) window.openChat(div); });
    document.getElementById('chatContainer')?.prepend(div); return div;
  }
  function openFakeChatBg(id){
    const el=document.querySelector(`#chatContainer .chat-item[data-user-id="${id}"]`);
    if(el&&window.openChat) window.openChat(el);
  }

  // ---------- 9. NEW ID - MAIN FIX ----------
  // Opens background with First Name / Last Name / ID
  function openNewId(){
    const overlay=document.getElementById('nkNewIdOverlay');
    if(!overlay){ console.log('nkNewIdOverlay NOT FOUND'); return; }
    // Keep New Chat behind, New ID on top
    const nc=document.getElementById('nkNewChatOverlay');
    if(nc){ nc.classList.add('show'); nc.hidden=false; }
    // Force show - CSS !important + inline !important
    overlay.hidden=false; overlay.removeAttribute('hidden');
    overlay.classList.remove('hidden'); overlay.classList.add('show','open');
    overlay.style.cssText='display:flex !important;visibility:visible !important;opacity:1 !important;pointer-events:auto !important;position:fixed !important;inset:0 !important;z-index:10000 !important;background:#000 !important;';
    lockBody(); refreshIcons();
    setTimeout(()=>{ document.getElementById('nkFirstName')?.focus(); },150);
  }
  window.openNewId=openNewId;

  // Direct bind - runs after overlay is created
  (function bindNewIdDirect(){
    const btn=document.getElementById('nkNewIdRow');
    if(btn){
      btn.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); openNewId(); });
    }
  })();

  function createFakeChatFromId(){
    const fn=document.getElementById('nkFirstName')?.value.trim()||'User';
    const ln=document.getElementById('nkLastName')?.value.trim()||'';
    const id=document.getElementById('nkIdInput')?.value.trim();
    if(!id){ showNewChatPopup('Enter ID','Please enter 6 digit ID'); return; }
    if(id.length!==6||!/^\d+$/.test(id)){ showNewChatPopup('Invalid ID','ID must be 6 numbers only'); return; }
    const kw=document.getElementById('nkKonnektingWrap'); if(kw){ kw.hidden=false; kw.classList.remove('hidden'); }
    setTimeout(()=>{
      const name=`${fn} ${ln}`.trim();
      const chatObj={id,name,fake:true,gradient:getGradient(name)};
      fakeChats.unshift(chatObj); fakeMessagesMap[id]=[{text:`Chat with ${name} started`,sender:'other'}];
      createFakeChatElement(chatObj,`ID: ${id} - Chat`);
      if(kw){ kw.hidden=true; kw.classList.add('hidden'); }
      nkHideOverlay(document.getElementById('nkNewIdOverlay')); nkHideOverlay(document.getElementById('nkNewChatOverlay')); unlockBody();
      const f=document.getElementById('nkFirstName'); if(f) f.value='';
      const l=document.getElementById('nkLastName'); if(l) l.value='';
      const ii=document.getElementById('nkIdInput'); if(ii) ii.value='';
      openFakeChatBg(id);
    },1200);
  }

  // ---------- 10. PROFILE ID REQUIRED ----------
  function openProfileIdRequired(user){
    selectedProfileUser=user;
    const ht=document.getElementById('nkUserProfileHeaderTitle'); if(ht) ht.textContent=`New @${user.username}`;
    const pn=document.getElementById('nkProfileName'); if(pn) pn.textContent=user.name;
    const pu=document.getElementById('nkProfileUsername'); if(pu) pu.textContent=`@${user.username}`;
    const pi=document.getElementById('nkProfileInitial'); if(pi) pi.textContent=user.avatar;
    const pc=document.getElementById('nkProfileBigCircle'); if(pc) pc.style.background=user.gradient;
    const pii=document.getElementById('nkProfileIdInput'); if(pii) pii.value='';
    const pkw=document.getElementById('nkProfileKonnektingWrap'); if(pkw){ pkw.hidden=true; pkw.classList.add('hidden'); }
    const ov=document.getElementById('nkUserProfileOverlay'); if(!ov) return;
    ov.style.cssText='display:flex !important;visibility:visible !important;opacity:1 !important;pointer-events:auto !important;position:fixed !important;inset:0 !important;z-index:10000 !important;background:#000 !important;';
    ov.hidden=false; ov.classList.add('show','open'); lockBody(); setTimeout(()=>pii?.focus(),150);
  }
  function handleProfileNext(){
    if(!selectedProfileUser){ showNewChatPopup('No user','Select user first'); return; }
    const pii=document.getElementById('nkProfileIdInput'); const entered=pii?.value.trim();
    if(!entered){ showNewChatPopup('Enter ID',`This user @${selectedProfileUser.username} requires 6 digit ID`); return; }
    if(entered.length!==6||!/^\d+$/.test(entered)){ showNewChatPopup('Invalid ID','ID must be 6 numbers'); return; }
    if(entered!==selectedProfileUser.id){ showNewChatPopup('Wrong ID',`Wrong ID for @${selectedProfileUser.username}. Try ${selectedProfileUser.id}`); return; }
    const pkw=document.getElementById('nkProfileKonnektingWrap'); if(pkw){ pkw.hidden=false; pkw.classList.remove('hidden'); }
    setTimeout(()=>{
      const id=selectedProfileUser.id;
      if(!fakeChats.find(c=>c.id===id)){ const o={id,name:selectedProfileUser.name,username:selectedProfileUser.username,gradient:selectedProfileUser.gradient}; fakeChats.unshift(o); fakeMessagesMap[id]=[{text:`Chat with ${o.name} verified`,sender:'other'}]; createFakeChatElement(o,`@${o.username} - ID verified`); }
      if(pkw){ pkw.hidden=true; pkw.classList.add('hidden'); }
      nkHideOverlay(document.getElementById('nkUserProfileOverlay')); nkHideOverlay(document.getElementById('nkNewChatOverlay')); const cid=selectedProfileUser.id; selectedProfileUser=null; unlockBody(); openFakeChatBg(cid);
    },1200);
  }

  // ---------- 11. GLOBAL CLICK - Delegation + Capture (backup) ----------
  // Capture = runs before any other handler fit block am
  document.addEventListener('click', (e)=>{
    // Open New Chat
    if(e.target.closest('#openNewChatBtn')||e.target.closest('[data-open-new-chat]')||e.target.closest('#emptyStartChatBtnMobile')||e.target.closest('#emptyStartChatBtn')){ e.preventDefault(); openNewChat(); return; }
    // Close New Chat
    if(e.target.closest('#nkNewChatClose')||e.target.closest('#nkNewChatBackDesktop')){ nkHideOverlay(document.getElementById('nkNewChatOverlay')); unlockBody(); return; }
    // NEW ID ROW - backup delegation
    if(e.target.closest('#nkNewIdRow')){ e.preventDefault(); e.stopPropagation(); openNewId(); return; }
    // New ID Back / Close
    if(e.target.closest('#nkNewIdBack')||e.target.closest('[data-close-new-id]')){ nkHideOverlay(document.getElementById('nkNewIdOverlay')); lockBody(); return; }
    // New ID Mark
    if(e.target.closest('#nkNewIdMark')){ createFakeChatFromId(); return; }
    // Profile Back / Close
    if(e.target.closest('#nkUserProfileBack')){ nkHideOverlay(document.getElementById('nkUserProfileOverlay')); lockBody(); return; }
    if(e.target.closest('#nkUserProfileClose')){ nkHideOverlay(document.getElementById('nkUserProfileOverlay')); nkHideOverlay(document.getElementById('nkNewChatOverlay')); unlockBody(); return; }
    // Profile Next
    if(e.target.closest('#nkProfileNextBtn')){ handleProfileNext(); return; }
    // Popup OK / Cancel
    if(e.target.closest('#nkPopupBtn')||e.target.closest('#nkPopupCancelBtn')){ hideNewChatPopup(); return; }
    // Global @user
    const g=e.target.closest('[data-global-username]');
    if(g){ const u=getUserByUsername(g.dataset.globalUsername); if(!u) return; if(!u.requiresId){ const id=u.id; if(!fakeChats.find(c=>c.id===id)){ const o={id,name:u.name,username:u.username,gradient:u.gradient}; fakeChats.unshift(o); createFakeChatElement(o,`@${u.username} - Direct chat`); } closeAllNewChat(); openFakeChatBg(id); } else openProfileIdRequired(u); return; }
    // Recent row
    const r=e.target.closest('#nkRecentsList .nk-recent-row');
    if(r){
      if(r.dataset.blocked==='true'||r.classList.contains('blocked-row')){ if(window.openUnblockPopup) window.openUnblockPopup(); else showNewChatPopup('Blocked','Unblock to chat'); return; }
      const name=r.querySelector('.nk-recent-name')?.textContent.trim();
      let found=null;
      document.querySelectorAll('#chatContainer .chat-item').forEach(it=>{ if((it.querySelector('.chat-name')?.textContent||'').trim()===name) found=it; });
      closeAllNewChat();
      if(found&&window.openChat) window.openChat(found);
      else if(r.dataset.fakeId) openFakeChatBg(r.dataset.fakeId);
      return;
    }
    const f=e.target.closest('[data-fake-id]');
    if(f){ closeAllNewChat(); openFakeChatBg(f.dataset.fakeId); return; }
  }, true); // <-- capture true, so no other click fit block am

  // ---------- 12. INPUTS ----------
  document.addEventListener('input', (e)=>{
    if(e.target.id==='nkMainSearchInput'){ renderChattedList(e.target.value); return; }
    if(e.target.id==='nkIdInput'||e.target.id==='nkProfileIdInput'){ e.target.value=e.target.value.replace(/\D/g,'').slice(0,6); return; }
  });
  document.addEventListener('keydown', (e)=>{
    if(e.key!=='Enter') return;
    if(e.target.id==='nkIdInput'){ createFakeChatFromId(); return; }
    if(e.target.id==='nkProfileIdInput'){ handleProfileNext(); return; }
  });
  function fixNewChatScroll(){ document.querySelectorAll('.nk-plus-scroll-area,.nk-results,#nkRecentsList').forEach(el=>{ el.style.overflowY='auto'; el.style.touchAction='pan-y'; }); }
  console.log('NK NEW CHAT FIXED - NO GROUP - New ID opens with !important CSS');
})();