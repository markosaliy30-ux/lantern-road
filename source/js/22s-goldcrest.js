// ---------- Goldcrest Hall: what goes on there ----------
// Doors, fires, fountains, peacocks, the talk of the rich, and what a visitor can do. The host decides about the candlesticks and the bookcase.
const gold = { taken: 0, open: false, folk: null, said: 0, cross: 0, sticks: Math.max(0, Math.min(99, Math.floor(Number(SAVE.goldsticks) || 0))), near: false, day: -1, still: false };
const GOLD_SAY = {
  guard: ['Peasants use the back door.', 'Wipe your boots. Both of them.', 'Is his lordship expecting you? I thought not.'], lord: ['I once met a poor man. Dreadful business.', 'That is me, in oils. And that. And that.', 'I own the view as well, you know.'], lady: ['Do not touch the curtains. Or look at them.', 'Is that what people wear now? How brave.', 'We had soup from a gold spoon. Too heavy.'],
  dowager: ['Stand up straight. No, straighter.', 'In my day we did not have a day. We had a season.', 'Leave the red book alone, child.'], miss: ['I walked all the way from the door. On foot!', 'The roses are late again. I have spoken to them.'], dandy: ['This hat cost more than a cow. Two cows.', 'Careful, I have just been brushed.'], lost: ['I have been in here since Tuesday.', 'Left, left, right. Or was it all left?'],
  butler: ['Whom shall I say is dripping on the floor?', 'The candlesticks are counted. Twice daily.'], maid: ['Eleven more mirrors to go.', 'He sleeps in the wig. You did not hear it from me.'], footman: ['The soup is served. Not to you.', 'Fourteen chairs, and two people who do not speak.'], gardener: ['Mind the edges. They are straighter than I am.', 'The peacocks have names. I may not say them.'], stablehand: ['If you had silver to sell, I would not ask.', 'I saw nothing. I see it every day.']
};
{ const m = new THREE.Mesh(GC.waters, waterMat); m.boundingSphere = GC.waters.boundingSphere; m.userData.range = 140; far.push(m); scene.add(m); GC.outside.push(m); }

// Things that move. All of them are made when the rooms are.
const goldMoves = (() => {
  const { ox, oz, F } = GC, made = {}, dummy = new THREE.Object3D();
  function build() {
    const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = 'gc ' + name; scene.add(m); return m; }, foot = (m, x, z) => { m.userData.foot = { x, z }; return m; };
    made.leaves = []; for (const [i, v, w] of [[0, -.25, -1], [1, 18.25, 1]]) for (const e of [-1, 1]) {      // four tall doors, white and gold
      const p = new GcPile(); p.box(1.26, 3.16, .1, -e * .64, 0, 0, 0x2b3f6a); for (const [y, h] of [[.25, 1.1], [1.6, 1.3]]) { p.box(.86, h, .14, -e * .64, y, 0, 0xe0ad3a); p.box(.76, h - .1, .16, -e * .64, y + .05, 0, 0x35507e); } p.ball(.06, -e * 1.14, 1.45, .12, 0xe0ad3a); p.ball(.06, -e * 1.14, 1.45, -.12, 0xe0ad3a);
      const g = new THREE.Group(), m = new THREE.Mesh(p.done(), GCM.plain); g.add(m); g.position.set(ox + e * 1.28, F, oz + v); scene.add(g); made.leaves.push({ g, i, e, w }); }
    { const p = new GcPile(); p.box(.6, 2.75, 1.6, 0, 0, 0, 0x4a2a16); for (let r = 0; r < 6; r++) { p.box(.64, .05, 1.6, 0, .2 + r * .42, 0, 0x6a3f22); let z = -.76, i = r * 3; while (z < .7) { const w = .06 + (i * 7 % 5) * .014, red = r === 3 && i === r * 3 + 7; p.box(.05, .28 + (i % 3) * .03, w, .31 + (red ? .05 : 0), .25 + r * .42, z + w / 2, red ? 0xd8242c : [0x6a1f22, 0x1f3f5a, 0x2f5a34, 0x7a5a24, 0x4a2a4a, 0x9a8a60][i % 6]); z += w + .008; i++; } } made.shelf = add(p.done(), gcIn.M.plain, 'shelf'); foot(made.shelf, ox - 21.7, oz + 13); }
    { const p = new GcPile(); p.turned([[.11, 0], [.11, .03], [.03, .07], [.05, .16], [.025, .22], [.05, .3], [.05, .32]], 0, 0, 0, 0xf0c050, 8); p.geo(new THREE.CylinderGeometry(.02, .024, .18, 5).translate(0, .4, 0), 0xfff6e0); p.geo(new THREE.ConeGeometry(.03, .13, 5).translate(0, .55, 0), 0xffe080); made.sticks = new THREE.InstancedMesh(p.done(), gcIn.M.plain, GC.sticks.length); made.sticks.frustumCulled = false; scene.add(made.sticks); }
    { const g = merge([paint(new THREE.ConeGeometry(.26, .9, 6).translate(0, .4, 0), 0xff8a24), paint(new THREE.ConeGeometry(.15, .6, 6).translate(0, .3, .1), 0xffe08a)]); made.fires = new THREE.InstancedMesh(g, gcIn.M.glow, GC.hearths.length * 3); made.fires.frustumCulled = false; scene.add(made.fires); }
    { made.jets = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.055), new THREE.MeshBasicMaterial({ color: 0xdcecf4, transparent: true, opacity: .8 }), 140); made.jets.frustumCulled = false; scene.add(made.jets); }
    { const b = new GcPile(), t = new GcPile();        // a peacock, and its tail spread out
      b.ball(.2, 0, .5, 0, 0x1f5aa8, 9, 7, .8, .85, 1.35); b.geo(limb(V(0, .56, .18), V(0, .95, .3), .09, .05, 7), 0x2468b8); b.ball(.075, 0, 1, .32, 0x2a74c4, 7, 5); b.geo(new THREE.ConeGeometry(.025, .12, 4).rotateX(1.57).translate(0, .99, .43), 0xd8b060); for (const e of [-1, 0, 1]) { b.geo(limb(V(0, 1.05, .31), V(e * .05, 1.2, .29), .006, .006, 3), 0x1f8a7a); b.ball(.018, e * .05, 1.21, .29, 0x3ac0a0, 4, 3); } for (const e of [-1, 1]) { b.geo(limb(V(e * .07, .35, 0), V(e * .07, 0, .02), .016, .014, 4), 0x9a8a70); b.box(.05, .015, .12, e * .07, 0, .05, 0x9a8a70); b.ball(.12, e * .13, .52, -.05, 0x8a7a5a, 6, 4, .4, .8, 1.5); }
      for (let i = -7; i <= 7; i++) for (let r = 0; r < 3; r++) { const q = i * .19 + (r % 2) * .09, l = .75 + r * .28, x = Math.sin(q) * l, y = Math.cos(q) * l; if (!r) t.geo(limb(V(0, 0, 0), V(Math.sin(q) * 1.4, Math.cos(q) * 1.4, -.04), .05, .1, 4).scale(1, 1, .2), 0x2f7a4a); t.ball(.085, x, y, .03 - r * .01, 0x3aa860, 7, 4, 1, 1.2, .25); t.ball(.05, x, y, .045 - r * .01, 0xe0ad3a, 6, 4, 1, 1, .3); t.ball(.03, x, y, .06 - r * .01, 0x1f3f9a, 5, 3, 1, 1, .3); }
      const bg = b.done(), tg = t.done(); made.birds = [[760, 4, 0], [790, 33, 1], [770, 68, 2]].map(([x, z, i]) => { const g = new THREE.Group(), body = new THREE.Mesh(bg, GCM.plain), tail = new THREE.Mesh(tg, GCM.plain); body.castShadow = true; tail.position.set(0, .5, -.22); g.add(body, tail); g.position.set(x, 0, z); g.traverse(o => o.layers.set(1)); scene.add(g); return { g, tail, x, z, i, fan: 0, turn: i * 2, tx: x, tz: z, wait: 2 + i }; }); }
  }
  return { made, build, dummy };
})();
const goldWho = n => !n.dead && !(n.down > 0) && !n.angry && n.look?.gold;
const goldIn = a => gcDeep(a.x - GC.ox, a.z - GC.oz) > .2;
const goldPeople = () => gold.folk && gold.count === npcs.length ? gold.folk : (gold.count = npcs.length, gold.folk = npcs.filter(n => n.look?.gold));
const goldWell = a => { const o = pick(a === mine ? LOOK : a.look, 'outfit'); return ['noble', 'gown'].includes(o) || rank() <= 1; };      // fit to be seen at this table?
const goldNews = () => { if (net.host) toAll({ k: 'gold', t: gold.taken, o: gold.open ? 1 : 0 }); };
function goldCross(a, words) {                         // whoever saw it calls out; the guards come
  let seen = false; for (const n of goldPeople()) { const d = Math.hypot(n.x - a.x, n.z - a.z); if (d > 13 || !goldWho(n) || Math.abs((n.base || 0) - (a.base || 0)) > 2) continue; if (!seen && !n.armed) mutter(n, words); seen = true; } if (seen) for (const n of goldPeople()) if (n.armed && goldWho(n) && Math.hypot(n.x - a.x, n.z - a.z) < 30) { leaveTask(n); n.angry = true; n.calm = 0; n.cool = 1; } return seen;
}
// The host: somebody takes a candlestick, or opens or shuts the bookcase.
function goldDo(a, what, i) {
  if (doomsday.ruined || a.down > 0) return; const u = a.x - GC.ox, v = a.z - GC.oz;
  if (what === 'take') { const s = GC.sticks[i]; if (!s || gold.taken >> i & 1 || Math.hypot(s[0] - u, s[1] - v) > 3 || Math.abs((a.base || 0) + .9 - s[2]) > 1.6) return; gold.taken |= 1 << i; deed(-4, 'You took a candlestick', a.id || 0); goldCross(a, 'The silver! Guards! The silver!'); if (a === mine) goldGot(); else send(net.conns.get(a.id), { k: 'gold', t: gold.taken, o: gold.open ? 1 : 0, g: 1 }); goldNews(); }
  else if (what === 'book' && Math.hypot(u + 21.6, v - 13) < 4) { gold.open = !gold.open; goldNews(); }
}
const goldGot = () => { gold.sticks++; save('goldsticks', gold.sticks); play('ring', .1, 1.3); tell('A golden candlestick. The stable hand might buy it'); };
fromGuest.gold = (a, m) => { if (m.d === 'book' || m.d === 'take' && Number.isInteger(m.i) && m.i >= 0 && m.i < GC.sticks.length) goldDo(a, m.d, m.i); else if (m.d === 'lost') goldGuide(a); };
fromHost.gold = m => { if (Number.isInteger(m.t) && m.t >= 0 && m.t < 256) { gold.taken = m.t; gold.open = !!m.o; if (m.g) goldGot(); } };
const goldAsk = (d, i = 0) => net.guest ? toHost({ k: 'gold', d, i }) : d === 'lost' ? goldGuide(mine) : goldDo(mine, d, i);
REWARDS.goldlost = [5, 'You showed a lost lord the way out'];
function goldGuide(a) { const n = goldPeople().find(n => n.look.gold === 'lost'); if (!n || !goldWho(n) || gold.led || Math.hypot(n.x - a.x, n.z - a.z) > 4) return; gold.led = 1; mutter(n, 'Follow you? Out? Oh, bless you!'); deed(...REWARDS.goldlost, a.id || 0); gold.way = goldWay(n); n.stops = [...gold.way.map(([x, z]) => ['pass', x, z, 0, 0]), ['look', 789.6, -10.2, -1.6, 400]]; n.stop = 0; leaveTask(n); }
function goldWay(n) {                                  // the shortest way out of the maze
  const M = GC.maze, i0 = clamp(Math.floor((n.x - M.x) / M.step), 0, 8), j0 = clamp(Math.floor((n.z - M.z) / M.step), 0, 8), from = { [i0 + j0 * 9]: -1 }, list = [i0 + j0 * 9]; for (const c of list) { const i = c % 9, j = (c - i) / 9; for (const [d, ok] of [[c + 1, gcMaze.east.has(c)], [c - 1, i && gcMaze.east.has(c - 1)], [c + 9, gcMaze.south.has(c)], [c - 9, j && gcMaze.south.has(c - 9)]]) if (ok && !(d in from)) { from[d] = c; list.push(d); } }
  const way = [[M.x - 1.6, M.z + 4.5 * M.step]]; for (let c = 36; c >= 0 && c in from; c = from[c]) way.unshift(gcMaze.spot(c % 9, Math.floor(c / 9))); return way;
}
const goldAt = () => mine.gcl && !doomsday.ruined ? [mine.x - GC.ox, mine.z - GC.oz] : null;
const goldStick = () => { const p = goldAt(); return p ? GC.sticks.findIndex((s, i) => !(gold.taken >> i & 1) && Math.hypot(s[0] - p[0], s[1] - p[1]) < 1.55 && Math.abs((mine.base || 0) + .9 - s[2]) < 1.4) : -1; };
const goldNear = who => mine.x > 700 ? goldPeople().find(n => n.look.gold === who && goldWho(n) && together(n, mine) && Math.hypot(n.x - mine.x, n.z - mine.z) < 2.4) : null;
USES.push(
  [() => { const p = goldAt(); return p && mine.gcl === 1 && Math.hypot(p[0] + 21, p[1] - 13) < 1.5 ? gold.open ? 'Push the bookcase' : 'Pull the odd red book' : ''; }, () => { play('step', .2, .6); goldAsk('book'); }],
  [() => { const p = goldAt(); return p && mine.gcl === 1 && Math.hypot(p[0] + 24.2, p[1] - 13.5) < 1.5 ? SAVE.goldpurse ? 'Read the secret book' : 'Search the table' : ''; }, () => { if (SAVE.goldpurse) tell('"Gold bars: 60, wood. Paint: owed. Butler: owed. Do not tell Mother."'); else { save('goldpurse', 1); earn(25, 'The only real money in the house'); } }],
  [() => { const p = goldAt(); return p && mine.gcl === 1 && p[0] < -9 && p[0] > -20 && p[1] < 6.4 && p[1] > 2.5 && goldStick() < 0 ? 'Sit in on dinner' : ''; }, () => { const n = goldPeople().find(n => n.look.gold === 'footman' && goldWho(n)); if (!goldWell(mine)) { if (n && !net.guest) mutter(n, 'Dinner is for people in proper clothes.'); return tell('Dress like the rich, or be well thought of, and you may eat here'); } if (gold.ate === gold.day) return tell('You have eaten enough here for one day'); gold.ate = gold.day; mine.food = 100; save('food', 100); showFood(); start2(); tell('You eat five courses and understand none of them'); }],
  [() => goldStick() >= 0 ? 'Take the candlestick' : '', () => goldAsk('take', goldStick())],
  [() => gold.sticks && goldNear('stablehand') ? 'Sell candlesticks' : '', () => { const n = goldNear('stablehand'), k = gold.sticks; gold.sticks = 0; save('goldsticks', 0); earn(k * 9, k > 1 ? k + ' candlesticks' : 'One candlestick'); if (n && !net.guest) mutter(n, 'I saw nothing. Lovely doing business.'); }],
  [() => !gold.led && goldNear('lost') ? 'Show the way out' : '', () => goldAsk('lost')],
  [() => GC.heart && gold.apple !== gold.day && !doomsday.ruined && Math.hypot(mine.x - GC.heart[0], mine.z - GC.heart[1]) < 2.2 ? 'Pick a golden apple' : '', () => { gold.apple = gold.day; bag.apple++; keepBag(); showFood(); play('ring', .08, 2.4); tell('An apple as bright as gold. It is still an apple'); }]
);
const start2 = () => { if (!busy(mine)) gesture(mine, 'bow', 1.2); };
function goldTalk(dt) {                                // the host: remarks, and what they think of weapons
  gold.said -= dt; if (gold.said > 0) return; gold.said = 1.1;
  for (const a of company()) { if (a.x < 700 || a.down > 0) continue; for (const n of goldPeople()) {
    if (!goldWho(n) || n.talk > 0 || !together(n, a) || Math.hypot(n.x - a.x, n.z - a.z) > (n.armed ? 5 : 3.6)) continue;
    if (n.armed && a.drawn && goldIn(a)) { gold.cross += 1.1; if (gold.cross > 5) { gold.cross = 0; leaveTask(n); n.angry = true; n.calm = 0; n.cool = 1; } else mutter(n, 'Put that away. This is a house of taste.'); gold.said = 2.6; return; }
    if ((n.goldSaid || 0) > performance.now()) continue; const l = GOLD_SAY[n.look.gold]; n.goldLine = ((n.goldLine ?? -1) + 1) % l.length; n.goldSaid = performance.now() + 14000; mutter(n, n.armed && goldWell(a) ? 'Good day. The carpet is to your left and right.' : l[n.goldLine]); gold.said = 3; return; } }
  if (gold.cross > 0) gold.cross -= .3;
}
EACH.push((dt, time) => {
  const near = !doomsday.ruined && !mine.cave && Math.hypot(mine.x - GC.ring.x, mine.z - GC.ring.z) < 110; if (!near) return; if (!net.guest) goldTalk(dt);
  const k = Math.floor((day.t + .75) % 1 * 2); if (k !== gold.half) { if (k === 0 || gold.half === undefined) { gold.day++; if (!net.guest) { gold.taken = 0; if (gold.day) goldNews(); } } gold.half = k; }      // a new morning: fresh candles
  const out = !mine.gcl && Math.max(GC.open[0], GC.open[1]) < .03; for (const n of goldPeople()) if (goldIn(n) ? out : mine.gcl && !gold.sees) n.group.visible = n.small = false;      // nobody is drawn behind shut doors
});
// Where somebody is inside the house.
const goldRoom = (u, v, up) => u < -22 ? 'secret' : u > 7 ? 'ball' : u > -7 ? 'hall' : up ? v > 9 ? 'lord' : 'lady' : v > 9 ? 'library' : 'dining', GOLD_SEES = { hall: ['hall', 'dining', 'library', 'ball', 'lord'], dining: ['dining', 'hall'], library: ['library', 'hall', 'secret'], ball: ['ball', 'hall'], lord: ['lord', 'lady', 'hall'], lady: ['lady', 'lord'], secret: ['secret', 'library'] };
function updateGold(dt, time) {                        // hook in update(), 21-frame.js: after the day has been set
  const M = goldMoves.made, D = goldMoves.dummy, d = Math.hypot(camera.position.x - GC.ring.x, camera.position.z - GC.ring.z), whole = !doomsday.ruined && !mine.cave && !vale.shown;
  for (const m of GC.shell) m.visible = (whole || doomsday.ruined) && d < Math.min(rangeOf(m), 420);
  if (!whole || d > 170) { if (!gold.still) { gold.still = true; gcIn.root.visible = false; for (const o of [M.shelf, M.sticks, M.fires, M.jets, ...(M.leaves || []).map(l => l.g), ...(M.birds || []).map(b => b.g)]) if (o) o.visible = false; } if (gold.which !== 3) { gold.which = 3; gold.dark = false; for (const m of GC.outside) if (m.userData.reach0) m.userData.range = m.userData.reach0; } return; }
  gold.still = false; const lamp = Math.min(1, day.lamp); GCM.glass.color.setRGB(.5 + .62 * lamp, .62 + .28 * lamp, .74 - .24 * lamp); gcIn.M.pane.color.setRGB(.92 - .82 * day.dark, .97 - .83 * day.dark, 1 - .74 * day.dark);
  if (!M.leaves) { if (d < 120 && !gcIn.ready) growGold(); if (!gcIn.ready) return; goldMoves.build(); }
  for (let i = 0; i < 2; i++) { let want = 0; const v = i ? 18.25 : -.25, by = a => { if (Math.abs(a.x - GC.ox) < 2.4 && Math.abs(a.z - GC.oz - v) < 3.2 && !a.mount) want = 1; }; for (const a of company()) by(a); for (const n of goldPeople()) if (n.speed > .2) by(n); const was = GC.open[i]; GC.open[i] = clamp(was + (want ? 2.6 : -1.4) * dt, 0, 1); if (!was && want) play('step', .12 * nearness(GC.ox, GC.oz + v), .7); }
  for (const l of M.leaves) { l.g.visible = true; l.g.rotation.y = -l.e * l.w * smooth(GC.open[l.i], 0, 1) * -1.75; }
  GC.secret = clamp(GC.secret + (gold.open ? .7 : -.7) * dt, 0, 1); M.shelf.position.set(GC.ox - 21.7, GC.F, GC.oz + 13 - 1.72 * smooth(GC.secret, 0, 1));
  // What can be seen from here.
  const cu = camera.position.x - GC.ox, cv = camera.position.z - GC.oz, inside = !!mine.gcl, open = Math.max(GC.open[0], GC.open[1]) > .02, up = mine.gcl === 2 || mine.gcl === 3 && mine.base > 3.5, sees = inside ? GOLD_SEES[goldRoom(mine.x - GC.ox, mine.z - GC.oz, up)] : null; gold.sees = open && !gold.dark;
  gcIn.root.visible = inside || open && d < 100; for (const z in gcIn.zones) gcIn.zones[z].visible = inside ? sees.includes(z) && (z !== 'secret' || GC.secret > .02 || sees[0] === 'secret') : z === 'hall'; M.shelf.visible = M.sticks.visible = M.fires.visible = inside; const warm = 1 + .06 * lamp; for (const k in gcIn.M) if (k !== 'pane' && k !== 'glow') gcIn.M[k].color.setRGB(warm, warm - .1 * lamp, warm - .2 * lamp);
  let looks = 0; for (let i = 0; i < 2; i++) { const a = -cu, b = (i ? 18.25 : -.25) - cv; if (GC.open[i] > .02 && -a * Math.sin(yaw) - b * Math.cos(yaw) > .3 * Math.hypot(a, b) - 1) looks |= i + 1; }      // is an open door in view?
  const dark = inside && !(looks && (sees[0] === 'hall' || sees[0] === 'dining' || sees[0] === 'ball')); const which = inside ? dark ? 0 : looks : 3, cast = !inside && d < 85; if (which !== gold.which || cast !== gold.cast) { gold.which = which; gold.cast = cast; gold.dark = dark; for (const m of GC.outside) if (m.userData.reach0) { const back = /garden|lake/.test(m.name), front = /drive|maze/.test(m.name); m.userData.range = which === 3 || which && (back ? which & 2 : front ? which & 1 : !inside) ? m.userData.reach0 : -9999; m.castShadow = cast && !/gravel|fine/.test(m.name); } for (const m of GC.shell) m.castShadow = cast && !/trim|glass/.test(m.name); }      // through one door only that side of the park is seen; the sun does not reach in if (dark || inside && sees[0] !== 'hall') for (const m of GC.shell) m.visible = false;
  if (inside) {
    GC.sticks.forEach(([u, v, y], i) => { D.position.set(GC.ox + u, y, GC.oz + v); D.scale.setScalar(gold.taken >> i & 1 ? 0 : 1); D.rotation.set(0, 0, 0); D.updateMatrix(); M.sticks.setMatrixAt(i, D.matrix); }); M.sticks.instanceMatrix.needsUpdate = true;
    GC.hearths.forEach(([u, y, v, q], i) => { for (let k = 0; k < 3; k++) { const e = (k - 1) * .28, f = 1 + .22 * Math.sin(time * (8 + k * 3) + i * 2 + k); D.position.set(GC.ox + u + e * Math.cos(q), y, GC.oz + v + e * Math.sin(q)); D.rotation.set(0, q, .1 * Math.sin(time * 6 + k)); D.scale.set(k === 1 ? 1 : .7, (k === 1 ? 1 : .7) * f, k === 1 ? 1 : .7); D.updateMatrix(); M.fires.setMatrixAt(i * 3 + k, D.matrix); } }); M.fires.instanceMatrix.needsUpdate = true;
    const room = goldRoom(mine.x - GC.ox, mine.z - GC.oz, up), L = GC_ROOMS[room]; candleLights.forEach((l, i) => { const q = L[i]; if (!q) { l.intensity = 0; return; } l.position.set(GC.ox + q[0], q[1] - .6, GC.oz + q[2]); l.position.y += riseAt(l.position); l.distance = 16; l.decay = 1; l.intensity = (room === 'secret' ? 2.6 : 4.6) * q[4] * (1 + .05 * Math.sin(time * 11 + i)); });
  }
  M.jets.visible = !dark && d < 90; if (M.jets.visible) { for (let i = 0; i < 140; i++) { const [x, z, r, h] = GC.fountains[i % 2], t = ((time * .85 + i * .618) % 1 + 1) % 1, q = i * 2.4, s = i % 4 < 2 ? r * .82 : r * .3; D.position.set(x + Math.cos(q) * s * t, h + .55 + 2.6 * t - (h + 2.6) * t * t, z + Math.sin(q) * s * t); D.rotation.set(0, q, 0); D.scale.set(1 - t * .3, 1.4 + t, 1 - t * .3); D.updateMatrix(); M.jets.setMatrixAt(i, D.matrix); } M.jets.instanceMatrix.needsUpdate = true; }
  for (const b of M.birds) {                           // peacocks walk a little, then show off when somebody looks
    const g = b.g, gap = Math.hypot(mine.x - g.position.x, mine.z - g.position.z); g.visible = !dark && d < 100 && gap < 75; if (!g.visible) continue; b.wait -= dt; const proud = gap < 7 && gap > 1.5; b.fan += ((proud ? 1 : 0) - b.fan) * Math.min(1, dt * 2.5); if (proud) turnBird(b, Math.atan2(mine.x - g.position.x, mine.z - g.position.z), dt);
    else if (b.wait < 0) { const x = b.tx - g.position.x, z = b.tz - g.position.z, l = Math.hypot(x, z); if (l < .2 || b.wait < -12) { b.wait = 3 + b.i * 2; const q = time * 1.7 + b.i * 2; b.tx = b.x + Math.cos(q) * 2.5; b.tz = b.z + Math.sin(q) * 2.5; } else { turnBird(b, Math.atan2(x, z), dt); g.position.x += x / l * dt * .5; g.position.z += z / l * dt * .5; } }
    b.tail.rotation.x = -1.75 + 1.55 * b.fan; b.tail.scale.set(.18 + .82 * b.fan, 1, 1); g.children[0].rotation.x = proud || b.wait < 0 ? 0 : Math.max(0, Math.sin(time * 1.3 + b.i)) * .5;
  }
}
function turnBird(b, to, dt) { b.turn += angleGap(to, b.turn) * Math.min(1, dt * 3); b.g.rotation.y = b.turn; }
// Somebody flying: not through the walls, and not down through the roof.   (hook in collideInAir, 22d-cheats.js)
function goldAir(a) {
  if (doomsday.ruined) return false; const high = (a.base || 0) + a.y; if ((a.gcl || high < 4) && walkGold(a) && a.gcl) { a.y = clamp(a.y, .06, 2.2); return true; }
  if (high > 9 && high < 13.2 && gcDeep(a.x - GC.ox, a.z - GC.oz) > 0) { a.y = 13.2 - (a.base || 0); a.lift = Math.max(0, a.lift || 0); } return false;
}
