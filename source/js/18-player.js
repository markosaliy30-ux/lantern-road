// ---------- The player ----------
const player = new THREE.Group();
scene.add(player);
// Everything the barber-surgeon can change. A look is a list of choices, so it can be saved and sent to friends.
// The number of a choice is what is saved: put new ones only at the END of a list, and let the first of a new list be how things were before.
const CHOICES = {
  cut: ['short', 'long', 'tail', 'bald', 'curls', 'tousled', 'bowl', 'tonsure', 'mohawk', 'topknot', 'bun', 'braids', 'waves', 'shoulder', 'hightail', 'locks'],
  hair: [0x33211a, 0x16110f, 0x5b3a22, 0x8a5a2e, 0xc08a45, 0xdcc07a, 0xa8502a, 0x9a9690, 0xe4e0d6, 0x6e2f1c, 0xd8702c, 0xf0dca8, 0x4a4442, 0x7a1f2a, 0x24406e, 0x2f6a4a, 0x6a3f8a, 0xd88aa0],
  beard: [1, 0, 2, 'stubble', 'moustache', 'handlebar', 'goatee', 'chops', 'forked', 'braided', 'long'],
  skin: [0xc58a62, 0xecc4a4, 0xdcab86, 0xd59b76, 0xb0754e, 0x96603f, 0x7a4c32, 0x5c3826, 0xf6dcc8, 0xe0b48a, 0xa87048, 0x6a4530, 0x442a1e, 0x8aa06a, 0x93a4b4, 0xb85a48],
  face: ['strong', 'soft', 'old', 'broad', 'gaunt', 'young', 'hooked'], eyes: [0x5b7a5a, 0x5a7490, 0x6b4a2c, 0x3a2c22, 0x8a8f94, 0x3f9a4a, 0x4aa0d8, 0xc08a2a, 0x7a4aa0, 0xb02a22, 0xe4e8ea],
  head: ['up', 'down', 'cap', 'straw', 'bare', 'circlet', 'crown', 'garland', 'bandana', 'feather', 'pilgrim', 'fur', 'pointed', 'coif', 'cowl', 'wolf', 'jester', 'horned', 'helm'],
  cloak: [0x2c625a, 0x7d2a24, 0x2f4a7a, 0x55306a, 0x3d5c3a, 0x8a6a24, 0x26262c, 0x8a8478, 0x9a4a5a, 0xd8ccb0, 0xc22a22, 0x2a6ac0, 0xe0a828, 0xc8602a, 0x58a0a0, 0x4a3324, 0xf0ece0, 0x8a1f4a],
  coat: [0x8c4a30, 0xb09468, 0x4f6b3a, 0x35506e, 0x6a3a5a, 0x9a7a34, 0x3a3230, 0x7a7468, 0xa03a2c, 0xc8bc9c, 0xc22a22, 0x2a6ac0, 0xe0a828, 0xc8602a, 0x2f7a70, 0x4a3324, 0xf0ece0, 0x8a1f4a, 0x1c1c22, 0xd88aa0],
  hose: [0x57463a, 0x3a3430, 0x4a5a4a, 0x3f4a5e, 0x6a3a30, 0x8a7a5c, 0x1c1a1c, 0xd0c4a8, 0xa8281f, 0x2f5a9a, 0xc89a30, 0x5a3468],
  outfit: ['wanderer', 'guard', 'noble', 'monk', 'hunter', 'gown', 'knight', 'smith', 'furs', 'waistcoat', 'scholar', 'surcoat'],
  mark: ['none', 'scar', 'claws', 'patch', 'band', 'stripes', 'woad', 'freckles', 'tattoo', 'runes', 'soot', 'bones'], brows: ['usual', 'thick', 'thin', 'fierce', 'raised', 'none'], build: ['usual', 'slim', 'broad', 'stout'],
  cape: ['usual', 'none', 'short', 'long', 'half', 'fur', 'torn'], pattern: ['plain', 'border', 'stripes', 'halves', 'quarters', 'checks', 'diamonds', 'bands'],
  trim: [null, 0xd2a23c, 0xe8e0cc, 0x1c1a1e, 0xa8281f, 0x2f5a9a, 0x3f7a44, 0x6a3f8a, 0xc8602a, 0x9aa2ac, 0x6d4326, 0xd88aa0], belt: ['usual', 'sash', 'wide', 'rope'], hands: ['usual', 'bare', 'gloves', 'gauntlets', 'wraps']
};
const cleanLook = l => Object.fromEntries(Object.entries(CHOICES).map(([k, list]) => { const i = Number(l?.[k]); return [k, Number.isInteger(i) && i >= 0 && i < list.length ? i : 0]; }));
const LOOK = cleanLook(SAVE.look);
const pick = (l, k) => CHOICES[k][l[k]];
const FACE_SHAPES = { strong: {}, soft: { soft: true }, old: { age: 1 }, broad: { jaw: 1.13, nose: 1.15 }, gaunt: { jaw: .9, nose: 1.1, age: 2.2 }, young: { jaw: .93, nose: .72 }, hooked: { jaw: 1, nose: 1.5 } };
const dressed = (l, extra) => {
  const wear = pick(l, 'outfit'), old = wear === 'wanderer' || wear === 'guard', cape = pick(l, 'cape');
  return { style: old ? wear : 'dressed', wear: old ? undefined : wear, armed: true, soft: false, age: 0, ...FACE_SHAPES[pick(l, 'face')], ...Object.fromEntries(['skin', 'hair', 'cut', 'beard', 'eyes', 'head', 'coat', 'hose', 'mark', 'brows', 'build', 'pattern', 'trim', 'belt', 'hands'].map(k => [k, pick(l, k)])),
    accent: pick(l, 'cloak'), accent2: 0xcdb98a, cape: cape !== 'usual' ? cape : wear === 'wanderer' ? 'short' : WEARS[wear]?.cape || 'none', ...extra };
};
const mine = makeActor(null, { heading: Math.PI, z: 6 });
let hero = mine;                                     // while friends are playing, this points for a moment at whoever a villager is dealing with
const guiseOf = a => a.guise >= 0 && npcs[a.guise]?.look ? { ...npcs[a.guise].look, npc: true } : null;      // hide and seek: somebody else's clothes and face
function undress(a) { a.model.parent?.remove(a.model); a.model.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); if (o.isSkinnedMesh) { o.material.userData.uPast?.value.dispose(); o.material.dispose(); } }); }
function tailor(extra) {                              // make the player's body afresh from LOOK
  if (mine.model) undress(mine);
  mine.model = makeCharacter(guiseOf(mine) || dressed(LOOK, { plated: mine.plated, ...extra })); player.add(mine.model);
}
tailor();
hero.group = player;
let heading = Math.PI;
const npcs = [];
// Can these two reach each other, or is there a wall or a floor between them?
const together = (a, b) => !a.cave === !b.cave && ((a.house || null) === (b.house || null) || Math.hypot(a.x - b.x, a.z - b.z) < 1.3) && Math.abs((a.base || 0) + a.y - (b.base || 0) - b.y) < 1;
// Somebody above ground pays no heed to a player in the cave below them, nor the other way round.
function apart(n, fn) { if (!n.cave === !hero.cave) return fn(); const h = hero; h.x += 2000; try { fn(); } finally { h.x -= 2000; } }
const afloat = () => laden() || hero.mount || hero.dive || hero.swim || hero.fall || hero.wet > .8;       // no hand free for anything else. laden(): hook: quests
let holdGuard = false;                              // is the guard key held?

function attack() {
  if (hero.down > 0 || afloat()) return;
  const m = hero.move && MOVES[hero.move];
  if (m) { if (m.next && hero.t > m.length * .25) hero.queued = true; return; }
  if (!hero.drawn) return start(hero, 'draw');
  holdGuard = false;
  // Turn toward the closest person within reach.
  let best = null, near = 3.2;
  for (const n of npcs) { const d = Math.hypot(n.x - hero.x, n.z - hero.z); if (d < near && !(n.down > 0) && !yields(n) && !n.inside && together(n, hero)) { near = d; best = n; } }
  if (best) hero.heading = Math.atan2(best.x - hero.x, best.z - hero.z);
  const up = hero.y > 0 || hero.spring; start(hero, up ? 'leap' : 'slash1');
  if (up) hero.t = .36;
}
function leapSlash() {
  if (hero.down > 0 || afloat() || hero.move) return;
  if (!hero.drawn) return start(hero, 'draw');
  start(hero, 'leap');
}
function stab() {                                     // a long, narrow thrust
  if (hero.down > 0 || hero.move || hero.y > 0 || afloat()) return;
  if (!hero.drawn) return start(hero, 'draw');
  holdGuard = false; let best = null, near = 3.8;
  for (const n of npcs) { const d = Math.hypot(n.x - hero.x, n.z - hero.z); if (d < near && !(n.down > 0) && !yields(n) && !n.inside && together(n, hero)) { near = d; best = n; } }
  if (best) hero.heading = Math.atan2(best.x - hero.x, best.z - hero.z);
  start(hero, 'stab');
}
function toggleSword() { if (!busy(hero) && !afloat()) start(hero, hero.drawn ? 'sheathe' : 'draw'); }
// A jump starts with a crouch, too short to feel but long enough to see; springUp() then lets go.
const jump = (v = SPRING) => { if (hero.y === 0 && !hero.spring && !busy(hero) && !hero.dive && !hero.swim && !hero.fall && !seat) hero.spring = { t: CROUCH, v }; };
function springUp(a, dt) {
  if (a.y > 0 || a.swim || a.fall || a.fly || a.down > 0 || a.move && !(a.move === 'leap' && a.t > .3)) a.spring = null;
  else if ((a.spring.t -= dt) <= 0) { a.vy = a.spring.v; a.spring = null; }
}

// Roll the way the stick or keys point, or straight ahead. Nothing can touch you for most of it.
let rollAsked = false;
function roll() {
  const m = hero.move && MOVES[hero.move];
  if (afloat() || hero.down > 0 || hero.y > 0 || hero.rollWait > 0 || (m && !m.hit) || (m && hero.t > m.hit[0] - .06 && hero.t < m.hit[1])) return;
  rollAsked = true;
}
const slippery = () => hero.move === 'roll' && hero.t > .04 && hero.t < .58;

// What people say. The words and the voices come from lines.json and the voices folder.
const LINES = /*LINES*/;
let lastWords = -9;
function say(n, kind, must = false) {                  // must: too important to be drowned out
  if (net.guest) return false;                         // the host decides who speaks
  const list = LINES[kind][n.woman ? 'f' : 'm'], now = performance.now() / 1000;
  if (!must && (now - lastWords < 1.6 || sound.talking > now)) return false;
  const known = list.map((_, i) => i).filter(i => VOICES[`${kind}.${n.vox}.${i}`]), i = known.length ? known[Math.floor(Math.random() * known.length)] : Math.floor(Math.random() * list.length);
  n.words = list[i]; n.talk = Math.max(2.4, n.words.length * .075); n.quiet = 3.5; lastWords = now;
  speak(n, `${kind}.${n.vox}.${i}`, must); if (net.host) toAll({ k: 'say', i: npcs.indexOf(n), w: kind, j: i, u: must ? 1 : 0 });
  return true;
}

// ---------- Fighting ----------
let shake = 0;                                       // how hard the camera is rattling
// The direction from a to b, as seen from b's body: 0 is straight ahead.
const facing = (b, a) => Math.atan2(Math.sin(Math.atan2(a.x - b.x, a.z - b.z) - b.heading), Math.cos(Math.atan2(a.x - b.x, a.z - b.z) - b.heading));
function push(o, from, force, bend) {
  const d = Math.hypot(o.x - from.x, o.z - from.z) || 1;
  o.kx += (o.x - from.x) / d * force; o.kz += (o.z - from.z) / d * force;
  o.joltDir = -facing(o, from); o.joltSide = (Math.random() - .5) * 1.2; o.joltV += bend;
}
function hurt(victim, from, damage, move = {}) {
  if (victim.friend) return hurtFriend(victim, from, damage, move);
  if (victim.holy) return spared(victim, from);         // nothing on earth can harm a priest
  if (victim.bandit && lawSpares(victim, from)) return;   // hook: law (tied up, or in the hands of the guards)
  if (net.guest && victim !== mine) return from === mine ? claimHit(victim, from, damage) : undefined;
  if (guarded(victim)) return;                         // hook: gatehouse (cheats)
  if (victim === hero && slippery()) { hero.dodged = 1; return; }         // rolled clear
  const heavy = damage >= 30, front = Math.abs(facing(victim, from)) < 1.2;
  if (victim === mine && seat) standUp();
  if (victim === mine && mine.mount && heavy) thrownOff();      // hook: horses
  const at = V(victim.x + (from.x - victim.x) * .3, (victim.base || 0) + victim.y + 1.2, victim.z + (from.z - victim.z) * .3), felt = victim === mine || from === mine;
  if (victim.guard && front && !move.crush) {                         // steel on steel
    const perfect = victim === hero && hero.guardFor < .22;
    victim.clash = (victim.clash || 0) + 1;
    victim.freeze = from.freeze = .06; if (felt) impactFrame(at, 'clash');
    victim.hp = Math.max(1, victim.hp - (perfect ? 0 : damage * .12));
    push(victim, from, heavy ? 2.6 : 1.2, heavy ? 3 : 1.6); push(from, victim, perfect ? 3.2 : 1, perfect ? 8 : 2.5);
    if (perfect && net.guest) toHost({ k: 'parry', i: npcs.indexOf(from) });
    else if (perfect && from.boss) staggerBoss(from, 45);
    else if (perfect) { from.move = null; from.stun = 1.1; }  // a well-timed guard throws them off balance
    burst(at, 0xffd98a, 14, 3.4); if (felt) shake = Math.max(shake, .35);
    return;
  }
  if (victim === hero && hero.armour > 0) {            // the armour takes the worst of it until it gives way
    const taken = Math.min(hero.armour, damage * .65); hero.armour -= taken; damage -= taken; burst(at, 0xcfd6de, 10, 3);
    if (hero.armour <= 0) tell('Your armour is broken');
  }
  if (victim.boss) { if (victim.state === 'reel') damage *= 1.5; else if (victim.state !== 'fight') damage = 0; }
  victim.hp = Math.max(0, victim.hp - damage);
  victim.freeze = from.freeze = heavy ? .16 : .1; if (felt) impactFrame(at, victim === hero ? 'hurt' : heavy ? 'heavy' : 'light');     // the blow bites before it follows through
  if (victim.boss) victim.joltV += heavy ? 3 : 1.6; else { push(victim, from, heavy ? 3.4 : 1.7, heavy ? 8 : 4.5); if (!victim.move || !MOVES[victim.move].hit || heavy) victim.wince = { t: 0, side: Math.sign(victim.joltSide) || 1 }; }
  if (felt) shake = Math.max(shake, victim === hero ? .9 : heavy ? .8 : .4);
  burst(at, 0xe8d9b8, heavy ? 7 : 4, heavy ? 3 : 2.1);   // dust and lint knocked out of the clothes
  if (victim !== hero) bleed(at, Math.atan2(victim.x - from.x, victim.z - from.z), heavy ? 28 : 16);
  if (victim.boss) return victim.hp === 0 ? bossFalls(from) : staggerBoss(victim, heavy ? 26 : 14);
  if (from === hero && !victim.boss && !victim.bandit && victim.hp > 0) deed(victim.angry ? -2 : -6, victim.angry ? '' : 'You struck ' + victim.name.split(',')[0]);
  if (victim.bandit && victim.hp === 0 && knockOut(victim, from)) return;      // hook: law
  if (victim !== hero && victim.hp === 0) { if (!victim.bandit) alarm(victim); return die(victim, from, from.move); }
  if (victim !== hero) {
    if (victim.quiet <= 0) say(victim, victim.bandit ? 'bandit' : victim.armed ? 'fight' : 'hit', true);
    if (!victim.armed) gesture(victim, 'flinch', 1); else victim.act = null;
    if (victim.mourn) { victim.mourn = null; victim.weeping = false; }
    if (victim.onHurt) return victim.onHurt(from, heavy);              // hook: beasts (Grendel)
    leaveTask(victim);
    victim.angry = victim.armed; victim.scared = victim.armed ? 0 : 7; victim.calm = 0;
    if (victim.move && victim.move !== 'draw' && (heavy || !MOVES[victim.move].hit || victim.t < MOVES[victim.move].hit[0])) victim.move = null;
    victim.stun = heavy ? .75 : .38; victim.plan = 'circle'; victim.cool = Math.max(victim.cool, .5);
    if (!victim.bandit) alarm(victim);
  }
  if (victim.hp === 0) { victim.move = null; victim.guard = false; victim.down = victim.downFor = 3.5; victim.angry = false; }
}
function spared(n, from) {
  if (n.sparedAt > wind.value) return; n.sparedAt = wind.value + .4; from.freeze = .08; burst(V(n.x, (n.base || 0) + 1.3, n.z), 0xffe6a0, 26, 2.6); play('ring', .12, 1.7);
  if (from === mine) { tell('No blade can harm a priest'); push(mine, n, 2.2, 3); }
}
function strikes(a, others) {
  const m = a.move && MOVES[a.move];
  if (!m?.hit || a.t < m.hit[0] || a.t > m.hit[1]) return;
  for (const o of others) {
    const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz);
    if (a.struck.has(o) || (o.down > 0 && o.state !== 'reel') || o.inside || d > (m.reach || 1.95) * (a.size || 1) + (o.girth || .55) - .55 || !together(a, o)) continue;
    if ((Math.sin(a.heading) * dx + Math.cos(a.heading) * dz) / (d || 1) < (m.narrow || .25)) continue;   // must be in front
    a.struck.add(o);
    hurt(o, a, a === hero || a.boss || a.friend ? m.damage * heft(a) : a.move === 'slash1' ? 9 : 15, m);      // hook: gatehouse (size, heft)
  }
}
