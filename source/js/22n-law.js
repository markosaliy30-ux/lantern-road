// ---------- Law: thieves are knocked out, tied up, led to a guard, and punished in the market square ----------
// A robber who loses his last strength under ordinary blows lies there for a while (n.law). T ties his hands and he follows on a rope;
// T again near a guard, or at the scaffold (10f-scaffold.js), hands him over. The guard takes him to the pillory, where people jeer
// and throw cabbages. Some are let go afterwards, some lose their head. The host does the thinking. Everything a friend sees comes
// from the names of the tasks, which are sent anyway: on every screen the blade falls when somebody's task is 'doomed'. Only who
// holds which rope is told apart ('law').
const LAW = { wake: 45, keep: 1.7, rope: 12, crowns: 15, points: 12, sentence: 40, shame: 70, patience: 420 };      // seconds and metres
const law = { by: [-1, -1], told: '', clock: 0, first: !SAVE.beheaded, show: null, recruit: 0, throwing: 3, shouting: 2, high: 1, fall: 0, heads: [], active: false };
const LAWHELD = ['stocks', 'block', 'doomed', 'headless'], LAWTAKEN = ['knocked', 'rise', 'bound', ...LAWHELD];
const yields = n => LAWTAKEN.includes(n.task?.name);      // no longer an enemy: blows are not turned toward him
const stageStands = () => !doomsday.ruined && solids.includes(scaffold.heart);
const lawPlace = i => i ? 1.77 : .83, FOOT = onStage(SCAFFOLD.steps, 2.9);      // where each stands in the pillory; the ground before the steps
const lawPick = list => list[Math.floor(Math.random() * list.length)];
const nearStage = r => company().some(a => !a.cave && Math.hypot(a.x - SCAFFOLD.x, a.z - SCAFFOLD.z) < r);

// ----- How they lie, stand and kneel -----
// k: 0 on his feet, 1 flat on his back. Done with the bones alone, so that it looks the same on every screen.
function layBack(u, feet, k) {
  if (k <= 0) return; const h = u.hips;
  h.position.set(h.position.x * (1 - k), h.position.y + (.135 - h.position.y) * k, h.position.z - .55 * k + Math.sin(k * Math.PI) * -.12); h.rotation.x -= 1.5 * k; h.rotation.z *= 1 - k;
  feet.forEach((f, i) => { const s = i ? 1 : -1; f[0] += (s * (i ? .2 : .13) - f[0]) * k; f[1] += (.1 - f[1]) * k + Math.sin(k * Math.PI) * .1; f[2] += ((i ? .22 : .26) - f[2]) * k; f[3] += ((i ? -1.1 : -1.3) - f[3]) * k; });
}
const boundHands = (u, w, t) => { arm0(u, -.035, .05 + Math.sin(t * 2.1) * .008, .25, w, .7); arm1(u, .035, .03 + Math.sin(t * 2.1) * .008, .25, w, .7); };
const onNeckBoard = (a, u, t, w, feet, limp) => {      // both knees down, the neck on the board
  kneelDown(u, w, feet); u.hips.position.y += .02 * w; u.torso.rotation.x += ((limp ? 1.42 : 1.32) - u.torso.rotation.x) * w; u.torso.rotation.y *= 1 - w; u.head.rotation.set((limp ? 0 : -.35 + Math.sin(t * 1.1) * .08) * w, limp ? 0 : Math.sin(t * .8) * .22 * w, 0);
  arm0(u, -.05, .1, limp ? .36 : .3, w, .6); arm1(u, .05, .08, limp ? .36 : .3, w, .6);
};
Object.assign(TASKS, {
  knocked: { face: 'dead', pose(a, u, t, w, feet) {
    const k = t < .5 ? (t / .5) ** 2 : 1 - Math.max(0, Math.sin((t - .5) * 13)) * .05 * Math.exp(-(t - .5) * 6), breath = Math.sin(t * 1.6) * .012 * k; layBack(u, feet, k);
    u.torso.rotation.set(.06 * k + breath, 0, .05 * k); u.head.rotation.set(.05 * k, .55 * k, .1 * k); u.arms.forEach((m, i) => { const s = i ? 1 : -1; m.shoulder.rotation.set(-.12 * k, 0, s * (.1 + (i ? 1.15 : .75) * k)); m.elbow.rotation.set(-.35, 0, 0); });
  } },
  rise: { tool: 'cord', face: 'pain', pose(a, u, t, w, feet) { const k = 1 - smooth(t, .15, 1.25); layBack(u, feet, k); u.torso.rotation.x += Math.sin((1 - k) * Math.PI) * .7 + .1; u.head.rotation.x += .3; boundHands(u, smooth(t, 0, .4), t); } },
  bound: { tool: 'cord', face: 'sad', pose(a, u, t, w) {      // head down, and now and then a foot catches on something
    const go = Math.min(1, a.speed / 1.5), trip = Math.max(0, Math.sin(t * 1.9) - .86) * 7 * go;
    u.torso.rotation.x += (.17 + go * .1 + trip * .28) * w; u.torso.rotation.z += Math.sin(t * 2.7) * .06 * go * w; u.head.rotation.x += (.42 - trip * .3) * w; u.hips.position.y -= trip * .05; boundHands(u, w, t);
  } },
  stocks: { free: true, face: 'sad', pose(a, u, t, w, feet) {      // bent over, head and hands through the board
    const tug = Math.max(0, Math.sin(t * .7 + a.voice) - .7) * 3 * Math.sin(t * 15) * .012; feet.forEach((f, i) => { const s = i ? 1 : -1; f[0] += (s * .13 - f[0]) * w; f[2] += ((i ? .02 : -.12) - f[2]) * w; });
    u.hips.position.y -= .03 * w; u.hips.position.z -= (.1 - tug) * w; u.torso.rotation.x += (1.18 - u.torso.rotation.x) * w; u.torso.rotation.y *= 1 - w; u.head.rotation.set((-.78 + Math.sin(t * .5) * .16) * w, Math.sin(t * .43 + a.voice) * .3 * w, 0);
    reach(u.arms[0], -1, V(-.24, .6 + tug, .06), w, .5); reach(u.arms[1], 1, V(.24, .6 + tug, .06), w, .5); grip(u.arms[0], -1, null, .25 + Math.sin(t * 2) * .2); grip(u.arms[1], 1, null, .25 + Math.sin(t * 2.3) * .2);
  } },
  block: { free: true, tool: 'cord', face: 'afraid', pose(a, u, t, w, feet) { onNeckBoard(a, u, t, w, feet); u.torso.rotation.z += Math.sin(t * 31) * .008 * w; } },
  doomed: { free: true, tool: 'cord', face: 'afraid', pose(a, u, t, w, feet) { onNeckBoard(a, u, t, 1, feet); } },
  headless: { free: true, tool: 'cord', face: 'dead', pose(a, u, t, w, feet) { onNeckBoard(a, u, t, 1, feet, true); u.torso.rotation.x += Math.sin(Math.min(t, .5) * Math.PI * 2) * -.12; } },
  headsman: { free: true, tool: 'hood', pose(a, u, t, w) {      // one hand on the lever; he pulls it when the time has come
    const pull = GANG.some(b => b.task?.name === 'doomed' || b.task?.name === 'headless' && b.taskFor < 1.2) ? 1 : 0; a.pull = (a.pull || 0) + (pull - (a.pull || 0)) * .3; u.torso.rotation.x += (.05 + a.pull * .22) * w; arm0(u, -.16, .32 - a.pull * .4, .42, w, .9); arm1(u, .17, .06, .14, w, .8);
  } },
  leads: { pose(a, u, t, w) { holdRope(u, w); } },
  jeer: { pose(a, u, t, w) {                           // a fist in the air, then a good laugh
    const c = (t + a.voice * 2 + a.pace * 9) % 7, fist = smooth(c, .2, .6) * (1 - smooth(c, 3.8, 4.3)) * w, ha = smooth(c, 4.4, 4.8) * (1 - smooth(c, 6.3, 6.8)) * w;
    arm0(u, -.27, .72 + Math.sin(t * 11) * .07, .24, fist, 1); arm1(u, .2, .04, .12, fist, .7); u.torso.rotation.x += fist * .12 + (-.1 + Math.sin(t * 12) * .045) * ha; u.head.rotation.x -= .14 * ha; if (ha) { arm0(u, -.02, .1, .2, ha); arm1(u, .1, .06, .2, ha); }
  } }
});
ACTS.hurl = (u, w, t) => { const back = smooth(t, .05, .35) * (1 - smooth(t, .4, .55)), out = smooth(t, .4, .55); u.torso.rotation.y += (-.5 * back + .35 * out) * w; u.torso.rotation.x += (-.12 * back + .25 * out) * w; arm0(u, -.3 + out * .12, .55 + back * .15 - out * .1, -.12 * back + .55 * out, w, .8 - out); arm1(u, .22, .25, .3, w); };
const holdRope = (u, w) => { arm1(u, .24, .02, -.1, w, .9); };
for (const b of GANG) { b.tools.cord = prop([dress(new THREE.TorusGeometry(.052, .014, 5, 10).rotateX(1.2).translate(-.004, .075, .2), 0xb89a62), dress(new THREE.TorusGeometry(.055, .013, 5, 10).rotateX(1.35).translate(.004, .1, .19), 0xa4854e)]); b.model.userData.torso.add(b.tools.cord); b.voice = GANG.indexOf(b) * 2; }
for (const n of npcs) if (n.armed && !n.bandit && !n.boss && !n.folk && n.look?.style === 'guard') {      // a black hood over the helmet, only for that hour
  n.tools.hood = prop([dress(loft([[1.4, .2, .15, -.01], [1.5, .165, .165, 0], [1.6, .165, .18, 0], [1.74, .168, .188, 0], [1.82, .15, .168, 0], [1.88, .11, .125, -.005], [1.92, .055, .065, -.01], [1.935, .008, .01, -.01]], { seg: 14, sub: 1 }), 0x1b181c, ['wool', 5, 10]), ...[-1, 1].map(s => dress(box(.05, .026, .02).rotateY(s * .3).translate(s * .045, 1.7, .172), 0xc99070)), ...[-1, 1].map(s => dress(box(.018, .02, .02).rotateY(s * .3).translate(s * .047, 1.7, .18), 0x140d0a))]);
  n.tools.hood.position.y = -1.56; n.model.userData.head.add(n.tools.hood);
}
POSES.push(a => { if (law.by.includes(a.id || 0) && !a.torch && !a.guard && !(a.move && MOVES[a.move].hit)) holdRope(a.model.userData, 1); });

// ----- Knocked out -----
function lawTask(n, name) { leaveTask(n); n.taskFor = 0; n.act = null; if (!name) return; n.task = { name }; const tool = TASKS[name].tool; if (tool && n.tools[tool]) { n.tool = n.tools[tool]; n.tool.visible = true; } }
// True: this blow does nothing. Whoever lies there is safe from the end of the same flurry of blows, but not from a new one.
function lawSpares(n, from) {
  if (!yields(n)) return false; const t = n.task.name;
  if (LAWHELD.includes(t) || (n.base || 0) > .3 && inTown(n.x, n.z) || n.law?.by && npcs.includes(n.law.by)) { if (from === mine && !(law.warned > wind.value)) { law.warned = wind.value + 3; tell('He belongs to the guards now'); } return true; }
  if (t === 'knocked' && n.taskFor < 1.6 || t !== 'bound' && from.move !== 'leap' && npcs.some(o => o !== n && o.angry && Math.hypot(o.x - n.x, o.z - n.z) < 9)) return true;
  if (!net.guest) { n.hp = Math.min(n.hp, 1); if (t !== 'knocked' && (from === mine || from.friend)) deed(-8, 'You killed a tied thief'); } return false;
}
// True: he is not dead, only out cold.
function knockOut(n, from) {
  if (!GANG.includes(n) || yields(n) || !(from === mine || from.friend) || from.move === 'leap' || (from.size || 1) > 1.6 || n.cave || hideGame.phase || doomsday.on) return false;
  n.group.updateMatrixWorld(true); dropSword(n); Object.assign(n, { hp: n.max, move: null, angry: false, guard: false, drawn: false, disarmed: true, scared: 0, stun: 0, flee: false, wince: null, talk: 0, words: '', y: 0, vy: 0, heading: Math.atan2(from.x - n.x, from.z - n.z) });
  lawTask(n, 'knocked'); n.law = { s: 'out', t: 0, by: null, trail: [], lost: 0, fear: 0 }; law.active = true;
  if (!law.hinted) { law.hinted = true; tellOne(from, 'He is out cold. Tie him up and take him to a guard'); }
  banditDown(n); return true;
}
function setFree(n, why = '') {                        // up and away
  if (why && n.law?.by && !npcs.includes(n.law.by)) tellOne(n.law.by, why);
  lawTask(n, null); n.law = { s: 'free', t: 0, by: null }; n.hp = Math.min(n.hp, 30); n.vx = n.vz = 0;
}

// ----- What T does -----
const lawLeader = i => law.by[i] < 0 ? null : law.by[i] < 10 ? byId(law.by[i]) || null : npcs[law.by[i] - 10] || null;
const lying2 = a => GANG.find(b => b.task?.name === 'knocked' && b.taskFor > .6 && !b.dead && together(b, a) && Math.min(Math.hypot(b.x - a.x, b.z - a.z), Math.hypot(b.x - Math.sin(b.heading) * 1.1 - a.x, b.z - Math.cos(b.heading) * 1.1 - a.z)) < 2.1);
const ledBy = a => GANG.filter((b, i) => !b.dead && !b.gone && b.task?.name === 'bound' && lawLeader(i) === a);
const goodGuard = n => n.armed && !n.bandit && !n.boss && !n.holy && !n.dead && !n.gone && !n.inside && !n.house && !n.angry && !(n.down > 0) && !(n.scared > 0) && !n.mourn && !n.cave && n.tools.hood;
const guardBy = a => npcs.filter(n => goodGuard(n) && !['leads', 'headsman'].includes(n.task?.name) && (!n.law || n.law.s === 'keeper') && Math.hypot(n.x - a.x, n.z - a.z) < 4.2).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0];
const atStage = a => stageStands() && !a.cave && Math.hypot(a.x - SCAFFOLD.x, a.z - SCAFFOLD.z) < 5;
USES.push([() => { const mineNow = ledBy(mine); return mineNow.length && (guardBy(mine) || atStage(mine)) ? mineNow.length > 1 ? 'Hand over the thieves' : 'Hand over the thief' : ''; }, () => { if (net.guest) toHost({ k: 'law', d: 'hand' }); else handOver(mine); }],
  [() => lying2(mine) ? 'Tie up the thief' : '', () => { mine.act = { name: 'bow', length: 1.2, t: 0 }; if (net.guest) toHost({ k: 'law', d: 'tie' }); else tieUp(mine); }]);
fromGuest.law = (a, m) => { if (a.down > 0) return; if (m.d === 'tie') tieUp(a); else if (m.d === 'hand') handOver(a); };
function tieUp(a) {
  const n = lying2(a); if (!n || n.law?.s !== 'out') return; Object.assign(n.law, { s: 'rise', t: 0, by: a, trail: [], lost: 0, fear: 0 }); n.heading = Math.atan2(a.x - n.x, a.z - n.z); lawTask(n, 'rise'); play('cloth', .4, .8);
  tellOne(a, law.led ? 'He is tied up' : 'He is tied up. Lead him to a guard, or to the scaffold in the market square'); law.led = true;
}
function handOver(a) {
  const list = ledBy(a).filter(b => b.law?.s === 'led'); if (!list.length) return; const g = guardBy(a), stage = atStage(a); if (!g && !stage) return;
  const good = rank() < 3, i = list.length;
  for (const b of list) { b.law.fate = law.first && !GANG.some(o => o.law?.fate === 'blade') ? 'blade' : Math.random() < .4 ? 'blade' : 'shame'; if (stage) toPillory(b); else { b.law.by = g; b.law.trail = []; } }
  if (g) { turnTo(g, Math.atan2(a.x - g.x, a.z - g.z), 1); leaveTask(g); g.visit = null; g.law = stage ? { s: 'keeper', t: 0 } : { s: 'escort', t: 0, stop: 2.2, facing: a }; gesture(g, good ? 'salute' : 'shake', 1.8); g.quiet = 0; mutter(g, good ? lawPick(i > 1 ? ['Two of them! Well done.', 'A fine catch. Both of them!'] : ['Well done. I will take him.', 'Good work. He will pay for it.', 'So this is our thief. Thanks!']) : lawPick(['Give him here. I know you too.', 'Brought by a worse one. Go.'])); }
  if (good) deed(LAW.points * i, i > 1 ? 'You handed over two thieves' : 'You handed over a thief', a.id || 0); else tellOne(a, 'The guards take him, without a word of thanks');
  did('thief', a, i);
}
DID.push((what, n) => { if (what === 'thief' && rank() < 3) setTimeout(() => earn(LAW.crowns * clamp(n, 1, 2), 'Your reward'), 2600); });

// ----- Walking where they are told -----
function stroll(n, dt, x, z, pace, stage = false) {    // true when they are there
  const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz), v = d < .06 ? 0 : Math.min(pace, d * 5 + .1), want = !v ? [0, 0] : stage ? [dx / d * v, dz / d * v] : steer(n, x, z, v), k = Math.min(1, dt * 8);
  n.vx += (want[0] - n.vx) * k; n.vz += (want[1] - n.vz) * k; n.speed = Math.hypot(n.vx, n.vz); n.along = [0, 1]; if (n.speed > .12) turnTo(n, Math.atan2(n.vx, n.vz), dt * 7);
  n.x += n.vx * dt; n.z += n.vz * dt; slide(n, dt); if (stage) n.base = (n.base || 0) + (stageAt(n.x, n.z) - (n.base || 0)) * Math.min(1, dt * 12); else collide(n); return d < (stage ? .16 : .5);
}
function stand(n, dt, way = null, stage = false) {
  n.vx *= 1 - Math.min(1, dt * 9); n.vz *= 1 - Math.min(1, dt * 9); n.speed = Math.hypot(n.vx, n.vz); n.x += n.vx * dt; n.z += n.vz * dt; if (way !== null) turnTo(n, way, dt * 6); slide(n, dt); if (!stage) collide(n);
}
// Follow a list of places. The first is on the ground, the rest lead over the steps and the boards.
function onPath(n, dt, L, pace = 1.15) { if (!L.path.length) return true; const [x, z, ground] = L.path[0]; if (stroll(n, dt, x, z, pace, !ground)) L.path.shift(); return !L.path.length; }
const climbTo = (...places) => [[...FOOT, 1], onStage(SCAFFOLD.steps, 1.2), ...places.map(p => onStage(...p))], climbDown = () => [onStage(SCAFFOLD.steps, -.75), onStage(SCAFFOLD.steps, 1.2), FOOT];
function toPillory(b) { const x = lawPlace(GANG.indexOf(b)); Object.assign(b.law, { s: 'climb', t: 0, by: null, path: climbTo([SCAFFOLD.steps, -.85], [x, -.85], [x, -.03]) }); lawTask(b, 'bound'); }
const FACE_ST = -Math.PI / 2;                          // toward the street

function lawThink(n, dt) {                             // false: let them think for themselves
  const L = n.law; L.t += dt; if (n.bandit) { n.talk -= dt; n.quiet = 9; n.stun = 0; n.angry = false; n.scared = 0; n.y = 0; thiefThink(n, L, dt); return true; }
  if (n.angry || n.scared > 0 || n.stun > 0 || n.mourn || n.down > 0 || n.robbed || n.house || n.inside || dread(n)) { unlaw(n); return false; }
  n.talk -= dt; n.quiet -= dt; n.moodFor -= dt; n.grief -= dt; n.stare = 0; n.guard = false; n.gaze = 0; if (n.drawn && !n.move) start(n, 'sheathe');
  if (L.s === 'escort') escort(n, L, dt);
  else if (L.s === 'crowd') {
    if (L.there) { stand(n, dt, Math.atan2(SCAFFOLD.x - n.x, SCAFFOLD.z + L.look - n.z)); if (!n.task && !n.act) lawTask(n, 'jeer'); }
    else if (stroll(n, dt, ...L.spot, 1.7) || L.t > 40) L.there = true;
  } else if (L.s === 'keeper') { if (L.there) { stand(n, dt, FACE_ST); if (!n.task) lawTask(n, 'look'); } else if (stroll(n, dt, ...onStage(-3, 1.7), 1.5) || L.t > 60) L.there = true; }
  else if (L.s === 'hood') {
    if (L.path?.length) onPath(n, dt, L); else if (L.leave) { n.base = 0; collide(n); n.law = { s: 'keeper', t: 0 }; }
    else { stand(n, dt, Math.atan2(...(([x, z]) => [x - n.x, z - n.z])(onStage(-1.45, .5))), true); if (!n.task) lawTask(n, 'headsman'); }
  }
  return true;
}
function unlaw(n) { if (!n.law) return; n.law = null; if (['jeer', 'headsman', 'leads', 'look'].includes(n.task?.name)) leaveTask(n); n.stuck = 0; if (n.base > .1) { [n.x, n.z] = FOOT; n.base = 0; } }
const LAWTASK = { out: 'knocked', rise: 'rise', led: 'bound', climb: 'bound', walk: 'bound' };
function thiefThink(n, L, dt) {
  const i = GANG.indexOf(n), task = LAWTASK[L.s]; if (task && n.task?.name !== task) lawTask(n, task);      // a great weapon may have shaken him out of it
  if (L.s === 'out') { stand(n, dt); if (L.t > LAW.wake) setFree(n); }
  else if (L.s === 'rise') { stand(n, dt); if (L.t > 1.35) { L.s = 'led'; L.t = 0; lawTask(n, 'bound'); } }
  else if (L.s === 'led') onRope(n, L, i, dt);
  else if (L.s === 'climb') {
    if (!stageStands()) return setFree(n); if (n.base > .1 && !L.up) { L.up = true; L.t = 0; } if (L.t > 50 && !L.up) { [n.x, n.z] = FOOT; L.path[0] = [...FOOT, 1]; L.t = 0; }
    if (onPath(n, dt, L)) { [n.x, n.z] = onStage(lawPlace(i), .01); n.base = SCAFFOLD.tall; n.heading = FACE_ST; n.speed = n.vx = n.vz = 0; lawTask(n, 'stocks'); Object.assign(L, { s: 'stocks', t: 0, near: 0 }); if (!L.said) { L.said = true; shout('A thief stands in the pillory in the market square'); } }
  } else if (L.s === 'down') { if (onPath(n, dt, L, 1.4)) { setFree(n); if (nearStage(40)) mutter(n, lawPick(['I will never steal again!', 'I am going, I am going!'])); } }
  else if (L.s === 'walk') { if (onPath(n, dt, L, .8)) { n.heading = FACE_ST; L.s = 'block'; L.t = 0; lawTask(n, 'block'); } }
  else if (L.s === 'free') {
    const d = Math.hypot(hero.x - n.x, hero.z - n.z); if (d > 36 || L.t > 90) { n.gone = true; n.law = null; leaveTask(n); return; }
    const a = Math.atan2(n.x - hero.x, n.z - hero.z); stroll(n, dt, n.x + Math.sin(a) * 6, n.z + Math.cos(a) * 6, 3.8);
  } else if (L.s === 'sink') { n.base = Math.max(-.7, n.base - dt * .45); if (n.base <= -.7) { n.gone = true; n.law = null; n.base = 0; leaveTask(n); } }
  else { n.speed = n.vx = n.vz = 0; n.heading = FACE_ST; if (!yields(n)) lawTask(n, L.s === 'stocks' ? 'stocks' : 'block'); }
}
// On the rope: he walks where the one before him has walked, so he comes round corners and through doors too.
function onRope(n, L, i, dt) {
  const by = L.by, guard = npcs.includes(by), d = by ? Math.hypot(by.x - n.x, by.z - n.z) : 0, other = GANG[1 - i], keep = LAW.keep + (i && other.law?.by === by && other.law.s === 'led' ? .95 : 0);
  if (!by || (guard ? by.dead || by.angry || by.law?.s !== 'escort' : !company().includes(by) || by.down > 0)) return setFree(n, 'The thief ran away');
  if (d > LAW.rope || !!by.cave !== !!n.cave) return setFree(n, 'The rope slipped out of your hand. The thief ran away');
  const last = L.trail[L.trail.length - 1]; if (!last || Math.hypot(last[0] - by.x, last[1] - by.z) > .4) L.trail.push([by.x, by.z]);
  const away = by.y > 2.5 || by.swim || by.fly || by.dive || by.tower || by.storey === 'upper' || by.fall; L.lost = away ? L.lost + dt : 0; if (L.lost > 15) return setFree(n, 'The thief ran away');
  if (!guard) {                                        // busy with somebody else: he works at the knot
    const fight = npcs.some(o => o.angry && Math.hypot(o.x - by.x, o.z - by.z) < 8); L.fear = Math.max(0, L.fear + (fight ? dt : -dt * .5)); if (L.fear > 7 && Math.random() < dt * .16) return setFree(n, 'The thief tore himself free');
    if (d > 7 && !L.slow) { L.slow = true; tellOne(by, 'The rope pulls tight. Slow down'); } else if (d < 4) L.slow = false;
  }
  if (d <= keep) { L.trail = [[by.x, by.z]]; return stand(n, dt, Math.atan2(by.x - n.x, by.z - n.z)); }
  if (away && d < keep + 2) return stand(n, dt);
  while (L.trail.length > 1 && Math.hypot(L.trail[0][0] - n.x, L.trail[0][1] - n.z) < .45) L.trail.shift();
  L.trail.length > 60 && L.trail.shift(); const [x, z] = L.trail[0], v = clamp((d - keep) * 2.4, .3, 4.5), gap = Math.hypot(x - n.x, z - n.z) || .01, k = Math.min(1, dt * 7);
  n.vx += ((x - n.x) / gap * v - n.vx) * k; n.vz += ((z - n.z) / gap * v - n.vz) * k; n.speed = Math.hypot(n.vx, n.vz); n.along = [0, 1]; turnTo(n, Math.atan2(n.vx, n.vz), dt * 7); n.x += n.vx * dt; n.z += n.vz * dt; slide(n, dt); collide(n);
}
// A guard with a thief goes along the roads to the steps of the scaffold. If nobody is looking, they get there sooner.
function escort(n, L, dt) {
  const mineNow = GANG.filter(b => b.law?.by === n); if (!mineNow.length) return unlaw(n); if (!n.folk && !stageStands()) return mineNow.forEach(b => setFree(b)), unlaw(n);
  if ((L.stop -= dt) > 0) return stand(n, dt, L.facing && Math.atan2(L.facing.x - n.x, L.facing.z - n.z)); if (!n.task) lawTask(n, 'leads');
  if (n.folk) return lockUp(n, L, mineNow, dt);        // hook: folk
  const gap = Math.hypot(FOOT[0] - n.x, FOOT[1] - n.z); if (gap < 1.7 || Math.abs(n.x - 4.6) < 1.4 && Math.abs(n.z - FOOT[1]) < 1.6) { for (const b of mineNow) toPillory(b); lawTask(n, null); n.law = { s: 'keeper', t: 0 }; return; }
  if (gap > 14 && (L.t > 8 && !company().some(a => Math.hypot(a.x - n.x, a.z - n.z) < 44) || L.t > 240)) {
    const [x, z] = nearStage(42) ? [1.4, FOOT[1] + 46] : [4.4, FOOT[1] + 1]; if (Math.hypot(x - n.x, z - n.z) > 8) { n.x = x; n.z = z; mineNow.forEach((b, i) => { b.x = x; b.z = z + 1.4 + i * .8; b.law.trail = []; }); L.t = -1e3; return; }
  }
  let x = FOOT[0] - .9, z = FOOT[1]; const lane = n.x > 0 ? 1.4 : -1.4;
  if (n.x < -20) { x = n.x + 7; z = 22; if (Math.abs(n.z - 22) > 2.5) x = n.x + 1; } else if (n.x > 24) { x = n.x - 7; z = n.z > 10 ? 28 : -9.5 + (n.x - 2.6) * .014; } else if (Math.abs(z - n.z) > 8) { if (Math.abs(n.x) > 2.4) { x = lane; z = n.z + Math.sign(z - n.z) * 2; } else { x = lane; z = n.z + Math.sign(z - n.z) * 5; } }
  stroll(n, dt, x, z, 1.55);
}

// ----- The court: who stands there how long, who comes to look, and the blade -----
const CROWD = [[-.05, 4.7], [1.6, 3.6], [2.6, 4.4], [-1.9, 4.1], [-2.7, 4.9], [.75, 5.3], [-1.1, 5.4]];
function gather(want) {
  const here = npcs.filter(n => n.law?.s === 'crowd'); while (here.length > want) unlaw(here.pop()); if (here.length >= want || (law.recruit -= .05) > 0) return; law.recruit = .8;
  const spot = CROWD.findIndex((_, i) => !here.some(n => n.law.i === i)); if (spot < 0) return; const [x, z] = onStage(...CROWD[spot]);
  const who = npcs.filter(n => free(n) && !n.armed && !n.law && !n.house && !n.visit && !n.holy && !n.barber && n.kin && n.stops[0][0] !== 'sell' && Math.hypot(n.x - x, n.z - z) < 45).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (!who) return;
  leaveTask(who); who.law = { s: 'crowd', t: 0, i: spot, spot: [x, z], look: CROWD[spot][0] > -.3 ? 1.3 : 0 }; feel(who, 'angry', 20);
}
function holdCourt(dt) {
  for (const n of npcs) if (n.dead && n.law && !n.bandit) n.law = null;      // the dead keep no place here
  const held = GANG.filter(b => b.law?.s === 'stocks'), near = nearStage(46), S = law.show; if (S && (S.n.law === null || S.n.dead || !stageStands())) { law.show = null; endShow(); }
  const busy2 = held.length || law.show; let keeper = npcs.find(n => n.law?.s === 'keeper' || n.law?.s === 'hood'); if (!busy2 && !GANG.some(b => b.law?.s === 'climb')) { gather(0); if (keeper?.law.s === 'keeper') unlaw(keeper); return; }
  gather(!near ? 0 : law.show ? 7 : 4);
  if (!keeper && !GANG.some(b => b.law && npcs.includes(b.law.by)) && (law.call = (law.call || 0) - dt) <= 0) { law.call = 2; keeper = npcs.filter(n => goodGuard(n) && !n.law && Math.hypot(n.x - SCAFFOLD.x, n.z - SCAFFOLD.z) < 70).sort((a, b) => Math.hypot(a.x - SCAFFOLD.x, a.z - SCAFFOLD.z) - Math.hypot(b.x - SCAFFOLD.x, b.z - SCAFFOLD.z))[0]; if (keeper) { leaveTask(keeper); keeper.law = { s: 'keeper', t: 0 }; } }
  // Words and cabbages.
  const crowd = npcs.filter(n => n.law?.s === 'crowd' && n.law.there); if (crowd.length && near) {
    if ((law.shouting -= dt) <= 0) { law.shouting = 3.5 + Math.random() * 3; if (held.length && Math.random() < .25) { const b = lawPick(held); mutter(b, lawPick(['Not the face!', 'I am sorry! I am sorry!', 'It was not me!', 'My neck hurts.', 'Is that a cabbage? Oh no.'])); b.quiet = 9; } else { const n = lawPick(crowd); mutter(n, lawPick(['Thief!', 'Shame on you!', 'Give back my purse!', 'Not so brave now!', 'Look at him now!', 'Serves you right!'])); feel(n, 'angry', 8); } }
    if (held.length && !law.show && (law.throwing -= dt) <= 0) { law.throwing = 3 + Math.random() * 4; const n = lawPick(crowd); n.act = null; if (n.task?.name === 'jeer') leaveTask(n); gesture(n, 'hurl', .9); }
  }
  for (const b of held) {
    const L = b.law; if (!stageStands()) { setFree(b); continue; } if (near) L.near += dt;
    if (L.fate === 'blade' && !law.show) {
      if (L.t > LAW.sentence && !L.told) { L.told = true; if (day.dark > .4) shout('The thief will lose his head at first light, in the market square'); else shout('The thief will lose his head today, in the market square'); }
      if (L.t > LAW.sentence + 5 && near && nearStage(30) && keeper?.law.there && (day.dark < .4 || L.t > 240)) startShow(b, keeper); else if (L.t > LAW.patience) L.fate = 'shame';
    } else if (L.fate !== 'blade' && !law.show && (L.near > LAW.shame || L.t > 220)) { Object.assign(L, { s: 'down', t: 0, path: [onStage(lawPlace(GANG.indexOf(b)), -.75), ...climbDown()] }); lawTask(b, null); if (near) shout('The thief has had enough. He is let go'); }
  }
  if (law.show) playShow(law.show, dt, crowd);
}
function startShow(b, keeper) {
  law.show = { n: b, g: keeper, t: 0, step: 0 }; const [x, z] = [SCAFFOLD.blade[0], SCAFFOLD.blade[1]], home = lawPlace(GANG.indexOf(b));
  Object.assign(b.law, { s: 'walk', t: 0, path: [onStage(home, -.85), onStage(SCAFFOLD.steps, -.95), onStage(x, -.95), onStage(x, z - .55)] }); lawTask(b, 'bound'); herald('The thief must pay', 'He is led to the guillotine in the market square');
}
function playShow(S, dt, crowd) {
  S.t += dt; const b = S.n, L = b.law, g = S.g;
  if (S.step === 0) {                                  // the guard follows when the way is clear
    if (!g.law || g.law.s !== 'keeper' && g.law.s !== 'hood') { L.fate = 'blade'; toStocks(b); law.show = null; return; }
    if (S.t > 5 && g.law.s === 'keeper') { lawTask(g, null); g.law = { s: 'hood', t: 0, path: climbTo([-.62, .2]) }; }
    if (L.s === 'block' && g.task?.name === 'headsman' || S.t > 45 && L.s === 'block') { S.step = 1; S.t = 0; mutter(g, 'Thief! Now you will pay.'); }
  } else if (S.step === 1) { if (S.t > 2.6 && !S.beg) { S.beg = true; mutter(b, 'Mercy! Please!'); b.quiet = 9; } if (S.t > 5.2) { S.step = 2; S.t = 0; lawTask(b, 'doomed'); L.s = 'doomed'; b.talk = 0; b.words = ''; } }
  else if (S.step === 2) { if (S.t > .55) { S.step = 3; S.t = 0; lawTask(b, 'headless'); L.s = 'headless'; for (const n of crowd) { leaveTask(n); gesture(n, Math.random() < .5 ? 'gasp' : 'flinch', 1.6); feel(n, 'afraid', 3); } if (law.first) { law.first = false; save('beheaded', 1); } } }
  else if (S.step === 3) { if (S.t > 4 && g.law?.s === 'hood' && !g.law.leave) { lawTask(g, null); g.law.leave = true; g.law.path = [onStage(-.6, -.75), ...climbDown()]; } if (S.t > 15) { S.step = 4; L.s = 'sink'; L.t = 0; law.show = null; endShow(); } }
}
function toStocks(b) { const x = lawPlace(GANG.indexOf(b)); Object.assign(b.law, { s: 'climb', up: true, t: 0, path: [onStage(SCAFFOLD.steps, -.85), onStage(x, -.85), onStage(x, -.03)] }); lawTask(b, 'bound'); }
function endShow() { for (const n of npcs) if (n.law?.s === 'hood' && !n.law.leave) { lawTask(n, null); n.law.leave = true; n.law.path = n.base > .1 ? [onStage(-.6, -.75), ...climbDown()] : []; } }
function dismiss() {                                   // no more of this: hide and seek begins, the bomb has fallen, or this game now follows another
  law.active = false; law.show = null; law.by = [-1, -1]; for (const n of npcs) if (n.law) { if (n.bandit) { n.law = null; if (!n.dead) { leaveTask(n); n.gone = true; n.base = 0; } } else unlaw(n); }
}

// ----- On every screen: ropes, stars, cabbages, the blade and the head -----
fromHost.law = m => { if (Array.isArray(m.l) && m.l.length === 2 && m.l.every(v => Number.isInteger(v) && v >= -1 && v < npcs.length + 10)) law.by = m.l.slice(); };
const lawProps = (() => {
  const ropes = GANG.map(() => {
    const N9 = 9, g = new THREE.BufferGeometry(), idx = [], color = new THREE.Color(0xb89a62), pat = []; for (let i = 0; i < N9 - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); }
    for (const [name, size] of [['position', 3], ['normal', 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(N9 * 4 * size), size)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: N9 * 4 }, () => [color.r, color.g, color.b]).flat(), 3)); for (let i = 0; i < N9; i++) for (let k = 0; k < 4; k++) pat.push(k / 4, i * .6, PATTERN.hair); g.setAttribute('pattern', new THREE.Float32BufferAttribute(pat, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, bodyMaterial); m.castShadow = true; m.layers.set(1); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  });
  const stars = GANG.map(() => { const m = prop([0, 1, 2, 3].flatMap(i => [0, 1].map(k => dress(new THREE.OctahedronGeometry(.04, 0).scale(1, .28, 1).rotateX(Math.PI / 2).rotateZ(k * Math.PI / 4).translate(0, 0, .2).rotateY(i * Math.PI / 2), 0xffdc6a)))); m.castShadow = false; scene.add(m); return m; });
  const leaves = [paint(new THREE.IcosahedronGeometry(.085, 2), (x, y, z) => tint(0x8fb86a, .8 + .35 * Math.abs(Math.sin(Math.atan2(z, x) * 4 + y * 30)))), ...[0, 1, 2, 3, 4].map(i => paint(new THREE.SphereGeometry(.1, 6, 3, 0, 1.5, .9, 1.3).rotateZ(.25).rotateY(i * 1.257), i % 2 ? 0x6b9048 : 0x7da35a))], greens = new THREE.InstancedMesh(merge(leaves), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 6);
  greens.frustumCulled = false; greens.visible = false; greens.castShadow = true; scene.add(greens);
  return { ropes, stars, greens, list: Array.from({ length: 6 }, () => ({ t: 99, long: .6, from: V(0, 0, 0), to: V(0, 0, 0), v: V(0, 0, 0), at: V(0, -9, 0), hit: null })), next: 0, thrown: new WeakSet() };
})();
const ropeA = V(0, 0, 0), ropeB = V(0, 0, 0), ropeP = V(0, 0, 0), ropeN = V(0, 0, 0), ropeU = V(0, 0, 0), ropeS = V(0, 0, 0);
function drawRope(m, thief, by) {
  thief.model.userData.torso.updateWorldMatrix(true, false); ropeA.set(0, .07, .27).applyMatrix4(thief.model.userData.torso.matrixWorld);
  const u = by.model.userData, waist = by.torch || by.drawn && by.guard; if (waist) { u.torso.updateWorldMatrix(true, false); ropeB.set(.1, .06, -.14).applyMatrix4(u.torso.matrixWorld); } else { u.arms[1].wrist.updateWorldMatrix(true, false); ropeB.set(0, -.07, .015).applyMatrix4(u.arms[1].wrist.matrixWorld); }
  const d = ropeA.distanceTo(ropeB), sag = clamp(.62 * (1 - d / 2.9), .02, .6), floor = Math.min(thief.base || 0, by.base || 0) + .06, p = m.geometry.attributes.position, nm = m.geometry.attributes.normal; ropeN.subVectors(ropeB, ropeA).normalize(); ropeS.crossVectors(ropeN, UP).normalize(); ropeU.crossVectors(ropeS, ropeN);
  for (let i = 0; i < 9; i++) { const f = i / 8; ropeP.lerpVectors(ropeA, ropeB, f); ropeP.y = Math.max(ropeP.y - sag * 4 * f * (1 - f), Math.min(ropeP.y, floor)); for (let k = 0; k < 4; k++) { const c = Math.cos(k * 1.571) * .016, s = Math.sin(k * 1.571) * .016, x = ropeS.x * c + ropeU.x * s, y = ropeS.y * c + ropeU.y * s, z = ropeS.z * c + ropeU.z * s; p.setXYZ(i * 4 + k, ropeP.x + x, ropeP.y + y, ropeP.z + z); nm.setXYZ(i * 4 + k, x * 60, y * 60, z * 60); } }
  p.needsUpdate = nm.needsUpdate = true;
}
const stageBlood = (at, way, count, force) => { const before = nextBit; bleed(at, way, count, force); for (let i = 0; i < count; i++) specks[(before + i) % BITS].floor = SCAFFOLD.tall + .012; };
// The head comes off with the same cut as anywhere else, but falls into the basket.
function behead(n, late) {
  const u = n.model.userData; if (u.head.scale.x < .5) return; sever(n, 'head', FACE_ST); const o = loose.pop(), f = fountains.pop(); if (!o) return; const [x, z] = onStage(...SCAFFOLD.basket);
  law.heads.push({ n, mesh: o.mesh, stump: f.at, t: late ? 9 : 0, from: o.mesh.position.clone(), to: V(x, SCAFFOLD.tall + .24, z) }); if (!late) { stageBlood(o.mesh.position, FACE_ST, 34, .8); shake = Math.max(shake, .5 * nearness(SCAFFOLD.x, SCAFFOLD.z, 20)); }
}
function updateStage(dt) {
  const doomed = GANG.find(b => !b.dead && !b.gone && ['doomed', 'headless'].includes(b.task?.name)), ear = nearness(SCAFFOLD.x, SCAFFOLD.z, 34);
  if (doomed) { if (law.high > 0) { law.fall += dt * 9; law.high -= law.fall * dt; if (law.high <= 0) { law.high = 0; law.fall = 0; peal('ring', ear * .4, .55); peal('blow', ear * .9, .8); peal('land', ear * .8, .7, .22); } } if (law.high === 0 && doomed.group.visible) behead(doomed, doomed.taskFor > 3); }
  else if (law.high < 1) { law.fall = 0; law.high = Math.min(1, law.high + dt * .3); }
  const b = scaffold.blade; b.position.y = SCAFFOLD.tall + SCAFFOLD.block - .1 + (SCAFFOLD.up - SCAFFOLD.block + .1) * law.high; b.visible = !doomsday.ruined && stageStands() && Math.hypot(mine.x - SCAFFOLD.x, mine.z - SCAFFOLD.z) < scene.fog.far;
  for (let i = law.heads.length - 1; i >= 0; i--) {
    const h = law.heads[i], n = h.n; h.t += dt; if (n.dead || n.gone || !['doomed', 'headless'].includes(n.task?.name)) { scene.remove(h.mesh); h.mesh.geometry.dispose(); if (!n.dead) mendHead(n); law.heads.splice(i, 1); continue; }
    const k = Math.min(1, h.t / .34); h.mesh.position.lerpVectors(h.from, h.to, k); h.mesh.position.y = h.from.y + (h.to.y - h.from.y) * k * k + Math.max(0, Math.sin((h.t - .34) * 14)) * .05 * Math.exp(-Math.max(0, h.t - .34) * 9) * (k === 1 ? 1 : 0); h.mesh.rotation.set(-.5 * k, .5 * k, .35 * k); h.mesh.visible = n.group.visible && !doomsday.ruined;
    if (h.t < 1.9 && n.group.visible && Math.random() < dt * 40 * (.4 + .6 * Math.abs(Math.sin(h.t * 7)))) stageBlood(h.stump.getWorldPosition(ropeP), FACE_ST, 2, .55);
  }
  for (const n of GANG) if (n.cuts?.length && !n.dead && !law.heads.some(h => h.n === n)) mendHead(n);
}
function mendHead(n) { for (const [bone, stump] of n.cuts || []) { bone.scale.setScalar(1); stump.parent?.remove(stump); } n.cuts = []; }
function updateGreens(dt) {
  const P = lawProps; if (Math.hypot(mine.x - SCAFFOLD.x, mine.z - SCAFFOLD.z) < 45) for (const n of npcs) if (n.act?.name === 'hurl' && n.act.t > .42 && !P.thrown.has(n.act)) {
    P.thrown.add(n.act); const at = GANG.filter(b => b.task?.name === 'stocks' && !b.gone); if (!at.length || !n.group.visible) continue; const b = lawPick(at), c = P.list[P.next]; P.next = (P.next + 1) % 6; const miss = Math.random() < .3; b.model.userData.head.getWorldPosition(c.to); c.to.y += miss ? -.3 : .06; c.to.z += miss ? (Math.random() - .5) * .9 : 0; c.to.x -= miss ? 0 : .1;
    c.from.set(n.x + Math.sin(n.heading) * .5, (n.base || 0) + 1.55, n.z + Math.cos(n.heading) * .5); Object.assign(c, { t: 0, long: .3 + c.from.distanceTo(c.to) * .085, hit: miss ? null : b, landed: false }); peal('swing', nearness(n.x, n.z) * .25, 1.3);
  }
  P.greens.visible = P.list.some(c => c.t < 14) && !doomsday.ruined; if (!P.greens.visible) return;
  P.list.forEach((c, i) => {
    c.t += dt; if (c.t < c.long) { const f = c.t / c.long; c.at.lerpVectors(c.from, c.to, f); c.at.y += Math.sin(f * Math.PI) * .9; }
    else if (!c.landed && c.t < 14) { c.landed = true; c.v.set(-1 - Math.random(), 1.2, (Math.random() - .5) * 1.6); burst(c.at, 0x8fb86a, 14, 2.2); peal('land', nearness(c.at.x, c.at.z) * .7, 1.5); if (c.hit) { c.hit.joltV += 2.6; c.hit.joltDir = 0; } }
    else if (c.t < 14) { const low = stageAt(c.at.x, c.at.z) * (SCAFFOLD.x - c.at.x < SCAFFOLD.deep ? 1 : 0) + .1; c.v.y -= 11 * dt; c.at.addScaledVector(c.v, dt); if (c.at.y < low) { c.at.y = low; c.v.y = Math.abs(c.v.y) * .3; c.v.x *= .55; c.v.z *= .55; if (c.v.y < .4) c.v.set(0, 0, 0); } }
    P.greens.setMatrixAt(i, matrix(c.at, c.t * (c.v.x || c.t < c.long ? 5 : 0) + i, c.t < 14 ? smooth(14 - c.t, 0, 1.5) || .0001 : .0001, c.t < c.long ? c.t * 9 : i));
  }); P.greens.instanceMatrix.needsUpdate = true;
}
EACH.push((dt, time) => {
  if (net.guest) { if (law.active) { dismiss(); law.active = false; } }
  else {
    if (!law.active && (law.by[0] !== -1 || law.by[1] !== -1)) law.by = [-1, -1];      // back from somebody else's room
    if (law.active || GANG.some(b => !b.gone)) {
      if (doomsday.ruined || hideGame.phase) { dismiss(); if (hideGame.phase) { for (const b of GANG) { b.gone = true; b.angry = false; } if (robbery.victim) robbery.victim.robbed = null; Object.assign(robbery, { victim: null, state: 'none', wait: 60 }); } }
      else if (law.active) { holdCourt(dt); law.by = GANG.map(b => b.law?.by && ['rise', 'led'].includes(b.law.s) ? npcs.includes(b.law.by) ? npcs.indexOf(b.law.by) + 10 : b.law.by.id || 0 : -1); if (!npcs.some(n => n.law) && !law.show) law.active = false; }
    }
    if (net.host) { const now = law.by.join(); if ((law.clock -= dt) <= 0 && now !== '-1,-1' || now !== law.told) { law.told = now; law.clock = 2; toAll({ k: 'law', l: law.by }); } }
  }
  GANG.forEach((b, i) => {
    const by = b.task?.name === 'bound' || b.task?.name === 'rise' ? lawLeader(i) : null, r = lawProps.ropes[i], s = lawProps.stars[i], seen = b.group.visible && !b.dead && !doomsday.ruined;
    r.visible = !!by && seen && (by === mine || by.group.visible) && b.taskFor > .3 && Math.hypot(by.x - b.x, by.z - b.z) < 14; if (r.visible) drawRope(r, b, by);
    s.visible = seen && b.task?.name === 'knocked' && b.taskFor > .55; if (s.visible) { b.model.userData.head.getWorldPosition(s.position); s.position.y += .24 + Math.sin(time * 3) * .02; s.rotation.set(.18, time * 2.6, 0); }
    if (net.guest) { if (b.task?.name === 'knocked' && b.taskFor < .3 && law.held?.[i]) { b.drawn = true; dropSword(b); } (law.held ||= [])[i] = b.drawn; }
  });
  updateStage(dt); updateGreens(dt);
});
