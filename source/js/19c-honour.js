// ---------- Honour: what people think of you ----------
// From 100 (they made you constable) down to -100 (a wretch with a price on his head).
const honour = { score: 0, crime: 99, last: 0 };
const RANKS = [[60, 'Constable', 'Folk feel safe when you are near'], [25, 'Good Neighbour', 'People are glad to see you'], [-20, 'Stranger', 'Nobody knows you yet'],
  [-45, 'Knave', 'People watch their purses'], [-75, 'Outlaw', 'The guards are looking for you'], [-101, 'Wretch', 'They run at the sight of your sword']];
const rank = () => RANKS.findIndex(r => honour.score >= r[0]);
const bounty = () => rank() < 3 ? 0 : Math.round(-honour.score * 6 / 10) * 10;
function deed(points, why, by = hero.id || 0) {
  if (net.guest && !net.hearing) return;               // everybody shares the host's honour
  if (!net.hearing && charmed(by)) return;             // hook: gatehouse (cheats leave honour alone)
  if (net.host) toAll({ k: 'deed', p: points, s: clamp(honour.score + points, -100, 100), w: why, by });
  if (why && by !== (mine.id || 0)) why = why.replace(/^You /, (byId(by)?.name || 'A friend') + ' ');
  const was = rank(); honour.score = clamp(honour.score + points, -100, 100); if (points < 0) honour.crime = 0;
  if (why) note(`${why} (${points > 0 ? '+' : ''}${points} honour)`);
  const now = rank();
  if (now !== was) setTimeout(() => { if (rank() === now) banner(now < was ? 'You are now a ' + RANKS[now][1] : 'They call you ' + (now === 5 ? 'the ' : now === 4 ? 'an ' : 'a ') + RANKS[now][1], RANKS[now][2]); }, points <= -25 ? 8700 : 400);
  showRank();
}
function showRank() {
  const r = rank(), s = honour.score, lit = Math.min(5, Math.ceil(Math.abs(s) / 20)), good = s >= 0;
  const icon = on => `<svg viewBox="0 0 20 22" class="${on ? good ? 'good' : 'bad' : ''}">${good ? '<path d="M2 2h16v9c0 5-4 8-8 10-4-2-8-5-8-10z"/><path class="mark" d="M9 5h2v4h4v2h-4v6H9v-6H5V9h4z"/>' : '<path d="M10 1c5 0 8 3 8 8 0 3-1 4-3 6v4h-3v-2h-1v2H9v-2H8v2H5v-4C3 13 2 12 2 9c0-5 3-8 8-8z"/><path class="mark" d="M5 8h4v4H5zM11 8h4v4h-4z"/>'}</svg>`;
  $('rank').innerHTML = `<b>${RANKS[r][1]}</b><div>${[0, 1, 2, 3, 4].map(i => icon(i < lit)).join('')}</div>${bounty() ? `<span>Bounty: ${bounty()} crowns</span>` : ''}`;
  $('rank').className = 'panel ' + (r <= 1 ? 'good' : r >= 3 ? 'bad' : '');
  drawPosters();
}

// ----- Wanted posters, on lamp posts and notice boards -----
const posterArt = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 80; const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t, shown: '' }; });
const LETTERS = { A: '757555', B: '656656', C: '344443', D: '655556', E: '746447', G: '344553', H: '557555', I: '722227', K: '556655', L: '444447', N: '577775', O: '755557', P: '757444', R: '757655', S: '747117', T: '722222', U: '555557', V: '555552', W: '555775', Y: '552222', F: '746444', M: '577555', 0: '755557', 1: '262227', 2: '717447', 3: '717117', 4: '555711', 5: '747117', 6: '747557', 7: '711222', 8: '757557', 9: '757117' };
function letters(g, text, y, size, color) {            // tiny block letters, three squares wide
  const w = [...text].length * 4 * size - size; let x = Math.round((60 - w) / 2); g.fillStyle = color;
  for (const ch of text) { [...(LETTERS[ch] || '000000')].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) g.fillRect(x + i * size, y + j * size, size, size); }); x += 4 * size; }
}
function drawPosters() {
  const wanted = rank() >= 3, trusted = rank() === 0, key = wanted ? RANKS[rank()][1] + bounty() + JSON.stringify(LOOK) : trusted ? 'trusted' : 'plain';
  posterMesh.visible = wanted; boardMesh.material.map = posterArt[wanted ? 0 : 1].t;
  const art = posterArt[wanted ? 0 : 1]; if (art.shown === key) return; art.shown = key;
  const g = art.c.getContext('2d');
  g.fillStyle = '#d9c391'; g.fillRect(0, 0, 60, 80);
  for (let i = 0; i < 150; i++) { g.fillStyle = ['#cdb581', '#e3cf9f', '#c4a870'][i % 3]; g.fillRect((i * 37) % 60, (i * 53) % 80, 2, 1); }
  g.fillStyle = '#a88a55'; g.fillRect(0, 0, 60, 1); g.fillRect(0, 79, 60, 1); g.fillRect(0, 0, 1, 80); g.fillRect(59, 0, 1, 80); g.clearRect(0, 76, 4, 4); g.clearRect(55, 0, 5, 3);
  g.fillStyle = '#3a3330'; g.fillRect(29, 2, 2, 2);
  if (wanted) {
    letters(g, 'WANTED', 7, 2, '#7a1512');
    const px = (c, ...r) => { g.fillStyle = c; for (const [x, y, w, h] of r) g.fillRect(x, y, w, h); }, knight = pick(LOOK, 'outfit') === 'guard', bare = !['up'].includes(pick(LOOK, 'head')), hex = c => '#' + c.toString(16).padStart(6, '0'), beard = pick(LOOK, 'beard');
    px('#2b211b', [16, 23, 28, 30]); px(bare ? hex(pick(LOOK, 'cut') === 'bald' ? pick(LOOK, 'skin') : pick(LOOK, 'hair')) : knight ? '#8d959b' : hex(pick(LOOK, 'cloak')), [20, 25, 20, bare ? 10 : 26], [18, 30, 24, bare ? (pick(LOOK, 'cut') === 'long' ? 20 : 4) : 23]); if (bare) px(hex(pick(LOOK, 'cloak')), [16, 49, 28, 4]); if (['cap', 'straw'].includes(pick(LOOK, 'head'))) px(pick(LOOK, 'head') === 'cap' ? hex(pick(LOOK, 'cloak')) : '#cfae62', [19, 24, 22, 5], pick(LOOK, 'head') === 'cap' ? [18, 28, 24, 2] : [14, 28, 32, 2]); px(hex(pick(LOOK, 'skin')), [23, 32, 14, 15]);
    px('#1c1310', [25, 37, 4, 2], [31, 37, 4, 2], [25, 35, 4, 1], [31, 35, 4, 1], [27, 44, 7, 1]); if (beard) px(hex(pick(LOOK, 'hair')), [23, 43, 14, 1], [24, 45, 12, 2 + beard]); px('rgba(60,25,10,.3)', [29, 38, 2, 4]);
    letters(g, rank() === 5 ? 'WRETCH' : rank() === 4 ? 'OUTLAW' : 'KNAVE', 56, 2, '#2b1a12'); letters(g, bounty() + ' CROWNS', 71, 1, '#7a1512');
  } else if (trusted) { letters(g, 'PEACE', 10, 2, '#2d5a3a'); letters(g, 'IS KEPT BY', 26, 1, '#2b1a12'); letters(g, 'THE GOOD', 36, 1, '#2b1a12'); letters(g, 'CONSTABLE', 46, 1, '#8a6a1c'); g.fillStyle = '#8a6a1c'; g.fillRect(24, 57, 12, 10); g.fillRect(26, 67, 8, 3); g.fillStyle = '#d9c391'; g.fillRect(29, 59, 2, 8); g.fillRect(26, 61, 8, 2); }
  else { letters(g, 'NOTICE', 8, 2, '#2b1a12'); letters(g, 'LOST GOOSE', 26, 1, '#4a3626'); letters(g, 'WHITE', 35, 1, '#4a3626'); letters(g, 'VERY RUDE', 44, 1, '#4a3626'); g.fillStyle = '#f2ead6'; g.fillRect(22, 58, 14, 8); g.fillRect(34, 53, 3, 8); g.fillStyle = '#c87a2a'; g.fillRect(37, 54, 4, 2); }
  art.t.needsUpdate = true;
}
const BOARDS = [[-133.5, 17.6, SOUTH], [4.3, -27, WEST], [-4.3, 44, EAST], [-4.4, -62, EAST], [109.4, -4.8, SOUTH], [-4.6, -90, EAST]];
const paperMat = map => new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: .5 });
const posterMesh = (() => {                            // both faces of every second lamp post
  const spots = [];
  for (const l of lanterns) if (!l.big && !l.lane) { const x = l.at.x + Math.sign(l.at.x) * .3; spots.push([x, l.at.z]); }
  const list = spots.filter((_, i) => i % 3 !== 1).flatMap(([x, z], i) => [1, -1].map(s => matrix(V(x, .84 + (i % 3) * .05, z + s * .085), s > 0 ? 0 : Math.PI, 1, 0, Math.sin(i * 5) * .05)));
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.42, .56), paperMat(posterArt[0].t), list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();
const boardMesh = (() => {
  const wood = [], list = [];
  for (const [x, z, turn] of BOARDS) {
    const put = (w, h, d, a, b, c, col) => wood.push(paint(new THREE.BoxGeometry(w, h, d).translate(a, b, c).applyMatrix4(matrix(V(x, 0, z), turn)), col));
    for (const s of [-1, 1]) put(.11, 2, .11, s * .72, 1, 0, 0x5c4029); for (let i = 0; i < 5; i++) put(1.4, .19, .05, 0, .82 + i * .2, 0, i % 2 ? 0x7a5636 : 0x6c4b2e);
    put(1.8, .07, .42, 0, 2.05, 0, 0x4a3422); const at = V(0, 1.24, .04).applyAxisAngle(UP, turn); list.push(matrix(V(x + at.x, 1.24, z + at.z), turn, 1.45, 0, .02));
    for (const s of [-.7, 0, .7]) { const p = V(s, 0, 0).applyAxisAngle(UP, turn); solids.push([x + p.x, z + p.z, .22]); }
  }
  const w = new THREE.Mesh(merge(wood), new THREE.MeshLambertMaterial({ vertexColors: true })); w.castShadow = w.receiveShadow = true; scene.add(w);
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.42, .56), paperMat(posterArt[1].t), list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
})();
grid = null;                                         // the boards are new obstacles

// ----- Reactions: everything you do, somebody has an opinion about -----
// [how near, line, gesture, mood], by how they see you: trusted, unknown, feared.
const REACT = {
  near: [2.8, ['greetGood', 'bow', 'glad'], ['greet', 'wave', 'glad'], ['greetBad', 'flinch', 'afraid']],
  run: [3.4, [null, 'wave', 'glad'], ['run', 'shake', 'angry'], ['greetBad', 'flinch', 'afraid']],
  jump: [6, ['jump', 'laugh', 'glad'], ['jump', 'laugh', 'glad'], [null, 'flinch', 'afraid']],
  roll: [7, ['roll', 'laugh', 'glad'], ['roll', 'laugh', 'glad'], [null, 'flinch', 'afraid']],
  land: [2.4, [null, 'nod', 'calm'], [null, 'flinch', 'afraid'], [null, 'cower', 'afraid']],
  draw: [8, ['drawSafe', 'nod', 'glad'], ['draw', 'handsup', 'afraid'], ['draw', 'cower', 'afraid']],
  sheathe: [7, [null, 'nod', 'glad'], ['sheathe', 'wipe', 'glad'], ['greetBad', 'wipe', 'afraid']],
  swing: [5, [null, 'flinch', 'calm'], ['swing', 'flinch', 'afraid'], ['witness', 'cower', 'afraid']],
  leap: [7, [null, 'gasp', 'glad'], ['swing', 'gasp', 'afraid'], [null, 'cower', 'afraid']],
  guard: [4, [null, 'nod', 'glad'], [null, 'shrug', 'calm'], [null, 'handsup', 'afraid']],
  stare: [1.7, ['greetGood', 'salute', 'glad'], ['stare', 'shrug', 'calm'], ['greetBad', 'handsup', 'afraid']],
  home: [6, ['greetGood', 'bow', 'glad'], ['home', 'gasp', 'angry'], ['flee', 'cower', 'afraid']],
  hello: [4.2, ['greetGood', 'bow', 'glad'], ['greet', 'wave', 'glad'], ['greetBad', 'shake', 'afraid']]
};
const free = n => !n.dead && !n.boss && !n.bandit && !n.inside && !n.angry && !(n.scared > 0) && !n.mourn && !n.robbed && !n.move && (n.group.visible || net.on);
function react(kind, must) {
  if (net.guest) return 0;
  const [reachOf, ...by] = REACT[kind], r = rank(), [line, act, mood] = by[r <= 1 ? 0 : r <= 3 ? 1 : 2], now = wind.value;
  let spoke = false, count = 0;
  for (const n of npcs.filter(n => free(n) && together(n, hero) && Math.hypot(n.x - hero.x, n.z - hero.z) < reachOf).sort((a, b) => Math.hypot(a.x - hero.x, a.z - hero.z) - Math.hypot(b.x - hero.x, b.z - hero.z))) {
    if (!must && (n.seen[kind] > now || n.seen.any > now)) continue;
    n.seen[kind] = now + ({ near: 40, run: 14, stare: 16, home: 60 }[kind] || 6); n.seen.any = now + 1.5; count++;
    if (n.grief > 0 && mood === 'glad') { gesture(n, 'nod', 1.2); n.stare = Math.max(n.stare, 1.2); continue; }      // nobody laughs so soon after a death
    n.stare = Math.max(n.stare, kind === 'near' ? 1.5 : 1.9); feel(n, mood, 3.5); if (mood === 'afraid') n.shy = 1.1;
    gesture(n, n.armed && act === 'bow' ? 'salute' : n.armed && (act === 'cower' || act === 'handsup') ? 'shake' : act, act === 'cower' ? 2.4 : 1.8);
    if (!spoke && line && (must || kind !== 'near' || Math.random() < .7)) spoke = say(n, line, must);
  }
  return count;
}
function watchHero(dt) {
  if (hero.task) return;                               // sitting for the barber bothers nobody
  const before = hero.before ||= { air: false, move: null, still: 0, house: null, guard: false };
  const calm = !npcs.some(n => n.angry && Math.hypot(n.x - hero.x, n.z - hero.z) < 14), air = hero.y > 0, name = hero.move;
  if (calm && hero.down <= 0) {
    if (air && !before.air && name !== 'leap') react('jump');
    if (!air && before.air && name !== 'leap') react('land');
    if (name !== before.move && name) { if (name === 'roll') react('roll'); if (name === 'draw') react('draw'); if (name === 'sheathe') react('sheathe'); if (name === 'leap') react('leap'); if ((name.startsWith('slash') || name === 'stab')) { if (react('swing') && rank() > 0 && Math.random() < .5) deed(-1); } }
    if (hero.guard && !before.guard) react('guard');
    if (hero.speed > 4) react('run'); else if (hero.speed > .5) react('near');
    before.still = hero.speed < .1 && !name ? before.still + dt : 0;
    if (before.still > 2.6) { react('stare'); before.still = -5; }
    if (hero.house && hero.house !== before.house) KINDS[hero.house.id] === 'barber' ? react('near', true) : react('home');
  }
  Object.assign(before, { air, move: name, house: hero.house, guard: hero.guard });
}
// T: greet whoever is near, or kneel at a grave.
function greet() {
  if (busy(hero) || hero.y > 0) return;
  const g = graves.find(g => Math.hypot(g.x - hero.x, g.z - hero.z) < 2.2);
  if (g) {
    if (hero.drawn) return tell('Put your sword away first');
    hero.act = { name: 'pray', length: 5, t: 0 }; sorrow = Math.max(sorrow, .5); heading = hero.heading = Math.atan2(g.x - hero.x, g.z - hero.z);
    if (!g.honoured) { g.honoured = true; deed(8, 'You knelt for ' + g.name.split(',')[0]); } else tell('You remember ' + g.name.split(',')[0]);
    return;
  }
  hero.act = { name: 'wave', length: 1.6, t: 0 };
  const near = npcs.filter(n => free(n) && together(n, hero) && Math.hypot(n.x - hero.x, n.z - hero.z) < 4.2);
  react('hello', true);
  const fresh = near.find(n => !(n.greeted > wind.value)); if (fresh && !hero.drawn) { fresh.greeted = wind.value + 180; deed(2, 'A kind word to ' + fresh.name.split(',')[0]); }
}

// ----- Robbers: now and then somebody needs help -----
const GANG = [0x2e2a2c, 0x33291f].map((coat, i) => {
  const n = addNpc({ style: 'wanderer', armed: true, skin: [0xb98260, 0x8f6245][i], hair: 0x1c1512, beard: 1 + i, coat, accent: [0x3a1f1c, 0x26262c][i], hose: 0x2f2a26, stern: -.12 }, 0, -300 - i * 3, []);
  Object.assign(n, { bandit: true, gone: true, hp: 55, max: 55, name: 'Robber', woman: false, vox: 'm' + (i + 2), tone: .9 + i * .05, seen: {}, grief: 0, moodFor: 0, kin: [] }); n.group.visible = false; return n;
});
const robbery = { wait: 40, victim: null, time: 0, state: 'none' };
function startRobbery() {
  if (doomsday.on) return false;                           // hook: nuke
  const from = 15, list = npcs.filter(n => free(n) && !n.armed && !n.house && !n.visit && n.kin && Math.abs(n.x) < 118 && (d => d > from && d < 40)(Math.hypot(n.x - hero.x, n.z - hero.z)));
  const v = list[Math.floor(Math.random() * list.length)]; if (!v) return false;
  const away = Math.atan2(v.x - hero.x, v.z - hero.z);
  GANG.forEach((b, i) => {
    for (const [bone, stump] of b.cuts || []) { bone.scale.setScalar(1); stump.parent?.remove(stump); } b.cuts = [];
    const a = away + (i ? .5 : -.5); Object.assign(b, { x: v.x + Math.sin(a) * 10, z: v.z + Math.cos(a) * 10, hp: 55, dead: null, down: 0, gone: false, disarmed: false, drawn: false, angry: false, move: null, act: null, house: null, y: 0, kx: 0, kz: 0, stun: 0, scared: 0, base: 0, flee: false }); b.group.rotation.set(0, 0, 0); collide(b);
  });
  Object.assign(robbery, { victim: v, time: 0, state: 'coming' }); return true;
}
function banditry(n, dt, go, face) {
  const v = robbery.victim, i = GANG.indexOf(n), d = Math.hypot(hero.x - n.x, hero.z - n.z);
  if (n.gone) return;
  if (n.flee || !v) { if (d > 34) n.gone = true; const a = Math.atan2(n.x - hero.x, n.z - hero.z); return go(steer(n, n.x + Math.sin(a) * 6, n.z + Math.cos(a) * 6, 3.8)); }
  if (d < 6.5 && hero.down <= 0) { GANG.forEach(b => { if (!b.dead && !b.gone) { b.angry = true; b.cool = 1 + GANG.indexOf(b) * .8; } }); say(n, 'bandit'); return; }
  const a = Math.atan2(hero.x - v.x, hero.z - v.z) + Math.PI + (i ? .8 : -.8), x = v.x + Math.sin(a) * 1.5, z = v.z + Math.cos(a) * 1.5;
  if (Math.hypot(x - n.x, z - n.z) > .5) return go(steer(n, x, z, 3));
  face(Math.atan2(v.x - n.x, v.z - n.z)); if (!n.drawn && !n.move) start(n, 'draw', 1.2);
}
function banditDown(n) {
  if (n.fiend || n.grendel) return;
  if (net.guest) return;
  if (GANG.some(b => b !== n && !b.dead && !b.gone)) return;
  const v = robbery.victim; robbery.victim = null; robbery.state = 'none'; robbery.wait = 70 + Math.random() * 50;
  if (v && !v.dead) { v.robbed = null; v.scared = 0; v.act = null; v.stare = 5; gesture(v, 'bow', 2.4); feel(v, 'glad', 12); setTimeout(() => say(v, 'thanks', true), 900); deed(16, 'You saved ' + v.name.split(',')[0]); }
}
function updateRobbery(dt) {
  const R = robbery;
  if (R.state === 'none') { R.wait -= dt; if (R.wait <= 0) R.wait = !indoors && !boss.angry && hero.z > -90 && !npcs.some(n => n.angry) && GANG.every(b => b.gone) && startRobbery() ? 99 : 6; return; }
  const v = R.victim; R.time += dt;
  if (!v || v.dead || v.angry || Math.hypot(v.x - hero.x, v.z - hero.z) > 75) { if (v) v.robbed = null; R.victim = null; R.state = 'none'; R.wait = 60; GANG.forEach(b => { b.flee = true; if (Math.hypot(b.x - hero.x, b.z - hero.z) > 34) b.gone = true; }); return; }
  const near = GANG.find(b => !b.dead && !b.gone && Math.hypot(b.x - v.x, b.z - v.z) < 3.2);
  if (R.state === 'coming' && near) { R.state = 'robbing'; R.time = 0; leaveTask(v); v.robbed = near; shout(v.name.split(',')[0] + ' is being robbed nearby!'); say(v, 'help', true); }
  if (R.state === 'coming' && R.time > 25) R.time = 99;
  if (R.state === 'robbing') {
    v.scared = 0; feel(v, 'afraid', 1); if (!v.act) v.act = { name: 'handsup', length: 3, t: 0 };
    if (Math.floor(R.time / 6) !== Math.floor((R.time - dt) / 6) && R.time > 5) say(v, 'help', true);
  }
  if (R.time > (R.state === 'coming' ? 25 : 28) && !GANG.some(b => b.angry)) {   // nobody came
    if (R.state === 'robbing') { v.robbed = null; v.grief = 60; say(v, 'robbed', true); }
    GANG.forEach(b => { b.flee = true; }); R.victim = null; R.state = 'none'; R.wait = 70;
  }
}
let slowTick = 0;
function updateHonour(dt, time) {
  sorrow = Math.max(0, sorrow - dt / 9); composite.uniforms.uSorrow.value = smooth(sorrow, 0, .75);
  hero.grief = sorrow > .12 && !hero.drawn && !npcs.some(n => n.angry) ? 1 : 0;                 // he hangs his head
  hero.dodged = Math.max(0, (hero.dodged || 0) - dt);
  if (net.guest) return;
  for (const a of [mine, ...friends]) asPlayer(a, () => watchHero(dt));
  updateRobbery(dt);
  honour.crime += dt;
  if (honour.score < -20 && honour.crime > 45 && (slowTick += dt) > 9) { slowTick = 0; honour.score++; showRank(); }   // memories fade, slowly
  for (const n of npcs) if (free(n) && !n.task && n.speed > .4) { const g = graves.find(g => Math.hypot(g.x - n.x, g.z - n.z) < 2.6); if (g && !(n.seen.grave > time)) { n.seen.grave = time + 50; gesture(n, 'bow', 2.4); feel(n, 'sad', 5); } }
}
