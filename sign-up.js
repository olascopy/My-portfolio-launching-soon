/* ==================================================================
   SIGN-FLOW.JS - CLEAN v3
   Fix: Google G only, no border/design around G
   Fix: Username always displays @, sends clean name to backend
   DEMO false: queue -> connect-for-signup -> core -> backend
================================================================== */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const DEMO_MODE = true;
  const host = location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "::1" || location.protocol === "file:";
  const DEMO = DEMO_MODE === true && isLocal;
  const TEST_OTP = "123456";
  const TEST_TAKEN = ["Faith_mike", "John_doe", "Mary_jane"];

  document.documentElement.dataset.konnektDemo = DEMO ? "true" : "false";
  const style = document.createElement("style");

  document.head.appendChild(style);
  console.log("[Konnekt Signup] DEMO =", DEMO, "| version = v3-google-g-username-at");

  function syncDemoElements() {
    $$("[data-demo]").forEach((el) => {
      el.hidden = !DEMO;
      el.style.display = DEMO ? "" : "none";
      if (el.id === "testOtpDisplay" || el.id === "testForgotOtpDisplay")
        el.textContent = DEMO ? "Code: " + TEST_OTP : "";
    });
  }

  let termsChecked = false, signupMode = "email", currentEmail = "";
  let signupToken = "", resetToken = "", selectedCampus = "";
  let onboardingIndex = 0, otpTimerInterval = null, pending = null;
  let usernameCheckId = 0, started = false;

  /* NO ZOOM / IMAGE LOCK */
  ["gesturestart", "gesturechange", "gestureend"].forEach((t) =>
    document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener("wheel", (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && ["+", "-", "0", "=", "_"].includes(e.key)) e.preventDefault();
  });
  let lastTouchEnd = 0;
  document.addEventListener("touchend", (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) e.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", (e) => { if (e.target?.tagName === "IMG") e.preventDefault(); });
  document.addEventListener("dragstart", (e) => { if (e.target?.tagName === "IMG") e.preventDefault(); });

  function lockFirstSplash() {
    const splash = $("firstSplash"); if (!splash) return;
    splash.style.userSelect = "none"; splash.style.webkitUserSelect = "none";
    splash.style.webkitTouchCallout = "none"; splash.style.webkitTapHighlightColor = "transparent";
    splash.style.touchAction = "none";
    splash.querySelectorAll("*").forEach((el) => {
      el.style.userSelect = "none"; el.style.webkitUserSelect = "none";
      el.style.webkitTouchCallout = "none"; el.style.webkitTapHighlightColor = "transparent";
      if (el.tagName === "IMG") { el.draggable = false; el.style.pointerEvents = "none"; el.style.webkitUserDrag = "none"; }
    });
    ["copy", "cut", "paste", "selectstart", "contextmenu", "dragstart"].forEach((t) =>
      splash.addEventListener(t, (e) => e.preventDefault()));
    splash.addEventListener("mousedown", (e) => e.preventDefault());
  }
  function fixImages() {
    $$("img").forEach((img) => {
      img.draggable = false; img.style.userSelect = "none"; img.style.webkitUserDrag = "none";
      if (img.classList.contains("konnekt-image") || img.classList.contains("konnekt-image-small")) {
        img.style.objectFit = "contain"; img.style.objectPosition = "center";
      }
      if (img.classList.contains("onboarding-image")) {
        img.style.objectFit = "cover"; img.style.objectPosition = "center";
      }
    });
    syncDemoElements();
  }
  if (document.body) new MutationObserver(fixImages).observe(document.body, { childList: true, subtree: true });

  /* SHOW / POPUP / ERROR */
  function hideAllBgs() {
    $$(".signup-bg").forEach((b) => { b.hidden = true; });
    if ($("firstSplash")) $("firstSplash").style.display = "none";
  }
  function showBg(id) {
    hideAllBgs();
    const el = $(id); if (el) { el.hidden = false; el.scrollTop = 0; }
    window.scrollTo(0, 0); fixImages();
  }
  function showSplashOnly() {
    $$(".signup-bg").forEach((b) => { b.hidden = true; });
    const s = $("firstSplash"); if (s) { s.style.display = "flex"; lockFirstSplash(); }
  }
  let popupOkCb = null;
  function showPopup(msg, title, okCb) {
    if (!$("appPopupOverlay")) { alert(msg); if (okCb) okCb(); return; }
    $("appPopupTitle").textContent = title || "Notice";
    $("appPopupMessage").textContent = msg;
    $("appPopupCancelBtn").hidden = true;
    popupOkCb = okCb || null;
    $("appPopupOverlay").hidden = false;
  }
  $("appPopupOkBtn")?.addEventListener("click", () => {
    $("appPopupOverlay").hidden = true;
    if (popupOkCb) { const cb = popupOkCb; popupOkCb = null; cb(); }
  });
  $("appPopupOverlay")?.addEventListener("click", function (e) {
    if (e.target === this) { this.hidden = true; popupOkCb = null; }
  });
  function fieldError(id, msg) { const el = $(id); if (el) { el.textContent = msg || ""; el.hidden = !msg; } }
  const ERROR_FIELDS = {
    "auth.signup.start": "signupEmailError", "auth.otp.verify": "otpError",
    "auth.otp.resend": "otpError", "auth.signup.password": "passwordError",
    "auth.signup.username": "usernameError", "auth.username.check": "usernameError",
    "auth.signup.campus": "campusSetupError", "auth.login": "loginError",
    "auth.forgot.start": "forgotEmailError", "auth.forgot.otp.verify": "forgotOtpError",
    "auth.forgot.password": "forgotNewError"
  };

  /* PROGRESS */
  const PROGRESS_KEY = "konnekt_signup_progress";
  function loadProgress() { try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null"); } catch { return null; } }
  function saveProgress(data) { try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...(loadProgress() || {}), ...data })); } catch {} }
  function clearProgress() { try { localStorage.removeItem(PROGRESS_KEY); } catch {} }

  /* USERNAME @ HELPERS */
  const cleanUsername = (v) => String(v || "").trim().replace(/^@+/, "");
  const displayUsername = (v) => "@" + cleanUsername(v);
  function setUsernameDisplay() {
    const input = $("usernameInput"); if (!input) return;
    let clean = cleanUsername(input.value);
    if (clean) clean = clean.charAt(0).toUpperCase() + clean.slice(1);
    input.value = "@" + clean;
    return clean;
  }

  /* QUEUE OR DEMO */
  function setPending(action, btn) {
    clearPending();
    pending = { action, btn: btn || null, html: btn?.innerHTML || "" };
    if (btn) { btn.disabled = true; btn.textContent = "Please wait..."; }
    pending.timer = setTimeout(() => {
      if (pending?.action === action) SignUI.showError(action, "No response. Check connection and try again.");
    }, 20000);
  }
  function clearPending() {
    if (!pending) return;
    clearTimeout(pending.timer);
    if (pending.btn) { pending.btn.disabled = false; pending.btn.innerHTML = pending.html; }
    pending = null;
  }
  function queue(action, payload, btn) {
    if (pending && action !== "auth.username.check") return;
    if (action !== "auth.username.check") setPending(action, btn);
    if (DEMO) { setTimeout(() => demoReply(action, payload || {}), 350); return; }
    console.log("[Signup QUEUE -> connection]", action);
    window.dispatchEvent(new CustomEvent("auth:queue", { detail: { action, payload: payload || {} } }));
  }
  function demoReply(action, p) {
    if (!DEMO) return;
    if (action === "auth.signup.start") return SignUI.onOtpSent({ email: p.email });
    if (action === "auth.otp.resend") return SignUI.onOtpSent({ email: p.email, resent: true });
    if (action === "auth.otp.verify") return p.code === TEST_OTP
      ? SignUI.onOtpVerified({ signupToken: "demo-signup-token", step: "password" })
      : SignUI.showError(action, "Wrong code. For demo, use 123456.");
    if (action === "auth.signup.password") return SignUI.onPasswordSaved({ step: "username" });
    if (action === "auth.username.check") {
      const taken = TEST_TAKEN.includes(p.username);
      return SignUI.onUsernameStatus({ username: p.username, available: !taken, suggestions: taken ? [p.username + "1", p.username + "_1"] : [] });
    }
    if (action === "auth.signup.username") return TEST_TAKEN.includes(p.username)
      ? SignUI.showError(action, "This username is taken.")
      : SignUI.onUsernameSaved({ username: p.username, step: "onboarding" });
    if (action === "auth.signup.profile") return SignUI.onProfileSaved({ step: "campus" });
    if (action === "auth.signup.campus") return SignUI.onComplete({ step: "main", user: { email: currentEmail } });
    if (action === "auth.google.start") return p.mode === "login"
      ? SignUI.onComplete({ step: "main", user: { email: "demo-google@gmail.com" } })
      : SignUI.onGoogleComplete({ email: "demo-google@gmail.com", signupToken: "demo-google-token", step: "password" });
    if (action === "auth.login") return SignUI.onComplete({ step: "main", user: { email: p.email } });
    if (action === "auth.forgot.start") return SignUI.onForgotOtpSent({ email: p.email });
    if (action === "auth.forgot.otp.verify") return p.code === TEST_OTP
      ? SignUI.onForgotOtpVerified({ resetToken: "demo-reset-token" })
      : SignUI.showError(action, "Wrong code. For demo, use 123456.");
    if (action === "auth.forgot.password") return SignUI.onPasswordReset({});
    if (action === "auth.resume") {
      const prog = loadProgress();
      return SignUI.onResumeStep({ step: prog?.step || "welcome", email: prog?.email || "", username: prog?.username || "" });
    }
    clearPending();
  }

  /* BACKEND REPLIES */
  const SignUI = {
    onOtpSent(d) {
      clearPending(); currentEmail = d.email || currentEmail;
      saveProgress({ email: currentEmail, otpVerified: false, step: "otp" });
      syncDemoElements(); startOtpTimer(); showBg("otpBg");
      if (d.resent) showPopup(DEMO ? "New code sent. For demo, use 123456." : "New code sent to your email.", "Code Sent");
      setTimeout(() => document.querySelector("#otpBg .otp-box")?.focus(), 100);
    },
    onOtpVerified(d) {
      clearPending(); signupToken = d.signupToken || signupToken;
      saveProgress({ signupToken, otpVerified: true, step: d.step || "password" });
      fieldError("otpError", ""); showBg("passwordBg");
    },
    onPasswordSaved(d) {
      clearPending(); saveProgress({ step: d.step || "username" });
      fieldError("passwordError", ""); showBg("usernameBg"); setUsernameDisplay();
    },
    onUsernameStatus(d) {
      const clean = cleanUsername($("usernameInput")?.value || "");
      if (cleanUsername(d.username) !== clean) return;
      const tick = $("usernameTick"), suggest = $("usernameSuggest");
      if (d.available) {
        fieldError("usernameError", ""); if (suggest) suggest.hidden = true;
        if (tick) tick.hidden = clean.length < 3;
      } else {
        fieldError("usernameError", "This username is taken.");
        if (suggest && d.suggestions?.length) {
          suggest.textContent = "Try: " + d.suggestions.map(displayUsername).join(", ");
          suggest.hidden = false;
        }
        if (tick) tick.hidden = true;
      }
    },
    onUsernameSaved(d) {
      clearPending();
      saveProgress({ username: cleanUsername(d.username), step: d.step || "onboarding" });
      showOnboarding(0);
    },
    onProfileSaved(d) {
      clearPending();
      saveProgress({ step: d.step || "campus", avatarUrl: d.avatarUrl || loadProgress()?.avatarUrl || "" });
      showBg("campusSetupBg");
    },
    onGoogleUrl(d) { clearPending(); if (d.url) window.location.href = d.url; },
    onGoogleComplete(d) {
      clearPending(); signupMode = "google"; currentEmail = d.email || currentEmail;
      signupToken = d.signupToken || signupToken;
      saveProgress({ email: currentEmail, signupToken, otpVerified: true, google: true, step: d.step || "password" });
      if ((d.step || "password") === "main") return SignUI.onComplete(d);
      showBg("passwordBg");
    },
    onForgotOtpSent(d) {
      clearPending(); currentEmail = d.email || currentEmail;
      syncDemoElements(); showBg("forgotOtpBg");
      setTimeout(() => document.querySelector("#forgotOtpBg .otp-box")?.focus(), 100);
    },
    onForgotOtpVerified(d) {
      clearPending(); resetToken = d.resetToken || resetToken;
      fieldError("forgotOtpError", ""); showBg("forgotNewBg");
    },
    onPasswordReset() {
      clearPending(); resetToken = "";
      showPopup("Password saved. Please log in again.", "Success", () => showBg("loginBg"));
    },
    onResumeStep(d) {
      clearPending(); currentEmail = d.email || currentEmail;
      if ($("usernameInput")) { $("usernameInput").value = displayUsername(d.username || ""); }
      resumeFromStep(d.step);
    },
    onComplete(d) {
      clearPending();
      saveProgress({ email: d.user?.email || currentEmail, username: cleanUsername(d.user?.username || loadProgress()?.username || ""), step: "main", loggedIn: true, finished: true, signupToken: "" });
      window.location.href = "index.html";
    },
    showError(action, message) {
      clearPending();
      if (action === "auth.username.check") { if ($("usernameTick")) $("usernameTick").hidden = true; return; }
      const id = ERROR_FIELDS[action];
      if (id) fieldError(id, message); else showPopup(message || "Something went wrong. Try again.", "Notice");
    }
  };
  window.SignUI = SignUI;

  /* START / RESUME */
  function resumeFromStep(step) {
    if (step === "password") return showBg("passwordBg");
    if (step === "username") { showBg("usernameBg"); setUsernameDisplay(); return; }
    if (step === "onboarding") return showOnboarding(0);
    if (step === "profile") return showBg("profileSetupBg");
    if (step === "campus") return showBg("campusSetupBg");
    if (step === "main") { window.location.href = "index.html"; return; }
    showBg("welcomeBg");
  }
  function startApp() {
    if (started) return; started = true;
    syncDemoElements(); setUsernameDisplay(); showSplashOnly();
    const prog = loadProgress();
    currentEmail = prog?.email || ""; signupToken = prog?.signupToken || "";
    if (prog?.username && $("usernameInput")) $("usernameInput").value = displayUsername(prog.username);
    setTimeout(() => {
      if (prog?.loggedIn && prog?.step === "main") { window.location.href = "index.html"; return; }
      if (prog?.otpVerified && prog?.step && prog.step !== "otp") {
        if (DEMO) return resumeFromStep(prog.step);
        if (signupToken) return queue("auth.resume", { signupToken });
        return showBg("welcomeBg");
      }
      showBg("welcomeBg");
    }, 1500);
  }

  /* WELCOME / BACK */
  function setTermsChecked(val) {
    termsChecked = val;
    $("termsBox")?.classList.toggle("checked", val);
    if ($("termsTick")) $("termsTick").hidden = !val;
  }
  $("termsBox")?.addEventListener("click", () => setTermsChecked(!termsChecked));
  $("openTermsBg")?.addEventListener("click", () => showBg("termsBg"));
  $("openPrivacyBg")?.addEventListener("click", () => showBg("privacyBg"));
  $$("[data-close]").forEach((btn) => btn.addEventListener("click", () => {
    const t = btn.getAttribute("data-close");
    const map = { termsBg: "welcomeBg", privacyBg: "welcomeBg", signPlaceBg: "welcomeBg", otpBg: "signPlaceBg", passwordBg: "signPlaceBg", usernameBg: "passwordBg", campusSetupBg: "profileSetupBg", loginBg: "welcomeBg", forgotBg: "loginBg", forgotOtpBg: "forgotBg", forgotNewBg: "forgotOtpBg" };
    if (t === "profileSetupBg") return showOnboarding(3);
    showBg(map[t] || "welcomeBg");
  }));
  $("getStartedBtn")?.addEventListener("click", () => {
    if (!termsChecked) return showPopup("Please agree to Terms and Conditions to continue. You must be 13+ to use Konnekt.", "Terms Required");
    saveProgress({ termsAgreed: true, step: "sign" }); showBg("signPlaceBg");
  });
  $("goLoginBtn")?.addEventListener("click", () => showBg("loginBg"));
  $("goLoginFromSignBtn")?.addEventListener("click", () => showBg("loginBg"));
  $("goSignupFromLoginBtn")?.addEventListener("click", () => showBg("signPlaceBg"));

  /* EMAIL / GOOGLE */
  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
  $("continueEmailBtn")?.addEventListener("click", function () {
    const email = ($("signupEmailInput")?.value || "").trim();
    if (!isValidEmail(email)) {
      fieldError("signupEmailError", "Please enter a valid email address.");
      $("signupEmailInput")?.classList.add("is-invalid"); return;
    }
    fieldError("signupEmailError", ""); $("signupEmailInput")?.classList.remove("is-invalid");
    signupMode = "email"; currentEmail = email;
    queue("auth.signup.start", { email, termsAccepted: true }, this);
  });
  $("googleSignupBtn")?.addEventListener("click", function () {
    signupMode = "google"; queue("auth.google.start", { mode: "signup" }, this);
  });
  $("googleLoginBtn")?.addEventListener("click", function () {
    queue("auth.google.start", { mode: "login" }, this);
  });

  /* OTP */
  function setupOtpBoxes(containerId) {
    const boxes = Array.from($(containerId)?.querySelectorAll(".otp-box") || []);
    boxes.forEach((box, i) => {
      box.addEventListener("input", () => {
        box.value = box.value.replace(/[^0-9]/g, "").slice(0, 1);
        if (box.value && i < boxes.length - 1) boxes[i + 1].focus();
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !box.value && i > 0) { boxes[i - 1].focus(); boxes[i - 1].value = ""; e.preventDefault(); }
        if (e.key === "ArrowLeft" && i > 0) boxes[i - 1].focus();
        if (e.key === "ArrowRight" && i < boxes.length - 1) boxes[i + 1].focus();
      });
      box.addEventListener("paste", (e) => {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData("text").replace(/[^0-9]/g, "").slice(0, 6);
        text.split("").forEach((ch, j) => { if (boxes[j]) boxes[j].value = ch; });
        boxes[Math.min(text.length, 5)]?.focus();
      });
    });
  }
  setupOtpBoxes("otpBoxes"); setupOtpBoxes("forgotOtpBoxes");
  const getOtpCode = (id) => Array.from($(id)?.querySelectorAll(".otp-box") || []).map((b) => b.value).join("");
  function startOtpTimer() {
    clearInterval(otpTimerInterval); let left = 60;
    const timerEl = $("otpTimer"), btn = $("resendOtpBtn");
    if (timerEl) timerEl.textContent = left + "s"; if (btn) btn.disabled = true;
    otpTimerInterval = setInterval(() => {
      left--;
      if (timerEl) timerEl.textContent = left > 0 ? left + "s" : "";
      if (left <= 0) { clearInterval(otpTimerInterval); if (btn) btn.disabled = false; }
    }, 1000);
  }
  $("resendOtpBtn")?.addEventListener("click", function () {
    if (!this.disabled) queue("auth.otp.resend", { email: currentEmail }, this);
  });
  $("changeEmailBtn")?.addEventListener("click", () => showBg("signPlaceBg"));
  $("confirmOtpBtn")?.addEventListener("click", function () {
    const code = getOtpCode("otpBoxes");
    if (code.length !== 6) return fieldError("otpError", "Please enter the full 6-digit code.");
    fieldError("otpError", ""); queue("auth.otp.verify", { email: currentEmail, code }, this);
  });

  /* PASSWORD */
  const isValidPassword = (pw) => pw.length >= 8 && /[A-Za-z]/.test(pw) && /[0-9]/.test(pw);
  $("confirmPasswordBtn")?.addEventListener("click", function () {
    const pw = $("signupPasswordInput")?.value || "";
    const confirm = $("signupConfirmPasswordInput")?.value || "";
    if (!isValidPassword(pw)) return fieldError("passwordError", "Password must be 8+ characters, with letter + number.");
    if (pw !== confirm) return fieldError("passwordError", "Passwords do not match.");
    fieldError("passwordError", ""); queue("auth.signup.password", { signupToken, password: pw }, this);
  });

  /* USERNAME - @ ALWAYS SHOW */
  let usernameTimer = null;
  $("usernameInput")?.addEventListener("focus", (e) => {
    setUsernameDisplay();
    if (e.target.value === "@") e.target.setSelectionRange(1, 1);
  });
  $("usernameInput")?.addEventListener("keydown", (e) => {
    if ((e.key === "Backspace" || e.key === "Delete") &&
        e.target.selectionStart <= 1 && e.target.selectionEnd <= 1) e.preventDefault();
  });
  $("usernameInput")?.addEventListener("input", (e) => {
    const val = setUsernameDisplay();
    const suggest = $("usernameSuggest"), tick = $("usernameTick");
    clearTimeout(usernameTimer); if (tick) tick.hidden = true;
    if (val.includes(" ")) {
      fieldError("usernameError", "Username cannot have space. Use _ instead.");
      if (suggest) { suggest.textContent = "Try: @" + val.replace(/\s+/g, "_"); suggest.hidden = false; }
      return;
    }
    if (/[^A-Za-z0-9_]/.test(val)) return fieldError("usernameError", "Only letters, numbers, and _ allowed after @.");
    if (val.length > 20) {
      fieldError("usernameError", "Username is too long.");
      if (suggest) { suggest.textContent = "Try: @" + val.slice(0, 15); suggest.hidden = false; }
      return;
    }
    fieldError("usernameError", ""); if (suggest) suggest.hidden = true;
    if (val.length < 3) return;
    const myId = ++usernameCheckId;
    usernameTimer = setTimeout(() => {
      if (myId === usernameCheckId) queue("auth.username.check", { username: val });
    }, 450);
  });
  $("continueUsernameBtn")?.addEventListener("click", function () {
    const val = setUsernameDisplay();
    if (val.length < 3) return fieldError("usernameError", "Username is too short. Use at least 3 characters after @.");
    if (/[^A-Za-z0-9_]/.test(val) || val.includes(" ")) return fieldError("usernameError", "Please fix your username.");
    queue("auth.signup.username", { signupToken, username: val }, this);
  });

  /* ONBOARDING */
  function showOnboarding(index) {
    onboardingIndex = index; hideAllBgs();
    if ($("onboardingBg")) $("onboardingBg").hidden = false;
    $$(".onboarding-slide").forEach((s, i) => { s.hidden = i !== index; });
    $$("#onboardingDots .dot").forEach((d, i) => d.classList.toggle("active", i === index));
    if ($("onboardingNextBtn")) $("onboardingNextBtn").textContent = index === 3 ? "Continue" : "Next";
    fixImages();
  }
  $("onboardingNextBtn")?.addEventListener("click", () => {
    if (onboardingIndex < 3) return showOnboarding(onboardingIndex + 1);
    saveProgress({ step: "profile" }); showBg("profileSetupBg");
  });
  $("onboardingSkipBtn")?.addEventListener("click", () => {
    saveProgress({ step: "profile" }); showBg("profileSetupBg");
  });
  let touchStartX = 0;
  $("onboardingBg")?.addEventListener("touchstart", (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
  $("onboardingBg")?.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (dx < -50 && onboardingIndex < 3) showOnboarding(onboardingIndex + 1);
    if (dx > 50 && onboardingIndex > 0) showOnboarding(onboardingIndex - 1);
  }, { passive: true });

  /* PROFILE */
  $("pickProfilePicBtn")?.addEventListener("click", () => $("profilePicInput")?.click());
  $("profilePicInput")?.addEventListener("change", (e) => {
    const file = e.target.files[0]; if (!file) return;
    const pic = $("profileSetupPic");
    if (pic) pic.innerHTML = '<img src="' + URL.createObjectURL(file) + '" alt="Profile" style="width:100%;height:100%;object-fit:cover;display:block" />';
  });
  $("connectSpotifyBtn")?.addEventListener("click", () =>
    showPopup("Spotify connect is optional. You can connect it later in Settings.", "Spotify"));
  function sendProfile(btn, skip) {
    queue("auth.signup.profile", {
      signupToken,
      about: skip ? "" : ($("profileAboutInput")?.value || "").trim(),
      thought: skip ? "" : ($("profileThoughtInput")?.value || "").trim(),
      avatarFile: skip ? null : ($("profilePicInput")?.files?.[0] || null)
    }, btn);
  }
  $("continueProfileBtn")?.addEventListener("click", function () { sendProfile(this, false); });
  $("skipProfileBtn")?.addEventListener("click", function () { sendProfile(this, true); });

  /* CAMPUS */
  const CAMPUSES = [
    "University of Lagos (UNILAG)", "University of Ibadan (UI)", "Obafemi Awolowo University (OAU)",
    "University of Nigeria, Nsukka (UNN)", "Ahmadu Bello University (ABU)", "University of Benin (UNIBEN)",
    "University of Ilorin (UNILORIN)", "Covenant University", "Lagos State University (LASU)",
    "Federal University of Technology, Akure (FUTA)", "University of Port Harcourt (UNIPORT)",
    "Nnamdi Azikiwe University (UNIZIK)", "Bayero University Kano (BUK)", "University of Abuja (UNIABUJA)",
    "University of Calabar (UNICAL)", "Federal University of Technology, Owerri (FUTO)",
    "University of Jos (UNIJOS)", "Ladoke Akintola University (LAUTECH)", "Ekiti State University (EKSU)",
    "Rivers State University (RSU)", "Delta State University (DELSU)", "Ambrose Alli University (AAU)",
    "Michael Okpara University (MOUAU)", "Federal University, Oye-Ekiti (FUOYE)", "Babcock University",
    "Redeemer's University", "Landmark University", "Bowen University", "Afe Babalola University (ABUAD)",
    "Pan-Atlantic University", "Igbinedion University", "Elizade University", "Caleb University",
    "Bells University", "Kwararafa University", "Federal Polytechnic Ilaro", "Yaba College of Technology (YABATECH)",
    "Lagos State Polytechnic (LASPOTECH)", "The Polytechnic Ibadan", "Federal Polytechnic Nekede",
    "Kaduna Polytechnic", "Auchi Polytechnic", "Osun State Polytechnic", "Rufus Giwa Polytechnic",
    "Delta State Polytechnic", "Federal College of Education, Zaria", "Adeniran Ogunsanya College of Education",
    "College of Education, Ikere", "Nasarawa State University", "Gombe State University"
  ];
  function renderCampusList() {
    const list = $("campusSetupList"); if (!list) return;
    list.innerHTML = "";
    CAMPUSES.forEach((name) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "campus-item"; b.textContent = name;
      b.addEventListener("click", () => {
        $$(".campus-item").forEach((x) => x.classList.remove("selected"));
        b.classList.add("selected"); selectedCampus = name;
        if ($("customCampusSetupInput")) $("customCampusSetupInput").value = name;
      });
      list.appendChild(b);
    });
  }
  renderCampusList();
  $("customCampusSetupInput")?.addEventListener("input", (e) => { selectedCampus = e.target.value.trim(); });
  $("continueCampusBtn")?.addEventListener("click", function () {
    const campus = ($("customCampusSetupInput")?.value || selectedCampus || "").trim();
    if (!campus) return fieldError("campusSetupError", "Pick your campus or tap Skip.");
    fieldError("campusSetupError", ""); queue("auth.signup.campus", { signupToken, campus }, this);
  });
  $("skipCampusBtn")?.addEventListener("click", function () {
    queue("auth.signup.campus", { signupToken, campus: null }, this);
  });

  /* LOGIN / FORGOT */
  $("loginBtn")?.addEventListener("click", function () {
    const email = ($("loginEmailInput")?.value || "").trim();
    const pw = $("loginPasswordInput")?.value || "";
    if (!isValidEmail(email)) return fieldError("loginError", "Please enter a valid email address.");
    if (!pw) return fieldError("loginError", "Please enter your password.");
    fieldError("loginError", ""); currentEmail = email;
    queue("auth.login", { email, password: pw }, this);
  });
  $("forgotPasswordBtn")?.addEventListener("click", () => showBg("forgotBg"));
  $("sendForgotOtpBtn")?.addEventListener("click", function () {
    const email = ($("forgotEmailInput")?.value || "").trim();
    if (!isValidEmail(email)) return fieldError("forgotEmailError", "Please enter a valid email address.");
    fieldError("forgotEmailError", ""); currentEmail = email;
    queue("auth.forgot.start", { email }, this);
  });
  $("confirmForgotOtpBtn")?.addEventListener("click", function () {
    const code = getOtpCode("forgotOtpBoxes");
    if (code.length !== 6) return fieldError("forgotOtpError", "Please enter the full 6-digit code.");
    fieldError("forgotOtpError", ""); queue("auth.forgot.otp.verify", { email: currentEmail, code }, this);
  });
  $("confirmForgotNewBtn")?.addEventListener("click", function () {
    const pw = $("forgotNewPasswordInput")?.value || "";
    const confirm = $("forgotConfirmPasswordInput")?.value || "";
    if (!isValidPassword(pw)) return fieldError("forgotNewError", "Password must be 8+ characters, with letter + number.");
    if (pw !== confirm) return fieldError("forgotNewError", "Passwords do not match.");
    fieldError("forgotNewError", "");
    queue("auth.forgot.password", { email: currentEmail, resetToken, newPassword: pw }, this);
  });

  window.KonnektSignup = { saveProgress, loadProgress, clearProgress, DEMO, version: "v3-google-g-username-at" };
  syncDemoElements(); lockFirstSplash(); fixImages(); setUsernameDisplay();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startApp);
  else startApp();
})();