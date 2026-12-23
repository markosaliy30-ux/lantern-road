// ---------- Main loop ----------
// If the frame rate sags, draw the world a little softer; sharpen again when there is room.
// Characters keep their exact pixel size throughout.
// With "Speed first" it aims for the full rate of a 60 Hz screen; with "Sharpness first" it steps in only below 40.
let slow = 0, quick = 0, ceiling = 1, thin = 1;      // thin: share of the grass kept
function keepSmooth(fps) {
  const [low, high, least] = speedFirst ? [55, 58.5, .55] : [40, 57, .64]; if (day.view > .05) return;      // the full view is allowed to cost what it costs
  slow = fps < low ? slow + 1 : 0; quick = fps > high ? quick + 1 : 0;
  if (slow >= 2 && sharp > least + .01) { if (sharp < 1) ceiling = sharp; sharp = Math.max(least, sharp - (fps < low * .75 ? .18 : .1)); }
  else if (slow >= 3 && speedFirst && thin > .55) { thin -= .15; slow = 0; return; }
  else if (quick >= 16 && sharp < ceiling) sharp = Math.min(ceiling, sharp + .1);
  else return;
  slow = quick = 0; makeTargets();
}
let last = performance.now(), frames = 0, since = last;
renderer.setAnimationLoop(now => {
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000));
  last = now;
  if (menu !== 'pause' || net.on) update(dt, now / 1000);     // alone, the world waits while the menu is open
  updateAudio();
  draw();
  frames++;
  if (now - since > 700) {
    $('fps').textContent = Math.round(frames * 1000 / (now - since)) + ' FPS';
    keepSmooth(frames * 1000 / (now - since));
    frames = 0; since = now;
  }
});
showRank();
$('msg').textContent = ''; $('mainmenu').hidden = false; if (roomInLink) showPage('friends');
