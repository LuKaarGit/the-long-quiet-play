// Phone and tablet helpers for the web build, loaded from the page head (see html/head_include
// in export_presets.cfg). The CI workflow copies this folder next to index.html.
//
// iPhone Safari has no Fullscreen API for anything but video, so there the way to lose the URL bar
// is to add the game to the Home Screen, which opens it as a standalone web app. Android and iPad
// browsers do support fullscreen, and get a button for it.
(function () {
  "use strict";
  var doc = document;
  var ua = navigator.userAgent || "";
  // iPadOS reports itself as a Mac; a touchscreen gives it away.
  var isIOS = /iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;

  function standalone() {
    return navigator.standalone === true ||
      (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches));
  }
  function fsElement() {
    return doc.fullscreenElement || doc.webkitFullscreenElement || null;
  }
  function canFullscreen() {
    var el = doc.documentElement;
    return !standalone() && !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled) &&
      !!(el.requestFullscreen || el.webkitRequestFullscreen);
  }
  function lockLandscape() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock("landscape").catch(function () {});
      }
    } catch (e) { /* not supported */ }
  }
  function toggleFullscreen() {
    var el = doc.documentElement;
    try {
      if (fsElement()) {
        (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      } else {
        var p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        if (p && p.then) { p.then(lockLandscape, function () {}); } else { lockLandscape(); }
      }
    } catch (e) { return false; }
    return true;
  }

  // The game calls these through JavaScriptBridge.
  window.tlq = {
    touch: function () { return touch; },
    shortSide: function () { return Math.min(window.innerWidth, window.innerHeight); },
    canFullscreen: canFullscreen,
    isFullscreen: function () { return !!fsElement(); },
    toggleFullscreen: toggleFullscreen,
    standalone: standalone,
  };

  var css = [
    "html, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none;",
    "  -webkit-tap-highlight-color: transparent; overscroll-behavior: none; }",
    "#tlq-rotate { display: none; position: fixed; inset: 0; z-index: 30; background: #121414; color: #d8d2c4;",
    "  font: 18px/1.5 system-ui, -apple-system, sans-serif; align-items: center; justify-content: center;",
    "  text-align: center; padding: 24px; }",
    "@media (orientation: portrait) and (pointer: coarse) and (max-width: 700px) { #tlq-rotate { display: flex; } }",
    "#tlq-tip { position: fixed; left: 50%; top: 10px; transform: translateX(-50%); z-index: 20;",
    "  max-width: min(92vw, 560px); display: flex; gap: 10px; align-items: center;",
    "  background: rgba(18,20,20,0.94); color: #d8d2c4; border: 1px solid #5a4220; border-radius: 8px;",
    "  padding: 8px 10px 8px 14px; font: 14px/1.4 system-ui, -apple-system, sans-serif; }",
    "#tlq-tip b { color: #d9922e; }",
    "#tlq-tip button { flex: none; font: 600 14px system-ui, -apple-system, sans-serif; border: 0; border-radius: 5px;",
    "  padding: 8px 12px; background: #d9922e; color: #151210; }",
    "#tlq-tip button.x { background: transparent; color: #8d887c; padding: 8px; font-size: 18px; line-height: 1; }",
  ].join("\n");

  function el(tag, attrs, text) {
    var e = doc.createElement(tag);
    for (var k in attrs) { e.setAttribute(k, attrs[k]); }
    if (text) { e.textContent = text; }
    return e;
  }

  function seen(key) { try { return localStorage.getItem(key) === "1"; } catch (e) { return false; } }
  function remember(key) { try { localStorage.setItem(key, "1"); } catch (e) { /* private mode */ } }

  function showTip() {
    if (!touch || standalone()) { return; }
    var tip = el("div", { id: "tlq-tip", role: "note" });
    var close = el("button", { class: "x", "aria-label": "Dismiss" }, String.fromCharCode(215));
    var text = el("span");
    if (canFullscreen()) {
      text.textContent = "Play with the whole screen:";
      var go = el("button", {}, "Full screen");
      go.addEventListener("click", function () { toggleFullscreen(); tip.remove(); });
      tip.append(text, go, close);
    } else if (isIOS) {
      if (seen("tlq-a2hs-tip")) { return; }
      // Safari's Share button is in the address bar, or under the "..." menu on iOS 26.
      text.innerHTML = "To lose the address bar, tap <b>Share</b> (or <b>&hellip;</b> then Share) and choose " +
        "<b>Add to Home Screen</b>, then play from the new icon. Saves there are kept apart from Safari's.";
      tip.append(text, close);
    } else {
      return;
    }
    close.addEventListener("click", function () { remember("tlq-a2hs-tip"); tip.remove(); });
    doc.body.appendChild(tip);
    if (!isIOS) { setTimeout(function () { tip.remove(); }, 20000); }
  }

  function setup() {
    doc.head.appendChild(el("style", {}, css));
    var rot = el("div", { id: "tlq-rotate" });
    rot.innerHTML = "<div><div style='font-size:42px'>&#10227;</div>Turn your phone sideways to play.</div>";
    doc.body.appendChild(rot);
    showTip();
  }

  if (doc.readyState === "loading") { doc.addEventListener("DOMContentLoaded", setup); } else { setup(); }
})();
