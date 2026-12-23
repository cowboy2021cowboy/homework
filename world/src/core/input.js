/* One input layer for keyboard, touch joystick, on-screen buttons and camera drag. Games read intent(); nothing else touches DOM events. */
export function createInput(root = document) {
  const keys = new Set(), st = { mx: 0, my: 0, jumpDown: false, jumpHeld: false, run: false, act: false, drag: { dx: 0, dy: 0 }, any: false, pressed: new Set() };
  const $ = s => root.querySelector(s);
  const down = e => { if (e.repeat) return; keys.add(e.code); st.any = true; st.pressed.add(e.code); if (e.code === 'Space') { st.jumpDown = true; e.preventDefault(); } if (e.code.startsWith('Arrow')) e.preventDefault(); };
  const up = e => keys.delete(e.code);
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', () => keys.clear());
  /* joystick */
  const joy = $('#joy'), knob = joy && joy.querySelector('i'); let jid = null, jx = 0, jy = 0;
  const jset = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2; let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } jx = dx; jy = dy; if (knob) knob.style.transform = `translate(${dx * R * .6}px,${dy * R * .6}px)`; };
  if (joy) {
    joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(e.pointerId); jset(e); st.any = true; e.preventDefault(); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jset(e); });
    const end = e => { if (e.pointerId === jid) { jid = null; jx = jy = 0; if (knob) knob.style.transform = ''; } };
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end); joy.addEventListener('lostpointercapture', end);
  }
  /* buttons */
  const held = { jump: false }; let runToggle = false;
  root.querySelectorAll('[data-act]').forEach(b => {
    const a = b.dataset.act;
    b.addEventListener('pointerdown', e => { e.preventDefault(); st.any = true; if (a === 'jump') { st.jumpDown = true; held.jump = true; } else if (a === 'run') { runToggle = !runToggle; b.classList.toggle('on', runToggle); } else st.pressed.add('act:' + a); });
    const end = () => { if (a === 'jump') held.jump = false; };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('pointerleave', end);
  });
  /* camera drag: any pointer on the canvas */
  const cv = $('#world'); let cid = null, lx = 0, ly = 0;
  cv.addEventListener('pointerdown', e => { if (cid !== null) return; cid = e.pointerId; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); st.any = true; });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== cid) return; st.drag.dx += e.clientX - lx; st.drag.dy += e.clientY - ly; lx = e.clientX; ly = e.clientY; });
  const cend = e => { if (e.pointerId === cid) cid = null; }; cv.addEventListener('pointerup', cend); cv.addEventListener('pointercancel', cend);
  addEventListener('gesturestart', e => e.preventDefault()); addEventListener('contextmenu', e => e.preventDefault());
  return {
    st,
    /* returns the current intent; one-shot flags are consumed here */
    read() {
      let kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), ky = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      let mx = kx + (Math.abs(jx) > .12 ? jx : 0), my = ky + (Math.abs(jy) > .12 ? jy : 0); const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
      const mag = Math.hypot(mx, my), analog = jid !== null || Math.abs(jx) + Math.abs(jy) > 0;
      const r = { mx, my, mag, run: runToggle || keys.has('ShiftLeft') || keys.has('ShiftRight'), jumpPressed: st.jumpDown, jumpHeld: keys.has('Space') || held.jump, act: st.pressed.has('KeyE') || st.pressed.has('act:act'), pressed: new Set(st.pressed), drag: { dx: st.drag.dx, dy: st.drag.dy } };
      st.jumpDown = false; st.pressed.clear(); st.drag.dx = st.drag.dy = 0; return r;
    },
    setRun(v) { runToggle = v; }, any: () => st.any,
  };
}
