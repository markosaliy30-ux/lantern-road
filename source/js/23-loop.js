// ---------- Main loop ----------
// If the frame rate sags, draw the world a little softer; sharpen again when there is room.
// Characters keep their exact pixel size throughout.
// With "Speed first" it aims for the full rate of a 60 Hz screen; with "Sharpness first" it steps in only below 40.
let slow = 0, quick = 0, ceiling = 1, thin = 1;      // thin: share of the grass kept
function keepSmooth(fps) {
  let [low, high, least] = speedFirst ? [55, 58.5, .55] : [40, 57, .64]; if (day.view > .05 || trial.on) return;      // the full view is allowed to cost what it costs
  if (trial.limit < 57) { low = Math.min(low, trial.limit * .9); high = trial.limit * .96; }      // held back from outside: a softer picture would not help
  slow = fps < low ? slow + 1 : 0; quick = fps > high ? quick + 1 : 0;
  if (slow >= 2 && sharp > least + .01) { if (sharp < 1) ceiling = sharp; sharp = Math.max(least, sharp - (fps < low * .75 ? .18 : .1)); }
  else if (slow >= 3 && speedFirst && thin > .55) { thin -= .15; slow = 0; return; }
  else if (quick >= 16 && sharp < ceiling) sharp = Math.min(ceiling, sharp + .1);
  else return;
  slow = quick = 0; makeTargets();
}
// ----- Speed test -----
// First the game as it is, then the same finished picture shown again and again with nothing new drawn. If that is no
// faster, something outside the game (the screen, the browser or the battery) sets the pace.
const trial = { on: false, from: 0, part: 0, count: 0, work: 0, rate: [0, 0], limit: Infinity, last: 0 };
const PART = 2600, SETTLE = 500;
function startTrial() {
  if (trial.on) return;
  Object.assign(trial, { on: true, from: performance.now(), part: 0, count: 0, work: 0, last: 0 }); setRow('speedtest', 'Testing…'); $('speedsays').hidden = false; $('speedsays').textContent = 'Five seconds. Keep this page in front.';
}
function stepTrial(now, worked) {
  if (!trial.on) return;
  if (document.hidden || (trial.last && now - trial.last > 1200)) { trial.on = false; setRow('speedtest', 'Start'); $('speedsays').textContent = 'The test was interrupted. Keep this page in front and try again.'; return; }
  trial.last = now; const t = now - trial.from; if (t < SETTLE) return;
  if (!trial.count) trial.first = now; trial.count++; trial.work += worked;
  if (t < PART) return;
  trial.rate[trial.part] = (trial.count - 1) * 1000 / Math.max(1, now - trial.first); if (!trial.part) trial.each = trial.work / trial.count;
  if (trial.part === 0) return Object.assign(trial, { part: 1, from: now, count: 0 });
  trial.on = false; const [name, words] = verdict(...trial.rate, trial.each); setRow('speedtest', name); $('speedsays').textContent = words;
}
const chipless = () => { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|basic render|software/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return false; } };
function verdict(game, bare, each) {                   // frames a second with the game, with nothing drawn, and the game's own work in ms
  const g = Math.round(game), b = Math.round(bare), row = g + ' FPS'; trial.limit = Infinity;
  if (g >= 57) return [row, `All is well: ${g} frames a second.` + (b > g * 1.2 ? ` Your screen could show ${b}; a lower Quality would get closer to that.` : ' That is as fast as your screen goes.')];
  if (chipless()) return [row, `Your browser is not using the graphics chip, so the drawing is slow (${g} frames a second). Turn on graphics acceleration in the browser's System settings, then restart it.`];
  if (g >= b * .85) {
    if (each > 700 / b) return [row, `The computer's processor is the limit (${g} frames a second). Close other programs and browser tabs, and plug the laptop in.`];
    trial.limit = b; if (sharp < 1 || thin < 1) { sharp = ceiling = thin = 1; makeTargets(); }
    return [row, `Your browser, screen or battery is holding the game at ${b} frames a second, even with nothing to draw. Plug the laptop in, turn off Energy Saver in the browser's Performance settings and battery saver on the computer, and check that the screen is set to 60 Hz.`];
  }
  return [row, `The drawing is the limit: ${g} frames a second now, ${b} with nothing to draw. ` + (quality > 0 ? `Set Quality to ${QUALITY[quality - 1].name}` + (speedFirst ? ', or make the window smaller.' : ' and "When it runs slowly" to Speed first.') : 'Make the browser window smaller and close other tabs and programs.')];
}
$('speedtest').onclick = startTrial;
// ----- Frame limit -----
// At most 60 frames a second unless the player lifts it. A 60 Hz screen is never held back: leaving out one of its
// frames would halve the rate for a moment. The speed test always runs free.
const LIMITS = [60, 0], pace = { limit: SAVE.limit === 0 ? 0 : 60, due: 0, was: 0, beat: 16.7 };
const showLimit = () => setRow('limit', pace.limit ? pace.limit + ' FPS' : 'None');
$('limit').onclick = () => { pace.limit = LIMITS[(LIMITS.indexOf(pace.limit) + 1) % LIMITS.length]; save('limit', pace.limit); showLimit(); }; showLimit();
function tooSoon(now) {                                // the screen asks for a picture: is it too early for the next one?
  const gap = now - pace.was; pace.was = now; if (gap > 0 && gap < 100) pace.beat += (gap - pace.beat) * .1;
  if (!pace.limit || trial.on || pace.beat > 15.2) { pace.due = now; return false; }
  if (now < pace.due - 1) return true;
  pace.due = Math.max(pace.due + 1000 / pace.limit, now); return false;
}
let last = performance.now(), frames = 0, since = last;
renderer.setAnimationLoop(now => {
  if (tooSoon(now)) return;
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000));
  last = now; const began = performance.now();
  if (vision.on) watchVision(dt);
  if ((menu !== 'pause' || net.on) && (!vision.on || net.on)) update(tempo(dt), now / 1000);     // alone, the world waits while the menu is open
  updateAudio();
  if (trial.on && trial.part) { renderer.setRenderTarget(null); renderer.render(screenScene, screenCamera); } else draw();      // the test's second half shows the last picture again
  stepTrial(now, performance.now() - began);
  frames++;
  if (now - since > 700) {
    $('fps').textContent = Math.round(frames * 1000 / (now - since)) + ' FPS';
    keepSmooth(frames * 1000 / (now - since));
    frames = 0; since = now;
  }
});
showRank();
$('msg').textContent = ''; $('mainmenu').hidden = false; if (roomInLink) showPage('friends');
