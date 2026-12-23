// ---------- Each frame ----------
// Everything that only matters outdoors, skipped while the player is in a house.
function updateOutdoors(dt, time, p) {
  // Distant patches of grass and flowers draw fewer plants to keep the frame rate up.
  for (const c of chunks) {
    const far = Math.hypot(middle(c).x - p.x, middle(c).z - p.z);
    c.visible = far < (indoors ? 30 : 42) || day.view > .05 && (c.userData.crop || far < 120);
    c.count = Math.floor(c.userData.total * QUALITY[quality].blades * thin * (1 - .7 * smooth(far, 11, 38)) * (far > 42 ? c.userData.crop ? 3.3 : .35 : 1));
    if (c.count > c.userData.total) c.count = c.userData.total;
  }
  updateLanterns(time, p);
  // Distant stretches of road use much simpler stones.
  for (const m of road.meshes) m.geometry = Math.abs(middle(m).z - p.z) < 14 ? road.near : road.far;
  updateTower(time); updateDucks(dt, time, p); updateSheep(dt, time, p); sails.rotation.z = -time * .55;
}
function cullOutdoors() {
  beyond.visible = day.view > .02;
  for (const m of far) if (!m.userData.total) m.visible = Math.hypot(middle(m).x - camera.position.x, middle(m).z - camera.position.z) - m.boundingSphere.radius < m.userData.range + day.view * 900;
  for (const m of far) if (m.visible && m.userData.simple) {   // simple shapes for distant trees
    const c = middle(m), d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z);
    const hill = m.userData.range === 95 || day.view > .5, close = hill ? 50 : m.material.alphaTest ? 15 : 20;
    m.geometry = d > (day.view > .5 ? 110 : hill ? 50 : 34) ? m.userData.distant : d > close ? m.userData.simple : m.userData.near;
  }
  for (const c of chunks) if (c.visible) c.visible = !hidden(middle(c).x, middle(c).z, c.boundingSphere.radius, .9);
  // Draw plants nearest first, so whatever they cover is never painted.
  for (const list of [far, chunks]) for (const m of list) if (m.visible) m.renderOrder = 1 + Math.floor(Math.max(0, Math.hypot(middle(m).x - camera.position.x, middle(m).z - camera.position.z) - m.boundingSphere.radius * .6) / 5);
  for (const n of [...npcs, ...friends]) if (n.group.visible) n.group.visible = n.house ? n.house === indoors || n.house.door.open > .01 : !hidden(n.x, n.z, .7, 2.1);
}
let zoomed = 4.8;                                    // camera distance, eased when going in or out
function update(dt, time) {
  const held = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0;
  player.visible = true; updatePads();
  let ix = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + stick.x;
  let iz = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + stick.y;
  if (idleHands()) ix = iz = 0;
  const amount = hero.down > 0 ? 0 : Math.min(1, Math.hypot(ix, iz));
  const running = held('ShiftLeft', 'ShiftRight') || Math.hypot(stick.x, stick.y) > .95;
  const way0 = Math.atan2(ix, iz) + yaw;
  hero.rollWait = (hero.rollWait || 0) - dt;
  if (rollAsked) { rollAsked = false; start(hero, 'roll'); hero.act = null; hero.rollWait = 1; hero.rollWay = amount > .05 ? way0 : hero.heading; hero.speed = Math.max(hero.speed, amount * 3); burst(V(hero.x, (hero.base || 0) + .08, hero.z), 0x9a8462, 6, 1.4); }
  const attacking = hero.move && MOVES[hero.move].hit, step = hero.freeze > 0 ? 0 : dt;
  hero.heading = heading;
  // Guard: hold Q or the right mouse button. The guard faces the nearest opponent.
  const guarding = (holdGuard || keys.has('KeyQ')) && hero.drawn && !hero.move && hero.down <= 0 && hero.y === 0;
  hero.guardFor = guarding ? (hero.guard ? hero.guardFor + dt : 0) : 0; hero.guard = guarding;
  const rolling = hero.move === 'roll';
  if (hero.act?.name === 'pray' && amount > .05) hero.act = null;
  const target = amount * (guarding ? 1.1 : running ? (eyes.on && iz > .3 ? 3.6 : 5) : 1.8) * (attacking && hero.y === 0 ? .15 : 1);
  hero.speed += (target - hero.speed) * Math.min(1, dt * (target > hero.speed ? 6.5 : 9));
  const way = Math.atan2(ix, iz) + yaw;                // "up" is away from the camera
  let foe = null;
  if (guarding) for (const n of npcs) if (n.angry && Math.hypot(n.x - hero.x, n.z - hero.z) < (foe ? Math.hypot(foe.x - hero.x, foe.z - hero.z) : 6)) foe = n;
  if (rolling) turnTo(hero, hero.rollWay, step * 26);
  else if (foe) turnTo(hero, Math.atan2(foe.x - hero.x, foe.z - hero.z), step * 10);
  else if (amount > .05 && !eyes.on) turnTo(hero, way, step * (attacking ? 2 : 11));
  let vx = Math.sin(hero.heading), vz = Math.cos(hero.heading);
  if ((foe || eyes.on) && amount > .05) { vx = Math.sin(way); vz = Math.cos(way); }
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
  if (rolling) { vx = Math.sin(hero.rollWay); vz = Math.cos(hero.rollWay); }
  const v = rolling ? 4.6 + 1.5 * smooth(hero.t, 0, .16) - 3.4 * smooth(hero.t, .5, .86) : Math.max(hero.speed, lunge);
  hero.x += vx * v * step; hero.z += vz * v * step;
  if (hero.move === 'leap' && hero.t > .2 && hero.t < .3 && hero.y === 0) hero.vy = 4.6;
  const falling = hero.y > 0;
  fall(hero, step); slide(hero, step);
  if (falling && hero.y === 0) {                       // landing
    if (hero.move === 'leap') { shake = Math.max(shake, .55); burst(V(hero.x + hs * .8, (hero.base || 0) + .08, hero.z + hc * .8), 0x9a8462, 14, 2.4); }
    else burst(V(hero.x, (hero.base || 0) + .06, hero.z), 0x9a8462, 5, 1.2);
  }
  if (seat) holdSeat(); else collide(hero);
  for (const n of [...npcs, ...friends]) {             // do not walk through people
    if (seat || n.inside || n.dead || !together(n, hero)) continue;
    const d = Math.hypot(hero.x - n.x, hero.z - n.z);
    if (d < .62 && hero.speed > .5 && !n.boss && !n.friend && !net.guest && n.quiet <= 0 && !n.angry && !(n.down > 0)) { say(n, 'bump'); n.stare = 2; gesture(n, 'shake', 1.4); feel(n, 'angry', 3); push(n, hero, hero.speed * .35, 1.6); }
    const body = n.girth || .55; if (d < body && d > .001 && hero.y < 1) { hero.x = n.x + (hero.x - n.x) / d * body; hero.z = n.z + (hero.z - n.z) / d * body; }
  }
  if (hero.down > 0) { hero.down -= dt; if (hero.down <= 0) {
    hero.down = 0; hero.hp = hero.max; hero.drawn = false;
    if (rank() >= 4 && !boss.angry && !net.guest) { honour.score = -34; showRank(); banner('You were beaten', 'The guards take your purse and let you go. Do better.'); npcs.forEach(n => { n.angry = false; }); }
    if (boss.angry && inCourtyard(hero)) { if (!net.on) resetBoss(); hero.x = 0; hero.z = -89; hero.heading = heading = Math.PI; yaw = 0; if (hero.plated) hero.armour = 100; banner('You were beaten', 'The gate is open again'); }   // carried outside to try again
  } }
  else if (!npcs.some(n => n.angry)) hero.hp = Math.min(hero.max, hero.hp + dt * 6);
  if (eyes.on && !rolling && !(hero.down > 0)) { turnTo(hero, yaw + Math.PI, dt * 22); }
  heading = hero.heading;
  updateIndoors(dt); updateDoors(dt);

  animate(hero, dt, time);
  strikes(hero, net.duel ? [...npcs, ...friends] : npcs);
  for (const n of npcs) {
    if (net.guest) mirror(n, dt); else asPlayer(nearestPlayer(n), () => think(n, dt));
    n.group.visible = !n.inside && !n.gone && (!n.house || !!n.house.room) && Math.hypot(n.x - hero.x, n.z - hero.z) < (day.view > .5 ? 400 : 42);   // far ones are hidden by haze
    // A friend far from the host may be fighting somebody the host cannot see: keep them moving, undrawn.
    if (n.group.visible || (net.host && !n.inside && !n.gone && friends.some(f => Math.hypot(n.x - f.x, n.z - f.z) < 42))) animate(n, dt, time);
  }
  updateFriends(dt, time); updateNet(dt);
  updateHonour(dt, time); updateCourt(dt);
  updateSmears(hero.freeze > 0 ? 0 : dt);
  updateDeer(dt, time);
  updateBits(dt);

  const p = player.position;
  updateDay(dt); updateOutdoors(dt, time, p);
  playerPos.value.copy(p);
  wind.value = time;

  // Camera orbits the player, and stays above the ground and inside the hills.
  const ground = hero.base || 0, look = V(p.x, ground + hero.y * .6 + 1.25, p.z), reachBack = zoomed += ((indoors || mine.tower ? Math.min(dist, 4.3) : dist) - zoomed) * Math.min(1, dt * 6);
  camera.position.set(
    look.x + Math.sin(yaw) * Math.cos(pitch) * reachBack,
    Math.max(ground + .5, look.y + Math.sin(pitch) * reachBack),
    look.z + Math.cos(yaw) * Math.cos(pitch) * reachBack);
  if (!mine.tower) [camera.position.x, camera.position.z] = keepOnLand(camera.position.x, camera.position.z, -.3);
  // Come closer rather than looking through a wall.
  for (let i = 1; i <= 16; i++) {
    const q = look.clone().lerp(camera.position, i / 16);
    if (mine.tower ? towerSolid(q) : p.x < -80 && groundAt(q.x, q.z) + .45 > q.y || blocks.some(b => (!indoors || b.house !== indoors) && q.x > b.x0 - .2 && q.x < b.x1 + .2 && q.z > b.z0 - .2 && q.z < b.z1 + .2 && q.y < b.h + 1)) {
      camera.position.lerpVectors(look, camera.position, Math.max(.1, (i - 1) / 16)); break;
    }
  }
  if (menu === 'title' || intro > 0) {                // from the title view down to the player
    const [eye, to] = titleView(time), k = menu === 'title' ? 0 : 1 - smooth(intro, 0, 1); camera.position.lerpVectors(eye, camera.position.clone(), k); look.lerpVectors(to, look.clone(), k); if (!menu) intro = Math.max(0, intro - dt * .8);
  }
  if (seat) seatView(look, dt);
  throughTheirEyes(look, dt, time); glassView(look, dt);
  camera.lookAt(look); sky.position.set(camera.position.x, camera.position.y - 1.5, camera.position.z);
  if (shake > .01) {                                   // a short rattle when blows land
    camera.position.x += Math.sin(time * 71) * shake * .05; camera.position.y += Math.sin(time * 93) * shake * .045;
    camera.rotateZ(Math.sin(time * 83) * shake * .012); shake *= Math.exp(-9 * dt);
  }
  sight.value = camera.position.distanceTo(look);
  updateRoom(time); cullOutdoors();
  sun.position.set(p.x + sunAt.x, ground + sunAt.y, p.z + sunAt.z);
  sun.target.position.set(p.x, ground, p.z);
  updateBars(); if (MAP.open && MAP.drawn) markMap(time);
  updateImpact(dt);
}

