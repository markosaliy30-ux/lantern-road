// ---------- The Ashen Warden ----------
// He keeps the court beyond the gateway. His swings are slow to start and can be blocked, stepped away
// from, or turned aside with a well-timed guard; the leaping slam cannot be blocked, only avoided, and
// sends a ring along the ground that must be jumped. Enough blows or good guards bring him to one knee.
// Once he burns with rage he also drives his sword into the floor and lets the dark pour out: three rings of black fire,
// one after another. He is open to every blow while they run. (The fire round him: 22m-throne.js.)
MOVES.bossFlood = { keys: [key(0, READY), key(.5, { r: [-.02, .62, .3], blade: [0, -.6, .8], t: [-.12, 0, 0], two: 1 }), key(1.2, { r: [-.02, .8, .3], blade: [0, -1, .12], t: [-.24, 0, 0], two: 1 }), key(1.38, { r: [-.02, .06, .44], blade: [0, -1, .1], t: [.55, 0, 0], y: -.26, two: 1, R: [-.9, .16, 1.25], L: [.35, .1, .95] }), key(4.1, { r: [-.02, .04, .44], blade: [0, -1, .1], t: [.62, 0, 0], y: -.28, two: 1, R: [-.9, .16, 1.25], L: [.35, .1, .95] }), key(4.7, READY)], length: 4.7, hit: [1.3, 1.5], damage: 20, reach: 2.6, heavy: true, crush: true };
const FLOOD = [1.38, 2.43, 3.48];                      // when each ring starts: time enough to land and jump again
const BOSS_HP = 620, BOSS_HOME = [0, -121];
const boss = (() => {
  const model = makeCharacter({ style: 'guard', armed: true, warden: true, skin: 0x8a7a72, hair: 0x1a1412, coat: 0x2a2426, accent: 0x4a1210, accent2: 0x2c2628, steel: 0x46444e, stern: -.1 });
  model.scale.setScalar(1.42); model.userData.sword.scale.set(1.7, 1.5, 1.7);
  const b = makeActor(model, { x: BOSS_HOME[0], z: BOSS_HOME[1], boss: true, armed: true, girth: .95, hp: BOSS_HP, max: BOSS_HP, state: 'wait', clock: 0, cool: 1, poise: 100, vx: 0, vz: 0, talk: 0, words: '', stops: [], voice: 0, side: 1, stun: 0, gaze: 0, carry: null, tools: {}, rage: false, last: '', flood: 0, rings: 0 });
  b.vox = 'w'; b.woman = false; b.name = 'The Ashen Warden'; b.seen = {}; b.grief = b.moodFor = 0; b.tone = .92;
  b.group.add(model); scene.add(b.group); npcs.push(b); b.group.position.set(b.x, 0, b.z);
  return b;
})();
const banner = (text, small = '') => { $('banner').innerHTML = ''; const b = document.createElement('b'), i = document.createElement('span'); b.textContent = text; i.textContent = small; $('banner').append(b, i); $('banner').classList.remove('show'); void $('banner').offsetWidth; $('banner').classList.add('show'); };
const tell = text => { if (hero === mine) note(text); };       // a friend's news is not shown on this screen
// A ring of dust and broken stone running out along the floor.
const ringGeo = new THREE.RingGeometry(.9, 1, 40, 1).rotateX(-Math.PI / 2), waves = [];
function ringMesh(from) { const m = new THREE.Mesh(from.geometry || merge(from), ringMesh.look ||= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.layers.set(1); m.visible = false; m.frustumCulled = false; scene.add(m); return m; }
const waveMeshes = [0, 1, 2].map(() => {
  const teeth = Array.from({ length: 110 }, (_, i) => { const a = i / 110 * 6.283, h = .55 + .45 * Math.abs(Math.sin(i * 7.3)); return paint(new THREE.ConeGeometry(.026, h * .16, 4).translate(Math.sin(a) * (.96 + .04 * Math.sin(i * 3)), h * .07, Math.cos(a) * (.96 + .04 * Math.sin(i * 3))), i % 3 ? 0xd8b088 : 0xff9a3c); });
  return ringMesh([paint(ringGeo.clone().translate(0, .012, 0), 0xffb35c), ...teeth]);
});
const darkMeshes = (() => {                            // and of black fire, burning at the root
  const list = [paint(ringGeo.clone().translate(0, .02, 0), 0xff5a1a), paint(new THREE.RingGeometry(.8, .9, 40, 1).rotateX(-Math.PI / 2).translate(0, .01, 0), 0x5a0c08)];
  for (let i = 0; i < 130; i++) { const a = i / 130 * 6.283, h = .2 + .13 * Math.sin(i * 5.1) + .05 * Math.sin(i * 2.3), r = .955 + .03 * Math.sin(i * 3), out = k => [Math.sin(a) * (r + k), 0, Math.cos(a) * (r + k)]; list.push(paint(new THREE.ConeGeometry(.03, h, 4).translate(0, h / 2, 0).translate(...out(-.02)), 0x0c0408), paint(new THREE.ConeGeometry(.021, h * .55, 4).translate(0, h * .275, 0).translate(...out(.025)), i % 3 ? 0xc81e08 : 0xff7a20)); }
  const first = ringMesh(list); return [first, ringMesh(first), ringMesh(first)];
})();
function shockwave(x, z, reach, dark = false) { if (net.host) toAll({ k: 'wave', x, z, r: reach, b: dark ? 1 : 0 }); waves.push({ x, z, r: .6, reach, hit: false, dark }); if (waves.filter(w => w.dark === dark).length > 3) waves.splice(waves.findIndex(w => w.dark === dark), 1); shake = Math.max(shake, 1); burst(V(x, .2, z), dark ? 0xc82408 : 0x9a8a78, 26, 4.5); }
function updateWaves(dt) {
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]; w.r += dt * (w.dark ? 7.2 : 8.5); const d = Math.hypot(hero.x - w.x, hero.z - w.z);
    if (!w.hit && Math.abs(d - w.r) < .4 && hero.y < .22 && hero.down <= 0 && !slippery()) { w.hit = true; hurt(hero, { x: w.x, z: w.z, y: 0, freeze: 0, kx: 0, kz: 0 }, w.dark ? 17 : 20, { crush: true }); }
    if (w.r > w.reach) waves.splice(i, 1);
  }
  for (const dark of [false, true]) (dark ? darkMeshes : waveMeshes).forEach((m, i) => { const w = waves.find(w => w.dark === dark && !i--); m.visible = !!w; if (w) { m.position.set(w.x, .08, w.z); const fade = 1 - smooth(w.r, w.reach * .6, w.reach); m.scale.set(w.r, (dark ? 1.75 : 2.6) * fade + .05, w.r); } });
}
function staggerBoss(b, amount) {
  if (b.state !== 'fight') return;
  b.poise -= amount;
  if (b.poise > 0) return;
  b.poise = 100; b.state = 'reel'; b.clock = 2.6; b.move = null; b.plan = null; b.queued = false; shake = Math.max(shake, .7); shout('He is on one knee: strike!');
}
function bossFalls(from) {
  if (boss.rampage) return wardenFalls(from);
  portcullis.shut = false; waves.length = 0; boss.state = 'dead'; $('note').classList.remove('show');
  die(boss, from, 'leap'); boss.angry = false; hero.hp = hero.max;
  mine.hp = mine.max; herald('The Ashen Warden has fallen', 'The road is open'); bossSay(3); deed(30, 'You freed the road');
}
const bossSay = i => { speak(boss, 'boss.w.' + i, true); if (net.host) toAll({ k: 'boss', i }); };
function resetBoss() {
  Object.assign(boss, { x: BOSS_HOME[0], z: BOSS_HOME[1], hp: BOSS_HP, poise: 100, state: 'wait', angry: false, move: null, rage: false, flood: 0, rings: 0, drawn: false, heading: 0, vx: 0, vz: 0, y: 0, vy: 0, kx: 0, kz: 0 });
  portcullis.shut = false; waves.length = 0;
}
function thinkBoss(b, dt) {
  if (b.rampage) return thinkLoose(b, dt);
  const dx = hero.x - b.x, dz = hero.z - b.z, d = Math.hypot(dx, dz) || .01, toHero = Math.atan2(dx, dz), inCourt = hero.y < 5 && hero.z < ARENA.near - 3.5 && Math.abs(hero.x) < ARENA.half;
  const pace = b.rage ? 1.26 : 1.05; let vx = 0, vz = 0;
  b.clock -= dt; b.down = b.state === 'wait' || b.state === 'reel' ? 1 : 0;      // kneeling is drawn like being down, though he can be hit
  if (b.state === 'wait') {
    b.angry = false; if (inCourt && hero.down <= 0) { b.state = 'rise'; b.clock = 2.4;
      b.angry = true; herald('The Ashen Warden', 'Keeper of the Last Gate'); bossSay(0); setTimeout(() => tell('Press C to roll out of the way'), 4300); }
  } else if (b.state === 'rise' || b.state === 'roar') {
    turnTo(b, toHero, dt * 3);
    if (b.state === 'rise' && !b.drawn && !b.move && b.clock < 1.9) start(b, 'draw', 1.15);
    if (b.state === 'roar' && Math.random() < dt * 30) burst(V(b.x + (Math.random() - .5) * 1.4, .4 + Math.random() * 2.2, b.z + (Math.random() - .5) * 1.4), 0xff7a24, 2, 1.5);
    if (b.clock <= 0) { b.state = 'fight'; b.drawn = true; b.cool = .5; }
  } else if (b.state === 'reel') { if (b.clock <= 0) { b.state = 'fight'; b.cool = .35; } }
  else if (b.state === 'fight') {
    if (hero.down > 0) { turnTo(b, toHero, dt * 2); b.plan = null; }              // he waits; the player wakes outside
    else {
      if (!b.rage && b.hp < b.max * .6 && !b.move) { b.rage = true; b.flood = 0; b.state = 'roar'; b.clock = 1.5; shockwave(b.x, b.z, 7); shout('The Warden burns with rage'); bossSay(2); }
      const m = b.move && MOVES[b.move];
      if (m) {
        const winding = b.t < (m.hit?.[0] ?? 0) - .12; if (winding) turnTo(b, toHero, dt * 4.5 * pace);
        if (b.move === 'bossRush' && b.t > .85 && b.t < 2.05) {                   // a headlong charge; a pillar will stop him cold
          vx = Math.sin(b.heading) * 9; vz = Math.cos(b.heading) * 9; if (d < 1.3) b.t = Math.max(b.t, 1.95);
          const pillar = PILLARS.find(([x, z]) => Math.hypot(b.x + vx * dt * 2 - x, b.z + vz * dt * 2 - z) < 1.75);
          if (pillar) { shake = 1; burst(V(pillar[0], 1.6, pillar[1]), 0xa8a0a0, 24, 4); b.poise = 0; staggerBoss(b, 1); vx = vz = 0; }
          else if (Math.abs(b.x) > ARENA.half - 1.6 || b.z < ARENA.far + 3 || b.z > ARENA.near - 1.5) b.t = Math.max(b.t, 2.05);
        } else if (b.move === 'bossSlam') {
          if (b.t > .28 && !b.sprung) { b.sprung = true; b.vy = 5.6; const go = clamp(d - 1.6, 0, 6.5); b.fly = [dx / d * go / .82, dz / d * go / .82]; }
          if (b.y > 0 && b.fly) { vx = b.fly[0]; vz = b.fly[1]; }
          if (b.t > 1.05 && !b.landedHit) { b.landedHit = true; shockwave(b.x + Math.sin(b.heading) * 1.4, b.z + Math.cos(b.heading) * 1.4, b.rage ? 11 : 8); }
        } else if (b.move === 'bossFlood') {
          if (b.t < 1.2 && Math.random() < dt * 26) burst(V(b.x + (Math.random() - .5) * 2, .1 + Math.random(), b.z + (Math.random() - .5) * 2), 0x8a1408, 2, 1.4);
          if (b.t > FLOOD[b.rings]) { b.rings++; shockwave(b.x + Math.sin(b.heading) * .9, b.z + Math.cos(b.heading) * .9, 14, true); }
        } else if (winding && b.t > .25 && d > 2.2) { vx = dx / d * 2.4; vz = dz / d * 2.4; }
      } else {
        turnTo(b, toHero, dt * 5); b.cool -= dt * pace; b.flood -= dt;
        const near = 2.6;
        if (d > near + .5) { const s = (d > 7 ? 3.3 : 2.1) * pace; [vx, vz] = steer(b, hero.x, hero.z, s); }
        else { if (Math.random() < dt * .4) b.side = -b.side; vx = dz / d * b.side * 1.1 - (d < 1.9 ? dx / d : 0); vz = -dx / d * b.side * 1.1 - (d < 1.9 ? dz / d : 0); }
        if (b.rage && b.flood <= 0 && b.cool <= 0 && d < 11) { start(b, 'bossFlood'); b.rings = 0; b.last = ''; b.flood = 13 + Math.random() * 4; b.cool = .9; shout('The dark pours out: jump the rings'); }
        else if (b.cool <= 0) {
          const pick = d > 6 ? (Math.random() < .5 ? 'bossRush' : 'bossSlam') : d > 3.7 ? (Math.random() < .45 ? 'bossSlam' : null) : ['bossCut', 'bossCut', 'bossChop', 'bossSlam'][Math.floor(Math.random() * 4)];
          if (pick && pick !== (b.last === 'bossSlam' && 'bossSlam')) {
            start(b, pick, pace * (pick === 'bossSlam' ? 1 / pace : 1)); b.last = pick; b.sprung = b.landedHit = false; b.fly = null;
            b.queued = pick === 'bossCut' && Math.random() < (b.rage ? .85 : .65);
            b.cool = (b.rage ? .6 : .95) + Math.random() * .8;
          } else if (pick) b.last = '';
        }
      }
      if (b.move === 'bossBack' && !b.queued && b.t < .05 && Math.random() < (b.rage ? .7 : .35)) b.queued = true;
      b.poise = Math.min(100, b.poise + dt * 3);
    }
  }
  const k = Math.min(1, dt * (b.move ? 12 : 6)); b.vx += (vx - b.vx) * k; b.vz += (vz - b.vz) * k;
  if (b.state !== 'reel' && b.state !== 'wait') { b.x += b.vx * dt; b.z += b.vz * dt; }
  const v = Math.hypot(b.vx, b.vz); b.speed = v / 1.42;
  if (v > .1) { const s = Math.sin(b.heading), c = Math.cos(b.heading); b.along = [(b.vx * c - b.vz * s) / v, (b.vx * s + b.vz * c) / v]; }
  fall(b, dt); slide(b, dt); collide(b);
  b.x = clamp(b.x, -ARENA.half + 1, ARENA.half - 1); b.z = clamp(b.z, ARENA.far + 3.2, ARENA.near - 1.2);
  strikes(b, [hero]);
}
// ----- Let loose by a cheat -----
// Out of his court he goes for the nearest person, villager or player, with the same blows. Guards fight him, the rest run.
const loosePrey = (b, a) => a !== b && !a.rampage && !a.boss && !a.fiend && !a.grendel && !a.inside && !a.gone && !a.dead && !(a.down > 0) && !a.house && !a.tower && !a.cave && !a.swim && !(a.y > 3);
function thinkLoose(b, dt) {
  b.clock -= dt; b.stun = 0; b.down = 0; b.choice = (b.choice || 0) - dt; b.angry = true; let vx = 0, vz = 0;
  if (!b.quarry || !loosePrey(b, b.quarry) || b.choice <= 0) { let least = 70; b.quarry = null; b.choice = 3; for (const list of [company(), npcs]) for (const a of list) if (loosePrey(b, a)) { const d = Math.hypot(a.x - b.x, a.z - b.z) - (list === npcs ? 0 : 2); if (d < least) { least = d; b.quarry = a; } } }
  const q = b.quarry, dx = q ? q.x - b.x : 0, dz = q ? q.z - b.z : 1, d = Math.hypot(dx, dz) || .01, way = Math.atan2(dx, dz);
  if (b.state !== 'fight') { b.state = 'fight'; b.poise = 100; } if (!b.drawn && !b.move) start(b, 'draw', 1.6);
  if (b.clock <= 0 && q) {
    const m = b.move && MOVES[b.move];
    if (m) {
      if (b.t < (m.hit?.[0] ?? 0) - .12) { turnTo(b, way, dt * 5); if (d > 2.2) { vx = dx / d * 3; vz = dz / d * 3; } }
      if (b.move === 'bossRush' && b.t > .85 && b.t < 2.05) { vx = Math.sin(b.heading) * 9; vz = Math.cos(b.heading) * 9; if (d < 1.3) b.t = Math.max(b.t, 1.95); }
      if (b.move === 'bossSlam') { if (b.t > .28 && !b.sprung) { b.sprung = true; b.vy = 5.6; const go = clamp(d - 1.6, 0, 6.5); b.fly = null; b.leap = [dx / d * go / .82, dz / d * go / .82]; } if (b.y > 0 && b.leap) [vx, vz] = b.leap; if (b.t > 1.05 && !b.landedHit) { b.landedHit = true; shockwave(b.x + Math.sin(b.heading) * 1.4, b.z + Math.cos(b.heading) * 1.4, 8); } }
    } else {
      turnTo(b, way, dt * 5); b.cool -= dt; if (d > 2.9) [vx, vz] = steer(b, q.x, q.z, d > 7 ? 4.6 : 3);
      if (b.cool <= 0 && b.drawn && (d < 3.4 || d > 5 && d < 11)) { const pick = d > 5 ? (Math.random() < .5 ? 'bossRush' : 'bossSlam') : ['bossCut', 'bossChop', 'bossCut', 'bossSlam'][Math.floor(Math.random() * 4)]; start(b, pick, 1.2); b.queued = pick === 'bossCut'; b.sprung = b.landedHit = false; b.leap = null; b.cool = .5 + Math.random() * .7; }
    }
  }
  const k = Math.min(1, dt * (b.move ? 12 : 6)); b.vx += (vx - b.vx) * k; b.vz += (vz - b.vz) * k; b.x += b.vx * dt; b.z += b.vz * dt; const v = Math.hypot(b.vx, b.vz); b.speed = v / 1.42;
  if (v > .1) { const s = Math.sin(b.heading), c = Math.cos(b.heading); b.along = [(b.vx * c - b.vz * s) / v, (b.vx * s + b.vz * c) / v]; }
  fall(b, dt); slide(b, dt); collide(b);
  const m = b.move && MOVES[b.move]; if (m?.hit && b.t >= m.hit[0] && b.t <= m.hit[1]) for (const list of [company(), npcs]) for (const a of list) if (loosePrey(b, a) && Math.hypot(a.x - b.x, a.z - b.z) < 5) asPlayer(list === npcs ? mine : a, () => strikes(b, [a]));
}
function wardenLoose(x, z) {
  if (boss.dead) raise(boss); burst(V(boss.x, 1, boss.z), 0xff7a24, 20, 3);
  Object.assign(boss, { x, z, y: 0, vy: 0, vx: 0, vz: 0, kx: 0, kz: 0, base: groundAt(x, z), hp: BOSS_HP, poise: 100, state: 'fight', move: null, rampage: true, angry: true, rage: true, quarry: null, choice: 0, clock: 1.2, cool: .6, drawn: true, gone: false, inside: false }); collide(boss);
  burst(V(x, boss.base + .6, z), 0xff7a24, 40, 5); bossSay(0);
}
function wardenHome() { if (!boss.rampage) return; burst(V(boss.x, (boss.base || 0) + 1, boss.z), 0xff7a24, 30, 3); boss.rampage = false; boss.quarry = null; boss.base = 0; raise(boss); }
function wardenFalls(from) { boss.rampage = boss.angry = false; boss.state = 'dead'; die(boss, from, 'leap'); banner('The Ashen Warden has fallen', ''); }

// ----- The player's armour -----
hero.armour = 0; hero.plated = false;
const suitStand = (() => {
  const m = prop([dress(new THREE.CylinderGeometry(.04, .05, 1.6, 7).translate(0, .8, 0), 0x6a4a2e), dress(box(.62, .06, .06).translate(0, 1.4, 0), 0x6a4a2e), dress(box(.6, .05, .1).translate(0, .03, 0), 0x5a3e26), dress(box(.1, .05, .6).translate(0, .03, 0), 0x5a3e26),
    dress(loft([[.95, .17, .12], [1.1, .16, .12], [1.28, .2, .15, .01], [1.42, .19, .12], [1.5, .1, .08]]), 0xb8c0ca, ['plate', 1, 5]), ...[-1, 1].flatMap(s => [dress(oval(.1, .085, .1).translate(s * .27, 1.42, 0), 0xb8c0ca, ['plate', 1, 5]), dress(oval(.085, .06, .085).translate(s * .3, 1.34, 0), 0x98a0aa, ['plate', 1, 5])]),
    dress(new THREE.SphereGeometry(.125, 12, 8).scale(1, 1.15, 1.1).translate(0, 1.74, 0), 0xb8c0ca, ['plate', 1, 4]), dress(box(.2, .018, .02).translate(0, 1.74, .13), 0x0c0a0a), dress(box(.02, .12, .24).translate(0, 1.88, 0), 0x9a2a24)]);
  m.visible = true; m.position.set(STAND_AT[0], 0, STAND_AT[1]); m.rotation.y = -.6; scene.add(m); solids.push([...STAND_AT, .3]); return m;
})();
function wearArmour() {
  if (!hero.plated) {
    hero.plated = true;
    tailor(); shareLook();
  }
  hero.armour = 100; hero.hp = hero.max; tell('Armour on. It takes most of each blow until it breaks'); burst(V(hero.x, 1.2, hero.z), 0xdfe6ee, 12, 1.8);
}
// The gate drops once every living player near the court is inside. It lifts for one who comes late or comes back,
// and drops again behind them. It stands open when nobody inside is on their feet.
let left = 0, gateFor = 0;                                       // how long this fight has lasted
const throughGate = a => a.z < ARENA.gate - .5 && Math.abs(a.x) < ARENA.half;
function mindGate(dt) {
  if (net.guest) return;                               // the host's gate is the one that counts
  if (boss.rampage) { portcullis.shut = portcullis.dropped = false; return; }
  gateFor = boss.angry && !boss.dead ? gateFor + dt : 0;
  if (!gateFor) { portcullis.shut = portcullis.dropped = false; left = 0; return; }
  left = company().some(inCourtyard) ? 0 : left + dt; if (left > 6 && !net.on) return resetBoss();      // flown away over the wall: he goes back to his post
  let inside = false, waiting = false; const near = !portcullis.dropped && gateFor < 12 ? 15 : 5;      // at first it waits for stragglers; later only for somebody right at the bars
  for (const a of company()) if (!(a.down > 0) && !a.cave) { if (throughGate(a)) inside = true; else if (Math.abs(a.x) < 5 + near / 2 && a.z < ARENA.gate + near) waiting = true; }
  portcullis.shut = inside && !waiting; if (portcullis.shut) portcullis.dropped = true;
}
// Beaten in the court, a player wakes outside it, whatever the Warden is doing by then.
function wakeOutside() {
  const alone = !company().some(a => a !== mine && !(a.down > 0) && throughGate(a));
  if (!net.on && boss.angry) resetBoss();
  Object.assign(mine, { x: 0, z: -89, base: 0, y: 0, vy: 0, kx: 0, kz: 0 }); mine.heading = heading = Math.PI; yaw = 0;
  if (mine.plated) mine.armour = 100;
  banner('You were beaten', alone || boss.dead ? 'The gate is open again' : 'Go back to the gate and it will lift for you');
}
let wearWait = 0; const bossBar = $('boss').lastElementChild.firstElementChild, armourBar = $('armour').firstElementChild;
function updateCourt(dt) {
  mindGate(dt); updateGate(dt); updateWaves(dt); wearWait -= dt;
  suitStand.visible = Math.abs(hero.z - STAND_AT[1]) < 60 && Math.abs(hero.x) < 60;
  if (hero.armour < 100 && wearWait <= 0 && !boss.angry && Math.hypot(hero.x - STAND_AT[0], hero.z - STAND_AT[1]) < 1.15) { wearWait = 3; wearArmour(); }
  show2($('boss'), 'hidden', !boss.angry); show2(bossBar, 'width', share(boss.hp / boss.max));
  show2($('armour'), 'hidden', !hero.plated); show2(armourBar, 'width', share(hero.armour / 100));
}
