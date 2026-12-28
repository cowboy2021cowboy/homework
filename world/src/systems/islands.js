/* Islands (v9.0). The park is split into five themed islands that share the same sea, the same round island body and the same coordinates; only ONE island's content is
   visible and solid at a time. Everything an island needs is built inside `cap(id, fn)`, which moves the new top-level meshes / nodes under that island's root node
   (switching the root off hides all of it at once) and its collision boxes into that island's own list (swapped into `phys.boxes` when you arrive).
   The ground colour / texture, sky tint, fog and clear colour change with the island, and so does the arrival point. */
import { Color3, Color4, DynamicTexture, StandardMaterial, TransformNode } from '../bjs.js';
export const ISLANDS = {
  home: { zh: '熊猫家', py: 'xióng māo jiā', pic: '🏠', about: '种花 · 寻宝岛 · 汉字森林 · 跑酷', station: [14, 9], theme: { ground: ['#74bd62', '#8ad06f', '#5fa653'], sky: [1, 1, 1], fog: [.74, .9, .98], clear: [.62, .84, .96] } },
  park: { zh: '游乐场岛', py: 'yóu lè chǎng dǎo', pic: '🎡', about: '小飞龙 · 跳跳闯关 · 电影院 · 游乐设施', station: [0, 6], theme: { ground: ['#6fcf7a', '#8ee58a', '#4fbf6a', '#ffd166'], sky: [.9, 1, 1.15], fog: [.7, .88, 1], clear: [.55, .82, 1] } },
  shops: { zh: '商店街', py: 'shāng diàn jiē', pic: '🛍️', about: '超市 · 书店 · 翻牌 · 拆礼物', station: [-5, 6], theme: { ground: ['#e8d9c4', '#d9c6aa', '#f3e8d6', '#c9b79c'], sky: [1.15, .95, .85], fog: [1, .88, .8], clear: [.99, .82, .72] } },
  candy: { zh: '糖果岛', py: 'táng guǒ dǎo', pic: '🍬', about: '小厨师 · 戳泡泡 · 接糖果', station: [2, 8], theme: { ground: ['#ffc2dd', '#ffd9ea', '#ff9ec8', '#ffffff'], sky: [1.15, .9, 1.1], fog: [1, .85, .92], clear: [.99, .78, .9] } },
  cars: { zh: '汽车岛', py: 'qì chē dǎo', pic: '🚗', about: '汉字赛车 · 开车找字 · 车行', station: [10, 6], theme: { ground: ['#8b93a1', '#9aa2af', '#7a8290', '#d9dde5'], sky: [.9, .98, 1.1], fog: [.78, .86, .94], clear: [.66, .78, .92] } },
};
/* where you step off the train: south of the station door */
export const arrival = id => { const s = ISLANDS[id].station; return { x: s[0], z: s[1] - 6.5 }; };
export const stationDoor = id => { const s = ISLANDS[id].station; return [s[0], s[1] - 2.8]; };
function groundTex(scene, cols) {
  const t = new DynamicTexture('gt', { width: 256, height: 256 }, scene, true), g = t.getContext(); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = cols[0]; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 380; i++) { g.fillStyle = cols[1 + (i % 2)]; const x = r() * 256, y = r() * 256, d = 2 + r() * 5; for (const [ox, oy] of [[0, 0], [-256, 0], [256, 0], [0, -256], [0, 256]]) { g.beginPath(); g.arc(x + ox, y + oy, d, 0, 6.283); g.fill(); } }
  if (cols[3]) { g.fillStyle = cols[3]; for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256; g.fillRect(x, y, 3, 3); } }
  t.update(); return t;
}
export function createIslands({ scene, phys }) {
  const roots = {}, store = {}, mats = {}; let cur = 'home';
  for (const id in ISLANDS) { roots[id] = new TransformNode('iso-' + id, scene); store[id] = []; }
  const I = { roots, get cur() { return cur; }, onChange: null, visited: new Set(['home']), W: null, skyMat: null };
  I.cap = (id, fn) => {
    const m0 = new Set(scene.meshes), n0 = new Set(scene.transformNodes), b0 = new Set(phys.boxes), s0 = I.W ? I.W.signs.length : 0;
    const r = fn(); const WW = I.W || (r && r.keep ? r : null), keep = new Set((WW && WW.keep) || []), rk = null;
    for (const m of scene.meshes) if (!m0.has(m) && !m.parent && !keep.has(m) && !(rk && rk.has(m))) m.parent = roots[id];
    for (const n of scene.transformNodes) if (!n0.has(n) && !n.parent && !Object.values(roots).includes(n)) n.parent = roots[id];
    const nb = phys.boxes.filter(b => !b0.has(b));
    if (id !== cur && nb.length) { for (const b of nb) { const i = phys.boxes.indexOf(b); if (i >= 0) phys.boxes.splice(i, 1); } store[id].push(...nb); }
    if (WW) for (let i = s0; i < WW.signs.length; i++) WW.signs[i].island = id;
    return r;
  };
  I.within = (id, fn) => I.cap(id, fn);
  const ground = id => {
    if (id === 'home') return I.W.grassMat;
    if (!mats[id]) { const m = new StandardMaterial('gm' + id, scene), t = groundTex(scene, ISLANDS[id].theme.ground); t.uScale = 12; t.vScale = 12; m.diffuseTexture = t; m.specularColor = Color3.Black(); m.emissiveColor = new Color3(.14, .14, .14); mats[id] = m; }
    return mats[id];
  };
  I.go = id => {
    if (id === cur || !ISLANDS[id]) return false;
    store[cur] = phys.boxes.slice(); phys.boxes.length = 0; phys.boxes.push(...store[id]);
    roots[cur].setEnabled(false); roots[id].setEnabled(true); cur = id; I.visited.add(id);
    const th = ISLANDS[id].theme; if (I.W.grass) I.W.grass.material = ground(id);
    scene.clearColor = new Color4(th.clear[0], th.clear[1], th.clear[2], 1); scene.fogColor = new Color3(th.fog[0], th.fog[1], th.fog[2]);
    if (I.skyMat) I.skyMat.emissiveColor = new Color3(th.sky[0], th.sky[1], th.sky[2]);
    if (I.onChange) I.onChange(id); return true;
  };
  /* park the not-yet-active islands out of sight; called once after everything is built */
  I.init = () => { for (const id in roots) roots[id].setEnabled(id === cur); store.home = []; };
  return I;
}
