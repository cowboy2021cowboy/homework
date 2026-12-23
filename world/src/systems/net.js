/* Friends. Today: LocalNet, two friendly bots that wander the plaza and wave (no network, no chat, no personal data).
   The interface is what a later family-private online room would implement: friends() returns [{id,name,x,y,z,yaw,state,outfit,hat}], update(dt,me) pushes my own state.
   A real room needs a backend + parent approval and is NOT part of this version. */
export const PHRASES = [['你好', 'nǐ hǎo'], ['你好呀', 'nǐ hǎo ya'], ['欢迎', 'huān yíng'], ['加油', 'jiā yóu'], ['谢谢', 'xiè xie']];
export function createLocalNet(bounds = { r: 26 }) {
  const bots = [{ id: 'bot1', name: '小红', x: 6, z: -4, yaw: 0, tx: 8, tz: 4, wait: 0, outfit: 0, hat: 'cap', state: 'idle', wave: 0 }, { id: 'bot2', name: '小蓝', x: -6, z: 8, yaw: 0, tx: -3, tz: 12, wait: 1, outfit: 1, hat: 'flower', state: 'idle', wave: 0 }];
  const pick = b => { const a = Math.random() * 6.283, r = 6 + Math.random() * 16; b.tx = Math.cos(a) * r; b.tz = Math.sin(a) * r; if (Math.hypot(b.tx + 15, b.tz) < 8) { b.tx = 8; b.tz = 8; } if (Math.abs(b.tx) < 7 && b.tz < -8 && b.tz > -22) { b.tz = 8; } };
  return {
    kind: 'local',
    friends: () => bots,
    update(dt, me) {
      for (const b of bots) {
        const dx = me.x - b.x, dz = me.z - b.z, dm = Math.hypot(dx, dz);
        if (dm < 4.5 && b.wave <= 0 && b.wait <= 0) { b.wave = 2.4; b.yaw = Math.atan2(dx, dz); b.state = 'wave'; b.say = PHRASES[Math.random() * PHRASES.length | 0]; b.sayNew = true; }
        if (b.wave > 0) { b.wave -= dt; if (b.wave <= 0) { b.state = 'idle'; b.say = null; b.wait = 5 + Math.random() * 4; } continue; }
        if (b.wait > 0) { b.wait -= dt; b.state = 'idle'; if (b.wait <= 0) pick(b); continue; }
        const ex = b.tx - b.x, ez = b.tz - b.z, ed = Math.hypot(ex, ez);
        if (ed < .6) { b.wait = 2 + Math.random() * 3; b.state = 'idle'; continue; }
        b.x += ex / ed * 3.2 * dt; b.z += ez / ed * 3.2 * dt; b.yaw = Math.atan2(ex, ez); b.state = 'walk';
      }
    },
  };
}
