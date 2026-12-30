/* First-run welcome for new families (3 short screens): nickname + age band, how a day works, a note for parents.
   Shown once per device (flag `zhOnboard`) and only when there is no progress yet. Skipped for automated browsers unless ?onboard=1. */
(function () {
  'use strict';
  var KEY = 'zhOnboard';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function done() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }
  function hasProgress() {
    try {
      if (get('zhGameLast') || get('zhBookResume') || get('zhHuabenDone') || get('zhAcct') || get('zhSyncCode')) return true;
      var F = window.ForestCore; if (F && window.V2 && V2.active) { var P = F.profile(F.load(localStorage), V2.active), s = F.summary(P, F.dateStr()); if (s && (s.stars > 0 || s.trees > 0)) return true; }
      if (window.V2 && Object.keys(V2.profiles).length > 1) return true;
    } catch (e) {}
    return false;
  }
  function el(t, text, cls) { var e = document.createElement(t); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function open() {
    if (document.getElementById('obWrap')) return;
    var wrap = el('div', '', 'ob-wrap'); wrap.id = 'obWrap'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', '欢迎');
    var card = el('div', '', 'ob-card'); wrap.append(card); document.body.append(wrap);
    var step = 0, age = '5-6', nick = (window.V2 && V2.profiles[V2.active] && V2.profiles[V2.active].nickname) || '';
    if (nick === 'Liam' || nick === 'Learner') nick = '';
    function close(go) { wrap.remove(); done(); if (go === 'parent' && window.PremiumHome) { try { document.querySelector('.ph-stats button[aria-label="家长专区"]').click(); } catch (e) {} } }
    function applyProfile() {
      try {
        var p = V2.profiles[V2.active], n = V2Core.cleanStr(nick || '', 20).trim();
        if (n) p.nickname = n; if (age !== p.ageBand) { p.ageBand = age; p.settings = V2Core.defaultSettings(age); } p.updated = Date.now(); v2Save();
        if (window.PremiumHome) PremiumHome.render();
      } catch (e) {}
    }
    function draw() {
      card.replaceChildren(); var dots = el('div', '', 'ob-dots'); for (var i = 0; i < 3; i++) dots.append(el('span', '', 'ob-dot' + (i === step ? ' on' : ''))); card.append(dots);
      if (step === 0) {
        card.append(el('h2', '🐼 欢迎来到汉字森林！'), el('p', '先告诉我们小朋友的昵称和年龄，我们会按年龄安排每天学多少。请用昵称，不要填真名。'));
        var inp = el('input'); inp.type = 'text'; inp.maxLength = 20; inp.placeholder = '孩子的昵称'; inp.value = nick; inp.setAttribute('aria-label', '孩子的昵称'); inp.oninput = function () { nick = inp.value; };
        var row = el('div', '', 'ob-row');
        [['3-4', '3–4 岁', '每次少一点，多用图片和声音'], ['5-6', '5–6 岁', '每次多几个字，加上词语和句子']].forEach(function (a) {
          var b = el('button', '', 'ob-opt' + (a[0] === age ? ' on' : '')); b.type = 'button'; b.append(el('b', a[1]), el('small', a[2])); b.onclick = function () { age = a[0]; draw(); }; row.append(b);
        });
        var nx = el('button', '下一步 ▶', 'ob-go'); nx.type = 'button'; nx.onclick = function () { nick = inp.value; applyProfile(); step = 1; draw(); };
        card.append(inp, row, nx); setTimeout(function () { try { inp.focus(); } catch (e) {} }, 50);
      } else if (step === 1) {
        card.append(el('h2', '每天 10 分钟的小旅程'));
        var ul = el('div', '', 'ob-list');
        [['🌳', '汉字森林路线', '每天几个新字，学会就长出小树'], ['🔔', '每日复习', '5 分钟，把快忘的字再见一面'], ['📚', '读一本绘本', '点一点图里的东西就能听到读音'], ['🎡', '熊猫乐园', '学习赚来的金币，才能买东西、玩游乐场']].forEach(function (a) {
          var r = el('div', '', 'ob-item'); r.append(el('span', a[0], 'ob-ico'), (function () { var d = el('div'); d.append(el('b', a[1]), el('small', a[2])); return d; })()); ul.append(r);
        });
        var nx2 = el('button', '下一步 ▶', 'ob-go'); nx2.type = 'button'; nx2.onclick = function () { step = 2; draw(); };
        card.append(ul, el('p', '星星和金币只靠学习得到，玩游戏不会自动涨。随时可以停，没学完的明天继续。', 'ob-note'), nx2);
      } else {
        card.append(el('h2', '给家长的三句话'));
        var l3 = el('div', '', 'ob-list');
        [['🔊', '声音', '孩子的声音不会被录下或上传。手机和平板默认不用在线语音识别，想打开可在家长区设置。'], ['☁️', '换设备也不丢', '在家长区用邮箱登录（需要受邀），进度会保存在你的账号里。'], ['⚠️', '试玩版', '部分中文内容没有经过母语者审阅，欢迎告诉我们哪里不对。']].forEach(function (a) {
          var r = el('div', '', 'ob-item'); r.append(el('span', a[0], 'ob-ico'), (function () { var d = el('div'); d.append(el('b', a[1]), el('small', a[2])); return d; })()); l3.append(r);
        });
        var go = el('button', '开始今天的旅程 ▶', 'ob-go'); go.type = 'button'; go.onclick = function () { close(); };
        var pa = el('button', '先去家长区看看', 'ob-sub'); pa.type = 'button'; pa.onclick = function () { close('parent'); };
        card.append(l3, go, pa);
      }
      if (step < 2) { var sk = el('button', '跳过', 'ob-skip'); sk.type = 'button'; sk.onclick = function () { close(); }; card.append(sk); }
    }
    draw();
  }
  window.Onboard = { open: open, shouldShow: function () { return !get(KEY) && !hasProgress(); } };
  function start() {
    if (/[?&]onboard=1/.test(location.search)) return open();
    if (navigator.webdriver) return;
    if (get(KEY)) return;
    if (hasProgress()) { done(); return; }
    open();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 700); }); else setTimeout(start, 700);
})();
