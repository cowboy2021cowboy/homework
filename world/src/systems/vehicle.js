/* Arcade cars: easy to steer for a small child (no spinning out), they bump softly into walls and blocks, and drop back on the road if they leave the island. */
import { newBody } from '../core/physics.js';
export function createCars(kit, phys, spawns) {
  const cars = spawns.map((s, i) => {
    const root = kit.node('car'), body = kit.node('cb', root, 0, .55, 0);
    const bodyMesh = kit.box(2.0, .6, 3.8, s.color, body, 0, 0, 0); kit.box(1.7, .6, 1.9, '#f4f4f4', body, 0, .55, -.2); kit.box(1.55, .45, 1.6, '#9bd7f0', body, 0, .6, -.2, { alpha: .75 });
    kit.box(.4, .2, .1, '#fff6a8', body, -.6, .05, 1.92, { glow: .9 }); kit.box(.4, .2, .1, '#fff6a8', body, .6, .05, 1.92, { glow: .9 });
    kit.box(2.1, .12, .5, '#2b2b33', body, 0, -.22, 1.9);
    const wheels = []; for (const [x, z] of [[-1.05, 1.2], [1.05, 1.2], [-1.05, -1.2], [1.05, -1.2]]) { const w = kit.cyl(.8, .8, .35, '#2b2b33', root, x, .4, z, 12); w.rotation.z = Math.PI / 2; wheels.push(w); }
    const shadow = kit.disc(1.5, '#000000', null, 0, .03, 0, { alpha: .22, noShadow: true });
    const c = { bodyMesh, root, wheels, shadow, spawn: s, body: newBody(s.x, 0, s.z, 1.15, 1.3), yaw: s.yaw, speed: 0, driven: false, rot: 0, idx: i };
    c.body.y = 0; c.reset = () => { Object.assign(c.body, { x: s.x, y: 0, z: s.z, vx: 0, vy: 0, vz: 0 }); c.yaw = s.yaw; c.speed = 0; };
    return c;
  });
  const sys = {
    cars,
    paint(hex) { for (const c of cars) c.bodyMesh.material = hex ? kit.colorMat(hex) : kit.colorMat(c.spawn.color); },
    step(dt, driver, input) {
      for (const c of cars) {
        let thr = 0, steer = 0, boost = false;
        if (c === driver) { thr = -input.my; steer = input.mx; boost = input.run; }
        const max = boost ? 26 : 17, acc = thr !== 0 ? (thr > 0 ? 16 : 12) : 0;
        if (thr !== 0) c.speed += thr * acc * dt; else c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 9 * dt);
        c.speed = Math.max(-7, Math.min(max, c.speed));
        const turn = steer * 1.9 * Math.min(1, Math.abs(c.speed) / 5) * (c.speed >= 0 ? 1 : -1); c.yaw += turn * dt;
        c.body.vx = Math.sin(c.yaw) * c.speed; c.body.vz = Math.cos(c.yaw) * c.speed;
        phys.move(c.body, dt);
        if (c.body.hit && Math.abs(c.speed) > 2) { c.speed *= .35; if (c === driver) sys.onBump && sys.onBump(c); }
        if (c.body.y < -8) { c.reset(); if (c === driver) sys.onFall && sys.onFall(c); }
        c.rot += c.speed * dt / .4;
        c.root.position.set(c.body.x, c.body.y, c.body.z); c.root.rotation.y = c.yaw; c.root.rotation.z = -steer * Math.min(1, Math.abs(c.speed) / 14) * .06;
        for (const w of c.wheels) w.rotation.x = c.rot;
        c.shadow.position.set(c.body.x, Math.max(0, c.body.y) + .03, c.body.z); c.shadow.rotation.y = c.yaw;
      }
    },
    nearest(x, z, maxD = 4.2) { let best = null, bd = maxD; for (const c of cars) { const d = Math.hypot(c.body.x - x, c.body.z - z); if (d < bd && !c.driven) { bd = d; best = c; } } return best; },
  };
  return sys;
}
