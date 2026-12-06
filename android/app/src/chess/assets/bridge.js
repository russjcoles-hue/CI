/* Joins Chess Coach up to the Android app. The app puts this at the top of the page, before the app's own code.
   The game ships inside the app, so no service worker (it would only hold on to old copies after an update).
   Back is handled by the page itself (window.appBack in app.js). */
(function () {
  if (window.__ccBridge || !window.AndroidApp) return;
  window.__ccBridge = true;
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.register = function () { return Promise.reject(new Error("not needed in the app")); };
      navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
    }
  } catch (e) {}
  window.open = function (u) { if (u) window.AndroidApp.openUrl(String(new URL(u, location.href))); return null; };
})();
