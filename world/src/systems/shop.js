/* Shops, wallet and bag (v8.2). Coins are earned by learning (character gates, the 字亭, small pickups) and spent here: clothes, toys for the yard in front of the house,
   snacks (eaten from the bag, shared with the pet), and a ticket that opens the whole playground for a while. Prices are small whole numbers. Owned things live in the world save. */
import { SHOPS } from '../zones/shops.js';
import { OUTFITS, HATS } from '../gfx/avatar.js';
const HAT_ICON = { none: '🚫', crown: '👑', cap: '🧢', flower: '🌸', party: '🎉' };
export const HAT_PRICE = { crown: 20, cap: 12, flower: 10, party: 12 };
export const OUTFIT_PRICE = 12;
export const TOYS = { ball: { n: '足球', e: '⚽', p: 15 }, bear: { n: '小熊', e: '🧸', p: 20 }, duck: { n: '小黄鸭', e: '🦆', p: 12 }, beach: { n: '沙滩球', e: '🏐', p: 18 } };
export const FOOD = { apple: { n: '苹果', e: '🍎', p: 2 }, milk: { n: '牛奶', e: '🥛', p: 3 }, cookie: { n: '饼干', e: '🍪', p: 3 }, ice: { n: '冰淇淋', e: '🍦', p: 4 }, juice: { n: '果汁', e: '🧃', p: 3 } };
export const CAR_COLORS = ['#e5484d', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'], CAR_PRICE = 15;
export const TICKET = { p: 15, secs: 480 };
export function createShop({ kit, st, play, cars, pets, audio, fx, say, hud, touch, persist, av, getMe, $ }) {
  const S = { open: null, cool: 0, inside: null };
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const dlg = mk('div', 'overlay'); dlg.id = 'shop'; dlg.hidden = true; dlg.innerHTML = '<div class="box"><div class="sTop"><span id="shopIcon"></span><h2 id="shopTitle"></h2><b id="shopBal"></b></div><div id="shopGrid"></div><button id="shopX" class="gbtn go">好了</button></div>';
  const bag = mk('div', 'overlay'); bag.id = 'bag'; bag.hidden = true; bag.innerHTML = '<div class="box"><div class="sTop"><span>🎒</span><h2>我的背包</h2></div><div id="bagGrid"></div><button id="bagX" class="gbtn go">好了</button></div>';
  document.body.append(dlg, bag);
  const bagBtn = mk('button', '', '🎒'); bagBtn.id = 'bagBtn'; bagBtn.setAttribute('aria-label', '背包'); const side = $('side'); if (side) side.append(bagBtn);
  const owned = { outfit: i => st.ownOutfits.includes(i), hat: h => st.ownHats.includes(h) };
  const card = (e, name, price, btn, cls = '') => { const c = mk('div', 'item ' + cls); c.innerHTML = '<div class="ie">' + e + '</div><div class="in">' + name + '</div>'; if (price != null) c.append(mk('div', 'ip', '🪙 ' + price)); c.append(btn); return c; };
  const pay = (p, what) => { if (st.wallet < p) { say('金币不够，去学一学字就有啦 🪙', 2200); audio.bump(); audio.clip('钱不够哦'); return false; } st.wallet -= p; hud(); touch(); persist(); audio.win(); audio.clip('谢谢'); say('买到啦：' + what, 1800); fx.burst(getMe().x, 2, getMe().z, 24, 6); return true; };
  function fill(id) {
    const g = $('shopGrid'); g.innerHTML = ''; $('shopBal').textContent = '🪙 ' + st.wallet;
    const btn = (label, on, dis) => { const b = mk('button', 'gbtn' + (dis ? '' : ' go'), label); b.onclick = on; b.disabled = !!dis; return b; };
    if (id === 'clothes') {
      OUTFITS.forEach((c, i) => { if (i === 0) return; const has = owned.outfit(i); const sw = mk('div', 'swatch'); sw.style.background = c; g.append(card(sw.outerHTML, '颜色 ' + (i + 1), has ? null : OUTFIT_PRICE, btn(has ? (st.outfit === i ? '穿着' : '穿上') : '买', () => { if (has) { st.outfit = i; av.setOutfit(i); touch(); audio.pop(); } else if (pay(OUTFIT_PRICE, '新衣服')) { st.ownOutfits.push(i); st.outfit = i; av.setOutfit(i); } fill(id); }, has && st.outfit === i))); });
      for (const h of HATS) { if (h === 'none') continue; const has = owned.hat(h); g.append(card(HAT_ICON[h], '帽子', has ? null : HAT_PRICE[h], btn(has ? (st.hat === h ? '戴着' : '戴上') : '买', () => { if (has) { st.hat = h; av.setHat(h); touch(); audio.pop(); } else if (pay(HAT_PRICE[h], '新帽子')) { st.ownHats.push(h); st.hat = h; av.setHat(h); } fill(id); }, has && st.hat === h))); }
    } else if (id === 'toys') {
      for (const k in TOYS) { const t = TOYS[k], has = st.toys.includes(k); g.append(card(t.e, t.n, has ? null : t.p, btn(has ? '已有' : '买', () => { if (pay(t.p, t.n + '，在家门口玩吧')) { st.toys.push(k); play.addYardToy(k, st.toys.length - 1); } fill(id); }, has))); }
    } else if (id === 'food') {
      for (const k in FOOD) { const f = FOOD[k], n = st.food[k] || 0; g.append(card(f.e, f.n + (n ? ' ×' + n : ''), f.p, btn('买', () => { if (pay(f.p, f.n)) st.food[k] = Math.min(99, n + 1); fill(id); }))); }
    } else if (id === 'garage') {
      g.append(card('<div class="swatch" style="background:#888"></div>', '原来的颜色', null, btn(!st.carColor ? '开着' : '换回', () => { st.carColor = ''; cars.paint(''); touch(); audio.pop(); fill(id); }, !st.carColor)));
      for (const hex of CAR_COLORS) { const has = st.ownCarColors.includes(hex); g.append(card('<div class="swatch" style="background:' + hex + '"></div>', '车身颜色', has ? null : CAR_PRICE, btn(has ? (st.carColor === hex ? '开着' : '换上') : '买', () => { if (has) { st.carColor = hex; cars.paint(hex); touch(); audio.pop(); } else if (pay(CAR_PRICE, '新车漆')) { st.ownCarColors.push(hex); st.carColor = hex; cars.paint(hex); } fill(id); }, has && st.carColor === hex))); }
    } else if (id === 'ticket') {
      const left = Math.max(0, Math.ceil(play.ticketLeft())), t = TICKET;
      g.append(card('🎟️', '畅玩券 · 游乐场全部打开 ' + t.secs / 60 + ' 分钟' + (left ? '（还剩 ' + Math.ceil(left / 60) + ' 分钟）' : ''), t.p, btn(left ? '再买一张' : '买', () => { if (pay(t.p, '畅玩券')) play.ticket(t.secs); fill(id); })));
    }
  }
  function openShop(id) { const s = SHOPS[id]; S.open = id; $('shopTitle').textContent = s.zh + '  ' + s.py; $('shopIcon').textContent = s.pic; dlg.hidden = false; fill(id); audio.clip('欢迎光临'); }
  const closeShop = () => { S.open = null; dlg.hidden = true; S.cool = 2; };
  $('shopX').onclick = closeShop;
  /* bag */
  function fillBag() { const g = $('bagGrid'); g.innerHTML = ''; const keys = Object.keys(st.food).filter(k => st.food[k] > 0 && FOOD[k]);
    if (!keys.length) g.append(mk('p', 'gnote', '背包空空的。去小吃店买点好吃的吧！'));
    for (const k of keys) { const f = FOOD[k], b = mk('button', 'gbtn go', '吃'); b.onclick = () => { eat(k); fillBag(); }; g.append(card(f.e, f.n + ' ×' + st.food[k], null, b)); } }
  let bubble = null, bubbleT = 0;
  function eat(k) {
    if (!(st.food[k] > 0)) return; st.food[k]--; touch(); const f = FOOD[k], me = getMe(); audio.pop(); audio.clip('好吃'); fx.burst(me.x, 2, me.z, 12, 4);
    say(f.e + ' 好吃！' + (st.pet >= 0 ? ' 宠物也开心 ❤' : ''), 1800); if (st.pet >= 0) { fx.burst(me.x + 1, 1.2, me.z + 1, 14, 4); const pp = pets && pets[st.pet]; if (pp && pp.hop) pp.hop(); }
    if (!bubble) { bubble = kit.label(f.e, '', 1.2, 1.2, '#fff9e9', '#000', 300); bubble.billboardMode = 7; bubble.isPickable = false; }
    const g = bubble.tex.getContext(); g.fillStyle = '#fff9e9'; g.fillRect(0, 0, 512, 512); g.font = 'bold 300px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.e, 256, 270); bubble.tex.update(); bubble.setEnabled(true); bubbleT = 1.8;
  }
  bagBtn.onclick = () => { fillBag(); bag.hidden = false; }; $('bagX').onclick = () => { bag.hidden = true; };
  S.update = (dt, me, busy) => {
    S.cool = Math.max(0, S.cool - dt); if (bubbleT > 0 && bubble) { bubbleT -= dt; bubble.position.set(me.x, me.y + 2.6 + Math.sin(bubbleT * 6) * .08, me.z); if (bubbleT <= 0) bubble.setEnabled(false); }
    if (S.open || busy) return;
    let at = null; for (const id in SHOPS) { const s = SHOPS[id]; if (Math.hypot(me.x - s.door[0], me.z - s.door[1]) < 1.9 && me.grounded) at = id; }
    if (!at) { S.inside = null; return; } if (S.inside === at || S.cool > 0) return; S.inside = at; openShop(at);
  };
  S.modal = () => !!S.open || !bag.hidden;
  S.close = closeShop; S.openShop = openShop; S.eat = eat;
  return S;
}
