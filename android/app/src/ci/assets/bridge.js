/* Joins the CI Game up to the Android app. The app puts this at the top of the page, before the game's own code.
   Files the game saves go to Downloads/CI Game, Copy uses the phone's clipboard, printing and links work,
   Back closes whatever's open first, and the patch notes get a "Check for updates" button. */
(function () {
  if (window.__ciBridge || !window.AndroidApp) return;
  window.__ciBridge = true;
  var A = window.AndroidApp;

  // the game ships inside the app, so no service worker: it would only hold on to old copies after an update
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.register = function () { return Promise.reject(new Error("not needed in the app")); };
      navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
    }
  } catch (e) {}

  // files the game makes (backups, cheat sheets, packs) arrive as <a download> links to blob: or data: addresses
  function send(href, name) {
    fetch(href).then(function (r) { return r.blob(); }).then(function (b) {
      var fr = new FileReader();
      fr.onload = function () { A.saveFile(name || "ci-game-file", b.type || "application/octet-stream", String(fr.result).split(",")[1] || ""); };
      fr.readAsDataURL(b);
    }).catch(function () {});
  }
  function isFile(a) { return !!(a && a.hasAttribute && a.hasAttribute("download") && /^(blob|data):/.test(a.href || "")); }
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (isFile(this)) { send(this.href, this.getAttribute("download")); return; } return click.call(this); };
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (isFile(a)) { e.preventDefault(); send(a.href, a.getAttribute("download")); }
  }, true);

  // no Web Share inside the app, so the game falls back to saving the file
  try { navigator.canShare = function () { return false; }; } catch (e) {}
  // copying goes through the phone's clipboard, which always works
  try {
    if (navigator.clipboard) navigator.clipboard.writeText = function (t) { A.copyText(String(t)); return Promise.resolve(); };
  } catch (e) {}

  window.print = function () { A.print(); };
  window.open = function (u) { if (u) A.openUrl(String(new URL(u, location.href))); return null; };

  // Back: close the app's own screens first, then let the game's Back handling do the rest
  // (popup, then main menu). Returns false when there's nothing left, and the app goes to the background.
  window.appBack = function () {
    var q = function (s) { return document.querySelector(s); };
    try {
      if (window.__skinBack && window.__skinBack()) return true;  // the app skin's own screens (podium, shop)
      if (q(".car-intro")) { var go = q('.car-intro [data-car="introgo"]'); if (go) go.click(); return true; }
      if (q("#cc")) { var x = q('#cc [data-ccact="cancel"]'); if (x) x.click(); return true; }
      if (q("#car")) { var c = q("#car .cc-x"); if (c) c.click(); return true; }
      if (typeof FX !== "undefined" && FX.active) { FX.active.done(false, true); return true; }  // skip the animation that's playing
      if (history.state && history.state.ciGame) { history.back(); return true; }
      var ov = q("#ov");
      if (ov && !ov.hidden && typeof closeOv === "function") { closeOv(); return true; }
      if (typeof HOME !== "undefined" && !HOME.on && typeof showHome === "function") { showHome(); return true; }
    } catch (e) {}
    return false;
  };

  // the patch notes get a "Check for updates" button, with the app's version
  new MutationObserver(function () {
    var pn = document.querySelector("#ov .pn");
    if (!pn || pn.querySelector(".pn-upd")) return;
    var b = document.createElement("button");
    b.className = "chip pn-upd"; b.type = "button";
    b.textContent = "🔄 Check for updates (app v" + A.version() + ")";
    b.style.marginBottom = "12px";
    b.addEventListener("click", function (e) { e.stopPropagation(); A.checkUpdates(); });
    pn.insertBefore(b, pn.firstChild);
  }).observe(document, { childList: true, subtree: true });
})();
