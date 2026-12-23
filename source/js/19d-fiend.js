// ---------- The thing in the dark wood ----------
// Only by night, only under the trees. It keeps behind a trunk, far off, and lets one eye round the bark; look
// straight at it and it is gone. When you walk it creeps after you on all fours; when you stop, so does it. It has
// heard people scream, and people call for help, and it does both nearly right. Then it runs.
const FIEND_STATES = ['gone', 'peek', 'creep', 'rise', 'chase', 'flee'], LANK = { leg: 1.42, arm: 1.5 }, FIEND_HP = 170;
const fiend = (() => {
  const model = makeCharacter({ style: 'man', fiend: true, rolled: true, skin: 0xd9b59a, hair: 0x1c1210, coat: 0x6a5638, accent: 0x5a4a34, hose: 0x46392e, stern: .3 });
  const f = makeActor(model, { x: -140, z: -110, fiend: true, bandit: true, armed: true, girth: .7, hp: FIEND_HP, max: FIEND_HP, state: 'gone', clock: 0, rest: 6, nerve: 0, out: 0, side: 1, low: 0, wild: 0, vx: 0, vz: 0, talk: 0, words: '', stops: [], stun: 0, gaze: 0, carry: null, tools: {}, quiet: 1e9, cool: 0, swipe: 0, call: 5, prey: null, inside: true });
  f.vox = 'm1'; f.woman = false; f.name = 'The Thing in the Wood'; f.seen = {}; f.grief = f.moodFor = f.stare = f.calm = 0; f.tone = .6; f.disarmed = true;
  f.group.add(model); scene.add(f.group); npcs.push(f); f.group.visible = false; return f;
})();
const hunting = f => f.state === 'rise' || f.state === 'chase';
const d0 = f => Math.hypot(f.x - hero.x, f.z - hero.z);
const reachable = a => !a.tower && a.x < -80 && !(a.down > 0) && !a.house;
function fiendVanish(f, rest) { f.state = 'gone'; f.inside = true; f.angry = false; f.prey = null; f.rest = rest; f.vx = f.vz = f.speed = 0; f.swipe = f.freeze = f.stun = 0; f.tree = null; }
// Whose eyes are where: from the camera behind each player (a.view: which way a friend's camera looks).
const viewer = a => { const q = a === mine ? yaw : a.view ?? a.heading + Math.PI; return { q, x: a === mine ? camera.position.x : a.x + Math.sin(q) * 4.5, z: a === mine ? camera.position.z : a.z + Math.cos(q) * 4.5 }; };
const offView = (a, x, z) => { const v = viewer(a); return Math.abs(angleGap(Math.atan2(x - v.x, z - v.z), v.q + Math.PI)); };
const watched = f => { let least = offView(mine, f.x, f.z); for (const a of friends) if (Math.hypot(a.x - f.x, a.z - f.z) < 45) least = Math.min(least, offView(a, f.x, f.z)); return least; };      // 0: somebody looks straight at it
// A trunk to hide behind, so far from the player and not too far from where it is now. It likes the corner of your
// eye: on the screen, but well off the middle, with nothing standing in between.
const straight = t => t[3] === 5 && t[2] > .3;           // old pines: an oak leans and forks, and gives it away
function hidingTree(f, near, away, from) {
  const good = [];
  for (const t of darkTrees) {
    const d = Math.hypot(t[0] - hero.x, t[1] - hero.z); if (d < near || d > away || t === f.tree || !straight(t)) continue;
    const off = offView(hero, t[0], t[1]), odd = Math.min(Math.abs(off - .42), 1.1);
    good.push([odd * (from ? 5 : 9) + Math.random() * 5 + (from ? Math.hypot(t[0] - f.x, t[1] - f.z) + Math.abs(d - (near + away) / 2) * .6 : 0), t]);
  }
  good.sort((a, b) => a[0] - b[0]); let best = null, least = Infinity; const v = viewer(hero);
  for (const [score, t] of good.slice(0, 10)) {
    const dx = t[0] - v.x, dz = t[1] - v.z, d = Math.hypot(dx, dz); let shut = 0;
    for (const o of darkTrees) { const k = ((o[0] - v.x) * dx + (o[1] - v.z) * dz) / d; if (o !== t && k > 1 && k < d - 1 && Math.abs((o[0] - v.x) * dz - (o[1] - v.z) * dx) / d < o[2] + .5) shut++; }
    if (score + shut * 4 < least) { least = score + shut * 4; best = t; }
  }
  return best;
}
const fiendWakes = () => { fiend.out = 0; fiend.state = 'rise'; fiend.clock = 1.15; fiend.angry = true; fiend.prey = hero; fiend.hunt = 0; };
function thinkFiend(f, dt) {
  if (f.rampage && !f.dead) return rampaging(f, dt);
  f.clock -= dt; f.stun -= dt; f.cool -= dt;
  if (f.dead) { f.vx = f.vz = f.speed = 0; if (f.dead.t < 1) { slide(f, dt); collide(f); } if (day.dark < .05 && (f.gone || d0(f) > 42)) { revive(f); f.gone = false; f.hp = f.max; fiendVanish(f, 10); } return; }
  const dx = hero.x - f.x, dz = hero.z - f.z, d = Math.hypot(dx, dz) || .01, toHero = Math.atan2(dx, dz), night = day.dark > .75;
  let vx = 0, vz = 0, face = toHero, turn = 6;
  if (f.state === 'gone') {
    f.inside = true; f.rest -= dt; if (!night) { f.hp = f.max; f.rest = Math.min(f.rest, 8); }
    if (night && f.rest <= 0 && reachable(hero) && (hero.base || 0) < 2 && inDarkwood(hero.x, hero.z) && gloom(hero.x, hero.z) > .12) {
      const t = hidingTree(f, 22, 34, false); f.rest = 1;
      if (t) { f.tree = t; f.state = 'peek'; f.clock = 1.5 + Math.random() * 2; f.look = false; f.out = f.caught = 0; f.gone = false; f.side = Math.random() < .5 ? -1 : 1; f.nerve = f.looks = 0; f.brave = 30 + Math.random() * 18; f.inside = false; f.x = t[0]; f.z = t[1]; f.base = 0; f.call = 5 + Math.random() * 6; f.prey = hero; behind(f, 1); f.heading = toHero; }
    }
    return;
  }
  if (!night && f.state !== 'flee') { f.state = 'flee'; f.clock = 9; }
  if (f.state === 'peek') {
    f.nerve += dt * (hero.drawn ? 1.3 : 1) * (hero.torch ? .85 : 1.15); f.angry = false; f.prey = hero;
    const off = watched(f), v = viewer(hero); face = Math.atan2(v.x - f.x, v.z - f.z); turn = 9;
    // Out by the breadth of an eye, over three slow seconds; then not a hair's movement. Look its way, or come nearer, and it slips back.
    f.caught = f.look && off < .16 ? (f.caught || 0) + dt : 0;
    if (f.look && (f.clock <= 0 || f.caught > f.nerveless || d < f.from - 2.4 || d > f.from + 7)) { f.look = false; f.clock = f.clock <= 0 || d > f.from + 7 ? 1.2 + Math.random() * 1.6 : 2.2 + Math.random() * 2.5; }
    else if (!f.look && f.clock <= 0 && off > .2 && d > 7) { f.look = true; f.clock = 6.5 + Math.random() * 5; f.from = d; f.nerveless = .3 + Math.random() * .45; f.looks = (f.looks || 0) + 1; if (Math.random() < .4) f.side = -f.side; }
    f.out = f.look ? f.side * Math.min(1, Math.max(0, f.out * f.side) + dt / 3.2) : Math.sign(f.out) * Math.max(0, Math.abs(f.out) - dt / .2); behind(f, Math.min(1, dt * 9));
    const near = Math.max(12, 26 - f.nerve * .5);
    if (d < 5.5 || f.nerve > f.brave && d < 17 || f.nerve > f.brave + 26 && d < 26) fiendWakes();      // only from close by
    else if (!reachable(hero) || !inDarkwood(hero.x, hero.z, 8) || d > 48) { if (d > 40) fiendVanish(f, 12); else { f.state = 'flee'; f.clock = 6; } }
    else if ((d > near + 4 || (hero.speed > .8 && f.nerve > 5)) && !f.out && !f.look && f.looks > 0 && off > .2) {
      const t = hidingTree(f, near, near + 9, true); if (t) { f.tree = t; f.state = 'creep'; f.clock = 11; f.looks = 0; }
    }
  } else if (f.state === 'creep') {
    f.nerve += dt; f.out = 0;
    const off = watched(f); f.gazed = off < .2 ? (f.gazed || 0) + dt : 0;
    const still = (hero.speed < .25 && d < 32 && f.nerve % 7 < 3.2) || (f.gazed > 0 && f.gazed < 3.5), [tx, tz] = hide(f);       // stands stock-still if you stop, or look
    if (still) f.clock += dt;
    if (Math.hypot(tx - f.x, tz - f.z) < .5) { f.state = 'peek'; f.look = false; f.clock = .8 + Math.random() * 1.5; f.side = Math.random() < .5 ? -1 : 1; }
    else if (f.clock <= 0) { f.clock = 6; f.tree = darkTrees.reduce((a, t) => straight(t) && Math.hypot(t[0] - f.x, t[1] - f.z) < Math.hypot(a[0] - f.x, a[1] - f.z) ? t : a, f.tree); }      // cannot get there: the nearest trunk will do
    else if (!still) { [vx, vz] = steer(f, tx, tz, d < 18 ? 2.3 : off > .75 ? 5 : 3.6); face = Math.atan2(vx, vz); turn = 7; }
    if (d < 5.5 || f.nerve > f.brave + 4 && d < 15) fiendWakes(); if (!reachable(hero)) { f.state = 'flee'; f.clock = 6; }
  } else if (f.state === 'rise') { turn = 9; if (f.clock <= 0) { f.state = 'chase'; f.cool = .3; } }
  else if (f.state === 'chase') {
    f.hunt += dt; f.angry = true; turn = f.swipe > 0 ? 3 : 10;
    if (f.stun > 0) f.swipe = 0;
    else {
      if (f.swipe > 0) {
        const was = f.swipe; f.swipe += dt; if (was < .4 && f.swipe >= .4 && d < 2.35 && Math.abs(facing(f, hero)) < 1 && together(f, hero) && hero.y < 1.1) hurt(hero, f, 13, {});
        if (f.swipe > .85) { f.swipe = 0; f.cool = .5 + Math.random() * .7; } if (d > 1.3 && f.swipe < .42) { vx = dx / d * 3; vz = dz / d * 3; }
      } else if (d < 2.1 && f.cool <= 0) f.swipe = .001;
      else if (d > 1.55) [vx, vz] = steer(f, hero.x, hero.z, f.hunt < 1.2 ? 3.9 : 5.35);
      else { vx = dz / d * f.side * 1.4; vz = -dx / d * f.side * 1.4; }
    }
    if (hero.down > 0 || !reachable(hero) || f.hunt > 45 || (!inDarkwood(hero.x, hero.z, 16) && d > 5)) { f.state = 'flee'; f.clock = 8; f.angry = false; f.swipe = 0; }
  } else if (f.state === 'flee') {
    f.angry = false; f.prey = null; const a = Math.atan2(-dx, -dz) + Math.sin(f.clock * 1.3) * .5; [vx, vz] = steer(f, f.x + Math.sin(a) * 9, f.z + Math.cos(a) * 9, 5.8); face = Math.atan2(vx, vz); turn = 9;
    if (d > 38 || f.clock <= 0) fiendVanish(f, 26 + Math.random() * 30);
  }
  turnTo(f, face, dt * turn);
  if (f.state !== 'peek') { const k = Math.min(1, dt * 7); f.vx += (vx - f.vx) * k; f.vz += (vz - f.vz) * k; f.x += f.vx * dt; f.z += f.vz * dt; f.speed = Math.hypot(f.vx, f.vz); fall(f, dt); slide(f, dt); collide(f); }
  else { f.vx = f.vz = 0; f.speed = 0; }
}
// The spot behind its tree, out of the player's sight, close against the bark.
function hide(f) { const [x, z, r] = f.tree, v = viewer(hero), dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz) || 1; return [x + dx / d * (r + .26), z + dz / d * (r + .26)]; }
function behind(f, k) { const [x, z] = hide(f); f.x += (x - f.x) * k; f.z += (z - f.z) * k; }
function fiendFalls(from) { if (net.guest) return; fiend.angry = false; fiend.prey = null; fiend.state = 'gone'; if (from === hero || from.friend) { deed(14, ''); toldAll('The wood is quiet again. For tonight'); } }
const toldAll = text => { note(text); };

// ----- Let loose: monsters that go for anyone at all -----
// summon('fiend' or 'grendel', x, z) puts one there, by day as well as by night; rampageOver() sends them all home.
// While n.rampage is true it hunts villagers and players alike. Villagers flee it (see dread in 19-npcs), guards fight it.
const oneOfUs = a => a === mine || !!a.friend;
const fairGame = (m, a) => a !== m && !a.rampage && !a.boss && !a.fiend && !a.grendel && !a.inside && !a.gone && !a.dead && !(a.down > 0) && !a.house && !a.tower && !a.swim && !(a.y > 2) && !!a.cave === !!m.cave && Math.abs((a.base || 0) - (m.base || 0)) < 3;
function quarry(m, dt, reach = 60) {                   // the nearest, but it does not change its mind every moment
  m.chosen = (m.chosen || 0) - dt; if (m.quarry && fairGame(m, m.quarry) && m.chosen > 0) return m.quarry;
  let best = null, least = reach;
  for (const list of [[mine], friends, npcs]) for (const a of list) { if (!fairGame(m, a)) continue; const d = Math.hypot(a.x - m.x, a.z - m.z) - (oneOfUs(a) ? 3 : 0); if (d < least) { least = d; best = a; } }
  m.chosen = 2.5 + Math.random() * 2; return m.quarry = best;
}
const maul = (from, victim, damage, move = {}) => asPlayer(oneOfUs(victim) ? victim : mine, () => hurt(victim, from, damage, move));
function summon(who, x, z) {
  const m = who === 'fiend' ? fiend : who === 'grendel' ? grendel : who; if (net.guest || !m) return null;
  if (m.dead) revive(m);
  Object.assign(m, { x, z, y: 0, vy: 0, vx: 0, vz: 0, kx: 0, kz: 0, base: groundAt(x, z), house: null, tower: null, cave: false, inside: false, gone: false, hp: m.max, stun: 0, freeze: 0, swipe: 0, rampage: true, quarry: null, chosen: 0, prey: null, angry: true, out: 0, hunt: 0, cool: 1 });
  if (m === fiend) { m.state = 'rise'; m.clock = 1.15; m.tree = null; } else if (m === grendel) grendelLoose(m);
  collide(m); burst(V(x, m.base + .2, z), 0x6a5a48, 26, 3.2); return m;
}
function rampageOver() {
  for (const m of npcs) if (m.rampage) { m.rampage = false; m.quarry = null; m.angry = false; if (m.dead) continue; if (m === fiend) { m.state = 'flee'; m.clock = 7; m.swipe = 0; } else if (m === grendel) grendelHome(m); }
}
function rampaging(f, dt) {
  f.clock -= dt; f.stun -= dt; f.cool -= dt; f.inside = f.gone = false; f.angry = true; f.prey = null;
  let vx = 0, vz = 0, turn = 10; const q = quarry(f, dt), to = q || mine, dx = to.x - f.x, dz = to.z - f.z, d = Math.hypot(dx, dz) || .01;
  if (f.state === 'rise') { if (f.clock <= 0) f.state = 'chase'; }
  else {
    f.state = 'chase';
    if (f.stun > 0) f.swipe = 0;
    else if (f.swipe > 0) {
      const was = f.swipe; f.swipe += dt; turn = 3; if (q && was < .4 && f.swipe >= .4 && d < 2.35 && Math.abs(facing(f, q)) < 1.1 && q.y < 1.1) maul(f, q, oneOfUs(q) ? 13 : 26);
      if (f.swipe > .85) { f.swipe = 0; f.cool = .4 + Math.random() * .6; } if (d > 1.3 && f.swipe < .42) { vx = dx / d * 3; vz = dz / d * 3; }
    } else if (q && d < 2.1 && f.cool <= 0) f.swipe = .001;
    else if (d > (q ? 1.55 : 6)) [vx, vz] = steer(f, to.x, to.z, q ? 5.35 : 3);
  }
  turnTo(f, Math.atan2(dx, dz), dt * turn);
  const k = Math.min(1, dt * 7); f.vx += (vx - f.vx) * k; f.vz += (vz - f.vz) * k; f.x += f.vx * dt; f.z += f.vz * dt; f.speed = Math.hypot(f.vx, f.vz); fall(f, dt); slide(f, dt); collide(f);
}

// ----- Pressed against a tree, one eye past the bark -----
// Everything here is measured from its own feet, facing whoever it hides from: z toward them, x to its left.
const BARK = .64, HEAD_OUT = [-.19, .018];             // the trunk at head height, as a share of the trunk you bump into; the middle of the face from the trunk's edge: hidden, showing
const spin3 = (x, y, z, order = 'XYZ') => Q().setFromEuler(new THREE.Euler(x, y, z, order));
// Bend a limb of two bones so that its end arrives at `to`, elbow toward `pole`. Q0, P0: the parent's turn and place.
function limbTo(upper, lower, Q0, P0, to, pole) {
  const from = upper.position.clone().applyQuaternion(Q0).add(P0), end = lower.userData.end, A = lower.position, a = A.length(), b = end.length(), way = to.clone().sub(from), d = clamp(way.length(), Math.abs(a - b) + .02, a + b - .004), dir = way.normalize();
  const out = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), back = Q0.clone().invert();
  const u = dir.clone().multiplyScalar(c).addScaledVector(out, Math.sqrt(1 - c * c)), f = dir.multiplyScalar(d).addScaledVector(u, -a).normalize();
  // Keep the joint a hinge: its front always faces the way it bends.
  let bend = f.clone().addScaledVector(u, -f.dot(u)); if (bend.lengthSq() < 1e-5) bend = out.clone().negate();
  const q1 = back.clone().multiply(basis(u, bend)).multiply(basis(A, V(0, 0, 1)).invert()), W = Q0.clone().multiply(q1), q2 = Q().setFromUnitVectors(end.clone().normalize(), f.applyQuaternion(W.clone().invert()));
  return [q1, q2, W.multiply(q2)];                     // both turns, and how the end is turned in the end
}
function roundTheTrunk(a, u, w, dt, time) {
  if (!a.tree || net.guest) { let near = 4; for (const t of darkTrees) { const d = Math.hypot(t[0] - a.x, t[1] - a.z) - t[2]; if (d < near && straight(t)) { near = d; a.tree = t; } } if (!a.tree) return; }
  const out = Math.abs(a.out), side = a.out ? Math.sign(a.out) : a.shy || 1, R = a.tree[2] * BARK, gap = Math.hypot(a.tree[0] - a.x, a.tree[1] - a.z); a.shy = side;
  const lean = out * out * (3 - 2 * out), grips = smooth(out, 0, .4), edge = R * (1 + gap / 22), roll = .3 * lean, face = edge + HEAD_OUT[0] + (HEAD_OUT[1] - HEAD_OUT[0]) * lean, neck = face - .17 * Math.sin(roll);
  const shift = Math.max(neck - .34, -(edge - .15)), tip = Math.asin(clamp((neck - shift) / .61, -.2, .8)), y = u.hips.position.y + .02;
  const P = V(side * shift * w, y, 0), H = spin3(0, side * .55, 0), T = spin3(0, 0, -side * tip).multiply(spin3(0, side * 1.25, 0)), C = V(0, .04, 0).applyQuaternion(H).add(P);
  u.hips.position.lerp(P, w); u.hips.quaternion.slerp(H, w); u.torso.quaternion.slerp(H.clone().invert().multiply(T), w);
  u.head.quaternion.slerp(T.clone().invert().multiply(spin3(.1, -side * .12, -side * roll, 'ZYX')), w);      // turned right back over the shoulder
  // The near hand comes round the trunk first, fingers flat along the bark, and stays there.
  const i = side > 0 ? 0 : 1, s = -side, arm = u.arms[i], q = -1.25 + grips * 1.7, n = V(side * Math.cos(q), 0, Math.sin(q)), along = V(-side * Math.sin(q), .32, Math.cos(q)).normalize();
  arm.elbow.userData.end ||= arm.wrist.position.clone();
  const hand = n.clone().multiplyScalar(R * 1.04 + .035).add(V(0, C.y + .57 * Math.cos(tip) - .19, gap));
  const [q1, q2, W] = limbTo(arm.shoulder, arm.elbow, T, C, hand, V(side * .3, -.9, -.4));
  const Y = along.negate(), X = n.multiplyScalar(s).addScaledVector(Y, -n.dot(Y)).normalize(), palm = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)));
  arm.shoulder.quaternion.slerp(q1, w); arm.elbow.quaternion.slerp(q2, w); arm.wrist.quaternion.slerp(W.invert().multiply(palm), w);
  const tap = Math.max(0, Math.sin(time * 1.1)) > .96 ? .12 * Math.sin(time * 30) : 0; arm.fingers.rotation.z = -s * (.42 + tap * w); arm.tips.rotation.z = -s * .55;
  const other = u.arms[1 - i]; other.shoulder.rotation.set(.1, 0, -s * .06); other.elbow.rotation.set(-.35, 0, 0);
}

// ----- Its body: long bones, moved by hand rather than by the villagers' walk -----
function fiendPose(a, dt, time) {
  if (a.freeze > 0) { a.freeze -= dt; dt = 0; }
  const u = a.model.userData, L1 = .42 * LANK.leg, L2 = .41 * LANK.leg, ease = r => Math.min(1, dt * r), s = a.state, P = Math.PI;
  if (net.guest) { a.riseFor = s === 'rise' ? (a.riseFor || 0) + dt : 0; if (s === 'chase' && a.prey && Math.hypot(a.prey.x - a.x, a.prey.z - a.z) < 2.1 && !(a.swipe > 0)) a.swipe = .001; if (a.swipe > 0) { a.swipe += dt; if (a.swipe > 1.3) a.swipe = 0; } }
  const cr = s === 'creep' ? 1 : 0, run = s === 'chase' || s === 'flee' ? smooth(a.speed, .6, 3.2) : 0;
  a.low += (cr - a.low) * ease(5); a.wild += (run - a.wild) * ease(9); a.high = (a.high || 0) + ((s === 'rise' ? 1 : 0) - (a.high || 0)) * ease(8); a.reel = (a.reel || 0) + ((a.stun > 0 ? 1 : 0) - (a.reel || 0)) * ease(12);
  if (dt > 0) { a.joltV += (-a.jolt * 170 - a.joltV * 13) * dt; a.jolt += a.joltV * dt; }
  a.phase += dt * (a.wild > .3 ? 8 + a.speed * 1.35 : a.speed * 2.6);
  const c = a.low * (a.dead ? 0 : 1), r = a.wild * (a.dead ? 0 : 1), still = (1 - c) * (1 - r), ph = a.phase, w = a.swipe || 0, up = w > 0 ? smooth(w, 0, .3) * (1 - smooth(w, .33, .46)) : 0, down = w > 0 ? smooth(w, .33, .46) * (1 - smooth(w, .6, .85)) : 0;
  const hug = a.hug = (a.hug || 0) + ((s === 'peek' ? 1 : 0) - (a.hug || 0)) * ease(s === 'peek' ? 5 : 12), twitch = Math.sin(time * 1.3) > .93 ? Math.sin(time * 47) * .09 * (1 - hug) : 0, breath = Math.sin(time * 2.6);
  const pitch = 1.32 * c + r * (.3 + .06 * Math.sin(ph * 2)) + still * .06 - a.reel * .2, body = c * .1 + r * (.2 + .08 * Math.sin(ph * 2 + 1)) + still * (.3 + breath * .015) - a.high * .55 - up * .35 + down * .65 - a.reel * .45 - a.jolt * .8;
  let drop = 0;
  u.legs.forEach((leg, i) => {
    const q = ph + i * P, side = i ? 1 : -1, back = Math.max(0, -Math.sin(q));
    const th = c * (1.28 + .34 * Math.cos(q)) + r * (.38 + 1.05 * Math.cos(q)) + still * (.34 + (i ? .1 : -.06)) + a.high * -.2, kn = c * (2.3 + .25 * Math.sin(q)) + r * (.34 + 1.55 * back) + still * (.62 + (i ? .08 : 0)) + a.high * -.45;
    leg.hip.rotation.set(-th - pitch, 0, side * (.55 * c + .1 * still + .12 * r), 'ZXY'); leg.knee.rotation.set(Math.max(0, kn), 0, 0); leg.foot.rotation.set(th - kn + r * (.5 * back + .2) + c * .5, 0, -side * .4 * c);
    drop = Math.max(drop, (L1 * Math.cos(th) + L2 * Math.cos(th - Math.max(0, kn))) * (1 - .1 * c));
  });
  const hipY = (a.dead ? 1.2 : drop + .13) + r * .1 * Math.abs(Math.sin(ph));
  u.hips.position.set(0, hipY, c * -.25); u.hips.rotation.set(pitch, r * .22 * Math.cos(ph), c * .1 * Math.sin(ph));
  u.torso.rotation.set(body, r * -.5 * Math.cos(ph) + c * .12 * Math.cos(ph), r * .2 * Math.sin(ph));
  u.head.rotation.set(-(pitch + body) * .92 + .08 * c + Math.sin(ph * 1.1) * .16 * r, twitch, (r * .32 * Math.sin(ph * .5) + (still + c) * .22 * Math.sin(time * .43) + twitch) * (a.dead ? 0 : 1));
  u.arms.forEach((arm, i) => {
    const side = i ? 1 : -1, q = ph + (i ? 0 : P), lift = c ? Math.max(0, Math.sin(q)) : 0, f = Math.sin(ph * 1.13 + i * 2.1), g = Math.cos(ph * .87 + i * 1.7);
    let x = c * (-pitch - body + .62 + .42 * Math.cos(q)) + r * (-1.35 + 1.75 * f) + still * (-.12 - .3 + breath * .02) - a.high * 1.7 - up * 2.4 - down * .5 + a.reel * .6, z = c * .5 + r * (.55 + .6 * g) + still * .1 + a.high * .75 + up * .4 + a.reel * .8, e = c * (-1.25 - .3 * lift) + r * (-.75 + .7 * Math.sin(ph * 1.6 + i * 2.6)) + still * -.42 - a.high * .5 - up * .7 - down * .15;
    arm.shoulder.rotation.set(x, 0, side * z); arm.elbow.rotation.set(Math.min(-.02, e), 0, 0); arm.wrist.rotation.set(r * .7 * Math.sin(ph * 2.1 + i) - c * 1.05, 0, 0);
    const curl = .12 + still * (.18 + .12 * Math.sin(time * 5 + i * 2)) + a.high * -.2 + up * .3; arm.fingers.rotation.z = -side * curl; arm.tips.rotation.z = -side * (curl + .25); arm.fingers.scale.set(1, 1.75, 1);      // fingers too long by half
  });
  if (hug > .01 && !a.dead) roundTheTrunk(a, u, hug, dt, time);
  const F = u.face; F.lids.forEach(l => l.scale.setScalar(a.dead ? 1 : .0001)); F.gape.scale.setScalar(.0001); F.tears.scale.setScalar(.0001); F.lips.forEach(l => l.scale.setScalar(.0001));
  F.brows.forEach((b, i) => { b.position.y = .163 + .006 * Math.sin(time * 1.9 + i); b.rotation.z = (i ? 1 : -1) * (a.high + r ? -.12 : .1); });
  a.group.position.set(a.x, a.y + (a.base || 0), a.z); a.group.rotation.set(0, a.heading, 0, 'XYZ');
  if (a.dead) fallDead(a, dt);
  smearLimbs(a, dt, 0);
}

// ----- What you hear -----
// Every clip it can use, by name (source/sounds/<name>.mp3, where they come from: SOURCES.md). To swap a sound, change the file or the name here.
const CRIES = {
  screams: ['scream1', 'scream2', 'scream3', 'scream4', 'scream5', 'scream6'],           // now and then, from far off among the trees
  words: ['lantern1', 'helpme1', 'lantern2', 'helpme2', 'lantern3', 'helpme3'],         // what it has heard lost people say
  start: ['shriek'],                                                                      // once, as it breaks cover
  chase: ['ragged1', 'ragged2', 'ragged3', 'ragged4']                                     // while it runs you down
};
// A sound out in the world: from its own direction, and duller the further off or the more behind you it is.
function playFrom(name, x, z, loud, reach, { rate = 1, dull = 1 } = {}) {
  const clip = sound.clips[name], ctx = sound.ctx; if (!clip || !sound.on) return null;
  const dx = x - mine.x, dz = z - mine.z, d = Math.hypot(dx, dz), near = Math.max(0, 1 - d / reach) ** 1.5, way = angleGap(Math.atan2(dx, dz), yaw + Math.PI); if (near * loud < .012) return null;
  const s = ctx.createBufferSource(), low = ctx.createBiquadFilter(), g = ctx.createGain(), pan = ctx.createStereoPanner();
  s.buffer = clip.buffer; s.playbackRate.value = rate; low.type = 'lowpass'; low.Q.value = .4; low.frequency.value = Math.max(320, 9000 * near * (1 - .35 * smooth(Math.abs(way), 1.4, 2.8))) * dull;
  pan.pan.value = clamp(-Math.sin(way) * Math.min(1, d / 5) * .9, -.9, .9); g.gain.value = loud * near * clip.level;
  s.connect(low).connect(g).connect(pan).connect(sound.master); s.start(); return { source: s, gain: g };
}
function another(list, f) { const fresh = list.filter(n => n !== f.lastCry && sound.clips[n]), n = fresh[Math.floor(Math.random() * fresh.length)] || list[0]; f.lastCry = n; return n; }
function fiendVoice(dt) {
  const f = fiend; if (!sound.ctx || !sound.on || f.inside || f.dead || mine.cave) { f.heardState = f.state; return; }
  if (f.state === 'rise' && f.heardState !== 'rise') { playFrom(CRIES.start[0], f.x, f.z, .95, 60, { dull: 1.6 }); f.call = 2.4; }
  if (f.state === 'peek' && (f.heardState || 'gone') === 'gone') f.call = Math.max(f.call, 5 + Math.random() * 6);
  f.heardState = f.state; f.call -= dt; if (f.call > 0) return;
  if (hunting(f)) { playFrom(another(CRIES.chase, f), f.x, f.z, .75, 45, { rate: .92 + Math.random() * .16, dull: 1.4 }); f.call = 1.7 + Math.random() * 1.8; }
  else if (f.state !== 'flee') { const words = f.spokeLast ? Math.random() < .25 : Math.random() < .6; f.spokeLast = words; playFrom(another(words ? CRIES.words : CRIES.screams, f), f.x, f.z, words ? .95 : .8, 62, { rate: words ? 1 : .94 + Math.random() * .1 }); f.call = 13 + Math.random() * 12; }
  else f.call = 1;
}

// ----- Through your own eyes -----
function throughTheirEyes(look, dt, time) {
  const f = fiend, hunted = !menu && !seat && f.prey === mine && hunting(f) && !f.inside && !f.dead && mine.down <= 0 && !lostInterest(f, dt);      // hook: gatehouse (lostInterest)
 
  if (hunted && !eyes.on) { eyes.on = true; eyes.turn = .7; pitch = .2; if (!eyes.told) { eyes.told = true; tell(touching ? 'It has seen you. Fight or run!' : 'It has seen you. Fight or run! Click once to look with the mouse'); } }
  eyes.off = hunted ? 0 : eyes.off + dt;
  if (eyes.on && (eyes.off > 1.1 || mine.down > 0)) { eyes.on = false; pitch = Math.max(pitch, .22); if (document.pointerLockElement && !aiming()) document.exitPointerLock(); }      // hook: gatehouse (aiming)
  if (eyes.on && eyes.turn > 0) { eyes.turn -= dt; yaw += Math.atan2(Math.sin(Math.atan2(mine.x - f.x, mine.z - f.z) - yaw), Math.cos(Math.atan2(mine.x - f.x, mine.z - f.z) - yaw)) * Math.min(1, dt * 9); }
  eyes.k = clamp(eyes.k + (eyes.on ? 3.4 : -2.6) * dt, 0, 1); const k = eyes.k * eyes.k * (3 - 2 * eyes.k), u = mine.model.userData;
  u.head.scale.setScalar(k > .82 && !mine.dead ? .001 : 1); if (u.cape) u.cape[0].scale.setScalar(k > .82 ? .001 : 1);
  const fov = 55 + 15 * k; if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (k <= 0) return;
  const step = mine.speed > .3 && mine.y === 0 ? Math.sin(mine.phase * 2) * .016 * Math.min(2, mine.speed / 2) : 0, tilt = pitch - .2, low = mine.move === 'roll' ? Math.sin(clamp(mine.t / .9, 0, 1) * Math.PI) * .75 : mine.guard ? .06 : 0;
  const eye = V(mine.x - Math.sin(yaw) * .13, (mine.base || 0) + mine.y + 1.66 + step - low, mine.z - Math.cos(yaw) * .13), to = V(eye.x - Math.sin(yaw) * Math.cos(tilt), eye.y - Math.sin(tilt), eye.z - Math.cos(yaw) * Math.cos(tilt));
  const from = camera.position.clone(), aim = look.clone().sub(from).normalize().lerp(to.sub(eye), k); camera.position.lerpVectors(from, eye, k); look.copy(camera.position).add(aim); camera.lookAt(look); sky.position.set(camera.position.x, camera.position.y - 1.5, camera.position.z);
}

// ----- Leaning out from the wizard's lookout: the whole map, nothing in the way -----
const glass = { on: false, k: 0 };
const atRail = () => mine.tower && mine.tower.zone === 'rim' && !(mine.down > 0);
function lookOut() { glass.on = !glass.on; if (glass.on) { yaw = Math.atan2(PEAK.x - mine.x, PEAK.z - mine.z); pitch = .34; glass.zoom = 60; } }
function glassView(look, dt) {
  if (glass.on && (!atRail() || menu || mine.speed > .6 || mine.move)) glass.on = false;
  glass.k = clamp(glass.k + (glass.on ? 1.8 : -2.6) * dt, 0, 1); if (glass.k <= 0) return;
  const k = glass.k * glass.k * (3 - 2 * glass.k), dx = -Math.sin(yaw), dz = -Math.cos(yaw), eye = V(PEAK.x + dx * 10.4, TOWER.deck + 2.3, PEAK.z + dz * 10.4), from = camera.position.clone();
  const aim = look.clone().sub(from).normalize().lerp(V(dx * Math.cos(pitch), -Math.sin(pitch), dz * Math.cos(pitch)), k); camera.position.lerpVectors(from, eye, k); look.copy(camera.position).add(aim); camera.lookAt(look); camera.fov = 55 + (glass.zoom - 55) * k; camera.updateProjectionMatrix(); sky.position.copy(camera.position);
}
