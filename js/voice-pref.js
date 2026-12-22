/* Per-device voice privacy preference (a parent setting; not synced, not per child).
   Default OFF: the child's voice stays on the device (on-device recognition only; buttons / self-read otherwise).
   When a parent turns ON "online recognition", the browser's own online speech service may be used: the voice is sent to the browser vendor
   (Google / Apple) by the browser itself. This app never records, stores or sends audio anywhere. */
(function (root) {
  var K = 'zhVoiceCloud';
  function cloudAllowed() { try { return localStorage.getItem(K) === '1'; } catch (e) { return false; } }
  function setCloud(v) { try { if (v) localStorage.setItem(K, '1'); else localStorage.removeItem(K); } catch (e) {} }
  /* Phones and tablets (incl. iPadOS, which reports itself as a Mac). On these the native on-device check has crashed the tab, so it is never called. */
  function isPhone() { var ua = navigator.userAgent || ''; return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); }
  root.VoicePref = { cloudAllowed: cloudAllowed, setCloud: setCloud, isPhone: isPhone };
})(typeof window !== 'undefined' ? window : globalThis);
