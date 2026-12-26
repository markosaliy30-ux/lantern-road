// ---------- The frame loop ----------
function update(dt, time) { wind.value = time; game.time = time; for (const [, fn] of steps) fn(dt, time); }
// Speed first: the world is drawn a little less sharp when frames take too long.
const pace = { avg: 16, wait: 3 };
function keepSmooth(ms) { pace.avg += (Math.min(ms, 80) - pace.avg) * .04; if ((pace.wait -= ms / 1000) > 0) return; const s = pace.avg > 19.5 && sharp > .5 ? sharp - .1 : pace.avg < 17.2 && sharp < 1 ? sharp + .05 : sharp; if (s !== sharp) { sharp = Math.min(1, s); makeTargets(); } pace.wait = 1.5; }
resize(); warmUp(); let last = 0; $('loading').hidden = true; emit('ready');
renderer.setAnimationLoop(now => {
  const ms = now - last; last = now; const dt = Math.min(ms / 1000, .05); if (dt <= 0) return;
  update(dt, wind.value + dt); draw(); keepSmooth(ms);
});
