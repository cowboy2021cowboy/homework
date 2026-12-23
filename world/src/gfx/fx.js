/* Confetti / sparkle pool (a fixed set of small boxes, reused: no garbage, no per-frame allocation). */
export function createFx(kit, N = 60) {
  const colors = ['#ff5d73', '#ffd166', '#7ac3e8', '#7ac36a', '#b07cf0', '#ff8fb8'], P = [];
  for (let i = 0; i < N; i++) { const m = kit.box(.22, .22, .06, colors[i % 6], null, 0, -100, 0, { glow: .6, noShadow: true }); m.isPickable = false; P.push({ m, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, l: 0 }); }
  let k = 0;
  return {
    burst(x, y, z, n = 30, power = 7) { for (let i = 0; i < n; i++) { const p = P[k++ % N]; p.x = x; p.y = y; p.z = z; const a = Math.random() * 6.283; p.vx = Math.cos(a) * power * Math.random(); p.vz = Math.sin(a) * power * Math.random(); p.vy = 5 + Math.random() * power; p.l = 1.3 + Math.random() * .6; } },
    update(dt) { for (const p of P) { if (p.l <= 0) { if (p.y > -90) { p.y = -100; p.m.position.y = -100; } continue; } p.l -= dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.m.position.set(p.x, p.y, p.z); p.m.rotation.x += dt * 8; p.m.rotation.y += dt * 6; } },
  };
}
