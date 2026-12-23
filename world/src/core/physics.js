/* Pure physics (no rendering library): a kinematic character/vehicle controller against boxes, round islands, moving platforms, bouncy pads and spinning bars.
   Everything runs in fixed steps; moving things are advanced first and carry whoever stands on them. */
export const G = 32, WALK = 6.2, RUN = 9.6, JUMP_V = 12, STEP_UP = 0.5, COYOTE = 0.14, BUFFER = 0.14;
export function createPhysics() {
  const boxes = [], islands = [], movers = [], bars = []; let time = 0;
  const w = {
    boxes, islands, movers, bars,
    get time() { return time; }, setTime(t) { time = t; w.update(0); },
    addBox(o) { const b = { solid: true, bounce: 0, dx: 0, dy: 0, dz: 0, ...o }; boxes.push(b); return b; },
    removeBox(b) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); },
    addIsland(cx, cz, r, y = 0) { const i = { cx, cz, r, y }; islands.push(i); return i; },
    addBar(o) { const b = { angle: 0, speed: 1.4, len: 8, thick: 0.7, height: 1.4, ...o }; bars.push(b); return b; },
    addMover(box, fn) { box.fn = fn; movers.push(box); return box; },
    /* highest solid surface under (x,z) that is not above y+0.3 (used for blob shadows and spawn checks) */
    groundBelow(x, z, y) {
      let best = -Infinity;
      for (const s of boxes) if (s.solid && x >= s.minx && x <= s.maxx && z >= s.minz && z <= s.maxz && s.maxy <= y + 0.3 && s.maxy > best) best = s.maxy;
      for (const i of islands) if (Math.hypot(x - i.cx, z - i.cz) <= i.r && i.y <= y + 0.3 && i.y > best) best = i.y;
      return best;
    },
    /* advance everything that moves by itself */
    update(dt) {
      time += dt;
      for (const m of movers) {
        const px = (m.minx + m.maxx) / 2, py = m.miny, pz = (m.minz + m.maxz) / 2;
        const p = m.fn(time); const hx = (m.maxx - m.minx) / 2, hz = (m.maxz - m.minz) / 2, hy = m.maxy - m.miny;
        m.dx = p.x - px; m.dy = p.y - py; m.dz = p.z - pz;
        m.minx = p.x - hx; m.maxx = p.x + hx; m.minz = p.z - hz; m.maxz = p.z + hz; m.miny = p.y; m.maxy = p.y + hy;
        if (p.solid !== undefined) m.solid = p.solid;
      }
      for (const b of bars) b.angle += b.speed * dt;
    },
    /* One step for a body {x,y,z (feet), r, h, vx,vy,vz, grounded, on}. Horizontal velocity is set by the caller. */
    move(b, dt, opts = {}) {
      const g = (opts.gravity ?? G) * (b.gscale ?? 1);   /* gscale < 1 = the moon zone */
      if (b.on && b.on.solid !== false && b.on.dx !== undefined) { b.x += b.on.dx; b.y += b.on.dy; b.z += b.on.dz; }
      b.vy -= g * dt; if (b.vy < -40) b.vy = -40;
      b.hit = false;
      /* X then Z, with step-up for small ledges */
      b.x += b.vx * dt; w._push(b, 'x'); b.z += b.vz * dt; w._push(b, 'z');
      /* Y */
      const prev = b.y; b.y += b.vy * dt; b.grounded = false; b.on = null;
      if (b.vy <= 0) {
        let best = -Infinity, bo = null, bounce = 0;
        for (const s of boxes) { if (!s.solid) continue; if (b.x + b.r > s.minx && b.x - b.r < s.maxx && b.z + b.r > s.minz && b.z - b.r < s.maxz) { if (prev >= s.maxy - 0.12 && b.y <= s.maxy && s.maxy > best) { best = s.maxy; bo = s; bounce = s.bounce; } } }
        for (const i of islands) { const d = Math.hypot(b.x - i.cx, b.z - i.cz); if (d <= i.r + 0.15 && prev >= i.y - 0.12 && b.y <= i.y && i.y > best) { best = i.y; bo = i; bounce = 0; } }
        if (bo) { b.y = best; b.vy = 0; b.grounded = true; b.on = bo; if (bounce) { b.vy = bounce; b.grounded = false; b.on = null; b.bounced = true; b.noCut = true; } }
      } else {
        for (const s of boxes) { if (!s.solid || s.noHead) continue; if (b.x + b.r > s.minx && b.x - b.r < s.maxx && b.z + b.r > s.minz && b.z - b.r < s.maxz && prev + b.h <= s.miny + 0.06 && b.y + b.h >= s.miny) { b.y = s.miny - b.h; b.vy = 0; } }
      }
      /* spinning bars knock the body away (never punish: a gentle bounce) */
      for (const bar of bars) {
        const dx = b.x - bar.x, dz = b.z - bar.z, ca = Math.cos(bar.angle), sa = Math.sin(bar.angle);
        const lx = dx * ca + dz * sa, lz = -dx * sa + dz * ca;   /* along / across the bar */
        if (Math.abs(lx) < bar.len / 2 + b.r * .6 && Math.abs(lz) < bar.thick / 2 + b.r * .6 && b.y < bar.y + bar.height && b.y + b.h > bar.y) {
          const sg = lz >= 0 ? 1 : -1; b.vx = -sa * sg * 9; b.vz = ca * sg * 9; b.vy = Math.max(b.vy, 7);
          b.knocked = true; b.hit = true; b.grounded = false; b.on = null; b.bonked = true;
        }
      }
    },
    _push(b, axis) {
      for (const s of boxes) {
        if (!s.solid) continue;
        if (b.y >= s.maxy - 0.001 || b.y + b.h <= s.miny + 0.001) continue;
        if (b.x + b.r > s.minx && b.x - b.r < s.maxx && b.z + b.r > s.minz && b.z - b.r < s.maxz) {
          if (s.maxy - b.y <= STEP_UP && b.vy <= 0.5) { b.y = s.maxy; b.vy = Math.max(b.vy, 0); continue; }
          if (axis === 'x') { b.x = b.vx > 0 ? s.minx - b.r : b.vx < 0 ? s.maxx + b.r : (b.x < (s.minx + s.maxx) / 2 ? s.minx - b.r : s.maxx + b.r); b.vx = 0; }
          else { b.z = b.vz > 0 ? s.minz - b.r : b.vz < 0 ? s.maxz + b.r : (b.z < (s.minz + s.maxz) / 2 ? s.minz - b.r : s.maxz + b.r); b.vz = 0; }
          b.hit = true;
        }
      }
    },
  };
  return w;
}
export function newBody(x = 0, y = 0, z = 0, r = 0.45, h = 1.7) { return { x, y, z, r, h, vx: 0, vy: 0, vz: 0, grounded: false, on: null, coyote: 0, buffer: 0, hit: false }; }
/* Character controller on top of move(): wish is a unit-ish vector in world XZ, speed is WALK or RUN. Returns events {jumped, landed}. */
export function stepCharacter(world, b, dt, wishX, wishZ, speed, jumpPressed, jumpHeld) {
  const wasGrounded = b.grounded, wasVy = b.vy;
  /* launch (cannon): horizontal speed is kept until we land; slip (banana, slide): control is lost for a moment and friction slows us */
  if (b.launch > 0) { b.launch -= dt; if (!b.grounded) b.air = true; else if (b.air) { b.launch = 0; b.air = false; } }
  if (b.slip > 0) { b.slip -= dt; b.vx *= Math.max(0, 1 - 1.1 * dt); b.vz *= Math.max(0, 1 - 1.1 * dt); }
  const locked = b.launch > 0 || b.slip > 0;
  const accel = b.grounded ? 48 : 22, tx = wishX * speed, tz = wishZ * speed, k = Math.min(1, accel * dt);
  if (locked) { /* keep velocity */ } else if (!b.knocked) { b.vx += (tx - b.vx) * k; b.vz += (tz - b.vz) * k; } else { b.vx *= Math.max(0, 1 - 4 * dt); b.vz *= Math.max(0, 1 - 4 * dt); if (Math.hypot(b.vx, b.vz) < 2 || b.grounded) b.knocked = false; }
  if (b.grounded) b.coyote = COYOTE; else b.coyote = Math.max(0, b.coyote - dt);
  if (jumpPressed) b.buffer = BUFFER; else b.buffer = Math.max(0, b.buffer - dt);
  const ev = {};
  if (!locked && b.buffer > 0 && b.coyote > 0) { b.vy = JUMP_V; b.coyote = 0; b.buffer = 0; b.grounded = false; b.on = null; ev.jumped = true; }
  if (b.vy <= 0) b.noCut = false;
  if (jumpPressed && b.buffer > 0 && b.coyote > 0) b.noCut = false;
  if (!jumpHeld && b.vy > 4 && !b.noCut) b.vy -= 55 * dt;   /* short tap = small hop */
  b.bounced = false;
  world.move(b, dt);
  if (b.grounded && !wasGrounded && wasVy < -6) ev.landed = true;
  if (b.bounced) ev.bounced = true;
  return ev;
}
