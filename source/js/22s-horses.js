// ---------- Horses: riding them, calling them, and sharing them with friends ----------
// The list of horses is the same on every screen. The host says who sits on which and where the others stand (h.rider, h.state);
// the rider moves their own horse, as they move themselves. You cannot fight from the saddle: get off for that.
const POSTED = 0, LEFT = 1, COMING = 2, horses = HORSEPLACES.map(([x, z, heading, coat, name, place], i) => ({ i, home: [x, z, heading], x, z, heading, coat, name, place, state: POSTED, rider: null, alone: 0, seen: -9, o: { nod: (i * .37) % 1 } }));
// At grass in the paddock, for the eye only: a foal keeps by its mother. Two more look out of their stalls.
[['bay', 226, 26, 1], ['grey', 223, 20, 1], ['chestnut', 229, 18, 1], ['chestnut', 228, 19.4, .62]].forEach(([coat, x, z, size]) => horses.push({ i: -1, wild: true, home: [x, z, 0], x, z, heading: x * 3, coat, size, state: POSTED, rider: null, wait: x % 5, seen: -9, o: { nod: (x * .37) % 1 } }));
[[1, 'black'], [5, 'honey']].forEach(([k, coat]) => horses.push({ i: -1, wild: true, stall: true, home: [...STALLS_AT[k], Math.PI], x: STALLS_AT[k][0], z: STALLS_AT[k][1], heading: Math.PI, coat, state: POSTED, rider: null, seen: -9, o: { nod: k * .13 } }));
const ride = { v: 0, turn: 0, k: 0, back: 1, last: null, asked: 0, letGo: 0, slow: false, yaw: 0, looked: -9, x: 0, z: 0, stuck: 0, told: false };
const horseSign = signpost(3.75, -11.4, 0, 'Horses', 0); scene.add(horseSign); solids.push([3.75, -11.4, .15]);

// ----- Where a horse can go -----
const horseGround = (x, z) => x > -296 && !(z < ARENA.near + 4 && Math.abs(x) < ARENA.half + 1) && !(x < -80 && groundAt(x, z) > .25) && !(x < MERE.x1 && z > MERE.z0 && lakeGap(x, z) < .6);
const horseClear = (x, z, r = .5) => horseGround(x, z) && !pondAt(x, z, r) && !solidsNear(x, z).some(s => !s.low && Math.hypot(x - s[0], z - s[1]) < s[2] + r) && !blocksAt(x, z).some(b => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) && !(x > 400 && oakStone(x, .5, z)) && inLand(x, z, r);      // hook: oakhaven (oakStone)
const lowAhead = (x, z) => solidsNear(x, z).some(s => s.low && Math.hypot(x - s[0], z - s[1]) < s[2] + .35);
// The horse is kept out of things at three places along its body, so that its head and its tail do not go through walls.
function horseBumps(a) {
  const s = Math.sin(a.heading), c = Math.cos(a.heading);
  for (const [k, r] of [[.95, .32], [0, .4], [-.7, .34]]) {
    let x = a.x + s * k, z = a.z + c * k; const x0 = x, z0 = z;
    for (const q of solidsNear(x, z)) { if (q.low && a.y > .35) continue; const d = Math.hypot(x - q[0], z - q[1]), min = q[2] + r; if (d < min && d > .001) { x = q[0] + (x - q[0]) / d * min; z = q[1] + (z - q[1]) / d * min; } }
    for (const b of blocksAt(x, z)) { const l = x - b.x0 + r, e = b.x1 + r - x, n = z - b.z0 + r, f = b.z1 + r - z, m = Math.min(l, e, n, f); if (m <= 0) continue; if (m === l) x -= l; else if (m === e) x += e; else if (m === n) z -= n; else z += f; }
    if (portcullis.y < 2.6 && Math.abs(x) < 3 && Math.abs(z - ARENA.gate) < .6) z = ARENA.gate + (z < ARENA.gate ? -.6 : .6);
    const pond = pondAt(x, z, r); if (pond) { const q = Math.atan2(z - pond.z, x - pond.x), w = rim(pond, q) + r; x = pond.x + Math.cos(q) * w; z = pond.z + Math.sin(q) * w; }
    if (x > 400) { const o = { x, z, y: 0, base: 0 }; oakWall(o); x = o.x; z = o.z; }      // hook: oakhaven
    a.x += x - x0; a.z += z - z0;
  }
  [a.x, a.z] = keepOnLand(a.x, a.z, .8);
}

// ----- Getting on and off -----
const noRiding = () => mine.house || mine.tower || mine.cave || mine.dive || mine.swim || mine.fall || mine.fly || mine.might || mine.down > 0 || (mine.size || 1) !== 1 || seat || hideGame.phase > 0 || doomsday.ruined || freeze.on || cheat.dance > 0 || cheat.own.fly || laden(mine) || mine.x < -298;
const horseNear = () => { let best = null, near = 1.9; if (mine.y > 0 || mine.mount || noRiding()) return null; for (const h of horses) { if (h.wild || h.rider) continue; const d = Math.hypot(h.x - mine.x, h.z - mine.z); if (d < near) { near = d; best = h; } } return best; };
function seatRider(h, a) {                            // a: who sits on it from now on, or null
  const was = h.rider; if (was === a) return; if (was) { was.mount = null; was.unseat = { t: 0, x: h.x, z: h.z, y: .62 + was.y }; }
  if (a?.mount) seatRider(a.mount, null); h.rider = a; h.alone = 0; h.state = LEFT; if (!a) return;
  a.mount = h; a.seated = 0; a.from2 = [a.x - h.x, a.z - h.z]; a.unseat = null; a.act = null; a.idle = 0; if (a.to) a.to.speed = 0;
  if (a !== mine) return; if (bowOut()) toggleBow(); mine.drawn = mine.guard = false; mine.move = null; mine.spring = null; Object.assign(ride, { v: 0, turn: 0, last: h, slow: false, yaw, stuck: 0 }); mine.x = ride.x = h.x; mine.z = ride.z = h.z; heading = mine.heading = h.heading; play('cloth', .4, .9);
  if (!ride.told) { ride.told = true; tell(touching ? 'Push the stick right out to gallop. The jump button jumps' : 'Shift gallops, Space jumps, T gets off, K calls your horse'); }
}
const packHorse = h => [h.i, h.rider ? h.rider === mine ? mine.id || 0 : h.rider.id : -1, h.state, near2(h.x), near2(h.z), near2(h.heading), near2(h.speed || 0)];
const tellHorse = h => { if (net.host) toAll({ k: 'horse', l: [packHorse(h)] }); };
function getOn(h) { if (net.guest) { ride.asked = performance.now() + 2500; return toHost({ k: 'ride', i: h.i, w: 1 }); } seatRider(h, mine); tellHorse(h); }
function getOff(at = null) {                           // at: the last good place, if you were taken somewhere else in the saddle
  const h = mine.mount; if (!h) return; h.x = at ? at.x : mine.x; h.z = at ? at.z : mine.z; h.heading = mine.heading; h.speed = 0;
  seatRider(h, null); mine.speed = 0; ride.v = 0; if (at) mine.unseat = null;
  else for (const [k, l] of [[1.05, 0], [-1.05, 0], [1, 1], [-1, 1], [0, -1.8], [0, 2]]) { const x = h.x + Math.cos(h.heading) * k + Math.sin(h.heading) * l, z = h.z - Math.sin(h.heading) * k + Math.cos(h.heading) * l; if (horseClear(x, z, .24) || k === 0 && l > 0) { mine.x = x; mine.z = z; break; } }
  if (net.guest) { ride.letGo = performance.now() + 1200; toHost({ k: 'ride', i: h.i, w: 0, x: near2(h.x), z: near2(h.z), h: near2(h.heading) }); } else tellHorse(h);
}
function thrownOff() { getOff(); if (mine.unseat) mine.unseat = null; mine.y = .9; mine.vy = 2.6; shake = Math.max(shake, .8); tell('You are thrown from the saddle'); }
USES.unshift([() => mine.mount ? 'Get off' : '', () => { if (ride.v < 3) getOff(); else ride.slow = true; }]);
USES.push([() => { const h = horseNear(); return h ? 'Ride ' + h.name : ''; }, () => { const h = horseNear(); if (h) getOn(h); }]);
const rideWords = () => mine.mount && (ride.v > 1.5 || ride.k < .5) ? '' : 'Get off';      // the sign is not in the way at a trot

// ----- The rider's own horse, each frame, in place of walking -----
function horseJump() { if (!mine.mount || mine.y > 0 || mine.seated < 1) return; if (ride.v < 1.2) { mine.rears = 1.25; hold2(mine, 'rear', true); play('cloth', .4, .7); } else { mine.vy = 4.7 + ride.v * .1; mine.y = .001; } }
function rideHorse(dt, ix, iz, amount, running) {
  if (noRiding() || Math.hypot(mine.x - ride.x, mine.z - ride.z) > 5) return getOff(Math.hypot(mine.x - ride.x, mine.z - ride.z) > 5 || mine.cave || mine.house ? { x: ride.x, z: ride.z } : null);
  if (mine.rears > 0) { mine.rears -= dt; if (mine.rears <= 0) hold2(mine, 'rear', false); amount = 0; }
  if (mine.seated < 1) amount = 0; if (ride.slow) { amount = 0; if (ride.v < 2.2) return getOff(); }
  const way = Math.atan2(ix, iz) + yaw, gap = amount > .05 ? angleGap(way, mine.heading) : 0, air = mine.y > 0;
  // Easy hands: a walk with the stick half out, a trot, and the gallop. It slows by itself for a sharp turn.
  let want = amount < .05 ? 0 : running ? 11.6 : amount < .6 ? 1.8 : 4.4; if (Math.abs(gap) > .5) want = Math.min(want, 1.3 + 8.5 * Math.max(0, Math.cos(gap)));
  if (!air) ride.v += clamp(want - ride.v, -(want < .1 ? 8.5 : 6) * dt, (ride.v < 4 ? 5.5 : 3.6) * dt);
  const most = air ? .5 : 2.9 / (1 + ride.v * .16), turnTo2 = clamp(gap * 3.4, -most, most); ride.turn += (turnTo2 - ride.turn) * Math.min(1, dt * 7); mine.heading += ride.turn * dt;
  const x0 = mine.x, z0 = mine.z, n = Math.max(1, Math.ceil(ride.v * dt / .28)), s = Math.sin(mine.heading), c = Math.cos(mine.heading); mine.kx = mine.kz = 0;
  for (let i = 0; i < n; i++) { const x = mine.x, z = mine.z; mine.x += s * ride.v * dt / n; mine.z += c * ride.v * dt / n; horseBumps(mine); if (!horseGround(mine.x, mine.z)) { mine.x = x; mine.z = z; ride.v = 0; break; } }
  for (const p of [...npcs, ...friends]) { if (p.inside || p.gone || p.dead || p.house || p.mount || !p.cave !== !mine.cave) continue; const dx = mine.x + s * .5 - p.x, dz = mine.z + c * .5 - p.z, d = Math.hypot(dx, dz); if (d < 1 && d > .01) { mine.x += dx / d * (1 - d); mine.z += dz / d * (1 - d); ride.v = Math.min(ride.v, 1.5); } }
  const went = ((mine.x - x0) * s + (mine.z - z0) * c) / Math.max(dt, .001); if (went < ride.v - .5) ride.v = Math.max(0, ride.v + (Math.max(0, went) - ride.v) * Math.min(1, dt * 12));      // held up by something
  if (air) { fall(mine, dt); if (mine.y === 0) { burst(V(mine.x + s * .6, .06, mine.z + c * .6), 0x9a8462, 9, 1.8); shake = Math.max(shake, .22); } }
  mine.speed = ride.v; mine.base = (mine.base || 0) * Math.max(0, 1 - dt * 9); mine.wet = 0; ride.x = mine.x; ride.z = mine.z;
  // The view comes round behind the horse by itself, unless you are looking about.
  const now = wind.value; if (Math.abs(yaw - ride.yaw) > 1e-4) ride.looked = now; if (now - ride.looked > 1.4 && ride.v > 1 && iz < .3) yaw += clamp(angleGap(mine.heading - Math.PI, yaw) * 1.5, -1.5, 1.5) * smooth(now - ride.looked, 1.4, 2.4) * dt; ride.yaw = yaw;
}
const rideBack = () => 1 + ride.k * .34 + ride.k * .2 * smooth(ride.v, 5, 11);      // how much further off the camera stands
function rideView(look, dt) { ride.k += ((mine.mount ? 1 : 0) - ride.k) * Math.min(1, dt * 3.5); if (ride.k < .002) ride.k = 0; look.y += .72 * ride.k; }
function overHills(look) {                             // no hilltop between the camera and the rider
  if (!ride.k || mine.cave || vale.shown) return; const p = camera.position; let up = 0; for (const t of [.25, .5, .75]) { const q = rise(look.x + (p.x - look.x) * t, look.z + (p.z - look.z) * t) + .5 - (look.y + (p.y - look.y) * t); if (q > 0) up = Math.max(up, q / t); } p.y += up * ride.k;
}

// ----- What friends see -----
function steadyRider(a) { a.to.vx = Math.sin(a.to.h) * a.to.speed; a.to.vz = Math.cos(a.to.h) * a.to.speed; }      // straight on at the pace they told, not pieced together from places
// Carried on at their own pace, and only gently put right: a late message is not seen as a jerk.
function glideRider(a, t, dt) { const on = Math.min(t.age, .35), k = 1 - Math.exp(-dt * 4.5), v = t.age > .8 ? 0 : a.speed; a.x += Math.sin(a.heading) * v * dt; a.z += Math.cos(a.heading) * v * dt; a.x += (t.x + t.vx * on - a.x) * k; a.z += (t.z + t.vz * on - a.z) * k; }
HOLDS.rear = 64;

// ----- The picture: the horse first, then its rider in the saddle -----
const saddleAt = V(0, 0, 0), riderQ = Q(), riderM = new THREE.Matrix4(), riderV = V(0, 0, 0), reinHand = [V(0, 0, 0), V(0, 0, 0)];
function showHorse(h, dt, time) {                      // stands it where it is and moves its legs
  const a = h.rider, o = h.o; h.shape ||= (() => { const s = makeHorse(h.coat, !h.wild); scene.add(s.group); s.group.scale.setScalar(h.size || 1); return s; })();
  if (a) { h.x = a.x; h.z = a.z; h.heading = a.heading; h.speed = a.speed; h.y = a.y; h.vy = a.vy; o.rear = a === mine ? Math.max(0, mine.rears || 0) : holding(a, 'rear') ? .6 : 0; o.graze = 0; o.alert = a.speed < .3 ? .3 : 0; }
  else { if (h.y > 0) { h.vy -= 13 * dt; h.y = Math.max(0, h.y + h.vy * dt); } o.rear = 0; const quiet = !(h.speed > .2), close = Math.hypot(h.x - mine.x, h.z - mine.z) < 4; o.alert = quiet && close ? .8 : 0; o.graze = quiet && !h.stall && !close && Math.sin(time * .11 + o.nod * 20) > (h.wild ? -.55 : .35) ? 1 : 0; }
  const turned = dt > 0 ? angleGap(h.heading, h.was ?? h.heading) / dt : 0; h.was = h.heading; o.turn = clamp(turned, -3, 3); o.speed = (h.speed || 0) / (h.size || 1); o.y = h.y || 0; o.vy = h.vy || 0; poseHorse(h.shape, o, dt, time);
  const s = Math.sin(h.heading), c = Math.cos(h.heading), slope = Math.atan(clamp((rise(h.x + s, h.z + c) - rise(h.x - s, h.z - c)) / 2, -.6, .6)); h.slope = (h.slope || 0) + (slope - (h.slope || 0)) * Math.min(1, dt * 9); h.bank = clamp(o.gait.v * o.gait.turn * .03, -.24, .24);
  h.shape.group.position.set(h.x, (a?.base || 0) + (h.y || 0), h.z); h.shape.group.rotation.set(-h.slope, h.heading, -h.bank); h.shape.B.rein.position.y = (a ? 1.66 : 1.53) - HORSE_Y; h.shape.B.rein.position.z = (a ? .4 : .34) + .1 * smooth(o.gait.v, 5, 9);
  h.seen = time; h.away = Math.hypot(h.x - camera.position.x, h.z - camera.position.z); h.shape.away(h.away);
  // Hoof beats, and a little dust at a gallop.
  if (o.gait.v > .5 && !(h.y > 0) && h.away < 40) { const g = o.gait; h.beat ||= [0, 0, 0, 0]; for (let i = 0; i < 4; i++) { const p = (((g.phase - gaitNow[i]) % 1) + 1) % 1; if (p < h.beat[i] - .5) { const near = nearness(h.x, h.z, 26); peal('step', near * (.16 + .16 * smooth(g.v, 2, 10)), .62 + (i % 2) * .07 + Math.random() * .06); if (g.v > 8 && i > 1) { peal('land', near * .16, .8 + Math.random() * .1); burst(V(h.x - s * .7, .05, h.z - c * .7), 0x8f7a55, 2, 1.3); } } h.beat[i] = p; } }
}
function sitUp(a, dt, time) {                          // lays the rider's body over the finished pose
  const u = a.model.userData;
  if (a.unseat) { const e = a.unseat, k = 1 - smooth(e.t += dt, 0, .34); a.group.rotation.z = 0; if (k <= 0) a.unseat = null; else { a.group.position.x += (e.x - a.x) * k; a.group.position.z += (e.z - a.z) * k; a.group.position.y += e.y * k + Math.sin(Math.PI * k) * .18; } }
  const h = a.mount; if (!h) return; a.seated = Math.min(1, (a.seated || 0) + dt / .55); showHorse(h, dt, time); const S = h.shape, B = S.B.body, g = h.o.gait, k = smooth(a.seated, 0, 1), trot = smooth(g.v, 2.4, 3.6) * (1 - smooth(g.v, 5.2, 6.6)), fast = smooth(g.v, 6, 10), beat = Math.cos(g.phase * Math.PI * 2);
  // Hips over the saddle: rising at the trot, off the seat and forward at the gallop.
  saddleAt.set(0, .455 + trot * .045 * (1 + beat) + fast * (.07 + .02 * beat) + .05 * g.air, -.03 + fast * .03).applyQuaternion(B.quaternion).add(B.position); const lean = .05 + .08 * trot + .42 * fast + .25 * g.air + .5 * g.rear;
  const from = a.from2 || [0, 0], sn = Math.sin(a.heading), cs = Math.cos(a.heading), side = V(from[0] * cs - from[1] * sn, .945, from[0] * sn + from[1] * cs); u.hips.position.copy(side.lerp(saddleAt, k)); u.hips.position.y += Math.sin(Math.PI * k) * .22; u.hips.rotation.set(B.rotation.x * .45 * k + .1 * fast, 0, B.rotation.z * .5);
  if (!a.wince) { u.torso.rotation.set(lean - B.rotation.x * .35, clamp(g.turn * .1, -.2, .2), h.bank * .4); u.head.rotation.set(-lean * .75, clamp(g.turn * .2, -.4, .4), 0); }
  // Legs astride: the feet in the stirrups, the knees out and forward round the horse.
  u.hips.updateMatrix(); u.torso.updateMatrix(); const back = riderQ.copy(u.hips.quaternion).invert();
  u.legs.forEach((leg, i) => {
    const e = i ? 1 : -1, H = leg.hip.position, F = riderV.set(e * .345, .955 - HORSE_Y, .1).applyQuaternion(B.quaternion).add(B.position).sub(u.hips.position).applyQuaternion(back).sub(H), d0 = F.length(), d = Math.min(d0, THIGH + SHIN - .004); F.divideScalar(d0);
    const pole = V(e * .75, .35, 1).applyQuaternion(back); pole.addScaledVector(F, -pole.dot(F)).normalize(); const cosA = clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA), y = F.clone().multiplyScalar(-cosA).addScaledVector(pole, -sinA), z = pole.clone().multiplyScalar(cosA).addScaledVector(F, -sinA), x = y.clone().cross(z);
    const bend = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1)), q = Q().setFromRotationMatrix(riderM.makeBasis(x, y, z)); leg.hip.quaternion.slerp(q, k); leg.knee.rotation.set(bend * k, 0, 0);
    leg.foot.quaternion.slerp(Q().copy(u.hips.quaternion).multiply(leg.hip.quaternion).multiply(leg.knee.quaternion).invert().multiply(E(-.12, e * .3, 0)), k);
  });
  // Hands on the reins; a torch or a gesture keeps its hand.
  riderM.multiplyMatrices(u.hips.matrix, u.torso.matrix).invert(); const w = k * (a.act ? 0 : 1);
  u.arms.forEach((arm, i) => { const e = i ? 1 : -1; if (i && a.torchUp > .1) return; const t = reinHand[i].copy(S.B.rein.position); t.x += e * .055; t.applyQuaternion(B.quaternion).add(B.position).applyMatrix4(riderM); reach(arm, e, t, w, .55); grip(arm, e, null, .8 * w); });
  if (u.cape && fast) { u.cape[0].rotation.x += fast * (.35 + .08 * beat) - lean * .3; }
  a.group.rotation.set(-h.slope * k, a.heading, -h.bank * k, 'YXZ'); a.group.position.set(a.x, (a.base || 0) + a.y, a.z);
}
POSES.push((a, dt, time) => { if (a.mount || a.unseat) sitUp(a, dt, time); });
// The walking pose underneath stands still while somebody rides (called at the head of animate()).
function animateRider(a, dt, time) { const { speed, y, vy, spring } = a; a.speed = a.y = a.vy = 0; a.spring = null; a.riding = true; animate(a, dt, time); a.riding = false; Object.assign(a, { speed, y, vy, spring }); }

// ----- Horses by themselves -----
function callHorse(h, a) { h.state = COMING; h.caller = a; h.tries = 0; h.best = 1e9; h.still = 0; h.alone = 0; h.tell = 0; tellHorse(h); }
function whistle() {
  if (mine.mount || idleHands() || mine.down > 0) return; const h = ride.last, d = h ? Math.hypot(h.x - mine.x, h.z - mine.z) : 1e9;
  if (noRiding()) return tell('No horse can come to you here'); if (!h) return tell('You have no horse yet. They stand along the farm lane, by the towns, and at ' + MARCH.sites.stable.name); if (h.rider) return tell('Somebody else is riding ' + h.name); if (d > 150) return tell(h.name + ' is too far away to hear you');
  gesture(mine, 'wave', 1); tell('You whistle for ' + h.name); if (net.guest) toHost({ k: 'ride', i: h.i, w: 2 }); else callHorse(h, mine);
}
function comeRunning(h, dt) {                          // only where the world is decided
  const a = h.caller; if (!company().includes(a) || a.house || a.cave || a.mount) return standHere(h); const dx = a.x - h.x, dz = a.z - h.z, d = Math.hypot(dx, dz); if (d < 2.6) return standHere(h);
  h.still += dt; if (d < h.best - 1.5) { h.best = d; h.still = 0; }
  if (h.still > 4) { if (d < 9 || ++h.tries > 3) return standHere(h); h.still = 0; h.best = 1e9; for (let i = 0; i < 24; i++) { const q = Math.random() * 6.3, r = 13 + i * .4, x = a.x + Math.sin(q) * r, z = a.z + Math.cos(q) * r; if (horseClear(x, z, 1)) { h.x = x; h.z = z; break; } } }
  const to = Math.atan2(dx, dz), far2 = clamp((h.speed || 0) * .45, 1.6, 4); let way = null; for (const off of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) { const s = Math.sin(to + off), c = Math.cos(to + off); if ([.5, 1].every(k => horseClear(h.x + s * far2 * k, h.z + c * far2 * k, .55))) { way = to + off; break; } }
  if (way === null) way = to; const gap = angleGap(way, h.heading), want = Math.min(10, 1.5 + d * .55) * Math.max(.18, Math.cos(gap)); h.speed = (h.speed || 0) + clamp(want - (h.speed || 0), -9 * dt, 6 * dt); h.heading += clamp(gap * 5, -3, 3) * dt;
  h.x += Math.sin(h.heading) * h.speed * dt; h.z += Math.cos(h.heading) * h.speed * dt; horseBumps(h); if ((h.tell -= dt) < 0) { h.tell = .11; tellHorse(h); }
}
function standHere(h) { h.state = LEFT; h.speed = 0; h.alone = 0; tellHorse(h); }
function hopLow(h) { if (!(h.y > 0) && h.speed > 2 && lowAhead(h.x + Math.sin(h.heading) * 1.9, h.z + Math.cos(h.heading) * 1.9)) { h.vy = 5.2; h.y = .001; } }
function grazeAbout(h, dt) {                           // a few steps now and then, inside the fence
  h.wait -= dt; if (h.wait < 0) { h.wait = 9 + Math.random() * 14; const q = Math.random() * 6.3, r = Math.random() * 3.6, m = h.size < 1 && horses.find(o => o.wild && o.coat === h.coat && o !== h); h.goal = m ? [m.x + Math.sin(q) * 1.7, m.z + Math.cos(q) * 1.7] : [PADDOCK.x + Math.sin(q) * r, PADDOCK.z + Math.cos(q) * r]; }
  if (!h.goal) return; const dx = h.goal[0] - h.x, dz = h.goal[1] - h.z, d = Math.hypot(dx, dz), gap = angleGap(Math.atan2(dx, dz), h.heading); if (d < .6 || h.wait < 2) { h.goal = null; h.speed = 0; return; }
  h.speed = .85 * Math.max(.1, Math.cos(gap)); h.heading += clamp(gap * 2, -.9, .9) * dt; h.x += Math.sin(h.heading) * h.speed * dt; h.z += Math.cos(h.heading) * h.speed * dt; horseBumps(h);
}
EACH.push((dt, time) => {
  const here = company(), out = mine.cave || vale.shown || doomsday.ruined; horseSign.visible = !out && Math.hypot(mine.x - 3.75, mine.z + 11.4) < 60;
  if (touching) { const on = !!ride.last && !mine.mount && !ride.last.rider && Math.hypot(ride.last.x - mine.x, ride.last.z - mine.z) < 150; if (on !== ride.pad) document.body.classList.toggle('horsey', ride.pad = on); }
  for (const h of horses) {
    if (h.rider && !here.includes(h.rider)) { h.rider.mount = null; h.rider = null; h.speed = 0; if (!net.guest) standHere(h); }
    if (!h.rider && !h.wild) {
      if (net.guest) { if (h.to) { const t = h.to, k = 1 - Math.exp(-dt * 9), on = Math.min(t.age += dt, .3) * t.v; if (Math.hypot(t.x - h.x, t.z - h.z) > 9) { h.x = t.x; h.z = t.z; h.heading = t.h; } h.x += (t.x + Math.sin(t.h) * on - h.x) * k; h.z += (t.z + Math.cos(t.h) * on - h.z) * k; h.heading += angleGap(t.h, h.heading) * k; h.speed = t.age > .8 ? 0 : t.v; } }
      else if (h.state === COMING) comeRunning(h, dt);
      else if (h.state === LEFT && (h.alone += dt) > 90) { if (here.some(a => Math.hypot(a.x - h.x, a.z - h.z) < 45)) h.alone = 60; else { [h.x, h.z, h.heading] = h.home; h.state = POSTED; tellHorse(h); } }
      if (h.speed > 2) hopLow(h);
    }
    const d = Math.hypot(h.x - mine.x, h.z - mine.z), show = !out && d < Math.min(190, scene.fog.far * 1.05);
    if (h.wild && !h.stall && show && d < 90) grazeAbout(h, dt);
    if (h.shape) h.shape.group.visible = show; if (!show || h.seen === time) continue;
    h.skip = ((h.skip ?? h.i & 3) + 1) % (h.speed > .2 ? 1 : d < 25 ? 1 : d < 60 ? 3 : 9); h.owed = (h.owed || 0) + dt; if (h.skip && h.shape) continue; showHorse(h, Math.min(h.owed, .25), time); h.owed = 0;
    if (d < 3 && !mine.mount && !mine.unseat && mine.y < 1 && !mine.house) for (const e of [.55, -.45]) { const x = h.x + Math.sin(h.heading) * e, z = h.z + Math.cos(h.heading) * e, l = Math.hypot(mine.x - x, mine.z - z), min = .56 * (h.size || 1); if (l < min && l > .001) { mine.x = x + (mine.x - x) / l * min; mine.z = z + (mine.z - z) / l * min; } }      // you walk round a horse
  }
});

// ----- Between players -----
fromGuest.ride = (a, m) => {
  const h = Number.isInteger(m.i) && horses[m.i]; if (!h || h.wild) return;
  if (m.w === 1) { if (!h.rider && !a.mount && !(a.down > 0) && !hideGame.phase && Math.hypot(a.x - h.x, a.z - h.z) < 6) seatRider(h, a); return tellHorse(h); }
  if (m.w === 2) { if (!h.rider && Math.hypot(a.x - h.x, a.z - h.z) < 170) callHorse(h, a); return; }
  if (h.rider !== a || ![m.x, m.z, m.h].every(num)) return; if (Math.hypot(m.x - a.x, m.z - a.z) < 14 && horseGround(m.x, m.z)) { h.x = m.x; h.z = m.z; h.heading = m.h; } h.speed = 0; seatRider(h, null); tellHorse(h);
};
fromHost.horse = m => {
  for (const e of Array.isArray(m.l) ? m.l.slice(0, 60) : []) {
    const h = Array.isArray(e) && Number.isInteger(e[0]) && horses[e[0]]; if (!h || h.wild || !e.slice(0, 7).every(num) || e.length < 7) continue; const a = e[1] < 0 ? null : byId(e[1]) || null, now = performance.now();
    if (a === mine) { if (now < ride.letGo || h.rider === mine) continue; if (now > ride.asked || noRiding()) { toHost({ k: 'ride', i: h.i, w: 0, x: e[3], z: e[4], h: e[5] }); continue; } ride.asked = 0; }
    h.to = { x: e[3], z: e[4], h: e[5], v: clamp(e[6], 0, 12), age: 0 }; if (h.rider !== a || Math.hypot(h.x - e[3], h.z - e[4]) > 9) { if (!h.rider) { h.x = e[3]; h.z = e[4]; h.heading = e[5]; } seatRider(h, a); } h.state = clamp(e[2] | 0, 0, 2);
  }
};
const allHorses = () => ({ k: 'horse', l: horses.filter(h => !h.wild).map(packHorse) });
function forgetHorses() { for (const h of horses) { if (h.rider) { h.rider.mount = null; h.rider = null; } if (!h.wild) { [h.x, h.z, h.heading] = h.home; h.state = POSTED; h.speed = 0; h.to = null; } } ride.v = 0; }      // coming into a friend's world
