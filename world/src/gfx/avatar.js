/* Panda avatar with a small procedural animation state machine: idle, walk, run, jump, fall, wave, dance, sit.
   Limb angles are eased toward the pose of the current state, so every change of state blends instead of snapping. */
const HATS = ['none', 'crown', 'cap', 'flower', 'party'];
export const OUTFITS = ['#e5484d', '#3b82f6', '#ffd166', '#7ac36a', '#b07cf0', '#ff8fb8'];
export { HATS };
export function createAvatar(kit, o = {}) {
  const fur = o.fur || '#fffaf0', dark = o.dark || '#2b2b33', root = kit.node('avatar'), body = kit.node('body', root, 0, 0.62, 0);
  const torso = kit.ball(1.0, fur, body, 0, 0.0, 0, 1, 1.12, .92);
  kit.ball(.62, '#ffffff', body, 0, -.05, .36, 1, 1, .5);
  const scarf = kit.torus(.78, .2, OUTFITS[o.outfit || 0], body, 0, .55, 0); scarf.rotation.x = Math.PI / 2 - .12;
  const head = kit.node('head', body, 0, 1.0, 0);
  kit.ball(1.05, fur, head, 0, 0, 0, 1.08, 1, 1);
  for (const sx of [-1, 1]) {
    kit.ball(.42, dark, head, sx * .45, .48, -.02);
    kit.ball(.34, dark, head, sx * .27, .0, .45, 1, 1.25, .5);
    kit.ball(.2, '#ffffff', head, sx * .26, .03, .6, 1, 1, .6);
    kit.ball(.1, dark, head, sx * .26, .03, .67, 1, 1, .6);
  }
  for (const sx of [-1, 1]) { kit.ball(.2, '#ff9aa8', head, sx * .42, -.22, .42, 1, .7, .4, { glow: .3 }); kit.ball(.045, '#ffffff', head, sx * .22, .1, .7, 1, 1, .6, { glow: .9 }); }
  kit.ball(.2, dark, head, 0, -.12, .52, 1.2, .8, .8);
  const mouth = kit.ball(.14, '#ff8a8a', head, 0, -.28, .5, 1.4, .5, .5);
  const hatNode = kit.node('hat', head, 0, .5, 0);
  const arm = (sx) => { const p = kit.node('arm', body, sx * .56, .38, 0), a = kit.capsule(.16, .62, dark, p, 0, -.3, 0); return p; };
  const leg = (sx) => { const p = kit.node('leg', body, sx * .26, -.42, 0); kit.capsule(.2, .5, dark, p, 0, -.18, 0); return p; };
  const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1);
  kit.ball(.45, dark, body, 0, -.1, -.5, 1, 1, 1).scaling.set(.5, .5, .5);   /* tail */
  const shadow = kit.disc(.6, '#000000', null, 0, .03, 0, { alpha: .22, noShadow: true }); shadow.parent = null;
  const av = { root, shadow, state: 'idle', phase: 0, t: 0, hat: 'none', hidden: false };
  const cur = { aL: 0, aR: 0, lL: 0, lR: 0, bob: 0, lean: 0, spin: 0, armZ: 0, bodyY: 0.62, roll: 0 };
  av.setOutfit = i => { scarf.material = kit.mat(OUTFITS[((i % 6) + 6) % 6]); av.outfit = i; };
  av.setHat = h => {
    for (const c of hatNode.getChildren()) c.dispose(); av.hat = h;
    if (h === 'crown') { kit.cyl(.8, .6, .3, '#ffd166', hatNode, 0, .05, 0, 8); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; kit.ball(.14, '#ff5d73', hatNode, Math.cos(a) * .36, .28, Math.sin(a) * .36); } }
    if (h === 'cap') { kit.ball(.95, '#3b82f6', hatNode, 0, -.05, 0, 1, .55, 1); kit.box(.7, .06, .5, '#2563eb', hatNode, 0, -.12, .6); }
    if (h === 'flower') { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; kit.ball(.22, '#ff8fb8', hatNode, Math.cos(a) * .22, .05, Math.sin(a) * .22); } kit.ball(.2, '#ffd166', hatNode, 0, .06, 0); }
    if (h === 'party') { kit.cyl(0, .5, .8, '#b07cf0', hatNode, 0, .3, 0, 10); kit.ball(.14, '#ffd166', hatNode, 0, .72, 0); }
  };
  av.setOutfit(o.outfit || 0); av.setHat(o.hat || 'none');
  const k = (a, b, f) => a + (b - a) * f;
  /* state: 'idle'|'walk'|'run'|'jump'|'fall'|'wave'|'dance'|'sit'|'eat'; speed in m/s */
  av.update = (dt, state, speed = 0) => {
    av.state = state; av.t += dt; const f = Math.min(1, dt * 14);
    let aL = 0, aR = 0, lL = 0, lR = 0, bob = 0, lean = 0, spin = 0, armZ = 0, bodyY = .62, roll = 0;
    const idle = Math.sin(av.t * 2.2);
    if (state === 'walk' || state === 'run') { av.phase += dt * (state === 'run' ? 13 : 9.5); const s = Math.sin(av.phase), amp = state === 'run' ? 1.0 : .7; lL = s * amp; lR = -s * amp; aL = -s * amp * .9; aR = s * amp * .9; bob = Math.abs(Math.cos(av.phase)) * .09; lean = state === 'run' ? .22 : .08; }
    else if (state === 'jump') { aL = aR = -2.6; lL = .5; lR = -.4; armZ = .5; lean = .0; bob = .05; }
    else if (state === 'fall') { aL = aR = -1.2; armZ = 1.0; lL = .3; lR = -.3; lean = .1; }
    else if (state === 'wave') { aR = -2.7 + Math.sin(av.t * 11) * .35; aL = .08 * idle; bob = idle * .015; }
    else if (state === 'dance') { const s = Math.sin(av.t * 8); aL = -2.4 + s * .6; aR = -2.4 - s * .6; lL = s * .5; lR = -s * .5; bob = Math.abs(s) * .12; spin = av.t * 2.4; roll = Math.sin(av.t * 4) * .15; }
    else if (state === 'eat') { const m = Math.sin(av.t * 18); aL = -2.15 + m * .14; aR = -2.15 - m * .14; armZ = .3; bob = Math.abs(m) * .035; lean = .06; }
    else if (state === 'sit') { aL = aR = -1.35; lL = lR = -1.35; bodyY = .5; }
    else { aL = .06 * idle; aR = -.06 * idle; bob = idle * .014; }
    cur.aL = k(cur.aL, aL, f); cur.aR = k(cur.aR, aR, f); cur.lL = k(cur.lL, lL, f); cur.lR = k(cur.lR, lR, f); cur.bob = k(cur.bob, bob, f); cur.lean = k(cur.lean, lean, f); cur.armZ = k(cur.armZ, armZ, f); cur.bodyY = k(cur.bodyY, bodyY, f); cur.roll = k(cur.roll, roll, f);
    armL.rotation.x = cur.aL; armR.rotation.x = cur.aR; armL.rotation.z = -cur.armZ; armR.rotation.z = cur.armZ; legL.rotation.x = cur.lL; legR.rotation.x = cur.lR;
    body.position.y = cur.bodyY + cur.bob; body.rotation.x = cur.lean; body.rotation.z = cur.roll; body.rotation.y = state === 'dance' ? spin : k(body.rotation.y, 0, f);
    head.rotation.x = -cur.lean * .6; mouth.scaling.y = state === 'jump' || state === 'dance' ? .9 : .5;
  };
  av.place = (x, y, z, yaw, gy = y) => { root.position.set(x, y, z); root.rotation.y = yaw; const hgt = Math.max(0, y - gy), sc = Math.max(.4, 1 - hgt * .08); shadow.position.set(x, gy + 0.03, z); shadow.scaling.set(sc, sc, sc); shadow.setEnabled(!av.noBlob && !av.hidden && gy > -50); };
  av.setVisible = v => { av.hidden = !v; root.setEnabled(v); shadow.setEnabled(v); };
  return av;
}
