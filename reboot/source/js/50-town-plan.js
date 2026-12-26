// ---------- The town: its plan, its walls, and how one comes to it. No pictures here (51-55 build it, 56-59 bring it to life) ----------
// Everything of the town is built inside the group `town`, in town measures: x east, z south, the monument at 0, 0. The world place is TOWN.x + x, z.
// Heading as everywhere: 0 looks to +z (south), Math.PI to the north, R to +x (east).
const TOWN = { x: 600, half: 36, deep: 31, day: 480 }, SEWER = { x: 800 };      // half / deep: the inner faces of the town wall; day: seconds from morning to morning
const town = new THREE.Group(), sewer = new THREE.Group(); town.position.x = TOWN.x; sewer.position.x = SEWER.x; town.visible = sewer.visible = false; scene.add(town, sewer);
// Five streets by four: the six middle places are the square. w along x, d along z, outer measures; door: heading of whoever walks OUT.
const HOUSES = [], WALL = { thick: .28, high: 3, door: 1.3 };
for (const [n, z, door] of [[0, -21, 0], [1, 21, Math.PI]]) for (let i = 0; i < 5; i++) HOUSES.push({ x: (i - 2) * 13, z, w: i === 2 ? 11 : 8.4, d: 7.4, door });
for (const s of [-1, 1]) for (const z of [-7, 7]) HOUSES.push({ x: s * 26, z, w: 7.4, d: 8.4, door: s < 0 ? R : -R });
HOUSES.forEach((h, i) => { h.id = i; h.kind = i === 2 ? 'inn' : i === 7 ? 'brewery' : 'home'; h.out = [Math.sin(h.door), Math.cos(h.door)]; const k = Math.abs(h.out[0]) > .5 ? h.w / 2 : h.d / 2; h.step = { x: h.x + h.out[0] * (k + .9), z: h.z + h.out[1] * (k + .9) }; h.sill = { x: h.x + h.out[0] * k, z: h.z + h.out[1] * k }; h.open = 0; });      // step: just outside the door. open 0..1: the door's leaf
const SPOT = {                                         // where things are, in town measures; the map builds them there, the people use them there
  monument: { x: 0, z: 0, r: 2.6 }, wake: { x: 0, z: 6.5, heading: Math.PI }, gate: { x: 36, z: 0 },      // the gate in the wall stays shut
  stalls: [[-13, -7, 0], [-8, -9, 0], [8, -9, 0], [13, -7, 0]].map(([x, z, h]) => ({ x, z, heading: h })),      // the seller stands behind (-z), buyers in front (+z)
  pond: { x: -13, z: 7.5, r: 3.2 }, fire: { x: 12, z: 7.5, r: .8 }, well: { x: 6.5, z: 10.5, r: .9 }, grate: { x: 19.5, z: -13.4 },      // the grate: down to the sewer, easy to miss
  sewer: { x: 0, z: 0, heading: Math.PI }, blades: { x: 0, z: -26 }      // sewer measures: one arrives at 0, 0 and creeps north
};
// Filled by the homes file, used by the people: beds { house: id, x, z, heading (where the head points), y } and seats { house: id or -1 outdoors, x, z, heading, y, kind: 'stool' 'bench' 'chair' }, town measures.
const BEDS = [], SEATS = [], folk = [];      // folk: every townsperson { id, name, x, z (world), heading, home: house id, asleep, busy: true while somebody else steers them }
const inTown = () => game.stage === 'town', below = p => Math.abs(p.x - SEWER.x) < 90, toTown = p => ({ x: p.x - TOWN.x, z: p.z });
const houseAt = (x, z, e = 0) => HOUSES.find(h => Math.abs(x - h.x) < h.w / 2 + e && Math.abs(z - h.z) < h.d / 2 + e);      // town measures
// ----- What is solid. box(x, z, half width, half depth, height, on?) and round(x, z, r, height, on?) in town measures; the last argument says when -----
const lumps = new Map(), cellOf = (x, z) => Math.floor(x / 3) * 1000 + Math.floor(z / 3), LONG = 1.2;
function addLump(l, rx, rz) { for (let i = Math.floor((l.x - rx - LONG) / 3); i <= Math.floor((l.x + rx + LONG) / 3); i++) for (let j = Math.floor((l.z - rz - LONG) / 3); j <= Math.floor((l.z + rz + LONG) / 3); j++) { const k = i * 1000 + j; lumps.has(k) ? lumps.get(k).push(l) : lumps.set(k, [l]); } return l; }
const solidBox = (x, z, a, b, h = 3, on = null) => addLump({ x, z, a, b, h, on }, a, b), solidRound = (x, z, r, h = 3, on = null) => addLump({ x, z, r, h, on }, r, r);
for (const h of HOUSES) {                              // four walls, the front one with a doorway, and a leaf that is solid while it is shut
  const t = WALL.thick / 2, a = h.w / 2 - t, b = h.d / 2 - t, side = Math.abs(h.out[0]) > .5; h.name = h.kind;
  for (const [ox, oz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const front = ox === Math.round(h.out[0]) && oz === Math.round(h.out[1]), long = ox ? h.d / 2 : h.w / 2, x = h.x + ox * a, z = h.z + oz * b; if (!front) { solidBox(x, z, ox ? t : long, ox ? long : t); continue; }
    const g = WALL.door / 2, l = (long - g) / 2; for (const s of [-1, 1]) solidBox(x + (side ? 0 : s * (g + l)), z + (side ? s * (g + l) : 0), side ? t : l, side ? l : t); solidBox(x, z, side ? .06 : g, side ? g : .06, 2.2, () => h.open < .5);
  }
}
solidRound(SPOT.monument.x, SPOT.monument.z, SPOT.monument.r, 7.6); solidRound(SPOT.pond.x, SPOT.pond.z, SPOT.pond.r, .3); solidRound(SPOT.fire.x, SPOT.fire.z, SPOT.fire.r, .5); solidRound(SPOT.well.x, SPOT.well.z, SPOT.well.r, 3); for (const s of SPOT.stalls) solidBox(s.x, s.z, 1.3, .45, 1);
function pushOut(p, x0, r) {                           // out of everything solid: p has world measures
  let x = p.x - x0, z = p.z; for (const l of lumps.get(cellOf(x, z)) || []) {
    if (l.on && !l.on()) continue; if (l.r) { const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz), m = l.r + r; if (d < m) { x = l.x + (d ? dx / d : 1) * m; z = l.z + (d ? dz / d : 0) * m; } continue; }
    const dx = x - l.x, dz = z - l.z, cx = clamp(dx, -l.a, l.a), cz = clamp(dz, -l.b, l.b), ex = dx - cx, ez = dz - cz, d = Math.hypot(ex, ez); if (d >= r) continue;
    if (d > 1e-5) { x = l.x + cx + ex / d * r; z = l.z + cz + ez / d * r; } else if (l.a - Math.abs(dx) < l.b - Math.abs(dz)) x = l.x + Math.sign(dx || 1) * (l.a + r); else z = l.z + Math.sign(dz || 1) * (l.b + r);
  } p.x = x0 + x; p.z = z;
}
const sewerShape = { inside: (p, r) => { p.x = clamp(p.x, SEWER.x - 1.1 + r, SEWER.x + 1.1 - r); p.z = clamp(p.z, -28 + r, 1.2 - r); }, solid: (x, y, z) => Math.abs(x) > 1.1 || y > 2.3 || z > 1.4 || z < -28.2 };      // sewer measures in solid(); the map replaces both with its real bends
function keepInTown(p, r = .36) {
  if (below(p)) { sewerShape.inside(p, r); return p; }
  pushOut(p, TOWN.x, r); pushOut(p, TOWN.x, r); p.x = clamp(p.x, TOWN.x - TOWN.half + r, TOWN.x + TOWN.half - r); p.z = clamp(p.z, -TOWN.deep + r, TOWN.deep - r); return p;
}
function solidInTown(x, y, z) {                        // for the camera, world measures
  if (y < .12) return true; if (Math.abs(x - SEWER.x) < 90) return sewerShape.solid(x - SEWER.x, y, z);
  x -= TOWN.x; if (Math.abs(x) > TOWN.half - .1 || Math.abs(z) > TOWN.deep - .1) return true; if (y > 2.75 && houseAt(x, z, .5) && y < 6.4) return true;
  for (const l of lumps.get(cellOf(x, z)) || []) { if (y > l.h || l.on && !l.on()) continue; if (l.r ? Math.hypot(x - l.x, z - l.z) < l.r : Math.abs(x - l.x) < l.a && Math.abs(z - l.z) < l.b) return true; } return false;
}
// ----- The clock, the purse, coming and going. The host's clock counts -----
const clock = { t: .12, day: 1, get night() { return smooth(this.t, .62, .72) * (1 - smooth(this.t, .95, 1)); } };      // t 0..1 round the day: 0 dawn, .3 noon, .62-.72 dusk, .95-1 dawn again; night 0..1
const purse = { coins: 0, blades: false, bonus: 0 };   // bonus: extra harm of your blows, until the next dawn (from sleeping at the inn)
const pay = (n, why = '') => { purse.coins = Math.max(0, purse.coins + n); emit('coins', n, why); keepTown(); };
const keepTown = () => autosave({ town: { ...(purse.more || {}), coins: purse.coins, blades: purse.blades, bonus: purse.bonus, t: clock.t, day: clock.day } });      // purse.more: whatever else must last (small plain values)
function beginTown() {                                 // from the ending, from the title, or a guest following the host
  const s = saved().town || {}; clearLater(); greatOff(); closeMenu(); film.on = false; if (typeof reel !== 'undefined') reel.on = false; Object.assign(purse, { coins: s.coins ?? 6, blades: !!s.blades, bonus: s.bonus || 0, more: s }); Object.assign(clock, { t: s.t ?? .12, day: s.day || 1 });
  darken(1, 0); resetFight(); king.awake = king.solid = false; const w = SPOT.wake; players.forEach(p => putPlayer(p, TOWN.x + w.x + (seatOf(p) - (players.length - 1) / 2) * 1.2, w.z, w.heading)); setStage('town'); lookBehind(w.heading); keepTown(); after(1.2, () => darken(0, 4)); emit('townBegins', !s.day);
}
function wakeAtInn(p = me()) { const h = HOUSES[2]; putPlayer(p, TOWN.x + h.x, h.z + h.d / 2 - 1.5, 0); if (p === me()) lookBehind(0); }
on('playerDown', p => { if (!inTown() || p !== me()) return; after(1.8, () => darken(1)); after(3.4, () => { if (!inTown()) return; const lost = Math.min(purse.coins, 3 + Math.floor(purse.coins * .15)); pay(-lost, 'robbed'); wakeAtInn(p); emit('wokeAtInn', lost); darken(0, 2); }); });
function goBelow(p, down) { darken(1, .5); after(.6, () => { const s = SPOT.sewer, g = SPOT.grate; down ? putPlayerSoft(p, SEWER.x + s.x, s.z, s.heading) : putPlayerSoft(p, TOWN.x + g.x, g.z + 1.1, 0); darken(0, .8); emit('below', down); }); }
function putPlayerSoft(p, x, z, heading) { const hp = p.hp; putPlayer(p, x, z, heading); p.hp = hp; if (p === me()) lookBehind(heading); }
let hidden = [];                                       // the road and the hall are not drawn while one is in the town
on('stage', (s, was) => {
  if (s === 'town') { hidden = scene.children.filter(o => o.visible && !o.isLight && o !== town && o !== sewer && !o.userData.stays && !players.some(p => [p.group, p.u.cloak.mesh, p.streak.mesh, p.u.axe].includes(o))); emit('hideRoad', hidden); hidden.forEach(o => { o.visible = false; }); town.visible = true; }
  if (was === 'town') { hidden.forEach(o => { o.visible = true; }); hidden = []; town.visible = sewer.visible = false; }
});
everyFrame(41, dt => { if (!inTown() || still()) return; clock.t += dt / TOWN.day; if (clock.t >= 1) { clock.t -= 1; clock.day++; purse.bonus = 0; emit('dawn', clock.day); keepTown(); } const b = below(me()); town.visible = !b; sewer.visible = b; });
