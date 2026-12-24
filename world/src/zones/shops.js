/* Shop street (v8.2): four little shops north-west of the plaza (clothes, toys, snacks) and the playground ticket booth. Buildings are solid; the door ring in front opens the shop. */
export const SHOPS = {
  clothes: { island: 'shops', zh: '衣服店', py: 'yī fu diàn', pic: '👕', x: -24, z: 14, w: 6, d: 4.4, roof: '#e5484d', wall: '#ffe9d6', door: [-24, 10.4], word: '衣' },
  toys: { island: 'shops', zh: '玩具店', py: 'wán jù diàn', pic: '🧸', x: -17, z: 22, w: 6, d: 4.4, roof: '#3b82f6', wall: '#e6f0ff', door: [-17, 18.4], word: '玩' },
  food: { island: 'candy', zh: '小吃店', py: 'xiǎo chī diàn', pic: '🍦', x: -8, z: 26, w: 6, d: 4.4, roof: '#f59e0b', wall: '#fff6d6', door: [-8, 22.4], word: '吃' },
  garage: { island: 'cars', zh: '车行', py: 'chē háng', pic: '🚗', x: 23, z: 12, w: 5, d: 4.2, roof: '#16a34a', wall: '#e3f6e8', door: [23, 8.5], word: '车' },
  ticket: { island: 'park', zh: '售票处', py: 'shòu piào chù', pic: '🎟️', x: 9, z: 17.5, w: 3, d: 3, roof: '#7b3fe4', wall: '#efe6ff', door: [9, 14.7], word: '票' },
};
export function buildShops(kit, W, phys, cap) {
  const NS = { noShadow: true }, roots = [];
  for (const id in SHOPS) cap(SHOPS[id].island, () => {
    const s = SHOPS[id], n = kit.node('shop-' + id, null, s.x, 0, s.z); roots.push(n);
    kit.shade(kit.box(s.w, 3.1, s.d, s.wall, n, 0, 1.55, 0));
    phys.addBox({ minx: s.x - s.w / 2, maxx: s.x + s.w / 2, miny: -.1, maxy: 3.2, minz: s.z - s.d / 2, maxz: s.z + s.d / 2 });
    kit.shade(kit.box(s.w + .8, .35, s.d + .8, s.roof, n, 0, 3.3, 0));
    kit.box(s.w * .5, .5, s.d * .5, s.roof, n, 0, 3.75, 0, NS);
    const fx = s.east ? 1 : 0, fz = s.east ? 0 : -1;                       /* the door side */
    const dx = fx * (s.w / 2 + .02), dz = fz * (s.d / 2 + .02);
    const front = kit.node('front', n, dx, 0, dz); if (s.east) front.rotation.y = Math.PI / 2;
    kit.box(1.2, 2.1, .1, '#8a5a3a', front, 0, 1.05, 0, NS); kit.box(2.3, .12, .12, '#ffd166', front, 0, 2.2, -.02, NS);
    for (let k = 0; k < 6; k++) kit.box(s.east ? .55 : .85, .1, 1.0, k % 2 ? '#ffffff' : s.roof, front, -(s.east ? 1.4 : 2.1) + k * (s.east ? .55 : .85) + .4, 2.65, -.5 * (s.east ? 1 : 1), NS);
    kit.box(.7, .8, .1, '#9bd7f0', front, s.east ? 0 : -1.9, 1.6, -.02, { alpha: .7, noShadow: true });
    const lab = kit.label(s.zh, '', 3.4, 1.0, '#fff0c9', s.roof, 150); lab.parent = front; lab.position.set(0, 3.6, (s.east ? -.3 : -.3));
    const ic = kit.label(s.pic, '', 1.0, 1.0, '#fff0c9', '#000', 150); ic.parent = front; ic.position.set(s.east ? 1.1 : 2.4, 1.8, -.15);
    W.signs.push({ word: s.word, x: s.door[0], z: s.door[1] });
    kit.merge([n]);
  });
}
