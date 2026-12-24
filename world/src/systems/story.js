/* Main story (v8.5): 熊猫乐园·字宝宝. Five short chapters; every step is something the child does anyway in the park, tied to one character that is
   heard, shown with pinyin and met again on the sign. The story only counts DEEDS (bought, rode, ate, said ...), never right/wrong answers, and it never
   scores a character (Forest evidence still comes only from the hear-and-find / gate / speaking challenges). Progress = the list of finished step ids in the world save. */
import { SHOPS } from '../zones/shops.js';
import { LOCKER } from '../zones/locker.js';
import { RIDES } from '../zones/rides.js';
import { STATION } from '../zones/learn.js';
export const CHAPTERS = [
  { id: 'c1', zh: '认识乐园', py: 'rèn shi lè yuán', icon: '📖', steps: [
    { id: 'round', zh: '去字亭，听一听，找一找', icon: '🔊', word: '听', py: 'tīng', goal: { isl: 'home', x: STATION.x, z: STATION.z - 2, n: '字亭' } },
    { id: 'gate', zh: '走进游乐场的字门', icon: '🚪', word: '门', py: 'mén', goal: { isl: 'park', x: 16.5, z: -8, n: '字门' } },
    { id: 'say', zh: '开口说一说', icon: '🗣️', word: '说', py: 'shuō', goal: { isl: 'park', x: 16.5, z: -8, n: '字门' } }] },
  { id: 'c2', zh: '好吃的', py: 'hǎo chī de', icon: '🍎', steps: [
    { id: 'buyfood', zh: '去小吃店，买一个吃的', icon: '🍦', word: '吃', py: 'chī', goal: { isl: 'candy', x: SHOPS.food.door[0], z: SHOPS.food.door[1], n: '小吃店' } },
    { id: 'eat', zh: '到储物柜，吃掉它', icon: '🗄️', word: '好', py: 'hǎo', goal: { isl: 'home', x: LOCKER.door[0], z: LOCKER.door[1], n: '储物柜' } }] },
  { id: 'c3', zh: '游乐园', py: 'yóu lè yuán', icon: '🎡', steps: [
    { id: 'ticket', zh: '去售票处，买一张票', icon: '🎟️', word: '票', py: 'piào', goal: { isl: 'park', x: SHOPS.ticket.door[0], z: SHOPS.ticket.door[1], n: '售票处' } },
    { id: 'r_carousel', zh: '坐旋转木马', icon: '🎠', word: '马', py: 'mǎ', goal: { isl: 'park', x: RIDES.carousel.pad[0], z: RIDES.carousel.pad[1], n: '木马' } },
    { id: 'r_wheel', zh: '坐摩天轮', icon: '🎡', word: '轮', py: 'lún', goal: { isl: 'park', x: RIDES.wheel.pad[0], z: RIDES.wheel.pad[1], n: '摩天轮' } },
    { id: 'r_ship', zh: '坐海盗船', icon: '🏴‍☠️', word: '船', py: 'chuán', goal: { isl: 'park', x: RIDES.ship.pad[0], z: RIDES.ship.pad[1], n: '海盗船' } }] },
  { id: 'c4', zh: '新衣服', py: 'xīn yī fu', icon: '👕', steps: [
    { id: 'buyclothes', zh: '去衣服店，买一件', icon: '👕', word: '衣', py: 'yī', goal: { isl: 'shops', x: SHOPS.clothes.door[0], z: SHOPS.clothes.door[1], n: '衣服店' } },
    { id: 'wear', zh: '去衣柜，穿上它', icon: '🪞', word: '穿', py: 'chuān', goal: { isl: 'home', x: -18.2, z: 3.6, n: '衣柜' } }] },
  { id: 'c5', zh: '小司机', py: 'xiǎo sī jī', icon: '🚗', steps: [
    { id: 'drive', zh: '开一辆车', icon: '🚗', word: '车', py: 'chē', goal: { isl: 'cars', x: 27, z: 0, n: '小车' } },
    { id: 'paint', zh: '去车行，给车涂颜色', icon: '🎨', word: '色', py: 'sè', goal: { isl: 'cars', x: SHOPS.garage.door[0], z: SHOPS.garage.door[1], n: '车行' } },
    { id: 'run', zh: '去跑酷，过第一关', icon: '🏃', word: '跑', py: 'pǎo', goal: { isl: 'home', x: 43.5, z: 0, n: '跑酷' } }] },
];
export const STEPS = CHAPTERS.flatMap((c, ci) => c.steps.map((s, si) => ({ ...s, ch: ci, si, chapter: c })));
/* v9.0: coins are earned by LEARNING only. Steps that are themselves learning (hear-and-find round, a 字门, saying a character) pay; deeds (buy, ride, drive ...) pay nothing. */
export const STEP_COIN = 3, CHAPTER_COIN = 0, LEARN_STEPS = ['round', 'gate', 'say'];
export function createStory({ st, hooks, $ }) {
  const S = { current: null, last: null };
  const pop = document.createElement('div'); pop.id = 'storyPop'; pop.hidden = true; document.body.append(pop);
  let popT = 0;
  const doneAll = () => STEPS.every(s => st.story.includes(s.id));
  const cur = () => STEPS.find(s => !st.story.includes(s.id)) || null;
  function chip() {
    const c = cur(), el = $('storyChip'); if (!el) return; S.current = c;
    if (!c) { el.hidden = false; el.querySelector('.sc-main').textContent = '🏆 乐园小主人！'; el.querySelector('.sc-py').textContent = '全部完成啦'; el.querySelector('.sc-char').textContent = '🏆'; el.querySelector('.sc-no').textContent = ''; return; }
    el.hidden = false; el.querySelector('.sc-char').textContent = c.word; el.querySelector('.sc-main').textContent = c.zh; el.querySelector('.sc-py').textContent = c.py + '  ·  ' + c.chapter.zh;
    el.querySelector('.sc-no').textContent = c.chapter.icon + ' 第' + (c.ch + 1) + '章  ' + (c.si + 1) + '/' + c.chapter.steps.length;
  }
  function show(html, secs) { pop.innerHTML = html; pop.hidden = false; popT = secs; }
  S.event = id => {
    const step = STEPS.find(s => s.id === id); if (!step || st.story.includes(id)) return false;
    const wasCur = cur() === step; st.story.push(id); hooks.touch();
    const chapterDone = step.chapter.steps.every(s => st.story.includes(s.id)), all = doneAll();
    const pay = LEARN_STEPS.includes(id) ? STEP_COIN : 0; if (pay) hooks.reward(pay); hooks.say(step.word);
    hooks.expose && hooks.expose(step.word);
    show('<b class="sp-char">' + step.word + '</b><div><div class="sp-t">' + (chapterDone ? '🎉 第' + (step.ch + 1) + '章完成：' + step.chapter.zh : '✔ ' + step.zh) + '</div><div class="sp-s">' + step.word + ' ' + step.py + (pay ? '  ·  +' + pay + ' 🪙' : '') + '</div></div>', chapterDone ? 5 : 3.2);
    if (chapterDone) hooks.cheer(all); chip(); hooks.persist(); S.last = id; void wasCur; return true;
  };
  /* silent catch-up for things done before the story existed (no coins) */
  S.sync = ctx => { const m = (id, ok) => { if (ok && !st.story.includes(id)) st.story.push(id); };
    m('round', st.rounds > 0); m('drive', st.quests.includes('car')); m('buyclothes', st.ownOutfits.length > 1 || st.ownHats.length > 1); m('wear', st.outfit > 0 || st.hat !== 'none');
    m('paint', !!st.carColor || st.ownCarColors.length > 0); m('run', st.best >= 1); m('buyfood', Object.keys(st.food).length > 0 || ctx && ctx.ate); chip(); };
  S.update = dt => { if (popT > 0) { popT -= dt; if (popT <= 0) pop.hidden = true; } };
  S.chip = chip; S.cur = cur; S.done = doneAll;
  return S;
}
