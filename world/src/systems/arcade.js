/* Opens a mini game on top of the park (v9.4). The 3D loop stops while the game is open (saves battery) and goes on where the child left it.
   Games are the ordinary pages of the app in a same-origin frame: they keep their own progress; their "back" links lead back to the park. */
import { ARCADE } from '../zones/arcade.js';
export function createArcade({ $, isl, audio, say, onOpen, onClose, onPlay }) {
  const S = { near: null, open: null, cool: 1, inside: null };
  const ask = document.createElement('div'); ask.id = 'gameAsk'; ask.className = 'overlay'; ask.hidden = true;
  ask.innerHTML = '<div class="box"><img id="gaImg" alt=""><h2 id="gaT"></h2><p id="gaP"></p><div class="grow"><button id="gaX" class="gbtn">先不玩</button><button id="gaGo" class="gbtn go">▶ 开始玩</button></div></div>';
  const win = document.createElement('div'); win.id = 'gameWin'; win.hidden = true; win.innerHTML = '<div id="gwBar"><button id="gwX">‹ 回到熊猫乐园</button><b id="gwT"></b></div><iframe id="gwF" title="小游戏" allow="microphone; autoplay; fullscreen"></iframe>';
  document.body.append(ask, win);
  S.ask = id => { const g = ARCADE[id]; S.near = id; $('gaImg').src = '../home/assets/' + g.img + '.webp'; $('gaT').textContent = g.zh; $('gaP').textContent = g.py; ask.hidden = false; audio.pop(); };
  const hide = () => { ask.hidden = true; S.near = null; S.cool = 1.5; };
  S.play = id => { const g = ARCADE[id]; ask.hidden = true; S.near = null; S.open = id; $('gwT').textContent = g.zh; win.hidden = false; $('gwF').src = g.url; onOpen(id); };
  S.close = () => { if (!S.open) return; const id = S.open; S.open = null; win.hidden = true; $('gwF').src = 'about:blank'; S.cool = 2; onClose(id); say('欢迎回来！', 1600); onPlay(id); };
  $('gaX').onclick = hide; $('gaGo').onclick = () => S.play(S.near); $('gwX').onclick = S.close;
  $('gwF').onload = () => {
    if (!S.open) return; let w; try { w = $('gwF').contentWindow; if (w.location.href === 'about:blank') return; void w.document; } catch (e) { return; }
    const home = u => { try { const p = new URL(u, w.location.href); return /\/(chinese|cinema)\.html$/.test(p.pathname) && !p.searchParams.get('go') && !(ARCADE[S.open].url.includes('cinema') && /cinema\.html$/.test(p.pathname)) || /\/world\/(index\.html)?$/.test(p.pathname); } catch (e) { return false; } };
    if (home(w.location.href)) return S.close();
    w.document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && a.target !== '_blank' && home(a.href)) { e.preventDefault(); e.stopPropagation(); S.close(); } }, true);
    if (/chinese\.html$/.test(w.location.pathname) && typeof w.showMenu === 'function') w.showMenu = () => S.close();   /* mini games inside the main app: their menu button */
  };
  S.houses = ARCADE; S.modal = () => !ask.hidden || !!S.open;
  S.update = (dt, me, busy) => {
    S.cool = Math.max(0, S.cool - dt); if (busy || S.modal()) return;
    let at = null; for (const id in ARCADE) { const g = ARCADE[id]; if (g.island === isl.cur && me.grounded && Math.hypot(me.x - g.door[0], me.z - g.door[1]) < 1.35) at = id; }
    if (!at) { S.inside = null; return; } if (S.inside === at || S.cool > 0) return; S.inside = at; S.ask(at);
  };
  return S;
}
