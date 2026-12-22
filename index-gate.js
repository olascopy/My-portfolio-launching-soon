/* ==================================================================
   INDEX-GATE.JS - CLEAN GATE ONLY
   index.html: splash -> finished? show app + PWA 30s : go signup.html
   signup.html: finished? go index.html : stay, sign-flow runs
   Zoom/image lock: all pages. No email/OTP/Google/campus here.
================================================================== */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const currentPage = window.location.pathname.split("/").pop().toLowerCase() || "index.html";
  const isIndexPage = currentPage === "" || currentPage === "index.html" || currentPage === "index.htm";
  const isSignupPage = ["signup.html", "sign.html", "sign-up.html"].includes(currentPage);

  /* ================= NO ZOOM - ALL PAGES ================= */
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
  document.addEventListener("contextmenu", (e) => {
    if (e.target?.tagName === "IMG" || e.target?.closest?.(".no-copy")) e.preventDefault();
  });
  document.addEventListener("dragstart", (e) => {
    if (e.target?.tagName === "IMG") e.preventDefault();
  });
  function lockSplash(splashId) {
    const splash = $(splashId); if (!splash) return;
    splash.style.userSelect = "none"; splash.style.webkitUserSelect = "none";
    splash.style.webkitTouchCallout = "none"; splash.style.webkitTapHighlightColor = "transparent";
    splash.style.touchAction = "none";
    splash.querySelectorAll("*").forEach((el) => {
      el.style.userSelect = "none"; el.style.webkitUserSelect = "none";
      el.style.webkitTouchCallout = "none"; el.style.webkitTapHighlightColor = "transparent";
      if (el.tagName === "IMG") {
        el.draggable = false; el.style.pointerEvents = "none"; el.style.webkitUserDrag = "none";
      }
    });
    ["copy", "cut", "paste", "selectstart", "contextmenu", "dragstart"].forEach((t) =>
      splash.addEventListener(t, (e) => e.preventDefault()));
    splash.addEventListener("mousedown", (e) => e.preventDefault());
  }
  function fixImages() {
    $$("img").forEach((img) => {
      img.draggable = false; img.style.userSelect = "none";
      img.style.webkitUserDrag = "none"; img.style.webkitTouchCallout = "none";
      if (["index-splash-image", "pwa-icon", "konnekt-image", "konnekt-image-small",
           "profile-logo", "app-logo", "no-copy-img"].some((c) => img.classList.contains(c))) {
        img.style.objectFit = "contain"; img.style.objectPosition = "center";
        img.style.pointerEvents = "none";
      }
    });
  }
  fixImages();
  if (document.body) new MutationObserver(fixImages).observe(document.body, { childList: true, subtree: true });

  /* ================= PROGRESS ================= */
  const PROGRESS_KEY = "konnekt_signup_progress";
  const PWA_NOTNOW_KEY = "konnekt_pwa_notnow";
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null"); } catch { return null; }
  }
  function saveProgress(data) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...(loadProgress() || {}), ...data })); } catch {}
  }
  function clearProgress() { try { localStorage.removeItem(PROGRESS_KEY); } catch {} }
  function hasFinishedSignup() {
    const p = loadProgress();
    return !!p && p.loggedIn === true && p.step === "main" && p.finished === true;
  }

  /* ================= SIDEBAR / MAIN - INDEX ONLY ================= */
  function hideGate() {
    document.body?.classList.remove("gate-passed");
    $$(".sidebar-section").forEach((el) => { el.style.display = "none"; el.style.visibility = "hidden"; });
    const main = $("mainApp");
    if (main) { main.style.display = "none"; main.style.visibility = "hidden"; }
  }
  function showGate() {
    document.body?.classList.add("gate-passed");
    $$(".sidebar-section").forEach((el) => { el.style.display = ""; el.style.visibility = ""; });
    const main = $("mainApp");
    if (main) { main.style.display = ""; main.style.visibility = ""; }
  }

  /* ================= PWA - INDEX ONLY ================= */
  const isInstalled = () => window.navigator.standalone === true ||
    !!window.matchMedia?.("(display-mode: standalone)").matches;
  function wasNotNowRecently() {
    try {
      const t = parseInt(localStorage.getItem(PWA_NOTNOW_KEY) || "0", 10);
      return !!t && Date.now() - t < 2 * 24 * 60 * 60 * 1000;
    } catch { return false; }
  }
  let deferredPrompt = null, pwaTimer = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredPrompt = e; });
  window.addEventListener("appinstalled", () => { deferredPrompt = null; hidePwa(); });
  function showPwa() {
    if (!isIndexPage || !$("pwaOverlay") || isInstalled() || wasNotNowRecently()) return;
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if ($("pwaIphoneSteps")) $("pwaIphoneSteps").hidden = !isIOS;
    if ($("pwaAndroidSteps")) $("pwaAndroidSteps").hidden = isIOS;
    $("pwaOverlay").hidden = false;
    $("pwaInstallBtn")?.focus();
  }
  function hidePwa() { if ($("pwaOverlay")) $("pwaOverlay").hidden = true; }
  $("pwaInstallBtn")?.addEventListener("click", () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choice) => {
        if (choice.outcome === "accepted") hidePwa();
        deferredPrompt = null;
      });
    } else if (isInstalled()) hidePwa();
  });
  $("pwaNotNowBtn")?.addEventListener("click", () => {
    try { localStorage.setItem(PWA_NOTNOW_KEY, String(Date.now())); } catch {}
    hidePwa();
  });
  $("pwaOverlay")?.addEventListener("click", function (e) {
    if (e.target === this) {
      try { localStorage.setItem(PWA_NOTNOW_KEY, String(Date.now())); } catch {}
      hidePwa();
    }
  });
  let pwaTouchY = 0;
  $("pwaSheet")?.addEventListener("touchstart", (e) => { pwaTouchY = e.touches[0].clientX ? e.touches[0].clientY : 0; }, { passive: true });
  $("pwaSheet")?.addEventListener("touchend", (e) => {
    if (e.changedTouches[0].clientY - pwaTouchY > 80) {
      try { localStorage.setItem(PWA_NOTNOW_KEY, String(Date.now())); } catch {}
      hidePwa();
    }
  }, { passive: true });

  /* ================= GATE FLOW ================= */
  let gateStarted = false;
  function startGate() {
    if (gateStarted) return; gateStarted = true;
    fixImages();
    console.log("[Konnekt Gate] page =", currentPage, "| finished =", hasFinishedSignup());

    if (isIndexPage) {
      hideGate(); hidePwa(); lockSplash("indexFirstSplash");
      const splash = $("indexFirstSplash");
      if (splash) { splash.hidden = false; splash.style.display = "flex"; }
      setTimeout(() => {
        if (!hasFinishedSignup()) { window.location.href = "signup.html"; return; }
        if (splash) { splash.style.display = "none"; splash.hidden = true; }
        showGate();
        clearTimeout(pwaTimer);
        pwaTimer = setTimeout(showPwa, 30000);
      }, 1500);
      return;
    }
    if (isSignupPage) {
      lockSplash("firstSplash");
      if (hasFinishedSignup()) window.location.href = "index.html";
      return; // else stay, sign-flow.js runs signup
    }
  }

  window.KonnektGate = {
    hasFinishedSignup, loadProgress, saveProgress, clearProgress,
    isInstalled, showPwa, hidePwa, showGate, hideGate, isIndexPage, isSignupPage
  };
  // NO window.KonnektSignup here. Sign-flow owns that.

  if (isIndexPage) hideGate();
  lockSplash("indexFirstSplash"); lockSplash("firstSplash");
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startGate);
  else startGate();
})();