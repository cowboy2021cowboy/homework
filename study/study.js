/* Shared helpers for the Study Center pages (review / words / writing).
   Reads the active child from zhV2 and Forest data via ForestCore. Writes ONLY: zhForest (review page, independent single-character answers, via ForestCore.record)
   and zhGameLast[pid][gameId]. No new storage keys. Audio is never recorded. */
(function (root) {
  var F = root.ForestCore, D = root.LDATA && root.LDATA.chars || {};
  var S = { F: F, D: D };
  S.pid = function () { try { return F.activeProfile(localStorage); } catch (e) { return 'default'; } };
  S.today = function () { return F.dateStr(); };
  S.load = function () { return F.load(localStorage); };
  S.P = function (st) { return F.profile(st || S.load(), S.pid()); };
  S.shuffle = function (a, seed) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  S.pick = function (a, n, not) { var o = []; S.shuffle(a).forEach(function (x) { if (o.length < n && (not || []).indexOf(x) < 0 && o.indexOf(x) < 0) o.push(x); }); return o; };
  var voice = null;
  function pickVoice() { try { var vs = speechSynthesis.getVoices().filter(function (x) { return /^zh/i.test(x.lang) || /Mandarin|普通话/i.test(x.name); }); var saved = localStorage.getItem('zhLessonVoice'); voice = vs.find(function (x) { return x.name === saved; }) || vs.sort(function (a, b) { return (/Google/i.test(a.name) ? 0 : 1) - (/Google/i.test(b.name) ? 0 : 1); })[0] || null; } catch (e) {} }
  try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
  S.say = function (t, rate) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; if (voice) u.voice = voice; u.rate = rate || .85; speechSynthesis.speak(u); } catch (e) {} };
  S.sayChar = function (c) { var a = new Audio(S.base + 'world/chars/' + c.codePointAt(0).toString(16) + '.mp3'); a.onerror = function () { S.say(c, .7); }; var p = a.play(); if (p && p.catch) p.catch(function () { S.say(c, .7); }); };
  S.base = '../';
  S.record = function (c, skill, result) { try { var st = S.load(), r = F.record(S.P(st), { id: 'rv-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), c: c, skill: skill, result: result }, S.today()); F.save(localStorage, st); return r; } catch (e) { return { applied: false, stars: 0 }; } };
  S.last = function (game, obj) { try { var all = JSON.parse(localStorage.getItem('zhGameLast') || '{}'), p = S.pid(); (all[p] = all[p] || {})[game] = Object.assign({ date: new Date().toISOString() }, obj); localStorage.setItem('zhGameLast', JSON.stringify(all)); } catch (e) {} };
  S.hasZh = function (t) { return /[\u4e00-\u9fff]/.test(t); };
  S.esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* characters this child has met (tree started) in order of recency of first meeting */
  S.known = function () { var P = S.P(); return Object.keys(P.trees).filter(function (c) { return D[c]; }); };
  root.Study = S;
})(window);
