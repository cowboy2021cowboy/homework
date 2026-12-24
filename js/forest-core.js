/* Character Forest scoring core — pure logic, no DOM. Works in the browser and in Node.
   One TREE per character. A tree grows ONLY from independent correct answers (no hint, first try).
   Hinted answers, wrong answers and guided tracing never lower a tree; they just bring the review back tomorrow.
   State lives under the NEW key `zhForest` (per child profile). Nothing here touches zhV2 / zhStars. */
(function (g) {
  'use strict';
  var KEY = 'zhForest', INTERVALS = [1, 3, 7, 14, 30], STAR_CAP = 20, MAX_NEW = 5, NEW_CAP = 10, MAX_DUE = 5, MAX_IDS = 1500;
  var SKILLS = ['recognition', 'listening', 'handwriting', 'speaking'];   /* speaking: only independent, recognised, first-try readings of a character shown WITHOUT any sound or pinyin (Panda Park, v8.4) */
  var RESULTS = ['correct', 'hinted', 'incorrect'];
  var TREE = [{ stage: 0, emoji: '🌰', label: '种子' }, { stage: 1, emoji: '🌱', label: '发芽' }, { stage: 2, emoji: '🌿', label: '小树' }, { stage: 3, emoji: '🌳', label: '大树' }];

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return dateStr(d); }
  function diffDays(a, b) { var A = parse(a), B = parse(b); return Math.round((Date.UTC(A.getFullYear(), A.getMonth(), A.getDate()) - Date.UTC(B.getFullYear(), B.getMonth(), B.getDate())) / 864e5); }
  function okDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }

  function clampGoal(n) { n = Math.round(+n); return n >= MAX_NEW && n <= NEW_CAP ? n : MAX_NEW; }
  function emptyProfile() { return { trees: {}, daily: {}, route: null, ids: {}, stars: 0, goal: MAX_NEW }; }
  function emptyState() { return { v: 1, byProfile: {} }; }

  /* ---- load / save with validation (never throws, never loses a valid profile) ---- */
  function sanitize(raw) {
    var out = emptyState(); if (!raw || typeof raw !== 'object' || raw.v !== 1 || !raw.byProfile || typeof raw.byProfile !== 'object') return out;
    Object.keys(raw.byProfile).forEach(function (pid) {
      var p = raw.byProfile[pid]; if (!p || typeof p !== 'object') return; var q = emptyProfile();
      q.stars = Math.max(0, Math.min(1e6, +p.stars || 0)); q.goal = clampGoal(p.goal);
      Object.keys(p.trees || {}).slice(0, 5000).forEach(function (c) {
        var t = p.trees[c]; if (!t || !okDate(t.first)) return; var nt = { first: t.first, skills: {} };
        Object.keys(t.skills || {}).forEach(function (k) {
          var s = t.skills[k]; if (SKILLS.indexOf(k) < 0 || !s) return;
          nt.skills[k] = { n: Math.max(0, +s.n || 0), ok: Math.max(0, +s.ok || 0), stage: Math.max(0, Math.min(5, +s.stage || 0)), due: okDate(s.due) ? s.due : t.first, last: RESULTS.indexOf(s.last) >= 0 ? s.last : '', days: (Array.isArray(s.days) ? s.days : []).filter(okDate).slice(-60) };
        });
        q.trees[c] = nt;
      });
      Object.keys(p.daily || {}).slice(-400).forEach(function (d) { if (okDate(d) && p.daily[d]) q.daily[d] = { stars: Math.max(0, +p.daily[d].stars || 0), n: Math.max(0, +p.daily[d].n || 0), ok: Math.max(0, +p.daily[d].ok || 0) }; });
      if (p.route && okDate(p.route.date) && Array.isArray(p.route.chars)) q.route = { date: p.route.date, chars: p.route.chars.filter(function (x) { return x && typeof x.c === 'string' && (x.kind === 'new' || x.kind === 'due' || x.kind === 'carry'); }).slice(0, 12), done: (Array.isArray(p.route.done) ? p.route.done : []).filter(function (x) { return typeof x === 'string'; }).slice(0, 12) };
      Object.keys(p.ids || {}).slice(-MAX_IDS).forEach(function (i) { q.ids[i] = 1; });
      out.byProfile[pid] = q;
    });
    return out;
  }
  function load(storage) { try { return sanitize(JSON.parse(storage.getItem(KEY) || 'null')); } catch (e) { return emptyState(); } }
  function save(storage, st) { try { storage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; } }
  function activeProfile(storage) { try { var v = JSON.parse(storage.getItem('zhV2') || 'null'); if (v && typeof v.active === 'string' && v.active) return v.active; } catch (e) {} return 'default'; }
  function profile(st, pid) { return st.byProfile[pid] || (st.byProfile[pid] = emptyProfile()); }

  /* ---- scoring ---- */
  function newSkill(today) { return { n: 0, ok: 0, stage: 0, due: today, last: '', days: [] }; }
  function dayRec(P, d) { return P.daily[d] || (P.daily[d] = { stars: 0, n: 0, ok: 0 }); }
  /* e = {id, c, skill, result}. result: 'correct' = independent first try; 'hinted' = needed help / guided; 'incorrect'. */
  function record(P, e, today) {
    if (!e || typeof e.id !== 'string' || !e.id || typeof e.c !== 'string' || !e.c || SKILLS.indexOf(e.skill) < 0 || RESULTS.indexOf(e.result) < 0 || !okDate(today)) return { applied: false, stars: 0 };
    if (P.ids[e.id]) return { applied: false, stars: 0 };
    P.ids[e.id] = 1; var ids = Object.keys(P.ids); if (ids.length > MAX_IDS) ids.slice(0, ids.length - MAX_IDS).forEach(function (i) { delete P.ids[i]; });
    var t = P.trees[e.c] || (P.trees[e.c] = { first: today, skills: {} }), s = t.skills[e.skill] || (t.skills[e.skill] = newSkill(today)), d = dayRec(P, today), stars = 0;
    s.n++; d.n++; s.last = e.result;
    if (e.result === 'correct') {
      s.ok++; d.ok++; if (s.days.indexOf(today) < 0 || !s.stage) s.stage = Math.min(s.stage + 1, INTERVALS.length);   /* one step a day: ten right answers in one game are still one day of learning */
      s.due = addDays(today, INTERVALS[s.stage - 1]);
      if (s.days.indexOf(today) < 0) s.days.push(today);
      if (d.stars < STAR_CAP) { stars = 1; d.stars++; P.stars++; }
    } else {
      var tomorrow = addDays(today, 1); if (s.n === 1 || s.due > tomorrow || s.due <= today) s.due = tomorrow;   // come back tomorrow; stage is NOT lowered
    }
    if (P.route && P.route.date === today && e.skill === 'recognition' && P.route.chars.some(function (x) { return x.c === e.c; }) && P.route.done.indexOf(e.c) < 0) P.route.done.push(e.c);
    return { applied: true, stars: stars };
  }
  function correctDays(t) { var o = {}; Object.keys(t.skills).forEach(function (k) { t.skills[k].days.forEach(function (d) { o[d] = 1; }); }); return Object.keys(o).sort(); }
  /* seed -> sprout (1 correct day) -> small tree (2 days) -> big tree (3 days, at least 7 days after the first) */
  function treeStage(t) {
    if (!t) return TREE[0]; var d = correctDays(t), n = d.length;
    var st = n >= 3 && diffDays(d[d.length - 1], d[0]) >= 7 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0; return TREE[st];
  }
  /* Skills that decide when a character comes back. Handwriting is left out: tracing is always guided, so it can never be "correct"
     and used to bring every traced character back every single day. */
  function known(t) { return Object.keys(t.skills).filter(function (k) { return k !== 'handwriting' && t.skills[k].n > 0; }); }
  function started(P, c) { return !!P.trees[c] && known(P.trees[c]).length > 0; }
  /* One review date per character, not one per skill. A mistake brings it back on that skill's date, until any later correct answer settles it;
     otherwise the best-known skill decides (an easy listening answer in a game must not pull back a character already known well). */
  function dueDate(t) {
    var ks = known(t), days = correctDays(t), last = days[days.length - 1] || '', wrong = null, best = null;
    ks.forEach(function (k) { var s = t.skills[k];
      if (s.last !== 'correct') { if (last < s.due && (wrong === null || s.due < wrong)) wrong = s.due; }
      if (best === null || s.due > best) best = s.due; });
    return wrong || best;
  }
  function dueChars(P, today) {
    var list = []; Object.keys(P.trees).forEach(function (c) { var due = dueDate(P.trees[c]); if (due !== null && due <= today) list.push({ c: c, due: due }); });
    list.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; }); return list.map(function (x) { return x.c; });
  }
  /* Today's route = up to MAX_DUE reviews, then the characters left unfinished from the last route (kind 'carry'),
     then fresh characters in curriculum order, so that carry + fresh = the child's daily goal (5 to 10). Fixed for the day once built. */
  function readOk(P, c) { var t = P.trees[c], r = t && t.skills.recognition; return !!(r && r.ok > 0); }   /* already read correctly outside the route: no need to carry it */
  function route(P, today, order, opts) {
    opts = opts || {};
    if (P.route && P.route.date === today) return P.route;
    var goal = clampGoal(opts.goal || P.goal), due = dueChars(P, today).slice(0, opts.maxDue || MAX_DUE), have = {}; due.forEach(function (c) { have[c] = 1; });
    var carry = [];
    if (P.route && P.route.date < today) P.route.chars.forEach(function (x) { if (x.kind !== 'due' && P.route.done.indexOf(x.c) < 0 && !have[x.c] && !readOk(P, x.c) && carry.length < NEW_CAP) { carry.push(x.c); have[x.c] = 1; } });
    var fresh = (order || []).filter(function (c) { return !started(P, c) && !have[c]; }).slice(0, Math.max(0, goal - carry.length));
    P.route = { date: today, chars: due.map(function (c) { return { c: c, kind: 'due' }; }).concat(carry.map(function (c) { return { c: c, kind: 'carry' }; }), fresh.map(function (c) { return { c: c, kind: 'new' }; })), done: [] };
    return P.route;
  }
  /* The child (or parent) picks 5..10 new characters a day. Changing it today adds characters, or removes only the ones not started yet. */
  function setGoal(P, n, today, order) {
    P.goal = clampGoal(n); var r = P.route; if (!r || r.date !== today) return P.goal;
    var isNew = function (x) { return x.kind !== 'due'; }, count = function () { return r.chars.filter(isNew).length; };
    if (count() < P.goal) {
      var have = {}; r.chars.forEach(function (x) { have[x.c] = 1; });
      (order || []).filter(function (c) { return !started(P, c) && !have[c]; }).slice(0, P.goal - count()).forEach(function (c) { r.chars.push({ c: c, kind: 'new' }); });
    }
    for (var i = r.chars.length - 1; i >= 0 && count() > P.goal; i--) { var x = r.chars[i]; if (isNew(x) && r.done.indexOf(x.c) < 0 && !P.trees[x.c]) r.chars.splice(i, 1); }
    return P.goal;
  }
  function summary(P, today) {
    var stages = [0, 0, 0, 0], acc = {}, streak = 0, week = { stars: 0, n: 0, ok: 0 };
    Object.keys(P.trees).forEach(function (c) { stages[treeStage(P.trees[c]).stage]++; Object.keys(P.trees[c].skills).forEach(function (k) { var s = P.trees[c].skills[k], a = acc[k] || (acc[k] = { n: 0, ok: 0 }); a.n += s.n; a.ok += s.ok; }); });
    var day = today; if (!(P.daily[day] && P.daily[day].n > 0)) day = addDays(day, -1);
    while (P.daily[day] && P.daily[day].n > 0) { streak++; day = addDays(day, -1); }
    for (var i = 0; i < 7; i++) { var w = P.daily[addDays(today, -i)]; if (w) { week.stars += w.stars; week.n += w.n; week.ok += w.ok; } }
    var td = P.daily[today] || { stars: 0, n: 0, ok: 0 };
    return { stars: P.stars, todayStars: td.stars, starsLeft: Math.max(0, STAR_CAP - td.stars), trees: Object.keys(P.trees).length, stages: stages, due: dueChars(P, today).length, streak: streak, acc: acc, week: week };
  }
  /* union merge for backup/sync: nothing is lost; for equal keys the record with more attempts wins */
  function merge(a, b) {
    var out = sanitize(a), inc = sanitize(b);
    Object.keys(inc.byProfile).forEach(function (pid) {
      var P = out.byProfile[pid], Q = inc.byProfile[pid]; if (!P) { out.byProfile[pid] = Q; return; }
      P.stars = Math.max(P.stars, Q.stars); if (!P.route || (Q.route && Q.route.date > P.route.date)) P.goal = Q.goal;
      Object.keys(Q.trees).forEach(function (c) { var T = P.trees[c]; if (!T) { P.trees[c] = Q.trees[c]; return; }
        if (Q.trees[c].first < T.first) T.first = Q.trees[c].first;
        Object.keys(Q.trees[c].skills).forEach(function (k) { var A = T.skills[k], B = Q.trees[c].skills[k]; if (!A || B.n > A.n) { var days = A ? A.days : []; T.skills[k] = B; B.days = Array.from(new Set(B.days.concat(days))).sort(); } else { A.days = Array.from(new Set(A.days.concat(B.days))).sort(); } }); });
      Object.keys(Q.daily).forEach(function (d) { var A = P.daily[d], B = Q.daily[d]; P.daily[d] = A ? { stars: Math.max(A.stars, B.stars), n: Math.max(A.n, B.n), ok: Math.max(A.ok, B.ok) } : B; });
      Object.keys(Q.ids).forEach(function (i) { P.ids[i] = 1; });
      if (Q.route && (!P.route || Q.route.date > P.route.date)) P.route = Q.route;
      else if (Q.route && P.route.date === Q.route.date) Q.route.done.forEach(function (c) { if (P.route.done.indexOf(c) < 0 && P.route.chars.some(function (x) { return x.c === c; })) P.route.done.push(c); });   /* same day on two devices: finished on one = finished on both */
    });
    return out;
  }

  var api = { KEY: KEY, INTERVALS: INTERVALS, STAR_CAP: STAR_CAP, MAX_NEW: MAX_NEW, NEW_CAP: NEW_CAP, clampGoal: clampGoal, setGoal: setGoal, MAX_DUE: MAX_DUE, SKILLS: SKILLS, TREE: TREE, dateStr: dateStr, addDays: addDays, diffDays: diffDays, emptyProfile: emptyProfile, emptyState: emptyState, sanitize: sanitize, load: load, save: save, activeProfile: activeProfile, profile: profile, record: record, treeStage: treeStage, dueChars: dueChars, dueDate: dueDate, route: route, summary: summary, merge: merge };
  g.ForestCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
