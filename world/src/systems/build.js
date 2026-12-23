/* Block building on a 12x12 pad: place in front of the avatar, stack up to 8 high, rotate roofs, remove top block, undo. Blocks are real colliders (can be climbed). */
import { KINDS } from '../core/save.js';
export const BLOCK_COLORS = { wood: '#c68b59', brick: '#d9695f', glass: '#9bd7f0', roof: '#4a6fa5', star: '#ffd24a' };
export const BLOCK_NAMES = { wood: '木头', brick: '砖块', glass: '玻璃', roof: '屋顶', star: '星星' };
export function createBuild(kit, phys, pad, state) {
  const blocks = [], history = [], MAX = 200, HEIGHT = 8;
  const ghost = kit.box(.96, .96, .96, '#7ac36a', null, 0, -50, 0, { alpha: .5, glow: .6 }); ghost.isPickable = false;
  const mk = (k, x, y, z, r) => {
    let m; if (k === 'roof') { m = kit.prism(1, .9, 1, BLOCK_COLORS.roof, null, x, y - .5, z); m.rotation.y = r * Math.PI / 2; } else if (k === 'star') { m = kit.box(.9, .9, .9, BLOCK_COLORS.star, null, x, y, z, { glow: .7 }); m.rotation.y = r * Math.PI / 2; } else m = kit.box(1, 1, 1, BLOCK_COLORS[k], null, x, y, z, k === 'glass' ? { alpha: .55 } : undefined);
    const b = phys.addBox({ minx: x - .5, maxx: x + .5, miny: y - .5, maxy: y + .5, minz: z - .5, maxz: z + .5 }); return { k, x, y, z, r, m, b };
  };
  const sys = {
    blocks, kind: 'wood', rot: 0, on: false, target: null,
    count: () => blocks.length,
    stack(cx, cz) { let n = 0; for (const b of blocks) if (b.x === cx && b.z === cz) n++; return n; },
    cellFor(x, z, yaw) { const fx = x + Math.sin(yaw) * 1.9, fz = z + Math.cos(yaw) * 1.9, cx = Math.floor(fx) + .5, cz = Math.floor(fz) + .5; return { cx, cz }; },
    valid(c) { return c.cx > pad.x0 && c.cx < pad.x1 && c.cz > pad.z0 && c.cz < pad.z1; },
    update(on, px, pz, yaw) {
      sys.on = on; if (!on) { ghost.position.y = -50; sys.target = null; return; }
      const c = sys.cellFor(px, pz, yaw), n = sys.stack(c.cx, c.cz), ok = sys.valid(c) && n < HEIGHT && blocks.length < MAX; sys.target = { ...c, n, ok };
      ghost.position.set(c.cx, n + .5, c.cz); ghost.material = kit.mat(ok ? '#7ac36a' : '#ff6b6b', { alpha: .5, glow: .6 });
    },
    place() { const t = sys.target; if (!sys.on || !t || !t.ok) return false; const b = mk(sys.kind, t.cx, t.n + .5, t.cz, sys.rot); blocks.push(b); history.push(b); return true; },
    remove() { const t = sys.target; if (!sys.on || !t || t.n === 0) return false; for (let i = blocks.length - 1; i >= 0; i--) { const b = blocks[i]; if (b.x === t.cx && b.z === t.cz && b.y === t.n - .5) { sys._kill(b); return true; } } return false; },
    undo() { while (history.length) { const b = history.pop(); if (blocks.includes(b)) { sys._kill(b); return true; } } return false; },
    _kill(b) { const i = blocks.indexOf(b); if (i >= 0) blocks.splice(i, 1); const h = history.indexOf(b); if (h >= 0) history.splice(h, 1); b.m.dispose(); phys.removeBox(b.b); },
    clearAll() { while (blocks.length) sys._kill(blocks[0]); },
    serialize() { return blocks.map(b => ({ k: b.k, x: b.x, y: b.y, z: b.z, r: b.r })); },
    restore(list) { sys.clearAll(); for (const o of list || []) { if (!KINDS.includes(o.k)) continue; blocks.push(mk(o.k, o.x, o.y, o.z, o.r)); } },
    /* collider-safety: blocks cannot trap the player, so the avatar may always walk off them or press "home" */
  };
  return sys;
}
