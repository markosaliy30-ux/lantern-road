// ---------- Bow and arrow, and hunting ----------
// Every player has a bow. Y takes it out or puts it away; with it out, the attack draws while it is held and looses when let go.
// An arrow belongs to the screen it was shot on: only that screen says what it hit. Friends see it fly (`shot`), and the host
// checks a guest's hits (`arrow`). The deer are each player's own, so nobody can take somebody else's.
const BOWNOCK = .22, BOWQUICK = .55, BOWFULL = 1.15, ARROW_G = 9, ARROW_FAR = 75;      // seconds: string in hand, the shortest draw, fully drawn; pull of the ground; metres
const bow = { want: false, out: false, t: -1, cool: 0, again: false, mouse: false, look: 0, near: 0, on: null, down: 0, skin: null, told: 0 };
const bowOut = () => bow.out, bowDraws = () => bow.t >= 0;
const noBow = () => mine.swim || mine.dive || mine.fall || mine.wet > .8 ? 'Not in the water' : seat || mine.down > 0 || mine.ride || mine.mount ? 'Not now' : mine.might ? 'Put the great weapon away first'
  : hideGame.phase ? 'No bows in hide and seek' : doomsday.on ? 'Not now' : holding(mine, 'barrel') || holding(mine, 'goose') || holding(mine, 'throne') ? 'Your hands are full' : '';
function toggleBow() {
  if (menu || desk) return; if (bow.want) return putBow(); const why = noBow(); if (why) return tell(why); if (busy(mine) && mine.move !== 'sheathe') return;
  bow.want = true; if (mine.drawn && !mine.move) start(mine, 'sheathe');
}
function putBow() {
  bow.want = false; bow.t = -1; bow.again = false; hold2(mine, 'draw', false); if (!bow.out) return;
  bow.out = false; hold2(mine, 'bow', false); aim.on = !!SAVE.lock; document.body.classList.remove('bowing'); pads.bow?.classList.remove('lit'); peal('cloth', .3, .9);
}
function takeBow() {
  bow.out = true; bow.cool = .2; bow.look = .6; mine.guard = false; holdGuard = false; hold2(mine, 'bow', true); aim.on = true; document.body.classList.add('bowing'); pads.bow?.classList.add('lit'); peal('cloth', .35, 1.15);
  if (!SAVE.toldBow) { save('toldBow', 1); tell(touching ? 'Hold the red button to draw, slide to aim, let go to shoot' : 'Hold F or the mouse button to draw, let go to shoot. Y puts the bow away'); }
}
function pullBow() { if (!bow.out || mine.down > 0) return; if (bow.t >= 0) return; if (bow.cool > 0 || mine.move) { bow.again = true; return; } bow.t = 0; bow.again = false; mine.act = null; hold2(mine, 'draw', true); peal('cloth', .22, 1.5); }
const pullHeld = () => bow.mouse || keys.has('KeyF') || keys.has('KeyJ') || !!pads.attack?.classList.contains('held');
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(type, e => { if (e.pointerType === 'mouse') bow.mouse = !!(e.buttons & 1); }, true);

// ----- What an arrow meets at a place on the plan. `met` says who or what. -----
const met = { kind: '', who: null }, metAt = V(0, 0, 0);
const arrowFloor = (x, z, cave) => cave ? caveFloor(x, z) : x < VALE.edge ? valeFloor(x, z) : lakeGap(x, z) < 0 ? LAKE.y : Math.max(groundAt(x, z), floorAt(x, z));
function meets(x, y, z, s) {                           // s: { by, cave, house, own }
  met.kind = ''; met.who = null; const at = (a, tall) => { const r = Math.max(.34, (a.girth || .55) * .68) * (a.size || 1), foot = (a.base || 0) + a.y; return (a.x - x) ** 2 + (a.z - z) ** 2 < r * r && y > foot - .1 && y < foot + tall * (a.size || 1); };
  for (const n of npcs) if (!n.inside && !n.gone && !n.dead && !n.cave === !s.cave && Math.abs(n.x - x) < 3 && at(n, n.tall || (n.boss ? 2.55 : 1.95))) { met.kind = 'body'; met.who = n; return true; }
  if (net.duel && !freeze.on) for (const a of company()) if (a !== s.by && !a.cave === !s.cave && !(a.down > 0) && at(a, 1.95)) { met.kind = 'body'; met.who = a; return true; }
  if (s.own && !vale.shown && !s.cave) for (const d of deer) if (!d.felled && d.kind !== 'fawn' && Math.abs(d.x - x) < 1.6 && Math.abs(d.z - z) < 1.6 && y < 2) {
    const k = d.group.scale.x, sn = Math.sin(d.heading), c = Math.cos(d.heading), ox = x - d.x, oz = z - d.z, long = (ox * sn + oz * c) / k, side = (ox * c - oz * sn) / k, h = y / k;
    if (Math.abs(side) < .3 && long > -.72 && long < .95 && h > .15 && h < (long > .35 ? 1.75 : 1.3)) { met.kind = 'deer'; met.who = d; return true; }
  }
  const floor = arrowFloor(x, z, s.cave);
  if (s.house) { const [lx, lz] = toLocal(s.house, x, z); if (Math.abs(lx) > s.house.w / 2 - .16 || Math.abs(lz) > s.house.d / 2 - .16 || y < SILL || y > SILL + STOREY * 2 || Math.abs(y - SILL - STOREY) < .08) { met.kind = 'wall'; return true; } return false; }
  if (x < VALE.edge ? y < 0 && floor < -.05 : !s.cave && (y < floor + .02 && lakeGap(x, z) < 0 || y < .1 && pondAt(x, z))) { met.kind = 'water'; return true; }
  if (y < floor) { met.kind = 'ground'; return true; }
  if (s.cave) { if (caveField(x, y, z) > 0) { met.kind = 'wall'; return true; } return false; }
  if (x < VALE.edge) { if (valeWood(x, y, z)) { met.kind = 'wood'; return true; } return false; }
  if (y > PEAK.H + .5 && Math.hypot(x - PEAK.x, z - PEAK.z) < TOWER.out && towerSolid(metAt.set(x, y, z)) || portcullis.y < 1.7 && Math.abs(x) < 3 && Math.abs(z - ARENA.gate) < .2 && y > portcullis.y) { met.kind = 'wall'; return true; }      // the wizard's tower, and the bars of the Warden's gate
  if (x > 380 && x < 620 && oakStone(x, y, z)) { met.kind = 'wall'; return true; }      // the round wall of Oakhaven
  for (const b of blocksAt(x, z)) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y < b.h + .4) { met.kind = 'wall'; return true; }
  if (valeWood(x, y, z)) { met.kind = 'wood'; return true; }
  return false;
}
const valeWood = (x, y, z) => { if (y < 4.2 + Math.max(0, groundAt(x, z))) for (const [ox, oz, r] of solidsNear(x, z)) if ((x - ox) ** 2 + (z - oz) ** 2 < r * r * .72) return true; return false; };      // trunks and posts
// Where the middle of the screen points, on the plan: the nearest thing there, or a point far away.
const aimDir = V(0, 0, 0), aimSpot = V(0, 0, 0);
function bowAim() {
  camera.getWorldDirection(aimDir); const s = { by: mine, cave: !!mine.cave, house: mine.house || null, own: true }; let t = Math.hypot(camera.position.x - mine.x, camera.position.z - mine.z) + .35;
  for (; t < ARROW_FAR; t += .3) { aimSpot.copy(camera.position).addScaledVector(aimDir, t); aimSpot.y -= riseAt(aimSpot); if (meets(aimSpot.x, aimSpot.y, aimSpot.z, s)) { bow.on = t < 50 && Math.hypot(aimSpot.x - mine.x, aimSpot.z - mine.z) < 46 && (met.kind === 'body' && !met.who.holy || met.kind === 'deer') ? met.who : null; return aimSpot; } }
  bow.on = null; return aimSpot;
}

// ----- Arrows in the air, and stuck where they came down -----
const ARROWS = 30, shots = Array.from({ length: ARROWS }, () => ({ state: 0, p: V(0, -90, 0), v: V(0, 0, 0), q: new THREE.Quaternion(), age: 0, by: null, own: false, cave: false, house: null, power: 0, far: 0 })); let nextShot = 0;
const arrowGeo = () => mergeGeometries([dress(new THREE.CylinderGeometry(.0095, .0095, .72, 5).rotateX(Math.PI / 2).translate(0, 0, -.4), 0xb98f5a), dress(new THREE.ConeGeometry(.02, .08, 4).rotateX(Math.PI / 2).translate(0, 0, -.02), 0xb8c0c8),
  ...[0, 1, 2].map(i => dress(box(.05, .006, .15).translate(.03, 0, -.66).rotateZ(Math.PI / 2 + i * Math.PI * 2 / 3), i ? 0xf0e8d6 : 0xb8322a))]);      // its point is at 0, it flies along +z
const arrowMesh = new THREE.InstancedMesh(arrowGeo(), bodyMaterial, ARROWS), streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: 0xf4ecd8, transparent: true, opacity: .3, depthWrite: false }), ARROWS);
arrowMesh.frustumCulled = streaks.frustumCulled = false; arrowMesh.layers.set(1); streaks.layers.enable(2); const arrowWarm = new THREE.Mesh(arrowMesh.geometry, bodyMaterial); arrowWarm.layers.set(1); arrowWarm.scale.setScalar(1e-4); arrowWarm.frustumCulled = false; scene.add(arrowMesh, streaks, arrowWarm);      // both are drawn for the first second, so nothing is prepared in the middle of a hunt
const shotScale = V(1, 1, 1), shotMatrix = new THREE.Matrix4(), shotWay = V(0, 0, 0), FORE = V(0, 0, 1), HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < ARROWS; i++) { arrowMesh.setMatrixAt(i, HIDDEN); streaks.setMatrixAt(i, HIDDEN); }
function newShot(by, p, v, isOwn, power) {
  const s = shots[nextShot]; nextShot = (nextShot + 1) % ARROWS; s.p.copy(p); s.v.copy(v); Object.assign(s, { state: 1, age: 0, by, own: isOwn, cave: !!by.cave, house: by.house || null, power, far: 0 }); return s;
}
const clearShots = () => { for (const s of shots) s.state = 0; };
function looseArrow() {
  const p = clamp((bow.t - BOWNOCK) / (BOWFULL - BOWNOCK), .35, 1), speed = 24 + 20 * p, way = yaw + Math.PI, k = mine.size || 1, to = bowAim(), from = V(mine.x + Math.sin(way) * .3, (mine.base || 0) + mine.y + 1.42 * k, mine.z + Math.cos(way) * .3);
  // The arrow rises just enough to come down where the crosshair is; past forty metres it falls short.
  const dx = to.x - from.x, dz = to.z - from.z, all = Math.hypot(dx, dz) || .01, D = Math.min(all, 40), dy = (to.y - from.y) * D / all, v = speed * speed, root = v * v - ARROW_G * (ARROW_G * D * D + 2 * dy * v);
  if ((dx * Math.sin(way) + dz * Math.cos(way)) < .5) shotWay.copy(aimDir); else { const up = root > 0 ? Math.atan((v - Math.sqrt(root)) / (ARROW_G * D)) : .7; shotWay.set(dx / all * Math.cos(up), Math.sin(up), dz / all * Math.cos(up)); }
  shotWay.multiplyScalar(speed); newShot(mine, from, shotWay, true, p);
  bow.t = -1; bow.cool = .42; bow.again = false; hold2(mine, 'draw', false); peal('swing', .4, 1.75); peal('ring', .05, .55);
  if (net.on) { const m = { k: 'shot', id: mine.id, o: [near2(from.x), near2(from.y), near2(from.z)], v: [near2(shotWay.x), near2(shotWay.y), near2(shotWay.z)] }; net.guest ? toHost(m) : toAll(m); }
  shake = Math.max(shake, .12);
}
const goodShot = (a, m) => a && a !== mine && !hideGame.phase && [m.o, m.v].every(l => Array.isArray(l) && l.length === 3 && l.every(num)) && Math.hypot(...m.v) < 60 && Math.hypot(m.o[0] - a.x, m.o[2] - a.z) < 6;
function seeShot(a, m) { a.aimUp = Math.atan2(m.v[1], Math.hypot(m.v[0], m.v[2])); if (!a.cave !== !mine.cave) return; newShot(a, V(...m.o), V(...m.v), false, 0); peal('swing', nearness(a.x, a.z, 26) * .3, 1.75); }
fromGuest.shot = (a, m) => {                           // the host: is it a shot they can have made?
  const now = performance.now() / 1000; if (!goodShot(a, m) || !holding(a, 'bow') || a.down > 0 || a.shotAt > now) return; a.shotAt = now + .8; (a.quiver ||= []).push(now); if (a.quiver.length > 4) a.quiver.shift();
  seeShot(a, m); toAll({ k: 'shot', id: a.id, o: m.o, v: m.v }, a.id);
};
fromHost.shot = m => { const a = byId(m.id); if (goodShot(a, m)) seeShot(a, m); };

// ----- A hit -----
const arrowPain = p => 4 + 23 * p;                     // 12 for a quick one, 27 fully drawn; a sword blow takes 20 to 32
// hurt() is made for blows at arm's length: whoever shot from afar is not pushed or stopped by it.
function arrowHurt(v, a, p) {
  if (v.boss && !v.rampage && !inCourtyard(a)) return burst(V(v.x, (v.base || 0) + 1.6, v.z), 0xcfd6de, 8, 2.4);      // the Warden is fought in his court, not from outside it
  const was = [a.freeze, a.kx, a.kz, a.jolt, a.joltV, a.joltDir, a.joltSide, a.move]; a.byArrow = true; a.move = null; a.struck?.clear();
  try { asPlayer(a, () => hurt(v, a, arrowPain(p), {})); } finally { a.byArrow = false; [a.freeze, a.kx, a.kz, a.jolt, a.joltV, a.joltDir, a.joltSide, a.move] = was; }
}
function strikeBody(s) {
  const v = met.who; if (!s.own) return; const heart = V(s.p.x, s.p.y, s.p.z); if (v.holy) return arrowHurt(v, mine, s.power);
  if (!net.guest) return arrowHurt(v, mine, s.power);
  if (v.friend || !v.dead) { v.freeze = .07; burst(heart, 0xe8d9b8, 5, 2.4); if (!v.friend) { bleed(heart, Math.atan2(s.v.x, s.v.z), 14); v.wince = { t: 0 }; } peal('hit', nearness(v.x, v.z, 40) * .5, 1.1); toHost({ k: 'arrow', i: v.friend ? -1 : npcs.indexOf(v), to: v.friend ? v.id : -1, p: near2(s.power) }); }
}
fromGuest.arrow = (a, m) => {                          // one hit for each shot that was seen, within reach of a bow
  const now = performance.now() / 1000, q = a.quiver ||= []; while (q.length && now - q[0] > 6) q.shift(); if (!q.length || !num(m.p) || hideGame.phase) return; q.shift(); const p = clamp(m.p, 0, 1), n = Number.isInteger(m.i) && npcs[m.i], fits = b => Math.hypot(b.x - a.x, b.z - a.z) < ARROW_FAR + 5 && !a.cave === !b.cave;
  if (n) { if (!n.inside && !n.dead && !n.gone && fits(n)) arrowHurt(n, a, p); return; }
  const b = byId(m.to); if (!net.duel || freeze.on || !b || b === a || b.down > 0 || !fits(b)) return; if (b === mine) hurt(mine, a, arrowPain(p), {}); else hurtFriend(b, a, arrowPain(p), {});
};
function flyShots(dt) {
  let any = false, flying = false;
  for (let i = 0; i < ARROWS; i++) {
    const s = shots[i]; if (!s.state) { if (s.shown) { s.shown = false; arrowMesh.setMatrixAt(i, HIDDEN); streaks.setMatrixAt(i, HIDDEN); any = true; } continue; }
    s.age += dt; s.shown = any = true;
    if (s.state === 1) {
      flying = true; const l = s.v.length(), n = Math.ceil(l * dt / .3), h = dt / Math.max(1, n);
      for (let k = 0; k < n && s.state === 1; k++) { s.p.addScaledVector(s.v, h); s.v.y -= ARROW_G * h; s.far += l * h; if (meets(s.p.x, s.p.y, s.p.z, s)) landShot(s); }
      if (s.age > 5) s.state = 0; s.q.setFromUnitVectors(FORE, shotWay.copy(s.v).normalize());
    } else if (s.age > 40) s.state = 0;
    const gap = Math.hypot(s.p.x - camera.position.x, s.p.z - camera.position.z), fat = Math.max(1, gap * .13), out = s.state === 2 ? clamp(40 - s.age, 0, 1) : 1;      // never thinner than the pixels it is drawn with
    arrowMesh.setMatrixAt(i, s.state ? shotMatrix.compose(s.p, s.q, shotScale.set(fat * out, fat * out, Math.max(1, fat * .35) * out)) : HIDDEN);
    streaks.setMatrixAt(i, s.state === 1 && s.far > 1.2 ? shotMatrix.compose(s.p, s.q, shotScale.set(.012 * fat, .012 * fat, Math.min(3.4, s.far))) : HIDDEN);
  }
  if (any) arrowMesh.instanceMatrix.needsUpdate = streaks.instanceMatrix.needsUpdate = true; if (wind.value > 0 && bow.warm === undefined) bow.warm = wind.value + 1; const warm = !(wind.value > bow.warm); arrowMesh.visible = warm || any; streaks.visible = warm || flying; arrowWarm.visible = warm;
}
function landShot(s) {
  const near = nearness(s.p.x, s.p.z, 30); s.state = 2; s.age = 0; shotWay.copy(s.v).normalize();
  if (met.kind === 'body') { s.state = 0; return strikeBody(s); }
  if (met.kind === 'deer') { s.state = 0; return hitDeer(met.who, s); }
  if (met.kind === 'water') { s.state = 0; burst(s.p, 0xcfe6f2, 12, 2.2); return void peal('splash', near * .5, 1.3); }
  s.p.addScaledVector(shotWay, met.kind === 'ground' ? .1 : .06); burst(s.p, met.kind === 'ground' ? 0x7a6442 : 0xc9a878, 5, 1.3); peal(met.kind === 'ground' ? 'step' : 'blow', near * .3, met.kind === 'ground' ? .8 : 1.8);
}

// ----- Deer -----
const NEEDS = { stag: 2, doe: 1 }, MEAT = { stag: 3, doe: 2 }, LIES = 200;
function hitDeer(d, s) {
  const way = s ? Math.atan2(s.v.x, s.v.z) : mine.heading, at = V(d.x, .9 * d.group.scale.x, d.z); d.wounds = (d.wounds || 0) + 1; d.healed = wind.value + 60;
  bleed(at, way, 10, .7); peal('hit', nearness(d.x, d.z, 45) * .6, 1.05); if (s) arrowIn(d, d.wounds - 1);
  for (const o of deer) if (!o.felled && Math.hypot(o.x - d.x, o.z - d.z) < 22) { o.scare = 3.4 + Math.random() * 2; o.from = mine; }
  if (d.wounds < NEEDS[d.kind]) return tell('The stag is hit. One more arrow');
  const side = Math.sin(way - d.heading) >= 0 ? 1 : -1; d.felled = { t: 0, side, speed: d.speed, sank: 0, at: wind.value }; d.scare = 0;      // it falls away from the arrow
  if (!SAVE.toldDeer2) { save('toldDeer2', 1); setTimeout(() => tell(touching ? 'Go to the deer and tap to take the meat' : 'Go to the deer and press T to take the meat'), 900); }
}
let arrowShape = null;
function arrowIn(d, i) {                               // the arrow stays in its side
  arrowShape ||= arrowMesh.geometry; const m = new THREE.Mesh(arrowShape, bodyMaterial), side = d.x === mine.x ? 1 : Math.sin(Math.atan2(mine.x - d.x, mine.z - d.z) - d.heading) >= 0 ? 1 : -1;
  m.layers.set(1); m.position.set(side * .06, .04 + i * .07, .16 - i * .3); m.rotation.set(0, -side * 1.35, 0); m.scale.set(1.3, 1.3, 1); d.body.add(m); (d.arrows ||= []).push(m);
}
function mendDeer(d) { d.wounds = 0; for (const m of d.arrows || []) m.parent?.remove(m); d.arrows = []; }
const wildReturn = d => { if (Math.hypot(d.home[0] - mine.x, d.home[1] - mine.z) < 130) { d.away2 = wind.value + 4; return true; } mendDeer(d); Object.assign(d, { away2: 0, felled: null, speed: 0, act: 'graze', until: 6, scare: 0 }); [d.x, d.z] = wildSpot(d.home[0], d.home[1], 8); d.tx = d.x; d.tz = d.z; d.group.rotation.set(0, d.heading, 0); d.tail.rotation.x = 0; return false; };      // hook: nature
function felledDeer(d, dt) {                           // called for each deer by updateDeer(); true: it is not walking about
  const f = d.felled; if (!f) { if (d.wounds && wind.value > d.healed) mendDeer(d); return false; }
  if (d.away2) {                                       // gone. Later another wanders in, somewhere you are not
    d.group.visible = false; if (wind.value < d.away2) return true; if (d.wild) return wildReturn(d); const old = deer.filter(o => !o.wild), h = old[Math.floor(Math.random() * old.length)].home, [x, z] = spot(1, () => [h[0] + between(-6, 6), h[1] + between(-6, 6)]);
    if (Math.hypot(x - mine.x, z - mine.z) < 80) { d.away2 = wind.value + 3; return true; }
    mendDeer(d); Object.assign(d, { away2: 0, felled: null, x, z, tx: x, tz: z, home: [h[0], h[1]], speed: 0, act: 'graze', until: 6, scare: 0 }); d.group.rotation.set(0, d.heading, 0); d.group.scale.setScalar(d.kind === 'stag' ? 1.12 : .98); d.tail.rotation.x = 0; return false;
  }
  f.t += dt; if (f.taken || wind.value - f.at > LIES) f.sank += dt * .8; if (f.sank > 1) { d.away2 = wind.value + 110 + Math.random() * 60; return true; }
  const away = Math.hypot(d.x - mine.x, d.z - mine.z); d.group.visible = away < (d.wild ? 125 : 78) && !mine.cave; if (!d.group.visible) return true; d.mesh.onAway(Math.hypot(d.x - camera.position.x, d.z - camera.position.z));
  f.speed *= Math.exp(-dt * 3.2); d.x += Math.sin(d.heading) * f.speed * dt; d.z += Math.cos(d.heading) * f.speed * dt; if (f.speed > .1) collide(d);
  // Knees first, then over onto the side.
  const kneel = smooth(f.t, 0, .32), k = smooth(f.t, .16, .78), over = k * k * 1.5 * f.side, settle = Math.sin(Math.max(0, f.t - .78) * 16) * .04 * Math.exp(-Math.max(0, f.t - .78) * 7), r = over + settle * f.side, size = d.group.scale.x, h = (.86 - .3 * kneel * (1 - k)) * (1 - k) + .15 * k, c = Math.cos(d.heading), s = Math.sin(d.heading), off = Math.sin(r) * .5;
  d.body.position.y = .86; d.body.rotation.x += (.12 * kneel * (1 - k) - d.body.rotation.x) * Math.min(1, dt * 8); d.group.rotation.set(0, d.heading, r); d.group.position.set(d.x + c * off * size, (h - Math.cos(r) * .86 - f.sank * .5) * size, d.z - s * off * size);
  const e = Math.min(1, dt * 7); d.legs.forEach((l, i) => { const front = i < 2; l.top.rotation.x += ((front ? -.5 - (i % 2) * .25 : .35 + (i % 2) * .2) - l.top.rotation.x) * e; l.joint.rotation.x += ((front ? .75 : -.6) - l.joint.rotation.x) * e; });
  d.neck.rotation.x += (.78 - d.neck.rotation.x) * e; d.neck.rotation.y += (0 - d.neck.rotation.y) * e; d.neck.rotation.z += (-.1 * f.side - d.neck.rotation.z) * e; d.head.rotation.x += (-.1 - d.head.rotation.x) * e; d.tail.rotation.x += (.2 - d.tail.rotation.x) * e;
  if (!f.thud && f.t > .7) { f.thud = true; burst(V(d.x, .08, d.z), 0x9a8462, 12, 1.8); peal('land', nearness(d.x, d.z, 30) * .6, .75); }
  return true;
}
ACTS.gather = (u, w, t, feet) => { kneelDown(u, w, feet); const s = Math.sin(t * 9); u.torso.rotation.x += (.5 + s * .04) * w; u.head.rotation.x += .3 * w; arm0(u, -.1 + s * .05, -.12, .46, w, .8); arm1(u, .12, -.14, .44, w, .4); };
const meatNear = () => { if (vale.shown || mine.house || mine.cave || mine.y > .5) return null; let best = null, least = 2.1; for (const d of deer) if (d.felled && !d.away2 && !d.felled.taken && d.felled.t > .9) { const q = Math.hypot(d.x - mine.x, d.z - mine.z); if (q < least) { least = q; best = d; } } return best; };
USES.push([() => !bow.skin && meatNear() ? 'Take the meat' : '', () => { const d = meatNear(); if (!d || bow.t >= 0) return; bow.skin = { d, t: 0 }; mine.speed = 0; mine.heading = heading = Math.atan2(d.x - mine.x, d.z - mine.z); mine.act = { name: 'gather', length: 1.7, t: 0 }; peal('cloth', .35, .8); }]);
function skinDeer(dt) {
  const k = bow.skin, f = k.d.felled; k.t += dt; if (!f || f.taken || mine.move || mine.down > 0 || mine.speed > 1.2) { bow.skin = null; if (mine.act?.name === 'gather') mine.act = null; return; }
  if (k.t < 1.3) return; bow.skin = null; f.taken = true; const n = MEAT[k.d.kind]; bag.meat += n; keepBag(); peal('cloth', .3, 1.2); did('deer'); if (typeof showFood === 'function') showFood();
  tell(SAVE.toldMeat ? n + ' pieces of meat. You carry ' + bag.meat : 'You have ' + n + ' pieces of meat. Sell them at a market stall in town'); save('toldMeat', 1);
}
function cutDeer() {                                   // a sword does it as well, if you can get that close
  const m = mine.move && MOVES[mine.move]; if (!m?.hit || mine.t < m.hit[0] || mine.t > m.hit[1] || vale.shown || mine.house) return;
  for (const d of deer) if (!d.felled && d.kind !== 'fawn' && !mine.struck.has(d)) { const dx = d.x - mine.x, dz = d.z - mine.z, q = Math.hypot(dx, dz); if (q < (m.reach || 1.95) * (mine.size || 1) + .5 && (Math.sin(mine.heading) * dx + Math.cos(mine.heading) * dz) / (q || 1) > (m.narrow || .25) && mine.y < 1.5) { mine.struck.add(d); mine.freeze = .06; hitDeer(d, null); } }
}

// ----- Each frame -----
const markEl = $('mark'), meatEl = $('meatmark');
function markMeat() {                                  // a small arrow over what you have shot: the grass is high
  let best = null, least = 70; if (!vale.shown && !mine.house && !mine.cave) for (const d of deer) if (d.felled && !d.away2 && !d.felled.taken && d.felled.t > .8) { const q = Math.hypot(d.x - mine.x, d.z - mine.z); if (q < least) { least = q; best = d; } }
  const p = best && least > 2.1 && onScreen(spotAt.set(best.x, 1.1, best.z)), seen = p && p.z <= 1; show2(meatEl, 'hidden', !seen); if (seen) show2(meatEl, 'transform', `translate(-50%,-100%) translate(${Math.round((p.x + 1) / 2 * innerWidth)}px,${Math.round((1 - p.y) / 2 * innerHeight)}px)`);
}
EACH.push(dt => {
  if (doomsday.ruined || mine.cave !== bow.cave) { bow.cave = mine.cave; clearShots(); }      // hook: nuke; another world under the ground
  if (bow.want && noBow()) putBow(); else if (bow.out && (mine.drawn || mine.move === 'draw')) putBow(); else if (bow.want && !bow.out) { if (!mine.drawn && !mine.move) takeBow(); else if (mine.move !== 'sheathe') bow.want = false; }
  bow.cool -= dt; if (bow.out) {
    if (bow.look > 0) { bow.look -= dt; if (pitch > .09) pitch += (.09 - pitch) * Math.min(1, dt * 6); }      // look ahead, not at the ground
    if (menu || desk || mine.move || mine.down > 0) { if (bow.t >= 0) { bow.t = -1; hold2(mine, 'draw', false); } if (menu || desk) bow.again = false; }
    else if (bow.t >= 0) { bow.t += dt; if (bow.t >= BOWQUICK && !pullHeld()) looseArrow(); } else if (bow.again && bow.cool <= 0) pullBow();
    if ((bow.down -= dt) <= 0) { bow.down = .12; bowAim(); }
    const g = bow.t < 0 ? 1 : 1 - smooth(bow.t, BOWNOCK, BOWFULL); show2(markEl, 'transform', `translate(-50%,-50%) scale(${(.72 + .4 * g).toFixed(2)})`); show2(markEl, 'color', bow.on ? '#ffb03a' : bow.t > BOWFULL ? '#fff' : '#f6e6be');
  }
  bow.near += ((bow.t > BOWNOCK ? 1 : bow.out ? .35 : 0) - bow.near) * Math.min(1, dt * 5);
  if (bow.skin) skinDeer(dt); cutDeer(); flyShots(dt); markMeat();
  if (!SAVE.toldDeer && !bow.out && !menu && !hideGame.phase && !vale.shown && !mine.cave && !mine.house && (bow.told -= dt) <= 0) { bow.told = 1; if (deer.some(d => !d.felled && d.group.visible && Math.hypot(d.x - mine.x, d.z - mine.z) < 26)) { save('toldDeer', 1); tell(touching ? 'Deer! Tap the bow at the top to hunt' : 'Deer! Press Y for your bow'); } }
});

// ----- The bow in the hand -----
const BEND = [[0, .016], [.12, .014], [.26, -.008], [.4, -.05], [.53, -.1], [.62, -.142], [.68, -.128]], TIPZ = -.142, TIPY = .625;      // the shape of a limb: up, and back toward the archer
function makeBow() {
  const wood = [], g = new THREE.Group();
  for (const s of [-1, 1]) for (let i = 0; i < BEND.length - 1; i++) { const [y, z] = BEND[i], [Y, Z] = BEND[i + 1], r = .0185 - i * .0019; wood.push(dress(limb(V(0, s * y, z), V(0, s * Y, Z), r, r - .0018), i === 5 ? 0xe6dabc : i % 2 ? 0x9a6430 : 0x87542a)); }
  wood.push(dress(new THREE.CylinderGeometry(.024, .024, .15, 7).translate(0, 0, .014), 0x4a2c1a, ['leather', 2, 30])); for (const y of [-.085, .085]) wood.push(dress(new THREE.CylinderGeometry(.026, .026, .016, 7).translate(0, y, .014), 0xb9964e));
  const body = prop(wood), string = prop([-1, 1].map(s => dress(limb(V(0, s * TIPY, 0), V(0, 0, -1), .0065, .0065), 0xefe6d0))), arrow = new THREE.Mesh(arrowMesh.geometry, bodyMaterial); body.visible = string.visible = true; string.castShadow = false; arrow.layers.set(1); arrow.visible = false;
  g.add(body, string, arrow); g.position.set(.012, -.062, .012); return { g, body, string, arrow };
}
const makeQuiver = () => { const q = prop([dress(new THREE.CylinderGeometry(.062, .046, .46, 8), 0x6a3f24, ['leather', 3, 12]), dress(new THREE.CylinderGeometry(.067, .067, .03, 8).translate(0, .22, 0), 0xb9964e), dress(new THREE.CylinderGeometry(.053, .05, .03, 8).translate(0, -.17, 0), 0x3d291c),
  ...[[-.025, .02], [.028, .012], [0, -.028], [.004, .03], [-.03, -.016]].flatMap(([x, z], i) => [dress(new THREE.CylinderGeometry(.006, .006, .2, 4).translate(x, .28, z), 0xb98f5a), dress(box(.034, .1, .006).rotateY(i * 1.3).translate(x, .34, z), i % 2 ? 0xb8322a : 0xf0e8d6)])]);
  q.position.set(-.07, .27, -.2); q.rotation.set(.12, 0, .5); q.visible = true; return q; };
const bowWay = V(0, 0, 0), bowUp = V(0, 0, 0), bowPalm = V(0, 0, 0), bowHand = V(0, 0, 0), bowBack = V(0, 0, 0), bowQ = Q(), restQ = Q(), CHEEK = V(-.085, .6, .13), QUIVER = V(-.2, .8, -.1);
POSES.push((a, dt, time) => {
  const u = a.model.userData, on = holding(a, 'bow') && !a.dead && !(a.down > 0) && !(a.guise >= 0); a.bowK = clamp((a.bowK || 0) + (on ? 5 : -7) * dt, 0, 1);
  if (!u.bow) { if (!on) return; u.bow = makeBow(); u.arms[1].wrist.add(u.bow.g); u.quiver = makeQuiver(); u.torso.add(u.quiver); }
  const B = u.bow; B.g.visible = u.quiver.visible = a.bowK > .3; if (a.bowK <= 0) { a.pullT = a.loosed = a.raise = 0; return; }
  if (u.torch) u.torch.visible = false; a.idle = 0; a.pullT ||= 0; const k = smooth(a.bowK, 0, 1), pulls = on && holding(a, 'draw');
  if (pulls) { a.pullT = (a.pullT || 0) + dt; a.loosed = 0; } else if (a.pullT > 0) { a.loosed = a.pullT > BOWQUICK * .8 ? .42 : 0; a.pullT = 0; } a.loosed = Math.max(0, (a.loosed || 0) - dt);
  a.raise = (a.raise || 0) + ((pulls || a.loosed > .12 ? 1 : 0) - (a.raise || 0)) * (1 - Math.exp(-dt * (pulls ? 13 : 7))); const r = a.raise * k, t = a.pullT, p = .8 * smooth(t, BOWNOCK, BOWQUICK) + .2 * smooth(t, BOWQUICK, BOWFULL);
  const e = a === mine ? clamp(Math.asin(clamp(aimDir.y, -1, 1)) + .04, -.9, .9) : a.aimUp || 0; a.tiltUp = (a.tiltUp || 0) + (e - (a.tiltUp || 0)) * Math.min(1, dt * 9); const up = a.tiltUp * r;
  // Side-on: the left shoulder leads and the head looks along the arrow.
  u.torso.rotation.y += (-1.02 - u.torso.rotation.y) * r; u.torso.rotation.x += (.04 - u.torso.rotation.x) * r * .8; u.torso.rotation.z += up * .55; u.head.rotation.y += (.92 - u.head.rotation.y) * r; u.head.rotation.x += (-up * .7 + .02 - u.head.rotation.x) * r; u.head.rotation.z += .1 * r;
  bowWay.set(Math.sin(a.heading) * Math.cos(up), Math.sin(up), Math.cos(a.heading) * Math.cos(up)); bowQ.copy(a.group.quaternion).multiply(u.hips.quaternion).multiply(u.torso.quaternion).invert(); bowWay.applyQuaternion(bowQ);
  bowUp.set(0, 1, 0).applyQuaternion(bowQ); bowUp.addScaledVector(bowWay, -bowUp.dot(bowWay)).normalize(); bowUp.applyAxisAngle(bowWay, .16);
  // Bow hand: low at the side while walking, then straight out toward the mark.
  const run = smooth(a.speed, 2.1, 4.4), sway = Math.cos(a.phase) * Math.min(1, a.speed) * .05; bowHand.copy(CHEEK).addScaledVector(bowWay, .68); bowPalm.set(.39, -.15 + run * .1, .1 + sway + run * .08).lerp(bowHand, r); const left = u.arms[1], right = u.arms[0];
  reach(left, 1, bowPalm, k * (.9 + .1 * r), .9 - .5 * r); restQ.copy(basis(bowBack.set(.34, .52, .8 - run * .2), bowHand.set(.2, -1, .2))); bowQ.copy(basis(bowUp, bowWay)); restQ.slerp(bowQ, r); bowUp.set(0, 1, 0).applyQuaternion(restQ); grip(left, 1, bowUp, k, 1.35);
  B.g.quaternion.copy(left.shoulder.quaternion).multiply(left.elbow.quaternion).multiply(left.wrist.quaternion).invert().multiply(restQ);
  // The limbs come back as the string is pulled; let go, it trembles.
  const twang = a.loosed > .1 ? Math.sin((.42 - a.loosed) * 60) * .05 * Math.exp(-(.42 - a.loosed) * 12) : 0, tip = TIPZ * (1 + .55 * p), tall = 1 - .07 * p, nock = tip - .012 - Math.max(0, p * .42 + twang);
  B.body.scale.set(1, tall, 1 + .55 * p); B.string.position.z = tip; B.string.scale.set(1, tall, tip - nock); B.arrow.visible = pulls && t > .1; B.arrow.position.z = nock + .76; B.arrow.scale.set(1.25, 1.25, 1);
  // String hand: an arrow from over the shoulder, onto the string, back to the cheek, and open.
  if (r > .02) {
    bowBack.set(0, 0, nock).applyQuaternion(restQ).add(bowPalm); if (pulls && t < BOWNOCK) bowBack.lerp(QUIVER, 1 - smooth(t, .05, BOWNOCK)); else if (!pulls) { const o = clamp((.42 - a.loosed) / .3, 0, 1); bowBack.copy(CHEEK).addScaledVector(bowWay, .02 - .16 * smooth(o, 0, .4)).lerp(QUIVER, smooth(o, .5, 1) * .5); }
    reach(right, -1, bowBack, r, 2.4); grip(right, -1, null, pulls ? .75 : .1);
  }
});
