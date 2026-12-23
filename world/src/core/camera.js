/* Smooth third-person camera. Drag to orbit; while driving it chases behind the car. */
import { Vector3 } from '../bjs.js';
export function createCamera(cam) {
  const c = { fp: false, fpPitch: 0, ey: 1.6, yaw: 0, pitch: .42, dist: 9, tx: 0, ty: 1.6, tz: 0, x: 0, y: 5, z: -8, shake: 0 };
  c.snap = (x, y, z) => { c.tx = x; c.ty = y + 1.5; c.tz = z; };
  c.update = (dt, target, drag, chaseYaw = null, dist = 9) => {
    c.yaw -= drag.dx * .0065; c.pitch = Math.max(.12, Math.min(1.25, c.pitch + drag.dy * .005));
    if (chaseYaw !== null && drag.dx === 0) { let d = chaseYaw - c.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; c.yaw += d * Math.min(1, dt * 2.2); }
    const f = 1 - Math.pow(0.0004, dt); c.tx += (target.x - c.tx) * f; c.ty += (target.y + 1.5 - c.ty) * f; c.tz += (target.z - c.tz) * f; c.dist += (dist - c.dist) * Math.min(1, dt * 3);
    const cp = Math.cos(c.pitch), dx = -Math.sin(c.yaw) * cp, dy = Math.sin(c.pitch), dz = -Math.cos(c.yaw) * cp;
    let dd = c.dist;   /* walls and big objects never sit between the child and the camera: pull the camera in */
    if (c.collide) for (let s = 1.2; s <= c.dist; s += .5) if (c.collide(c.tx + dx * s, c.ty + dy * s, c.tz + dz * s)) { dd = Math.max(1.2, s - .6); break; }
    c.cd = c.cd === undefined ? dd : c.cd + (dd - c.cd) * Math.min(1, dt * (dd < c.cd ? 14 : 4));
    const px = c.tx + dx * c.cd, py = c.ty + dy * c.cd, pz = c.tz + dz * c.cd;
    const s = c.shake > 0 ? (c.shake -= dt, (Math.random() - .5) * .25 * Math.min(1, c.shake * 4)) : 0;
    cam.position.set(px + s, Math.max(.6, py) + s, pz); cam.setTarget(new Vector3(c.tx, c.ty, c.tz));
  };
  /* first person: eye at the avatar's head, drag = look around (finger right -> look right, finger up -> look up) */
  c.updateFP = (dt, eye, drag, chaseYaw = null) => {
    c.yaw += drag.dx * .0055; c.fpPitch = Math.max(-1.35, Math.min(1.35, c.fpPitch - drag.dy * .005));
    if (chaseYaw !== null && drag.dx === 0) { let d = chaseYaw - c.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; c.yaw += d * Math.min(1, dt * 2.2); }
    c.ey += (eye.y - c.ey) * Math.min(1, dt * 18);               /* small vertical smoothing hides stair-step jitter */
    const cp = Math.cos(c.fpPitch), s = c.shake > 0 ? (c.shake -= dt, (Math.random() - .5) * .08) : 0;
    cam.position.set(eye.x + s, c.ey + s, eye.z);
    cam.setTarget(new Vector3(eye.x + Math.sin(c.yaw) * cp * 5, c.ey + Math.sin(c.fpPitch) * 5, eye.z + Math.cos(c.yaw) * cp * 5));
    c.tx = eye.x; c.ty = eye.y; c.tz = eye.z;
  };
  return c;
}
