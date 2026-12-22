/* ============================================================
   connect-for-signup.js - SLIM - NO CUT
   signup.html ONLY. No put for index.html.
   sign-flow.js = screens + validation + demo + auth:queue
   This file = auth:queue -> core, backend auth:* -> SignUI
   DEMO true localhost: sign-flow no queue, this file sleep.
   DEMO false: every auth action must reach backend now.
   Core must NO offline-queue auth.* OTP/password/login.
   Script order signup.html:
   core.js -> index-gate.js -> sign-flow.js -> connect-for-signup.js
============================================================ */
(function () {
  "use strict";

  function send(action, payload) {
    if (!window.Konnekt?.send) {
      window.SignUI?.showError(action, "No connection. Try again.");
      return;
    }
    // avatarFile inside payload na File object.
    // Core handle upload/FormData, connection no touch am.
    window.Konnekt.send(action, payload || {});
  }

  /* ===== SIGN-FLOW QUEUE -> CORE =====
     auth.signup.start      {email, termsAccepted:true}
     auth.otp.resend        {email}
     auth.otp.verify        {email, code}
     auth.signup.password   {signupToken, password}
     auth.username.check    {username}
     auth.signup.username   {signupToken, username}
     auth.signup.profile    {signupToken, about, thought, avatarFile}
     auth.signup.campus     {signupToken, campus} campus null = skip
     auth.google.start      {mode:'signup'|'login'}
     auth.login             {email, password}
     auth.forgot.start      {email}
     auth.forgot.otp.verify {email, code}
     auth.forgot.password   {email, resetToken, newPassword}
     auth.resume            {signupToken}
  */
  window.addEventListener("auth:queue", (e) => {
    const { action, payload } = e.detail || {};
    if (!action?.startsWith("auth.")) return;
    send(action, payload);
  });

  /* ===== BACKEND EVENTS -> SIGN UI =====
     Core dispatch these from backend reply.
     auth:complete: core save session/token FIRST, then dispatch.
  */
  const routes = {
    "auth:otpSent": "onOtpSent",                   // {email, resent?}
    "auth:otpVerified": "onOtpVerified",           // {signupToken, step:'password'}
    "auth:passwordSaved": "onPasswordSaved",       // {step:'username'}
    "auth:usernameStatus": "onUsernameStatus",     // {username, available, suggestions:[]}
    "auth:usernameSaved": "onUsernameSaved",       // {username, step:'onboarding'}
    "auth:profileSaved": "onProfileSaved",         // {step:'campus', avatarUrl}
    "auth:googleUrl": "onGoogleUrl",               // {url}
    "auth:googleComplete": "onGoogleComplete",     // {email, signupToken, step}
    "auth:forgotOtpSent": "onForgotOtpSent",       // {email}
    "auth:forgotOtpVerified": "onForgotOtpVerified", // {resetToken}
    "auth:passwordReset": "onPasswordReset",       // {}
    "auth:resumeStep": "onResumeStep",             // {step, email, username}
    "auth:complete": "onComplete"                  // {user:{email,username}, step:'main'}
  };
  Object.entries(routes).forEach(([event, method]) => {
    window.addEventListener(event, (e) => {
      window.SignUI?.[method]?.(e.detail || {});
    });
  });

  /* ===== BACKEND / CORE ERROR -> SIGN UI =====
     {action:'auth.otp.verify', message:'Wrong code...', field?}
     Sign-flow put message for correct screen error text.
     Username check error: tick hide, no popup.
  */
  window.addEventListener("konnekt:error", (e) => {
    const { action, message, field } = e.detail || {};
    if (!action?.startsWith("auth.")) return;
    window.SignUI?.showError(action, message || "Something went wrong. Try again.", field);
  });

  window.ConnectSignup = { send };
})();+