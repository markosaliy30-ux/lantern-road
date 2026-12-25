// ---------- Cheats ----------
// Type the digits while walking, or tap a row on the Cheats page. What changes only a player (wings, size, speed ...) is
// theirs; what changes the world (day, monsters ...) is decided by the host. Nothing here runs while no cheat is on.
// No code may begin with another whole code.
const CHEATS = [
  ['1111', 'fly', "Lark's wings", 'Fly. Space goes up, C comes down, Shift goes fast', 'Fly. The jump button goes up, the roll button comes down, a full push of the stick goes fast'],
  ['777', 'might', "The king's armoury", 'Three weapons beyond reason. Attack to use one, B for the next', 'Three weapons beyond reason. Attack to use one, the star button for the next'],
  ['0101', 'dawn', 'Let there be day', 'The sun comes up'],
  ['0202', 'dusk', 'Let there be night', 'Night falls'],
  ['2222', 'swift', "The hare's heels", 'Run like the wind'],
  ['3333', 'safe', "Saint George's blessing", 'Nothing can hurt you'],
  ['4444', 'giant', "The giant's broth", 'Three times your size, with fists to match'],
  ['5555', 'tiny', "The mouse's crumb", 'Small enough to hide in the grass'],
  ['6666', 'loose', 'The gates of the underworld', 'Every monster comes to where you stand, after everybody'],
  ['8888', 'moon', 'Moon boots', 'Jump over a house'],
  ['9999', 'slow', 'The slow hourglass', 'Time runs slowly. Only when you play alone'],
  ['0303', 'dance', 'The village dance', 'Everybody dances'],
  ['0404', 'ducks', 'A change in the weather', 'It rains ducks'],
  ['0505', 'mend', 'The great mending', 'Heals you, wakes the dead, puts back what was broken'],
  ['0707', 'gift', "The drowned saint's gift", 'Breathe under water without end, and carry the drowned light. X lights it', 'Breathe under water without end, and carry the drowned light. The flame button lights it'],      // hook: vale-water
  ['0000', 'none', 'As you were', 'Every cheat off']
].map(([code, id, name, says, touch]) => ({ code, id, name, says, touch: touch || says }));
const byCode = Object.fromEntries(CHEATS.map(c => [c.code, c])), OWN = ['fly', 'might', 'swift', 'safe', 'giant', 'tiny', 'moon'], SHARED = ['dawn', 'dusk', 'loose', 'dance', 'ducks', 'mend'];
const cheat = { typed: '', at: 0, own: {}, slow: false, loose: false, dance: 0, sky: null, kick: 0, tempo: 1 };
let smiting = false;                                   // true while one of the great weapons deals its blows
const hasCharm = a => !!a && !!(a.fly || a.might || a.swift || a.safe || a.moon || (a.size || 1) !== 1);
const charmed = by => smiting || cheat.loose || hasCharm(by === undefined ? hero : byId(by));      // honour does not count what is done with cheats
const mayCheat = () => !net.guest || !!net.charms;
const lit = id => id === 'loose' ? cheat.loose : id === 'dance' ? cheat.dance > 0 : id === 'slow' ? cheat.slow : !!cheat.own[id];
const peal = (name, volume, rate = 1, after = 0) => { if (after) return setTimeout(() => peal(name, volume, rate), after * 1000); if (sound.ctx && sound.on) return play(name, volume, rate); };

// ----- Typing a code -----
function typeDigit(code) {
  const d = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1]; if (d === undefined) return;
  const now = performance.now(); if (now - cheat.at > 1800) cheat.typed = '';
  cheat.at = now; cheat.typed += d; while (cheat.typed && !CHEATS.some(c => c.code.startsWith(cheat.typed))) cheat.typed = cheat.typed.slice(1);
  const el = $('typed'); el.textContent = [...cheat.typed].join(' '); el.classList.remove('show'); void el.offsetWidth; if (cheat.typed) el.classList.add('show');
  if (byCode[cheat.typed]) { const c = cheat.typed; cheat.typed = ''; useCheat(c); }
}
function decree(title, text) {                         // a slip of parchment at the top of the screen
  const el = $('decree'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = title; s.textContent = text; el.replaceChildren(b, s);
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); if ($('menu').page === 'cheats') drawCheats(title + '. ' + text);
}
function useCheat(code) {
  const c = byCode[code], id = c.id, no = why => { peal('blow', .12, .7); decree(c.name, why); }; if (seat) return;
  if (id === 'freeze') return void pressFreeze();      // hook: vale-voice
  if (id === 'nuke') return void pressDoom(); if (id === 'mend' && doomsday.on) { if (!OWNER.key) return no('Only the one who called it down can mend this'); if (net.guest) return void askOwner('mend'); }      // hook: nuke
  if (id === 'none') return allOff();
  if (hideGame.phase && OWN.includes(id)) return no('Not during hide and seek');      // hook: hide
  if (!mayCheat()) return no('The host has not allowed cheats');
  if (id === 'slow') { if (net.on) return no('Only when you play alone'); cheat.slow = !cheat.slow; peal('ring', .12, cheat.slow ? .5 : 1); return decree(c.name, cheat.slow ? 'Time slows' : 'Time runs on'); }
  if (SHARED.includes(id)) { if (net.guest) { toHost({ k: 'cheat', c: code }); return $('menu').page === 'cheats' ? drawCheats('Sent to the host') : undefined; } const why = cast(id, mine); return why ? no(why) : undefined; }
  if (id === 'fly' && !cheat.own.fly && (mine.cave || mine.house || mine.tower)) return no('There is no sky in here');
  if (id === 'might' && !cheat.own.might && mine.down > 0) return no('Get up first');
  const on = cheat.own[id] = !cheat.own[id]; if (on && id === 'giant') cheat.own.tiny = false; if (on && id === 'tiny') cheat.own.giant = false;
  if (id === 'fly' && !on) mine.fly = false;
  if (id === 'might') { mine.might = on ? 1 : 0; if (on) openArmoury(); }
  for (const k of ['swift', 'safe', 'moon']) mine[k] = !!cheat.own[k];
  peal('ring', .16, on ? 1.5 : .9); if (on) peal('ring', .1, 2, .12); burst(V(mine.x, (mine.base || 0) + mine.y + 1, mine.z), 0xffd98a, on ? 26 : 8, 3);
  decree(c.name, on ? touching ? c.touch : c.says : 'It wears off');
}
function dropOwn() {
  cheat.own = {}; Object.assign(mine, { fly: false, might: 0, swift: false, safe: false, moon: false }); cheat.slow = false;
}
function allOff() {
  dropOwn(); if (net.guest) { if (cheat.loose && mayCheat()) toHost({ k: 'cheat', c: '0000' }); } else calmWorld();
  peal('ring', .14, .7); decree('As you were', 'Every cheat is off');
}
function calmWorld() {
  if (cheat.loose) { cheat.loose = false; wardenHome(); if (typeof rampageOver === 'function') rampageOver(); }
  if (cheat.dance > 0) { stopDance(); if (net.host) toAll({ k: 'cheat', c: 'dance', v: 0 }); }
}

// ----- Codes that change the world. Only the host (or somebody alone) comes here; `a` is who asked. -----
const near = (a, r, turn) => { const h = a.heading + turn; return keepOnLand(a.x + Math.sin(h) * r, a.z + Math.cos(h) * r, 2); };
function cast(id, a, owner = a === mine && !!OWNER.key) {                                 // returns why not, if it cannot be done
  const c = CHEATS.find(c => c.id === id), who = a === mine ? '' : a.name + ': ', out = a.cave || a.house || a.tower, tellAll = text => { decree(c.name, who + text); if (net.host) toAll({ k: 'decree', t: c.name, s: who + text }); };
  if (doomsday.on && id === 'mend' && !owner) return 'Only the one who called it down can mend this'; if (doomsday.on && id === 'mend' && doomsday.t < NUKE.free) return 'Not until the dust settles'; if (doomsday.on && ['loose', 'dance', 'ducks'].includes(id)) return 'Nothing is left to answer';      // hook: nuke
  if (id === 'dawn' || id === 'dusk') { const to = id === 'dawn' ? .3 : .82; cheat.sky = { left: ((to - day.t) % 1 + 1) % 1, for: 0 }; if (cheat.sky.left < .02) cheat.sky = null; peal('ring', .12, id === 'dawn' ? 1.2 : .5); return void tellAll(id === 'dawn' ? 'The sun hurries up the sky' : 'The sun runs for the hills'); }
  if (inVale(a) && (id === 'loose' || id === 'ducks')) return 'Not here. The mountains keep them out';      // hook: vale-land
  if (id === 'loose') {
    if (cheat.loose) { calmWorld(); return void tellAll('The monsters slink home'); }
    if (out) return 'Go out under the open sky first';
    cheat.loose = true; if (typeof summon === 'function') { summon('fiend', ...near(a, 7, 2.2)); summon('grendel', ...near(a, 8, -2.2)); } wardenLoose(...near(a, 6.5, 0));
    shake = Math.max(shake, 1); peal('land', .5, .5); peal('heavy', .5, .4); return void tellAll('They are here. Run');
  }
  if (id === 'dance') { if (cheat.dance > 0) stopDance(); else startDance(); if (net.host) toAll({ k: 'cheat', c: 'dance', v: cheat.dance > 0 ? 1 : 0 }); return void tellAll(cheat.dance > 0 ? 'Up on your feet, everybody' : 'The music stops'); }
  if (id === 'ducks') { if (out) return 'Go out under the open sky first'; rainDucks(a.x, a.z); if (net.host) toAll({ k: 'cheat', c: 'ducks', x: near2(a.x), z: near2(a.z) }); return void tellAll('Mind your head'); }
  if (id === 'mend') {
    for (const n of npcs) if (n.dead && !(n.bandit && !n.fiend && n.gone)) { raise(n); if (!n.boss && !n.fiend && !n.grendel) { n.inside = false; collide(n); } }
    for (const n of npcs) if (!n.angry) { n.hp = n.max; n.grief = 0; if (n.mourn) { n.mourn = null; n.weeping = false; leaveTask(n); } }
    mendAll(); if (net.host) toAll({ k: 'cheat', c: 'mend' }); return void tellAll('All is whole again');
  }
}
function mendAll() {                                   // on every screen: the living healed, the broken put back
  mine.hp = mine.max; mine.down = 0; if (mine.plated) mine.armour = 100; graves.length = 0; graveMesh.count = 0; sorrow = 0; $('epitaph').classList.remove('show'); restoreAll();
  burst(V(mine.x, (mine.base || 0) + 1, mine.z), 0xffe9a8, 40, 4); peal('ring', .2, 1); peal('ring', .16, 1.26, .14); peal('ring', .16, 1.5, .28);
}

// ----- The dance -----
ACTS.dance = (u, w, t, feet) => {                      // a country step: hop from foot to foot, arms swinging up in turn, and round
  const b = t * 7.6, s = Math.sin(b), hop = Math.abs(Math.sin(b)), turnBy = Math.sin(t * 1.9) * .5;
  u.hips.position.y += (hop * .06 - .05) * w; u.hips.position.x += s * .05 * w; u.hips.rotation.z += s * .12 * w; u.hips.rotation.y += turnBy * w;
  u.torso.rotation.z -= s * .2 * w; u.torso.rotation.y += Math.sin(b * .5) * .35 * w; u.head.rotation.z += s * .16 * w; u.head.rotation.x -= .08 * w;
  const k = .5 + .5 * Math.sin(b * .5); arm0(u, -.32, .22 + .62 * k, .2, w); arm1(u, .32, .84 - .62 * k, .2, w);
  if (feet) { const i = s > 0 ? 0 : 1; feet[i][1] += hop * .17 * w; feet[i][2] += hop * .16 * w; }
};
const mayDance = n => !n.boss && !n.fiend && !n.grendel && !n.dead && !n.inside && !n.gone && !n.angry && !(n.scared > 0) && !n.mourn && !(n.down > 0) && !n.house;
function startDance() { cheat.dance = 40; dancing(); }
function dancing() { if (!cheat.tune) cheat.tune = peal('tune', .5, 1.22); }
function stopDance() { cheat.dance = 0; try { cheat.tune?.source.stop(); } catch { /* already over */ } cheat.tune = null; for (const n of [...npcs, mine]) if (n.act?.name === 'dance') n.act = null; }
function updateDance(dt) {
  cheat.dance -= dt; if (cheat.dance <= 0) return stopDance();
  if (net.guest) return;
  for (const n of npcs) if (mayDance(n)) {             // stare keeps them where they are, facing the player
    if (n.task || n.carry || n.visit) leaveTask(n); n.stare = .5; n.shy = 0; if (n.act?.name !== 'dance' || n.act.t > 7) { const t = n.act?.name === 'dance' ? n.act.t % (Math.PI * 2 / 1.9) : Math.random(); n.act = { name: 'dance', length: 60, t }; }
  }
}

// ----- Ducks from the sky -----
let duckFall = null;
const DUCKS = 70;
function rainDucks(x, z) {
  if (!duckFall) {                                     // two kinds, frozen in mid-flap, many of each in one draw
    duckFall = { list: [], kinds: [true, false].map(drake => {
      const d = makeDuck(drake, false); let skin; d.duck.traverse(o => { if (o.isSkinnedMesh) skin = o; }); scene.remove(d.duck);
      const m = new THREE.InstancedMesh(skin.geometry, skin.material, DUCKS / 2); m.layers.mask = skin.layers.mask; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; }) };
  }
  duckFall.list = Array.from({ length: DUCKS }, (_, i) => { const r = 1.5 + Math.sqrt(Math.random()) * 13, a = Math.random() * 6.3; return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: 16 + Math.random() * 10 + i * .55, v: -4, vx: 0, vz: 0, turn: Math.random() * 6, roll: Math.random() * 6, spin: 2 + Math.random() * 5, age: 0, down: 0, walk: Math.random() * 6 }; });
}
function updateDuckFall(dt) {
  let left = false, voice = false;
  duckFall.list.forEach((d, i) => {
    const m = duckFall.kinds[i % 2], floor = groundAt(d.x, d.z) + .1; d.age += dt;
    if (d.down < 14) left = true;
    if (!d.down || d.y > floor + .01) {
      d.v -= 9 * dt; d.y += d.v * dt; d.x += d.vx * dt; d.z += d.vz * dt; d.roll += d.spin * dt;
      if (d.y < floor) {
        d.y = floor; if (!d.down) { const a = Math.random() * 6.3; d.vx = Math.sin(a) * 1.6; d.vz = Math.cos(a) * 1.6; d.turn = a; burst(V(d.x, d.y, d.z), 0xf2ead8, 4, 1.6); if (!voice && Math.random() < .4) { voice = true; peal('quack', .5 * clamp(1 - Math.hypot(d.x - mine.x, d.z - mine.z) / 26, .1, 1), .8 + Math.random() * .6); } }
        d.v = d.v < -1.5 ? -d.v * .42 : 0; d.down += .001;
      }
    } else if (d.down) { d.walk += dt * 9; d.x += Math.sin(d.turn) * .55 * dt; d.z += Math.cos(d.turn) * .55 * dt; d.turn += Math.sin(d.age * 1.3 + i) * dt; }
    if (d.down) { d.down += dt; d.roll = Math.round(d.roll / 6.2832) * 6.2832 + (d.roll - Math.round(d.roll / 6.2832) * 6.2832) * Math.exp(-dt * 9); }
    m.setMatrixAt(i >> 1, matrix(V(d.x, d.y, d.z), d.turn, 1.05 * (1 - smooth(d.down, 13, 14)), d.roll, d.down && d.y < floor + .02 ? Math.sin(d.walk) * .16 : d.roll * .3));
  });
  for (const m of duckFall.kinds) { m.visible = left; m.instanceMatrix.needsUpdate = true; }
  if (!left) duckFall.list.length = 0;
}

// ----- Moving: how fast, how high, how large -----
const aloft = a => a === mine && cheat.own.fly && !a.house && !a.tower && !a.cave && !seat && !(a.down > 0) && !a.dive;
const paceOf = (a, running) => (a.fly ? running ? 4.4 : 3.4 : a.swift ? running ? 3.1 : 1.7 : 1) * (a.size > 1 ? 1 + (a.size - 1) * .55 : a.size < 1 ? .4 + a.size * .6 : 1);
const heft = a => a.size > 1.3 ? 2.4 : a.size < .8 ? .6 : 1;      // how much harder or softer a blow lands
const CEILING = 42;
function soar(a, dt, running) {                        // takes the place of gravity while the wings are on
  const pad = n => touching && pads[n].classList.contains('held'), up = (keys.has('Space') || pad('jump') ? 1 : 0) - (keys.has('KeyC') || pad('roll') ? 1 : 0), want = up * (running ? 11 : 6);
  a.lift = (a.lift || 0) + (want - (a.lift || 0)) * Math.min(1, dt * 5); a.vy = 0; if (a.y > .05 || a.lift > .2) a.y = clamp(a.y + a.lift * dt, 0, CEILING); else a.y = 0;
  if (!a.fly && a.y > .05) { a.fly = true; a.move = null; peal('cloth', .3, .7); burst(V(a.x, (a.base || 0) + .1, a.z), 0xb8a888, 16, 2.6); } else if (a.fly && a.y <= .05) { a.fly = false; a.lift = 0; a.y = 0; burst(V(a.x, (a.base || 0) + .06, a.z), 0x9a8462, 8, 1.6); }
}
// In the air only walls, the mountain and low trees are in the way. Height above the plan is base + y.
const airWas = { x: 0, z: 0 };
function collideInAir(a) {
  if (a.x > 700 && goldAir(a)) return;                 // hook: hall
  [a.x, a.z] = keepOnLand(a.x, a.z, .8); const high = (a.base || 0) + a.y;
  for (const b of blocksAt(a.x, a.z)) {                            // over a roof you are lifted; into a wall you slide along it
    const l = a.x - b.x0 + .4, r = b.x1 + .4 - a.x, n = a.z - b.z0 + .4, f = b.z1 + .4 - a.z, m = Math.min(l, r, n, f), top = b.h + 1.5; if (m <= 0 || high > top) continue;
    if (top - high < 1.1) { a.y = top - (a.base || 0); a.lift = Math.max(0, a.lift); } else if (m === l) a.x -= l; else if (m === r) a.x += r; else if (m === n) a.z -= n; else a.z += f;
  }
  if (inVale(a)) valeThings(a);                        // hook: vale-land
  if (a.y < 4) for (const [x, z, r] of solidsNear(a.x, a.z)) { const d = Math.hypot(a.x - x, a.z - z), min = r + .22; if (d < min && d > .001) { a.x = x + (a.x - x) / d * min; a.z = z + (a.z - z) / d * min; } }
  const T = Math.hypot(a.x - PEAK.x, a.z - PEAK.z); if (T < TOWER.out + .8 && high < TOWER.deck + 7 && T > .01) { a.x = PEAK.x + (a.x - PEAK.x) / T * (TOWER.out + .8); a.z = PEAK.z + (a.z - PEAK.z) / T * (TOWER.out + .8); }
  let floor = groundAt(a.x, a.z); if (floor > high + 1.2) { a.x = airWas.x; a.z = airWas.z; floor = groundAt(a.x, a.z); }      // a cliff
  if (a.x > 400) floor = Math.max(floor, oakAir(a, high));      // hook: oakhaven
  if (inRock({ x: a.x, y: high + .9, z: a.z })) { a.x = airWas.x; a.z = airWas.z; } floor = Math.max(floor, highFloor(a.x, a.z, high + .6)); if (floor > high + 1.2) { a.x = airWas.x; a.z = airWas.z; }      // hook: wonders
  airWas.x = a.x; airWas.z = a.z; a.base = floor; a.y = Math.max(.06, high - floor);
}
function flyPose(a, dt, time) {                        // laid over the ordinary pose: hovering upright, or stretched out along the way
  a.soar = clamp((a.soar || 0) + (a.fly ? 3 : -6) * dt, 0, 1); if (!a.soar) return;
  const u = a.model.userData, w = smooth(a.soar, 0, 1), f = smooth(a.speed, 1.2, 4.4) * w; a.idle = 0; a.reachOut = (a.reachOut || 0) + (f - (a.reachOut || 0)) * Math.min(1, dt * 5); const k = a.reachOut, bob = Math.sin(time * 2.1 + a.phase * .01);
  const turned = angleGap(a.heading, a.flewWay ?? a.heading) / Math.max(dt, .001); a.flewWay = a.heading; a.tilt = (a.tilt || 0) + (clamp(-turned * .22, -.7, .7) * k - (a.tilt || 0)) * Math.min(1, dt * 4);
  u.hips.rotation.set(0, 0, 0); u.torso.rotation.set(-.1 * w - .12 * k, 0, 0); u.head.rotation.set(-.75 * k + .06, 0, 0);
  if (!a.move) {
    const wide = .5 + bob * .03; reach(u.arms[1], 1, V(wide * (1 - k) + .24 * k, .12 * (1 - k) - .14 * k, .16 * (1 - k) - .1 * k), w); if (!a.torchUp) grip(u.arms[1], 1, null, .3 * k);
    reach(u.arms[0], -1, V(-wide * (1 - k) - .13 * k, .12 * (1 - k) + 1.02 * k, .16), w); if (!a.drawn) grip(u.arms[0], -1, null, k);
  }
  const flutter = Math.sin(time * 5.2) * .05 * k;
  [[-.62 * (1 - k) - .02 * k, 1.05 * (1 - k) + .12 * k], [-.05 * (1 - k) + .1 * k, .3 * (1 - k) + .32 * k]].forEach(([h, n], i) => { const l = u.legs[i], s = i ? 1 : -1; l.hip.rotation.set(h + s * flutter + bob * .04, 0, s * .05); l.knee.rotation.set(n, 0, 0); l.foot.rotation.set(.35 + .65 * k, 0, 0); });
  if (u.cape) { u.cape[0].rotation.set(.12 + .1 * (1 - k) + Math.sin(time * 7) * .07, 0, 0); u.cape[1].rotation.set(.08 + Math.sin(time * 7 - 1.1) * .16 * (.4 + k), 0, 0); }
  const h = .95 * (a.size || 1); a.group.rotation.set(1.3 * k, a.heading, a.tilt, 'YXZ'); a.group.position.set(a.x, (a.base || 0) + a.y + h + bob * .05 * (1 - k), a.z).sub(aimAt.set(0, h, 0).applyQuaternion(a.group.quaternion));
}
// After animate(), for you and for friends alike.
function charmPose(a, dt, time) {
  if (a.fly || a.soar) flyPose(a, dt, time);
  const size = a.size || 1; if (size !== 1 || a.sized) { a.group.scale.setScalar(size); a.sized = size !== 1; }
  if (size > 1.6 && a.y === 0 && a.speed > .5) { const s = Math.floor(a.phase / Math.PI); if (s !== a.trod) { a.trod = s; const d = Math.hypot(a.x - mine.x, a.z - mine.z); shake = Math.max(shake, .3 * clamp(1 - d / 25, 0, 1)); burst(V(a.x, (a.base || 0) + .1, a.z), 0x9a8462, 10, 2.6); peal('land', .28 * clamp(1 - d / 40, 0, 1), .55); } }
  if (a.swift && a.y < .5 && a.speed > 2.4 || a.fly && a.speed > 3.4) windLines(a, dt);
  if (a.might || a.armed3) bearArms(a, dt, time);
  for (const f of POSES) f(a, dt, time);
}
// Wind drawn as thin pale lines, streaming back past a runner.
let gale = null;
function windLines(a, dt) {
  gale ||= (() => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xdfeefb, transparent: true, opacity: .38, depthWrite: false }), 70); m.frustumCulled = false; scene.add(m); return { m, list: Array.from({ length: 70 }, () => ({ p: V(0, -90, 0), way: 0, tilt: 0, life: 0, long: 1 })), next: 0 }; })();
  a.gust = (a.gust || 0) + dt * 46; const size = a.size || 1;
  while (a.gust > 1) {
    a.gust--; const l = gale.list[gale.next], side = (Math.random() - .5) * 2.4 * size, back = -.4 - Math.random() * 1.4, s = Math.sin(a.heading), c = Math.cos(a.heading); gale.next = (gale.next + 1) % 70;
    l.p.set(a.x + s * back + c * side, (a.base || 0) + a.y + (.2 + Math.random() * 1.9) * size, a.z + c * back - s * side); l.way = a.heading; l.life = 1; l.long = 1 + Math.random() * 2.2;
  }
}
function updateGale(dt) {
  let any = false; gale.list.forEach((l, i) => { if (l.life > 0) { l.life -= dt * 4.2; any = true; } gale.m.setMatrixAt(i, matrix(l.p, l.way, l.life > 0 ? V(.012 * l.life, .012 * l.life, l.long * (1.3 - l.life * .5)) : 0)); }); gale.m.visible = any; gale.m.instanceMatrix.needsUpdate = true;
}

// ----- Each frame -----
function updateCheats(dt, time) {
  const m = mine;
  wonderCharms();                                      // hook: wonders (the mushroom rings)
  if (net.guest && !net.charms && !hideGame.phase && !ringed() && hasCharm(m)) { dropOwn(); decree('Cheats', 'The host has put a stop to them'); }
  if (net.on) cheat.slow = false;
  if (m.fly && !aloft(m)) { m.fly = false; }
  const stoop = m.house || m.tower || m.cave || seat, size = cheat.own.giant && !stoop ? 3 : cheat.own.tiny || ringSmall() ? .34 : 1;      // a giant stoops to come indoors
  if ((m.size || 1) !== size) { m.size = (m.size || 1) + (size - (m.size || 1)) * Math.min(1, dt * 4.5); if (Math.abs(m.size - size) < .01) m.size = size; }
  if (cheat.sky) { const s = cheat.sky, step = Math.min(s.left, dt * (.1 + .42 * smooth(s.for, 0, .8))); s.for += dt; s.left -= step; day.t = (day.t + step) % 1; day.told = true; if (s.left <= 0) cheat.sky = null; }
  if (cheat.dance > 0) updateDance(dt);
  if (duckFall?.list.length) updateDuckFall(dt);
  if (gale && (gale.m.visible || gale.list.some(l => l.life > 0))) updateGale(dt);
  if (armoury) updateArmoury(dt, time);
  document.body.classList.toggle('mighty', !!m.might);
  const kick = (m.swift && m.y < .5 ? 13 : m.fly ? 12 : 0) * smooth(m.speed, 2, 5); cheat.kick += (kick - cheat.kick) * Math.min(1, dt * 4); if (cheat.kick < .05) cheat.kick = 0;
  if (cheat.kick) { camera.fov += cheat.kick; camera.updateProjectionMatrix(); camera.fov -= cheat.kick; cheat.fov = true; } else if (cheat.fov) { cheat.fov = false; camera.updateProjectionMatrix(); }
}
const tempo = dt => dt * (cheat.tempo += ((cheat.slow ? .32 : 1) - cheat.tempo) * Math.min(1, dt * 5));      // slow motion; exactly 1 when off
const guarded = victim => {                            // hook in hurt(): the blow that does nothing
  if (!victim.safe || victim !== mine) return false;
  burst(V(victim.x, (victim.base || 0) + victim.y + 1.2, victim.z), 0xffe08a, 12, 3); peal('ring', .2, 1.7); return true;
};

// ----- Between players -----
const packCharms = a => (a.might || 0) << 3 | (a.swift ? 32 : 0) | (a.safe ? 64 : 0) | (a.moon ? 128 : 0);      // beside cave, swim and fly in packHero
function heardCharms(a, flags, size) {                 // the host takes no notice of cheats it has not allowed
  const ok = net.guest || net.charms, wings = ok || mayWing(a); a.fly = wings && !!(flags & 4); a.might = ok ? flags >> 3 & 3 : 0; a.swift = ok && !!(flags & 32); a.safe = ok && !!(flags & 64); a.moon = ok && !!(flags & 128); a.size = ok && num(size) ? clamp(size, .3, 3) : 1;
  if (!ok) ringGuest(a, flags, size);                  // hook: wonders
  if (!wings && a.to) a.to.y = Math.min(a.to.y, 6);
}
fromGuest.cheat = (a, m) => {
  const c = own(byCode, m.c) && byCode[m.c], now = performance.now(); if (!net.charms || !c || a.asked > now) return; a.asked = now + 350;
  if (c.id === 'none') return calmWorld(); if (!SHARED.includes(c.id)) return; const why = cast(c.id, a); if (why) send(net.conns.get(a.id), { k: 'decree', t: c.name, s: why });
};
fromHost.decree = m => { decree(String(m.t).slice(0, 60), String(m.s ?? '').slice(0, 90)); };
fromHost.cheat = m => {
  if (m.c === 'dance') { if (m.v) startDance(); else stopDance(); } else if (m.c === 'ducks' && num(m.x) && num(m.z)) rainDucks(m.x, m.z); else if (m.c === 'mend') { for (const n of npcs) unchar(n); mendAll(); }
};
function charmRow(button, el) {                        // the host's switch on the friends page
  const b = button('', 'row', () => { net.charms = !net.charms; shout(net.charms ? 'Everybody may use cheats' : 'Only the host may use cheats'); drawFriends(); }); b.append(el('span', 'Friends may use cheats'), el('b', net.charms ? 'On' : 'Off')); return b;
}

// ----- The page in the menu -----
function drawCheats(said = '') {
  const s = $('p-cheats'), at = s.scrollTop, el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  s.replaceChildren(el('h2', 'Cheats'), el('p', touching ? 'Tap one to use it.' : 'Type the numbers while you walk, or click one here.'));
  const now = el('p', said || (mayCheat() ? '' : 'The host has not allowed cheats.')); now.id = 'cheatsays'; now.setAttribute('role', 'status'); s.append(now);
  for (const c of CHEATS) {
    const b = el('button', '', 'row code'), on = lit(c.id), words = el('span'); words.append(el('strong', c.name), el('small', touching ? c.touch : c.says)); b.append(el('i', c.code), words, el('b', on ? 'On' : '')); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.onclick = () => { useCheat(c.code); if ($('menu').page === 'cheats') { drawCheats($('cheatsays').textContent); [...s.querySelectorAll('.code')][CHEATS.indexOf(c)].focus({ preventScroll: true }); } }; s.append(b);
  }
  const p = el('p'); p.append(el('small', 'Nothing you do with a cheat changes your honour.')); ownerRow(s, el);      // hook: nuke
  const back = el('button', 'Back', 'seal plain'); back.dataset.page = 'settings'; s.append(p, back); s.scrollTop = at;
}
