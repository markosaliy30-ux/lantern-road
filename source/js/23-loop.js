// ---------- Main loop ----------
// If the frame rate sags, draw the world a little softer; sharpen again when there is room.
// Characters keep their exact pixel size throughout.
let slow = 0, quick = 0, ceiling = 1;
function keepSmooth(fps) {
  slow = fps < 44 ? slow + 1 : 0; quick = fps > 57 ? quick + 1 : 0;
  if (slow >= 2 && sharp > .65) { if (sharp < 1) ceiling = sharp; sharp = Math.max(.64, sharp - .12); }
  else if (quick >= 8 && sharp < ceiling) sharp = Math.min(ceiling, sharp + .12);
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
  if (now - since > 1000) {
    $('fps').textContent = Math.round(frames * 1000 / (now - since)) + ' FPS';
    keepSmooth(frames * 1000 / (now - since));
    frames = 0; since = now;
  }
});
showRank();
$('msg').textContent = ''; $('mainmenu').hidden = false; if (roomInLink) showPage('friends');
