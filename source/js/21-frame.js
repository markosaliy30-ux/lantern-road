// ---------- Each frame ----------
// Everything that only matters outdoors, skipped while the player is in a house.
function updateOutdoors(dt, time, p) {
  thinGrass(p);                                        // hook: land
  updateLanterns(time, p);
  // Distant stretches of road use much simpler stones.
  for (const m of road.meshes) { const d = Math.hypot(p.x, middle(m).z - p.z); m.geometry = d < 10.5 ? road.near : d < 38 ? road.far : road.dot; }      // hook: land
  updateTower(time); updateDucks(dt, time, p); updateSheep(dt, time, p); sails.rotation.z = -time * .55;
}
const ahead = V(0, 0, 0);
function cullOutdoors() {
  beyond.visible = day.view > .02;
  for (const m of lands) { const s = m.geometry.boundingSphere, c = s.center; m.visible = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) - s.radius < scene.fog.far * 1.03 + day.view * 900; }      // hook: land
  const eye = camera.position, away = m => { const at = middle(m), dx = at.x - eye.x, dz = at.z - eye.z; return Math.sqrt(dx * dx + dz * dz); };
  for (const m of far) { m.away = away(m); if (!m.userData.total) m.visible = m.away - m.boundingSphere.radius < rangeOf(m); }
  for (const m of far) if (m.visible && m.userData.simple) m.geometry = m.away > 20 ? m.userData.simple : m.userData.near;   // hook: land
  // Behind a house? Only asked of what lies ahead of the camera: the rest is never drawn anyway.
  camera.getWorldDirection(ahead);
  for (const c of chunks) if (c.visible) { const at = middle(c), r = c.boundingSphere.radius; c.away = away(c); if ((at.x - eye.x) * ahead.x + (at.z - eye.z) * ahead.z > -r) c.visible = !hidden(at.x, at.z, r, .9); }
  // Draw plants nearest first, so whatever they cover is never painted.
  for (const list of [far, chunks]) for (const m of list) if (m.visible) m.renderOrder = 1 + Math.floor(Math.max(0, m.away - m.boundingSphere.radius * .6) / 5);
  for (const list of [npcs, friends]) for (const n of list) if (n.group.visible) n.group.visible = n.house ? n.house === indoors || n.house.door.open > .01 : !hidden(n.x, n.z, .7, n.tall || 2.1);
}
let zoomed = 4.8;                                    // camera distance, eased when going in or out
// Who a blow is meant for. With the view held it is whoever stands nearest the line you look along; otherwise the closest
// person who means you harm, or somebody straight ahead.
function foeFor(reach) {
  const held = aiming() || eyes.on, way = held ? yaw + Math.PI : hero.heading; let best = null, least = Infinity;
  for (const n of npcs) {
    if (n.inside || n.gone || n.dead || yields(n) || (n.down > 0 && n.state !== 'reel')) continue;      // hook: law (yields)
    const dx = n.x - hero.x, dz = n.z - hero.z, d = Math.hypot(dx, dz) - (n.girth || .55) + .55; if (d > reach || !together(n, hero)) continue;
    const off = Math.abs(angleGap(Math.atan2(dx, dz), way)), foe = n.angry || n.bandit; if (off > (held ? foe ? .7 : .3 : foe ? Math.PI : .8)) continue;
    const score = d + off * 1.5 + (foe ? 0 : 1.5); if (score < least) { least = score; best = n; }
  }
  return best;
}
let blow = 0, blowWay = null;                        // the last blow begun, and which way it is thrown
// Something solid here for the camera?
const inWall = q => mine.gcl ? gcCamera(q) : inRock(q) || (inVale(mine) ? valeWall(q) : mine.tower ? towerSolid(q) : mine.x < -80 && groundAt(q.x, q.z) + .45 > q.y || q.x > 400 && oakStone(q.x, q.y, q.z) || blocksAt(q.x, q.z).some(b => (!indoors || b.house !== indoors) && q.x > b.x0 - .2 && q.x < b.x1 + .2 && q.z > b.z0 - .2 && q.z < b.z1 + .2 && q.y < b.h + 1));      // inRock: hook: wonders
// Is the thing in the wood really after somebody? If it is far off, or has not stirred for a while, the player gets their own view back.
const trail = { x: 0, z: 0, still: 0 };
function lostInterest(f, dt) {
  if (Math.hypot(f.x - trail.x, f.z - trail.z) > .3 || !hunting(f)) { trail.x = f.x; trail.z = f.z; trail.still = 0; } else trail.still += dt;
  return f.gone || trail.still > 3.5 || Math.hypot(f.x - mine.x, f.z - mine.z) > 28;
}
function update(dt, time) {
  const held = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0;
  player.visible = true; updatePads(); updateAim(dt);
  let ix = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + stick.x;
  let iz = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + stick.y;
  if (idleHands()) ix = iz = 0;
  const amount = hero.down > 0 ? 0 : Math.min(1, Math.hypot(ix, iz));
  const running = held('ShiftLeft', 'ShiftRight') && !bowDraws() || Math.hypot(stick.x, stick.y) > .95 && !bowDraws();
  const way0 = Math.atan2(ix, iz) + yaw;
  hero.rollWait = (hero.rollWait || 0) - dt;
  if (rollAsked) { rollAsked = false; start(hero, 'roll'); hero.act = null; hero.rollWait = 1; hero.rollWay = amount > .05 ? way0 : hero.heading; hero.speed = Math.max(hero.speed, amount * 3); burst(V(hero.x, (hero.base || 0) + .08, hero.z), 0x9a8462, 6, 1.4); }
  const facesView = !hero.mount && (eyes.on || aiming() || bowDraws());               // side-stepping and backing away instead of turning
  const attacking = hero.move && MOVES[hero.move].hit, step = hero.freeze > 0 || hero.mount ? 0 : dt;      // hook: horses (a rider is moved by rideHorse)
  hero.heading = heading;
  // Guard: hold Q. The guard faces the nearest opponent, or wherever you look when the view is held.
  const guarding = (holdGuard || keys.has('KeyQ')) && hero.drawn && !hero.move && hero.down <= 0 && hero.y === 0;
  hero.guardFor = guarding ? (hero.guard ? hero.guardFor + dt : 0) : 0; hero.guard = guarding;
  const rolling = hero.move === 'roll';
  if (hero.act?.name === 'pray' && amount > .05) hero.act = null;
  const target = amount * (hero.dive ? 0 : hero.swim ? swimPace(running) : guarding ? 1.1 : running ? facesView ? 5 - (iz > .3 ? 1.5 : Math.abs(ix) > Math.abs(iz) ? .6 : 0) : 5 : 1.8) * (attacking && hero.y === 0 ? .15 : 1) * burden(running);      // burden(): hook: quests
  hero.speed += (target - hero.speed) * Math.min(1, dt * (target > hero.speed ? 6.5 : 9));
  const way = Math.atan2(ix, iz) + yaw;                // "up" is away from the camera
  let foe = null;
  if (guarding && !facesView) for (const n of npcs) if (n.angry && Math.hypot(n.x - hero.x, n.z - hero.z) < (foe ? Math.hypot(foe.x - hero.x, foe.z - hero.z) : 6)) foe = n;
  if (!attacking) blowWay = null;
  else if (blow !== hero.seq) {                        // a new blow: turn it toward somebody in reach, but never far from where the player looks
    const f = foeFor(hero.move === 'leap' ? 4.2 : hero.move === 'stab' ? 3.8 : 3.3), to = f && Math.atan2(f.x - hero.x, f.z - hero.z);
    blow = hero.seq; blowWay = facesView ? yaw + Math.PI + (f ? clamp(angleGap(to, yaw + Math.PI), -.5, .5) : 0) : f ? to : null;
  }
  if (rolling) turnTo(hero, hero.rollWay, step * 26);
  else if (foe) turnTo(hero, Math.atan2(foe.x - hero.x, foe.z - hero.z), step * 10);
  else if (blowWay !== null && hero.t < MOVES[hero.move].hit[1]) turnTo(hero, blowWay, step * 15);
  else if (hero.dive) swimDeep(hero, ix, iz, amount, running, step);      // hook: vale-water
  else if (amount > .05 && !facesView) turnTo(hero, way, step * (attacking ? 2 : 11));
  let vx = Math.sin(hero.heading), vz = Math.cos(hero.heading);
  if ((foe || facesView) && amount > .05) { vx = Math.sin(way); vz = Math.cos(way); }
  const hs = Math.sin(hero.heading), hc = Math.cos(hero.heading);
  hero.along = mixTo(hero.along, [vx * hc - vz * hs, vx * hs + vz * hc], Math.min(1, dt * 10));
  // Lunge a little into each blow.
  let lunge = 0;
  if (attacking) { const m = MOVES[hero.move]; 
    if (hero.t > m.hit[0] - .22 && hero.t < m.hit[1]) {
      lunge = hero.move === 'leap' ? 2.4 : 1.1;
      // Step in to close the last bit of distance to someone just out of reach.
      if (hero.y === 0) for (const n of npcs) { const d = Math.hypot(n.x - hero.x, n.z - hero.z); if (d > 1.5 && d < 3.2 && !(n.down > 0) && !n.inside && together(n, hero) && Math.abs(facing(hero, n)) < .5) lunge = 3.6; }
    }
  }
  if (facesView && lunge) { if (iz > .3) lunge = 0; else { vx = hs; vz = hc; } }                // step into the blow, unless backing away
  if (rolling) { vx = Math.sin(hero.rollWay); vz = Math.cos(hero.rollWay); }
  const v = rolling ? 4.6 + 1.5 * smooth(hero.t, 0, .16) - 3.4 * smooth(hero.t, .5, .86) : Math.max(hero.speed, lunge);
  const pace = hero.dive ? 0 : rolling ? 1 : paceOf(hero, running) * wadePace(hero); hero.x += vx * v * pace * step; hero.z += vz * v * pace * step; if (hero.swift && hero.y === 0) hero.phase += step * hero.speed * 2.2;
  if (hero.move === 'leap' && hero.t > .2 && hero.t < .3 && hero.y === 0) hero.vy = 4.6;
  if (hero.spring) springUp(hero, step);
  const falling = hero.y > 0, impact = -hero.vy;
  if (aloft(hero)) soar(hero, step, running); else { if (hero.moon && hero.y > 0) hero.vy += 9.4 * step; fall(hero, step); }
  slide(hero, step);
  if (falling && hero.y === 0) {                       // landing
    if (hero.move === 'leap') { shake = Math.max(shake, .55); burst(V(hero.x + hs * .8, (hero.base || 0) + .08, hero.z + hc * .8), 0x9a8462, 14, 2.4); }
    else { const hard = smooth(impact, 5, 14); burst(V(hero.x, (hero.base || 0) + .06, hero.z), 0x9a8462, 5 + Math.round(hard * 12), 1.2 + hard * 1.4); if (hard) shake = Math.max(shake, hard * .7); }
  }
  if (hero.mount) rideHorse(dt, ix, iz, amount, running); else      // hook: horses
  if (seat) holdSeat(); else if (hero.fly) collideInAir(hero); else collide(hero);
  for (const n of [...awake, ...bodies()]) {            // hook: vale-voice (bodies). Do not walk through people
    if (seat || hero.mount || n.inside || n.dead || !together(n, hero)) continue;
    const d = Math.hypot(hero.x - n.x, hero.z - n.z);
    if (d < .62 && hero.speed > .5 && !n.boss && !n.friend && !net.guest && n.quiet <= 0 && !n.angry && !(n.down > 0)) { say(n, 'bump'); n.stare = 2; gesture(n, 'shake', 1.4); feel(n, 'angry', 3); push(n, hero, hero.speed * .35, 1.6); }
    const body = (n.girth || .55) * (hero.size > 1 ? 1 + (hero.size - 1) * .35 : 1); if (d < body && d > .001 && hero.y < 1) { hero.x = n.x + (hero.x - n.x) / d * body; hero.z = n.z + (hero.z - n.z) / d * body; }
  }
  if (hero.down > 0) { hero.fellInCourt ??= hero.z < ARENA.gate + .5 && Math.abs(hero.x) < ARENA.half; hero.down -= dt; if (hero.down <= 0) {      // fell: was it in the Warden's court?
    hero.down = 0; hero.hp = hero.max; hero.drawn = false;
    if (rank() >= 4 && !hero.dive && !hero.fellInCourt && !net.guest) { honour.score = -34; showRank(); banner('You were beaten', 'The guards take your purse and let you go. Do better.'); npcs.forEach(n => { n.angry = false; }); }
    if (hero.fellInCourt) wakeOutside(); hero.fellInCourt = undefined;
  } }
  else if (!npcs.some(n => n.angry) && !starving()) hero.hp = Math.min(hero.max, hero.hp + dt * 6);
  if (facesView && !hero.dive && !rolling && (blowWay === null || !hero.move || hero.t > MOVES[hero.move].hit?.[1]) && !(hero.down > 0)) turnTo(hero, yaw + Math.PI, dt * (eyes.on ? 22 : 16));
  heading = hero.heading;
  updateIndoors(dt); updateDoors(dt);

  animate(hero, dt, time); charmPose(hero, dt, time);
  strikes(hero, net.duel && !freeze.on ? [...npcs, ...friends] : npcs);
  stepPeople(dt, time);                                // hook: folk (who thinks, who is drawn)
  if (fiend.state !== 'gone' && !fiend.dead) fiend.gone = false;
  if (!net.guest && hunting(fiend) && !fiend.rampage) fiend.prey = nearestPlayer(fiend);      // whoever it is really after, so only they see it through their own eyes
  updateFriends(dt, time); fiendGrip(dt); updateNet(dt);
  updateHonour(dt, time); updateCourt(dt);
  updateSmears(hero.freeze > 0 ? 0 : dt);
  if (!vale.shown) updateDeer(dt, time);               // hook: vale-land
  updateBits(dt);
  updateSealife(dt, time);                             // hook: vale-life

  const p = player.position;
  updateDay(dt); if (!mine.cave && !vale.shown) updateOutdoors(dt, time, p); updateCave(dt, time); updateMere(dt, time); updateEast(dt, time); updateVale(dt, time); updateGold(dt, time);      // hook: mere, hall
  playerPos.value.copy(p);
  wind.value = time;

  // Camera orbits the player, and stays above the ground and inside the hills.
  const ground = hero.base || 0, tall = hero.size || 1, look = V(p.x, ground + hero.y * (.6 + .4 * (hero.soar || 0)) + 1.25 * tall, p.z), reachBack = (tall > 1 ? 1 + (tall - 1) * .36 : .35 + .65 * tall) * (zoomed += ((indoors || mine.tower ? Math.min(dist, 4.3) : mine.gcl ? Math.min(dist, 5.2) : dist) - zoomed) * Math.min(1, dt * 6)) * (1 - .12 * aim.k - .2 * bow.near);
  const rear = armoury && !indoors && !mine.tower ? armoury.stand(dt) : 0, high = rear > .01 ? pitch + (Math.max(pitch, .4) - pitch) * rear : pitch, back = reachBack * (1 + .7 * rear) * rideBack(); rideView(look, dt);      // hook: horses
  if (rear > .01) { look.y += .9 * rear; look.x += Math.cos(yaw) * 1.3 * rear * tall; look.z -= Math.sin(yaw) * 1.3 * rear * tall; }
  if (aim.k > 0) {                                     // the held view looks over the right shoulder, unless a wall is there
    const k = smooth(aim.k, 0, 1), out = V(look.x + Math.cos(yaw) * .85, look.y, look.z - Math.sin(yaw) * .85); aim.side += ((inWall(out) ? 0 : 1) - aim.side) * Math.min(1, dt * 7);
    look.x += Math.cos(yaw) * .58 * k * aim.side; look.z -= Math.sin(yaw) * .58 * k * aim.side; look.y += .2 * k;
  }
  camera.position.set(
    look.x + Math.sin(yaw) * Math.cos(high) * back,
    Math.max(ground + .5 * Math.min(1, tall), look.y + Math.sin(high) * back),
    look.z + Math.cos(yaw) * Math.cos(high) * back);
  if (!mine.tower) [camera.position.x, camera.position.z] = keepOnLand(camera.position.x, camera.position.z, -.3);
  // Come closer rather than looking through a wall.
  for (let i = 1; i <= 16; i++) {
    const q = look.clone().lerp(camera.position, i / 16);
    if (inWall(q)) { camera.position.lerpVectors(look, camera.position, Math.max(.1, (i - 1) / 16)); break; }
  }
  if (!deepView(look, dt)) mereView(look, dt);         // hook: mere (swimming, falling, in the cave), vale-water (deepView)
  valeView(look, dt);                                  // hook: vale-land (the first sight of the lake)
  if (menu === 'title' || intro > 0) {                // from the title view down to the player
    const [eye, to] = titleView(time), k = menu === 'title' ? 0 : 1 - smooth(intro, 0, 1); camera.position.lerpVectors(eye, camera.position.clone(), k); look.lerpVectors(to, look.clone(), k); if (!menu) intro = Math.max(0, intro - dt * .8);
  }
  if (seat) seatView(look, dt);
  throughTheirEyes(look, dt, time); glassView(look, dt);
  if (rear > .01) armoury.face(look);
  if (freeze.face) freezeFace(look);                   // hook: vale-voice
  camera.position.y += riseAt(camera.position); look.y += riseAt(look);                 // hook: land. The view goes up and down with the hills
  overHills(look);                                     // hook: horses
  camera.lookAt(look); sky.position.set(camera.position.x, camera.position.y - 1.5, camera.position.z);
  updateGiants(dt, time);                              // hook: vale-giants (after the camera: a catch is seen through your own eyes)
  if (shake > .01) {                                   // a short rattle when blows land
    camera.position.x += Math.sin(time * 71) * shake * .05; camera.position.y += Math.sin(time * 93) * shake * .045;
    camera.rotateZ(Math.sin(time * 83) * shake * .012); shake *= Math.exp(-9 * dt);
  }
  if (scare.roll) camera.rotateZ(scare.roll);
  sight.value = camera.position.distanceTo(look);
  if (nukeShow.on) updateNukeShow(dt);                 // hook: nuke
  updateRoom(time); if (!mine.cave && !vale.shown) cullOutdoors();    // hook: mere
  updateWilds(dt, time);                               // hook: nature (grass, flowers and small beasts of the east)
  const up = ground < -5 ? ground : ground + rise(p.x, p.z);                             // hook: land
  sun.position.set(p.x + sunAt.x, up + sunAt.y, p.z + sunAt.z);
  sun.target.position.set(p.x, up, p.z);
  updateDeep(dt, time);                                // hook: vale-water
  updateBars(); if (MAP.open && MAP.drawn) markMap(time);
  updateImpact(dt); updateCheats(dt, time);
  updateDoom(dt, time);                                // hook: nuke
}

