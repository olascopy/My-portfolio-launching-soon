// moments js clean
(function () {
  const momRoot = document.getElementById('pageMoments');
  if (!momRoot) return;

  const mom$ = id => document.getElementById(id);
  const mom$$ = (s, p = momRoot) => [...p.querySelectorAll(s)];

  const momIsMobile =
    /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
    window.innerWidth <= 768;

  const MOM_MAX_SECONDS = 60;
  const MOM_MAX_MOMENTS = 10;
  const MOM_BACKEND_ENABLED = false;
  const MOM_BACKEND_URL = 'backend later';

  // ffmpeg trim
  let momFfmpeg = null;
  let momFfmpegLoading = false;

  async function momGetFFmpeg() {
    if (momFfmpeg) return momFfmpeg;
    if (momFfmpegLoading) {
      while (momFfmpegLoading) {
        await new Promise(r => setTimeout(r, 200));
      }
      return momFfmpeg;
    }

    momFfmpegLoading = true;

    try {
      if (!window.FFmpeg) {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/ffmpeg.js';
          s.onload = res;
          s.onerror = rej;
          document.head.appendChild(s);
        });
      }

      if (!window.FFmpegUtil) {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/umd/index.js';
          s.onload = res;
          s.onerror = rej;
          document.head.appendChild(s);
        });
      }

      const ff = new window.FFmpeg.FFmpeg();
      await ff.load();
      ff.fetchFile = window.FFmpegUtil.fetchFile;
      momFfmpeg = ff;
    } catch (e) {
      console.log('mom ffmpeg fail', e);
    }

    momFfmpegLoading = false;
    return momFfmpeg;
  }

  async function momExportTrimmedVideo(file, start, end) {
    try {
      const ffmpeg = await momGetFFmpeg();
      if (!ffmpeg) return file;

      await ffmpeg.writeFile('in.mp4', await ffmpeg.fetchFile(file));

      await ffmpeg.exec([
        '-i', 'in.mp4',
        '-ss', start.toFixed(2),
        '-t', (end - start).toFixed(2),
        '-c:v', 'libx264',
        '-c:a', 'aac',
        '-preset', 'ultrafast',
        'out.mp4'
      ]);

      const data = await ffmpeg.readFile('out.mp4');
      const blob = new Blob([data.buffer], { type: 'video/mp4' });

      return new File([blob], file.name, { type: 'video/mp4' });
    } catch (e) {
      console.log('mom cut fail', e);
      return file;
    }
  }

  // dom
  const momMoreBtn = mom$('momMoreBtn');
  const momMorePop = mom$('momMorePop');
  const momPlusBtn = mom$('momPlusBtn');
  const momPlusPop = mom$('momPlusPop');
  const momGalleryInput = mom$('momGalleryInput');
  const momPrivacyPage = mom$('momPrivacyPage');
  const momBackPrivacy = mom$('momBackPrivacy');
  const momTextPage = mom$('momTextPage');
  const momTextInput = mom$('momTextInput');
  const momPlaceholder = mom$('momPlaceholder');
  const momCursor = mom$('momCursor');
  const momSendTextBtn = mom$('momSendTextBtn');
  const momCenterBox = mom$('momCenterBox');
  const momPalWrap = mom$('momPalWrap');
  const momMiniPop = mom$('momMiniPop');
  const momHubPage = mom$('momHubPage');
  const momViewerPage = mom$('momViewerPage');
  const momPreviewPage = mom$('momPreviewPage');
  const momMyRow = mom$('momMyRow');
  const momMyProfilePop = mom$('momMyProfilePop');
  const momMyGalleryUnder = mom$('momMyGalleryUnder');
  const momViewerImage = mom$('momViewerImage');
  const momViewerVideo = mom$('momViewerVideo');
  const momViewerText = mom$('momViewerText');
  const momViewerCaption = mom$('momViewerCaption');
  const momViewerViews = mom$('momViewerViews');
  const momViewerViewsCount = mom$('momViewerViewsCount');
  const momViewerMoreBtn = mom$('momViewerMoreBtn');
  const momViewerMorePopMe = mom$('momViewerMorePopMe');
  const momViewerMorePopOther = mom$('momViewerMorePopOther');
  const momPlayPauseBtn = mom$('momPlayPauseBtn');
  const momMuteBtn = mom$('momMuteBtn');
  const momDeleteSheet = mom$('momDeleteSheet');
  const momReportSheet = mom$('momReportSheet');
  const momBlockSheet = mom$('momBlockSheet');
  const momUnblockSheet = mom$('momUnblockSheet');
  const momToastDeleted = mom$('momToastDeleted');
  const momToastBlocked = mom$('momToastBlocked');
  const momToastUnblocked = mom$('momToastUnblocked');
  const momToastReported = mom$('momToastReported');

  // state
  let momMyMoments = [];
  let momBlockedUsers = [];

  try {
    momMyMoments = JSON.parse(
      localStorage.getItem('mom_myMoments') || '[]'
    );
  } catch (e) {}

  try {
    momBlockedUsers = JSON.parse(
      localStorage.getItem('mom_blockedUsers') || '[]'
    );
  } catch (e) {}

  let momSelectedFiles = [];
  let momPreviewIndex = 0;
  let momViewerIndex = 0;
  let momViewerUser = 'me';
  let momViewerName = 'My moments';
  let momViewerTimer = null;
  let momIsHolding = false;
  let momIsPlaying = true;
  let momPendingDeleteIndex = null;
  let momPendingDeleteSource = null;
  let momBlockedTarget = null;
  let momTrimStart = 0;
  let momTrimEnd = 60;
  let momVideoDuration = 0;
  let momDragMode = null;
  let momHubSelectedIndex = 0;

  const momFakeViewers = [
    { name: 'Blessing Adeyemi', avatar: 'konnect2.jfif', time: '2m ago' },
    { name: 'David Okon', avatar: 'konnect2.jfif', time: '5m ago' },
    { name: 'Sarah Johnson', avatar: 'konnect2.jfif', time: '10m ago' }
  ];

  // helpers
  function momIcons() {
    try {
      lucide.createIcons({ attrs: { 'stroke-width': 1.8 } });
    } catch (e) {}
  }

  function momSaveMyMoments() {
    localStorage.setItem('mom_myMoments', JSON.stringify(momMyMoments));
    mom$('momMyAvatarBorder')?.classList.toggle(
      'has-moments',
      momMyMoments.length > 0
    );
  }

  function momSaveBlocked() {
    localStorage.setItem('mom_blockedUsers', JSON.stringify(momBlockedUsers));
  }

  function momHasMoments() {
    return momMyMoments.length > 0;
  }

  function momOpenGallery() {
    momGalleryInput?.click();
  }

  function momShowToast(el) {
    if (!el) return;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2300);
  }

  function momCloseSheets() {
    mom$$('.mom-sheet').forEach(s => s.classList.remove('show'));
  }

  function momClosePops() {
    momMorePop?.classList.remove('show');
    momPlusPop?.classList.remove('show');
    momMoreBtn?.classList.remove('active');
    momPlusBtn?.classList.remove('active');
    momMiniPop?.classList.remove('show');
    momPalWrap?.classList.remove('show');
    mom$('momPreviewMiniPop')?.classList.remove('show');
    momViewerMorePopMe?.classList.remove('show');
    momViewerMorePopOther?.classList.remove('show');
    mom$('momViewersPop')?.classList.remove('show');
  }

  momSaveMyMoments();

  // top bar
  momMoreBtn?.addEventListener('click', e => {
    e.stopPropagation();
    const open = momMorePop?.classList.contains('show');
    momClosePops();
    momCloseSheets();
    momMyProfilePop?.classList.remove('show');
    momMyGalleryUnder?.classList.remove('show');
    if (!open) {
      momMorePop?.classList.add('show');
      momMoreBtn.classList.add('active');
    }
  });

  momPlusBtn?.addEventListener('click', e => {
    e.stopPropagation();
    const open = momPlusPop?.classList.contains('show');
    momClosePops();
    momCloseSheets();
    momMyProfilePop?.classList.remove('show');
    momMyGalleryUnder?.classList.remove('show');
    if (!open) {
      momPlusPop?.classList.add('show');
      momPlusBtn.classList.add('active');
    }
  });

  mom$('momPrivacyItem')?.addEventListener('click', e => {
    e.stopPropagation();
    momClosePops();
    momPrivacyPage?.classList.add('open');
  });

  momBackPrivacy?.addEventListener('click', () => {
    momPrivacyPage?.classList.remove('open');
  });

  mom$$('.mom-privacy-option').forEach(opt => {
    opt.onclick = () => {
      mom$$('.mom-privacy-option').forEach(o => {
        o.classList.remove('active');
      });
      opt.classList.add('active');
      localStorage.setItem('mom_privacy', opt.dataset.value);
    };
  });

  const momSavedPrivacy =
    localStorage.getItem('mom_privacy') || 'contacts';

  momRoot
    .querySelector(`.mom-privacy-option[data-value="${momSavedPrivacy}"]`)
    ?.classList.add('active');

  mom$('momPlusPhoto')?.addEventListener('click', e => {
    e.stopPropagation();
    momClosePops();
    momOpenGallery();
  });

  mom$('momPlusText')?.addEventListener('click', e => {
    e.stopPropagation();
    momClosePops();
    momOpenTextPage();
  });

  // my row
  momMyRow?.addEventListener('click', e => {
    e.stopPropagation();

    if (!momHasMoments()) {
      const open = momMyProfilePop?.classList.contains('show');
      momClosePops();
      momCloseSheets();

      if (!open) {
        momMyProfilePop?.classList.add('show');
        if (momIsMobile) momRenderGalleryUnder();
      } else {
        momMyProfilePop?.classList.remove('show');
        momMyGalleryUnder?.classList.remove('show');
      }
    } else {
      momClosePops();
      momCloseSheets();
      momMyProfilePop?.classList.remove('show');
      momMyGalleryUnder?.classList.remove('show');
      momOpenHub();
    }
  });

  function momRenderGalleryUnder() {
    if (!momMyGalleryUnder) return;

    const src =
      momRoot.querySelector('#momMyAvatarBorder img')?.src ||
      'konnect2.jfif';

    momMyGalleryUnder.innerHTML = '';
    momMyGalleryUnder.classList.add('show');

    for (let i = 0; i < 6; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'mom-gallery-thumb';
      wrap.innerHTML = `<img src="${src}">`;
      wrap.onclick = ev => {
        ev.stopPropagation();
        momOpenGallery();
      };
      momMyGalleryUnder.appendChild(wrap);
    }
  }

  mom$('momMyProfilePhoto')?.addEventListener('click', e => {
    e.stopPropagation();
    momClosePops();
    momMyProfilePop?.classList.remove('show');
    momOpenGallery();
  });

  mom$('momMyProfileText')?.addEventListener('click', e => {
    e.stopPropagation();
    momClosePops();
    momMyProfilePop?.classList.remove('show');
    momMyGalleryUnder?.classList.remove('show');
    momOpenTextPage();
  });

  // hub
  function momOpenHub() {
    momHubPage?.classList.add('open');
    document.body.classList.add('mom-hub-open');
    momRenderHub();
  }

  function momCloseHub() {
    momHubPage?.classList.remove('open');
    document.body.classList.remove('mom-hub-open');
  }

  mom$('momCloseHub')?.addEventListener('click', momCloseHub);
  mom$('momHubPlus')?.addEventListener('click', momOpenGallery);

  function momRenderHub() {
    const big = mom$('momHubBigCircle');
    const list = mom$('momHubList');
    if (!big || !list) return;

    if (!momMyMoments.length) {
      big.innerHTML =
        '<div style="font-size:12px;opacity:.6">No moments</div>';
      list.innerHTML = '';
      return;
    }

    if (momHubSelectedIndex >= momMyMoments.length) {
      momHubSelectedIndex = momMyMoments.length - 1;
    }

    const current = momMyMoments[momHubSelectedIndex];

    if (current.type === 'image') {
      big.innerHTML = `<img src="${current.src}">`;
    } else if (current.type === 'video') {
      big.innerHTML =
        `<video src="${current.src}" muted loop autoplay playsinline></video>`;
    } else {
      big.innerHTML =
        `<div style="width:100%;height:100%;border-radius:50%;` +
        `background:${current.bg};display:flex;align-items:center;` +
        `justify-content:center;color:#fff;font-size:10px">` +
        `${(current.text || '').slice(0, 20)}</div>`;
    }

    big.onclick = () => {
      momOpenViewer('me', momHubSelectedIndex, 'My moments');
    };

    list.innerHTML = '';

    [...momMyMoments].reverse().forEach((m, revIdx) => {
      const idx = momMyMoments.length - 1 - revIdx;
      const item = document.createElement('div');
      item.className = 'mom-hub-item';
      item.style.cursor = 'pointer';

      const statusClass =
        m.status === 'posting' ? 'mom-posting' : 'mom-posted';
      const statusText =
        m.status === 'posting' ? 'Adding...' : 'Added';

      let media = '';

      if (m.type === 'image') {
        media = `<img src="${m.src}">`;
      } else if (m.type === 'video') {
        media = `<video src="${m.src}" muted playsinline></video>`;
      } else {
        media =
          `<div style="width:48px;height:48px;border-radius:10px;` +
          `background:${m.bg};display:flex;align-items:center;` +
          `justify-content:center;color:#fff;font-size:10px;` +
          `flex-shrink:0">Text</div>`;
      }

      item.innerHTML =
        `${media}` +
        `<div class="mom-hub-item-info">` +
        `<div class="mom-s">${new Date(m.time).toLocaleTimeString()} • ${m.privacy || 'Everyone'}</div>` +
        `<div style="font-size:12px;color:#fff;margin-top:2px;word-break:break-word;font-weight:500">${m.caption || m.text || 'No caption'}</div>` +
        `<div class="mom-hub-status ${statusClass}">${statusText}</div>` +
        `</div>` +
        `<button class="mom-hub-delete-btn" data-idx="${idx}">` +
        `<i data-lucide="trash-2" style="width:14px"></i></button>`;

      item.onclick = e => {
        if (e.target.closest('.mom-hub-delete-btn')) return;
        momOpenViewer('me', idx, 'My moments');
      };

      item.querySelector('.mom-hub-delete-btn').onclick = e => {
        e.stopPropagation();
        momPendingDeleteIndex = idx;
        momPendingDeleteSource = 'hub';
        momOpenDeleteSheet();
      };

      list.appendChild(item);
    });

    momIcons();
  }

  // trim
  function momPreviewVideo() {
    return mom$('momPreviewBg')?.querySelector('video');
  }

  function momUpdateTrim() {
    const sel = mom$('momTrimSelection');
    if (!sel || !momVideoDuration) return;

    sel.style.left = (momTrimStart / momVideoDuration * 100) + '%';
    sel.style.width =
      ((momTrimEnd - momTrimStart) / momVideoDuration * 100) + '%';

    mom$('momTrimStartLabel').innerText =
      Math.floor(momTrimStart) + 's';
    mom$('momTrimEndLabel').innerText =
      Math.floor(momTrimEnd) + 's';
    mom$('momTrimDurLabel').innerText =
      Math.round(momTrimEnd - momTrimStart) + 's';

    if (momSelectedFiles[momPreviewIndex]) {
      momSelectedFiles[momPreviewIndex].trimStart = momTrimStart;
      momSelectedFiles[momPreviewIndex].trimEnd = momTrimEnd;
    }
  }

  let momTrimDragReady = false;

  function momInitTrimDrag() {
    if (momTrimDragReady) return;
    momTrimDragReady = true;

    const left = mom$('momTrimHandleLeft');
    const right = mom$('momTrimHandleRight');
    const strip = mom$('momTrimFilmstrip');
    if (!left || !right || !strip) return;

    function move(e) {
      if (!momDragMode) return;
      e.preventDefault();

      const rect = strip.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      let x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      let sec = x / rect.width * momVideoDuration;

      if (momDragMode === 'left') {
        momTrimStart = Math.min(sec, momTrimEnd - 1);
        if (momTrimEnd - momTrimStart > MOM_MAX_SECONDS) {
          momTrimStart = momTrimEnd - MOM_MAX_SECONDS;
        }
        momTrimStart = Math.max(0, momTrimStart);
        const v = momPreviewVideo();
        if (v) v.currentTime = momTrimStart;
      } else {
        momTrimEnd = Math.max(sec, momTrimStart + 1);
        if (momTrimEnd - momTrimStart > MOM_MAX_SECONDS) {
          momTrimEnd = momTrimStart + MOM_MAX_SECONDS;
        }
        momTrimEnd = Math.min(momVideoDuration, momTrimEnd);
        const v = momPreviewVideo();
        if (v) v.currentTime = momTrimEnd - 0.2;
      }

      momUpdateTrim();
    }

    function up() {
      if (!momDragMode) return;
      momDragMode = null;
      const v = momPreviewVideo();
      if (v) {
        v.currentTime = momTrimStart;
        v.play().catch(() => {});
      }
    }

    left.addEventListener('touchstart', e => {
      momDragMode = 'left';
      e.preventDefault();
    }, { passive: false });

    right.addEventListener('touchstart', e => {
      momDragMode = 'right';
      e.preventDefault();
    }, { passive: false });

    left.addEventListener('mousedown', () => momDragMode = 'left');
    right.addEventListener('mousedown', () => momDragMode = 'right');

    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('mousemove', move);
    window.addEventListener('touchend', up);
    window.addEventListener('mouseup', up);
  }

  // gallery
  async function momHandleFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (momSelectedFiles.length + files.length > MOM_MAX_MOMENTS) {
      const t = document.createElement('div');
      t.className = 'mom-toast show';
      t.innerText = `You can only post ${MOM_MAX_MOMENTS} moments at once`;
      momRoot.appendChild(t);
      setTimeout(() => t.remove(), 2500);
      e.target.value = '';
      return;
    }

    for (const file of files) {
      if (file.type.startsWith('video')) {
        const url = URL.createObjectURL(file);
        const v = document.createElement('video');
        v.src = url;
        await new Promise(r => v.onloadedmetadata = r);

        momSelectedFiles.push({
          type: 'video',
          src: url,
          file,
          realFile: file,
          caption: '',
          duration: v.duration,
          trimStart: 0,
          trimEnd: Math.min(v.duration, MOM_MAX_SECONDS)
        });
      } else {
        momSelectedFiles.push({
          type: 'image',
          src: URL.createObjectURL(file),
          file,
          realFile: file,
          caption: '',
          duration: 0
        });
      }
    }

    momPreviewIndex =
      Math.max(0, momSelectedFiles.length - files.length);

    momOpenPreview();
    e.target.value = '';
  }

  momGalleryInput?.addEventListener('change', momHandleFiles);
  mom$('momGalleryInput2')?.addEventListener('change', momHandleFiles);

  // preview
  function momOpenPreview() {
    momPreviewPage?.classList.add('open');
    document.body.classList.add('mom-preview-open');
    momRenderPreview();
    momInitTrimDrag();
  }

  function momClosePreview() {
    const bg = mom$('momPreviewBg');
    bg?.querySelector('video')?.pause();
    if (bg) bg.innerHTML = '';
    momPreviewPage?.classList.remove('open');
    document.body.classList.remove('mom-preview-open');
  }

  mom$('momClosePreview')?.addEventListener('click', () => {
    momSelectedFiles = [];
    momClosePreview();
  });

  mom$('momPreviewAddMore')?.addEventListener('click', momOpenGallery);
  mom$('momPreviewPlusBtn')?.addEventListener('click', momOpenGallery);

  mom$('momPreviewNext')?.addEventListener('click', () => {
    momSaveCaption();
    if (momPreviewIndex < momSelectedFiles.length - 1) {
      momPreviewIndex++;
      momRenderPreview();
    }
  });

  function momRenderPreview() {
    if (!momSelectedFiles.length) return;

    const counter = mom$('momPreviewCounter');
    const plus = mom$('momPreviewPlusBtn');

    if (counter) {
      counter.innerText =
        `${momSelectedFiles.length}/${MOM_MAX_MOMENTS}`;
    }

    plus?.classList.toggle(
      'disabled',
      momSelectedFiles.length >= MOM_MAX_MOMENTS
    );

    const m = momSelectedFiles[momPreviewIndex];
    const bg = mom$('momPreviewBg');
    const capCenter = mom$('momPreviewCenterCaption');
    const captionInput = mom$('momCaptionInput');
    const trimWrap = mom$('momTrimWrap');
    if (!bg || !m) return;

    bg.innerHTML = '';

    if (m.type === 'image') {
      const img = document.createElement('img');
      img.src = m.src;
      bg.appendChild(img);
      if (trimWrap) trimWrap.style.display = 'none';
    } else {
      const vid = document.createElement('video');
      vid.src = m.src;
      vid.muted = true;
      vid.autoplay = true;
      vid.playsInline = true;
      bg.appendChild(vid);

      momVideoDuration = m.duration || 90;
      momTrimStart = m.trimStart ?? 0;
      momTrimEnd =
        m.trimEnd ?? Math.min(MOM_MAX_SECONDS, momVideoDuration);

      if (trimWrap) {
        trimWrap.style.display = 'block';
        setTimeout(momUpdateTrim, 50);
      }

      vid.onloadedmetadata = () => {
        momVideoDuration = vid.duration;
        vid.currentTime = momTrimStart;
        vid.play().catch(() => {});
      };

      vid.ontimeupdate = () => {
        if (
          vid.currentTime >= momTrimEnd ||
          vid.currentTime < momTrimStart - 0.2
        ) {
          vid.currentTime = momTrimStart;
        }
      };
    }

    if (capCenter) {
      capCenter.innerText = m.caption || '';
      capCenter.style.display = m.caption ? 'block' : 'none';
    }

    if (captionInput) captionInput.value = m.caption || '';

    const wrap = mom$('momPreviewBorders');
    if (wrap) {
      wrap.innerHTML = '';

      momSelectedFiles.forEach((f, i) => {
        const d = document.createElement('div');
        d.className =
          'mom-preview-border-item' +
          (i === momPreviewIndex ? ' active' : '') +
          (f.caption ? ' has-caption' : '');

        d.innerHTML = f.type === 'image'
          ? `<img src="${f.src}">`
          : `<video src="${f.src}" muted playsinline></video>`;

        d.onclick = () => {
          momSaveCaption();
          momPreviewIndex = i;
          momRenderPreview();
        };

        wrap.appendChild(d);
      });
    }
  }

  function momSaveCaption() {
    const file = momSelectedFiles[momPreviewIndex];
    if (!file) return;

    const val = mom$('momCaptionInput')?.value || '';
    file.caption = val;

    const cc = mom$('momPreviewCenterCaption');
    if (cc) {
      cc.innerText = val;
      cc.style.display = val ? 'block' : 'none';
    }
  }

  mom$('momCaptionInput')?.addEventListener('input', momSaveCaption);

  // send preview
  mom$('momPreviewSend')?.addEventListener('click', async () => {
    if (!momSelectedFiles.length) return;

    momSaveCaption();

    const toSend = [...momSelectedFiles];
    momSelectedFiles = [];
    momClosePreview();

    for (const f of toSend) {
      const finalDuration =
        f.type === 'video' ? f.trimEnd - f.trimStart : 0;

      const moment = {
        id: Date.now() + Math.random(),
        type: f.type,
        src: f.src,
        caption: f.caption,
        privacy:
          mom$('momPreviewPillText')?.innerText
            .replace('Moments - ', '') || 'Everyone',
        time: Date.now(),
        views: 0,
        status: 'posting',
        duration: finalDuration || f.duration || 5,
        trimStart: f.trimStart || 0,
        trimEnd: f.trimEnd || finalDuration
      };

      momMyMoments.push(moment);
      momSaveMyMoments();
      momHubSelectedIndex = momMyMoments.length - 1;
      momOpenHub();

      if (
        f.type === 'video' &&
        f.trimEnd - f.trimStart < f.duration - 0.2
      ) {
        try {
          const cut = await momExportTrimmedVideo(
            f.file,
            f.trimStart,
            f.trimEnd
          );

          if (cut !== f.file) {
            moment.src = URL.createObjectURL(cut);
            momSaveMyMoments();
            momRenderHub();
          }
        } catch (e) {}
      }

      setTimeout(() => {
        moment.status = 'posted';
        momSaveMyMoments();
        momRenderHub();
      }, 800);
    }
  });

  // preview privacy
  mom$('momPreviewPill')?.addEventListener('click', e => {
    e.stopPropagation();
    mom$('momPreviewMiniPop')?.classList.toggle('show');
  });

  mom$$('#momPreviewMiniPop .mom-pop-item').forEach(it => {
    it.onclick = () => {
      mom$$('#momPreviewMiniPop .mom-pop-item').forEach(i => {
        i.classList.remove('active');
      });

      it.classList.add('active');

      const txt = mom$('momPreviewPillText');
      if (txt) {
        txt.innerText =
          it.dataset.v === 'My contacts'
            ? 'Moments - My contacts'
            : 'Moments - Everyone';
      }

      mom$('momPreviewMiniPop')?.classList.remove('show');
    };
  });

  // text page
  function momOpenTextPage() {
    momTextPage?.classList.add('open');
    document.body.classList.add('mom-text-open');
    setTimeout(() => momTextInput?.focus(), 50);
    momCheckText();
  }

  function momCloseTextPage() {
    momTextPage?.classList.remove('open');
    document.body.classList.remove('mom-text-open');
  }

  mom$('momCloseText')?.addEventListener('click', momCloseTextPage);

  function momCheckText() {
    if (!momTextInput) return;
    const hasText = momTextInput.innerText.trim().length > 0;

    if (momPlaceholder) {
      momPlaceholder.style.display = hasText ? 'none' : 'block';
    }

    if (momCursor) {
      momCursor.style.display = hasText ? 'none' : 'block';
    }

    momSendTextBtn?.classList.toggle('on', hasText);
  }

  momTextInput?.addEventListener('input', momCheckText);
  momCenterBox?.addEventListener('click', () => momTextInput?.focus());

  const momFonts = [
    { f: '-apple-system, sans-serif', w: '700', s: '36px' },
    { f: 'Georgia, serif', w: '800', s: '40px' },
    { f: 'Impact, sans-serif', w: '900', s: '44px' }
  ];

  let momFontIndex = 0;
  let momCurrentFont = momFonts[0];

  mom$('momAaBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    momFontIndex = (momFontIndex + 1) % momFonts.length;
    momCurrentFont = momFonts[momFontIndex];

    if (momTextInput) {
      momTextInput.style.fontFamily = momCurrentFont.f;
      momTextInput.style.fontWeight = momCurrentFont.w;
      momTextInput.style.fontSize = momCurrentFont.s;
    }
  });

  const momColors = [
    '#000000','#075E54','#128C7E','#25D366','#34B7F1',
    '#0A84FF','#5856D6','#AF52DE','#FF2D55','#FF3B30',
    '#FF9500','#FFCC00','#4CD964','#5AC8FA','#007AFF',
    '#8E8E93','#FF6B6B',
    'linear-gradient(135deg,#667eea,#764ba2)',
    'linear-gradient(135deg,#f093fb,#f5576c)',
    'linear-gradient(135deg,#4facfe,#00f2fe)'
  ];

  if (momPalWrap) {
    momPalWrap.innerHTML = '';

    momColors.forEach(c => {
      const d = document.createElement('div');
      d.className = 'mom-dot';
      d.style.background = c;

      d.onclick = e => {
        e.stopPropagation();
        if (momTextPage) momTextPage.style.background = c;
        momPalWrap.classList.remove('show');
      };

      momPalWrap.appendChild(d);
    });
  }

  mom$('momPalBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    momPalWrap?.classList.toggle('show');
  });

  mom$('momTextPill')?.addEventListener('click', e => {
    e.stopPropagation();
    momMiniPop?.classList.toggle('show');
  });

  mom$$('.mom-mini-item', momMiniPop || momRoot).forEach(it => {
    it.onclick = () => {
      mom$$('.mom-mini-item', momMiniPop).forEach(i => {
        i.classList.remove('active');
        const check = i.querySelector('.mom-check');
        if (check) check.style.opacity = '0';
      });

      it.classList.add('active');

      const check = it.querySelector('.mom-check');
      if (check) check.style.opacity = '1';

      const pillText = mom$('momTextPillText');
      if (pillText) {
        pillText.innerText =
          it.dataset.v === 'My contacts'
            ? 'Moments - My contacts'
            : 'Moments - Everyone';
      }

      momMiniPop?.classList.remove('show');
    };
  });

  momSendTextBtn?.addEventListener('click', () => {
    const text = momTextInput?.innerText.trim();
    if (!text) return;

    momMyMoments.push({
      id: Date.now() + Math.random(),
      type: 'text',
      text,
      bg: momTextPage?.style.background || '#075E54',
      fontF: momCurrentFont.f,
      fontW: momCurrentFont.w,
      fontS: momCurrentFont.s,
      caption: '',
      privacy:
        mom$('momTextPillText')?.innerText
          .replace('Moments - ', '') || 'Everyone',
      time: Date.now(),
      views: 0,
      status: 'posting',
      duration: 5
    });

    momSaveMyMoments();
    momTextInput.innerText = '';
    momCheckText();
    momCloseTextPage();

    momHubSelectedIndex = momMyMoments.length - 1;
    momOpenHub();

    setTimeout(() => {
      const last = momMyMoments[momMyMoments.length - 1];
      if (last) {
        last.status = 'posted';
        momSaveMyMoments();
        momRenderHub();
      }
    }, 800);
  });

  // viewer
  function momOpenViewer(user, index, name) {
    momViewerUser = user;
    momViewerIndex = index;
    momViewerName =
      name || (user === 'me' ? 'My moments' : 'blessing adeyemi');

    momViewerPage?.classList.add('open');
    document.body.classList.add('mom-viewer-open');
    momRenderViewer();
    momStartProgress();
  }

  function momRenderViewer() {
    if (!momMyMoments.length) return;

    const m = momMyMoments[momViewerIndex];
    if (!m) return;

    const lines = mom$('momViewerLines');

    if (lines) {
      lines.innerHTML = '';

      momMyMoments.forEach((_, i) => {
        const d = document.createElement('div');
        d.className =
          'mom-line ' +
          (i === momViewerIndex
            ? 'active'
            : i < momViewerIndex
              ? 'filled'
              : '');

        const fill = document.createElement('div');
        fill.className = 'mom-fill';
        if (i < momViewerIndex) fill.style.width = '100%';

        d.appendChild(fill);
        lines.appendChild(d);
      });
    }

    if (mom$('momViewerName')) {
      mom$('momViewerName').innerText = momViewerName;
    }

    if (mom$('momViewerTime')) {
      mom$('momViewerTime').innerText =
        new Date(m.time).toLocaleString();
    }

    momViewerVideo?.pause();

    if (momViewerImage) momViewerImage.style.display = 'none';
    if (momViewerVideo) momViewerVideo.style.display = 'none';
    if (momViewerText) momViewerText.style.display = 'none';
    if (momMuteBtn) momMuteBtn.style.display = 'none';
    if (momPlayPauseBtn) momPlayPauseBtn.style.display = 'none';

    if (m.type === 'image') {
      momViewerImage.src = m.src;
      momViewerImage.style.display = 'block';
    } else if (m.type === 'video') {
      momViewerVideo.src = m.src;
      momViewerVideo.style.display = 'block';
      momViewerVideo.muted = false;

      if (momMuteBtn) momMuteBtn.style.display = 'flex';
      if (momPlayPauseBtn) momPlayPauseBtn.style.display = 'flex';

      momIsPlaying = true;

      if (mom$('momPauseIcon')) {
        mom$('momPauseIcon').style.display = 'block';
      }

      if (mom$('momPlayIcon')) {
        mom$('momPlayIcon').style.display = 'none';
      }

      momViewerVideo.play().catch(() => {});

      momViewerVideo.onloadedmetadata = () => {
        m.duration = Math.min(
          momViewerVideo.duration,
          MOM_MAX_SECONDS
        );
      };

      momViewerVideo.ontimeupdate = () => {
        if (momViewerVideo.currentTime >= MOM_MAX_SECONDS) {
          momNextViewer();
        }
      };
    } else {
      momViewerText.style.display = 'flex';
      momViewerText.innerText = m.text;
      momViewerText.style.background = m.bg || '#075E54';
      momViewerText.style.fontFamily = m.fontF || '';
      momViewerText.style.fontWeight = m.fontW || '';
      momViewerText.style.fontSize = m.fontS || '';
    }

    if (momViewerCaption) {
      const hasCaption = m.caption?.trim();
      momViewerCaption.innerText = hasCaption ? m.caption : '';
      momViewerCaption.style.display =
        hasCaption ? 'inline-block' : 'none';
    }

    if (momViewerViews) {
      const mine = momViewerUser === 'me';
      momViewerViews.style.display = mine ? 'flex' : 'none';
      momViewerViews.classList.toggle('hidden', !mine);

      if (mine && momViewerViewsCount) {
        momViewerViewsCount.innerText = m.views || 0;
      }
    }

    momIcons();
  }

  function momStartProgress() {
    clearInterval(momViewerTimer);

    const fill =
      momRoot.querySelector('#momViewerLines .mom-line.active .mom-fill');

    if (!fill) return;

    const m = momMyMoments[momViewerIndex];
    const duration =
      Math.min((m.duration || 5) * 1000, MOM_MAX_SECONDS * 1000);

    let width = parseFloat(fill.style.width) || 0;

    momViewerTimer = setInterval(() => {
      if (momIsHolding) return;
      if (m.type === 'video' && momViewerVideo?.paused) return;

      width += 100 / (duration / 100);
      fill.style.width = width + '%';

      if (width >= 100) {
        clearInterval(momViewerTimer);
        momNextViewer();
      }
    }, 100);
  }

  function momCloseViewer() {
    clearInterval(momViewerTimer);
    momIsHolding = false;
    momViewerPage?.classList.remove('open');
    document.body.classList.remove('mom-viewer-open');
    momViewerVideo?.pause();
    mom$('momViewersPop')?.classList.remove('show');
    momClosePops();
    momCloseSheets();
  }

  mom$('momCloseViewer')?.addEventListener('click', momCloseViewer);

  function momNextViewer() {
    clearInterval(momViewerTimer);
    momViewerVideo?.pause();

    if (momViewerIndex < momMyMoments.length - 1) {
      momViewerIndex++;
      momRenderViewer();
      momStartProgress();
    } else {
      momCloseViewer();
    }
  }

  function momPrevViewer() {
    clearInterval(momViewerTimer);
    momViewerVideo?.pause();

    if (momViewerIndex > 0) {
      momViewerIndex--;
      momRenderViewer();
      momStartProgress();
    }
  }

  mom$('momNextMoment')?.addEventListener('click', momNextViewer);
  mom$('momPrevMoment')?.addEventListener('click', momPrevViewer);
  mom$('momTapRight')?.addEventListener('click', momNextViewer);
  mom$('momTapLeft')?.addEventListener('click', momPrevViewer);

  momPlayPauseBtn?.addEventListener('click', e => {
    e.stopPropagation();
    if (!momViewerVideo) return;

    if (momViewerVideo.paused) {
      momViewerVideo.play().then(() => {
        momIsPlaying = true;
        mom$('momPauseIcon').style.display = 'block';
        mom$('momPlayIcon').style.display = 'none';
        momStartProgress();
      }).catch(() => {});
    } else {
      momViewerVideo.pause();
      momIsPlaying = false;
      mom$('momPauseIcon').style.display = 'none';
      mom$('momPlayIcon').style.display = 'block';
      clearInterval(momViewerTimer);
    }

    momIcons();
  });

  momMuteBtn?.addEventListener('click', e => {
    e.stopPropagation();
    if (!momViewerVideo) return;

    momViewerVideo.muted = !momViewerVideo.muted;

    momMuteBtn.innerHTML = momViewerVideo.muted
      ? '<i data-lucide="volume-x"></i>'
      : '<i data-lucide="volume-2"></i>';

    momIcons();
  });

  momViewerMoreBtn?.addEventListener('click', e => {
    e.stopPropagation();

    const pop =
      momViewerUser === 'me'
        ? momViewerMorePopMe
        : momViewerMorePopOther;

    const open = pop?.classList.contains('show');
    momClosePops();
    momCloseSheets();
    if (!open) pop?.classList.add('show');
  });

  // delete report block
  function momOpenDeleteSheet() {
    momClosePops();
    momDeleteSheet?.classList.add('show');
    momIcons();
  }

  function momCloseDeleteSheet() {
    momDeleteSheet?.classList.remove('show');
    momPendingDeleteIndex = null;
    momPendingDeleteSource = null;
  }

  mom$('momViewerDeleteBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    momPendingDeleteIndex = momViewerIndex;
    momPendingDeleteSource = 'viewer';
    momOpenDeleteSheet();
  });

  mom$('momCloseDeleteSheet')?.addEventListener(
    'click',
    momCloseDeleteSheet
  );
  mom$('momCancelDeleteBtn')?.addEventListener(
    'click',
    momCloseDeleteSheet
  );
  mom$('momDeleteSheetOverlay')?.addEventListener(
    'click',
    momCloseDeleteSheet
  );

  mom$('momConfirmDeleteBtn')?.addEventListener('click', () => {
    if (momPendingDeleteIndex === null) return;

    const source = momPendingDeleteSource;

    momMyMoments.splice(momPendingDeleteIndex, 1);
    momSaveMyMoments();

    if (momHubSelectedIndex >= momMyMoments.length) {
      momHubSelectedIndex = momMyMoments.length - 1;
    }

    momCloseDeleteSheet();
    if (source === 'viewer') momCloseViewer();

    momShowToast(momToastDeleted);

    if (momMyMoments.length) {
      momRenderHub();
    } else {
      momCloseHub();
      momRenderHub();
    }
  });

  function momOpenReportSheet(name) {
    momClosePops();
    momBlockedTarget = name;
    if (mom$('momReportUserName')) {
      mom$('momReportUserName').innerText = name;
    }
    momReportSheet?.classList.add('show');
  }

  function momCloseReportSheet() {
    momReportSheet?.classList.remove('show');
  }

  mom$('momViewerReportBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    momOpenReportSheet(momViewerName);
  });

  mom$('momCloseReportSheet')?.addEventListener(
    'click',
    momCloseReportSheet
  );
  mom$('momReportSheetOverlay')?.addEventListener(
    'click',
    momCloseReportSheet
  );

  mom$$('#momReportReasonsList .mom-sheet-list-item').forEach(item => {
    item.onclick = () => {
      momCloseReportSheet();
      momShowToast(momToastReported);
    };
  });

  function momOpenBlockSheet(name) {
    momClosePops();
    momBlockedTarget = name;
    if (mom$('momBlockUserName')) {
      mom$('momBlockUserName').innerText = name;
    }
    momBlockSheet?.classList.add('show');
  }

  function momCloseBlockSheet() {
    momBlockSheet?.classList.remove('show');
  }

  mom$('momViewerBlockBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    momOpenBlockSheet(momViewerName);
  });

  mom$('momCloseBlockSheet')?.addEventListener(
    'click',
    momCloseBlockSheet
  );
  mom$('momCancelBlockBtn')?.addEventListener(
    'click',
    momCloseBlockSheet
  );
  mom$('momBlockSheetOverlay')?.addEventListener(
    'click',
    momCloseBlockSheet
  );

  mom$('momConfirmBlockBtn')?.addEventListener('click', () => {
    const name = momBlockedTarget?.toLowerCase();

    if (name && !momBlockedUsers.includes(name)) {
      momBlockedUsers.push(name);
      momSaveBlocked();
    }

    momCloseBlockSheet();
    momCloseViewer();
    momShowToast(momToastBlocked);
    momApplyBlockedBadges();
  });

  function momOpenUnblockSheet(name) {
    momBlockedTarget = name;
    if (mom$('momUnblockUserName')) {
      mom$('momUnblockUserName').innerText = name;
    }
    momUnblockSheet?.classList.add('show');
  }

  function momCloseUnblockSheet() {
    momUnblockSheet?.classList.remove('show');
  }

  mom$('momCloseUnblockSheet')?.addEventListener(
    'click',
    momCloseUnblockSheet
  );
  mom$('momCancelUnblockBtn')?.addEventListener(
    'click',
    momCloseUnblockSheet
  );
  mom$('momUnblockSheetOverlay')?.addEventListener(
    'click',
    momCloseUnblockSheet
  );

  mom$('momConfirmUnblockBtn')?.addEventListener('click', () => {
    if (momBlockedTarget) {
      momBlockedUsers = momBlockedUsers.filter(
        u => u !== momBlockedTarget.toLowerCase()
      );
      momSaveBlocked();
    }

    momCloseUnblockSheet();
    momShowToast(momToastUnblocked);
    momApplyBlockedBadges();
  });

  function momApplyBlockedBadges() {
    mom$$('.mom-scroll .mom-row').forEach(row => {
      const name =
        (row.dataset.name ||
          row.querySelector('.mom-name')?.innerText ||
          '').toLowerCase();

      const avatar = row.querySelector('.mom-avatar');
      if (!avatar) return;

      let badge = avatar.querySelector('.mom-blocked-badge');

      if (momBlockedUsers.includes(name)) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'mom-blocked-badge';
          badge.innerText = 'Blocked';
          avatar.appendChild(badge);
        }
        row.style.opacity = '0.5';
      } else {
        badge?.remove();
        row.style.opacity = '1';
      }
    });
  }

  momApplyBlockedBadges();

  // views hold swipe
  momViewerViews?.addEventListener('click', e => {
    e.stopPropagation();
    if (momViewerUser !== 'me') return;

    const list = mom$('momViewersList');

    if (list) {
      list.innerHTML = '';

      momFakeViewers.forEach(v => {
        const div = document.createElement('div');
        div.style.cssText =
          'display:flex;gap:10px;align-items:center;padding:10px 0';
        div.innerHTML =
          `<img src="${v.avatar}" ` +
          `style="width:36px;height:36px;border-radius:50%">` +
          `<div><div style="font-size:13px;color:#fff">${v.name}</div>` +
          `<div style="font-size:11px;opacity:.6;color:#fff">${v.time}</div></div>`;
        list.appendChild(div);
      });
    }

    mom$('momViewersPop')?.classList.add('show');
  });

  mom$('momCloseViewersPop')?.addEventListener('click', () => {
    mom$('momViewersPop')?.classList.remove('show');
  });

  const momViewerCenter = mom$('momViewerCenter');

  if (momViewerCenter) {
    let startX = 0;

    momViewerCenter.addEventListener('touchstart', e => {
      startX = e.touches[0].clientX;
      momIsHolding = true;
      clearInterval(momViewerTimer);
      momViewerVideo?.pause();
    }, { passive: true });

    momViewerCenter.addEventListener('touchend', e => {
      const diffX = e.changedTouches[0].clientX - startX;
      momIsHolding = false;

      if (momViewerVideo && momIsPlaying) {
        momViewerVideo.play().catch(() => {});
      }

      momStartProgress();

      if (Math.abs(diffX) > 60) {
        diffX < 0 ? momNextViewer() : momPrevViewer();
      }
    }, { passive: true });
  }

  // other rows
  mom$$('.mom-scroll .mom-row').forEach(row => {
    row.onclick = () => {
      const name =
        row.dataset.name ||
        row.querySelector('.mom-name')?.innerText ||
        'blessing adeyemi';

      if (momBlockedUsers.includes(name.toLowerCase())) {
        momOpenUnblockSheet(name);
        return;
      }

      if (!momHasMoments()) {
        const backup = [...momMyMoments];

        momMyMoments = [{
          type: 'image',
          src: 'konnect2.jfif',
          text: '',
          bg: '',
          caption: 'This is how caption will show as head of post',
          time: Date.now(),
          views: 0,
          status: 'posted',
          duration: 5
        }];

        momOpenViewer('other', 0, name);

        const check = setInterval(() => {
          if (!momViewerPage?.classList.contains('open')) {
            momMyMoments = backup;
            clearInterval(check);
          }
        }, 500);
      } else {
        momOpenViewer('other', 0, name);
      }
    };
  });

  // right buttons
  mom$('momTextBtn')?.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    momClosePops();
    momCloseSheets();
    momOpenTextPage();
  });

  mom$('momMediaBtn')?.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    momClosePops();
    momCloseSheets();
    if (momGalleryInput) {
      momGalleryInput.accept = 'image/*,video/*';
      momGalleryInput.multiple = true;
    }
    momOpenGallery();
  });

  // boost hidden buttons
  mom$('momBoostNoCancelBtn')?.addEventListener('click', () => {
    mom$('momBoostNoMomentsPopup')?.classList.remove('show');
  });

  mom$('momBoostNoPostBtn')?.addEventListener('click', () => {
    mom$('momBoostNoMomentsPopup')?.classList.remove('show');
    momOpenGallery();
  });

  // global close inside moments
  document.addEventListener('click', e => {
    if (!momRoot.contains(e.target)) return;

    if (
      !momMyRow?.contains(e.target) &&
      !momMyProfilePop?.contains(e.target) &&
      !momMyGalleryUnder?.contains(e.target)
    ) {
      momMyProfilePop?.classList.remove('show');
      momMyGalleryUnder?.classList.remove('show');
    }

    if (
      !momMoreBtn?.contains(e.target) &&
      !momMorePop?.contains(e.target) &&
      !momPlusBtn?.contains(e.target) &&
      !momPlusPop?.contains(e.target) &&
      !mom$('momPreviewPill')?.contains(e.target) &&
      !mom$('momPreviewMiniPop')?.contains(e.target) &&
      !mom$('momTextPill')?.contains(e.target) &&
      !momMiniPop?.contains(e.target) &&
      !momViewerMoreBtn?.contains(e.target) &&
      !momViewerMorePopMe?.contains(e.target) &&
      !momViewerMorePopOther?.contains(e.target)
    ) {
      momClosePops();
    }
  });

  momIcons();
  console.log('MOMENTS JS CLEAN');
})();