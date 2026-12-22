document.addEventListener('DOMContentLoaded', () => {

  const refreshIcons = () => {
    if (window.lucide) window.lucide.createIcons();
  };
  refreshIcons();

  const topBarTitle = document.getElementById('topBarTitle');
  const mainSaveBtn = document.getElementById('mainSaveBtn');
  const cancelButton = document.querySelector('.cancel-button');
  const editBackground = document.getElementById('editBackground');
  const profileImage = document.getElementById('profileImage');
  const previewProfileImage = document.getElementById('previewProfileImage');
  const roundProfileBox = document.getElementById('roundProfileBox');
  const previewRoundProfileBox = document.getElementById('previewRoundProfileBox');
  const aboutInput = document.getElementById('aboutInput');
  const copyProfileBtn = document.getElementById('copyProfileBtn');
  const copyIcon = document.getElementById('copyIcon');
  const checkIcon = document.getElementById('checkIcon');
  const copiedText = document.getElementById('copiedText');
  const usernameText = document.getElementById('usernameText');
  const idText = document.getElementById('idText');
  const moodPopup = document.getElementById('moodPopup');
  const openMoodBtn = document.getElementById('openMoodBtn');
  const closeMoodBtn = document.getElementById('closeMoodBtn');
  const moodInput = document.getElementById('moodInput');
  const moodPillText = document.getElementById('moodPillText');
  const moodSaveBtn = document.getElementById('moodSaveBtn');
  const moodSelectBtn = document.getElementById('moodSelectBtn');
  const moodSelectList = document.getElementById('moodSelectList');
  const moodSelectLabel = document.getElementById('moodSelectLabel');
  const editPhotoBtn = document.getElementById('editPhotoBtn');
  const photoPill = document.getElementById('photoPill');
  const takePhotoBtn = document.getElementById('takePhotoBtn');
  const uploadPhotoBtn = document.getElementById('uploadPhotoBtn');
  const removePhotoBtn = document.getElementById('removePhotoBtn');
  const uploadPhotoInput = document.getElementById('uploadPhotoInput');
  const spotifyConnectBtn = document.getElementById('spotifyConnectBtn');
  const spotifyNowPlaying = document.getElementById('spotifyNowPlaying');
  const spotifySongName = document.getElementById('spotifySongName');
  const spotifyArtistName = document.getElementById('spotifyArtistName');
  const previewBackground = document.getElementById('previewBackground');
  const openPreviewBtn = document.getElementById('openPreviewBtn');
  const closePreviewBtn = document.getElementById('closePreviewBtn');
  const previewMoodWrap = document.getElementById('previewMoodWrap');
  const previewMoodBorder = document.getElementById('previewMoodBorder');
  const previewMoodText = document.getElementById('previewMoodText');
  const previewAboutText = document.getElementById('previewAboutText');
  const previewSpotify = document.getElementById('previewSpotify');
  const previewSongName = document.getElementById('previewSongName');
  const previewArtistName = document.getElementById('previewArtistName');
  const previewActionBtns = document.querySelectorAll('.preview-action-btn');
  const fullImageViewer = document.getElementById('fullImageViewer');
  const fullImage = document.getElementById('fullImage');
  const closeFullImageBtn = document.getElementById('closeFullImageBtn');

  /* ===== COPY USERNAME + ID ===== */
  if (copyProfileBtn) {
    copyProfileBtn.addEventListener('click', async () => {
      const username = usernameText ? usernameText.textContent.trim() : '@Faith_mike';
      const userId = idText ? idText.textContent.trim() : '234567';
      const textToCopy = `${username} • ${userId}`;
      try {
        await navigator.clipboard.writeText(textToCopy);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      if (copyIcon) copyIcon.style.display = 'none';
      if (checkIcon) checkIcon.style.display = 'block';
      if (copiedText) copiedText.style.display = 'block';
      setTimeout(() => {
        if (copyIcon) copyIcon.style.display = 'block';
        if (checkIcon) checkIcon.style.display = 'none';
        if (copiedText) copiedText.style.display = 'none';
      }, 2000);
    });
  }

  /* ===== SAVE BUTTON LOGIC ===== */
  let hasEditedProfile = false;
  let hasEditedMood = false;
  function activateMainSave() {
    hasEditedProfile = true;
    if (mainSaveBtn) mainSaveBtn.classList.remove('is-inactive');
  }
  function deactivateMainSave() {
    hasEditedProfile = false;
    if (mainSaveBtn) mainSaveBtn.classList.add('is-inactive');
  }
  function activateMoodSave() {
    hasEditedMood = true;
    if (moodSaveBtn) moodSaveBtn.classList.remove('is-inactive');
  }
  function deactivateMoodSave() {
    hasEditedMood = false;
    if (moodSaveBtn) moodSaveBtn.classList.add('is-inactive');
  }
  if (mainSaveBtn) {
    mainSaveBtn.addEventListener('click', () => {
      if (mainSaveBtn.classList.contains('is-inactive')) return;
      deactivateMainSave();
    });
  }

  /* ===== ABOUT ME ===== */
  if (aboutInput) {
    aboutInput.addEventListener('input', () => {
      activateMainSave();
      if (previewAboutText) {
        previewAboutText.textContent = aboutInput.value.trim() === '' ? 'No description yet' : aboutInput.value;
      }
    });
  }

  /* ===== MOOD POPUP ===== */
  if (openMoodBtn && moodPopup) {
    openMoodBtn.addEventListener('click', () => {
      moodPopup.hidden = false;
      refreshIcons();
    });
  }
  if (closeMoodBtn && moodPopup) {
    closeMoodBtn.addEventListener('click', () => { moodPopup.hidden = true; });
  }
  if (moodPopup) {
    moodPopup.addEventListener('click', (e) => {
      if (e.target === moodPopup) moodPopup.hidden = true;
    });
  }
  if (moodInput) {
    moodInput.addEventListener('input', () => { activateMoodSave(); });
  }
  if (moodSelectBtn && moodSelectList) {
    moodSelectBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      moodSelectList.hidden = !moodSelectList.hidden;
    });
    document.addEventListener('click', (e) => {
      if (!moodSelectBtn.contains(e.target) && !moodSelectList.contains(e.target)) {
        moodSelectList.hidden = true;
      }
    });
  }
  const moodSelectItems = document.querySelectorAll('.mood-select-item');
  moodSelectItems.forEach(item => {
    item.addEventListener('click', () => {
      if (moodSelectLabel) moodSelectLabel.textContent = item.dataset.value;
      if (moodSelectList) moodSelectList.hidden = true;
      activateMoodSave();
    });
  });
  const durationBtns = document.querySelectorAll('.duration-btn');
  let selectedDuration = '24 hours';
  durationBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      durationBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedDuration = btn.dataset.duration;
      activateMoodSave();
    });
  });
  const visibilityBtns = document.querySelectorAll('.visibility-btn');
  let selectedVisibility = 'Contacts';
  visibilityBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      visibilityBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedVisibility = btn.dataset.visibility;
      activateMoodSave();
    });
  });
  const suggestionBtns = document.querySelectorAll('.suggestion-btn');
  suggestionBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      suggestionBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const suggestionText = btn.textContent.trim();
      if (moodInput) moodInput.value = suggestionText;
      activateMoodSave();
    });
  });
  if (moodSaveBtn) {
    moodSaveBtn.addEventListener('click', () => {
      if (moodSaveBtn.classList.contains('is-inactive')) return;
      const moodText = moodInput ? moodInput.value.trim() : '';
      if (moodPillText) {
        moodPillText.textContent = moodText === '' ? 'share your mood' : moodText;
      }
      if (previewMoodWrap && previewMoodText) {
        if (moodText === '') {
          previewMoodWrap.hidden = true;
        } else {
          previewMoodWrap.hidden = false;
          previewMoodText.textContent = moodText;
        }
      }
      if (previewMoodBorder) {
        previewMoodBorder.hidden = (moodText === '');
      }
      activateMainSave();
      if (moodPopup) moodPopup.hidden = true;
      deactivateMoodSave();
    });
  }

  /* ===== PROFILE IMAGE ===== */
  function updateProfileClickable() {
    const hasImage = profileImage && profileImage.src !== '' && !profileImage.hidden;
    if (roundProfileBox) {
      if (hasImage) roundProfileBox.classList.add('is-clickable');
      else roundProfileBox.classList.remove('is-clickable');
    }
    if (previewRoundProfileBox) {
      if (hasImage) previewRoundProfileBox.classList.add('is-clickable');
      else previewRoundProfileBox.classList.remove('is-clickable');
    }
  }
  updateProfileClickable();
  if (roundProfileBox) {
    roundProfileBox.addEventListener('click', (e) => {
      if (e.target.closest('#editPhotoBtn') || e.target.closest('#photoPill') || e.target.closest('#openMoodBtn')) return;
      if (!profileImage || profileImage.hidden || !profileImage.src) return;
      openFullImage(profileImage.src);
    });
  }
  if (previewRoundProfileBox) {
    previewRoundProfileBox.addEventListener('click', (e) => {
      if (e.target.closest('#previewMoodWrap') || e.target.closest('#previewMoodBorder')) return;
      if (!previewProfileImage || previewProfileImage.hidden || !previewProfileImage.src) return;
      openFullImage(previewProfileImage.src);
    });
  }

  /* ===== EDIT BUTTON + PHOTO PILL ===== */
  if (editPhotoBtn && photoPill) {
    editPhotoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      photoPill.hidden = !photoPill.hidden;
    });
    document.addEventListener('click', (e) => {
      if (!photoPill.contains(e.target) && !editPhotoBtn.contains(e.target)) {
        photoPill.hidden = true;
      }
    });
  }
  function setProfileImage(imageSrc) {
    if (profileImage) {
      profileImage.src = imageSrc;
      profileImage.hidden = false;
    }
    if (previewProfileImage) {
      previewProfileImage.src = imageSrc;
      previewProfileImage.hidden = false;
    }
    updateProfileClickable();
    activateMainSave();
  }
  if (takePhotoBtn && uploadPhotoInput) {
    takePhotoBtn.addEventListener('click', () => {
      uploadPhotoInput.setAttribute('capture', 'user');
      uploadPhotoInput.click();
      if (photoPill) photoPill.hidden = true;
    });
  }
  if (uploadPhotoBtn && uploadPhotoInput) {
    uploadPhotoBtn.addEventListener('click', () => {
      uploadPhotoInput.removeAttribute('capture');
      uploadPhotoInput.click();
      if (photoPill) photoPill.hidden = true;
    });
  }
  if (uploadPhotoInput) {
    uploadPhotoInput.addEventListener('change', () => {
      const file = uploadPhotoInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => { setProfileImage(e.target.result); };
      reader.readAsDataURL(file);
      uploadPhotoInput.value = '';
    });
  }
  if (removePhotoBtn) {
    removePhotoBtn.addEventListener('click', () => {
      if (profileImage) {
        profileImage.src = '';
        profileImage.hidden = true;
      }
      if (previewProfileImage) {
        previewProfileImage.src = '';
        previewProfileImage.hidden = true;
      }
      updateProfileClickable();
      activateMainSave();
      if (photoPill) photoPill.hidden = true;
    });
  }

  /* ============================================================
     SPOTIFY - REAL CONNECTION, NO DEMO
     Click Connect/Disconnect -> only show waiting state.
     Connection js send profile.spotify.connect/disconnect.
     Backend do Spotify permission (OAuth) + API.
     Backend event profile:spotifyUpdated reach connection,
     connection applySpotify() render button/song/artist/bars:
       playing -> song + artist, bars animate
       paused  -> Last played song + artist, bars paused
       none    -> No music playing (edit), preview hide
     Profile.js no decide connected state again.
     ============================================================ */
  if (spotifyConnectBtn) {
    spotifyConnectBtn.addEventListener('click', () => {
      if (spotifyConnectBtn.disabled) return;
      const isConnected = spotifyConnectBtn.classList.contains('is-connected');
      spotifyConnectBtn.textContent = isConnected ? 'Disconnecting...' : 'Connecting...';
      spotifyConnectBtn.disabled = true;
      // Safety: if backend no reply in 15s, enable back
      setTimeout(() => { spotifyConnectBtn.disabled = false; }, 15000);
    });
  }
  // Backend confirm reach: enable button back.
  // Connection render the real text/state, this only unlock.
  window.addEventListener('profile:spotifyUpdated', () => {
    if (spotifyConnectBtn) spotifyConnectBtn.disabled = false;
  });
  window.addEventListener('konnekt:error', (e) => {
    if (!e.detail?.action?.startsWith('profile.spotify')) return;
    if (spotifyConnectBtn) {
      spotifyConnectBtn.disabled = false;
      spotifyConnectBtn.textContent =
        spotifyConnectBtn.classList.contains('is-connected') ? 'Disconnect' : 'Connect';
    }
  });
  document.querySelectorAll('.music-bars').forEach(bars => {
    bars.classList.add('paused');
  });

  /* ===== PREVIEW POPUP ===== */
  function openPreviewPopup() {
    if (previewAboutText && aboutInput) {
      previewAboutText.textContent = aboutInput.value.trim() === '' ? 'No description yet' : aboutInput.value;
    }
    if (previewMoodWrap && previewMoodText && moodPillText) {
      const currentMood = moodPillText.textContent.trim();
      if (currentMood === '' || currentMood === 'share your mood') {
        previewMoodWrap.hidden = true;
      } else {
        previewMoodWrap.hidden = false;
        previewMoodText.textContent = currentMood;
      }
    }
    if (previewMoodBorder && moodPillText) {
      const currentMood = moodPillText.textContent.trim();
      previewMoodBorder.hidden = (currentMood === '' || currentMood === 'share your mood');
    }
    if (previewBackground) previewBackground.hidden = false;
    const previewCard = document.querySelector('.preview-popup-card');
    if (previewCard) previewCard.scrollTop = 0;
    refreshIcons();
  }
  function closePreviewPopup() {
    if (previewBackground) previewBackground.hidden = true;
  }
  if (openPreviewBtn) openPreviewBtn.addEventListener('click', openPreviewPopup);
  if (closePreviewBtn) closePreviewBtn.addEventListener('click', closePreviewPopup);
  if (previewBackground) {
    previewBackground.addEventListener('click', (e) => {
      if (e.target === previewBackground) closePreviewPopup();
    });
  }
  previewActionBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      return;
    });
  });

  /* ===== FULL IMAGE VIEWER ===== */
  function openFullImage(src) {
    if (!fullImageViewer || !fullImage) return;
    fullImage.src = src;
    fullImageViewer.hidden = false;
  }
  if (closeFullImageBtn && fullImageViewer) {
    closeFullImageBtn.addEventListener('click', () => {
      fullImageViewer.hidden = true;
      if (fullImage) fullImage.src = '';
    });
  }
  if (fullImageViewer) {
    fullImageViewer.addEventListener('click', (e) => {
      if (e.target === fullImageViewer) {
        fullImageViewer.hidden = true;
        if (fullImage) fullImage.src = '';
      }
    });
  }

  if (cancelButton) {
    cancelButton.addEventListener('click', () => {
      console.log('Cancel clicked - go back');
    });
  }

});