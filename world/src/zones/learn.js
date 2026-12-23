/* The learning corner: the 字亭 (hear-and-find station) in the plaza and the 字墙 (wall of characters I have found) inside the house. */
export const STATION = { x: 0, z: 17, r: 4.3 };
export function buildLearn(kit, W) {
  const { x, z, r } = STATION;
  kit.shade(kit.cyl(r * 2 + 1, r * 2 + 1.4, .16, '#e8c35a', null, x, .08, z, 40)); kit.shade(kit.cyl(r * 2 - .4, r * 2 - .4, .18, '#fff3c4', null, x, .09, z, 40));
  const bell = kit.node('bell', null, x, .1, z + r + .6); kit.cyl(.16, .16, 3.2, '#8a5a3a', bell, 0, 1.6, 0, 8); const sign = kit.label('字', '', 2.4, 1.4, '#fff0c9', '#e5484d', 210); sign.parent = bell; sign.position.set(0, 3.4, 0); sign.billboardMode = 2;
  const hint = kit.label('听 · 找', '', 2.4, .9, '#e8f6ff', '#3b82f6', 110); hint.parent = bell; hint.position.set(0, 2.4, 0); hint.billboardMode = 2;
  /* guide: gold chevrons on the ground leading from the plaza centre to the station, and a bobbing arrow over the sign */
  const arrows = [];
  for (let i = 0; i < 4; i++) { const t = kit.box(1.5, .04, 1.5, '#ffd166', null, x, .13, 5.5 + i * 2.2, { glow: .7, noShadow: true }); t.rotation.y = Math.PI / 4; t.scaling.z = .55; arrows.push(t); }
  const down = kit.ball(.5, '#ffd166', null, x, 6.2, z + r + .6, 1, 1.4, 1, { glow: .8, noShadow: true });
  W.learnTick = t => { down.position.y = 5.6 + Math.sin(t * 3) * .25; down.rotation.y = t * 2; arrows.forEach((a, i) => { a.visibility = .35 + .65 * Math.max(0, Math.sin(t * 4 - i * .9)); }); };
  /* wall of characters (north wall of the house, facing into the room) */
  const wall = kit.label('', '', 6.5, 2.6, '#fff6dc', '#234b40', 90); wall.position.set(-13.5, 2.5, 4.55);
  const ctx = wall.tex.getContext();
  W.drawWall = chars => {
    ctx.fillStyle = '#fff6dc'; ctx.fillRect(0, 0, 512, 512); ctx.fillStyle = '#e5484d'; ctx.font = 'bold 46px system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('我的字墙', 256, 40);
    const cols = 6, cell = 76, ox = (512 - cols * cell) / 2, oy = 78; const pal = ['#ffd166', '#7ac3e8', '#ff8fb8', '#b7e07a', '#c9a8f5'];
    for (let i = 0; i < 24; i++) { const cx = ox + (i % cols) * cell + cell / 2, cy = oy + Math.floor(i / cols) * (cell + 10) + cell / 2, on = i < chars.length; ctx.fillStyle = on ? pal[i % 5] : '#00000010'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - 34, cy - 34, 68, 68, 14) : ctx.rect(cx - 34, cy - 34, 68, 68); ctx.fill(); if (on) { ctx.fillStyle = '#234b40'; ctx.font = 'bold 50px system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif'; ctx.fillText(chars[i], cx, cy + 3); } }
    wall.tex.update();
  };
  W.drawWall([]);
}
