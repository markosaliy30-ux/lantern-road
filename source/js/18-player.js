// ---------- The player ----------
const player = new THREE.Group();
scene.add(player);
const characters = {
  wanderer: makeCharacter({ style: 'wanderer', armed: true, skin: 0xc58a62, hair: 0x33211a, beard: 1, coat: 0x8c4a30, accent: 0x2c625a, hose: 0x57463a, eyes: 0x5b7a5a }),
  guard: makeCharacter({ style: 'guard', armed: true, skin: 0xd59b76, hair: 0x7d4f26, beard: 1, coat: 0xb09468, accent: 0x7d2a24, accent2: 0xcdb98a, eyes: 0x5a7490, age: 1 })
};
characters.guard.visible = false;
player.add(characters.wanderer, characters.guard);
let current = 'wanderer';
const hero = makeActor(null, { heading: Math.PI, z: 6 });
hero.group = player;
let heading = Math.PI;
const npcs = [];
// Can these two reach each other, or is there a wall or a floor between them?
const together = (a, b) => ((a.house || null) === (b.house || null) || Math.hypot(a.x - b.x, a.z - b.z) < 1.3) && Math.abs((a.base || 0) + a.y - (b.base || 0) - b.y) < 1;
let holdGuard = false;                              // is the guard key held?

function attack() {
  if (hero.down > 0) return;
  const m = hero.move && MOVES[hero.move];
  if (m) { if (m.next && hero.t > m.length * .25) hero.queued = true; return; }
  if (!hero.drawn) return start(hero, 'draw');
  holdGuard = false;
  // Turn toward the closest person within reach.
  let best = null, near = 3.2;
  for (const n of npcs) { const d = Math.hypot(n.x - hero.x, n.z - hero.z); if (d < near && !(n.down > 0) && !n.inside && together(n, hero)) { near = d; best = n; } }
  if (best) hero.heading = Math.atan2(best.x - hero.x, best.z - hero.z);
  start(hero, hero.y > 0 ? 'leap' : 'slash1');
  if (hero.y > 0) hero.t = .36;
}
function leapSlash() {
  if (hero.down > 0 || hero.move) return;
  if (!hero.drawn) return start(hero, 'draw');
  start(hero, 'leap');
}
function toggleSword() { if (!busy(hero)) start(hero, hero.drawn ? 'sheathe' : 'draw'); }
const jump = () => { if (hero.y === 0 && !busy(hero)) hero.vy = 4.6; };

// Roll the way the stick or keys point, or straight ahead. Nothing can touch you for most of it.
let rollAsked = false;
function roll() {
  const m = hero.move && MOVES[hero.move];
  if (hero.down > 0 || hero.y > 0 || hero.rollWait > 0 || (m && !m.hit) || (m && hero.t > m.hit[0] - .06 && hero.t < m.hit[1])) return;
  rollAsked = true;
}
const slippery = () => hero.move === 'roll' && hero.t > .04 && hero.t < .54;

// What people say. The words and the voices come from lines.json and the voices folder.
const LINES = /*LINES*/;
let lastWords = -9;
function say(n, kind, must = false) {                  // must: too important to be drowned out
  const list = LINES[kind][n.woman ? 'f' : 'm'], now = performance.now() / 1000;
  if (!must && (now - lastWords < 1.6 || sound.talking > now)) return false;
  const known = list.map((_, i) => i).filter(i => VOICES[`${kind}.${n.vox}.${i}`]), i = known.length ? known[Math.floor(Math.random() * known.length)] : Math.floor(Math.random() * list.length);
  n.words = list[i]; n.talk = Math.max(2.4, n.words.length * .075); n.quiet = 3.5; lastWords = now;
  speak(n, `${kind}.${n.vox}.${i}`, must);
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
  if (victim === hero && slippery()) { hero.dodged = 1; return; }         // rolled clear
  const heavy = damage >= 30, front = Math.abs(facing(victim, from)) < 1.2;
  const at = V(victim.x + (from.x - victim.x) * .3, (victim.base || 0) + victim.y + 1.2, victim.z + (from.z - victim.z) * .3);
  if (victim.guard && front && !move.crush) {                         // steel on steel
    const perfect = victim === hero && hero.guardFor < .22;
    victim.clash = (victim.clash || 0) + 1;
    victim.freeze = from.freeze = .06; impactFrame(at, 'clash');
    victim.hp = Math.max(1, victim.hp - (perfect ? 0 : damage * .12));
    push(victim, from, heavy ? 2.6 : 1.2, heavy ? 3 : 1.6); push(from, victim, perfect ? 3.2 : 1, perfect ? 8 : 2.5);
    if (perfect && from.boss) staggerBoss(from, 45);
    else if (perfect) { from.move = null; from.stun = 1.1; }  // a well-timed guard throws them off balance
    burst(at, 0xffd98a, 14, 3.4); shake = Math.max(shake, .35);
    return;
  }
  if (victim === hero && hero.armour > 0) {            // the armour takes the worst of it until it gives way
    const taken = Math.min(hero.armour, damage * .65); hero.armour -= taken; damage -= taken; burst(at, 0xcfd6de, 10, 3);
    if (hero.armour <= 0) tell('Your armour is broken');
  }
  if (victim.boss) { if (victim.state === 'reel') damage *= 1.5; else if (victim.state !== 'fight') damage = 0; }
  victim.hp = Math.max(0, victim.hp - damage);
  victim.freeze = from.freeze = heavy ? .16 : .1; impactFrame(at, victim === hero ? 'hurt' : heavy ? 'heavy' : 'light');     // the blow bites before it follows through
  if (victim.boss) victim.joltV += heavy ? 3 : 1.6; else push(victim, from, heavy ? 5 : 2.8, heavy ? 10 : 6);
  shake = Math.max(shake, victim === hero ? .9 : heavy ? .8 : .4);
  burst(at, 0xe8d9b8, heavy ? 7 : 4, heavy ? 3 : 2.1);   // dust and lint knocked out of the clothes
  if (victim !== hero) bleed(at, Math.atan2(victim.x - from.x, victim.z - from.z), heavy ? 28 : 16);
  if (victim.boss) return victim.hp === 0 ? bossFalls(from) : staggerBoss(victim, heavy ? 26 : 14);
  if (from === hero && !victim.boss && !victim.bandit && victim.hp > 0) deed(victim.angry ? -2 : -6, victim.angry ? '' : 'You struck ' + victim.name.split(',')[0]);
  if (victim !== hero && victim.hp === 0) { if (!victim.bandit) alarm(victim); return die(victim, from, from.move); }
  if (victim !== hero) {
    if (victim.quiet <= 0) say(victim, victim.bandit ? 'bandit' : victim.armed ? 'fight' : 'hit', true);
    if (!victim.armed) gesture(victim, 'flinch', 1); else victim.act = null;
    if (victim.mourn) { victim.mourn = null; victim.weeping = false; }
    leaveTask(victim);
    victim.angry = victim.armed; victim.scared = victim.armed ? 0 : 7; victim.calm = 0;
    if (victim.move && victim.move !== 'draw' && (heavy || !MOVES[victim.move].hit || victim.t < MOVES[victim.move].hit[0])) victim.move = null;
    victim.stun = heavy ? .75 : .38; victim.plan = 'circle'; victim.cool = Math.max(victim.cool, .5);
    if (!victim.bandit) alarm(victim);
  }
  if (victim.hp === 0) { victim.move = null; victim.guard = false; victim.down = victim.downFor = 3.5; victim.angry = false; }
}
function strikes(a, others) {
  const m = a.move && MOVES[a.move];
  if (!m?.hit || a.t < m.hit[0] || a.t > m.hit[1]) return;
  for (const o of others) {
    const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz);
    if (a.struck.has(o) || (o.down > 0 && o.state !== 'reel') || o.inside || d > (m.reach || 1.95) + (o.girth || .55) - .55 || !together(a, o)) continue;
    if ((Math.sin(a.heading) * dx + Math.cos(a.heading) * dz) / (d || 1) < .25) continue;   // must be in front
    a.struck.add(o);
    hurt(o, a, a === hero || a.boss ? m.damage : a.move === 'slash1' ? 9 : 15, m);
  }
}
