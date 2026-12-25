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

  // ---------- real, read-only state (Character Forest; this file never saves anything) ----------
  function readState() {
    var s = { name: '', stars: null, streak: 0, due: null, route: null, adventure: 'start', chars: [], charsLabel: '今日汉字', book: false, game: false, books: 0, chefStars: null, stages: [0, 0, 0, 0], trees: 0, ok: false };
    try {
      if (typeof V2 === 'undefined' || !V2 || !V2.active || typeof ForestCore === 'undefined') return s;
      var p = V2.profiles[V2.active], pid = p.id, F = ForestCore, today = F.dateStr(), P = F.profile(F.load(localStorage), pid), sum = F.summary(P, today);
      s.ok = true; s.name = p.nickname || ''; s.stars = sum.stars; s.streak = sum.streak; s.due = sum.due; s.stages = sum.stages; s.trees = sum.trees;
      if (P.route && P.route.date === today && P.route.chars.length) {
        var done = P.route.done.length, total = P.route.chars.length;
        s.route = { done: done, total: total };
        s.adventure = done >= total ? 'done' : done > 0 ? 'resume' : 'start';
        s.chars = P.route.chars.map(function (x) { var t = P.trees[x.c]; return { text: x.c, kind: x.kind, emoji: t ? F.treeStage(t).emoji : '🌰', done: P.route.done.indexOf(x.c) >= 0 }; });
        s.charsLabel = '今日汉字';
      }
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
    daily: function () { location.href = 'lesson.html'; },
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
  function students() {
    var P = window.v2HomeProfiles(), nodes = [], list = el('div', '', 'ph-students');
    P.list.forEach(function (p) {
      var b = el('button', (p.id === P.active ? '✅ ' : '👤 ') + p.nickname, p.id === P.active ? 'on' : ''); b.type = 'button';
      b.onclick = function () { $('phPanel').close(); window.v2HomeSwitch(p.id); }; list.append(b);
    });
    nodes.push(list);
    if (P.list.length < 6) {
      var f = el('form', '', 'ph-addstu'), inp = el('input'); inp.placeholder = '新学生的名字'; inp.maxLength = 20; inp.setAttribute('aria-label', '新学生的名字');
      var go = el('button', '➕ 添加学生'); go.type = 'submit'; f.method = 'post';
      f.onsubmit = function (e) { e.preventDefault(); if (!inp.value.trim()) { inp.focus(); return; } $('phPanel').close(); window.v2HomeAdd(inp.value); };
      f.append(inp, go); nodes.push(f);
    }
    nodes.push(el('p', '每个学生有自己的星星、汉字森林和进度。改名字或删除学生在“家长专区”。', 'ph-note'));
    panel('切换学生', nodes);
  }
  function achievements(s) {
    var T = ['🌰 种子', '🌱 发芽', '🌿 小树', '🌳 大树'];
    var rows = [['⭐ 星星', s.stars == null ? '—' : s.stars], ['🔥 连续学习', s.streak + ' 天'], ['🌳 森林里的汉字', s.trees + ' 个']].concat(T.map(function (t, i) { return [t, s.stages[i] + ' 个']; })).concat([['📖 开始读过的绘本', s.books + ' 本'], ['🐼 熊猫小厨师最近一次', s.chefStars == null ? '还没玩过' : s.chefStars + ' 颗星']]);
    panel('我的成就', rows.map(function (r) { var p = el('p'); p.append(el('b', r[0] + '：'), document.createTextNode(String(r[1]))); return p; })
      .concat([el('p', '汉字只有不看提示答对才会长大；答错不会掉级。', 'ph-note')]));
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
    var head = el('header', '', 'ph-head'), brand = el('div', '', 'ph-brand'), bt = el('span'); bt.append(document.createTextNode((s.name || 'My') + "'s Adventure"), el('small', (s.name ? s.name + ' 的' : '') + '中文冒险')); brand.append(el('span', '🐼'), bt);
    var st = el('div', '', 'ph-stats'); st.append(el('span', '⭐ ' + (s.stars == null ? '—' : s.stars)));
    if (s.trees > 0) st.append(el('span', '🌳 ' + s.trees));
    if (s.streak > 0) st.append(el('span', '🔥 连学 ' + s.streak + ' 天'));
    if (window.v2HomeProfiles) { var who = el('button', '👤 ' + (s.name || '学生') + ' ▾', 'ph-who'); who.type = 'button'; who.setAttribute('aria-label', '切换学生'); who.onclick = students; st.insertBefore(who, st.firstChild); }
    var gear = el('button', '⚙'); gear.type = 'button'; gear.setAttribute('aria-label', '家长专区'); gear.onclick = nav.parent; st.append(gear);
    head.append(brand, st);
    if (view === 'games') { drawGames(h, head, s); return buildChrome(h, s); }
    // hero
    var hero = el('section', '', 'ph-hero'), im = el('img'); im.src = 'home/assets/forest.webp'; im.alt = '熊猫在汉字森林里写字';
    var cp = el('div', '', 'ph-copy'); cp.append(el('small', 'CHARACTER FOREST · 汉字森林'), el('h1', (s.name ? s.name + '，' : '') + '今天去汉字森林吧！'));
    var tl = el('div', '', 'ph-tasks'), items = [], n = 0;
    items.push(task(s.route ? '走完今天的森林路线 ' + s.route.done + '/' + s.route.total : '走完今天的森林路线（新字 5–10 个，可以自己选 + 最多 5 个复习）', s.adventure === 'done', nav.daily));
    items.push(task('读一本绘本', s.book, nav.books));
    items.push(task('玩一玩熊猫小厨师', s.game, nav.chef));
    items.forEach(function (t) { if (t.classList.contains('done')) n++; tl.append(t); });
    var pr = el('progress'); pr.max = items.length; pr.value = n;
    var go = el('button', s.adventure === 'resume' ? '继续今天的森林路线 ▶' : s.adventure === 'done' ? '再逛逛森林 🌳' : '开始今天的森林路线 ▶', 'ph-go'); go.type = 'button'; go.onclick = nav.daily;
    cp.append(tl, pr, go, el('p', '随时可以停，没学完的明天继续。星星只在汉字森林里不看提示答对时发放，每天有上限；绘本和游戏的对勾只是记录。', 'ph-note'));
    hero.append(im, cp);
    // study center: review / words & sentences / writing
    var sh = el('h2', '学习中心', 'ph-h2'); sh.append(el('small', 'Study Center'));
    var sl = el('section', '', 'ph-study');
    [['🔔', '每日复习', '5 分钟，把快忘的字再见一面', 'study/review.html', s.due], ['🏡', '词语小屋', '组词 · 填空 · 排句子', 'study/words.html', 0], ['🎧', '听说小站', '听指令 · 跟我说 · 说一说', 'study/speak.html', 0]].forEach(function (x) { var a = el('a', '', 'ph-sx'); a.href = x[3]; a.append(el('b', x[0]), el('strong', x[1]), el('small', x[2])); if (x[4]) a.append(el('i', x[4] + ' 个到期')); sl.append(a); });
    // worlds
    var wt = el('h2', '探索中文世界', 'ph-h2'); wt.append(el('small', 'Explore'));
    var wl = el('section', '', 'ph-worlds');
    wl.append(world('books', '绘本王国', 'Story Kingdom', '#70529b', nav.books), world('games', '冒险游戏岛', 'Game Island', '#226f9a', nav.games), world('video', '动画电影院', 'Video Theater', '#a44a38', nav.video));
    // recommendations
    var rec = el('section', '', 'ph-rec');
    var a1 = el('article'), c1 = el('div', '', 'ph-chars'); a1.append(el('h2', s.charsLabel));
    if (s.chars.length) s.chars.forEach(function (c) { var b = el('button'); b.type = 'button'; b.append(el('b', c.text), el('small', (c.done ? '✓ ' : '') + c.emoji + (c.kind === 'new' ? ' 新字' : c.kind === 'carry' ? ' 昨天没学完' : ' 复习'))); b.onclick = function () { if (typeof speakZh === 'function') speakZh(c.text); }; c1.append(b); }); else c1.append(el('p', '进入汉字森林后，这里会显示今天的汉字。', 'ph-note'));
    a1.append(c1);
    var a2 = el('article'), c2 = el('div', '', 'ph-books'); a2.append(el('h2', '推荐绘本'), c2);
    var a3 = el('article'); a3.append(el('h2', '精选游戏'));
    var f = el('a', '', 'ph-feat'); f.href = 'games/panda-chef/index.html'; var fi = el('img'); fi.src = 'home/assets/chef.webp'; fi.alt = '熊猫小厨师'; fi.loading = 'lazy'; f.append(fi, el('strong', '熊猫小厨师 ▶')); a3.append(f);
    rec.append(a1, a2, a3);
    var cls = el('p', '', 'ph-classic'), cb = el('button', '返回旧版主页'); cb.type = 'button'; cb.onclick = function () { setMode('classic'); }; cls.append(cb);
    var th = el('section', '', 'ph-theme'); fillTheme(th, s);
    h.append(head, hero, th, sh, sl, wt, wl, rec, cls); buildChrome(h, s);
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
    var a2 = el('a', '', 'ph-gamecard'); a2.href = 'games/voice-dragon/index.html';
    var gi2 = el('div', '🐲', 'ph-emoji'); var gd2 = el('div'); gd2.append(el('strong', '声音小飞龙'), el('small', 'Voice Dragon · 听指令 · 上下左右'), el('span', '听一听，选一选，带小飞龙去冒险', 'ph-note'), el('b', '开始玩 ▶', 'ph-play'));
    a2.append(gi2, gd2); grid.append(a2);
    var a3 = el('a', '', 'ph-gamecard'); a3.href = 'games/hanzi-kart/index.html';
    var gi3 = el('div', '🏎️', 'ph-emoji'); var gd3 = el('div'); gd3.append(el('strong', '汉字赛车'), el('small', 'Chinese Kart Racing · 听汉字 · 选车道'), el('span', '听声音，选对车道，冲刺！', 'ph-note'), el('b', '开始玩 ▶', 'ph-play'));
    a3.append(gi3, gd3); grid.append(a3);
    var a4 = el('a', '', 'ph-gamecard'); a4.href = 'games/hanzi-treasure/index.html';
    var gi4 = el('div', '🏝️', 'ph-emoji'); var gd4 = el('div'); gd4.append(el('strong', '汉字寻宝岛'), el('small', 'Hanzi Treasure Island · 听线索 · 找宝箱'), el('span', '跟着线索探险，找到六把钥匙！', 'ph-note'), el('b', '开始玩 ▶', 'ph-play'));
    a4.append(gi4, gd4); grid.append(a4);
    var a5 = el('a', '', 'ph-gamecard'); a5.href = 'world/index.html';
    var gi5 = el('div', '🐼', 'ph-emoji'); var gd5 = el('div'); gd5.append(el('strong', '熊猫乐园 3D'), el('small', "Liam's World · 跑酷 · 开车 · 建造 · 找宠物"), el('span', '自由玩耍：跑、跳、开车、盖房子！', 'ph-note'));
    a5.append(gi5, gd5); grid.append(a5);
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
