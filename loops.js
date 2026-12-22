document.addEventListener('DOMContentLoaded', () => {
  // ===== STORAGE =====
  let campus = JSON.parse(localStorage.getItem('loop_campus') || '[]');
  let general = JSON.parse(localStorage.getItem('loop_general') || '[]');
  let myLoops = JSON.parse(localStorage.getItem('loop_my') || '[]');
  let myVotes = JSON.parse(localStorage.getItem('loop_votes') || '{}');
  let commentsData = JSON.parse(localStorage.getItem('loop_comments') || '{}');
  let currentCommentPostId = null;
  let rotIndex = 0;
  let activeType = localStorage.getItem('loop_active') || 'general';
  let selectedTag = null;
  let appealPostId = null;

  const HIDE_ROTATING = true;
  const HIDE_AT_DOWNVOTES = 3;

  // ===== CAMPUS NAME: switch.js owns it =====
  function getUserCampus() {
    try {
      if (window.CampusSwitch && typeof window.CampusSwitch.getCampusName === 'function') {
        const n = (window.CampusSwitch.getCampusName() || '').trim();
        if (n) return n;
      }
    } catch (e) {}
    try {
      const raw = localStorage.getItem('loop_campus_state');
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.name && String(s.name).trim() && !s.skipped) return String(s.name).trim();
        if (s && s.skipped) return null;
      }
    } catch (e) {}
    if (localStorage.getItem('loop_campus_skipped') === 'true') return null;
    const direct = (localStorage.getItem('loop_user_campus') || '').trim();
    return direct || null;
  }
  function hasCampus() { return !!getUserCampus(); }
  let userCampus = getUserCampus();

  const PAGE_SIZE = 3;
  let visibleCount = PAGE_SIZE, isLoadingMore = false, hasOfflineError = false;
  const $ = id => document.getElementById(id);
  const feedEl = $('feed'), myEl = $('myPosts'), postsListEl = $('postsList');
  const emptyCampusEl = $('emptyCampus'), emptyGeneralEl = $('emptyGeneral'), emptyState = $('emptyState');
  const loadMoreEl = $('loadMore'), noInternetEl = $('noInternet'), endOfFeedEl = $('endOfFeed');
  const viewFeed = $('viewFeed'), viewProf = $('viewProfile'), viewNew = $('viewNew');
  const popOverlay = $('popOverlay'), commentOverlay = $('commentOverlay'), loader = $('loader');
  const shareOverlay = $('shareOverlay'), appealOverlay = $('appealOverlay');
  const showEl = el => { if (el) { el.classList.remove('hidden'); el.style.display = 'flex'; } };
  const hideEl = el => { if (el) { el.classList.add('hidden'); el.style.display = 'none'; } };
  function showEmpty() {
    if (emptyCampusEl || emptyGeneralEl) {
      if (activeType === 'campus') { showEl(emptyCampusEl); hideEl(emptyGeneralEl); }
      else { hideEl(emptyCampusEl); showEl(emptyGeneralEl); }
      hideEl(emptyState);
    } else showEl(emptyState);
  }
  function hideEmpty() { hideEl(emptyCampusEl); hideEl(emptyGeneralEl); hideEl(emptyState); }
  function showLoading() { showEl(loadMoreEl); hideEl(noInternetEl); hideEl(endOfFeedEl); }
  function hideLoading() { hideEl(loadMoreEl); }
  function showNoInternet() { hideEl(loadMoreEl); showEl(noInternetEl); hideEl(endOfFeedEl); hasOfflineError = true; }
  function hideNoInternet() { hideEl(noInternetEl); hasOfflineError = false; }
  function showEnd() { hideEl(loadMoreEl); hideEl(noInternetEl); showEl(endOfFeedEl); }
  function hideEnd() { hideEl(endOfFeedEl); }
  function isOffline() { return window.__forceOffline === true || !navigator.onLine; }
  function resetPagination() { visibleCount = PAGE_SIZE; isLoadingMore = false; hideLoading(); hideNoInternet(); hideEnd(); }
  const save = () => {
    localStorage.setItem('loop_campus', JSON.stringify(campus));
    localStorage.setItem('loop_general', JSON.stringify(general));
    localStorage.setItem('loop_my', JSON.stringify(myLoops));
    localStorage.setItem('loop_votes', JSON.stringify(myVotes));
    localStorage.setItem('loop_comments', JSON.stringify(commentsData));
    localStorage.setItem('loop_active', activeType);
  };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const icon = () => { if (typeof lucide !== 'undefined') lucide.createIcons({ attrs: { "stroke-width": 1.7 } }); };
  const bind = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
  // NEW: all sends pass connection queue first.
  // Core never ready? ConnectLoops queue am, flush on konnekt:ready.
  // ConnectLoops no dey? Fall back direct core.
  const sendCore = (action, payload) =>
    window.ConnectLoops?.send ? window.ConnectLoops.send(action, payload)
                              : window.Konnekt?.send(action, payload);

  document.querySelectorAll('.tag-opt').forEach(btn => {
    btn.onclick = () => {
      const tag = btn.dataset.tag;
      if (selectedTag === tag) { selectedTag = null; btn.classList.remove('selected'); }
      else { selectedTag = tag; document.querySelectorAll('.tag-opt').forEach(b => b.classList.remove('selected')); btn.classList.add('selected'); }
    };
  });

  function getTopWinner(list) {
    if (!list.length) return null;
    const cands = list.filter(p => (p.down || 0) === 0 && (p.up || 0) >= 1);
    if (!cands.length) return null;
    let max = cands[0]; cands.forEach(p => { if (p.up > max.up) max = p; });
    return max;
  }
  function buildRotData() {
    const list = activeType === 'campus' ? campus : general;
    const topPost = getTopWinner(list);
    let base = [
      { html: `<h4><i data-lucide="activity"></i> LIVE NOW</h4><b>12 online • 89 loops today</b><p>Anonymous herd active</p>` },
      { html: `<h4><i data-lucide="lightbulb"></i> QUESTION</h4><b>Most annoying in library?</b><p>Answer anonymously</p><button id="answerPrompt" style="margin-top:10px;border:none;background:#fff;color:#000;padding:8px 14px;border-radius:999px;font-weight:700;font-size:12px;cursor:pointer;display:flex;gap:6px;align-items:center"><i data-lucide="pen-line"></i> Answer</button>` },
      { html: `<h4><i data-lucide="bar-chart-3"></i> POLL</h4><b>Coffee vs Energy?</b><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px"><button data-poll="c" style="display:flex;justify-content:space-between;width:100%;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.06);color:#fff;font-weight:600;cursor:pointer"><span>Coffee</span><span>62%</span></button><button data-poll="e" style="display:flex;justify-content:space-between;width:100%;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.06);color:#fff;font-weight:600;cursor:pointer"><span>Energy</span><span>38%</span></button></div>` }
    ];
    if (topPost) base.push({ html: `<h4><i data-lucide="trophy"></i> TOP 7 DAYS • ${topPost.up} up</h4><b>${esc(topPost.text.slice(0, 60))}...</b><p>#${esc(topPost.tag || 'top')} • No downvotes</p><button data-view-top="${topPost.id}" style="margin-top:10px;border:none;background:#fff;color:#000;padding:8px 14px;border-radius:999px;font-weight:700;font-size:12px;cursor:pointer"><i data-lucide="eye"></i> View</button>` });
    else base.push({ html: `<h4><i data-lucide="trophy"></i> TOP 7 DAYS</h4><b>No winner yet</b><p>Only upvotes for 7 days enters here</p>` });
    return base;
  }
  function renderRot() {
    if (HIDE_ROTATING) { $('mobileRotWrap')?.classList.add('hidden'); $('deskWrap')?.classList.add('hidden'); return; }
    if (!$('mobileRot') || !$('deskRot')) return;
    const rotData = buildRotData();
    if (rotIndex >= rotData.length) rotIndex = 0;
    $('mobileRot').innerHTML = rotData[rotIndex].html;
    $('deskRot').innerHTML = rotData[rotIndex].html;
    const dots = rotData.map((_, i) => `<span class="${i === rotIndex ? 'active' : ''}"></span>`).join('');
    if ($('mobileDots')) $('mobileDots').innerHTML = dots;
    if ($('deskDots')) $('deskDots').innerHTML = dots;
    icon();
    const ap = $('answerPrompt');
    if (ap) ap.onclick = () => { openNew(); const inp = $('postInput'); if (inp) { inp.value = "Library ick: "; $('char').textContent = String(inp.value.length); $('openSelector').disabled = false; } };
    document.querySelectorAll('[data-poll]').forEach(b => { b.onclick = () => { document.querySelectorAll('[data-poll]').forEach(x => { x.style.background = 'rgba(255,255,255,.06)'; x.style.color = '#fff'; }); b.style.background = '#fff'; b.style.color = '#000'; }; });
    document.querySelectorAll('[data-view-top]').forEach(b => { b.onclick = () => { const el = document.querySelector(`[data-post-id="${b.dataset.viewTop}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
  }
  const nextRot = () => { if (HIDE_ROTATING) return; rotIndex = (rotIndex + 1) % buildRotData().length; renderRot(); };
  const prevRot = () => { if (HIDE_ROTATING) return; const len = buildRotData().length; rotIndex = (rotIndex - 1 + len) % len; renderRot(); };
  if (!HIDE_ROTATING) setInterval(nextRot, 20000);
  function checkUnlock() {
    $('mobileRotWrap')?.classList.add('hidden');
    $('deskWrap')?.classList.add('hidden');
  }

  function setActiveType(type, resetPage = true) {
    userCampus = getUserCampus();
    if (type === 'campus' && !hasCampus()) type = 'general';
    activeType = type; save();
    if (resetPage) resetPagination();
    const isCampus = type === 'campus';
    $('tabCampus')?.classList.toggle('active', isCampus);
    $('tabGeneral')?.classList.toggle('active', !isCampus);
    const dot = $('dotType'); if (dot) dot.className = 'dot ' + (isCampus ? 'campus' : 'general');
    if ($('herdLabel')) $('herdLabel').textContent = isCampus ? 'My Herd • Campus' : 'Everywhere • General';
    if ($('newTitle')) $('newTitle').textContent = isCampus ? 'New Loop • Campus' : 'New Loop • General';
    const tabC = $('tabCampus');
    if (tabC) { tabC.style.display = hasCampus() ? '' : 'none'; tabC.disabled = !hasCampus(); }
    renderRot();
  }
  function isOwner(postId) { return myLoops.some(m => String(m.id) === String(postId)); }
  function getVisibleList() {
    const list = activeType === 'campus' ? campus : general;
    const filtered = list.filter(p => (p.down || 0) < HIDE_AT_DOWNVOTES);
    return { filtered, total: filtered.length };
  }

  function renderFeed() {
    if (!feedEl) return;
    const container = postsListEl || feedEl;
    container.querySelectorAll('.post').forEach(p => p.remove());
    if (postsListEl) feedEl.querySelectorAll(':scope > .post').forEach(p => p.remove());
    const { filtered } = getVisibleList();
    if (!filtered.length) { showEmpty(); hideLoading(); hideNoInternet(); hideEnd(); }
    else {
      hideEmpty();
      filtered.slice(0, visibleCount).forEach(p => {
        const v = myVotes[p.id], cCount = (commentsData[p.id] || []).length;
        const d = document.createElement('div');
        d.className = 'post ' + (activeType === 'campus' ? 'campus' : 'general');
        d.setAttribute('data-post-id', p.id);
        d.setAttribute('data-loop-card', '');
        d.setAttribute('data-loop-id', p.id);
        const tagHtml = p.tag ? `<span class="loop-tag">#${esc(p.tag)}</span>` : '';
        d.innerHTML = `
          <div class="loop-top">${tagHtml}<button data-share="${p.id}" class="share-btn"><i data-lucide="share-2" style="width:14px"></i></button></div>
          <div class="meta"><i data-lucide="clock-3" style="width:12px"></i> anon • <span data-loop-time>${esc(p.time)}</span> • <span class="dot ${activeType === 'campus' ? 'campus' : 'general'}" style="width:6px;height:6px"></span> ${activeType}</div>
          <div class="txt" data-loop-text>${esc(p.text)}</div>
          <div class="acts">
            <button data-up="${p.id}" data-connect="loops.upvote" class="${v === 'up' ? 'upvoted' : ''}"><i data-lucide="arrow-up" style="width:16px"></i> <span data-loop-upvotes>${p.up}</span></button>
            <span class="score">${p.up - (p.down || 0)}</span>
            <button data-down="${p.id}" data-connect="loops.downvote" class="${v === 'down' ? 'downvoted' : ''}"><i data-lucide="arrow-down" style="width:16px"></i> <span data-loop-downvotes>${p.down || 0}</span></button>
            <button data-comment="${p.id}" data-connect="loops.comments" style="margin-left:auto"><i data-lucide="message-circle" style="width:16px"></i> <span data-loop-comments-count>${cCount}</span></button>
          </div>`;
        container.appendChild(d);
      });
      if (!hasOfflineError) {
        if (visibleCount >= filtered.length) { hideLoading(); hideNoInternet(); showEnd(); }
        else { hideNoInternet(); hideEnd(); hideLoading(); }
      }
    }
    container.querySelectorAll('[data-up]').forEach(b => { b.onclick = () => vote(b.dataset.up, 'up'); });
    container.querySelectorAll('[data-down]').forEach(b => { b.onclick = () => vote(b.dataset.down, 'down'); });
    container.querySelectorAll('[data-comment]').forEach(b => { b.onclick = () => openComments(b.dataset.comment); });
    container.querySelectorAll('[data-share]').forEach(b => { b.onclick = () => openShare(b.dataset.share); });
    ['topCount', 'deskCount', 'rightCount'].forEach(id => { if ($(id)) $(id).textContent = String(myLoops.length); });
    checkUnlock(); icon();
  }
  function vote(id, dir) {
    const p = [...campus, ...general].find(x => String(x.id) === String(id));
    if (!p) return;
    const cur = myVotes[id];
    if (cur === dir) { if (dir === 'up') p.up--; else p.down--; delete myVotes[id]; }
    else { if (cur === 'up') p.up--; if (cur === 'down') p.down--; if (dir === 'up') p.up++; else p.down = (p.down || 0) + 1; myVotes[id] = dir; }
    save(); renderFeed(); renderMy(); renderRot();
    sendCore(dir === 'up' ? 'loops.upvote' : 'loops.downvote', { loopId: id });
  }

  function loadMorePosts() {
    if (isLoadingMore) return;
    const { filtered } = getVisibleList();
    if (visibleCount >= filtered.length) return;
    if (isOffline()) { showNoInternet(); return; }
    isLoadingMore = true; showLoading();
    setTimeout(() => { visibleCount += PAGE_SIZE; isLoadingMore = false; hideLoading(); hideNoInternet(); renderFeed(); }, 800);
  }
  function retryLoad() {
    if (isOffline()) { showNoInternet(); return; }
    hideNoInternet(); loadMorePosts();
    if (visibleCount >= getVisibleList().filtered.length) renderFeed();
  }
  if (viewFeed) viewFeed.addEventListener('scroll', () => {
    if (!viewFeed.classList.contains('active')) return;
    if (viewFeed.scrollTop + viewFeed.clientHeight >= viewFeed.scrollHeight - 120) loadMorePosts();
  }, { passive: true });
  bind('retryLoadBtn', retryLoad);
  let touchStartY = 0;
  if (viewFeed) {
    viewFeed.addEventListener('touchstart', e => { touchStartY = e.touches[0].clientY; }, { passive: true });
    viewFeed.addEventListener('touchend', e => {
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (hasOfflineError && Math.abs(dy) > 40) retryLoad();
    }, { passive: true });
  }
  window.addEventListener('online', () => { if (hasOfflineError) retryLoad(); });
  window.addEventListener('offline', () => { if (visibleCount < getVisibleList().filtered.length) showNoInternet(); });

  function renderMy() {
    if (!myEl) return;
    if (!myLoops.length) { myEl.innerHTML = `<div style="padding:40px;text-align:center;opacity:.4">No loops</div>`; updateTopStats(); return; }
    myEl.innerHTML = '';
    myLoops.forEach((p, i) => {
      const full = [...campus, ...general].find(x => String(x.id) === String(p.id)) || { up: 0, down: 0 };
      const cCount = (commentsData[p.id] || []).length;
      const isHidden = (full.down || 0) >= HIDE_AT_DOWNVOTES;
      const d = document.createElement('div');
      d.className = 'post ' + (p.target === 'Campus' ? 'campus' : 'general');
      d.setAttribute('data-loop-card', ''); d.setAttribute('data-loop-id', p.id);
      const tagHtml = p.tag ? `<span class="loop-tag">#${esc(p.tag)}</span>` : '';
      const hiddenHtml = isHidden ? `<div class="hidden-state"><b>HIDDEN - 3 downvotes</b><p>Community hid this - only you see</p><div class="hidden-actions"><button data-del="${i}" data-connect="loops.delete">Delete</button><button data-appeal="${p.id}">Appeal</button></div></div>` : '';
      d.innerHTML = `
        <div class="loop-top">${tagHtml}<button data-del="${i}" data-connect="loops.delete" style="border:none;background:rgba(255,255,255,.08);color:#FF453A;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;cursor:pointer"><i data-lucide="trash-2" style="width:14px"></i></button></div>
        <div class="meta">You • <span data-loop-time>${esc(p.time)}</span> • ${p.target} ${isHidden ? '<span style="background:#FF453A;color:#fff;font-size:8px;padding:2px 6px;border-radius:999px">HIDDEN</span>' : ''}</div>
        <div class="txt" data-loop-text>${esc(p.text)}</div>
        <div class="my-stats">
          <span><i data-lucide="arrow-up" style="width:12px"></i> <span data-loop-upvotes>${full.up || 0}</span></span>
          <span><i data-lucide="arrow-down" style="width:12px"></i> <span data-loop-downvotes>${full.down || 0}</span></span>
          <span data-mycomment="${p.id}" data-connect="loops.comments" style="cursor:pointer"><i data-lucide="message-circle" style="width:12px"></i> <span data-loop-comments-count>${cCount}</span></span>
        </div>${hiddenHtml}`;
      myEl.appendChild(d);
    });
    if ($('count')) $('count').textContent = `${myLoops.length} posts`;
    myEl.querySelectorAll('[data-del]').forEach(b => { b.onclick = () => {
      const t = myLoops[parseInt(b.dataset.del)]; if (!t) return;
      myLoops.splice(parseInt(b.dataset.del), 1);
      if (t.target === 'Campus') campus = campus.filter(x => String(x.id) !== String(t.id));
      else general = general.filter(x => String(x.id) !== String(t.id));
      save(); renderMy(); renderFeed(); renderRot();
      sendCore('loops.delete', { loopId: t.id });
    }; });
    myEl.querySelectorAll('[data-appeal]').forEach(b => { b.onclick = () => openAppeal(b.dataset.appeal); });
    myEl.querySelectorAll('[data-mycomment]').forEach(b => { b.onclick = () => openComments(b.dataset.mycomment); });
    updateTopStats(); icon();
  }
  function updateTopStats() {
    let up = 0, down = 0, comm = 0;
    myLoops.forEach(p => {
      const f = [...campus, ...general].find(x => String(x.id) === String(p.id));
      if (f) { up += f.up || 0; down += f.down || 0; }
      comm += (commentsData[p.id] || []).length;
    });
    if ($('statUp')) $('statUp').textContent = String(up);
    if ($('statDown')) $('statDown').textContent = String(down);
    if ($('statComment')) $('statComment').textContent = String(comm);
  }

  function openShare(postId) {
    const post = [...campus, ...general].find(x => String(x.id) === String(postId));
    if (!post) return;
    if ($('shareText')) $('shareText').textContent = post.text;
    if ($('shareTag')) { $('shareTag').textContent = post.tag ? '#' + post.tag : ''; $('shareTag').style.display = post.tag ? 'block' : 'none'; }
    if ($('shareUp')) $('shareUp').textContent = '↑' + (post.up || 0);
    if ($('shareDown')) $('shareDown').textContent = '↓' + (post.down || 0);
    const img = $('shareAppIcon'); if (img) { img.src = 'knnockt.png'; img.crossOrigin = 'anonymous'; img.style.display = 'block'; }
    shareOverlay?.classList.add('show');
    const btn = $('saveShareImage');
    if (btn) { btn.classList.remove('saved'); btn.innerHTML = '<i data-lucide="download" style="width:18px"></i>'; icon(); }
  }
  function closeShare() { shareOverlay?.classList.remove('show'); }
  async function saveShareImage() {
    const card = $('shareImageCard'); if (!card) return;
    const btn = $('saveShareImage');
    if (btn) { btn.innerHTML = '<i data-lucide="loader-2" style="width:18px"></i>'; icon(); }
    try {
      const img = $('shareAppIcon');
      if (img) await new Promise(res => { if (img.complete && img.naturalWidth > 0) res(); else { img.onload = res; img.onerror = res; setTimeout(res, 1000); } });
      const canvas = await html2canvas(card, { backgroundColor: '#0A0A0A', scale: 2, useCORS: true, allowTaint: false, logging: false });
      const link = document.createElement('a'); link.download = `konnect-loop-${Date.now()}.png`; link.href = canvas.toDataURL('image/png'); link.click();
      if (btn) { btn.classList.add('saved'); btn.innerHTML = '<i data-lucide="check" style="width:18px"></i>'; icon(); setTimeout(closeShare, 800); }
    } catch (e) { alert('Add html2canvas script'); }
  }

  function openAppeal(postId) { appealPostId = postId; if ($('appealInput')) $('appealInput').value = ''; appealOverlay?.classList.add('show'); icon(); }
  function closeAppeal() { appealOverlay?.classList.remove('show'); appealPostId = null; }

  function openNew() { viewFeed?.classList.remove('active'); viewProf?.classList.remove('active'); viewNew?.classList.add('active'); setTimeout(() => $('postInput')?.focus(), 80); }
  function closeNew() { viewNew?.classList.remove('active'); viewFeed?.classList.add('active'); popOverlay?.classList.remove('show'); }
  bind('mobNew', openNew); bind('deskNew', openNew); bind('deskNew2', openNew);
  bind('emptyPostBtn', openNew); bind('emptyPostBtnCampus', openNew); bind('emptyPostBtnGeneral', openNew);
  bind('emptyExplore', () => { setActiveType('general'); renderFeed(); });
  bind('emptyExploreCampus', () => { setActiveType('general'); renderFeed(); });
  bind('emptyExploreGeneral', () => { setActiveType('campus'); renderFeed(); });
  bind('closeNew', closeNew); bind('closePop', () => popOverlay?.classList.remove('show'));
  bind('closeShare', closeShare); bind('saveShareImage', saveShareImage);
  bind('closeAppeal', closeAppeal);
  if (popOverlay) popOverlay.onclick = e => { if (e.target === popOverlay) popOverlay.classList.remove('show'); };
  if (shareOverlay) shareOverlay.onclick = e => { if (e.target === shareOverlay) closeShare(); };
  if (appealOverlay) appealOverlay.onclick = e => { if (e.target === appealOverlay) closeAppeal(); };

  function getTopCommentIdx(arr) {
    if (!arr?.length) return -1;
    let max = -1, idx = -1;
    arr.forEach((c, i) => { if ((c.likes || 0) > max) { max = c.likes; idx = i; } });
    return max >= 1 ? idx : -1;
  }
  function openComments(id) {
    currentCommentPostId = id;
    if ($('commentTitle')) $('commentTitle').innerHTML = `<i data-lucide="message-circle" style="width:18px"></i> Comments • ${(commentsData[id] || []).length}`;
    renderComments(); commentOverlay?.classList.add('show');
    setTimeout(() => $('commentInput')?.focus(), 100); icon();
    sendCore('loops.comments', { loopId: id });
  }
  function renderComments() {
    const list = $('commentList'); if (!list) return; list.innerHTML = '';
    const arr = commentsData[currentCommentPostId] || [];
    if (!arr.length) { list.innerHTML = `<div style="padding:30px;text-align:center;opacity:.4">No comments</div>`; return; }
    const topIdx = getTopCommentIdx(arr);
    arr.forEach((c, i) => {
      const d = document.createElement('div');
      d.className = 'comment-item';
      d.setAttribute('data-comment-card', '');
      d.setAttribute('data-comment-id', c.id || i);
      const opHtml = c.isOwner ? `<span class="op-badge">OP</span>` : '';
      const topHtml = i === topIdx ? `<span class="top-badge">TOP</span>` : '';
      d.innerHTML = `
        <div class="meta">anon ${opHtml} ${topHtml} • <span data-comment-time>${esc(c.time)}</span></div>
        <div class="txt" data-comment-text>${esc(c.text)}</div>
        <div class="c-actions"><button class="c-heart ${c.likedByMe ? 'liked' : ''}" data-cidx="${i}" data-connect="loops.comment.like"><i data-lucide="heart" style="width:14px"></i> <span>${c.likes || 0}</span></button></div>`;
      list.appendChild(d);
    });
    list.querySelectorAll('.c-heart').forEach(btn => { btn.onclick = () => {
      const cm = commentsData[currentCommentPostId][parseInt(btn.dataset.cidx)];
      if (!cm) return;
      if (!cm.likedByMe) { cm.likes = (cm.likes || 0) + 1; cm.likedByMe = true; }
      else { cm.likes = Math.max(0, (cm.likes || 0) - 1); cm.likedByMe = false; }
      save(); renderComments();
      sendCore('loops.comment.like', { loopId: currentCommentPostId, commentId: cm.id || btn.dataset.cidx });
    }; });
    list.scrollTop = list.scrollHeight; icon();
  }
  function sendComment() {
    const inp = $('commentInput'); if (!inp) return;
    const txt = inp.value.trim(); if (!txt || !currentCommentPostId) return;
    if (!commentsData[currentCommentPostId]) commentsData[currentCommentPostId] = [];
    commentsData[currentCommentPostId].push({ text: txt, time: 'now', isOwner: isOwner(currentCommentPostId), likes: 0, likedByMe: false });
    inp.value = ''; save(); renderComments(); renderFeed(); renderMy();
    sendCore('loops.comment', { loopId: currentCommentPostId, text: txt });
  }
  bind('closeComment', () => commentOverlay?.classList.remove('show'));
  bind('sendComment', sendComment);
  const cIn = $('commentInput'); if (cIn) cIn.onkeydown = e => { if (e.key === 'Enter') sendComment(); };

  bind('myLoopsBtn', () => { viewFeed?.classList.remove('active'); viewProf?.classList.add('active'); renderMy(); });
  bind('goProfileDesk', () => { viewFeed?.classList.remove('active'); viewProf?.classList.add('active'); renderMy(); });
  bind('backBtn', () => { viewProf?.classList.remove('active'); viewFeed?.classList.add('active'); renderFeed(); });
  bind('goFeedDesk', () => { viewProf?.classList.remove('active'); viewFeed?.classList.add('active'); renderFeed(); });
  bind('nextBtn', nextRot); bind('prevBtn', prevRot); bind('dNext', nextRot); bind('dPrev', prevRot);

  const postInput = $('postInput'), charEl = $('char'), openSel = $('openSelector');
  if (postInput) postInput.oninput = e => { if (charEl) charEl.textContent = String(e.target.value.length); if (openSel) openSel.disabled = !e.target.value.trim(); };
  function openPostSelector() {
    if (!postInput?.value.trim()) return;
    userCampus = getUserCampus();
    if (!hasCampus()) { postNow('general'); return; }
    if ($('chooseCampus')) $('chooseCampus').style.display = '';
    if ($('chooseGeneral')) $('chooseGeneral').style.display = '';
    if ($('popTitle')) $('popTitle').textContent = `Post to ${userCampus} or General?`;
    popOverlay?.classList.add('show'); icon();
  }
  if (openSel) openSel.onclick = openPostSelector;
  function postNow(t) {
    if (t === 'campus' && !hasCampus()) t = 'general';
    if (loader) loader.style.display = 'block';
    setTimeout(() => {
      const te = $('postInput'); if (!te) return;
      const txt = te.value.trim(); if (!txt) return;
      const id = Date.now();
      const obj = { id, text: txt, time: 'now', up: 1, down: 0, tag: selectedTag };
      myLoops.unshift({ id, text: txt, time: 'now', target: t === 'campus' ? 'Campus' : 'General', tag: selectedTag });
      if (t === 'campus') { campus.unshift(obj); setActiveType('campus'); }
      else { general.unshift(obj); setActiveType('general'); }
      sendCore('loops.post', { text: txt, tag: selectedTag, feed: t });
      te.value = ''; if (charEl) charEl.textContent = '0'; if (openSel) openSel.disabled = true;
      selectedTag = null; document.querySelectorAll('.tag-opt').forEach(b => b.classList.remove('selected'));
      if (loader) loader.style.display = 'none';
      popOverlay?.classList.remove('show'); closeNew(); save(); renderMy(); renderFeed(); renderRot();
    }, 700);
  }
  bind('chooseCampus', () => postNow('campus'));
  bind('chooseGeneral', () => postNow('general'));
  if ($('tabCampus')) $('tabCampus').onclick = () => { setActiveType('campus'); renderFeed(); sendCore('loops.feed', { feed: 'campus' }); };
  if ($('tabGeneral')) $('tabGeneral').onclick = () => { setActiveType('general'); renderFeed(); sendCore('loops.feed', { feed: 'general' }); };

  // ===== PATCH: door for backend/WebSocket data enter loops.js =====
  let pendingNew = [];
  function upsert(list, post) {
    const i = list.findIndex(x => String(x.id) === String(post.id));
    if (i >= 0) list[i] = { ...list[i], ...post };
    else list.unshift(post);
  }
  function showNewPill() {
    const n = pendingNew.length;
    [['newPill','newCount'], ['newPillDesk','newCountDesk']].forEach(([pillId, countId]) => {
      const pill = $(pillId), count = $(countId);
      if (!pill) return;
      pill.classList.toggle('hidden', n === 0);
      if (count) count.textContent = `${n} new loop${n === 1 ? '' : 's'}`;
      pill.onclick = () => {
        pendingNew.forEach(p => upsert(p.feed === 'campus' ? campus : general, p));
        pendingNew = [];
        save(); showNewPill(); renderFeed();
        viewFeed?.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
  }
  function setData(data = {}) {
    if (Array.isArray(data.campus)) campus = data.campus;
    if (Array.isArray(data.general)) general = data.general;
    if (Array.isArray(data.myLoops)) myLoops = data.myLoops;
    if (data.commentsData) commentsData = data.commentsData;
    if (data.myVotes) myVotes = data.myVotes;
    save(); renderFeed(); renderMy();
  }
  function applyEvent(type, p = {}) {
    if (type === 'loops:new') {
      if (isOwner(p.id) || p.feed !== activeType) { upsert(p.feed === 'campus' ? campus : general, p); save(); renderFeed(); }
      else if (!pendingNew.some(x => String(x.id) === String(p.id))) { pendingNew.unshift(p); showNewPill(); }
    }
    if (type === 'loops:voteUpdated') {
      const post = [...campus, ...general].find(x => String(x.id) === String(p.loopId));
      if (post) { post.up = p.up; post.down = p.down; }
      save(); renderFeed(); renderMy();
    }
    if (type === 'loops:commentNew') {
      if (!commentsData[p.loopId]) commentsData[p.loopId] = [];
      if (!commentsData[p.loopId].some(c => String(c.id) === String(p.comment.id)))
        commentsData[p.loopId].push(p.comment);
      save(); renderFeed(); renderMy();
      if (String(currentCommentPostId) === String(p.loopId)) renderComments();
    }
    if (type === 'loops:deleted') {
      campus = campus.filter(x => String(x.id) !== String(p.loopId));
      general = general.filter(x => String(x.id) !== String(p.loopId));
      myLoops = myLoops.filter(x => String(x.id) !== String(p.loopId));
      save(); renderFeed(); renderMy();
    }
    if (type === 'loops:feedData') setData(p);
  }

  window.LoopFeed = {
    setActiveType: t => { setActiveType(t); renderFeed(); },
    renderFeed, renderMy, renderComments,
    setData, applyEvent,
    getActiveType: () => activeType,
    resetPagination,
    getAppealPostId: () => appealPostId,
    closeAppeal,
    getCurrentCommentPostId: () => currentCommentPostId,
    onCampusChanged: () => { userCampus = getUserCampus(); setActiveType(userCampus ? activeType : 'general'); renderFeed(); },
    setUserCampus: name => {
      if (window.CampusSwitch?.switchTo) { window.CampusSwitch.switchTo(name ? 'campus' : 'general'); return; }
      if (name && String(name).toLowerCase() !== 'skipped') {
        localStorage.setItem('loop_user_campus', String(name));
        localStorage.setItem('loop_campus_skipped', 'false'); userCampus = String(name);
      } else {
        localStorage.setItem('loop_user_campus', '');
        localStorage.setItem('loop_campus_skipped', 'true'); userCampus = null;
      }
      if (!userCampus) setActiveType('general');
      renderFeed();
    },
    getUserCampus, hasCampus
  };

  if (!hasCampus()) { activeType = 'general'; localStorage.setItem('loop_active', 'general'); }
  window.addEventListener('storage', e => {
    if (e.key?.startsWith('loop_campus')) { userCampus = getUserCampus(); if (!userCampus) setActiveType('general'); renderFeed(); }
  });
  window.addEventListener('konnekt:campusChanged', () => {
    userCampus = getUserCampus(); if (!userCampus) setActiveType('general'); renderFeed();
  });
  setActiveType(activeType, false); resetPagination(); renderFeed(); renderMy(); renderRot(); icon();
});