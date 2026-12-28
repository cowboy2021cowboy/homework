/* Game houses (v9.4): every mini game of the app has a house on the island where it belongs. The picture on the front is the game's own cover.
   Stand on the ring at the door -> a card asks "开始玩?" -> the game opens on top of the park (systems/arcade.js). face: 's' = door to the south (-z), 'n' = door to the north. */
import { Texture, MeshBuilder, StandardMaterial, Color3 } from '../bjs.js';
const A = (island, zh, py, img, url, x, z, face, wall, roof) => ({ island, zh, py, img, url, x, z, face, wall, roof, w: 5.6, d: 3.6, door: [x, z + (face === 's' ? -3.7 : 3.7)] });
export const ARCADE = {
  treasure: A('home', '汉字寻宝岛', 'hàn zì xún bǎo dǎo', 'treasure', '../games/hanzi-treasure/index.html', 12.5, -17.5, 'n', '#ffe7b8', '#c9762f'),
  forest: A('home', '汉字森林', 'hàn zì sēn lín', 'forest', '../lesson.html', -11.5, -19, 'n', '#e2f5d3', '#3f9d5a'),
  dragon: A('park', '声音小飞龙', 'shēng yīn xiǎo fēi lóng', 'dragon', '../games/voice-dragon/index.html', -13, 12, 's', '#dff6e4', '#2fae66'),
  jump: A('park', '跳跳闯关', 'tiào tiào chuǎng guān', 'jump', '../chinese.html?go=game', -13, -17, 'n', '#e3ecff', '#3b82f6'),
  cinema: A('park', '动画电影院', 'dòng huà diàn yǐng yuàn', 'film', '../cinema.html', -24, 1, 's', '#ffe1e4', '#b8323f'),
  market: A('shops', '超市小顾客', 'chāo shì xiǎo gù kè', 'market', '../cartoons/supermarket-v4/index.html', 9, 13, 's', '#e6f7ea', '#3bb273'),
  books: A('shops', '绘本书店', 'huì běn shū diàn', 'books', '../huaben.html', 20, 7, 's', '#f1e8ff', '#70529b'),
  memory: A('shops', '记忆翻牌', 'jì yì fān pái', 'memory', '../chinese.html?go=memory', 9, -16, 'n', '#fff0d2', '#ff9f43'),
  chef: A('candy', '熊猫小厨师', 'xióng māo xiǎo chú shī', 'chef', '../games/panda-chef/index.html', 15, 14, 's', '#fff3df', '#ef7d32'),
  bubbles: A('candy', '戳泡泡', 'chuō pào pào', 'bubbles', '../chinese.html?go=bubbles', -15, 10, 's', '#eee6ff', '#7b5cff'),
  kart: A('cars', '汉字赛车', 'hàn zì sài chē', 'kart', '../games/hanzi-kart/index.html', -10, 14, 's', '#ffe5e0', '#e8352e'),
};
export function buildArcade(kit, phys, cap) {
  const NS = { noShadow: true }, spin = [];
  for (const id in ARCADE) cap(ARCADE[id].island, () => {
    const s = ARCADE[id], n = kit.node('arcade-' + id, null, s.x, 0, s.z); if (s.face === 'n') n.rotation.y = Math.PI;
    kit.shade(kit.box(s.w, 4.6, s.d, s.wall, n, 0, 2.3, 0, { glow: .38 })); phys.addBox({ minx: s.x - s.w / 2, maxx: s.x + s.w / 2, miny: -.1, maxy: 4.7, minz: s.z - s.d / 2, maxz: s.z + s.d / 2 });
    kit.box(s.w + .7, .4, s.d + .7, s.roof, n, 0, 4.75, 0, { glow: .3 }); kit.prism(s.w + .4, 1.5, s.d + .3, s.roof, n, 0, 4.95, 0);
    const f = -(s.d / 2);
    /* the cover as a big poster with a frame and light bulbs */
    kit.box(4.9, 2.75, .14, s.roof, n, 0, 3.05, f - .05, NS); const m = MeshBuilder.CreatePlane('cover', { width: 4.6, height: 2.42 }, kit.scene), mm = new StandardMaterial('cv', kit.scene), tx = new Texture('../home/assets/' + s.img + '.webp', kit.scene); mm.diffuseTexture = tx; mm.emissiveTexture = tx; mm.emissiveColor = new Color3(1, 1, 1); mm.disableLighting = true; mm.specularColor = Color3.Black(); m.material = mm; m.parent = n; m.position.set(0, 3.05, f - .14); m.isPickable = false;
    for (let i = 0; i < 9; i++) for (const y of [1.72, 4.38]) kit.ball(.17, i % 2 ? '#fff6c4' : '#ffd166', n, -2.3 + i * .575, y, f - .16, 1, 1, 1, { noShadow: true, glow: .9 });
    kit.box(1.5, 1.55, .12, '#7a4a28', n, 0, .78, f - .03, NS); kit.box(.62, 1.35, .06, '#a86a3c', n, -.35, .74, f - .1, NS); kit.box(.62, 1.35, .06, '#a86a3c', n, .35, .74, f - .1, NS);
    for (const x of [-2.1, 2.1]) { kit.box(.9, .45, .5, '#c9835a', n, x, .22, f - .5, NS); for (let k = 0; k < 3; k++) kit.ball(.34, ['#ff8fb8', '#ffd166', '#ffffff'][k], n, x - .28 + k * .28, .6, f - .5, 1, .8, 1, NS); }
    const lab = kit.label(s.zh, '', 4.6, 1.0, '#fffbea', s.roof, s.zh.length > 5 ? 84 : 98); lab.parent = n; lab.position.set(0, 6.9, f + .5); lab.billboardMode = 2;
    kit.merge([n], m => m.name === 'prism');
    const ring = kit.torus(2.4, .16, '#ffd166', null, s.door[0], .13, s.door[1], { glow: .8, noShadow: true }); kit.disc(1.1, '#fff3c4', null, s.door[0], .07, s.door[1], NS);
    const play = kit.label('▶', '', .8, .8, '#ff7a3d', '#ffffff', 300); play.position.set(s.door[0], .9, s.door[1]); play.billboardMode = 7; spin.push({ play, ring, isl: s.island });
  });
  return { tick(T, cur) { for (const q of spin) if (q.isl === cur) { q.play.position.y = 1.0 + Math.sin(T * 3) * .14; const k = 1 + Math.sin(T * 4) * .05; q.ring.scaling.set(k, 1, k); } } };
}
