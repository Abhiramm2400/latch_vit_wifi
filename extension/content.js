// ─── Latch Content Script ─────────────────────────────────────────────────────
// Runs on phc.prontonetworks.com pages only.
// Bug 1 fix: removed dead message sends ("alreadyGranted", "portalDetected")
// that were never handled in background.js.
// The webNavigation listener in background.js handles detection reliably.
// This script's only job now: close the captive portal tab after login
// so the user doesn't have to manually dismiss it.

(function () {
  const bodyText = document.body ? document.body.innerText : "";

  // If Latch already logged us in and this tab shows Access Granted,
  // close it automatically after a short delay so it doesn't linger.
  if (bodyText.includes("Access Granted")) {
    setTimeout(() => {
      window.close();
    }, 1200);
  }
  // If the login form is showing, background.js already fired the POST
  // via webNavigation. Nothing to do here — just let the tab sit until
  // the page updates to "Access Granted" and then close itself.
})();
