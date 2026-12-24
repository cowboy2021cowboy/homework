export const PET_KINDS = [
  { id: 'cat', name: '小猫', color: '#f4a259' }, { id: 'dog', name: '小狗', color: '#c9a37a' }, { id: 'bunny', name: '小兔', color: '#f7f0ff' }];
export function createPet(kit, kind) {
  const c = PET_KINDS[kind] || PET_KINDS[0], root = kit.node('pet'), b = kit.node('pb', root, 0, .34, 0);
  kit.ball(.55, c.color, b, 0, 0, 0, 1, .9, 1.25); const head = kit.node('ph', b, 0, .2, .4); kit.ball(.42, c.color, head, 0, 0, 0);
  kit.ball(.07, '#222', head, -.1, .04, .18); kit.ball(.07, '#222', head, .1, .04, .18); kit.ball(.08, '#ff8a8a', head, 0, -.06, .2);
  if (kind === 0) for (const s of [-1, 1]) { const e = kit.cyl(0, .16, .2, c.color, head, s * .14, .24, 0, 4); e.rotation.z = -s * .2; }
  if (kind === 1) for (const s of [-1, 1]) { const e = kit.ball(.18, '#8a6a47', head, s * .22, .06, 0, .7, 1.3, .6); e.rotation.z = s * .3; }
  if (kind === 2) for (const s of [-1, 1]) kit.ball(.14, c.color, head, s * .1, .3, -.02, .6, 2.2, .6);
  const tail = kit.ball(kind === 2 ? .2 : .14, kind === 2 ? '#fff' : c.color, b, 0, .06, -.34, kind === 2 ? 1 : .6, kind === 2 ? 1 : .6, kind === 2 ? 1 : 2.4);
  const legs = []; for (const [x, z] of [[-.16, .2], [.16, .2], [-.16, -.2], [.16, -.2]]) { const l = kit.node('pl', b, x, -.12, z); kit.cyl(.1, .12, .24, c.color, l, 0, -.1, 0, 6); legs.push(l); }
  const shadow = kit.disc(.4, '#000000', null, 0, .03, 0, { alpha: .2, noShadow: true });
  const p = { root, shadow, kind, phase: 0, t: 0 };
  p.hopT = 0; p.hop = () => { p.hopT = .9; };
  p.update = (dt, moving) => { p.t += dt; if (moving) p.phase += dt * 14; legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(p.phase + (i % 2 ? Math.PI : 0)) * .7 : 0; }); b.position.y = .34 + (moving ? Math.abs(Math.sin(p.phase)) * .08 : Math.sin(p.t * 2) * .012); tail.rotation.y = Math.sin(p.t * 9) * .5; if (p.hopT > 0) { p.hopT -= dt; b.position.y += Math.abs(Math.sin((1 - p.hopT / .9) * Math.PI * 3)) * .45; tail.rotation.y = Math.sin(p.t * 30) * .8; } };
  p.place = (x, y, z, yaw) => { root.position.set(x, y, z); root.rotation.y = yaw; shadow.position.set(x, y + .03, z); };
  return p;
}
