// ---------- The camera: behind the shoulder, never in a wall, with both fighters in the picture ----------
const cam = { p: V(0, 3, 0), l: V(0, 1, 0), fov: 55, side: .5, k: 1 }, _c = V(0, 0, 0), _d = V(0, 0, 0), _e = V(0, 0, 0);
function clearTo(from, to, r = .28) {                  // how far one can go from here to there before something is in the way (0..1)
  const n = Math.ceil(from.distanceTo(to) / .14); for (let i = 1; i <= n; i++) { const k = i / n, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, z = from.z + (to.z - from.z) * k; if (solidAt(x, y, z) || solidAt(x + r, y, z) || solidAt(x - r, y, z) || solidAt(x, y, z + r) || solidAt(x, y, z - r)) return Math.max(.06, (i - 1) / n); } return 1;
}
function updateCamera(dt) {
  const p = me(); if (!p) return; const e = r => 1 - Math.exp(-dt * r);
  if (film.on && film.shot) film.shot(dt);
  else {
    const seen = p.dead && game.stage === 'fight' ? alive()[0] || p : p, locked = seen === p && p.locked && king.awake && !p.dead, watch = seen !== p, dx = king.x - seen.x, dz = king.z - seen.z, d = Math.hypot(dx, dz) || 1; view.free -= dt;
    view.off = 0; if (locked || watch && king.awake) { const near = smooth(6 - d, 0, 5); view.yaw += angleTo(view.yaw, Math.atan2(dx, dz) + (view.off = .16 + near * .3)) * e(watch ? 3 : 7); view.pitch += ((.1 + near * .12) - view.pitch) * e(3); }
    const tight = game.stage === 'town' ? below(seen) || !!houseAt(seen.x - TOWN.x, seen.z) : seen.z > 14, dist = p.dead && !watch ? 3.4 : tight ? 2.9 : locked ? 3.15 + smooth(6 - d, 0, 5) * .75 : 3.7, s = Math.sin(view.yaw), c = Math.cos(view.yaw), cp = Math.cos(view.pitch), low = seen.move === 'roll' ? .25 : 0;
    cam.l.lerp(_c.set(seen.x, 0, seen.z), view.snap ? 1 : e(16)); cam.y = (cam.y ?? 1.55) + (1.6 - low + (p.dead && !watch ? -.6 : 0) - (cam.y ?? 1.55)) * e(6); cam.side += ((tight ? .3 : locked ? .7 : .55) - cam.side) * e(4);
    _c.set(cam.l.x, cam.y, cam.l.z); _d.set(_c.x - c * cam.side, _c.y, _c.z + s * cam.side); _d.lerpVectors(_c, _d, clearTo(_c, _d, .2)); _e.set(_d.x - s * cp * dist, _d.y + Math.sin(view.pitch) * dist + .1, _d.z - c * cp * dist);
    const k = clearTo(_d, _e); cam.k = view.snap || k < cam.k ? k : cam.k + (k - cam.k) * e(4); cam.p.lerpVectors(_d, _e, cam.k); view.snap = false;
    camera.position.copy(cam.p); _e.set(_d.x + s * cp * 6, _d.y - Math.sin(view.pitch) * 6 + (locked ? smooth(5 - d, 0, 3.5) * .55 : 0), _d.z + c * cp * 6); camera.lookAt(_e); cam.fov += ((p.run > .5 ? 60 : 55) - cam.fov) * e(3);
  }
  if (Math.abs(camera.fov - cam.fov) > .02) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  kickX *= Math.exp(-dt * 11); kickY *= Math.exp(-dt * 11); const q = trauma * trauma * .035, t = game.time * 31; camera.rotateX(kickY + q * Math.sin(t * 1.3)); camera.rotateY(kickX + q * Math.sin(t * 1.7 + 2)); camera.rotateZ(q * .8 * Math.sin(t * 1.1 + 4));
}
everyFrame(50, dt => { if (game.stage === 'title') return; updateCamera(still() ? 0 : dt); });
