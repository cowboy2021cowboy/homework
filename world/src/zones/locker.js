/* Liam's locker (v8.5): a blue cabinet in front of the house. Snacks bought in the 小吃店 are kept here; the door opens when you come near and the badge on top shows what is inside. */
export const LOCKER = { x: -8.6, z: 8.2, door: [-6.3, 8.2] };
export function buildLocker(kit, phys) {
  const NS = { noShadow: true }, n = kit.node('locker', null, LOCKER.x, 0, LOCKER.z);
  kit.shade(kit.box(1.0, 2.6, 3.6, '#3b82f6', n, 0, 1.3, 0));
  kit.box(1.14, .2, 3.8, '#1d4ed8', n, 0, 2.7, 0, NS); kit.box(1.14, .16, 3.8, '#1d4ed8', n, 0, .08, 0, NS);
  const doors = [];
  for (let i = 0; i < 3; i++) { const z = (i - 1) * 1.15, hinge = kit.node('hinge', n, .52, 1.3, z - .5); kit.box(.08, 2.3, 1.0, i === 1 ? '#60a5fa' : '#93c5fd', hinge, 0, 0, .5, NS); doors.push(hinge); }
  const tag = kit.label('储物柜', '', 2.2, .8, '#fff0c9', '#1d4ed8', 120); tag.parent = n; tag.position.set(.7, 3.4, 0); tag.rotation.y = Math.PI / 2; tag.billboardMode = 2;
  const badge = kit.label('', '', 2.4, .9, '#ffffff', '#000', 90); badge.parent = n; badge.position.set(.7, 4.3, 0); badge.billboardMode = 2;
  phys.addBox({ minx: LOCKER.x - .5, maxx: LOCKER.x + .5, miny: 0, maxy: 2.8, minz: LOCKER.z - 1.8, maxz: LOCKER.z + 1.8 });
  const paint = text => { const g = badge.tex.getContext(); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#1d4ed8'; g.font = 'bold 90px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 100); badge.tex.update(); };
  let open = 0;
  return { node: n, setBadge(text) { paint(text || '空空的'); }, setOpen(on, dt) { open += ((on ? 1 : 0) - open) * Math.min(1, dt * 6); doors.forEach((d, i) => { d.rotation.y = -open * (1.5 - i * .12); }); }, get openAmt() { return open; } };
}
