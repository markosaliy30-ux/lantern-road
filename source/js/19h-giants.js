// ---------- What lives in the dark of the vale ----------
// Nothing here can be fought. They hear you, they see the light you carry, and they are faster than you: hide with the
// spell out and keep still, or get up to where the sun reaches. The host moves them with plain sums (a head with a way to
// face); every screen lets the long body follow the path that head has taken. Bodies are only built once somebody dives.
const GIANT_STATES = ['rest', 'notice', 'search', 'chase', 'lose', 'catch', 'home', 'settle'];
const giants = [], GIANT = {};                         // GIANT: what each kind is like, by name
let chase = 0;                                         // 0..1, how hard the local player is being chased; the music listens to it
const dreadAt = { hush: 0, near: 0, by: null };             // the quiet that goes ahead of them

// What another team's file may or may not have given us yet.
const inDeep = a => !!a.dive && !(a.down > 0) && !a.dead && inVale(a);
const divesLoud = a => Math.max(typeof diveNoise === 'function' ? diveNoise(a) : 0, typeof voiceNoise === 'function' ? voiceNoise(a) : 0);
const divesLit = a => a.spell ? 1 : 0;
const divesHid = a => typeof hiddenAt === 'function' ? hiddenAt(a) : 0;
const inHiding = a => divesHid(a) > .9 && divesLoud(a) < .55;      // truly gone, as far as they can tell
const sunSafe = a => !inDeep(a) || (a.base || 0) > VALE.light.sun;

// ----- Where they rest -----
// The leviathan's bed: far out and far down where no light comes, curled back on itself, so that nobody meets it before they have gone looking. From the tail to the head.
const LEVI_BED = { x: -255, z: -25 };
const RIDGE = (() => {
  const line = new THREE.CatmullRomCurve3([[-696, -88], [-701, -66], [-693, -42], [-699, -16], [-708, 6], [-720, 8], [-727, -8], [-721, -26], [-724, -44]].map(([x, z]) => V(x + LEVI_BED.x, 0, z + LEVI_BED.z))), pts = line.getSpacedPoints(130).map(p => [p.x, valeFloor(p.x, p.z) + 1.2, p.z]);
  for (let k = 0; k < 14; k++) for (let i = 1; i < pts.length - 1; i++) pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4;      // a back does not follow every stone
  return pts;
})();
// Rock to get into, near enough to reach when it stirs: from down there nobody comes to the sun in time.
for (const [x, z] of [[-938, -70], [-976, -112], [-925, -28], [-1002, -62], [-992, -8]]) hollow(x, z, 3.7, 'stone');
const ridgeGap = (x, y, z) => { let d = Infinity; for (let i = 0; i < RIDGE.length; i += 6) d = Math.min(d, Math.hypot(RIDGE[i][0] - x, RIDGE[i][1] - y, RIDGE[i][2] - z)); return d; };

// hear, light, near: how far off (m) it hears a racket, sees the spell, and simply feels you. cruise, floor, top: speeds.
// close: how much faster than its prey it swims, far off and at the last. turn: radians a second. clear: room it keeps to the rock.
const breed = (name, k) => { GIANT[name] = { name, notice: 3, tire: 60, bite: 4, clear: 4, long: 20, joints: 8, ...k }; const h = k.home(0), g = { name, i: giants.length, x: h[0], y: h[1], z: h[2], heading: 0, pitch: 0, turnV: 0, tipV: 0, speed: 0, state: 'rest', st: 0, prey: null, wary: 0, sated: 6, gone: 0, went: 0, along: 0, path: null, call: 3 }; giants.push(g); return g; };
const leviathan = breed('leviathan', { long: 112, joints: 28, hear: 78, light: 46, near: 11, cruise: 6, floor: 5.4, top: 13, close: [6.5, 1.8], turn: .5, bite: 15, mouth: 5, clear: 5.5, notice: 4.6, tire: 55, home: () => RIDGE[RIDGE.length - 1] });
{ const [a, b] = RIDGE.slice(-2); leviathan.heading = Math.atan2(b[0] - a[0], b[2] - a[2]); leviathan.path = RIDGE.map(p => p.slice()); }

// The angler hangs in the black round the rim of the pit; the mosasaur goes its rounds over the trough in the blue; the squid
// keeps to a hole under the western wall and does not go far from it.
const roundOf = pts => (g, dt) => { const K = GIANT[g.name], q = pts[g.lap = (g.lap || 0) % pts.length]; if (swimTo(g, q[0], q[1] + 2 * Math.sin(g.st * .2), q[2], K.idle, dt) < 8) g.lap++; };
const ANGLER_WAY = [[-818, -78, -26], [-804, -90, -52], [-806, -96, -84], [-800, -88, -112], [-812, -99, -92], [-816, -92, -56]].map(lakeP), MOSA_WAY = [[-700, -36, 6], [-684, -40, -30], [-690, -38, -66], [-694, -37, -106], [-706, -44, -70], [-726, -46, -44], [-734, -42, -18]].map(([x, y, z]) => lakeP([x, y + 9, z])), SQUID_DEN = lakeP([-890, -84, -96]);
const angler = breed('angler', { long: 9.6, joints: 7, hear: 24, light: 24, near: 17, cruise: 2.2, idle: .55, floor: 5.2, top: 9.5, close: [3.6, .8], turn: 1.5, bite: 6.2, mouth: 2.5, clear: 4, notice: 1.35, tire: 11.5, wave: [.5, 11, 0], awake: true, inside: 2.4, low: 1.2, wide: 1.5, home: () => ANGLER_WAY[0], rest: roundOf(ANGLER_WAY) });
const mosasaur = breed('mosasaur', { long: 13.5, joints: 10, hear: 42, light: 58, near: 13, cruise: 5.4, idle: 3.4, floor: 6.2, top: 10.5, close: [4.4, 1.5], turn: 1.05, bite: 5.6, mouth: 2.6, clear: 4, high: VALE.light.sun - 2.5, notice: 2.6, tire: 26, wave: [1.15, 12.5, 0], awake: true, inside: 1.8, low: .55, wide: .9, home: () => MOSA_WAY[0], rest: roundOf(MOSA_WAY), stir: (g, dt) => { const p = g.prey; if (p) swimTo(g, p.x + Math.sin(g.heading + 1.2) * 16, (p.base || 0) - 3, p.z + Math.cos(g.heading + 1.2) * 16, 3, dt); } });
const squid = breed('squid', { long: 9, joints: 5, hear: 34, light: 36, near: 15, cruise: 2.6, idle: .4, floor: 5.6, top: 9.5, close: [4.8, 1.6], turn: 1.1, bite: 9, mouth: 7, clear: 5, notice: 2.4, tire: 16, wave: [.12, 14, .4], awake: true, den: SQUID_DEN, leash: 46, home: () => SQUID_DEN, rest: roundOf([SQUID_DEN, [SQUID_DEN[0] + 5, SQUID_DEN[1] - 8, SQUID_DEN[2] - 16], [SQUID_DEN[0] + 11, SQUID_DEN[1] - 4, SQUID_DEN[2] - 4]]) });

// ----- Swimming -----
const goGiant = (g, state) => { g.state = state; g.st = 0; };
const giantGap = (g, a) => Math.hypot(a.x - g.x, (a.base || 0) - g.y, a.z - g.z);
// Heavy: it turns only so fast, and never through rock. Where the bed rises too steeply ahead it bends toward the lower side.
function swimTo(g, x, y, z, pace, dt, keen = 1) {
  const K = GIANT[g.name], sx = Math.sin(g.heading), cz = Math.cos(g.heading), out = 7 + g.speed * 1.6, clear = K.clear;
  const f1 = valeFloor(g.x + sx * out, g.z + cz * out), f0 = valeFloor(g.x + sx * out * .45, g.z + cz * out * .45), rise1 = Math.max(f0, f1) + clear;
  let way = Math.atan2(x - g.x, z - g.z); const flat = Math.hypot(x - g.x, z - g.z);
  if (rise1 > g.y + 3 || rise1 > VALE.light.sun + 4) {      // the bed rises ahead: of all ways on, the one that climbs least and still leads there
    let least = Infinity, best = way; for (let i = 0; i < 10; i++) { const a = i ? g.heading + (i - 5) * .62 : way, up = valeFloor(g.x + Math.sin(a) * out, g.z + Math.cos(a) * out) + clear, cost = Math.abs(angleGap(a, way)) + .2 * Math.abs(angleGap(a, g.heading)) + Math.max(0, up - Math.max(g.y, y)) * .13 + (up > VALE.light.sun ? 3 : 0); if (cost < least) { least = cost; best = a; } } way = best;
  }
  const low = Math.max(rise1, valeFloor(g.x, g.z) + clear), high = K.high ?? VALE.light.sun - 2, ty = clamp(y, Math.min(low, high), high), tip = clamp(Math.atan2((ty - g.y) * 1.5, Math.max(6, flat)), -.95, .95), gap = angleGap(way, g.heading), turn = K.turn * keen;
  g.turnV += (clamp(gap * 1.5, -turn, turn) - g.turnV) * Math.min(1, dt * 2.6); g.tipV += (clamp((tip - g.pitch) * 1.6, -turn, turn) - g.tipV) * Math.min(1, dt * 2.6);
  g.heading += g.turnV * dt; g.pitch = clamp(g.pitch + g.tipV * dt, -1.1, 1.1);
  const want = pace * (1 - .72 * smooth(Math.abs(gap), .6, 1.7)); g.speed += (want - g.speed) * Math.min(1, dt * (want > g.speed ? .9 : .7));
  const c = Math.cos(g.pitch) * g.speed * dt; g.x += Math.sin(g.heading) * c; g.z += Math.cos(g.heading) * c; g.y += Math.sin(g.pitch) * g.speed * dt;
  const bed = valeFloor(g.x, g.z) + clear; if (g.y < bed) g.y += (bed - g.y) * Math.min(1, dt * 3); if (g.y > high) g.y += (high - g.y) * Math.min(1, dt * 3);
  return Math.hypot(x - g.x, ty - g.y, z - g.z);
}
// How strongly it feels one diver, 0..1 and more.
function feels(g, a) {
  const K = GIANT[g.name], lies = g === leviathan && g.state === 'rest', d = lies ? ridgeGap(a.x, a.base || 0, a.z) : giantGap(g, a), n = divesLoud(a), hid = divesHid(a);
  const ear = n < .2 ? 0 : n * Math.max(0, 1 - d / K.hear), eye = hid && divesLit(a) < .3 ? 0 : divesLit(a) * Math.max(0, 1 - d / K.light) * 1.3, skin = hid ? 0 : Math.max(0, 1 - d / K.near) * 1.8;
  return Math.max(ear * 1.35, eye, skin);
}
const huntedBy = a => giants.find(g => g.prey === a && (g.state === 'notice' || g.state === 'chase' || g.state === 'catch'));      // one at a time

// ----- What the host decides -----
function thinkGiant(g, dt) {
  const K = GIANT[g.name]; g.st += dt; g.sated = Math.max(0, g.sated - dt); if (g.prey && !g.prey.friend && g.prey !== mine) g.prey = null;
  // Listening, all the time except with somebody between its teeth.
  let best = null, most = 0; if (g.state !== 'catch') for (const a of company()) { if (sunSafe(a) || a.spared > 0) continue; const f = feels(g, a) - (huntedBy(a) && huntedBy(a) !== g ? 9 : 0) + (g.prey === a ? .1 : 0); if (f > most) { most = f; best = a; } }
  const calm = g.state === 'rest' || g.state === 'home' || g.state === 'settle';
  if (g.sated > 0 && calm) most = 0;
  g.wary = clamp(g.wary + dt * (most > .12 ? most * .55 : -.09), 0, 1); if (best && most > .12) { g.heard = [best.x, best.base || 0, best.z]; }
  if (calm && best && g.wary > .3 && most > .12) { g.prey = best; g.from = g.state; goGiant(g, 'notice'); }
  const p = g.prey, s = g.state, d = p ? giantGap(g, p) : Infinity;
  if (s === 'rest') { g.prey = null; K.rest ? K.rest(g, dt) : g.speed = 0; }
  else if (s === 'notice') {                            // it has heard something. It has not moved yet, or hardly
    if (K.stir) K.stir(g, dt); else g.speed *= 1 - Math.min(1, dt);
    if (g.st > K.notice) { if (p && !sunSafe(p) && g.wary > .55 && !inHiding(p)) { g.tired = 0; goGiant(g, 'chase'); } else if (g.wary > .2) goGiant(g, 'search'); else goGiant(g, 'home'); }
  } else if (s === 'search') {                          // to where the sound was, then round it, slowly
    const q = g.heard || [g.x, g.y, g.z], a = g.st * .22; swimTo(g, q[0] + Math.sin(a) * 15, q[1] + 3 * Math.sin(a * .7), q[2] + Math.cos(a) * 15, K.cruise, dt);
    if (best && g.wary > .75 && !inHiding(best)) { g.prey = best; g.tired = 0; goGiant(g, 'chase'); } else if (g.st > 26 || g.wary <= 0) goGiant(g, 'home');
  } else if (s === 'chase') {
    if (!p || p.down > 0 || p.dead) { goGiant(g, 'home'); return; }
    if (inHiding(p) && d > 3) g.gone += dt; else g.gone = Math.max(0, g.gone - dt * 2);
    g.tired += dt;
    if (sunSafe(p) || g.gone > .7 || g.tired > K.tire || d > 120 || K.leash && Math.hypot(g.x - K.den[0], g.y - K.den[1], g.z - K.den[2]) > K.leash) { g.pass = [p.x, p.base || 0, p.z]; g.deny = sunSafe(p); g.passes = 0; g.gone = 0; goGiant(g, 'lose'); return; }
    // Always a little faster than you, but less and less so the nearer it is; and it swims where you will be.
    const run = Math.hypot(p.pvx || 0, p.pvy || 0, p.pvz || 0), pace = clamp(run + K.close[1] + (K.close[0] - K.close[1]) * smooth(d, 12, 45), K.floor, K.top) * smooth(g.st, -.6, 2.2), t = Math.min(1.2, d / Math.max(4, pace) * .5);
    swimTo(g, p.x + (p.pvx || 0) * t, (p.base || 0) + (p.pvy || 0) * t, p.z + (p.pvz || 0) * t, pace, dt);
    const reach = K.bite, off = Math.abs(angleGap(Math.atan2(p.x - g.x, p.z - g.z), g.heading)); if (d < reach && (off < .6 || d < reach * .4) && !inHiding(p)) { goGiant(g, 'catch'); g.speed *= .6; }
  } else if (s === 'lose') {                            // gone? It goes by, terribly close, and comes back once
    const q = g.pass, way = g.lane ??= Math.atan2(q[0] - g.x, q[2] - g.z), back = g.passes > 1 ? -1 : 1, on = g.passes % 2 ? 24 * back : 0, off = g.deny ? 0 : (2.5 + K.clear) * back; const tx = q[0] + Math.sin(way) * on + Math.cos(way) * off, tz = q[2] + Math.cos(way) * on - Math.sin(way) * off;
    const left = swimTo(g, tx, g.deny ? VALE.light.sun - 9 : q[1] + 1.5, tz, K.cruise * (on || d > 40 ? 1 : .7), dt, 1.3); if (left < 11 || g.st > 13 * (g.passes + 1)) g.passes++;
    if (best && g.st > 1.2 && !inHiding(best) && most > (g.deny ? .45 : .4) && !sunSafe(best) && g.tired < K.tire) { g.prey = best; g.wary = 1; g.lane = undefined; goGiant(g, 'chase'); }
    else if (g.passes >= (g.deny ? 2 : 4) || g.st > 48) { for (const a of company()) if (a === p) a.spared = 22; g.lane = undefined; g.prey = null; g.wary = 0; g.sated = 15; goGiant(g, 'home'); }
  } else if (s === 'catch') {
    g.speed *= 1 - Math.min(1, dt * .8); g.y = Math.max(valeFloor(g.x, g.z) + K.clear, g.y - dt * 3.5); if (g.st > 2.1) { if (p) p.spared = 45; g.prey = null; g.wary = 0; g.sated = 50; goGiant(g, 'home'); }
  } else if (s === 'home') {
    g.prey = null; const h = K.home(1), left = swimTo(g, h[0], h[1], h[2], K.cruise, dt); if (left < 9) { g.slid = 0; goGiant(g, K.settle ? 'settle' : 'rest'); }
  } else if (s === 'settle') K.settle(g, dt);
}
// The leviathan lies down in its own bed again, tail first where it began, so that it is a ridge once more.
GIANT.leviathan.home = far => far ? [RIDGE[0][0] + 6, RIDGE[0][1] + 7, RIDGE[0][2] + 12] : RIDGE[RIDGE.length - 1];
GIANT.leviathan.settle = (g, dt) => {
  g.speed += (3.6 - g.speed) * Math.min(1, dt); g.slid += g.speed * dt / 1.0; const n = RIDGE.length - 1, i = Math.min(n, g.slid), a = Math.floor(i), b = Math.min(n, a + 1), f = i - a, k = Math.min(1, dt * 1.4), was = [g.x, g.y, g.z];
  const x = RIDGE[a][0] + (RIDGE[b][0] - RIDGE[a][0]) * f, y = RIDGE[a][1] + (RIDGE[b][1] - RIDGE[a][1]) * f, z = RIDGE[a][2] + (RIDGE[b][2] - RIDGE[a][2]) * f; g.x += (x - g.x) * k; g.y += (y - g.y) * k; g.z += (z - g.z) * k;
  if (Math.hypot(g.x - was[0], g.z - was[2]) > .002) { turnTo(g, Math.atan2(g.x - was[0], g.z - was[2]), dt * 3); g.pitch += (-g.pitch) * Math.min(1, dt); }
  if (g.slid >= n + 3) { g.speed = 0; g.path = null; goGiant(g, 'rest'); }
};
GIANT.leviathan.rest = g => { const e = RIDGE[RIDGE.length - 1], b = RIDGE[RIDGE.length - 4]; g.speed = 0; g.turnV = g.tipV = 0; [g.x, g.y, g.z] = e; g.heading = Math.atan2(e[0] - b[0], e[2] - b[2]); g.pitch = 0; };
GIANT.leviathan.stir = (g, dt) => { const e = RIDGE[RIDGE.length - 1]; g.y += (e[1] + 4.5 * smooth(g.st, 1.4, 4.4) - g.y) * Math.min(1, dt * 2); g.speed += (smooth(g.st, 2.4, 4.4) * 2.2 - g.speed) * Math.min(1, dt * 2); g.x += Math.sin(g.heading) * g.speed * dt; g.z += Math.cos(g.heading) * g.speed * dt; if (g.prey) g.heading += clamp(angleGap(Math.atan2(g.prey.x - g.x, g.prey.z - g.z), g.heading), -1, 1) * .16 * smooth(g.st, 2, 4) * dt; };

// ----- To friends' screens -----
// One row for each: state, whom it is after, how long, where its head is and which way it points, how fast, how wary.
const packGiants = a => a && !inVale(a) ? undefined : { g: giants.map(g => [GIANT_STATES.indexOf(g.state), g.prey ? g.prey === mine ? 0 : g.prey.id ?? -1 : -1, near2(g.st), near2(g.x), near2(g.y), near2(g.z), near2(g.heading), near2(g.pitch), near2(g.speed), near2(g.wary)]), ...(typeof packDeepOne === 'function' ? packDeepOne() : {}) };
function heardGiants(m) {
  if (!m || !Array.isArray(m.g)) return;
  m.g.slice(0, giants.length).forEach((s, i) => {
    if (!Array.isArray(s) || !s.slice(0, 10).every(num) || !GIANT_STATES[s[0]]) return; const g = giants[i], state = GIANT_STATES[s[0]]; if (g.state !== state || Math.abs(g.st - s[2]) > .5) { g.state = state; g.st = clamp(s[2], 0, 1e5); }
    g.prey = s[1] < 0 ? null : byId(s[1]) || null; g.wary = clamp(s[9], 0, 1); g.to = { x: clamp(s[3], -1500, -400), y: clamp(s[4], -400, 20), z: clamp(s[5], -600, 500), h: s[6], p: clamp(s[7], -1.5, 1.5), v: clamp(s[8], 0, 20), age: 0 };
    if (Math.hypot(g.to.x - g.x, g.to.y - g.y, g.to.z - g.z) > 30) { g.x = g.to.x; g.y = g.to.y; g.z = g.to.z; g.heading = g.to.h; }
  });
  if (typeof heardDeepOne === 'function') heardDeepOne(m);
}
function followGiant(g, dt) {
  const t = g.to; g.st += dt; if (!t) return; t.age += dt; const k = 1 - Math.exp(-dt * 6), on = Math.min(t.age, .3) * t.v, c = Math.cos(t.p) * on, was = g.heading;
  g.x += (t.x + Math.sin(t.h) * c - g.x) * k; g.y += (t.y + Math.sin(t.p) * on - g.y) * k; g.z += (t.z + Math.cos(t.h) * c - g.z) * k; g.speed += (t.v - g.speed) * k; turnTo(g, t.h, dt * 6); g.pitch += (t.p - g.pitch) * k; g.turnV += ((g.heading - was) / Math.max(dt, .001) - g.turnV) * Math.min(1, dt * 4);
}

// ----- Each frame -----
let giantBodies = null, giantsNear = false;                 // giantBodies: the pictures of them, once built
function updateGiants(dt, time) {
  const us = company(); let any = false; for (const a of us) if (inVale(a)) any = true;
  if (!any) { if (giantsNear) { giantsNear = false; chase = dreadAt.hush = 0; for (const g of giants) { const h = GIANT[g.name].home(0); Object.assign(g, { x: h[0], y: h[1], z: h[2], state: 'rest', st: 0, prey: null, wary: 0, speed: 0, path: null, sated: 6, to: null }); } bitten.g = null; gulf.hidden = true; watcher.who = null; if (giantBodies) giantBodies.root.visible = false; quietChase(dt); } return; }
  giantsNear = true;
  if (!net.guest && dt > 0) {
    for (const a of us) {                               // how each one swims, measured, so it is the same for friends
      if (a.pvat && Math.hypot(a.x - a.pvat[0], a.z - a.pvat[2]) < 12) { const k = Math.min(1, dt * 4); a.pvx += ((a.x - a.pvat[0]) / dt - a.pvx) * k; a.pvy += (((a.base || 0) - a.pvat[1]) / dt - a.pvy) * k; a.pvz += ((a.z - a.pvat[2]) / dt - a.pvz) * k; } else { a.pvx = a.pvy = a.pvz = 0; a.pvat = [0, 0, 0]; }
      a.pvat[0] = a.x; a.pvat[1] = a.base || 0; a.pvat[2] = a.z; if (a.spared > 0) a.spared -= dt;
    }
    for (const g of giants) thinkGiant(g, dt);
  } else if (net.guest) for (const g of giants) followGiant(g, dt);
  // What the local player feels of it.
  let level = 0, hush = 0; dreadAt.by = null; dreadAt.near = 0; const here = inVale(mine);
  if (here) for (const g of giants) {
    const d = giantGap(g, mine), his = g.prey === mine, s = g.state; if (s !== 'rest' && s !== 'home' && s !== 'settle' && inDeep(mine)) hush = Math.max(hush, 1 - smooth(d, 60, 110));
    const l = !his ? 0 : s === 'notice' ? .12 + .16 * smooth(g.st, 0, GIANT[g.name].notice) : s === 'chase' ? .45 + .55 * (1 - smooth(d, 7, 55)) : s === 'lose' && !g.deny ? .3 : s === 'catch' ? 1 : 0; if (l > level) { level = l; dreadAt.by = g; dreadAt.near = 1 - smooth(d, 6, 60); }
  }
  chase = level > chase ? Math.min(level, chase + dt * .9) : level === 0 ? 0 : Math.max(level, chase - dt * .5);      // it builds; it does not fade, it stops
  dreadAt.hush = clamp(dreadAt.hush + (hush > dreadAt.hush ? .8 : -.12) * dt, 0, 1); if (typeof sealife !== 'undefined') sealife.hush = dreadAt.hush;
  if (typeof updateDeepOne === 'function') updateDeepOne(dt, time);
  if (here) { showGiants(dt, time); swallowed(dt, time); }
  giantVoices(dt); quietChase(dt);
}

// ----- Building them -----
// One skin over a row of joints: joint 0 is the back of the head, the others lie behind it, `gap` metres apart. A second
// mesh on the same bones holds whatever gives light of its own.
const beastSkin = canvasTexture2();                     // blotches and pores, a few pixels wide
function canvasTexture2() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), im = q.createImageData(64, 64);
  aside(4417, () => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const T = Math.PI / 32, b = Math.sin(x * T * 3 + 2 * Math.sin(y * T * 2)) * Math.sin(y * T * 5 + Math.sin(x * T * 4)), v = 196 + b * 26 + (rand() - .5) * 30 - (rand() < .05 ? 46 : 0) - 22 * Math.max(0, Math.sin(x * T * 7 + 3 * Math.sin(y * T * 3)) * Math.sin(y * T * 9 + 2 * Math.sin(x * T * 2))), i = (y * 64 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } });
  q.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
let murkSkin = null;
const beastHide = () => murkSkin ||= deepMaterial({ vertexColors: true, map: beastSkin, side: THREE.DoubleSide, grain: .2 }), beastLamp = () => deepMaterial({ vertexColors: true, glow: 1, grain: 0 });
// A body from cross-sections [z, half width, height above, depth below, y, squareness], smooth between them.
function hulk(rows, seg = 16, sub = 3, bump = null) {
  const fine = [], pos = [], uv = [], idx = [], n = seg + 1; rows = rows.map(r => [r[0], r[1], r[2], r[3], r[4] || 0, r[5] || 2]);
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub; fine.push(rows[i].map((_, j) => { const a = rows[Math.max(0, i - 1)][j], b = rows[i][j], c = rows[i + 1][j], d = rows[Math.min(rows.length - 1, i + 2)][j]; return j ? Math.max(j === 4 ? -99 : .02, .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)) : b + (c - b) * t; })); }
  fine.push(rows[rows.length - 1]);
  for (const [z, w, u, d, y, e] of fine) for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), k = 1 + (bump ? bump(a, z) : 0); pos.push(w * k * Math.sign(c) * Math.abs(c) ** (2 / e), y + (s > 0 ? u : d) * k * Math.sign(s) * Math.abs(s) ** (2 / e), z); uv.push(j / seg * 4, z / 7); }
  for (let i = 0; i < fine.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const [r, flip] of [[0, 0], [fine.length - 1, 1]]) { const c = pos.length / 3, f = fine[r]; pos.push(0, f[4], f[0]); uv.push(0, 0); for (let j = 0; j < seg; j++) { const a = r * n + j; flip ? idx.push(c, a, a + 1) : idx.push(c, a + 1, a); } }
  if (rows[0][0] > rows[rows.length - 1][0]) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const nm = g.attributes.normal; for (let i = 0; i < fine.length; i++) { const a = i * n, b = a + seg, x = nm.getX(a) + nm.getX(b), y = nm.getY(a) + nm.getY(b), z = nm.getZ(a) + nm.getZ(b), l = Math.hypot(x, y, z) || 1; nm.setXYZ(a, x / l, y / l, z / l); nm.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
function beastKit(joints, gap) {
  const root = new THREE.Group(), bones = [], skins = [], lamps = [], faces = []; root.visible = false;
  for (let i = 0; i < joints; i++) { const b = new THREE.Bone(); b.position.z = -i * gap; root.add(b); bones.push(b); }
  const down = (x, y, z) => { const t = clamp(-z / gap, 0, joints - 1), i = Math.floor(t); return [i, Math.min(joints - 1, i + 1), t - i]; }, C = new THREE.Color();
  const kit = {
    root, bones, joints, gap, down, parts: {},
    bone(on, x, y, z) { const b = new THREE.Bone(), up = typeof on === 'number' ? bones[on] : on; root.updateMatrixWorld(true); b.position.copy(up.worldToLocal(V(x, y, z))); up.add(b); bones.push(b); return b; },
    add(geo, color, weigh = down, list = skins) {      // color: a number or f(x, y, z, normal y); weigh: f(x, y, z), a joint number or a bone
      if (!geo.attributes.normal) geo.computeVertexNormals(); const p = geo.attributes.position, nm = geo.attributes.normal, col = [], ids = [], ws = [], one = typeof weigh === 'function' ? null : typeof weigh === 'number' ? weigh : bones.indexOf(weigh);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); C.set(typeof color === 'function' ? color(x, y, z, nm.getY(i)) : color); col.push(C.r, C.g, C.b); const [a, b, t] = one === null ? weigh(x, y, z) : [one, one, 0]; ids.push(a, b, 0, 0); ws.push(1 - t, t, 0, 0); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(ws, 4)); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2)); if (!geo.index) geo.setIndex([...Array(p.count).keys()]); list.push(geo); return kit;
    },
    lamp(geo, color, weigh = down) { return kit.add(geo, color, weigh, lamps); },
    face(geo, color, weigh = down) { return kit.add(geo, color, weigh, faces); },      // seen only when something lights it: teeth under a lure
    done() {
      root.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones), make = (list, mat) => { if (!list.length) return null; const m = new THREE.SkinnedMesh(mergeGeometries(list), mat); m.frustumCulled = false; root.add(m); m.bind(sk); for (const g of list) g.dispose(); return m; };
      kit.skin = make(skins, beastHide()); kit.lamps = make(lamps, beastLamp()); kit.faces = make(faces, beastLamp()); return kit;
    }
  };
  return kit;
}
const put3 = (geo, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => geo.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s)));
const fang = (r, l) => new THREE.ConeGeometry(r, l, 5, 2).translate(0, l / 2, 0);      // stands on its root, point up
// A flat fin, both sides: a row of points along the root and one along the edge.
function finOf(root, edge) { const pos = [], uv = [], idx = []; root.forEach((p, i) => { const e = edge[i]; for (let k = 0; k <= 3; k++) { const t = k / 3; pos.push(p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t, p[2] + (e[2] - p[2]) * t); uv.push(i * .5, t * 2); } if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const blend3 = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1));

// ----- The leviathan -----
// A hundred and twelve metres. Its back is hung with stones and weed from lying so long; the head is a long flat wedge, all
// jaw, with three milky eyes a side and teeth it cannot quite shut its mouth on.
GIANT.leviathan.build = () => aside(9011, () => {
  const K = GIANT.leviathan, k = beastKit(K.joints, K.long / (K.joints - 1)), head = k.bones[0], jaw = k.bone(0, 0, -.7, .6), fins = [-1, 1].map(s => k.bone(4, s * 3, -.8, -17)), P = Math.PI;
  const thick = s => 4.7 * Math.sin(Math.min(1, s * 1.9 + .3) * P / 2) * Math.pow(Math.max(0, 1 - s), .62) + .05, HIDE = 0x3c4a4b, PALE = 0x76807a, STONE = 0x5a594f, WEED = 0x35442c, GUM = 0x4a1412, BONE = 0xb8b394;
  const hide = (x, y, z, ny) => blend3(HIDE, PALE, smooth(-ny, .1, .9) * .8).multiplyScalar(.8 + .25 * Math.sin(z * 1.1 + Math.sin(x * 1.3) * 2));
  const rows = []; for (let i = 0; i <= 30; i++) { const s = i / 30, r = thick(s); rows.push([-s * K.long, r * .93, r * 1.12, r * .85, 0, 2.2]); }
  k.add(hulk(rows, 18, 2, (a, z) => -.045 * Math.max(0, Math.sin(z * 2.6)) * smooth(-Math.sin(a), -.2, .6) + .03 * Math.sin(a * 5 + z)), hide);
  for (let i = 0; i < 74; i++) {                       // stones along the back
    const s = .02 + .8 * i / 74, z = -s * K.long, r = thick(s), side = [0, -.62, .58][i % 3] + between(-.12, .12), size = between(.35, .8) * (1.1 + r * .32) * (i % 3 ? .75 : 1.1); const g = new THREE.DodecahedronGeometry(size, 0); put3(g, Math.sin(side) * r * .9, Math.cos(side) * r * 1.06, z, between(0, 3), between(0, 3), between(0, 3), [between(.8, 1.2), between(.7, 1.5), between(1, 1.7)]);
    k.add(g, (x, y, z, ny) => blend3(STONE, WEED, ny * .9 + .1 * Math.sin(x * 9)));
  }
  for (let i = 0; i < 40; i++) { const s = .03 + .8 * rand(), r = thick(s), side = between(-1, 1), h = between(1.2, 3.4), a = [Math.sin(side) * r, Math.cos(side) * r * 1.1, -s * K.long]; k.add(finOf([[a[0] - .16, a[1], a[2]], [a[0] + .16, a[1], a[2]]], [[a[0] * 1.2 - .04, a[1] + h * .5, a[2] - h * .8], [a[0] * 1.2 + .04, a[1] + h * .5, a[2] - h * .8]]), WEED); }
  const crest = [[], []]; for (let i = 0; i <= 44; i++) { const s = .5 + .5 * i / 44, r = thick(s), z = -s * K.long, h = (.5 + 3.4 * Math.sin(Math.min(1, (s - .5) * 2.2) * P / 2)) * between(.45, 1.1); crest[0].push([0, r, z]); crest[1].push([r * .22 + h * .4 * Math.sin(z * .13), r + h, z - 1.4 - h * .5]); } k.add(finOf(...crest), (x, y, z) => blend3(HIDE, 0x1c2526, .5 + .5 * Math.sin(z * 2)));
  const keel = [[], []]; for (let i = 0; i <= 18; i++) { const s = .8 + .2 * i / 18, r = thick(s), z = -s * K.long; keel[0].push([0, -r * .8, z]); keel[1].push([0, -r - 4 * Math.sin(i / 18 * P * .8) * (i % 2 ? 1 : .8), z - 1.5]); } k.add(finOf(...keel), 0x222c2d);
  fins.forEach((b, i) => { const s = i ? 1 : -1, a = [], e = []; for (let j = 0; j <= 7; j++) { const t = j / 7; a.push([s * 3, -.8, -14.5 - t * 5]); e.push([s * (3 + 13 * Math.pow(1 - t, .7) * (j % 2 ? .9 : 1)), -2.5 - t, -17 - t * 9 - (1 - t) * 6]); } k.add(finOf(a, e), (x, y, z) => blend3(PALE, 0x2a3435, .4 + smooth(Math.abs(x), 3, 12)), b); });
  // Head: skull, jaw, what is inside them.
  const skull = hulk([[-2, 2.7, 3.0, 2.2], [1, 3.5, 3.0, .9, 0, 2.6], [4, 3.7, 2.4, .55, 0, 2.8], [7.5, 3.0, 1.6, .5, 0, 2.8], [10.5, 2.3, 1.15, .45, 0, 2.6], [12.6, 1.35, .8, .4, 0, 2.3], [13.5, .3, .3, .25]], 18, 3, (a, z) => .06 * Math.max(0, Math.sin(a)) * Math.sin(z * 1.7) + .025 * Math.sin(a * 7 + z * 2));
  k.add(skull, (x, y, z, ny) => ny < -.55 && z > 1.5 ? new THREE.Color(GUM) : hide(x, y, z, ny * .6).multiplyScalar(1.05), 0);
  k.add(hulk([[-.5, 2.6, .3, 2.0, -1], [2.5, 3.1, .2, 1.8, -1, 2.6], [6, 2.9, .15, 1.45, -1, 2.7], [9.5, 2.1, .15, 1.05, -.95, 2.6], [12, 1.1, .15, .65, -.9, 2.3], [12.8, .2, .1, .2, -.85]], 16, 3), (x, y, z, ny) => ny > .5 ? new THREE.Color(GUM) : hide(x, y, z, ny), jaw);
  k.add(hulk([[0, 1.5, .5, .3, -.6], [4, 1.5, .5, .3, -.7], [8, .9, .3, .2, -.75], [9.6, .2, .1, .1, -.7]], 10, 2), (x, y, z) => blend3(0x5a1a18, 0x2a0808, 1 - smooth(z, 0, 6)), jaw);
  const lip = z => (z < 4 ? 3.5 : 3.5 - 2.3 * Math.pow((z - 4) / 9, 1.35)) * .9;
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const z = 1.4 + i * .49 + between(-.1, .1), long = (i % 4 === 0 ? 1.9 : i % 2 ? .75 : 1.2) * between(.75, 1.2); k.add(put3(fang(.17 + long * .05, long), s * lip(z), -.25, z, P - .25, 0, s * .12), (x, y) => blend3(BONE, 0x5a4a38, smooth(y, -1.4, 0)), 0); if (i % 4 !== 1) k.add(put3(fang(.16 + long * .05, long * .9), s * lip(z + .3) * .86, -1.05, z + .3, -.18, 0, s * -.12), (x, y) => blend3(BONE, 0x5a4a38, smooth(-y, -.2, 1)), jaw); }
  for (const s of [-1, 1]) { for (const [z, y, r] of [[4.4, 1.55, .52], [6.3, 1.25, .34], [2.4, 1.9, .3]]) { const w = z < 5 ? 3.25 : 2.95; k.add(put3(new THREE.SphereGeometry(r * 1.5, 8, 6), s * (w - .12), y, z), 0x141a1a, 0); k.lamp(put3(new THREE.SphereGeometry(r, 8, 6), s * (w + r * .55), y, z), 0xcfe6cc, 0); }
    for (let i = 0; i < 6; i++) k.lamp(put3(new THREE.BoxGeometry(.1, 1.9 - i * .14, .14), s * (2.75 + i * .16), -.3, -4 - i * 1.5, .5, s * .1, s * -.25), 0x1d4a44); }
  Object.assign(k.parts, { jaw, fins }); return k.done();
});

// ----- The anglerfish -----
// All you see at first is a small blue light, the very colour of a friend's spell. It hangs before a mouth you could stand in.
GIANT.angler.build = () => aside(9012, () => {
  const K = GIANT.angler, k = beastKit(K.joints, K.long / (K.joints - 1)), jaw = k.bone(0, 0, -1, 0), P = Math.PI, SKIN = 0x43372f, DARK = 0x231b18, GUM = 0x47191a, TOOTH = 0xaab8ae;
  const skin = (x, y, z, ny) => blend3(SKIN, DARK, .5 + .5 * Math.sin(x * 2.3 + Math.sin(z * 1.9)) * Math.sin(y * 2.1 + z)).multiplyScalar(ny < -.3 ? .75 : 1), warts = (a, z) => .035 * Math.sin(a * 9 + z * 4) * Math.sin(z * 5 + a * 3) + .05 * Math.max(0, Math.sin(z * 1.6 + 1)) * Math.max(0, Math.sin(a));
  k.add(hulk([[-9.8, .1, .35, .3], [-8.4, .45, .75, .7], [-6.2, 1.2, 1.7, 1.6], [-3.8, 2.2, 2.7, 2.6], [-1.2, 2.9, 3.3, 3.1], [1, 2.9, 3.2, 1.5, 0, 2.3], [2.8, 2.4, 2.5, .8, 0, 2.4], [4, 1.7, 1.6, .5, 0, 2.2], [4.9, .4, .5, .3]], 20, 3, warts), (x, y, z, ny) => ny < -.5 && z > 1 ? new THREE.Color(GUM) : skin(x, y, z, ny));
  k.add(hulk([[-1.2, 2.5, .25, 2.2, -1.1], [1.5, 3, .2, 2.1, -1.1, 2.4], [4, 2.8, .25, 1.6, -.95, 2.6], [5.8, 1.9, .35, 1, -.6, 2.4], [6.7, .3, .3, .3, -.3]], 18, 3, warts), (x, y, z, ny) => ny > .5 ? new THREE.Color(GUM) : skin(x, y, z, ny), jaw);
  const rim = (z, end, w) => w * Math.sqrt(Math.max(.02, 1 - Math.pow(Math.max(0, z - 1.4) / (end - 1.4), 2)));      // needles, no two alike, too long for the mouth
  for (const list of ['add', 'face']) aside(77, () => { for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const z = .9 + i * .27 + between(-.06, .06), l = between(.5, 1.1) * (i % 3 ? 1 : 1.9), y = between(-.1, .1), dull = list === 'face' ? .5 : 1; k[list](put3(fang(.1 + l * .035, l), s * rim(z, 5, 2.45), -.35 + y, z, P - .28 - .02 * i, 0, s * .1), (x, y) => blend3(TOOTH, 0x4a3c34, smooth(y, -.9, 0)).multiplyScalar(dull), 0); const Z = z * 1.36; k[list](put3(fang(.11 + l * .04, l * 1.25), s * rim(Z, 6.7, 2.75), -.75 + .05 * i * .5 + y, Z, -.2 - .015 * i, 0, s * -.14), (x, y) => blend3(TOOTH, 0x4a3c34, 1 - smooth(y, -.9, .3)).multiplyScalar(dull), jaw); } });
  k.face(hulk([[1.1, 3, 3.3, 1.1, 0, 2.3], [2.8, 2.52, 2.62, .6, 0, 2.4], [4, 1.82, 1.72, .3, 0, 2.2], [4.98, .45, .55, .2]], 20, 3, warts), (x, y, z) => skin(x, y, z, 0).multiplyScalar(.35 * smooth(z, 1.2, 4.4) * smooth(y, -.4, 1.6)), 0);      // its own light on its brow
  for (const s of [-1, 1]) { k.add(put3(new THREE.SphereGeometry(.42, 8, 6), s * 2.2, 1.55, 2.4), DARK, 0); k.face(put3(new THREE.SphereGeometry(.26, 8, 6), s * 2.5, 1.62, 2.62), 0xb8c8c0, 0); }
  const fins = [-1, 1].map(s => k.bone(2, s * 2.3, -.8, -3.2)); fins.forEach((b, i) => { const s = i ? 1 : -1, a = [], e = []; for (let j = 0; j <= 6; j++) { a.push([s * 2.2, -1.3 + j * .22, -3.2]); e.push([s * (4.4 + Math.sin(j * .55) * .6), -2.4 + j * .62, -5 - (j % 2) * .5]); } k.add(finOf(a, e), (x) => blend3(SKIN, DARK, smooth(Math.abs(x), 2.4, 4.4)), b); });
  { const a = [], e = []; for (let j = 0; j <= 8; j++) { a.push([0, -.35 + j * .09, -9.4]); e.push([0, -2 + j * .5, -12.4 - Math.sin(j / 8 * P) * .8 - (j % 2) * .5]); } k.add(finOf(a, e), DARK); const c = [], d = []; for (let j = 0; j <= 10; j++) { const z = -2 - j * .62, h = 3.2 * (1 - j / 11); c.push([0, h * .9, z]); d.push([0, h + 1.1 * (j % 2 ? 1 : .45), z - .9]); } k.add(finOf(c, d), DARK); }
  const rod = [k.bone(0, 0, 3.1, 1.2)]; rod.push(k.bone(rod[0], 0, 5.1, 2.4)); rod.push(k.bone(rod[1], 0, 6.1, 4.6)); rod.push(k.bone(rod[2], 0, 5.7, 7.2)); const zs = [1.2, 2.4, 4.6, 7.2], iR = rod.map(b => k.bones.indexOf(b));
  k.add(stalk([[0, 2.9, 1], [0, 5.1, 2.4], [0, 6.1, 4.6], [0, 5.7, 7.2]], [.22, .13, .09, .07], 6, 18), DARK, (x, y, z) => { let i = 0; while (i < 2 && z > zs[i + 1]) i++; return [iR[i], iR[i + 1], smooth(z, zs[i], zs[i + 1])]; });
  k.lamp(put3(new THREE.SphereGeometry(.24, 10, 8), 0, 5.55, 7.3), 0xe8f7ff, rod[3]); for (let i = 0; i < 4; i++) k.lamp(put3(fang(.045, between(.5, 1)), .12 * Math.cos(i * 1.6), 5.45, 7.3 + .12 * Math.sin(i * 1.6), P + between(-.4, .4), 0, between(-.4, .4)), 0x5fa8c8, rod[3]);
  Object.assign(k.parts, { jaw, fins, rod }); k.done(); k.halo = haloOf(0x9fdcff); k.root.add(k.halo); return k;
});
const haloMap = () => haloMap.t ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), g = q.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.2, 'rgba(255,255,255,.32)'); g.addColorStop(.55, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const haloOf = color => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.frustumCulled = false; return s; };
GIANT.angler.shine = g => g.lure ?? 1;
GIANT.angler.pose = (g, k, dt, time) => {
  const s = g.state, want = s === 'notice' ? g.st < .12 ? 1 : 0 : s === 'chase' ? g.st < .12 ? 0 : .8 + .3 * Math.sin(time * 31) * Math.sin(time * 7) : s === 'catch' ? g.st < .5 ? 1.3 : 0 : s === 'lose' ? .12 : 1; g.lure = (g.lure ?? 1) + (want - (g.lure ?? 1)) * Math.min(1, dt * (want < .1 ? 30 : 12)); g.lit = (g.lit || 0) + ((s === 'chase' || s === 'catch' ? 1 : 0) - (g.lit || 0)) * Math.min(1, dt * 9);
  k.faces.material.glow.value.setScalar(g.lure * g.lit * .8); const t = time * .9; k.parts.rod.forEach((b, i) => { b.rotation.set(.1 * Math.sin(t - i * .7) + (s === 'chase' ? -.12 : 0), 0, .09 * Math.sin(t * .7 - i * .8 + 1)); });
  k.parts.rod[3].getWorldPosition(k.halo.position); k.root.worldToLocal(k.halo.position); k.halo.scale.setScalar(5.2 * (.9 + .1 * Math.sin(time * 2.1))); k.halo.material.opacity = Math.min(1, g.lure) * .75 * Math.exp(-(g.away || 0) / 46);
};

// ----- The mosasaur -----
// Eighteen metres of hunger, built for speed: a lizard's head, four paddles, a tail with its fluke turned down.
GIANT.mosasaur.build = () => aside(9013, () => {
  const K = GIANT.mosasaur, k = beastKit(K.joints, K.long / (K.joints - 1)), jaw = k.bone(0, 0, -.35, .1), P = Math.PI, BACK = 0x2d3d48, SIDE = 0x4b5c62, PALE = 0x9aa39a, GUM = 0x5a2422;
  const skin = (x, y, z, ny) => blend3(ny > .1 ? BACK : SIDE, PALE, smooth(-ny, .15, .8)).multiplyScalar(.82 + .22 * smooth(Math.sin(z * 1.5 + 1.1 * Math.sin(y * 2 + x)), -.2, .5));
  k.add(hulk([[-13.7, .06, .12, .12], [-12.4, .2, .4, .42], [-10.4, .42, .74, .72], [-8, .8, 1.02, 1], [-5.4, 1.35, 1.35, 1.4], [-3, 1.62, 1.5, 1.6], [-1, 1.28, 1.2, 1.2], [.2, 1.02, 1, .62], [1.3, .98, .86, .2, 0, 2.5], [2.6, .72, .58, .16, 0, 2.6], [3.8, .44, .38, .14, 0, 2.4], [4.5, .14, .16, .1]], 18, 3), (x, y, z, ny) => ny < -.7 && z > .6 ? new THREE.Color(GUM) : skin(x, y, z, ny));
  k.add(hulk([[-.4, .95, .1, .55, -.3], [1.2, .92, .08, .5, -.26, 2.5], [2.6, .66, .08, .38, -.22, 2.6], [3.8, .38, .08, .26, -.2, 2.4], [4.35, .1, .06, .1, -.18]], 14, 3), (x, y, z, ny) => ny > .5 ? new THREE.Color(GUM) : skin(x, y, z, ny), jaw);
  const lip = z => 1.0 - .66 * Math.pow(clamp(z / 4.4, 0, 1), 1.25); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const z = .6 + i * .26, l = between(.24, .4); k.add(put3(fang(.07, l), s * lip(z) * .86, -.1, z, P - .3, 0, s * .1), 0xcfc8ae, 0); k.add(put3(fang(.065, l * .9), s * lip(z + .13) * .78, -.24, z + .1, -.3, 0, s * -.08), 0xcfc8ae, jaw); }
  for (const s of [-1, 1]) { k.add(put3(new THREE.SphereGeometry(.24, 8, 6), s * .82, .52, 1.15), 0x15191a, 0); k.lamp(put3(new THREE.SphereGeometry(.12, 7, 5), s * .97, .56, 1.24), 0xc98d2e, 0); }
  const pad = (on, s, x, y, z, l) => { const b = k.bone(on, s * x, y, z), a = [], e = []; for (let j = 0; j <= 6; j++) { const t = j / 6; a.push([s * x * .8, y, z + .55 - t * 1.1]); e.push([s * (x + l * (1 - .5 * t * t)), y - .35, z - .5 - t * l * .62 - Math.sin(t * P) * .3]); } k.add(finOf(a, e), (X) => blend3(SIDE, BACK, smooth(Math.abs(X), x, x + l)), b); return b; };
  const fins = [pad(1, -1, 1.3, -.7, -1.7, 2.6), pad(1, 1, 1.3, -.7, -1.7, 2.6), pad(4, -1, 1, -.6, -6, 1.8), pad(4, 1, 1, -.6, -6, 1.8)];
  { const a = [], e = []; for (let j = 0; j <= 12; j++) { const z = -9 - j * .4; a.push([0, .7 - j * .05, z]); e.push([0, .8 + 1.15 * Math.sin(j / 12 * P) * (j < 9 ? 1 : .8), z - .5]); } k.add(finOf(a, e), BACK); const c = [], d = []; for (let j = 0; j <= 7; j++) { const t = j / 7; c.push([0, -.4 + t * .3, -10.8 - t * 2.9]); d.push([0, -1 - 1.8 * Math.sin(t * P * .62), -11.6 - t * 3.3]); } k.add(finOf(c, d), BACK); }
  Object.assign(k.parts, { jaw, fins }); return k.done();
});
GIANT.mosasaur.shine = (g, time) => (g.state === 'chase' ? 1.1 : .55) * ((time * .37) % 4 < .1 ? .1 : 1);
GIANT.mosasaur.fins = (g, k, time, go) => k.parts.fins.forEach((f, i) => { const s = i % 2 ? 1 : -1, b = g.beat * .5 + (i > 1 ? 1.6 : 0); f.rotation.z = s * (-.35 - g.turnV * s * .5 + .4 * Math.sin(b)); f.rotation.x = .35 * Math.cos(b); f.rotation.y = s * .35 * go; });

// ----- The squid -----
// The arms come first. Eight, and two more that are longer than the rest of it together; behind them one eye as wide as a cartwheel each side.
const ARM = 7;                                         // joints in an arm
GIANT.squid.build = () => aside(9014, () => {
  const K = GIANT.squid, k = beastKit(K.joints, K.long / (K.joints - 1)), P = Math.PI, RED = 0x6a2a22, DARK = 0x35130f, PALE = 0xb79a84, skin = (x, y, z, ny) => blend3(RED, DARK, .5 + .5 * Math.sin(z * 2.2 + Math.sin(x * 3) + y)).lerp(new THREE.Color(PALE), smooth(-ny, .3, 1) * .4);
  k.add(hulk([[-9.6, .1, .1, .1], [-8.4, .55, .5, .5], [-6.4, 1.15, 1.1, 1.1], [-4, 1.6, 1.5, 1.5], [-2, 1.7, 1.6, 1.6], [-1.2, 1.35, 1.3, 1.3], [-.3, 1.3, 1.25, 1.25], [.8, 1.15, 1.1, 1.1], [1.4, .5, .5, .5]], 18, 3), skin);
  for (const s of [-1, 1]) { const a = [], e = []; for (let j = 0; j <= 8; j++) { const t = j / 8, z = -4.6 - t * 5; a.push([s * .9 * (1 - t * .85), .3, z]); e.push([s * (.9 + 2.5 * Math.sin(t * P * .92 + .12)), .2, z - .5]); } k.add(finOf(a, e), DARK); k.add(put3(new THREE.SphereGeometry(.78, 14, 10), s * 1.05, .1, -.35), 0x1a1210, 0); k.lamp(put3(new THREE.SphereGeometry(.62, 14, 10), s * 1.3, .1, -.3), (x, y, z) => { const d = Math.hypot(y - .1, z + .3); return new THREE.Color(d < .3 ? 0x020202 : 0xc9b27a).multiplyScalar(d < .3 ? 1 : 1 - d * .75); }, 0); }
  for (const s of [1, -1]) k.add(put3(new THREE.ConeGeometry(.34, 1.05, 8, 3).scale(1, 1, .6).translate(0, .5, 0), 0, s * .2, 1.25, P / 2 + s * .32, 0, 0), (x, y, z) => blend3(0x0c0907, 0x6d5a3c, smooth(z, 1.6, 2.3)), 0);      // the beak
  const arms = []; for (let i = 0; i < 10; i++) {
    const long = i > 7, a = (long ? (i - 8) * P + .0 : i / 8 * P * 2 + P / 8), L = long ? 19 : between(10.5, 12.5), x = Math.cos(a) * (long ? .5 : .72), y = Math.sin(a) * (long ? .5 : .72), bones = [], step = L / ARM; for (let j = 0; j < ARM; j++) bones.push(k.bone(j ? bones[j - 1] : 0, x, y, 1 + j * step));
    const first = k.bones.indexOf(bones[0]), weigh = (X, Y, z) => { const t = clamp((z - 1) / step - .5, 0, ARM - 1), q = Math.floor(t); return [first + q, first + Math.min(ARM - 1, q + 1), t - q]; }, thick = long ? [.2, .17, .15, .14, .13, .13, .42, .3, .03] : [.44, .4, .34, .27, .19, .1, .02];
    k.add(stalk([[x, y, .7], [x, y, 1 + L * .33], [x, y, 1 + L * .66], [x, y, 1 + L]], thick, 9, 26), (X, Y, z) => blend3(RED, DARK, .5 + .5 * Math.sin(z * 2.6 + i)).lerp(new THREE.Color(PALE), smooth(-(X - x) * Math.cos(a) - (Y - y) * Math.sin(a), .05, .3) * .7), weigh);
    for (let j = 0; j < (long ? 9 : 17); j++) { const t = long ? .74 + j * .024 : .06 + j * .052, r = long ? .3 : .42 * (1 - t), z = 1 + L * t; k.add(put3(new THREE.TorusGeometry(r * .42, r * .16, 4, 7), x - Math.cos(a) * r * .95, y - Math.sin(a) * r * .95, z, 0, 0, 0).applyMatrix4(new THREE.Matrix4()), PALE, weigh); }
    arms.push({ bones, a, long });
  }
  k.parts.arms = arms; return k.done();
});
GIANT.squid.shine = g => g.state === 'rest' ? .28 : .75;
GIANT.squid.pose = (g, k, dt, time) => {
  const s = g.state, d = g.prey ? giantGap(g, g.prey) : 99, reach = s === 'chase' ? 1 : s === 'notice' ? .35 : 0, wrap = s === 'catch' ? smooth(g.st, .02, .5) : s === 'chase' ? .25 * (1 - smooth(d, 9, 18)) : 0; g.reach = (g.reach || 0) + (reach - (g.reach || 0)) * Math.min(1, dt * 2.5); g.wrap = (g.wrap || 0) + (wrap - (g.wrap || 0)) * Math.min(1, dt * 7);
  const go = smooth(g.speed, .5, 4); for (const [i, m] of k.parts.arms.entries()) { const c = Math.cos(m.a), n = Math.sin(m.a), open = (m.long ? .1 : .3) * (1 - .6 * g.reach) + .55 * g.wrap * (m.long ? .5 : 1); m.bones.forEach((b, j) => { const w = time * (.7 + g.reach * .9) - j * .75 + i * 1.7, idle = (1 - g.reach * .55) * (.16 + j * .035), out = j ? -.1 * (1 - g.reach) - g.wrap * (j > 1 ? .62 : .1) : open; const side = Math.sin(w) * idle, bend = out + Math.cos(w * .83) * idle * .8 - (j ? .05 * go : 0); b.rotation.set(-bend * n + side * c, bend * c + side * n, 0); }); }
};
GIANT.squid.grab = t => { const b = bitten.g, B = giantBodies?.kits.squid?.bones[0]; if (!B) return; B.updateWorldMatrix(true, false); B.localToWorld(camera.position.set(Math.sin(t * 2) * .3, .2, 7.4 - 3.4 * smooth(t, .3, 1.5))); const at = B.localToWorld(V(0, 0, -1)); camera.lookAt(at); camera.rotateZ(Math.sin(t * 2.4) * .7 * smooth(t, .2, 1.6)); shake = Math.max(shake, .7); };

// ----- Where every joint is -----
const jointAt = V(0, 0, 0), jointTo = V(0, 0, 0), jointUp = V(0, 0, 0), jointSide = V(0, 0, 0), jointM = new THREE.Matrix4(), jointQ = new THREE.Quaternion();
function straightBehind(g) { const K = GIANT[g.name], n = Math.ceil(K.long / .8) + 8, c = Math.cos(g.pitch); g.path = []; for (let i = n; i >= 0; i--) { const x = g.x - Math.sin(g.heading) * c * i * .8, z = g.z - Math.cos(g.heading) * c * i * .8; g.path.push([x, Math.max(valeFloor(x, z) + K.clear * .6, g.y - Math.sin(g.pitch) * i * .8), z]); } }
function followPath(g) {                                // the head draws a line through the water; the rest of it lies along that line
  const K = GIANT[g.name], most = Math.ceil(K.long / .8) + 24; let p = g.path;
  if (g === leviathan && g.state === 'rest') { if (g.lain !== p || !p) g.lain = g.path = RIDGE.map(q => q.slice()); }
  else { const l = p && p[p.length - 1], far = l ? Math.hypot(g.x - l[0], g.y - l[1], g.z - l[2]) : 99; if (far > 14) straightBehind(g); else if (far > .8) p.push([g.x, g.y, g.z]); }
  p = g.path; while (p.length > most) p.shift();
  const n = K.joints, gap = K.long / (n - 1), s = g.spots ||= new Float32Array(n * 3); let i = p.length - 1, x = g.x, y = g.y, z = g.z, left = 0; s[0] = x; s[1] = y; s[2] = z;
  for (let j = 1; j < n; j++) {
    left = gap; while (left > 0) { if (i < 0) { const u = j * 3, dx = s[u - 3] - (s[u - 6] ?? s[u - 3] + .01), dy = s[u - 2] - (s[u - 5] ?? s[u - 2]), dz = s[u - 1] - (s[u - 4] ?? s[u - 1]), l = Math.hypot(dx, dy, dz) || 1; x += dx / l * left; y += dy / l * left; z += dz / l * left; break; } const q = p[i], d = Math.hypot(q[0] - x, q[1] - y, q[2] - z); if (d <= left) { left -= d; x = q[0]; y = q[1]; z = q[2]; i--; } else { const f = left / d; x += (q[0] - x) * f; y += (q[1] - y) * f; z += (q[2] - z) * f; left = 0; } }
    s[j * 3] = x; s[j * 3 + 1] = y; s[j * 3 + 2] = z;
  }
}
function poseGiant(g, k, dt, time) {
  const K = GIANT[g.name], n = K.joints, s = g.spots, W = K.wave || [1.7, 34, .35], go = smooth(g.speed, .4, 5), num2 = Math.PI * 2 / W[1]; g.beat = (g.beat || 0) + dt * (g.speed * num2 * 1.45 + .25);
  k.root.position.set(s[0], s[1], s[2]);
  for (let j = 0; j < n; j++) {
    const u = j * 3, a = Math.max(0, j - 1) * 3, b = Math.min(n - 1, j + 1) * 3, part = j / (n - 1), amp = W[0] * (.12 + .88 * part) * (.12 + .88 * go) * (g === leviathan && !go ? 0 : 1), ph = j * K.long / (n - 1) * num2 - g.beat;
    jointTo.set(s[a] - s[b], s[a + 1] - s[b + 1], s[a + 2] - s[b + 2]).normalize(); jointSide.set(jointTo.z, 0, -jointTo.x).normalize();
    jointAt.set(s[u] - s[0], s[u + 1] - s[1], s[u + 2] - s[2]).addScaledVector(jointSide, amp * Math.sin(ph)); jointAt.y += amp * W[2] * Math.cos(ph * .8 + 1);
    jointTo.addScaledVector(jointSide, -amp * num2 * Math.cos(ph)).normalize(); jointUp.set(0, 1, 0).addScaledVector(jointSide, clamp(g.turnV, -1, 1) * .7 * (1 - part * .6)); jointUp.addScaledVector(jointTo, -jointUp.dot(jointTo)).normalize(); jointSide.crossVectors(jointUp, jointTo);
    k.bones[j].position.copy(jointAt); k.bones[j].quaternion.setFromRotationMatrix(jointM.makeBasis(jointSide, jointUp, jointTo));
    if (g === leviathan && g.state === 'rest') k.bones[j].scale.setScalar(1 + .012 * Math.sin(time * .5 - j * .25));
  }
  const d = g.prey ? giantGap(g, g.prey) : 99, c = g.state === 'catch' ? g.st < .45 ? 1.1 : g.st < .78 ? .02 : g.st < 1 ? .5 : .0 : g.state === 'chase' ? .16 + .1 * Math.sin(time * 1.7) + .75 * (1 - smooth(d, K.bite * .9, K.bite * 2.4)) : g.state === 'notice' ? .1 : g.state === 'rest' ? 0 : .1 + .05 * Math.sin(time * .9);
  g.gape = (g.gape || 0) + (c - (g.gape || 0)) * Math.min(1, dt * (g.state === 'catch' && g.st > .4 ? 13 : 3.5)); if (k.parts.jaw) k.parts.jaw.rotation.x = g.gape;
  g.look = clamp((g.look || 0) + (g.state === 'rest' && !K.awake ? -.5 : .45) * dt, 0, 1); if (k.lamps) { const b = (time * .31 + g.i) % 5 < .12 ? .1 : 1; k.lamps.material.glow.value.setScalar(K.shine ? K.shine(g, time) : g.look * b); }
  if (K.fins) K.fins(g, k, time, go); else k.parts.fins?.forEach((f, i) => { const side = i ? 1 : -1; f.rotation.z = side * (-.2 + .35 * Math.sin(time * 1.1 + i * .3) * (.3 + go)); f.rotation.x = .2 * Math.cos(time * 1.1); });
  if (K.pose) K.pose(g, k, dt, time);
}

// ----- Silt, thrown up where something vast moves -----
const SILT = 260;
function makeSilt() { const g = new THREE.BufferGeometry(), at = new Float32Array(SILT * 3).fill(-999); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x20302e, size: .34, transparent: true, opacity: .5, depthWrite: false })); m.frustumCulled = false; return { m, at, v: new Float32Array(SILT * 3), life: new Float32Array(SILT), next: 0, on: 0 }; }
function puff(x, y, z, wide, force) { const s = giantBodies.silt, i = s.next; s.next = (i + 1) % SILT; s.at[i * 3] = x + (Math.random() - .5) * wide; s.at[i * 3 + 1] = y; s.at[i * 3 + 2] = z + (Math.random() - .5) * wide; s.v[i * 3] = (Math.random() - .5) * force; s.v[i * 3 + 1] = Math.random() * force * .6; s.v[i * 3 + 2] = (Math.random() - .5) * force; s.life[i] = 5 + Math.random() * 5; s.on = 11; }
function driftSilt(dt) { const s = giantBodies.silt; s.m.visible = s.on > 0; if (!(s.on > 0)) return; s.on -= dt; for (let i = 0; i < SILT; i++) if (s.life[i] > 0) { s.life[i] -= dt; const f = Math.exp(-dt * .7); for (let k = 0; k < 3; k++) { s.v[i * 3 + k] *= f; s.at[i * 3 + k] += s.v[i * 3 + k] * dt; } s.at[i * 3 + 1] -= .05 * dt; if (s.life[i] <= 0) s.at[i * 3 + 1] = -999; } s.m.geometry.attributes.position.needsUpdate = true; }

const underNow = () => !!deep.under;
function showGiants(dt, time) {
  const under = underNow(); if (!giantBodies) { if (!under) return; const root = new THREE.Group(); scene.add(root); giantBodies = { root, silt: makeSilt(), kits: {} }; root.add(giantBodies.silt.m); }
  giantBodies.root.visible = under || !!giantBodies.above; if (!under) return;
  const next = giants.find(g => !giantBodies.kits[g.name] && GIANT[g.name].build); if (next) { const k = giantBodies.kits[next.name] = GIANT[next.name].build(); giantBodies.root.add(k.root); }      // one a frame
  const e = camera.position;
  for (const g of giants) {
    const k = giantBodies.kits[g.name]; if (!k) continue; followPath(g); let d = Infinity; const s = g.spots; for (let j = 0; j < s.length; j += 6) d = Math.min(d, Math.hypot(s[j] - e.x, s[j + 1] - e.y, s[j + 2] - e.z));
    g.away = d; k.root.visible = d < (GIANT[g.name].seen || 120); if (!k.root.visible) continue; poseGiant(g, k, dt, time);
    if (g === leviathan && (g.state === 'notice' && g.st > 1.2 || g.state === 'settle' || g.speed > 1) && dt > 0) for (let q = 0; q < (g.state === 'notice' ? 3 : 1); q++) { const j = Math.floor(Math.random() * GIANT.leviathan.joints) * 3, bed = valeFloor(s[j], s[j + 2]); if (s[j + 1] - bed < 7) puff(s[j], bed + .4, s[j + 2], 7, 2.4); }
  }
  driftSilt(dt);
}

// ----- Caught -----
// About two seconds, through your own eyes; then the beach.
const gulf = document.createElement('div'); gulf.hidden = true; gulf.style.cssText = 'position:fixed;inset:0;z-index:2;pointer-events:none;background:#000'; document.body.append(gulf);      // black, laid over everything
const bitten = { g: null, t: 0, out: V(0, 0, 0) };
// Back on the shore (WATER's wakeOnBeach), flat on your back until you come to.
function spatOut() { wakeOnBeach(); player.visible = true; if (!mine.safe) Object.assign(mine, { hp: 0, guard: false, slain: 3.4, laid: 1, down: 3.4, downFor: 3.4 }); }
const TAKEN = { leviathan: ['Swallowed', 'It hears every stroke. Put out your light and hide in the rock'], angler: ['Not a lantern', 'Nothing friendly shines down there'], mosasaur: ['Taken', 'It sees what moves. Keep still, or keep to the coral'], squid: ['Dragged under', 'It does not follow far from its hole'] };
function swallowed(dt, time) {
  const g = giants.find(a => a.state === 'catch' && a.prey === mine); if (g && !bitten.g && !(mine.down > 0) && !bitten.done) { bitten.g = g; bitten.t = 0; bitten.out.copy(camera.position); if (seat) standUp(); shake = 1.6; bitten.done = true; }
  if (!g && !bitten.g) bitten.done = false; const b = bitten.g; if (!b) { if (bitten.fade > 0) { bitten.fade -= dt; gulf.style.opacity = clamp(bitten.fade, 0, 1); gulf.hidden = bitten.fade <= 0; } return; }
  const t = bitten.t += dt, K = GIANT[b.name], ey = V(mine.x, (mine.base || 0) + .4, mine.z), f = [Math.sin(b.heading) * Math.cos(b.pitch), Math.sin(b.pitch), Math.cos(b.heading) * Math.cos(b.pitch)], h = K.mouth || 6;
  // It has you: you go where its mouth goes, and that is down.
  const mouth = V(b.x + f[0] * h, b.y + f[1] * h, b.z + f[2] * h), k = Math.min(1, dt * (t < .15 ? 3 : 13)); mine.x += (mouth.x - mine.x) * k; mine.z += (mouth.z - mine.z) * k; mine.base += (mouth.y - mine.base) * k; mine.speed = 0; mine.move = null; mine.vy = 0; player.visible = false;
  // First you see it come; then you are inside, looking out, and the light between the teeth closes.
  camera.position.lerp(ey, smooth(t, 0, .1)); const at = V(b.x, b.y + (K.gulp || 0), b.z); const skullBone = giantBodies?.kits[b.name]?.bones[0], maw = K.low ?? .85, gape = b.gape || 0; if (t <= .36 && !K.grab && skullBone) { skullBone.updateWorldMatrix(true, false); const z = h * (3 - 2.6 * t); ey.copy(skullBone.localToWorld(V(0, -maw - .42 * z * Math.sin(Math.min(1.1, gape)), z))); camera.position.lerp(ey, smooth(t, 0, .12)); skullBone.localToWorld(at.set(0, -maw - .8 * gape, -h)); }
  if (t > .36 && !K.grab && skullBone) { skullBone.updateWorldMatrix(true, false); skullBone.localToWorld(camera.position.set(0, -(K.low ?? .85) - (K.wide ?? 1.75) * (b.gape || 0), K.inside ?? 4.6)); skullBone.localToWorld(at.set(0, -4 - 9 * (b.gape || 0), 40)); }
  camera.up.set(0, 1, 0); camera.lookAt(at); camera.rotateZ(Math.sin(t * 5) * .22 * smooth(t, .4, .9)); shake = Math.max(shake, t < 1.5 ? .9 : .2);
  if (K.grab) K.grab(t); gulf.hidden = false; gulf.style.opacity = K.grab ? smooth(t, 1, 1.9) : Math.max(t > .3 && t < .4 ? 1 : 0, t > .64 && t < .84 ? 1 : 0, smooth(t, 1.06, 1.14)).toFixed(2);
  if (t > 2) { bitten.g = null; bitten.fade = 1.6; scare.red = .5; banner(...(TAKEN[b.name] || TAKEN.leviathan)); spatOut(); }
}

// ----- What you hear of them: the clips the game has already, played very slowly -----
const deepCry = (g, name, loud, reach, rate, dull = .5) => playFrom(name, g.x, g.z, loud, reach, { rate: rate * (.94 + Math.random() * .1), dull });
const GIANT_CRY = {
  leviathan: { notice: ['gr-growl1', 1.1, 160, .3], chase: ['gr-roar', 1.5, 200, .36], catch: ['heavy', 1.6, 60, .5], lose: ['gr-sniff', 1, 90, .34], idle: ['gr-sleep', .5, 70, .32], hunt: ['gr-growl2', 1.1, 120, .34] },
  angler: { notice: ['draw', .5, 40, .35], chase: ['gr-snarl2', 1.2, 70, .55], catch: ['heavy', 1.6, 60, .6], hunt: ['gr-snarl1', .9, 60, .6] },
  mosasaur: { notice: ['gr-growl2', .8, 90, .5], chase: ['gr-snarl1', 1.3, 110, .5], catch: ['blow', 1.6, 60, .5], hunt: ['gr-snarl2', .9, 80, .55], idle: ['whirl', .25, 60, .5] },
  squid: { notice: ['gr-sniff', .8, 60, .4], chase: ['shriek', .9, 80, .3], catch: ['cloth', 1.6, 50, .4], hunt: ['cloth', 1.2, 50, .35] }
};
function giantVoices(dt) {
  if (!sound.ctx || !sound.on || !inDeep(mine) && !bitten.g) return;
  for (const g of giants) {
    const c = GIANT_CRY[g.name], s = g.state; if (!c) continue;
    if (s !== g.criedState) { if (g.criedState && c[s]) { deepCry(g, ...c[s]); if (s === 'catch' && g.prey === mine) deepCry(g, 'hurt', 1, 60, .7); } if (s === 'chase' && g.prey === mine) shake = Math.max(shake, .7); g.criedState = s; g.call = 4 + Math.random() * 3; }
    g.call -= dt; if (g.call > 0) continue; const say = s === 'rest' ? c.idle : s === 'chase' || s === 'search' || s === 'lose' ? c.hunt : null; if (say) deepCry(g, ...say); g.call = s === 'chase' ? 3 + Math.random() * 2 : 9 + Math.random() * 8;
  }
}
// ----- The music of being hunted -----
// Made here, out of nothing but tones and noise. Three tellings of it: 0 drums from below, 1 strings, 2 the drowned bell.
// `tick(now, level)` lays down whatever sounds in the next moment; it serves the game and, in one go, a recording.
let THEME = 0;
function makeTheme(ctx, out, kind) {
  const bus = ctx.createGain(), hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; bus.gain.value = 0; bus.connect(out);
  const room = ctx.createConvolver(), tail = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = tail.getChannelData(c); let low = 0; for (let i = 0; i < q.length; i++) { low += ((Math.random() * 2 - 1) - low) * .16; q[i] = low * Math.pow(1 - i / q.length, 2.6); } } room.buffer = tail; const wet = ctx.createGain(); wet.gain.value = .8; room.connect(wet).connect(bus);
  const hz = n => 36.71 * Math.pow(2, n / 12);         // from a low D
  const env = (t, a, v, r) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + r); g.connect(bus); g.connect(room); return g; };
  const tone = (t, f0, f1, drop, a, v, r, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + drop); o.connect(env(t, a, v, r)); o.start(t); o.stop(t + a + r + .05); };
  const thud = (t, v, f = 420, r = .12) => { const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(); s.buffer = hiss; l.type = 'lowpass'; l.frequency.value = f; s.connect(l).connect(env(t, .002, v, r)); s.start(t, Math.random() * .5, r + .1); };
  const drum = (t, v, p = 1) => { tone(t, 118 * p, 41 * p, .16, .003, v, .75); tone(t, 176 * p, 70 * p, .09, .002, v * .35, .22, 'triangle'); thud(t, v * .5, 520); };
  const heart = (t, v) => { tone(t, 62, 38, .1, .008, v, .22); tone(t + .17, 54, 34, .1, .008, v * .7, .26); };
  // A bed of strings: many saws a hair apart, through a dark filter, shaking.
  const bed = (notes, dark) => { const g = ctx.createGain(), l = ctx.createBiquadFilter(), shake = ctx.createOscillator(), depth = ctx.createGain(), am = ctx.createGain(), os = []; g.gain.value = 0; l.type = 'lowpass'; l.frequency.value = dark; l.Q.value = .8; am.gain.value = .75; shake.frequency.value = 7.5; depth.gain.value = .25; shake.connect(depth).connect(am.gain); shake.start(); for (const n of notes) for (const w of [-7, 0, 6]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = w + Math.random() * 3; q.gain.value = .33 / notes.length; o.connect(q).connect(l); o.start(); os.push(o); } l.connect(am).connect(g); g.connect(bus); g.connect(room); return { set(t, v, f, bend, fast) { g.gain.setTargetAtTime(v, t, .35); l.frequency.setTargetAtTime(f, t, .4); shake.frequency.setTargetAtTime(fast, t, .5); for (const o of os) o.detune.setTargetAtTime(bend, t, .6); } }; };
  const pluck = (t, n, v, f) => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), l = ctx.createBiquadFilter(); o.type = o2.type = 'sawtooth'; o.frequency.value = hz(n); o2.frequency.value = hz(n) * 1.006; l.type = 'lowpass'; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(140, t + .24); o.connect(l); o2.connect(l); l.connect(env(t, .012, v, .24)); for (const q of [o, o2]) { q.start(t); q.stop(t + .4); } };
  const bell = (t, n, v) => { for (const [m, w, r] of [[1, 1, 4], [2.01, .5, 2.8], [2.41, .42, 2.2], [3.02, .3, 1.4], [4.53, .2, .9], [.5, .8, 4.6]]) tone(t, hz(n) * m, hz(n) * m * .996, 2, .006, v * w * .34, r); };
  const low = bed(kind === 2 ? [0, 7, 12.4] : [0, .97, 12], 240), high = kind === 1 ? bed([24, 25, 30, 31], 900) : kind === 2 ? bed([24, 27.6, 31], 500) : bed([24, 25], 600);
  let next = 0, beat = 0, open = false;
  return { bus, tick(now, level, ahead = .25) {
    if (level < .04) { if (open) { bus.gain.cancelScheduledValues(now); bus.gain.setTargetAtTime(0, now, .012); open = false; } next = 0; beat = 0; return; }      // escaped: not a fade, a silence
    if (!open) { open = true; bus.gain.cancelScheduledValues(now); bus.gain.setTargetAtTime(.8, now, .05); next = now + .05; }
    const near = clamp((level - .4) / .6, 0, 1), on = level > .4; low.set(now, (on ? .2 + .3 * near : .05 * level / .3), 190 + 520 * near, near * 60, 6 + near * 6); high.set(now, on ? (kind === 1 ? .05 + .26 * near : .02 + .17 * near * near) : 0, 500 + 2400 * near, (kind === 1 ? 240 : 130) * near, 8 + near * 7);
    while (next < now + ahead) {
      const t = next, b = beat++;
      if (!on) { heart(t, .5 + level); next += 1.12 - level; continue; }
      if (kind === 0) { const step = .31 - .105 * near, p = b % 16; if ([0, 3, 6, 10, 12].includes(p)) drum(t, (p ? .55 : .95) * (.65 + .35 * near), p === 10 ? 1.22 : 1); else if (near > .35 && (p === 14 || p === 15 || p === 8)) drum(t, .42 * near, 1.5); if (near > .7) thud(t, .1, 2600, .05); if (p === 0 && b % 32 === 0) tone(t, hz(12), hz(13), 2.4, .9, .1 + .1 * near, 1.6, 'sawtooth'); next += step; }
      else if (kind === 1) { const step = .24 - .085 * near, p = b % 10, n = [12, 12, 13, 12, 18, 12, 12, 13, 19, 18][p]; pluck(t, n, .34 + .16 * near, 700 + 2200 * near); if (near > .5) pluck(t, n + 12, .14 * near, 2600); if (p === 0 || p === 5) drum(t, .3 + .5 * near, .8); next += step; }
      else { const step = .36 - .12 * near, p = b % 14; if (p === 0) bell(t, 12, .5 + .3 * near); if (p === 7) bell(t, b % 28 > 14 ? 18 : 11.6, .34 + .3 * near); if ([0, 1, 4, 7, 8, 11].includes(p)) drum(t, .35 + .5 * near, .72); if (near > .55 && p % 2) thud(t, .2 * near, 900, .2); next += step; }
    }
  } };
}
let theme = null;                                      // it goes past the dullness of the water: it is in your head
function chaseTheme(level) { if (!theme) { if (level < .04) return; const g = sound.ctx.createGain(); g.gain.value = .6; g.connect(sound.ctx.destination); theme = makeTheme(sound.ctx, g, THEME); } theme.tick(sound.ctx.currentTime, level); }
// The heart: lub, dub. Faster and harder the nearer it is.
const pulse = { t: 0, dub: 0 };
function quietChase(dt) {
  if (!sound.ctx) return; if (NEW_SOUNDS_OK) return chaseTheme(sound.on ? chase : 0); if (!sound.on) return;      // sound turned off in the middle of a chase: the drums stop too
  if (pulse.dub > 0 && (pulse.dub -= dt) <= 0) play('land', .2 + .4 * chase, .36); if (chase < .06) { pulse.t = 0; return; }
  pulse.t -= dt; if (pulse.t <= 0) { pulse.t = 1.15 - .68 * chase; pulse.dub = .2 - .06 * chase; play('land', .3 + .6 * chase, .44); }
}
