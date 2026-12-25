// ---------- Thornwick and Fairhollow, frame by frame ----------
// Which shape of each quarter is shown (whole or simple), the lamps and smoke, and the few things that move. Nothing is done far away.
// STEADS.lively: { x, z, far, show(on), move(dt, time) }: things that move, only while the player is near.
EACH.push((dt, time) => {
  const eye = camera.position, end = scene.fog.far, out = !mine.cave && !vale.shown && !doomsday.ruined && !mine.tower, wide = day.view > .02 && !doomsday.ruined;
  for (const [, m, ball, whole = STEADS.whole] of STEADS) { const d = Math.hypot(ball.center.x - eye.x, ball.center.z - eye.z) - ball.radius; m.visible = (out || wide) && d >= Math.min(whole, end * .96) && d < end * 1.03 + day.view * 900; }
  for (const l of STEADS.lamps) {
    const d = Math.hypot(l.mid.x - eye.x, l.mid.z - eye.z); l.flames.visible = l.pools.visible = out && d < 130; l.glow.visible = out && d < (day.dark > .2 ? end * 1.1 : 110);
    if (l.glow.visible) l.glow.material.opacity = lanterns.halo.material.opacity * (d > 110 ? (1 - smooth(d, end * .7, end * 1.1)) * smooth(day.dark, .2, .6) : 1);
  }
  for (const s of STEADS.smoke) { const c = s.geometry.boundingSphere.center; s.visible = out && Math.hypot(c.x - eye.x, c.z - eye.z) < 260; }
  for (const l of STEADS.lively) { const on = out && Math.hypot(l.x - eye.x, l.z - eye.z) < l.far; if (on !== l.on) { l.on = on; l.show(on); } if (on) l.move(dt, time); }
});
// The basket on the first deck in Fairhollow: one apple for each visit.
const applesUp = { had: false };
USES.push([() => { const [x, z] = FAIR.decks[0], up = (mine.base || 0) > 4 && !doomsday.ruined && Math.hypot(mine.x - FAIR.x - x, mine.z - FAIR.z - z) < 3.6; if (!up) applesUp.had = false; return up && !applesUp.had && mine.y === 0 ? 'Take an apple' : ''; }, () => { applesUp.had = true; bag.apple = Math.min(9999, bag.apple + 1); keepBag(); play('cloth', .3, 1.2); tell('An apple, still cool from the shade'); }]);
