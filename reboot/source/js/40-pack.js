// ---------- What friends' machines are told ----------
const STATES = ['sit', 'stand', 'fight', 'down', 'scene'], MOVE_NAMES = () => MOVE_NAMES.list ||= Object.keys(MOVES), r2 = v => Math.round(v * 100) / 100, indexOfPlayer = p => p ? p.id : -1, playerOf = id => players.find(p => p.id === id) || null;
function packKing() {
  const k = king; return [r2(k.x), r2(k.y), r2(k.z), r2(k.heading), Math.round(k.hp), k.max, k.phase, STATES.indexOf(k.state), k.move ? MOVE_NAMES().indexOf(k.move) : -1, k.seq || 0, r2(k.t), r2(k.rate), r2(Math.max(0, k.hangLeft)), indexOfPlayer(k.target), indexOfPlayer(k.other), r2(k.speed), r2(k.along[0]), r2(k.along[1]), k.awake ? 1 : 0, k.scene ? 1 : 0, r2(k.talk)];
}
function readKing(d) {
  const k = king, n = k.net ||= {}; [n.x, n.y, n.z, n.heading, k.hp, k.max, n.phase] = d; const state = STATES[d[7]]; if (state === 'fight' && k.state !== 'fight') { k.state = 'fight'; k.shown = null; } n.state = state; k.awake = k.solid = !!d[18]; k.safe = !!d[19]; if (d[7] !== 2) return;
  const name = d[8] >= 0 ? MOVE_NAMES()[d[8]] : null; if (name && (n.seq !== d[9] || k.move !== name && d[10] < MOVES[name].length - .3)) { n.seq = d[9]; kingDo(name, d[11]); k.t = d[10]; if (name === 'take') { emit('phase', 2); filmBlade(); } } else if (name && k.move === name && Math.abs(k.t - d[10]) > .12) k.t += (d[10] - k.t) * .5; else if (!name && k.move && !MOVES[k.move].scene) { k.move = null; k.told = false; k.air = false; hideChain(); }
  k.hangLeft = d[12]; k.target = playerOf(d[13]); k.other = playerOf(d[14]); n.speed = d[15]; k.along[0] = d[16]; k.along[1] = d[17]; k.talk = Math.max(k.talk, d[20]); if (d[6] === 2 && k.phase !== 2 && k.move !== 'take') { k.phase = 2; k.twin = k.u.sword2.visible = true; bladeProp.visible = false; glowTo(1, 1.7); }
}
function followKing(dt) {                              // a guest shows him where the host last said he was
  const k = king, n = k.net; if (!n || k.state !== 'fight') return; const e = 1 - Math.exp(-dt * 14), dx = n.x - k.x, dz = n.z - k.z; if (Math.hypot(dx, dz) > 5) { k.x = n.x; k.z = n.z; placeFeet(k); } k.x += dx * e; k.z += dz * e; if (!k.air) k.y += (n.y - k.y) * e; k.heading += angleTo(k.heading, n.heading) * (k.move && MOVES[k.move].turn ? e * .3 : e); k.speed = k.move ? 0 : n.speed || 0; k.run = smooth(k.speed, 2.6, 3.9); if (!k.move) { k.stanceName = k.run > .5 ? 'kingRun' : k.speed > .5 ? 'kingWalk' : 'king'; k.stance = STANCES[k.stanceName]; } if (k.target) k.look = { x: k.target.x, y: 1.5, z: k.target.z };
}
const whichTry = () => game.tries * 2 + (['down', 'lost'].includes(game.stage) ? 1 : 0);      // a late message from the last try must not put anybody back into the hall
function packPlayer(p) { return [r2(p.x), r2(p.z), r2(p.heading), Math.round(p.hp), p.dead ? 1 : 0, p.move ? MOVE_NAMES().indexOf(p.move) : -1, p.seq || 0, r2(p.t), r2(p.rate), p.guarding ? 1 : 0, r2(p.speed), r2(p.along[0]), r2(p.along[1]), p.healing ? 1 : 0, r2(p.unhurt), whichTry(), (p.kit || 0) + (p.load || 0) * 4]; }
function readPlayer(p, d) {
  if (d[15] !== undefined && d[15] !== whichTry()) return;
  setArms(p, (d[16] | 0) & 3); setLoad(p, (d[16] | 0) >> 2); const n = p.net ||= { seq: 0 }; [n.x, n.z, n.heading, p.hp] = d; const name = d[5] >= 0 ? MOVE_NAMES()[d[5]] : null; p.guarding = !!d[9]; n.speed = d[10]; p.along[0] = d[11]; p.along[1] = d[12]; p.healing = !!d[13]; p.unhurt = d[14]; if (Math.hypot(n.x - p.x, n.z - p.z) > 5) { p.x = n.x; p.z = n.z; p.heading = n.heading; placeFeet(p); p.u.cloak.fresh = true; }
  if (name && n.seq !== d[6]) { n.seq = d[6]; act(p, name, { rate: d[8], blend: .08, at: d[7] }); if (MOVES[name].hit) p.struck.clear(); } else if (!name) p.move = null;
  if (d[4] && !p.dead) { p.dead = true; after(.55, () => slip(p)); if (!net.guest && game.stage === 'fight') { const left = alive().length; if (!left) allFell(); else if (left === 1) after(1.2, () => emit('say', 'one-left')); } } else if (!d[4] && p.dead) { p.dead = p.dropped = false; p.u.arms[0].wrist.add(p.u.axe); }
}
function updateRemote(p, dt) {
  const n = p.net; if (n) { const e = 1 - Math.exp(-dt * 13); p.x += (n.x - p.x) * e; p.z += (n.z - p.z) * e; p.heading += angleTo(p.heading, n.heading) * e; p.speed += ((n.speed || 0) - p.speed) * e; p.run = smooth(p.speed, 3.5, 5); } if (p.move) { p.t += dt * p.rate; if (p.t > MOVES[p.move].length) p.move = null; } animatePlayer(p, dt);
}
