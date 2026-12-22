/* ============================================================
   connect-for-profile-page.js
   Profile.js = UI only, e send nothing, Spotify demo don comot.
   This file: collect edits, send on Main Save, receive
   profile data from core, fill displays, render Spotify state.
   Namespace: profile.* actions, profile:* events.
============================================================ */
(function () {
  // ===== SEND + QUEUE =====
  const pendingSend = [];
  function send(action, payload) {
    if (window.Konnekt?.send) window.Konnekt.send(action, payload);
    else pendingSend.push({ action, payload });
  }
  const $ = id => document.getElementById(id);
  const field = (form, name) =>
    document.querySelector(`[data-form="${form}"][data-field="${name}"]`);

  let photoRemoved = false;

  // Core ready/reconnected: flush queue + ask my profile
  ['konnekt:ready', 'konnekt:reconnected'].forEach(ev =>
    window.addEventListener(ev, () => {
      pendingSend.splice(0).forEach(m => window.Konnekt?.send(m.action, m.payload));
      send('profile.get', {});
    }));

  // ===== COLLECT + SEND =====
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-connect]');
    if (!el) return;
    const action = el.dataset.connect;

    // Mood Save / Remove Photo: NO send yet, Main Save commit all
    if (action === 'profile.photo.remove') photoRemoved = true;
    if (action === 'profile.mood.save') return;

    // Main Save: one bundle go core -> backend
    if (action === 'profile.save') {
      if (el.classList.contains('is-inactive')) return;
      const img = $('profileImage');
      const photoDataUrl = (!photoRemoved && img && !img.hidden &&
        img.src.startsWith('data:')) ? img.src : null;
      const feeling = field('profile-mood', 'feeling')?.textContent.trim();
      send('profile.save', {
        about: field('profile', 'about')?.value.trim() || '',
        mood: {
          text: field('profile-mood', 'text')?.value.trim() || '',
          feeling: feeling === 'Select option' ? null : feeling,
          duration: document.querySelector('.duration-btn.active')?.dataset.duration || '24 hours',
          visibility: document.querySelector('.visibility-btn.active')?.dataset.visibility || 'Contacts'
        },
        photoDataUrl,
        photoRemoved
      });
      photoRemoved = false;
    }

    // Spotify: send immediately, no Main Save.
    // Check is-connected CLASS, no button text, because
    // profile.js don change text to Connecting... already.
    if (action === 'profile.spotify.toggle') {
      const connected = el.classList.contains('is-connected');
      send(connected ? 'profile.spotify.disconnect' : 'profile.spotify.connect', {});
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'uploadPhotoInput' && e.target.files[0]) photoRemoved = false;
  });

  // ===== RECEIVE + FILL DISPLAYS =====
  function setDisplay(name, value) {
    document.querySelectorAll(`[data-display="${name}"]`).forEach(el => {
      if (el.tagName === 'IMG') { el.src = value || ''; el.hidden = !value; }
      else el.textContent = value || '';
    });
  }
  function applyProfile(p = {}) {
    if (p.username) setDisplay('profile.username', p.username);
    if (p.id != null) setDisplay('profile.id', String(p.id));
    if ('photoUrl' in p) setDisplay('profile.photo', p.photoUrl);
    if ('about' in p) {
      if ($('aboutInput')) $('aboutInput').value = p.about || '';
      setDisplay('profile.about', p.about || 'No description yet');
    }
    if (p.mood) {
      const text = p.mood.text || '';
      setDisplay('profile.mood', text || 'share your mood');
      if ($('previewMoodText')) $('previewMoodText').textContent = text;
      if ($('previewMoodWrap')) $('previewMoodWrap').hidden = !text;
      if ($('moodInput')) $('moodInput').value = text;
    }
    if (p.spotify) applySpotify(p.spotify);
  }

  // Spotify render, backend na truth:
  // {connected:false}
  // {connected:true, state:'playing', song, artist}
  // {connected:true, state:'paused',  song, artist} = Last played
  // {connected:true, state:'none'} = No music playing
  function applySpotify(s = {}) {
    const btn = $('spotifyConnectBtn');
    if (btn) {
      btn.disabled = false;
      btn.textContent = s.connected ? 'Disconnect' : 'Connect';
      btn.classList.toggle('is-connected', !!s.connected);
    }
    const playing = s.connected && s.state === 'playing';
    const paused = s.connected && s.state === 'paused';
    const none = s.connected && (!s.state || s.state === 'none');

    // Edit page: show status even if no music
    if ($('spotifyNowPlaying')) $('spotifyNowPlaying').hidden = !s.connected;
    // Preview/other people: hide if no music at all
    if ($('previewSpotify')) $('previewSpotify').hidden = !(playing || paused);

    if (none) {
      setDisplay('profile.spotify.song', 'No music playing');
      setDisplay('profile.spotify.artist', '');
    } else {
      setDisplay('profile.spotify.song', s.song || '');
      setDisplay('profile.spotify.artist', s.artist || '');
    }
    // Preview label: Listening to / Last played
    const label = document.querySelector('.preview-spotify-label');
    if (label) label.textContent = paused ? 'Last played' : 'Listening to';
    // Edit page prefix for paused
    if (paused && $('spotifySongName'))
      $('spotifySongName').textContent = 'Last played: ' + (s.song || '');

    document.querySelectorAll('.music-bars').forEach(b =>
      b.classList.toggle('paused', !playing));
  }

  // Backend events from core
  window.addEventListener('profile:data', e => applyProfile(e.detail));
  window.addEventListener('profile:saved', e => applyProfile(e.detail));
  window.addEventListener('profile:spotifyUpdated', e => applySpotify(e.detail));
  window.addEventListener('profile:moodUpdated', e => applyProfile({ mood: e.detail }));

  // Spotify permission page: backend give authUrl, open am.
  // User allow for Spotify, backend callback save token,
  // then backend push profile:spotifyUpdated.
  window.addEventListener('profile:spotifyAuth', e => {
    if (e.detail?.authUrl) window.open(e.detail.authUrl, '_blank');
  });

  window.addEventListener('konnekt:error', (e) => {
    const { action, message } = e.detail || {};
    if (!action?.startsWith('profile.')) return;
    if (message) alert(message);
  });

  window.ConnectProfile = { send };
})();