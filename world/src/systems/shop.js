/* Shops, wallet and locker (v8.2; v8.5: snacks live in a locker in front of the house and are eaten there with a little animation). Coins are earned by learning (character gates, the 字亭, small pickups) and spent here: clothes, toys for the yard in front of the house,
   snacks (kept in the locker, eaten from it, shared with the pet), and a ticket that opens the whole playground for a while. Prices are small whole numbers. Owned things live in the world save. */
import { SHOPS } from '../zones/shops.js';
import { LOCKER } from '../zones/locker.js';
import { OUTFITS, HATS } from '../gfx/avatar.js';
const HAT_ICON = { none: '🚫', crown: '👑', cap: '🧢', flower: '🌸', party: '🎉' };
export const HAT_PRICE = { crown: 20, cap: 12, flower: 10, party: 12 };
export const OUTFIT_PRICE = 12;
export const TOYS = { ball: { n: '足球', e: '⚽', p: 15 }, bear: { n: '小熊', e: '🧸', p: 20 }, duck: { n: '小黄鸭', e: '🦆', p: 12 }, beach: { n: '沙滩球', e: '🏐', p: 18 } };
export const FOOD = { apple: { n: '苹果', e: '🍎', p: 2 }, milk: { n: '牛奶', e: '🥛', p: 3 }, cookie: { n: '饼干', e: '🍪', p: 3 }, ice: { n: '冰淇淋', e: '🍦', p: 4 }, juice: { n: '果汁', e: '🧃', p: 3 } };
export const CAR_COLORS = ['#e5484d', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'], CAR_PRICE = 15;
export const TICKET = { p: 15, secs: 480 };
export function createShop({ kit, st, play, cars, pets, audio, fx, say, hud, touch, persist, av, getMe, getYaw, locker, cap, isl, $ }) {
  const S = { open: null, cool: 0, inside: null };
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const dlg = mk('div', 'overlay'); dlg.id = 'shop'; dlg.hidden = true; dlg.innerHTML = '<div class="box"><div class="sTop"><span id="shopIcon"></span><h2 id="shopTitle"></h2><b id="shopBal"></b></div><div id="shopGrid"></div><button id="shopX" class="gbtn go">好了</button></div>';
  const bag = mk('div', 'overlay'); bag.id = 'locker'; bag.hidden = true; bag.innerHTML = '<div class="box"><div class="sTop"><span>🗄️</span><h2>我的储物柜</h2></div><div id="bagGrid"></div><button id="bagX" class="gbtn go">好了</button></div>';
  document.body.append(dlg, bag);
  const owned = { outfit: i => st.ownOutfits.includes(i), hat: h => st.ownHats.includes(h) };
  const card = (e, name, price, btn, cls = '') => { const c = mk('div', 'item ' + cls); c.innerHTML = '<div class="ie">' + e + '</div><div class="in">' + name + '</div>'; if (price != null) c.append(mk('div', 'ip', '🪙 ' + price)); c.append(btn); return c; };
  const pay = (p, what) => { if (st.wallet < p) { say('金币不够，去学一学字就有啦 🪙', 2200); audio.bump(); audio.clip('钱不够哦'); return false; } st.wallet -= p; hud(); touch(); persist(); audio.win(); audio.clip('谢谢'); say('买到啦：' + what, 1800); fx.burst(getMe().x, 2, getMe().z, 24, 6); if (S.ev) { const e = { food: 'buyfood', clothes: 'buyclothes', ticket: 'ticket', garage: 'paint' }[S.open]; if (e) S.ev(e); } return true; };
  function fill(id) {
    const g = $('shopGrid'); g.innerHTML = ''; $('shopBal').textContent = '🪙 ' + st.wallet;
    const btn = (label, on, dis) => { const b = mk('button', 'gbtn' + (dis ? '' : ' go'), label); b.onclick = on; b.disabled = !!dis; return b; };
    if (id === 'clothes') {
      OUTFITS.forEach((c, i) => { if (i === 0) return; const has = owned.outfit(i); const sw = mk('div', 'swatch'); sw.style.background = c; g.append(card(sw.outerHTML, '颜色 ' + (i + 1), has ? null : OUTFIT_PRICE, btn(has ? (st.outfit === i ? '穿着' : '穿上') : '买', () => { if (has) { st.outfit = i; av.setOutfit(i); touch(); audio.pop(); } else if (pay(OUTFIT_PRICE, '新衣服')) { st.ownOutfits.push(i); st.outfit = i; av.setOutfit(i); } fill(id); }, has && st.outfit === i))); });
      for (const h of HATS) { if (h === 'none') continue; const has = owned.hat(h); g.append(card(HAT_ICON[h], '帽子', has ? null : HAT_PRICE[h], btn(has ? (st.hat === h ? '戴着' : '戴上') : '买', () => { if (has) { st.hat = h; av.setHat(h); touch(); audio.pop(); } else if (pay(HAT_PRICE[h], '新帽子')) { st.ownHats.push(h); st.hat = h; av.setHat(h); } fill(id); }, has && st.hat === h))); }
    } else if (id === 'toys') {
      for (const k in TOYS) { const t = TOYS[k], has = st.toys.includes(k); g.append(card(t.e, t.n, has ? null : t.p, btn(has ? '已有' : '买', () => { if (pay(t.p, t.n + '，在家门口玩吧')) { st.toys.push(k); cap('home', () => play.addYardToy(k, st.toys.length - 1)); } fill(id); }, has))); }
    } else if (id === 'food') {
      for (const k in FOOD) { const f = FOOD[k], n = st.food[k] || 0; g.append(card(f.e, f.n + (n ? ' ×' + n : ''), f.p, btn('买', () => { if (pay(f.p, f.n)) { st.food[k] = Math.min(99, n + 1); say(f.e + ' ' + f.n + ' 放进储物柜啦 🗄️', 2200); refreshBadge(); } fill(id); }))); }
    } else if (id === 'garage') {
      g.append(card('<div class="swatch" style="background:#888"></div>', '原来的颜色', null, btn(!st.carColor ? '开着' : '换回', () => { st.carColor = ''; cars.paint(''); touch(); audio.pop(); fill(id); }, !st.carColor)));
      for (const hex of CAR_COLORS) { const has = st.ownCarColors.includes(hex); g.append(card('<div class="swatch" style="background:' + hex + '"></div>', '车身颜色', has ? null : CAR_PRICE, btn(has ? (st.carColor === hex ? '开着' : '换上') : '买', () => { if (has) { st.carColor = hex; cars.paint(hex); touch(); audio.pop(); } else if (pay(CAR_PRICE, '新车漆')) { st.ownCarColors.push(hex); st.carColor = hex; cars.paint(hex); } fill(id); }, has && st.carColor === hex))); }
    } else if (id === 'ticket') {
      const left = Math.max(0, Math.ceil(play.ticketLeft())), t = TICKET;
      g.append(card('🎟️', '畅玩券 · 可坐 🎠🎡🏴‍☠️，游乐场全部打开 ' + t.secs / 60 + ' 分钟' + (left ? '（还剩 ' + Math.ceil(left / 60) + ' 分钟）' : ''), t.p, btn(left ? '再买一张' : '买', () => { if (pay(t.p, '畅玩券')) play.ticket(t.secs); fill(id); })));
    }
  }
  function openShop(id) { const s = SHOPS[id]; S.open = id; $('shopTitle').textContent = s.zh + '  ' + s.py; $('shopIcon').textContent = s.pic; dlg.hidden = false; fill(id); audio.clip('欢迎光临'); }
  const closeShop = () => { S.open = null; dlg.hidden = true; S.cool = 2; };
  $('shopX').onclick = closeShop;
  /* locker: snacks are kept here (not carried around) and eaten at the locker */
  const stock = () => Object.keys(st.food).filter(k => st.food[k] > 0 && FOOD[k]);
  function refreshBadge() { const ks = stock(); locker.setBadge(ks.length ? ks.slice(0, 4).map(k => FOOD[k].e).join(' ') + (ks.length > 4 ? ' …' : '') : ''); }
  function fillBag() { const g = $('bagGrid'); g.innerHTML = ''; const keys = stock();
    if (!keys.length) g.append(mk('p', 'gnote', '储物柜空空的。去小吃店买点好吃的，放进来吧！'));
    for (const k of keys) { const f = FOOD[k], b = mk('button', 'gbtn go', '吃'); b.onclick = () => { bag.hidden = true; eat(k); }; g.append(card(f.e, f.n + ' ×' + st.food[k], null, b)); } }
  /* eating animation (3 s): the snack floats out of the locker to the mouth, three bites with crumbs, then happy hearts and a hop */
  let prop = null, EA = null; const EAT_T = 3.1, BITES = [.9, 1.45, 2.0];
  const paintProp = e => { if (!prop) { prop = kit.label(e, '', 1.1, 1.1, '#fff9e9', '#000', 300); prop.billboardMode = 7; prop.isPickable = false; }
    const g = prop.tex.getContext(); g.fillStyle = '#fff9e9'; g.fillRect(0, 0, 512, 512); g.font = 'bold 300px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 256, 270); prop.tex.update(); };
  function eat(k) {
    if (EA || !(st.food[k] > 0)) return; st.food[k]--; touch(); refreshBadge(); const f = FOOD[k]; paintProp(f.e); prop.setEnabled(true);
    EA = { t: 0, k, f, bites: 0 }; audio.pop();
  }
  function eatTick(dt, me) {
    if (!EA) return; EA.t += dt; const t = EA.t, yaw = getYaw ? getYaw() : 0, fxw = Math.sin(yaw), fzw = Math.cos(yaw);
    const mx = me.x + fxw * .85, my = me.y + 1.28, mz = me.z + fzw * .85;       /* in front of the mouth */
    let sc = 1, px = mx, py = my, pz = mz;
    if (t < .75) { const u = t / .75, e = u * u * (3 - 2 * u); px = LOCKER.x + (mx - LOCKER.x) * e; pz = LOCKER.z + (mz - LOCKER.z) * e; py = 1.5 + (my - 1.5) * e + Math.sin(u * Math.PI) * .9; }
    else { const done = BITES.filter(b => t >= b).length; sc = [1, .72, .46, .2][done]; const near = BITES.map(b => t - b).find(d => d >= 0 && d < .16); if (near !== undefined) { sc *= 1 - Math.sin(near / .16 * Math.PI) * .12; py += Math.sin(near / .16 * Math.PI) * .06; } }
    prop.position.set(px, py, pz); prop.scaling.setAll(t > 2.2 ? 0.0001 : sc * (1 + Math.sin(t * 16) * .02));
    while (EA.bites < BITES.length && t >= BITES[EA.bites]) { EA.bites++; audio.pop(); fx.burst(mx, my - .1, mz, 5, 2.2); }
    if (t > 2.2 && !EA.done) { EA.done = true; prop.setEnabled(false); audio.clip('好吃'); audio.win(); fx.burst(me.x, 2.2, me.z, 26, 6);
      say(EA.f.e + ' 好吃！' + (st.pet >= 0 ? ' 宠物也开心 ❤' : ''), 2000); me.vy = Math.max(me.vy, 4.2); if (st.pet >= 0) { fx.burst(me.x + 1, 1.2, me.z + 1, 14, 4); const pp = pets && pets[st.pet]; if (pp && pp.hop) pp.hop(); } if (S.onEat) S.onEat(EA.k); }
    if (t >= EAT_T) { EA = null; }
  }
  $('bagX').onclick = () => { bag.hidden = true; S.cool = 2; };
  refreshBadge();
  S.update = (dt, me, busy) => {
    S.cool = Math.max(0, S.cool - dt); eatTick(dt, me); locker.setOpen(Math.hypot(me.x - LOCKER.door[0], me.z - LOCKER.door[1]) < 3.4 || !bag.hidden, dt);
    if (S.open || busy || EA) return;
    let at = null; for (const id in SHOPS) { const s = SHOPS[id]; if (s.island === isl.cur && Math.hypot(me.x - s.door[0], me.z - s.door[1]) < 1.9 && me.grounded) at = id; }
    if (isl.cur === 'home' && Math.hypot(me.x - LOCKER.door[0], me.z - LOCKER.door[1]) < 1.7 && me.grounded) at = 'locker';
    if (!at) { S.inside = null; return; } if (S.inside === at || S.cool > 0) return; S.inside = at; if (at === 'locker') { fillBag(); bag.hidden = false; audio.pop(); } else openShop(at);
  };
  S.modal = () => !!S.open || !bag.hidden || !!EA;
  S.openLocker = () => { fillBag(); bag.hidden = false; }; Object.defineProperty(S, 'eating', { get: () => !!EA }); Object.defineProperty(S, 'lockerOpen', { get: () => !bag.hidden });
  S.close = closeShop; S.openShop = openShop; S.eat = eat;
  return S;
}
