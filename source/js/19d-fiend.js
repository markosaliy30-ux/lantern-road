// ---------- The thing in the dark wood ----------
// Only by night, only under the trees. It keeps behind a trunk, far off, and lets one eye round the bark; look
// straight at it and it is gone. When you walk it creeps after you on all fours; when you stop, so does it. It has
// heard people scream, and people call for help, and it does both nearly right. Then it runs.
// If its hands close on you, you are dead: it lifts you to its face, and then it bites, or throws you away.
const FIEND_STATES = ['gone', 'peek', 'creep', 'rise', 'chase', 'flee', 'snatch', 'hold', 'bite', 'hurl'], FIEND_HP = 420;
const fiend = (() => {
  const model = makeSkinwalker();
  const f = makeActor(model, { x: -140, z: -110, fiend: true, bandit: true, armed: true, girth: .7, tall: LONG.tall + .15, hp: FIEND_HP, max: FIEND_HP, state: 'gone', clock: 0, rest: 6, nerve: 0, out: 0, side: 1, low: 0, wild: 0, vx: 0, vz: 0, talk: 0, words: '', stops: [], stun: 0, gaze: 0, carry: null, tools: {}, quiet: 1e9, cool: 0, swipe: 0, call: 5, prey: null, inside: true });
  f.vox = 'm1'; f.woman = false; f.name = 'The Thing in the Wood'; f.seen = {}; f.grief = f.moodFor = f.stare = f.calm = 0; f.tone = .6; f.disarmed = true;
  f.onHurt = (from, heavy) => fiendHurt(f, from, heavy);
  f.group.add(model); scene.add(f.group); npcs.push(f); f.group.visible = false; return f;
})();
const hunting = f => f.state === 'rise' || f.state === 'chase', seizing = f => f.state === 'snatch' || f.state === 'hold' || f.state === 'bite' || f.state === 'hurl';
const d0 = f => Math.hypot(f.x - hero.x, f.z - hero.z);
const reachable = a => !a.tower && a.x < -80 && !inVale(a) && !(a.down > 0) && !a.house;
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
// It feels very little. A heavy blow stops it for a breath; two of them, from somebody else, and it lets go of whoever it holds.
function fiendHurt(f, from, heavy) {
  f.kx *= .3; f.kz *= .3; f.call = Math.min(f.call, .2);
  if (seizing(f)) { if (f.state === 'hold' && from !== f.prey && (f.grip = (f.grip || 0) + (heavy ? 1 : .5)) >= 2) { f.state = 'chase'; f.stun = 1.2; f.cool = 1.5; } return; }
  if (f.state !== 'chase') { f.state = 'chase'; f.hunt = 0; f.prey = from; } f.angry = true; if (heavy && f.stun < -2.5) f.stun = .45;
}
const inWood = a => reachable(a) && !a.cave && (a.base || 0) < 2 && inDarkwood(a.x, a.z) && gloom(a.x, a.z) > .12;
const fiendWakes = () => { fiend.out = 0; fiend.state = 'rise'; fiend.clock = 1.15; fiend.angry = true; fiend.prey = hero; fiend.hunt = 0; };
function thinkFiend(f, dt) {
  if (seizing(f) && !f.dead) return seize(f, dt);
  if (f.rampage && !f.dead) return rampaging(f, dt);
  f.clock -= dt; f.stun -= dt; f.cool -= dt;
  if (f.dead) { f.vx = f.vz = f.speed = 0; if (f.dead.t < 1) { slide(f, dt); collide(f); } f.deadFor = (f.deadFor || 0) + dt; if ((day.dark < .05 || f.deadFor > 150) && (f.gone || d0(f) > 42)) { revive(f); f.gone = false; f.hp = f.max; f.deadFor = 0; fiendVanish(f, 10); } return; }
  if (f.state === 'gone' && friends.length && !inWood(hero)) { const lost = company().filter(inWood); if (lost.length) return asPlayer(lost[Math.floor(Math.random() * lost.length)], () => thinkFiend(f, dt)); }      // anybody at all under the trees will do
  const dx = hero.x - f.x, dz = hero.z - f.z, d = Math.hypot(dx, dz) || .01, toHero = Math.atan2(dx, dz), night = day.dark > .75;
  const talk = d < 48 || f.state === 'gone' ? voiceCarries(hero) : 0;      // hook: vale-voice (it follows voices)
  let vx = 0, vz = 0, face = toHero, turn = 6;
  if (f.state === 'gone') {
    f.inside = true; f.rest -= dt * (1 + talk * 3); if (!night) { f.hp = f.max; f.rest = Math.min(f.rest, 8); }
    if (night && f.rest <= 0 && inWood(hero)) {
      const t = hidingTree(f, 22, 34, false); f.rest = 1;
      if (t) { f.tree = t; f.state = 'peek'; f.clock = 1.5 + Math.random() * 2; f.look = false; f.out = f.caught = 0; f.gone = false; f.side = Math.random() < .5 ? -1 : 1; f.nerve = f.looks = 0; f.brave = 30 + Math.random() * 18; f.inside = false; f.x = t[0]; f.z = t[1]; f.base = 0; f.call = 5 + Math.random() * 6; f.prey = hero; behind(f, 1); f.heading = toHero; }
    }
    return;
  }
  if (!night && f.state !== 'flee') { f.state = 'flee'; f.clock = 9; }
  if (f.state === 'peek') {
    f.nerve += dt * ((hero.drawn ? 1.3 : 1) * (hero.torch ? .85 : 1.15) + talk * 4); f.angry = false; f.prey = hero;
    const off = watched(f), v = viewer(hero); face = Math.atan2(v.x - f.x, v.z - f.z); turn = 9;
    // Out by the breadth of an eye, over three slow seconds; then not a hair's movement. Look its way, or come nearer, and it slips back.
    f.caught = f.look && off < .16 ? (f.caught || 0) + dt : 0;
    if (f.look && (f.clock <= 0 || f.caught > f.nerveless || d < f.from - 2.4 || d > f.from + 7)) { f.look = false; f.clock = f.clock <= 0 || d > f.from + 7 ? 1.2 + Math.random() * 1.6 : 2.2 + Math.random() * 2.5; }
    else if (!f.look && f.clock <= 0 && off > .2 && d > 7) { f.look = true; f.clock = 6.5 + Math.random() * 5; f.from = d; f.nerveless = .3 + Math.random() * .45; f.looks = (f.looks || 0) + 1; if (Math.random() < .4) f.side = -f.side; }
    f.out = f.look ? f.side * Math.min(1, Math.max(0, f.out * f.side) + dt / 3.2) : Math.sign(f.out) * Math.max(0, Math.abs(f.out) - dt / .2); behind(f, Math.min(1, dt * 9));
    const near = Math.max(12, 26 - f.nerve * .5);
    if (d < 5.5 || f.nerve > f.brave && d < 17 || f.nerve > f.brave + 26 && d < 26) fiendWakes();      // only from close by
    else if (!reachable(hero) || !inDarkwood(hero.x, hero.z, 8) || d > 48) { if (d > 40) fiendVanish(f, 12); else { f.state = 'flee'; f.clock = 6; } }
    else if ((d > near + 4 || ((hero.speed > .8 || talk > .1) && f.nerve > 5)) && !f.out && !f.look && f.looks > 0 && off > .2) {
      const t = hidingTree(f, near, near + 9, true); if (t) { f.tree = t; f.state = 'creep'; f.clock = 11; f.looks = 0; }
    }
  } else if (f.state === 'creep') {
    f.nerve += dt * (1 + talk * 4); f.out = 0;
    const off = watched(f); f.gazed = off < .2 ? (f.gazed || 0) + dt : 0;
    const still = (hero.speed < .25 && d < 32 && f.nerve % 7 < 3.2) || (f.gazed > 0 && f.gazed < 3.5), [tx, tz] = hide(f);       // stands stock-still if you stop, or look
    if (still) f.clock += dt;
    if (Math.hypot(tx - f.x, tz - f.z) < .5) { f.state = 'peek'; f.look = false; f.clock = .8 + Math.random() * 1.5; f.side = Math.random() < .5 ? -1 : 1; }
    else if (f.clock <= 0) { f.clock = 6; f.tree = darkTrees.reduce((a, t) => straight(t) && Math.hypot(t[0] - f.x, t[1] - f.z) < Math.hypot(a[0] - f.x, a[1] - f.z) ? t : a, f.tree); }      // cannot get there: the nearest trunk will do
    else if (!still) { [vx, vz] = steer(f, tx, tz, d < 18 ? 2.3 : off > .75 ? 5 : 3.6); face = Math.atan2(vx, vz); turn = 7; }
    if (d < 5.5 || f.nerve > f.brave + 4 && d < 15) fiendWakes(); if (!reachable(hero)) { f.state = 'flee'; f.clock = 6; }
  } else if (f.state === 'rise') { turn = 9; if (f.clock <= 0) { f.state = 'chase'; f.cool = .3; } }
  else if (f.state === 'chase') {
    f.hunt += dt; f.angry = true; turn = 10;
    if (f.stun <= 0) {
      if (d < 2.7 && f.cool <= 0 && together(f, hero)) { reachFor(f, hero); return; }
      if (d > 1.7) [vx, vz] = steer(f, hero.x, hero.z, f.hunt < 1.2 ? 3.9 : 5.35);
      else { vx = dz / d * f.side * 1.4; vz = -dx / d * f.side * 1.4; }
    }
    if (hero.down > 0 || !reachable(hero) || f.hunt > 45 || (!inDarkwood(hero.x, hero.z, 16) && d > 5)) { f.state = 'flee'; f.clock = 8; f.angry = false; }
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
// ----- The catch -----
function reachFor(f, q) { f.state = 'snatch'; f.clock = 0; f.prey = q; f.reached = false; f.grip = 0; }
const rolled = q => q.move === 'roll' && q.t > .02 && q.t < .62;
// Which way to throw: over open ground, if there is any, with twelve metres to fall in.
function clearWay(f) {
  let best = f.heading, room = -1;
  for (let i = 0; i < 9; i++) { const q = f.heading + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .32; let free = 13; for (const t of darkTrees) { const dx = t[0] - f.x, dz = t[1] - f.z, k = dx * Math.sin(q) + dz * Math.cos(q); if (k > 1 && k < free && Math.abs(dx * Math.cos(q) - dz * Math.sin(q)) < t[2] + .5) free = k; } if (free > room + .5) { room = free; best = q; } }
  return best;
}
function seize(f, dt) {                                // decided by whoever thinks for it; every screen then plays its own part, in fiendGrip
  const q = f.prey, s = f.state; f.clock += dt; f.stun -= dt; f.cool -= dt; f.angry = true; f.inside = f.gone = false;
  const lost = !q || q.dead || q.inside || q.gone || oneOfUs(q) && !company().includes(q), dx = q ? q.x - f.x : 0, dz = q ? q.z - f.z : 1, d = Math.hypot(dx, dz) || .01; let pace = 0;
  const over = () => { f.prey = null; f.state = f.rampage ? 'chase' : 'flee'; f.clock = 8; f.cool = 1.5; };
  if (lost) return over();
  if (s === 'snatch') {
    if (f.clock < .42) { turnTo(f, Math.atan2(dx, dz), dt * 7); if (d > 1.5) pace = 3.4; }
    if (!f.reached && f.clock >= .45) {
      f.reached = true;
      if (d < 3 && Math.abs(facing(f, q)) < .7 && !q.cave === !f.cave && !q.house && Math.abs((q.base || 0) - (f.base || 0)) < 1.2 && q.y < 1.3 && !rolled(q) && !(q.down > 0)) {
        if (!oneOfUs(q)) maul(f, q, 999, { crush: true });
        else if (q.safe) { f.stun = 1.8; f.cool = 3; f.state = 'chase'; f.kx = -dx / d * 9; f.kz = -dz / d * 9; burst(V(q.x, (q.base || 0) + 1.3, q.z), 0xffe08a, 22, 4); }
        else { f.state = 'hold'; f.clock = 0; f.end = Math.random() < .5 ? 'bite' : 'hurl'; f.throwTo = clearWay(f); f.vx = f.vz = 0; }
      }
    }
    if (f.state === 'snatch' && f.clock > 1) { f.state = 'chase'; f.cool = .7 + Math.random() * .5; }
  } else if (s === 'hold') {
    if (f.clock > .55 && f.end === 'hurl') turnTo(f, f.throwTo, dt * 4);
    if (q.down > 0) over(); else if (f.clock > 1.35) { f.state = f.end; f.clock = 0; }
  } else if (f.clock > 2.9) over();
  f.vx = Math.sin(f.heading) * pace; f.vz = Math.cos(f.heading) * pace; f.x += f.vx * dt; f.z += f.vz * dt; f.speed = pace; fall(f, dt); slide(f, dt); collide(f);
}
// What happens to the one it caught, on their own screen; and what everybody else sees of it.
const scare = { held: false, roll: 0, black: 0, red: 0 }, HELD = { out: .84, up: 1.5 };
const jaws = document.createElement('div'); jaws.hidden = true; jaws.style.cssText = 'position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden';
{ const tooth = up => { const pts = ['0% 0%', '100% 0%']; for (let i = 11; i >= 0; i--) { const l = [0, 10, 4, 14, 7, 12, 3, 9, 15, 5, 11, 6][i]; pts.push(`${(i + .92) / 12 * 100}% ${80 - l * .3}%`, `${(i + .5) / 12 * 100}% ${100 - l}%`, `${(i + .08) / 12 * 100}% ${80 - l * .3}%`); } return `position:absolute;left:0;right:0;height:62%;${up ? 'top:0' : 'bottom:0'};background:linear-gradient(${up ? '180deg' : '0deg'},#080202 0 62%,#3a0c0c 72%,#8d7d58 80%,#cfc398);clip-path:polygon(${pts.map(p => up ? p : p.split(' ')[0] + ' ' + (100 - parseFloat(p.split(' ')[1])) + '%').join(',')})`; }; for (const up of [true, false]) { const d = document.createElement('div'); d.style.cssText = tooth(up); jaws.append(d); } const wash = document.createElement('div'); wash.style.cssText = 'position:absolute;inset:0;background:#200403'; jaws.append(wash); document.body.append(jaws); }
function showJaws() {                                  // black: 1 shut, 0 open; red: what is left on your eyes afterwards
  const on = scare.black > .01 || scare.red > .01; if (jaws.hidden === on) jaws.hidden = !on; if (!on) return;
  jaws.children[0].style.transform = `translateY(${-(1 - Math.min(1, scare.black)) * 102}%)`; jaws.children[1].style.transform = `translateY(${(1 - Math.min(1, scare.black)) * 102}%)`; jaws.children[2].style.opacity = scare.red.toFixed(2);
}
function headless(a) {                                 // it keeps the head
  a.model.userData.head.scale.setScalar(1); const n = loose.length; sever(a, 'head', 0); if (loose.length > n) { const o = loose.pop(); scene.remove(o.mesh); o.mesh.geometry.dispose(); } a.bitten = true;
}
function regrow(a) { for (const [bone, stump] of a.cuts || []) { bone.scale.setScalar(1); stump.parent?.remove(stump); } a.cuts = []; a.bitten = false; a.slain = 0; a.laid = 0; }
function doom(a, how) {
  Object.assign(a, { hp: 0, move: null, guard: false, slain: 4.6, laid: 0, down: 4.6, downFor: 4.6, kx: 0, kz: 0 });
  if (how === 'bite') headless(a); else bleed(V(a.x, (a.base || 0) + .4, a.z), Math.random() * 6, 30);
  if (a !== mine) return;
  eyes.k = 0; eyes.on = false; scare.roll = 0; scare.red = 1; shake = 1.4; yaw = Math.atan2(a.x - fiend.x, a.z - fiend.z) + (how === 'bite' ? 1.25 : .5); pitch = .2;
  banner('It caught you', touching ? 'Next time, roll the moment its arms go up' : 'Next time, roll (C) the moment its arms go up');
}
function fiendGrip(dt) {
  const f = fiend, s = f.state, t = f.st || 0, me = mine, his = f.prey === me && !f.dead && !f.gone;
  scare.red = Math.max(0, scare.red - dt * (scare.red > .8 ? .9 : 2)); scare.black = Math.max(0, scare.black - dt * 3);
  if (his && s === 'hold' && !(me.down > 0) && !me.dead) { if (!scare.held) { scare.held = true; if (seat) standUp(); shake = 1.6; $('note').classList.remove('show'); } }
  if (scare.held) {
    const biting = s === 'bite' && t < 1, flinging = s === 'hurl' && t < .3 && !me.flung;
    if (!his || !(s === 'hold' || biting || flinging)) { scare.held = false; if (s === 'chase') me.vy = 1; }      // somebody made it let go, or it has finished
    else {
      const k = Math.min(1, dt * 13), over = flinging ? smooth(t, 0, .2) : 0, out = HELD.out - over * 1.5;
      me.x += (f.x + Math.sin(f.heading) * out - me.x) * k; me.z += (f.z + Math.cos(f.heading) * out - me.z) * k; me.y += (HELD.up + over * .5 - me.y) * Math.min(1, dt * 11);
      me.vy = me.speed = me.kx = me.kz = 0; me.move = null; me.guard = false; heading = me.heading = f.heading + Math.PI; if (!(me.down > 0)) shake = Math.max(shake, .3 + (t > .8 || s !== 'hold' ? .7 : 0));
      if (s === 'bite' && !(me.down > 0)) { scare.black = Math.max(scare.black, smooth(t, .1, .2) * 1.7); if (t > .22) { scare.black = 1.5; doom(me, 'bite'); } }
      if (s === 'hurl' && t >= .26) { scare.held = false; me.flung = { x: Math.sin(f.heading) * 11.5, z: Math.cos(f.heading) * 11.5, t: 0 }; me.x = f.x + Math.sin(f.heading) * .9; me.z = f.z + Math.cos(f.heading) * .9; me.y = 2; me.vy = 4.6; shake = 1; }
    }
  }
  if (me.flung) {                                      // twelve metres, and the ground
    const v = me.flung; v.t += dt; me.x += v.x * dt; me.z += v.z * dt; me.speed = 0; me.move = null; scare.roll += dt * 5; player.visible = false;
    if (me.y <= 0 && v.t > .15 || v.t > 3) { me.flung = null; if (me.safe) { scare.roll = 0; } else doom(me, 'hurl'); push(me, { x: me.x - v.x, z: me.z - v.z }, 5, 6); burst(V(me.x, (me.base || 0) + .1, me.z), 0x6a5a48, 26, 3.4); }
  }
  for (const a of friends) if (f.prey === a && !f.gone && !a.slain && (s === 'bite' && t > .22 || s === 'hurl' && t > .6 && a.y < .1)) { a.slain = 4.6; a.laid = 0; if (s === 'bite') headless(a); else bleed(V(a.x, (a.base || 0) + .4, a.z), Math.random() * 6, 30); }
  for (const list of [[me], friends]) for (const a of list) if (a.slain > 0) {        // flat on the ground until they wake
    a.slain -= dt; if (a.slain <= 0 || a.slain < 3.8 && !(a.down > 0)) { regrow(a); continue; }
    if (a.y < .1) a.laid = Math.min(1, a.laid + dt * 3.2); const k = a.laid * a.laid; a.group.rotation.set(-k * Math.PI / 2, a.heading, 0, 'YXZ'); a.group.position.y += .14 * k;
  }
  showJaws();
}
function fiendFalls(from) { if (net.guest) return; fiend.angry = false; fiend.prey = null; fiend.state = 'gone'; fiend.deadFor = 0; if (from === hero || from.friend) { deed(14, ''); toldAll('The wood is quiet again. For now'); } }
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
  for (const m of npcs) if (m.rampage) { m.rampage = false; m.quarry = null; m.angry = false; if (m.dead) continue; if (m === fiend) { m.state = 'flee'; m.clock = 7; } else if (m === grendel) grendelHome(m); }
}
function rampaging(f, dt) {
  f.clock -= dt; f.stun -= dt; f.cool -= dt; f.inside = f.gone = false; f.angry = true; f.prey = null;
  let vx = 0, vz = 0; const turn = 10, q = quarry(f, dt), to = q || mine, dx = to.x - f.x, dz = to.z - f.z, d = Math.hypot(dx, dz) || .01;
  if (f.state === 'rise') { if (f.clock <= 0) f.state = 'chase'; }
  else {
    f.state = 'chase';
    if (f.stun <= 0) { if (q && d < 2.7 && f.cool <= 0) { reachFor(f, q); return; } if (d > (q ? 1.7 : 6)) [vx, vz] = steer(f, to.x, to.z, q ? 5.35 : 3); }
  }
  turnTo(f, Math.atan2(dx, dz), dt * turn);
  const k = Math.min(1, dt * 7); f.vx += (vx - f.vx) * k; f.vz += (vz - f.vz) * k; f.x += f.vx * dt; f.z += f.vz * dt; f.speed = Math.hypot(f.vx, f.vz); fall(f, dt); slide(f, dt); collide(f);
}

// ----- Pressed against a tree, one eye past the bark -----
// Everything here is measured from its own feet, facing whoever it hides from: z toward them, x to its left.
const BARK = .56, HEAD_OUT = [-.2, .03];              // the trunk at head height, as a share of the trunk you bump into; the middle of the face from the trunk's edge: hidden, showing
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
  const shift = Math.max(neck - .5, -(edge - .15)), tip = Math.asin(clamp((neck - shift) / (LONG.neck + .05), -.2, .8)), y = u.hips.position.y;
  const P = V(side * shift * w, y, 0), H = spin3(0, side * .55, 0), T = spin3(0, 0, -side * tip).multiply(spin3(0, side * 1.25, 0)), C = V(0, .05, 0).applyQuaternion(H).add(P);
  u.hips.position.lerp(P, w); u.hips.quaternion.slerp(H, w); u.torso.quaternion.slerp(H.clone().invert().multiply(T), w);
  u.head.quaternion.slerp(T.clone().invert().multiply(spin3(.1, -side * .12, -side * roll, 'ZYX')), w);      // turned right back over the shoulder
  // The near hand comes round the trunk first, fingers flat along the bark, and stays there.
  const i = side > 0 ? 0 : 1, s = -side, arm = u.arms[i], q = -1.25 + grips * 1.7, n = V(side * Math.cos(q), 0, Math.sin(q)), along = V(-side * Math.sin(q), .32, Math.cos(q)).normalize();
  arm.elbow.userData.end ||= arm.wrist.position.clone();
  const hand = n.clone().multiplyScalar(R * 1.04 + .035).add(V(0, C.y + .65 * Math.cos(tip) - .42, gap));
  const [q1, q2, W] = limbTo(arm.shoulder, arm.elbow, T, C, hand, V(side * .3, -.9, -.4));
  const Y = along.negate(), X = n.multiplyScalar(s).addScaledVector(Y, -n.dot(Y)).normalize(), palm = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)));
  arm.shoulder.quaternion.slerp(q1, w); arm.elbow.quaternion.slerp(q2, w); arm.wrist.quaternion.slerp(W.invert().multiply(palm), w);
  const tap = Math.max(0, Math.sin(time * 1.1)) > .96 ? .12 * Math.sin(time * 30) : 0; arm.fingers.rotation.z = -s * (.42 + tap * w); arm.tips.rotation.z = -s * .55;
}

// ----- Its body -----
// The legs keep the pace of a runner. Everything above them hangs, and sways slowly from side to side; the hands lie
// on the ground and are drawn along behind.
const lead = { hand: V(0, 0, 0), from: V(0, 0, 0), dir: V(0, 0, 0), up: V(0, 0, 0), m: new THREE.Matrix4() };
function reachTo(u, i, T, C, hand, pole, fingers, over, flat = 1) {      // put a wrist somewhere, with its fingers pointing one way and the back of the hand another
  const arm = u.arms[i], s = i ? 1 : -1; arm.elbow.userData.end ||= arm.wrist.position.clone();
  const [q1, q2, W] = limbTo(arm.shoulder, arm.elbow, T, C, hand, pole); arm.shoulder.quaternion.copy(q1); arm.elbow.quaternion.copy(q2);
  const Y = lead.dir.copy(fingers).normalize().negate(), X = lead.up.copy(over).multiplyScalar(s).addScaledVector(Y, -s * over.dot(Y)).normalize();
  arm.wrist.quaternion.copy(W.invert().multiply(Q().setFromRotationMatrix(lead.m.makeBasis(X, Y, X.clone().cross(Y))))); if (flat < 1) arm.wrist.quaternion.slerp(Q(), 1 - flat);
}
function fiendPose(a, dt, time) {
  if (a.freeze > 0) { a.freeze -= dt; dt = 0; }
  const u = a.model.userData, L1 = LONG.thigh, L2 = LONG.shin, s = a.state, P = Math.PI, ease = r => Math.min(1, dt * r), toward = (k, want, r) => a[k] = (a[k] || 0) + (want - (a[k] || 0)) * ease(r);
  if (a.posed !== s) { a.posed = s; a.st = 0; } a.st = (a.st || 0) + dt; const t = a.st, alive = a.dead ? 0 : 1;
  const c = toward('low', s === 'creep' ? 1 : 0, 5) * alive, r = toward('wild', s === 'chase' || s === 'flee' || s === 'snatch' ? smooth(a.speed, .6, 3.2) : 0, 7) * alive, high = toward('high', s === 'rise' ? 1 : 0, 9) * alive, reel = toward('reel', a.stun > 0 && s === 'chase' ? 1 : 0, 12) * alive, hug = a.hug = toward('hug', s === 'peek' ? 1 : 0, s === 'peek' ? 5 : 12);
  const wind = toward('windup', s === 'snatch' && t < .3 ? 1 : 0, 14) * alive, grab = toward('grab', s === 'snatch' && t >= .28 && t < .62 || s === 'hold' || s === 'bite' && t < 1 ? 1 : 0, s === 'snatch' ? 26 : 9) * alive, lift = toward('lift', s === 'hold' || s === 'bite' && t < 1 ? 1 : 0, 11) * alive, hurl = s === 'hurl' ? 1 : 0;
  if (dt > 0) { a.joltV += (-a.jolt * 170 - a.joltV * 13) * dt; a.jolt += a.joltV * dt; }
  a.phase += dt * (a.wild > .3 ? 8 + a.speed * 1.35 : a.speed * 2.6);
  a.sway = (a.sway || 0) + dt * 2;                     // left and back again in three seconds, however fast the legs go
  const calm = (1 - hug) * (1 - high) * (1 - lift) * alive, still = (1 - c) * (1 - r), ph = a.phase, A = (.07 * still + .27 * c + .3 * r) * calm * (1 - hurl), S = Math.sin(a.sway) * A, late = Math.sin(a.sway - .75) * A, later = Math.sin(a.sway - 1.4) * A, breath = Math.sin(time * 1.7);
  const cast = hurl ? smooth(t, 0, .2) * (1 - smooth(t, .22, .34)) : 0, thrown = hurl ? smooth(t, .22, .36) * (1 - smooth(t, .7, 1.5)) : 0, lunge = s === 'bite' ? smooth(t, .06, .2) * (1 - smooth(t, .5, 1)) : 0;
  const pitch = c * .3 + r * .3 + still * .08 - high * .02 + wind * -.12 + (s === 'snatch' ? grab * .22 : 0) - reel * .15 + thrown * .3 - cast * .2 + lunge * .1;
  const body = c * .62 + r * .5 + still * (.36 + breath * .02) - high * .62 - wind * .5 + (s === 'snatch' ? grab * .3 : 0) - lift * .02 + lunge * .34 - reel * .5 - cast * .55 + thrown * .6 - a.jolt * .5;
  let drop = 0; const roll = -S * .35;
  u.legs.forEach((leg, i) => {
    const q = ph + i * P, side = i ? 1 : -1, back = Math.max(0, -Math.sin(q)), step = smooth(a.speed, .1, .8);
    let th = c * (.26 + .36 * step * Math.cos(q)) + r * (.24 + .56 * Math.cos(q)) + still * (.2 + (i ? .09 : -.05)) - high * .16, kn = c * (.5 + .75 * back * step) + r * (.36 + 1.15 * back) + still * (.4 + (i ? .06 : 0)) - high * .32;
    if (hug > .01) { th += (.04 - th) * hug; kn += (1.5 - kn) * hug; }      // behind a tree it kneels, its long shins out behind it, and its face is under the branches
    leg.hip.rotation.set(-th - pitch, 0, side * (.05 + .05 * still) - roll, 'ZXY'); leg.knee.rotation.set(Math.max(0, kn), 0, 0); leg.foot.rotation.set((th - kn + r * (.4 * back + .1)) * (1 - hug) + hug * 1.1, 0, 0);
    drop = Math.max(drop, L1 * Math.cos(th) + L2 * Math.cos(th - Math.max(0, kn)));
  });
  u.hips.position.set(S * .55, a.dead ? 2.3 : drop + LONG.ankle + .04 + r * .04 * Math.abs(Math.sin(ph)), 0); u.hips.rotation.set(pitch, r * .1 * Math.cos(ph), roll);
  u.torso.rotation.set(body, later * .5, -S * .75);
  // The head hangs a little behind the swing, and never lets go of what it is looking at.
  const near = a.prey && !a.dead ? smooth(-Math.hypot(a.prey.x - a.x, a.prey.z - a.z), -8, -1.5) : 0, cock = s === 'hold' ? smooth(t, .3, .95) * .5 : s === 'bite' ? .5 * (1 - smooth(t, 0, .1)) : 0, twitch = Math.sin(time * 1.3) > .95 ? Math.sin(time * 47) * .07 * calm : 0;
  u.head.rotation.set(-(pitch + body) * .95 + .12 + near * .22 * (1 - lift) + lift * .02 - lunge * .1 - high * .1, twitch - later * .4, late * 1.5 + S * .4 + still * calm * .2 * Math.sin(time * .43) + cock + twitch + high * .12 * Math.sin(time * 31));
  const wide = a.dead ? .5 : Math.max(r * (.16 + .06 * breath), high * .95, wind * .55, s === 'hold' ? smooth(t, .85, 1.15) * 1.08 : 0, s === 'bite' ? t < .16 ? 1.12 : t < 1.6 ? .12 + .12 * Math.max(0, Math.sin(t * 13)) : 0 : 0, hurl ? .5 : 0);
  toward('gape', wide, s === 'bite' ? 40 : 13); u.jaw.rotation.set(a.gape * .72, 0, a.gape * .06); u.jaw.position.set(0, .135 - a.gape * .085, -.004 + a.gape * .012);

  // ----- Arms -----
  const H = Q().setFromEuler(u.hips.rotation), T = H.clone().multiply(Q().setFromEuler(u.torso.rotation)), C = V(0, .05, 0).applyQuaternion(H).add(u.hips.position), prey = a.prey, rel = prey ? [prey.x - a.x, prey.z - a.z] : [0, 1], hc = Math.cos(a.heading), hs = Math.sin(a.heading);
  const px = clamp(rel[0] * hc - rel[1] * hs, -1.5, 1.5), pz = clamp(rel[0] * hs + rel[1] * hc, .5, 2.6), py = prey ? clamp((prey.base || 0) + prey.y - (a.base || 0) - a.y, 0, 2) + 1.18 : 1.2;
  if (!a.dead) u.arms.forEach((arm, i) => {
    const side = i ? 1 : -1, scuff = Math.max(0, Math.sin(ph * .5 + i * 2.4)) * (r * .035 + c * .02), hand = lead.hand.set(side * (.4 + .08 * r) + S * .5 - late * .9, .085 + scuff, still * .1 - c * .75 - r * 1.25 + .05 * Math.sin(ph + i * P) * (r + c)), k = Math.max(grab, 0);
    { const o = lead.from.copy(arm.shoulder.position).applyQuaternion(T).add(C), far = Math.hypot(hand.x - o.x, hand.z - o.z), most = Math.sqrt(Math.max(.01, 7.5 - (o.y - hand.y) ** 2)); if (far > most) { hand.x = o.x + (hand.x - o.x) * most / far; hand.z = o.z + (hand.z - o.z) * most / far; } }      // never so far behind that they would leave the ground
    // Down along the ground, then up and wide, then shut on somebody.
    if (high > .01) hand.lerp(lead.from.set(side * 1.75, 3.5 + .04 * Math.sin(time * 37 + i), .5), high);
    if (wind > .01) hand.lerp(lead.from.set(side * 1.35, 3.1, .15), wind);
    if (k > .01) hand.lerp(lead.from.set(px + side * (.25 + .05 * (1 - lift)), py, pz - .02), k);
    if (hurl) hand.lerp(lead.from.set(side * .3, 3.6 - thrown * 1.7, -1.1 + (cast < .5 && t > .2 ? 1 : 0) * 2.6 * thrown), Math.max(cast, thrown));
    const air = Math.max(high, wind, k, cast, thrown), fingers = lead.from.set(side * (.1 - .9 * k + .5 * high), -.12 * (1 - air) + .5 * Math.max(high, wind), -(1 - air) * (.4 + .6 * Math.max(r, c)) + .8 * air - still * (1 - air) * -.9);
    reachTo(u, i, T, C, hand, V(side * (.55 + .7 * air), .1 - .5 * air, -.8 + .5 * k), fingers, V(-side * k, -1 + 2 * air, 0));
    const curl = .1 + .06 * Math.sin(time * 3 + i * 2) + air * .2 + k * .45 - high * .2; arm.fingers.rotation.set(0, 0, -side * curl); arm.tips.rotation.set(0, 0, -side * (curl + .15));
  });
  if (hug > .01 && !a.dead) roundTheTrunk(a, u, hug, dt, time);
  // Rags hang straight down whatever the body does, a little late, and blow back when it runs.
  u.rags.forEach((b, i) => b.rotation.set(-pitch + r * (.5 + .16 * Math.sin(ph * 2 + i)) + .05 * Math.sin(time * 1.9 + i), 0, late * 1.1 + r * .1 * Math.sin(ph + i * 2)));
  u.shreds.forEach((b, i) => b.rotation.set(-(pitch + body) * .85 + r * (.45 + .14 * Math.sin(ph * 2 + i * 2)), 0, late * 1.3));
  u.eyes.visible = !a.dead || a.dead.t < 1.2; u.body.material.color.setScalar(1 + lift * (a.prey?.torch ? -.5 : 1.5));      // close to, you see all of it, and a torch does not wash it out
  a.group.position.set(a.x, a.y + (a.base || 0), a.z); a.group.rotation.set(0, a.heading, 0, 'XYZ');
  if (a.dead) fallDead(a, dt);
  smearLimbs(a, dt, s === 'snatch' && t > .26 && t < .5 || hurl && t > .2 && t < .45 ? .25 : 0);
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
  if (f.state === 'hold' && f.heardState !== 'hold') { playFrom('shriek', f.x, f.z, 1.5, 60, { rate: .82, dull: 2 }); playFrom('blow', f.x, f.z, 1, 40, { rate: .7, dull: 2 }); f.call = .85; }
  if (f.state === 'bite' && f.heardState !== 'bite') f.crunch = .2;
  if (f.crunch > 0 && (f.crunch -= dt) <= 0) { playFrom('heavy', f.x, f.z, 1.3, 40, { rate: .62, dull: 2 }); playFrom('hit', f.x, f.z, 1.2, 40, { rate: .55, dull: 2 }); }
  if (f.state === 'hurl' && f.heardState !== 'hurl') { playFrom('swing', f.x, f.z, 1.2, 40, { rate: .6, dull: 2 }); f.call = 1.4; }
  f.heardState = f.state; f.call -= dt; if (f.call > 0) return;
  if (hunting(f) || seizing(f)) { playFrom(another(CRIES.chase, f), f.x, f.z, .75, 45, { rate: .92 + Math.random() * .16, dull: 1.4 }); f.call = 1.7 + Math.random() * 1.8; }
  else if (f.state !== 'flee') { const words = f.spokeLast ? Math.random() < .25 : Math.random() < .6; f.spokeLast = words; playFrom(another(words ? CRIES.words : CRIES.screams, f), f.x, f.z, words ? .95 : .8, 62, { rate: words ? 1 : .94 + Math.random() * .1 }); f.call = 13 + Math.random() * 12; }
  else f.call = 1;
}

// ----- Through your own eyes -----
function throughTheirEyes(look, dt, time) {
  const f = fiend, hunted = !menu && !seat && f.prey === mine && (hunting(f) || seizing(f)) && !f.inside && !f.dead && mine.down <= 0 && !lostInterest(f, dt);      // hook: gatehouse (lostInterest)
 
  if (hunted && !eyes.on) { eyes.on = true; eyes.turn = .7; pitch = .04; if (!eyes.told) { eyes.told = true; tell(touching ? 'It has seen you. Run! Roll when its arms go up' : 'It has seen you. Run! Roll (C) when its arms go up. Click once to look with the mouse'); } }
  eyes.off = hunted ? 0 : eyes.off + dt;
  if (eyes.on && (eyes.off > 1.1 && !mine.flung || mine.down > 0)) { eyes.on = false; pitch = Math.max(pitch, .22); if (document.pointerLockElement && !aiming()) document.exitPointerLock(); }      // hook: gatehouse (aiming)
  if (eyes.on && eyes.turn > 0) { eyes.turn -= dt; yaw += Math.atan2(Math.sin(Math.atan2(mine.x - f.x, mine.z - f.z) - yaw), Math.cos(Math.atan2(mine.x - f.x, mine.z - f.z) - yaw)) * Math.min(1, dt * 9); }
  eyes.k = clamp(eyes.k + (eyes.on ? 3.4 : -2.6) * dt, 0, 1); const k = eyes.k * eyes.k * (3 - 2 * eyes.k), u = mine.model.userData;
  u.head.scale.setScalar(mine.bitten ? .0001 : k > .82 && !mine.dead ? .001 : 1); if (u.cape) u.cape[0].scale.setScalar(k > .82 ? .001 : 1);
  const fov = 55 + 15 * k; if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (k <= 0) return;
  const step = mine.speed > .3 && mine.y === 0 ? Math.sin(mine.phase * 2) * .016 * Math.min(2, mine.speed / 2) : 0, tilt = pitch - .2, low = mine.move === 'roll' ? Math.sin(clamp(mine.t / .9, 0, 1) * Math.PI) * .75 : mine.guard ? .06 : 0;
  const eye = V(mine.x - Math.sin(yaw) * .13, (mine.base || 0) + mine.y + 1.66 + step - low, mine.z - Math.cos(yaw) * .13), to = V(eye.x - Math.sin(yaw) * Math.cos(tilt), eye.y - Math.sin(tilt), eye.z - Math.cos(yaw) * Math.cos(tilt));
  const from = camera.position.clone(), aim = look.clone().sub(from).normalize().lerp(to.sub(eye), k); camera.position.lerpVectors(from, eye, k); look.copy(camera.position).add(aim);
  if (scare.held) { f.group.updateMatrixWorld(true); const h = f.model.userData.head.localToWorld(V(0, .2, .08)); look.copy(h); yaw = Math.atan2(mine.x - f.x, mine.z - f.z); pitch = .2; }      // nothing to look at but its face
  else if (mine.flung) { look.copy(f.model.userData.head.localToWorld(V(0, -.6, 0))); }
  camera.lookAt(look); sky.position.set(camera.position.x, camera.position.y - 1.5, camera.position.z);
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
