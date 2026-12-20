/* Premium Home for chinese.html.
   READ-ONLY: it never writes stars, progress or any storage key except its own display preference `zhHomeMode`.
   Real data comes from the existing globals (V2, stars, V2Core) and from zhBookResume / zhGameLast (read only). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var host = $('premiumHome'), menu = $('menu');
  if (!host || !menu) return;
  var LS = { get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } } };
  var mode = 'premium'; try { if (localStorage.getItem('zhHomeMode') === 'classic') mode = 'classic'; } catch (e) {}
  var catalog = null, view = 'home';

  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null && text !== '') e.textContent = text; if (cls) e.className = cls; return e; }
  function fmt(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function todayStr() { try { return v2Today(); } catch (e) { return fmt(new Date()); } }
  function sameDay(ts) { return ts && fmt(new Date(ts)) === fmt(new Date()); }

  // ---------- real, read-only state ----------
  function readState() {
    var s = { name: '', stars: null, streak: 0, minutes: 0, due: null, adventure: 'start', chars: [], charsLabel: '今日汉字', book: false, game: false, books: 0, chefStars: null, ok: false };
    try {
      if (typeof V2 === 'undefined' || !V2 || !V2.active) return s;
      var p = V2.profiles[V2.active], pid = p.id, today = todayStr();
      s.ok = true; s.name = p.nickname || ''; s.stars = typeof stars === 'number' ? stars : null;
      var daily = V2.daily[pid] || {}, d = daily[today] || { sec: 0 }; s.minutes = Math.round((d.sec || 0) / 60);
      var day = new Date(); if (!(daily[fmt(day)] && daily[fmt(day)].sec > 0)) day.setDate(day.getDate() - 1);
      while (daily[fmt(day)] && daily[fmt(day)].sec > 0) { s.streak++; day.setDate(day.getDate() - 1); }
      var prog = V2.progress[pid] || {};
      s.due = V2Core.dueCount(prog, today, p.settings.skills);
      var sess = Object.keys(V2.sessions).map(function (k) { return V2.sessions[k]; }).filter(function (x) { return x.profileId === pid && x.date === today; });
      var done = sess.some(function (x) { return x.status === 'done'; }), act = sess.some(function (x) { return x.status === 'active'; });
      s.adventure = act ? 'resume' : done ? 'done' : 'start';
      var seen = {}, ids = [];
      sess.forEach(function (x) { (x.queue || []).forEach(function (t) { if (t && t.id && !seen[t.id] && v2Item(t.id)) { seen[t.id] = 1; ids.push(t.id); } }); });
      if (!ids.length) { s.charsLabel = '即将学习'; ids = v2CurrItems(p).filter(function (id) { return !prog[id]; }); }
      s.chars = ids.slice(0, 3).map(function (id) { var it = v2Item(id); return { text: it.text, pinyin: it.p || '' }; });
      var res = LS.get('zhBookResume', { byProfile: {} }).byProfile || {}, mine = res[pid] || {};
      Object.keys(mine).forEach(function (b) { s.books++; if (sameDay(mine[b].updated)) s.book = true; });
      var g = (LS.get('zhGameLast', {})[pid] || {})['panda-chef'];
      if (g) { s.chefStars = g.stars; s.game = typeof g.date === 'string' && g.date.slice(0, 10) === fmt(new Date()); }
    } catch (e) { s.ok = false; }
    return s;
  }

  // ---------- navigation: only existing, real functions ----------
  var nav = {
    forest: function () { location.href = 'lesson.html'; },
    books: function () { location.href = 'huaben.html'; },
    chef: function () { location.href = 'games/panda-chef/index.html'; },
    daily: function () { if (typeof v2Start === 'function') v2Start(); },
    games: function () { setView('games', true); },
    video: function () { if (typeof startActivity === 'function') startActivity('vplan'); },
    parent: function () { if (typeof v2OpenParent === 'function') v2OpenParent(); },
    home: function () { if (view !== 'home') setView('home', true); else window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };

  function panel(title, nodes) {
    var d = $('phPanel'); d.replaceChildren();
    var f = el('form'); f.method = 'dialog'; var x = el('button', '×', 'ph-x'); x.setAttribute('aria-label', '关闭'); f.append(x);
    var body = el('div', '', 'ph-body'); nodes.forEach(function (n) { body.append(n); });
    d.append(f, el('h2', title), body); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function achievements(s) {
    var rows = [['⭐ 星星', s.stars == null ? '—' : s.stars], ['🔥 连续学习', s.streak + ' 天'], ['⏱ 今天学习', s.minutes + ' 分钟'], ['📖 开始读过的绘本', s.books + ' 本'], ['🐼 熊猫小厨师最近一次', s.chefStars == null ? '还没玩过' : s.chefStars + ' 颗星']];
    panel('我的成就', rows.map(function (r) { var p = el('p'); p.append(el('b', r[0] + '：'), document.createTextNode(String(r[1]))); return p; })
      .concat([el('p', '星星只由汉字森林的今日路线发放，这里只显示记录。', 'ph-note')]));
  }

  function setMode(m) {
    mode = m; try { localStorage.setItem('zhHomeMode', m); } catch (e) {}
    sync(); if (m === 'premium') { view = 'home'; draw(); window.scrollTo(0, 0); }
  }
  function sync() {
    var on = mode === 'premium' && menu.classList.contains('active');
    document.body.classList.toggle('ph-on', on);
    document.body.classList.toggle('ph-classic-on', mode === 'classic');
  }

  function setView(v, push) {
    view = v; if (push) { try { history.pushState({ ph: v }, ''); } catch (e) {} }
    draw(); window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', function (e) { if (menu.classList.contains('active')) { view = (e.state && e.state.ph) || 'home'; draw(); } });

  // ---------- today's theme (read-only recommendation; never grants stars) ----------
  var CHEF_WORDS = ['苹果', '香蕉', '鸡蛋', '胡萝卜', '西红柿', '西兰花', '米饭', '牛奶']; // mirrors games/panda-chef/data.js
  var bookTargets = null;
  function loadTargets() {
    if (bookTargets) return Promise.resolve(bookTargets);
    return fetch('books/catalog.json').then(function (r) { return r.json(); }).then(function (c) {
      var list = (c.books || []).filter(function (b) { return b.status === 'published' && b.manifest; });
      return Promise.all(list.map(function (b) {
        return fetch('books/' + b.manifest).then(function (r) { return r.json(); }).then(function (m) {
          var chars = {}; (m.targetCharacters || []).concat(m.targetWords || []).forEach(function (w) { String(w).split('').forEach(function (ch) { chars[ch] = 1; }); });
          return { id: b.id, title: b.title, chars: chars };
        }).catch(function () { return null; });
      }));
    }).then(function (all) { bookTargets = all.filter(Boolean); return bookTargets; });
  }
  function matchTheme(chars, books) {
    var uniq = {}; chars.forEach(function (t) { String(t).split('').forEach(function (ch) { uniq[ch] = 1; }); });
    var best = null;
    books.forEach(function (b) { var hits = Object.keys(uniq).filter(function (ch) { return b.chars[ch]; }); if (hits.length && (!best || hits.length > best.hits.length)) best = { book: b, hits: hits }; });
    var chef = Object.keys(uniq).filter(function (ch) { return CHEF_WORDS.some(function (w) { return w.indexOf(ch) >= 0; }); });
    return { book: best, chef: chef };
  }
  function themeFor(chars) { return loadTargets().then(function (b) { return matchTheme(chars, b); }); }
  function fillTheme(box, s) {
    box.replaceChildren(el('h2', '今日主题'));
    if (!s.chars.length) { box.append(el('p', '开始森林路线后，这里会把今天的汉字和绘本、游戏连起来。', 'ph-note')); return; }
    var row = el('p'); row.append(el('b', '汉字：'), document.createTextNode(s.chars.map(function (c) { return c.text; }).join(' '))); box.append(row);
    themeFor(s.chars.map(function (c) { return c.text; })).then(function (t) {
      var r2 = el('p'), a;
      if (t.book) { a = el('a', '《' + t.book.book.title + '》'); a.href = 'huaben.html'; a.style.textDecoration = 'underline'; r2.append(el('b', '绘本：'), a, document.createTextNode('（里面有：' + t.book.hits.join(' ') + '）')); }
      else r2.append(el('b', '绘本：'), document.createTextNode('今天的字还没有配套绘本'));
      box.append(r2);
      if (t.chef.length) { var r3 = el('p'), g = el('a', '熊猫小厨师'); g.href = 'games/panda-chef/index.html'; g.style.textDecoration = 'underline'; r3.append(el('b', '游戏：'), g, document.createTextNode('（食物名字里有：' + t.chef.join(' ') + '）')); box.append(r3); }
      box.append(el('p', '这是推荐，不计星星。', 'ph-note'));
    }).catch(function () {});
  }

  // ---------- render ----------
  function task(label, done, fn) { var b = el('button'); b.type = 'button'; b.className = 'ph-task' + (done ? ' done' : ''); b.style.cssText = 'background:none;padding:2px 0;text-align:left;min-height:34px'; var i = el('i', done ? '✓' : ''); b.append(i, el('span', label)); b.onclick = fn; return b; }
  function world(key, zh, en, tone, fn) { var a = el('a', '', 'ph-world'); a.href = '#'; a.style.setProperty('--tone', tone); var im = el('img'); im.src = 'home/assets/' + key + '.webp'; im.alt = zh; im.loading = 'lazy'; var d = el('div'); d.append(el('strong', zh), el('small', en + '  ›')); a.append(im, d); a.onclick = function (e) { e.preventDefault(); fn(); }; return a; }

  function draw() {
    sync();
    var s = readState(), h = host; h.replaceChildren();
    // header
    var head = el('header', '', 'ph-head'), brand = el('div', '', 'ph-brand'), bt = el('span'); bt.append(document.createTextNode("Liam's Adventure"), el('small', '利亚姆的中文冒险')); brand.append(el('span', '🐼'), bt);
    var st = el('div', '', 'ph-stats'); st.append(el('span', '⭐ ' + (s.stars == null ? '—' : s.stars)));
    if (s.streak > 0) st.append(el('span', '🔥 连学 ' + s.streak + ' 天'));
    var gear = el('button', '⚙'); gear.type = 'button'; gear.setAttribute('aria-label', '家长专区'); gear.onclick = nav.parent; st.append(gear);
    head.append(brand, st);
    if (view === 'games') { drawGames(h, head, s); return buildChrome(h, s); }
    // hero
    var hero = el('section', '', 'ph-hero'), im = el('img'); im.src = 'home/assets/forest.webp'; im.alt = '熊猫在汉字森林里写字';
    var cp = el('div', '', 'ph-copy'); cp.append(el('small', 'CHARACTER FOREST · 汉字森林'), el('h1', (s.name ? s.name + '，' : '') + '今天去汉字森林吧！'));
    var tl = el('div', '', 'ph-tasks'), items = [], n = 0;
    items.push(task('走完今天的森林路线（汉字练习）', s.adventure === 'done', nav.daily));
    items.push(task(s.due == null ? '复习汉字' : s.due > 0 ? '复习 ' + s.due + ' 个汉字' : '今天没有要复习的汉字', s.due === 0, nav.daily));
    items.push(task('读一本绘本', s.book, nav.books));
    items.push(task('玩一玩熊猫小厨师', s.game, nav.chef));
    items.forEach(function (t) { if (t.classList.contains('done')) n++; tl.append(t); });
    var pr = el('progress'); pr.max = items.length; pr.value = n;
    var go = el('button', s.adventure === 'resume' ? '继续今天的森林路线 ▶' : s.adventure === 'done' ? '再练一练 ⭐' : '开始今天的森林路线 ▶', 'ph-go'); go.type = 'button'; go.onclick = nav.daily;
    var free = el('button', '自由探索 1,092 个汉字（描红·跟读·和熊猫聊天） ›', 'ph-free'); free.type = 'button'; free.onclick = nav.forest;
    cp.append(tl, pr, go, free, el('p', '星星只由森林路线发放；绘本和游戏的对勾只是记录。', 'ph-note'));
    hero.append(im, cp);
    // worlds
    var wt = el('h2', '探索中文世界', 'ph-h2'); wt.append(el('small', 'Explore'));
    var wl = el('section', '', 'ph-worlds');
    wl.append(world('books', '绘本王国', 'Story Kingdom', '#70529b', nav.books), world('games', '冒险游戏岛', 'Game Island', '#226f9a', nav.games), world('video', '动画电影院', 'Video Theater', '#a44a38', nav.video));
    // recommendations
    var rec = el('section', '', 'ph-rec');
    var a1 = el('article'), c1 = el('div', '', 'ph-chars'); a1.append(el('h2', s.charsLabel));
    if (s.chars.length) s.chars.forEach(function (c) { var b = el('button'); b.type = 'button'; b.append(el('b', c.text), el('small', c.pinyin)); b.onclick = function () { if (typeof speakZh === 'function') speakZh(c.text); }; c1.append(b); }); else c1.append(el('p', '开始森林路线后这里会显示今天的汉字。', 'ph-note'));
    a1.append(c1);
    var a2 = el('article'), c2 = el('div', '', 'ph-books'); a2.append(el('h2', '推荐绘本'), c2);
    var a3 = el('article'); a3.append(el('h2', '精选游戏'));
    var f = el('a', '', 'ph-feat'); f.href = 'games/panda-chef/index.html'; var fi = el('img'); fi.src = 'home/assets/chef.webp'; fi.alt = '熊猫小厨师'; fi.loading = 'lazy'; f.append(fi, el('strong', '熊猫小厨师 ▶')); a3.append(f);
    rec.append(a1, a2, a3);
    var cls = el('p', '', 'ph-classic'), cb = el('button', '返回旧版主页'); cb.type = 'button'; cb.onclick = function () { setMode('classic'); }; cls.append(cb);
    var th = el('section', '', 'ph-theme'); fillTheme(th, s);
    h.append(head, hero, th, wt, wl, rec, cls); buildChrome(h, s);
    fillBooks(c2);
  }

  function buildChrome(h, s) {
    var dlg = $('phPanel') || el('dialog'); dlg.id = 'phPanel';
    var navBar = $('phNav') || el('nav'); navBar.id = 'phNav'; navBar.className = 'ph-nav'; navBar.setAttribute('aria-label', '主导航'); navBar.replaceChildren();
    [['⌂', '首页', 'home'], ['🌳', '汉字森林', 'daily'], ['📖', '绘本', 'books'], ['🎮', '游戏', 'games'], ['🎬', '视频', 'video'], ['🏆', '成就', 'ach'], ['👨‍👧', '家长', 'parent']].forEach(function (x) {
      var b = el('button'); b.type = 'button'; b.append(el('b', x[0]), el('span', x[1])); b.firstChild.style.fontWeight = '700';
      b.onclick = function () { if (x[2] === 'ach') achievements(s); else nav[x[2]](); }; if (x[2] === view || (x[2] === 'home' && view === 'home')) b.className = 'on'; navBar.append(b);
    });
    if (!dlg.parentNode) document.body.append(dlg); if (!navBar.parentNode) document.body.append(navBar);
  }
  function drawGames(h, head, s) {
    var back = el('button', '‹ 返回首页', 'ph-backbtn'); back.type = 'button'; back.onclick = function () { setView('home', true); };
    var ban = el('section', '', 'ph-hero ph-gamehero'), im = el('img'); im.src = 'home/assets/games.webp'; im.alt = '冒险游戏岛';
    var cp = el('div', '', 'ph-copy'); cp.append(el('small', 'GAME ISLAND'), el('h1', '冒险游戏岛'), el('p', '在游戏里玩中文：听、认、数一数。', 'ph-note'));
    ban.append(im, cp);
    var grid = el('section', '', 'ph-gamegrid'), a = el('a', '', 'ph-gamecard'); a.href = 'games/panda-chef/index.html';
    var gi = el('img'); gi.src = 'home/assets/chef.webp'; gi.alt = '熊猫小厨师'; gi.loading = 'lazy';
    var gd = el('div'); gd.append(el('strong', '熊猫小厨师'), el('small', 'Panda Chef · 听力 · 词汇 · 数字'), el('span', s.chefStars == null ? '还没玩过，快来试试！' : '上次得了 ' + s.chefStars + ' 颗星', 'ph-note'), el('b', '开始玩 ▶', 'ph-play'));
    a.append(gi, gd); grid.append(a);
    h.append(head, back, ban, el('h2', '选一个游戏', 'ph-h2'), grid);
  }

  function fillBooks(box) {
    function draw(list) {
      box.replaceChildren(); if (!list.length) { box.append(el('p', '在绘本王国里挑一本吧。', 'ph-note')); return; }
      var day = Math.floor(Date.now() / 864e5), pick = [];
      for (var i = 0; i < Math.min(3, list.length); i++) pick.push(list[(day + i) % list.length]);
      pick.forEach(function (b) { var a = el('a'); a.href = 'huaben.html'; var im = el('img'); im.src = 'books/' + b.cover; im.alt = b.title; im.loading = 'lazy'; a.append(im, el('span', b.title)); box.append(a); });
    }
    if (catalog) return draw(catalog);
    fetch('books/catalog.json').then(function (r) { return r.json(); }).then(function (c) { catalog = (c.books || []).filter(function (b) { return b.status === 'published' && b.cover; }); draw(catalog); }).catch(function () { draw([]); });
  }

  // classic-mode way back to the new home
  var back = el('p', '', 'ph-back'), bb = el('button', '✨ 试试新版主页'); bb.type = 'button'; bb.onclick = function () { setMode('premium'); }; back.append(bb);
  menu.insertBefore(back, menu.firstChild);
  new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
  window.PremiumHome = { themeFor: themeFor, matchTheme: matchTheme, render: function () { view = 'home'; draw(); }, setMode: setMode, mode: function () { return mode; } };
  draw();
})();
