// ---------- The player: what the hands on the keys become ----------
const SPEED = { walk: 3.3, run: 5.4, guard: 1.7, lock: 3.0, wind: 1.1 }, PARRY = .19;
const film = { on: false, shot: null };                // while the picture belongs to a scene nobody can act; shot(dt) then moves the camera (and cam.fov)
const canAct = () => ['wake', 'gate', 'hall', 'dare', 'fight', 'won', 'town'].includes(game.stage) && !film.on;
function newPlayer(id, name, local = false, look = {}) {
  const n = players.length, model = makeHero({ ...HERO_LOOKS[n % HERO_LOOKS.length], ...look });
  const p = makeActor(model, { id, name, local, remote: !local, x: PLACE.wake.x, z: PLACE.wake.z, heading: Math.PI, hp: 100, max: 100, dead: false, stance: STANCES.ready, stanceName: 'ready', trail: true, tumble: heroTumble, gripL: .14, lookRate: 9,
    input: { mx: 0, mz: 0, attack: false, block: false, roll: false, lock: false, run: false }, was: {}, buffer: null, held: 0, blockAt: -9, blockGap: 9, guarding: false, unhurt: 9, mercy: 0, tired: 0, locked: false, charge: 0, streak: makeStreak(0), struck: new Set(), kx: 0, kz: 0 });
  players.push(p); return p;
}
const addPlayer = (id, name) => newPlayer(id, name);
function removePlayer(p) { const i = players.indexOf(p); if (i < 1) return; scene.remove(p.group, p.u.cloak.mesh, p.streak.mesh, p.u.axe); p.u.cloak.mesh.geometry.dispose(); p.streak.mesh.geometry.dispose(); dropModel(p.model); players.splice(i, 1); if (game.stage === 'fight' && !net.guest && !alive().length) allFell(); }
const alive = () => players.filter(p => !p.dead), inMove = p => p.move && MOVES[p.move], isFree = p => { const m = inMove(p); return !m || m.free !== undefined && p.t >= m.free; };
const safeNow = p => { const m = inMove(p); return p.dead || p.mercy > 0 || !!(m?.roll && p.t >= m.safe[0] && p.t < m.safe[1] - (p.tired > 2.6 ? .15 : 0)) || !!(m?.lie && p.t > .15 && p.t < 1.2); };
const want = (p, what) => { p.buffer = { what, t: .3 }; };

function updatePlayer(p, dt) {
  if (p.freeze > 0) return animatePlayer(p, dt);        // everything holds its breath with the blow
  const i = p.input, m = inMove(p), acting = canAct() && !p.dead, was = p.was; p.mercy = Math.max(0, p.mercy - dt); p.tired = Math.max(0, p.tired - dt * .85); p.blockGap += dt;
  if (acting) {
    if (i.attack && !was.attack) want(p, 'attack'); if (i.roll && !was.roll) want(p, 'roll'); if (i.lock && !was.lock) p.locked = !p.locked && king.awake;
    if (i.block && !was.block) { p.quickBlock = p.blockGap < .36; p.blockGap = 0; p.blockAt = game.time; }
    p.held = i.attack ? p.held + dt : 0;
  } else p.buffer = null;
  Object.assign(was, i); if (p.buffer && (p.buffer.t -= dt) <= 0) p.buffer = null; if (p.locked && !king.awake) p.locked = false;
  const mx = acting ? i.mx : 0, mz = acting ? i.mz : 0, push = Math.min(1, Math.hypot(mx, mz)), way = Math.atan2(mx, mz), far = Math.hypot(king.x - p.x, king.z - p.z), toKing = Math.atan2(king.x - p.x, king.z - p.z), locked = p.locked && king.awake;
  // ----- A move already going on -----
  if (m) {
    p.t += dt * p.rate; const t = p.t;
    if (m.go && t > m.go[0] && t <= m.go[1] && (!king.awake || far > king.girth + .75)) { const k = dt * p.rate / (m.go[1] - m.go[0]) * m.go[2]; p.x += Math.sin(p.heading) * k; p.z += Math.cos(p.heading) * k; }
    if (m.hit && t < m.hit[0] && king.awake && (locked || far < 3.4)) p.heading += clamp(angleTo(p.heading, toKing), -dt * 9, dt * 9);
    if (m.hit && t < m.hit[0] && p.softWay != null) p.heading += clamp(angleTo(p.heading, p.softWay), -dt * 9, dt * 9);      // a thief close by (58)
    if (m.roll) { const u = clamp(t / .56, 0, 1), v = 7.6 * (1 - .75 * u * u) * (t < .62 ? 1 : .2); p.x += Math.sin(p.rollWay) * v * dt; p.z += Math.cos(p.rollWay) * v * dt; }
    if (m.hit && m.next && i.attack && p.held > .17 && t > .15 && t < m.hit[0]) { act(p, 'axeWind', { blend: .16 }); p.charge = 0; }      // still held down: this becomes the great blow
    if (p.move === 'axeWind') { p.charge += dt; if (!i.attack || p.charge > 1.5 || !acting) { p.power = clamp(p.charge / .85, 0, 1); act(p, 'axeHeavy', { blend: .08 }); emit('swing', p, true); p.swung = true; p.thud = false; p.struck.clear(); } }
    const n = inMove(p); if (n.hit) {
      if (!p.swung && p.t > n.hit[0] - .08) { p.swung = true; emit('swing', p, !!n.heavy); }
      if (p.t >= n.hit[0] && p.t <= n.hit[1] + .02 && !p.struck.has('king') && game.stage !== 'town') hitKing(p, n);
      if (game.stage === 'town' && p.t >= n.hit[0] && p.t <= n.hit[1] + .02) emit('townSwing', p, n);
      if (n.heavy && p.t >= n.hit[1] - .02 && !p.thud) { p.thud = true; const [x, z] = outAt(p, 0, 1.2); dust(x, z, n.great ? 14 : 7, .2); emit('blow', V(x, 0, z), n.great ? .5 : .25); if (p === me()) shake(n.great ? .3 : .16); }
    }
    if (p.move && p.t >= inMove(p).length) { p.move = null; p.settle = .22; }
  }
  // ----- What may begin now -----
  if (acting && p.buffer) {
    const now = inMove(p), free = isFree(p), what = p.buffer.what;
    if (what === 'roll' && (free || now.charge || now.hit && p.t < now.hit[0] - .06 && p.t < .14)) {
      p.buffer = null; p.rollWay = push > .15 ? way : p.heading + Math.PI; p.tired += 1; p.guarding = false; watchHabit(p, 'roll', angleTo(toKing, p.rollWay)); p.heading = p.rollWay; act(p, 'roll', { blend: .05, rate: p.tired > 2.6 ? .88 : 1 }); emit('roll', p);
    } else if (what === 'attack' && (free || now.cut !== undefined && p.t >= now.cut)) {
      p.buffer = null; p.guarding = false; const next = now?.next && p.t > now.hit[0] ? now.next : p.first || 'axe1'; if (push > .2 && !locked && !(king.awake && far < 3)) p.heading = way; act(p, next, { blend: .06 }); p.struck.clear(); p.swung = p.thud = false; p.combo = next === (p.first || 'axe1') ? 1 : (p.combo || 1) + 1;
    }
  }
  if (p.move && inMove(p).free !== undefined && isFree(p) && acting && !p.buffer && (push > .2 || i.block)) { p.move = null; p.settle = .2; }      // walking off cuts the end of a move short
  const winding = p.move === 'axeWind', loose = !p.move || winding; p.guarding = acting && i.block && !p.move; if (p.guarding) watchHabit(p, 'guard', dt);
  // ----- Walking -----
  const speed = acting && loose && push > .05 ? push * (winding ? SPEED.wind : p.guarding ? SPEED.guard : i.run ? SPEED.run : locked ? SPEED.lock : SPEED.walk) : 0, e = 1 - Math.exp(-dt * 14);
  p.vx += (Math.sin(way) * speed - p.vx) * e; p.vz += (Math.cos(way) * speed - p.vz) * e; if (!loose) p.vx = p.vz = 0;
  p.x += (p.vx + p.kx) * dt; p.z += (p.vz + p.kz) * dt; const drag = Math.exp(-dt * 7); p.kx *= drag; p.kz *= drag; p.speed = Math.hypot(p.vx, p.vz); p.run += (smooth(p.speed, 3.5, 5) - p.run) * (1 - Math.exp(-dt * 10));
  if (loose && !p.dead) { const to = locked && !(i.run && push > .2 && !p.guarding) || (p.guarding || winding) && king.awake && far < 6 ? toKing : p.faceWay != null && !(i.run && push > .2) ? p.faceWay : push > .1 ? way : p.heading; p.heading += angleTo(p.heading, to) * (1 - Math.exp(-dt * 13)); }
  if (p.speed > .1) { const d = angleTo(p.heading, Math.atan2(p.vx, p.vz)); p.along[0] = Math.sin(d); p.along[1] = Math.cos(d); }
  if (king.solid && !p.dead && king.y < 1.2) { const dx = p.x - king.x, dz = p.z - king.z, d = Math.hypot(dx, dz), r = king.girth + .34; if (d < r) { const k = (r - d) / (d || 1); p.x += dx * k; p.z += dz * k; } }
  keepInside(p, .36); p.unhurt += dt; p.healing = !p.dead && p.hp < p.max && p.unhurt > 6; if (p.healing) p.hp = Math.min(p.max, p.hp + dt * 4.2);
  animatePlayer(p, dt);
}
function animatePlayer(p, dt) {
  p.stanceName = p.guarding ? 'guard' : p.run > .5 ? 'running' : 'ready'; p.stance = STANCES[p.stanceName]; p.settle = p.guarding ? .1 : .24; const m = inMove(p);
  p.look = king.awake || game.stage === 'king' || game.stage === 'dare' && !p.eye ? { x: king.x, y: king.y + 2, z: king.z } : p.eye || null; p.mood = p.dead ? 'spent' : m?.hit || m?.charge ? 'strain' : p.move === 'hurt' || p.move === 'broken' ? 'grief' : king.awake ? 'scorn' : 'calm'; p.breath = p.hp < 35 ? 2.2 : 1 + p.run;
  p.elbow = p.guarding ? 1.1 : .9; animate(p, dt, game.time); updateStreak(p.streak, p.u.axe, .55, 1.12, !!m?.hit && p.t > m.hit[0] - .06 && p.t < m.hit[1] + .04, p.freeze > 0 ? 0 : dt, .085);
}
everyFrame(20, dt => { if (still()) return; for (const p of players) p.remote ? updateRemote(p, dt) : updatePlayer(p, dt); });

// ----- Struck -----
// blow: { dmg, tell: 'gold' or 'red', x, z (where it comes from), at (where it lands), great, breaks, push }. Answers what became of it.
function strike(p, blow) {
  if (safeNow(p)) return 'missed'; const from = Math.atan2(blow.x - p.x, blow.z - p.z), front = Math.abs(angleTo(p.heading, from)) < 1.9, since = game.time - p.blockAt, at = blow.at || V(p.x, 1.2, p.z);
  if (blow.tell === 'gold' && front && p.input.block && (!p.move || isFree(p) || ['blocked', 'parry'].includes(p.move)) && since <= (p.quickBlock ? .09 : PARRY)) {
    act(p, 'parry', { blend: .03 }); p.blockAt = -9; p.freeze = .11; p.mercy = .14; p.unhurt = Math.max(p.unhurt, 3); sparks(at, 26, true); impactFrame(at, 'heavy'); if (p === me()) { shake(.25); kick(0, -.02); } emit('parry', p, at); if (!net.guest) hearParry(p); return 'parried';
  }
  const push = blow.push || 5; p.unhurt = 0; p.kx = -Math.sin(from) * push; p.kz = -Math.cos(from) * push;
  if (p.guarding && front && !blow.breaks) {
    const heavy = blow.tell === 'red'; act(p, heavy ? 'broken' : 'blocked', { blend: .05 }); if (heavy) p.guarding = false; sparks(at, 12); impactFrame(at, 'clash'); if (p === me()) shake(.35); p.freeze = .06; p.mercy = .1; emit('blocked', p, at); lose(p, blow.dmg * (heavy ? .5 : .24), true); return 'blocked';
  }
  const heavy = blow.great || blow.dmg >= 44; act(p, blow.breaks ? 'broken' : heavy ? 'floored' : 'hurt', { blend: .06 }); p.guarding = false; if (heavy) { p.heading = from; p.kx *= 1.35; p.kz *= 1.35; } p.mercy = .45; p.freeze = .09; jolt(p, from, 5); bleed(at, from + Math.PI, heavy ? 26 : 16, 1.3); impactFrame(at, 'hurt'); if (p === me()) { shake(heavy ? .8 : .55); kick((Math.random() - .5) * .06, .05); }
  emit('hit', king, p, blow.dmg, at); lose(p, blow.dmg); return 'hit';
}
function lose(p, dmg, chip) { if (p.cannotDie) return; p.hp = Math.max(chip ? 1 : 0, p.hp - dmg); if (p.hp <= 0 && !p.dead) fallDown(p); }
function fallDown(p) { p.dead = true; p.guarding = p.locked = false; act(p, 'die', { blend: .1 }); emit('playerDown', p); if (!net.guest && game.stage === 'fight') { const left = alive().length; if (!left) allFell(); else if (left === 1) after(1.2, () => emit('say', 'one-left')); } }
function allFell() { if (game.stage !== 'fight') return; const n = game.tries + 1; emit('allDown'); if (n < 5) after(1.6, () => emit('say', 'down-' + n)); setStage('down'); }
function putPlayer(p, x, z, heading) {
  Object.assign(p, { x, z, y: 0, heading, hp: p.max, dead: false, move: null, shown: null, blend: 1, locked: false, guarding: false, kx: 0, kz: 0, vx: 0, vz: 0, speed: 0, run: 0, mercy: 0, freeze: 0, unhurt: 9, tired: 0, buffer: null, dropped: false, held: 0, hooked: false }); p.jolt.set(0, 0, 0); p.joltV.set(0, 0, 0); p.net = null; p.u.arms[0].wrist.add(p.u.axe); placeFeet(p); p.u.cloak.fresh = true; if (p === me()) lookBehind(heading);
}
// The axe slips from a dead hand, and falls by itself. (The king's blades use this too: letFall(weapon, speed).)
const falling = [];
function letFall(weapon, v, spin = 4) { weapon.updateWorldMatrix(true, false); scene.attach(weapon); falling.push({ m: weapon, v: v.clone(), spin, t: 0 }); }
const slip = p => { if (!p.dead || p.dropped) return; p.dropped = true; letFall(p.u.axe, V(Math.sin(p.heading) * .6, .5, Math.cos(p.heading) * .6)); };
on('playerDown', p => after(.55, () => slip(p)));
everyFrame(32, dt => { if (still()) return; for (let i = falling.length - 1; i >= 0; i--) {
  const f = falling[i]; if (f.m.parent !== scene || f.t > 2.4) { falling.splice(i, 1); continue; } f.t += dt; f.v.y -= 9.8 * dt; f.m.position.addScaledVector(f.v, dt); f.m.updateMatrixWorld(); const low = Math.min(...[-.1, f.m.userData.tip || 1.25].map(y => f.m.localToWorld(_v.set(0, y, 0)).y));
  const along = f.m.localToWorld(_v.set(0, 1, 0)).sub(f.m.position).normalize(), flat = _w.set(along.x, 0, along.z).normalize(); if (low < .05) { f.m.position.y += .05 - low; if (f.v.y < -1) { emit('clang', f.m.position.clone(), Math.min(1, -f.v.y / 4)); sparks(f.m.position, 4); } f.v.y *= -.22; f.v.x *= .7; f.v.z *= .7; } if (low < .12) { _q.setFromUnitVectors(along, flat); f.m.quaternion.premultiply(_q2.identity().slerp(_q, 1 - Math.exp(-dt * 9))); }
} });
