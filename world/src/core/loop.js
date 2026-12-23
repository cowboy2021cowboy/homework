/* Fixed-timestep loop: physics always advances in 1/60 s steps, rendering happens once per frame (slow devices drop frames, not accuracy). */
export function createLoop(step, render, hz = 60, pre = null) {
  const dt = 1 / hz; let acc = 0, last = 0, run = false, raf = 0;
  function frame(t) {
    if (!run) return; raf = requestAnimationFrame(frame);
    let d = (t - last) / 1000; last = t; if (d > 0.25) d = 0.25; if (document.hidden) d = 0;
    if (pre) pre(d); acc += d; let n = 0; while (acc >= dt && n < 5) { step(dt); acc -= dt; n++; } if (n === 5) acc = 0;
    render(acc / dt, d);
  }
  return { dt, start() { if (run) return; run = true; last = performance.now(); raf = requestAnimationFrame(frame); }, stop() { run = false; cancelAnimationFrame(raf); } };
}
