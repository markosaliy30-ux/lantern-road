// ---------- Thieves, Alexander's two swords, and what friends' machines hear of it all ----------
const THIEF = { hp: 70, most: 3, sneak: 1.9, run: 4.7, hurt: 3.7 }, THIEF_STATES = ['off', 'sneak', 'grab', 'flee', 'fight', 'beaten', 'climb', 'break', 'rummage'], thieves = [];
// ----- Their moves: one short weapon in the right hand, the other hand out in front -----
const LURK = { ...EASY, s: .06, two: 0, lw: 1, r: [-.27, -.02, .26], b: [-.15, .35, .9], e: [0, -1, .3], l: [.24, .1, .34], t: [.24, -.2, 0], y: -.09, f: [-.17, -.16, .14, .18], fy: [-.5, .1], hd: [-.12, 0, 0] };
Object.assign(STANCES, { lurk: stanceOf(LURK), lurkRun: stanceOf({ ...LURK, r: [-.3, -.02, .16], b: [-.1, -.7, .6], l: [.28, .02, .2], t: [.12, 0, 0], y: -.02 }) });
{
  const put = (name, list, more) => { MOVES[name] = { ...flow(list, LURK), ...more }; }, back = { ...LURK, r: [-.36, .1, -.2], b: [.1, .12, 1], t: [.1, -.75, 0], y: -.14, f: [-.18, -.28, .14, .2] }, out = { ...LURK, r: [-.02, .2, .56], b: [.05, .04, 1], t: [.34, .55, 0], y: -.17, f: [-.15, -.3, .15, .42], l: [.34, .02, -.05] };
  put('thiefStab', [[0, LURK], [.34, back], [.6, { ...back, y: -.17 }], [.74, out], [.88, out], [1.25, LURK]], { stab: [.62, .82], tell: .3, dmg: 13, reach: 1.55, go: [.6, .76, .75], length: 1.25 });
  const up = { ...LURK, r: [-.26, .62, .02], b: [-.2, .7, -.65], e: [0, .7, .7], t: [-.16, -.4, .05], y: -.03 }, down = { ...LURK, r: [0, -.02, .48], b: [.15, -.5, .85], e: [0, -.8, -.5], t: [.6, .3, 0], y: -.2, f: [-.13, -.3, .15, .42] };
  put('thiefChop', [[0, LURK], [.45, up], [.8, { ...up, t: [-.2, -.46, .05] }], [.95, down], [1.15, down], [1.6, LURK]], { stab: [.84, 1.0], tell: .5, dmg: 17, reach: 1.6, go: [.8, .96, .8], length: 1.6 });
  put('thiefGrab', [[0, LURK], [.25, { ...LURK, l: [.1, .1, .56], t: [.4, -.4, 0] }], [.45, { ...LURK, l: [.12, .02, .5], t: [.4, -.3, 0] }], [.7, { ...LURK, l: [.2, -.05, .1], t: [.05, .3, 0] }], [.85, LURK]], { length: .85 });
  put('thiefHit', [[0, LURK], [.08, { ...LURK, r: [-.4, .1, .1], b: [-.5, .5, .5], l: [.3, .3, .2], t: [-.28, -.35, .1], y: -.08, hd: [.25, .2, 0] }], [.38, LURK]], { length: .38 });
  const kneel = { ...LURK, r: [-.32, -.15, .3], b: [-.4, -.5, .7], l: [.12, .1, .2], t: [.55, .1, 0], y: -.36, f: [-.15, -.3, .13, .1], hd: [.3, 0, 0] }; put('thiefBeaten', [[0, LURK], [.12, { ...LURK, l: [.35, .3, .1], t: [-.35, -.2, 0], y: -.1 }], [.5, kneel], [1.0, kneel], [1.5, LURK]], { length: 1.5 }); put('thiefStun', [[0, LURK], [.14, { ...LURK, r: [-.48, .35, -.1], b: [-.7, .6, -.3], l: [.4, .2, .1], t: [-.35, -.55, .1], y: -.1 }], [.9, { ...LURK, t: [.1, -.3, .1], y: -.13 }], [1.3, LURK]], { length: 1.3 });
}
const makeDagger = () => prop([dress(forged(4, 8, (u, v) => { const a = 2 * u - 1, h = .019 * Math.min(1, (1 - v) * 3); return [.09 + .27 * v, a * h, Math.max(.0008, .006 * (1 - Math.abs(a)))]; }), 0xaeb6bf), dress(at(box(.02, .018, .1), 0, .085, 0), 0x5a4a30), dress(at(capsule(.014, .1), 0, .01, 0), 0x2e1d14)]);
const makeClub = () => prop([dress(loft([[-.1, .017, .017], [.2, .021, .02], [.42, .036, .034], [.56, .045, .042], [.62, .03, .03]], { seg: 8, sub: 1 }), (x, y) => tint(0x5a3d24, .75 + .4 * Math.abs(Math.sin(y * 31 + x * 90)))), ...[.42, .5, .56].map((y, i) => dress(at(oval(.012, .012, .012), Math.sin(i * 2) * .043, y, Math.cos(i * 2) * .043), 0x8a8f96))]);
const THIEF_LOOKS = [{ accent: 0x26221f, coat: 0x3a3028, hair: 0x1a1412, skin: 0xb98a68 }, { accent: 0x2d2a33, coat: 0x43362a, hair: 0x4a2c18, skin: 0xd0a07c }, { accent: 0x232a24, coat: 0x352c2c, hair: 0x120e0c, skin: 0x8a5a3c }];
function thiefWarp(a, P) { P[AT.s] = .06; P[AT.two] = 0; }
function makeThief(i) {
  const model = makeHero(THIEF_LOOKS[i]), u = model.userData; u.axe.removeFromParent(); u.axe.geometry.dispose(); u.axe = i === 1 ? makeClub() : makeDagger(); u.arms[0].wrist.add(u.axe);
  const t = makeActor(model, { i, thief: true, off: true, st: 'off', hp: 0, stance: STANCES.lurk, stanceName: 'lurk', tumble: null, warp: thiefWarp, gripL: .14, x: TOWN.x, z: 0, mood: 'scorn', path: [], at: 0, vx: 0, vz: 0, clock: 0, wait: 0, net: null, hit: new Set(), helpers: new Set() });
  t.group.userData.stays = u.cloak.mesh.userData.stays = true; t.group.visible = u.cloak.mesh.visible = false; thieves[i] = t; return t;
}
const showThief = (t, on) => { t.off = !on; t.group.visible = t.u.cloak.mesh.visible = on; if (on) { t.u.cloak.fresh = true; placeFeet(t); t.shown = null; t.blend = 1; } else { t.st = 'off'; t.who = null; } };

// ----- Finding a way through the streets: a fine grid, doorways count as open -----
const MAZE = { nx: 144, nz: 124, wall: null, from: null, queue: null }, mazeAt = (x, z) => clamp(Math.floor((x + 36) * 2), 0, MAZE.nx - 1) + MAZE.nx * clamp(Math.floor((z + 31) * 2), 0, MAZE.nz - 1), xOf = c => (c % MAZE.nx) / 2 - 35.75, zOf = c => Math.floor(c / MAZE.nx) / 2 - 30.75;
function makeGrid() {
  const n = MAZE.nx * MAZE.nz, w = MAZE.wall = new Uint8Array(n); MAZE.from = new Int32Array(n); MAZE.queue = new Int32Array(n);
  for (let c = 0; c < n; c++) { const x = xOf(c), z = zOf(c); if (Math.abs(x) > 35.4 || Math.abs(z) > 30.4) { w[c] = 1; continue; } for (const l of lumps.get(cellOf(x, z)) || []) { if (l.on || l.h < .25) continue; if (l.r ? Math.hypot(x - l.x, z - l.z) < l.r + .33 : Math.hypot(Math.max(0, Math.abs(x - l.x) - l.a), Math.max(0, Math.abs(z - l.z) - l.b)) < .33) { w[c] = 1; break; } } }
}
const freeCell = c => { if (!MAZE.wall[c]) return c; for (let r = 1; r < 7; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const k = c + i + j * MAZE.nx; if (k >= 0 && k < MAZE.wall.length && !MAZE.wall[k]) return k; } return c; };
function seeWay(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4); for (let i = 1; i < n; i++) if (MAZE.wall[mazeAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n)]) return false; return true; }
function thiefWay(ax, az, bx, bz, out) {                  // town measures; fills out with corners [x, z, x, z ...]
  if (!MAZE.wall) makeGrid(); out.length = 0; const { from, queue, wall, nx } = MAZE, a = freeCell(mazeAt(ax, az)), b = freeCell(mazeAt(bx, bz)); from.fill(-1); let head = 0, tail = 0; queue[tail++] = b; from[b] = b;
  while (head < tail && from[a] < 0) { const c = queue[head++]; for (let k = 0; k < 4; k++) { const d = c + (k === 0 ? 1 : k === 1 ? -1 : k === 2 ? nx : -nx); if (d >= 0 && d < wall.length && !wall[d] && from[d] < 0) { from[d] = c; queue[tail++] = d; } } }
  if (from[a] < 0) return false; let c = a, x = ax, z = az, last = a; for (let i = 0; i < 900 && c !== b; i++) { const d = from[c]; if (!seeWay(x, z, xOf(d), zOf(d)) && last !== a) { x = xOf(last); z = zOf(last); out.push(x, z); } last = c = d; } out.push(bx, bz); return true;
}

// ----- What a thief wants. Only the host thinks for them -----
const steal = { day: 70, night: 60 }, nearestPlayer = (t, r) => { let best = null, d = r; for (const p of players) { if (p.dead || below(p)) continue; const k = Math.hypot(p.x - t.x, p.z - t.z); if (k < d) { d = k; best = p; } } return best; };
const goTo = (t, x, z) => { t.gx = x; t.gz = z; t.at = 0; t.found = thiefWay(t.x - TOWN.x, t.z, x, z, t.path); t.think = 1.1; };
function edgeSpot(t, near) {                           // a place at the foot of the wall: far from players, not too far from here
  let bx = 0, bz = 0, best = -1e9; for (let i = 0; i < 14; i++) { const s = Math.random() < .5 ? -1 : 1, side = Math.random() < .5, x = side ? s * 35 : (Math.random() - .5) * 66, z = side ? (Math.random() - .5) * 56 : s * 30; if (MAZE.wall?.[mazeAt(x, z)] || Math.hypot(x - SPOT.gate.x, z) < 6) continue; let k = -Math.hypot(x - near.x, z - near.z); for (const p of players) k += Math.min(20, Math.hypot(p.x - TOWN.x - x, p.z - z)) * 1.6; if (k > best) { best = k; bx = x; bz = z; } } return { x: bx, z: bz };
}
function sendThief(kind, who, house) {                 // kind: 'rob' a townsperson, or 'break' into a house
  if (net.guest || !inTown()) return null; if (!MAZE.wall) makeGrid(); const t = thieves.find(q => q.off); if (!t || kind === 'rob' && !who) return null; const goal = kind === 'rob' ? toTown(who) : HOUSES[house].step, s = edgeSpot(t, goal);
  Object.assign(t, { kind, who, house, x: TOWN.x + s.x, z: s.z, y: 0, hp: THIEF.hp * (1 + .35 * (players.length - 1)), st: kind === 'rob' ? 'sneak' : 'break', clock: 0, wait: .6, move: null, freeze: 0, loot: false, speed: 0, run: 0, vx: 0, vz: 0, far: 0 }); t.max = t.hp; t.helpers.clear(); showThief(t, true); goTo(t, goal.x, goal.z); return t;
}
function letFolkGo(t) { const f = t.who; if (!f || !t.held) return; t.held = false; f.busy = false; if (typeof folkFree === 'function') folkFree(f); }
function flee(t) { t.st = 'flee'; t.clock = 0; const s = edgeSpot(t, toTown(t)); goTo(t, s.x, s.z); }
function thinkThief(t, dt) {
  t.clock += dt; t.think -= dt; let v = 0, face = null; const p = nearestPlayer(t, 9), d = p ? Math.hypot(p.x - t.x, p.z - t.z) : 99;
  if (t.move) {
    const m = MOVES[t.move]; t.t += dt * t.rate; if (m.stab) { if (p && t.t < m.stab[0] - .1) t.heading += clamp(angleTo(t.heading, Math.atan2(p.x - t.x, p.z - t.z)), -dt * 4, dt * 4); if (t.t > m.go[0] && t.t < m.go[1] && d > .85) { const k = dt * t.rate / (m.go[1] - m.go[0]) * m.go[2]; t.x += Math.sin(t.heading) * k; t.z += Math.cos(t.heading) * k; } }
    if (t.t >= m.length) t.move = null; t.vx = t.vz = 0; t.speed = 0; t.run = 0; keepInTown(t, .34); if (t.st !== 'climb') return;
  }
  if (t.st === 'sneak') {
    const f = t.who; if (!f || f.asleep || t.clock > 45) return flee(t); const k = Math.hypot(f.x - t.x, f.z - t.z); v = k < 6 ? 2.6 : THIEF.sneak; if (t.think < 0) goTo(t, f.x - TOWN.x, f.z);
    if (k < 1.15) { t.st = 'grab'; t.clock = 0; t.loot = t.held = true; f.busy = true; t.heading = Math.atan2(f.x - t.x, f.z - t.z); act(t, 'thiefGrab'); if (typeof folkScare === 'function') folkScare(f, t.x, t.z); tellAll('alarm', f.x - TOWN.x, f.z, `Thief! ${f.name || 'Somebody'} is being robbed!`); tellAll('say', f.id, pickOne(['Thief! Thief! My purse!', 'Help! He hath my coin!', 'Stop him! Somebody, stop him!'])); return; }
  } else if (t.st === 'grab') return flee(t);
  else if (t.st === 'break') {
    const h = HOUSES[t.house]; v = THIEF.sneak; if (Math.hypot(t.x - TOWN.x - h.step.x, t.z - h.step.z) < .5 || t.clock > 60) { if (t.clock > 60) return flee(t); t.st = 'rummage'; t.clock = 0; t.seen = false; t.loot = true; h.want = 1; h.wide = 99; tellAll('door', h.id, 1); tellAll('crash', h.sill.x, h.sill.z); const c = inside(h, .4, 3); goTo(t, c.x, c.z); }
  } else if (t.st === 'rummage') {
    const h = HOUSES[t.house]; v = 2.4; if (t.clock > 1.6 && !t.seen) { t.seen = true; tellAll('alarm', h.sill.x, h.sill.z, `A thief is in ${houseName(h.id)}!`); const f = ownerOf(h.id); if (f) tellAll('say', f.id, 'Help! There is a man in my house!'); }
    if (p && d < 2.6) { h.wide = 4; return void (t.st = 'fight'); } if (t.clock > 14) { h.wide = 6; return flee(t); }
  } else if (t.st === 'flee' || t.st === 'beaten') {
    v = t.st === 'flee' ? THIEF.run : THIEF.hurt; if (t.st === 'flee' && p && d < 2.3 && t.clock > 1) { t.st = 'fight'; t.wait = .35; t.clock = 0; return; } if (t.clock > 40) return showThief(t, false);
    if (Math.hypot(t.x - TOWN.x - t.gx, t.z - t.gz) < .7) { if (t.st === 'flee' && t.loot) tellAll('line', 'The thief is over the wall and gone.'); t.was = t.st; t.st = 'climb'; t.clock = 0; letFolkGo(t); } if (t.think < 0) { goTo(t, t.gx, t.gz); if (!t.found) return showThief(t, false); }
  } else if (t.st === 'climb') { t.y += dt * 3.4; if (t.y > 3) showThief(t, false); return; }
  else if (t.st === 'fight') {
    if (!p || d > 8) { return flee(t); } face = Math.atan2(p.x - t.x, p.z - t.z); t.wait -= dt; if (d < 1.75 && t.wait < 0 && Math.abs(angleTo(t.heading, face)) < .5) { act(t, Math.random() < .6 ? 'thiefStab' : 'thiefChop', { rate: 1, blend: .12 }); t.wait = .9 + Math.random() * 1.1; return; }
    if (t.think < 0 || t.at >= t.path.length) goTo(t, p.x - TOWN.x, p.z); v = d > 3 ? 3.4 : d > 1.55 ? 2 : 0; if (d < 1.2) { t.x -= Math.sin(face) * dt * 1.2; t.z -= Math.cos(face) * dt * 1.2; }
  }
  // Along the way that was found.
  const P = t.path; let dx = 0, dz = 0; while (t.at < P.length) { dx = P[t.at] + TOWN.x - t.x; dz = P[t.at + 1] - t.z; if (Math.hypot(dx, dz) < .3) t.at += 2; else break; } if (t.at >= P.length) v = 0; const l = Math.hypot(dx, dz) || 1, e = 1 - Math.exp(-dt * 9);
  t.vx += (dx / l * v - t.vx) * e; t.vz += (dz / l * v - t.vz) * e; t.x += t.vx * dt; t.z += t.vz * dt; keepInTown(t, .34); t.speed = Math.hypot(t.vx, t.vz); if (face === null && t.speed > .3) face = Math.atan2(t.vx, t.vz); if (face !== null) t.heading += angleTo(t.heading, face) * (1 - Math.exp(-dt * 9)); const w = angleTo(t.heading, Math.atan2(t.vx, t.vz)); if (t.speed > .2) { t.along[0] = Math.sin(w); t.along[1] = Math.cos(w); } t.run = smooth(t.speed, 3.2, 4.4);
  for (const q of thieves) if (q !== t && !q.off) { const a = t.x - q.x, b = t.z - q.z, k = Math.hypot(a, b); if (k < .7 && k > 0) { t.x += a / k * (.7 - k); t.z += b / k * (.7 - k); } }
  if (t.st === 'break' && t.think < 0) t.think = 3;
}
function planThieves(dt) {                             // now and then by day somebody is robbed; at night, sometimes, a house
  if (clock.night < .25) { steal.night = Math.min(steal.night, 40); if ((steal.day -= dt) > 0) return; steal.day = 120 + Math.random() * 60; let who = null, best = 0; for (const f of folk) { if (f.asleep || f.busy || houseAt(f.x - TOWN.x, f.z, .4)) continue; let d = 99; for (const p of players) d = Math.min(d, Math.hypot(p.x - f.x, p.z - f.z)); const k = (d < 26 ? 1 : .2) * (.3 + Math.random()); if (k > best) { best = k; who = f; } } if (!who || !sendThief('rob', who)) steal.day = 15; }
  else if (clock.night > .8) { if ((steal.night -= dt) > 0) return; steal.night = 75 + Math.random() * 50; const list = HOUSES.filter(h => h.kind === 'home' && !players.some(p => houseAt(p.x - TOWN.x, p.z) === h)); if (Math.random() < .75) sendThief('break', null, pickOne(list).id); }
}
// ----- Blows, both ways -----
on('townSwing', (p, m) => {
  if (p !== me()) return; for (const t of thieves) { if (t.off || t.st === 'beaten' || t.st === 'climb' || p.struck.has(t) || below(p)) continue; const d = Math.hypot(t.x - p.x, t.z - p.z), way = Math.atan2(t.x - p.x, t.z - p.z); if (d > m.reach + .42 || Math.abs(angleTo(p.heading, way)) > 1.1) continue; p.struck.add(t);
    const dmg = m.damage * (m.great ? .7 + .6 * (p.power || 0) : 1) * (p.twin && !m.next ? 1.25 : 1) * (1 + purse.bonus); p.freeze = m.great ? .13 : m.heavy ? .09 : .055; shake(m.great ? .45 : m.heavy ? .28 : .15); kick((Math.random() - .5) * .02, m.heavy ? .03 : .012); askHost('strikeThief', t.i, dmg, !!m.heavy, p.x, p.z); if (net.guest) TOLD.wound(t.i, p.x, p.z, m.heavy, p.id); }
});
ASKED.strikeThief = (p, i, dmg, heavy, x, z) => {
  const t = thieves[i | 0]; if (!t || t.off || t.st === 'beaten' || t.st === 'climb' || Math.hypot(p.x - t.x, p.z - t.z) > 5) return; t.hp -= clamp(+dmg || 0, 0, 130); t.helpers.add(p.id); tellAll('wound', t.i, +x || p.x, +z || p.z, !!heavy, p.id); if (t.st !== 'fight') { t.st = 'fight'; t.wait = .5; t.clock = 0; }
  if (t.hp > 0) { const m = t.move && MOVES[t.move]; if (heavy || !m?.stab || t.t < m.tell) act(t, 'thiefHit', { blend: .05 }); return; }
  const f = t.kind === 'rob' ? t.who : ownerOf(t.house); act(t, 'thiefBeaten', { blend: .06 }); const s = edgeSpot(t, toTown(t)); t.st = 'beaten'; t.clock = 0; goTo(t, s.x, s.z); if (t.kind === 'break') HOUSES[t.house].wide = 6; tellAll('dropLoot', t.x, t.z); letFolkGo(t);
  const n = 4 + Math.floor(Math.random() * 5); for (const id of t.helpers) after(1.4, () => tellAll('reward', id, n)); if (f) after(1.6, () => tellAll('say', f.id, pickOne(['God keep thee, stranger! Take this, I beg thee.', 'My purse! Thou art a better man than most. Here.', 'Bless thine arm! This is for thee.', 'I thought myself ruined. My thanks, friend, and my coin.'])));
};
ASKED.parryThief = (p, i) => { const t = thieves[i | 0]; if (t && !t.off && t.st === 'fight') { act(t, 'thiefStun', { blend: .05 }); t.wait = .5; } };
TOLD.wound = (i, x, z, heavy, by) => { const t = thieves[i]; if (!t || net.guest && by === me().id && t.lastWound > game.time - .3) return; t.lastWound = game.time; const from = Math.atan2(x - t.x, z - t.z), pt = V(t.x + Math.sin(from) * .25, 1.2, t.z + Math.cos(from) * .25); bleed(pt, from, heavy ? 13 : 7, .9); sparks(pt, heavy ? 7 : 3); jolt(t, from, heavy ? 4 : 2.6, .3); t.freeze = heavy ? .09 : .05; impactFrame(pt, heavy ? 'heavy' : 'light'); play1('flesh', { at: pt, vol: .9 }); play1('grunt' + (1 + i), { at: pt, vol: .5, rate: 1.25 }); };
TOLD.alarm = (x, z, text) => { ping.scream(_tone2.set(TOWN.x + x, 1.5, z)); topLine(text, 9, x, z); let t = null, d = 9; for (const q of thieves) { const k = Math.hypot(q.x - TOWN.x - x, q.z - z); if (!q.off && k < d) { d = k; t = q; } } emit('thief', t || { x: TOWN.x + x, z }); }; TOLD.crash = (x, z) => play1('slam', { at: _tone2.set(TOWN.x + x, 1, z), vol: 1.1, rate: 1.5 }); TOLD.line = text => topLine(String(text), 4);
TOLD.say = (id, text) => { const f = folk.find(q => q.id === id); if (f) townSay(f, text, 4); }; TOLD.reward = (id, n) => { if (id === me().id) pay(n, 'for your help'); };
TOLD.dropLoot = (x, z) => { ping.coin(4); topLine('The thief dropped what he took.', 3.5); for (let i = 0; i < 12; i++) fling(_tone2.set(x, .9, z), _w.set((Math.random() - .5) * 2.4, 1.5 + Math.random() * 1.5, (Math.random() - .5) * 2.4), 0xffd060, { life: 1.1, size: .03 }); };
function thiefBlow(t) {                                // every machine asks this only about its own player
  const m = t.move && MOVES[t.move]; if (!m?.stab) return; if (t.told !== t.seq && t.t >= m.tell) { t.told = t.seq; glint(t.u.axe, 'gold', t.i % 2); } if (t.t < m.stab[0] - .08) { t.swung = false; return; } if (!t.swung) { t.swung = true; emit('swing', t, false); t.hit.clear(); }
  const p = me(); if (t.t < m.stab[0] || t.t > m.stab[1] || p.dead || t.hit.has(p) || Math.hypot(p.x - t.x, p.z - t.z) > m.reach || Math.abs(angleTo(t.heading, Math.atan2(p.x - t.x, p.z - t.z))) > .75) return;
  const what = strike(p, { name: t.move, dmg: m.dmg, tell: 'gold', x: t.x, z: t.z, push: 3, at: V((p.x + t.x) / 2, 1.2, (p.z + t.z) / 2) }); if (what === 'missed') return; t.hit.add(p); t.freeze = .05; if (what === 'parried') askHost('parryThief', t.i);
}
// The player's eyes: a soft turn towards a thief close by, and Q to keep them on him.
let mark = null, lockWas = false;
everyFrame(19, dt => {
  const p = me(); if (!p) return; if (!inTown()) { if (p.softWay != null || p.faceWay != null || p.eye) p.softWay = p.faceWay = p.eye = null; mark = null; return; }
  let near = null, d = 11; for (const t of thieves) { if (t.off || t.st === 'beaten' || t.st === 'climb') { if (mark === t) mark = null; continue; } const k = Math.hypot(t.x - p.x, t.z - p.z); if (k < d) { d = k; near = t; } } if (p.input.lock && !lockWas) mark = mark ? null : near; lockWas = p.input.lock; if (mark && Math.hypot(mark.x - p.x, mark.z - p.z) > 15) mark = null;
  const t = mark || (d < 3.6 ? near : null), way = t ? Math.atan2(t.x - p.x, t.z - p.z) : 0; p.softWay = t && (mark || Math.abs(angleTo(p.heading, way)) < 1.9) ? way : null; p.faceWay = mark || t && p.guarding ? way : null; const e = near && (mark || d < 7) ? mark || near : null; if (e) { p.eye = eyeSpot; eyeSpot.x = e.x; eyeSpot.y = 1.6; eyeSpot.z = e.z; } else p.eye = null;
  if (mark) { view.yaw += angleTo(view.yaw, way) * (1 - Math.exp(-dt * 6)); view.pitch += (.16 - view.pitch) * (1 - Math.exp(-dt * 3)); }
});
const eyeSpot = { x: 0, y: 1.6, z: 0 };
everyFrame(31, dt => {
  if (!inTown() || still()) return; if (!net.guest) { planThieves(dt); if (players.some(p => p.dead) && !nearestPlayer(me(), 999)) for (const t of thieves) if (!t.off && t.st === 'fight') flee(t); }
  for (const t of thieves) {
    if (t.off) continue; if (net.guest) { const n = t.net; if (n) { const e = 1 - Math.exp(-dt * 11); t.x += (n.x - t.x) * e; t.z += (n.z - t.z) * e; t.y += (n.y - t.y) * e; t.heading += angleTo(t.heading, n.heading) * e; t.speed += (n.speed - t.speed) * e; t.run = smooth(t.speed, 3.2, 4.4); } if (t.move && !(t.freeze > 0)) { t.t += dt * t.rate; if (t.t > MOVES[t.move].length) t.move = null; } } else if (!(t.freeze > 0)) { thinkThief(t, dt); if (t.off) continue; }
    thiefBlow(t); const p = me(), dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < .68 && d > .01 && !p.dead && p.move !== 'roll' && t.st !== 'climb') { p.x -= dx / d * (.68 - d); p.z -= dz / d * (.68 - d); keepInTown(p, .36); }
    t.stanceName = t.run > .5 ? 'lurkRun' : 'lurk'; t.stance = STANCES[t.stanceName]; const seen = !below(p); t.mood = t.st === 'beaten' ? 'grief' : t.st === 'fight' ? 'hate' : 'scorn'; t.look = t.st === 'fight' && d < 9 ? p.eyeAt ||= { x: 0, y: 1.55, z: 0 } : null; if (t.look) { t.look.x = p.x; t.look.z = p.z; } if (t.group.visible !== seen) t.group.visible = t.u.cloak.mesh.visible = seen; if (seen) { t.still = d > 30; animate(t, dt, game.time); }
  }
});

// ----- Alexander's swords, down where the water is black -----
const sewerDeeds = [() => offer(SPOT.sewer.x, SPOT.sewer.z, 1.7, 'Climb up', () => { play1('chain', { vol: .5, rate: .9 }); goBelow(me(), false); }), p => {
  if (!purse.blades) offer(SPOT.blades.x, SPOT.blades.z, 2.1, 'Take his swords', () => {
    purse.blades = true; keepTown(); emit('bladesTaken', p); setArms(p, 1); act(p, 'pickUp', { blend: .2 }); play1('holy', { vol: .4, rate: .8, vary: 0, room: 1 }); const a = V(SEWER.x + SPOT.blades.x, 1.1, SPOT.blades.z); for (let k = 0; k < 5; k++) after(k * .35, () => { for (let i = 0; i < 9; i++) { const w = Math.random() * TURN; fling(_tone2.set(a.x + Math.sin(w) * .8, .2 + Math.random(), a.z + Math.cos(w) * .8), _w.set(-Math.sin(w) * .4, .7, -Math.cos(w) * .4), 0xffe2a0, { life: 1.4, size: .022, fall: 0 }); } });
    after(1.6, () => subtitle('A voice, very quiet: \u201cI let them fall. Carry them better than I did.\u201d', 5.5)); after(7.5, () => inTown() && topLine('Press R to change between the axe and his swords.', 7));
  }); }];
addEventListener('keydown', e => { if (e.code !== 'KeyR' || e.repeat || !listening() || !inTown()) return; const p = me(); if (!purse.blades || p.dead || rod.on || !isFree(p) || film.on) return; setArms(p, p.kit === 1 ? 0 : 1); play1('mail', { vol: .35, rate: 1.5 }); emit('changeArms', p); });

// ----- What friends' machines are told, eight times a second -----
let townWait = 0; everyFrame(81, dt => {
  if (!net.host || !inTown() || players.length < 2 || (townWait -= dt) > 0) return; townWait = .12; let doors = 0, lamps = 0; for (const h of HOUSES) if (h.want) doors |= 1 << h.id; lampLit.forEach((v, i) => { if (v) lamps |= 1 << i; });
  net.send(['town', [Math.round(clock.t * 1e5) / 1e5, clock.day, doors, job.done, lamps, thieves.filter(t => !t.off).map(t => [t.i, THIEF_STATES.indexOf(t.st), r2(t.x), r2(t.z), r2(t.y), r2(t.heading), r2(t.speed), t.move ? MOVE_NAMES().indexOf(t.move) : -1, t.seq || 0, r2(t.t)])]]);
});
function hearTown([t, day, doors, done, lamps, list]) {
  if (!inTown()) return; if (day > clock.day || day < clock.day - 1) { clock.t = t; clock.day = day; purse.bonus = 0; emit('dawn', day); } else if (day === clock.day && Math.abs(clock.t - t) > .0015) clock.t = t;
  for (const h of HOUSES) h.want = doors >> h.id & 1; if (day === clock.day && job.day === day) { job.done |= done; if (job.on && done >> JOBS.indexOf(job.on) & 1) { dropJob(); topLine('A friend has already done that.', 3); } lampLit.forEach((v, i) => { lampLit[i] = !!(lamps >> i & 1) || v; }); }
  for (const q of thieves) { const d = list.find(v => v[0] === q.i); if (!d) { if (!q.off) showThief(q, false); continue; } const [, st, x, z, y, heading, speed, mv, seq, time] = d; q.net = { x, z, y, heading, speed }; if (q.off || Math.hypot(q.x - x, q.z - z) > 5) { Object.assign(q, { x, z, y, heading, speed, move: null, seen: seq }); showThief(q, true); } q.st = THIEF_STATES[st]; const name = mv >= 0 ? MOVE_NAMES()[mv] : null; if (name && q.seen !== seq) { q.seen = seq; act(q, name, { at: time, blend: .08 }); } else if (!name) q.move = null; }
}
on('townBegins', () => { for (let i = 0; i < THIEF.most; i++) if (!thieves[i]) makeThief(i); for (const t of thieves) { t.held = false; showThief(t, false); } steal.day = 70; steal.night = 40; MAZE.wall = null; });
on('dawn', () => { if (!net.guest) for (const t of thieves) if (!t.off && t.kind === 'break') { letFolkGo(t); showThief(t, false); } });
on('stage', (s, was) => { if (was === 'town') for (const t of thieves) { letFolkGo(t); showThief(t, false); } });
