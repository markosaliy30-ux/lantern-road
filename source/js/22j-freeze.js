// ---------- The Freeze ----------
// Now and then, for one player only: every friend stops in mid-step, and all sound is gone. It might be the connection.
// Then they are looking at you. Then there is one too many of them.
// Nothing real is touched. The friends go on living their true lives unseen; what stands there are dolls made on the victim's
// screen alone, so nobody else can notice anything, and at the end everybody is simply where they really are.
const FREEZE = { first: [20, 55], every: [40, 80], patience: 240, rest: 25 * 60, lag: [3.6, 5.6], give: 25, scare: .85, reach: 24 };      // first, every: minutes of play in a room; the rest in seconds and metres
const freeze = { on: false, t: 0, stage: '', dolls: [], copy: null, of: null, looks: 0, armed: 0, forced: false, good: 0, lastAt: -1e9, paused: 0, hp: 100, hush: 0, scared: false, sounds: null, face: false };
const freezeHost = { next: 0, last: -1, sent: 0 };
const between2 = (a, b) => a + Math.random() * (b - a);
const freezeOn = () => freeze.on;
const bodies = () => freeze.on ? freeze.dolls : friends;      // what stands about on this screen
const standIn = a => freeze.on && freeze.dolls.find(d => d.id === a.id) || a;

// ----- The smile -----
// Laid over a head along its own surface. k: 0 a trace of a smile, 1 from ear to ear, more: the mouth comes open.
const SKULL = [[.018, .043, .046, .046], [.04, .058, .066, .026], [.07, .067, .08, .014], [.105, .074, .089, .006], [.14, .078, .094, 0], [.175, .08, .098, -.006]];
function onSkull(way, y, lift, wide, out) {
  let i = 0; while (i < SKULL.length - 2 && y > SKULL[i + 1][0]) i++; const p = SKULL[i], q = SKULL[i + 1], f = clamp((y - p[0]) / (q[0] - p[0]), 0, 1), at = n => p[n] + (q[n] - p[n]) * f;
  return out.set(Math.sin(way) * (at(1) * wide + lift), y, at(3) + Math.cos(way) * (at(2) + lift));
}
const smileStuff = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide, emissive: 0x0b0907 });
const SMILE = { across: 30, up: 15, down: 13 };
function smileGeometry() {
  const n = SMILE.across * 6 * 3 + (SMILE.up + SMILE.down) * 6, g = new THREE.BufferGeometry(), c = new Float32Array(n * 3); let at = 0;
  for (const name of ['position', 'normal']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const fill = (count, hex, k) => { const col = tint(hex, k); for (let i = 0; i < count; i++) c.set([col.r, col.g, col.b], at++ * 3); };
  fill(SMILE.across * 6, 0x6e1f1c, 1); fill(SMILE.across * 6, 0x140303, 1); fill(SMILE.across * 6, 0x7a2a2a, .8);      // lips, the dark behind, the gums
  for (let i = 0; i < SMILE.up + SMILE.down; i++) fill(6, [0xe8dfc2, 0xd9caa0, 0xefe8d2, 0xcdb988][(i * 7) % 4], .82 + .18 * ((i * 5) % 3) / 2);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.boundingSphere = new THREE.Sphere(V(0, .1, 0), .6); return g;
}
const sm = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
function shapeSmile(s) {                               // every point anew: only called when the smile has grown
  const p = s.mesh.geometry.attributes.position, nor = s.mesh.geometry.attributes.normal, k = Math.min(1, s.k), gape = Math.max(0, s.k - 1), far = .3 + .98 * k, wide = s.wide; let at = 0;
  const mid = u => .0545 + (.004 + .043 * k) * Math.abs(u) ** 2.1 - .012 * gape * (1 - u * u), half = u => (.0014 + .0125 * k * s.big + .03 * gape) * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.6), .7);
  const quad = (u0, u1, a, b, lift) => {                // a, b: how far down and up, as a function of u
    onSkull(u0 * far, a(u0), lift, wide, sm[0]); onSkull(u1 * far, a(u1), lift, wide, sm[1]); onSkull(u1 * far, b(u1), lift, wide, sm[2]); onSkull(u0 * far, b(u0), lift, wide, sm[3]);
    for (const i of [0, 1, 2, 0, 2, 3]) { p.setXYZ(at, sm[i].x, sm[i].y, sm[i].z); nor.setXYZ(at++, Math.sin((u0 + u1) / 2 * far), .1, Math.cos((u0 + u1) / 2 * far)); }
  };
  const N = SMILE.across, L = s.lift, bulge = u => .006 * Math.exp(-14 * (u * far) ** 2);      // the real lips stand out a little in the middle
  for (let i = 0; i < N; i++) { const u0 = i / N * 2 - 1, u1 = (i + 1) / N * 2 - 1, b = bulge((u0 + u1) / 2); quad(u0, u1, u => mid(u) - half(u) - .0042 - .004 * (s.big - 1), u => mid(u) + half(u) + .0036 + .004 * (s.big - 1), L + .0015 + b); }
  for (let i = 0; i < N; i++) { const u0 = i / N * 2 - 1, u1 = (i + 1) / N * 2 - 1, b = bulge((u0 + u1) / 2); quad(u0, u1, u => mid(u) - half(u), u => mid(u) + half(u), L + .003 + b); }
  for (let i = 0; i < N; i++) { const u0 = i / N * 2 - 1, u1 = (i + 1) / N * 2 - 1, b = bulge((u0 + u1) / 2); quad(u0, u1, u => mid(u) + half(u) * .74, u => mid(u) + half(u), L + .0036 + b); }
  const show = smooth(k, .3, .55); for (const [count, up] of [[SMILE.up, 1], [SMILE.down, -1]]) for (let i = 0; i < count; i++) {      // too many teeth, none quite like the next
    const w = 1.86 / count, u0 = -.93 + i * w + w * .07, u1 = u0 + w * .84, long = (.8 + .28 * Math.sin(i * 12.9 + up) - .3 * gape) * show, b = bulge((u0 + u1) / 2);
    quad(u0, u1, u => mid(u) + up * half(u) * (.8 - long * (up > 0 ? .86 : .7)), u => mid(u) + up * half(u) * .84, L + .0055 + b);
  }
  s.bigger = s.big; p.needsUpdate = nor.needsUpdate = true; s.drawn = s.k;
}
function wearSmile(a) {                                // a smile, and eyes that can look
  const u = a.model.userData, look = dressed(a.look), g = new THREE.Group(), add = (geo, hex, k = 1) => { const c = tint(hex, k), n = geo.attributes.position.count, m = new Float32Array(n * 3); for (let i = 0; i < n; i++) m.set([c.r, c.g, c.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(m, 3)); const o = new THREE.Mesh(geo, smileStuff); o.layers.set(1); return o; };
  const s = u.smile = { g, k: 0, drawn: -1, big: 1, bigger: 1, lift: .0045 + (look.beard ? .0125 : 0), wide: look.soft ? .95 : look.jaw ? 1 + (look.jaw - 1) * .5 : look.style === 'guard' ? 1.03 : 1, eyes: [] };
  s.mesh = new THREE.Mesh(smileGeometry(), smileStuff); s.mesh.layers.set(1); g.add(s.mesh);
  for (const side of [-1, 1]) {
    const e = new THREE.Group(), ring = add(oval(.0215, .0165, .004), look.skin, .3), white = add(oval(.0162, .009, .0068), 0xf6f1e6), ball = new THREE.Group(); e.position.set(side * .031, .131, .0842); e.rotation.y = side * .2; ring.position.z = .001; white.position.z = .002;
    ball.add(add(oval(.0070, .0074, .003), look.eyes), Object.assign(add(oval(.0035, .0037, .003), 0x050304))); ball.children[1].position.z = .0022; ball.position.z = .0086; e.add(ring, white, ball); g.add(e); s.eyes.push({ e, ring, white, ball, side });
  }
  u.head.add(g); return s;
}
function dropSmile(a) { const u = a.model?.userData, s = u?.smile; if (!s) return; u.smile = null; s.g.parent?.remove(s.g); s.g.traverse(o => o.geometry?.dispose()); }
const eyeAt = V(0, 0, 0);
function smileAt(a, k, x, y, z) {                      // this wide, looking at that point; called after the pose is done
  const u = a.model.userData, s = u.smile; if (!s) return; s.k = k; s.big = 1 + 1.2 * smooth(Math.hypot(x - a.x, z - a.z), 2.2, 7.5); if (Math.abs(s.k - s.drawn) > .008 || Math.abs(s.big - s.bigger) > .06) shapeSmile(s);      // from far off it must be drawn larger, or the coarse pixels swallow it s.mesh.visible = k > .02;
  const j = Math.min(1, k); u.face.lips.forEach(b => b.scale.setScalar(k > .02 ? .0001 : 1)); u.face.gape.scale.setScalar(.0001); u.face.lids.forEach(b => { b.scale.y = .0001; }); u.face.tears.scale.setScalar(.0001);
  u.face.brows.forEach((b, i) => { b.position.y = .156 + .011 * j; b.rotation.z = -(i ? 1 : -1) * .16 * j; });
  a.group.updateMatrixWorld(true); u.head.worldToLocal(eyeAt.set(x, y, z)); const far = Math.max(.05, Math.hypot(eyeAt.x, eyeAt.y - .13, eyeAt.z));
  for (const e of s.eyes) { const gx = clamp((eyeAt.x - e.side * .031) / far + e.side * -.12, -.62, .62), gy = clamp((eyeAt.y - .13) / far, -.5, .5); e.ball.position.x = gx * .0125; e.ball.position.y = gy * .008; e.ball.scale.setScalar(1 - .5 * j); e.white.scale.set(1 + .08 * j, 1 + .62 * j, 1); e.e.position.z = .0842 + .0075 * j; e.ring.visible = k > .35; e.e.scale.setScalar(1 + (s.big - 1) * .28 * j); }
}

// ----- The dolls -----
function makeDoll(a) {
  const d = makeActor(makeCharacter(dressed(a.look, { npc: true, plated: a.plated, ...bareFace(a.look) })), { id: a.id, friend: true, name: a.name, look: a.look, x: a.x, z: a.z, y: a.y, base: a.base || 0, heading: a.heading, size: a.size || 1, cave: a.cave, swim: a.swim, fly: a.fly, house: a.house, storey: a.storey, tower: a.tower, drawn: a.drawn, torch: a.torch, torchUp: a.torchUp || 0, phase: a.phase, still: true, quiet: 1e9 });
  d.group.add(d.model); d.group.scale.copy(a.group.scale); d.task = a.task && { ...a.task }; d.taskFor = 9; scene.add(d.group); return d;
}
function copyPose(d, a) {                              // exactly as the friend was at this instant
  const u = d.model.userData, v = a.model.userData; if (d.torchUp > .05) carryTorch(d, u, 0, 0, 0);
  v.body.skeleton.bones.forEach((b, i) => { const c = u.body.skeleton.bones[i]; if (!c) return; c.position.copy(b.position); c.quaternion.copy(b.quaternion); c.scale.copy(b.scale); });
  if (u.sword) { u.sword.visible = v.sword.visible; u.sword.quaternion.copy(v.sword.quaternion); u.hilt.forEach((h, i) => { h.visible = v.hilt[i].visible; }); } if (u.torch && v.torch) u.torch.quaternion.copy(v.torch.quaternion);
  d.group.position.copy(a.group.position); d.group.quaternion.copy(a.group.quaternion);
}
function standStill(d) { Object.assign(d, { speed: 0, move: null, act: null, y: 0, vy: 0, bank: 0, lean: 0, wasSpeed: 0, wasHeading: d.heading, along: [0, 1], source: '', shown: null, idle: 0 }); for (let i = 0; i < 14; i++) { d.idle = 0; d.itch = 0; d.hp = d.max; animate(d, .1, 3); } }
function dropDoll(d) { dropSmile(d); undress(d); scene.remove(d.group); d.tag2?.remove(); }
const faceMe = (d, tilt = 0) => { const u = d.model.userData, dy = (mine.base || 0) + (mine.y || 0) - (d.base || 0), far = Math.hypot(mine.x - d.x, mine.z - d.z); u.head.rotation.set(clamp(-Math.atan2(dy, Math.max(1, far)), -.5, .5) - u.torso.rotation.x, clamp(angleGap(Math.atan2(mine.x - d.x, mine.z - d.z), d.group.rotation.y) - u.torso.rotation.y - u.hips.rotation.y, -1.35, 1.35), tilt); };
const seenPoint = V(0, 0, 0);
function onView(x, z, base, wide = 1.06) {             // could the player see somebody who stands there?
  for (const h of [1.6, .5]) { const p = onScreen(seenPoint.set(x, base + h, z)); if (p.z < 1 && Math.abs(p.x) < wide && Math.abs(p.y) < 1.1) return mine.cave || !hidden(x, z, .5, 2); } return false;
}
const floorFor = a => a.cave ? caveFloor(a.x, a.z) : inVale(a) ? valeFloor(a.x, a.z) : groundAt(a.x, a.z);

// ----- When it may begin -----
const giantsChase = () => typeof chase === 'number' && chase > .02;
function freezeReady() {                               // out in the open, at peace, with a friend in sight
  const m = mine; if (!net.on || menu || seat || MAP.open || glass.on || vision.on || nukeShow.on || doomsday.on || eyes.on || intro > 0 || scare.held || m.flung || m.fall || m.fly || m.swim || m.dive || m.down > 0 || m.dead || m.house || m.tower || m.move || m.act || m.y > 0 || (m.size || 1) !== 1 || cheat.dance > 0 || cheat.loose || indoors || giantsChase()) return false;
  if (npcs.some(n => !n.dead && !n.gone && !n.inside && (n.angry && Math.hypot(n.x - m.x, n.z - m.z) < 32 || n.prey === m && (n.fiend ? n.state !== 'gone' : n.grendel) || n.grendel && !n.cave === !m.cave && n.state !== 'sleep' && Math.hypot(n.x - m.x, n.z - m.z) < 40))) return false;
  return friends.some(f => fitDoll(f) && Math.hypot(f.x - m.x, f.z - m.z) > 2 && onView(f.x, f.z, f.base || 0));
}
const fitDoll = f => f.to && f.group.visible && !(f.down > 0) && !f.dead && !f.slain && !f.swim && !f.fly && !f.dive && !f.house && !f.tower && !f.cave === !mine.cave && (f.size || 1) === 1 && Math.hypot(f.x - mine.x, f.z - mine.z) < FREEZE.reach;
// The host's clock says who and about when; the chosen one's own game finds the moment.
function sendFreeze(id, forced = false) {
  if (id === net.id) armFreeze(forced); else send(net.conns.get(id), { k: 'freeze', o: forced ? 1 : 0 });
  freezeHost.last = id; freezeHost.sent++; freezeHost.next = between2(...FREEZE.every) * 60;
}
function armFreeze(forced) { if (freeze.on || performance.now() / 1000 - freeze.lastAt < (forced ? 40 : FREEZE.rest)) return; freeze.armed = FREEZE.patience; freeze.forced = forced; freeze.good = 0; }
fromHost.freeze = m => armFreeze(!!m.o);
fromGuest.unfrozen = () => { freezeHost.next = Math.min(freezeHost.next, between2(4, 9) * 60); };      // no good moment came: sooner next time, for somebody
function freezeClock(dt) {
  if (!net.host || !friends.length) return; if (!freezeHost.next) freezeHost.next = between2(...FREEZE.first) * 60;
  if ((freezeHost.next -= dt) > 0) return; const near = a => company().some(b => b !== a && !b.cave === !a.cave && Math.hypot(a.x - b.x, a.z - b.z) < FREEZE.reach), all = [...company()].filter(a => !(a.down > 0) && near(a)), fresh = all.filter(a => (a === mine ? 0 : a.id) !== freezeHost.last), list = company().length > 2 && fresh.length ? fresh : all;
  if (!list.length) { freezeHost.next = 20; return; } const a = list[Math.floor(Math.random() * list.length)]; sendFreeze(a === mine ? 0 : a.id);      // all of them far apart: wait
}

// ----- The course of it -----
function hushAll(yes) { voice.hush = yes; if (voice.out) voice.out.gain.setTargetAtTime(yes ? 0 : 1, voice.ctx.currentTime, .004); if (!sound.ctx) return; const g = sound.master.gain; g.cancelScheduledValues(0); g.value = yes ? 0 : 1; }
function freezePlay(name, loud, rate = 1, side = 0, stop = 0) {      // the only things that can be heard in it
  const clip = sound.clips[name], ctx = sound.ctx; if (!clip || !sound.on) return; if (!freeze.sounds) { freeze.sounds = ctx.createDynamicsCompressor(); freeze.sounds.connect(ctx.destination); }
  const s = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner(); s.buffer = clip.buffer; s.playbackRate.value = rate; g.gain.value = loud * clip.level; pan.pan.value = side; s.connect(g).connect(pan).connect(freeze.sounds); s.start(); if (stop) { g.gain.setTargetAtTime(0, ctx.currentTime + stop, .02); s.stop(ctx.currentTime + stop + .2); }
}
function beginFreeze() {
  const near = friends.filter(fitDoll); if (!near.length) return false;
  Object.assign(freeze, { on: true, t: 0, stage: 'lag', lag: between2(...FREEZE.lag), looks: 0, armed: 0, paused: 0, k: 0, seenFor: 0, waited: 0, ran: 0, copy: null, hp: mine.hp, scared: false, face: false, vale: inVale(mine), lastAt: performance.now() / 1000 });
  freeze.dolls = friends.filter(f => f.to && f.group.visible).map(f => { const d = makeDoll(f); copyPose(d, f); f.group.visible = false; return d; });
  freeze.of = near[Math.floor(Math.random() * near.length)].id; const like = freeze.dolls.find(d => d.id === freeze.of), c = freeze.copy = makeDoll(like); c.torch = false; c.torchUp = 0; c.friend = false; c.group.visible = false; c.group.scale.setScalar(1); c.drawn = false; c.copy = true;      // made now, while the picture may well falter
  c.tag2 = document.createElement('div'); c.tag2.className = 'tag'; c.tag2.append(c.name, document.createElement('i')); c.tag2.hidden = true; document.body.append(c.tag2);
  for (const d of [...freeze.dolls, c]) { wearSmile(d); d.model.userData.smile.g.visible = false; }
  hushAll(true); return true;
}
function endFreeze() {                                 // and at once everything is as it really is
  if (!freeze.on) return; const of = byId(freeze.of); freeze.on = freeze.face = false; freeze.stage = ''; for (const d of freeze.dolls) dropDoll(d); dropDoll(freeze.copy); freeze.dolls = []; freeze.copy = null; freeze.lastAt = performance.now() / 1000;
  hushAll(false); coldRim.hidden = true; if (of && of !== mine && !of.dead) { of.grin = 1.1; of.grinBy = 7; }      // the one it looked like is not quite done
}
function placeCopy(c) {                                // among them, but never where the player is looking
  const t = freeze.waited, tryAt = (x, z) => { c.x = x; c.z = z; c.base = floorFor(c); const o = { ...c }; collide(o); const m = Math.hypot(x - mine.x, z - mine.z); return Math.hypot(o.x - x, o.z - z) < .05 && m > 4.5 && m < 26 && Math.abs(c.base - (mine.base || 0)) < 4 && (mine.cave || lakeGap(x, z) > 1) && !freeze.dolls.some(d => Math.hypot(d.x - x, d.z - z) < .95) && !onView(x, z, c.base, 1.15); };
  for (let i = 0; i < 14; i++) { const d = freeze.dolls[Math.floor(Math.random() * freeze.dolls.length)], a = Math.random() * 6.3, r = between2(1.1, 2.3 + t * .1); if (Math.hypot(d.x - mine.x, d.z - mine.z) < 26 && tryAt(d.x + Math.sin(a) * r, d.z + Math.cos(a) * r)) return true; }
  if (t > 7) for (let i = 0; i < 10; i++) { const a = yaw + between2(-1.2, 1.2), r = between2(7, 11); if (tryAt(mine.x + Math.sin(a) * r, mine.z + Math.cos(a) * r)) return true; }      // they never look away: then it is behind them
  return false;
}
function updateFreeze(dt, time) {
  if (!net.on || hideGame.phase) { if (freeze.on) endFreeze(); freeze.armed = 0; freezeHost.next = 0; freezeHost.last = -1; return; }
  freezeClock(dt);
  for (const f of friends) if (f.grin > 0) grinOn(f, dt);
  if (!freeze.on) {
    if (freeze.armed <= 0) return; freeze.armed -= dt; freeze.good = freezeReady() ? freeze.good + dt : 0; if (freeze.good > 1.4 && !beginFreeze()) freeze.good = 0;
    if (freeze.armed <= 0 && !freeze.on) { if (net.guest) toHost({ k: 'unfrozen' }); else fromGuest.unfrozen(); } return;
  }
  const c = freeze.copy, m = mine; for (const f of friends) f.group.visible = false;
  if (sound.ctx && sound.master.gain.value) hushAll(true);
  // Something real has come up: over, without a sound.
  if (m.down > 0 || m.hp < freeze.hp - .5 || doomsday.on || scare.held || eyes.on || giantsChase() || inVale(m) !== freeze.vale || npcs.some(n => n.angry && !n.gone && !n.dead && !n.inside && Math.hypot(n.x - m.x, n.z - m.z) < 9)) return endFreeze();
  freeze.hp = m.hp; if (menu || MAP.open) { if ((freeze.paused += dt) > 75) endFreeze(); return; }      // whoever opens the menu to look at the connection finds them still there afterwards
  freeze.t += dt; const s = freeze.stage, eye = [m.x, (m.base || 0) + m.y + 1.62, m.z];
  if (s === 'lag') { if (freeze.t > freeze.lag) { freeze.stage = 'stare'; freeze.waited = 0; } return; }
  if (s === 'over') { if (freeze.t > freeze.until) endFreeze(); return; }
  let looked = false;
  for (const d of [...freeze.dolls, c]) {
    if (!d.group.visible) continue; const seen = onView(d.x, d.z, d.base); if (seen && !d.seen && d.turned) looked = true; d.seen = seen;
    if (!seen && !(d === c && s === 'run')) {          // only ever while nobody looks
      if (!d.turned) { d.turned = true; if (!d.swim && !d.task && !d.fly) standStill(d); d.side = Math.random() < .5 ? -1 : 1; } if (!d.swim && !d.task) d.group.rotation.set(0, d.heading = Math.atan2(m.x - d.x, m.z - d.z), 0);
      d.k = freeze.k; faceMe(d, d.side * .3 * smooth(freeze.k, .4, 1));
    }
    if (d.turned || freeze.t > freeze.lag + 2.5) { d.model.userData.smile.g.visible = true; if (seen) d.k = Math.min(1, (d.k || 0) + dt * .014); if (d !== c || s !== 'run') smileAt(d, d.k || 0, ...eye); }
  }
  if (looked) freeze.looks++; freeze.k = Math.min(1, .3 + .23 * freeze.looks);
  if (s === 'stare') {
    freeze.waited += dt;
    if (!c.group.visible) { if ((freeze.looks >= 2 && freeze.waited > 5 || freeze.waited > 10) && placeCopy(c)) { c.group.visible = true; c.heading = Math.atan2(m.x - c.x, m.z - c.z); standStill(c); c.turned = true; c.side = 1; c.seen = false; c.k = freeze.k; freeze.seenFor = 0; freeze.waited = 0; } else if (freeze.waited > 34) return endFreeze(); }
    else { if (c.seen) freeze.seenFor += dt; if (freeze.seenFor > 2.2 || freeze.waited > 11) { freeze.stage = 'run'; freeze.ran = 0; c.stuck = 0; } }
    return;
  }
  if (s === 'run') runAtMe(c, dt, time, eye);
  else if (s === 'scare') { freeze.left -= dt; faceMe(c, .1); smileAt(c, 1.3 + .7 * smooth(FREEZE.scare - freeze.left, 0, .3), ...eye); player.visible = false; shake = Math.max(shake, 1.1); if (freeze.left <= 0) endFreeze(); }
}
// It has seen people run, and does it nearly right. In bursts, in jerks, arms hanging, the head always level and always on you.
function runAtMe(c, dt, time, eye) {
  const m = mine, d = Math.hypot(m.x - c.x, m.z - c.z), t = freeze.ran += dt, beat = t % 1.7; let pace = t < .55 ? 0 : beat < 1.25 ? 6.7 : 1.3; if (d < 2.4 && t > .55) pace = Math.max(pace, 5.6); if (t > 7) pace *= .93;      // whoever runs at once, and runs well, gets away
  const want = Math.atan2(m.x - c.x, m.z - c.z); c.heading += clamp(angleGap(want, c.heading), -dt * 3.6, dt * 3.6); c.speed += (pace - c.speed) * Math.min(1, dt * 14); const x = c.x, z = c.z;
  c.x += Math.sin(c.heading) * c.speed * dt; c.z += Math.cos(c.heading) * c.speed * dt; collide(c); if (!mine.cave && lakeGap(c.x, c.z) < .4) { c.x = x; c.z = z; } c.base = floorFor(c); c.y = 0;
  c.stuck = Math.hypot(c.x - x, c.z - z) < c.speed * dt * .3 && pace > 2 ? c.stuck + dt : 0; if (c.stuck > .5) c.heading += dt * 9 * (Math.sin(t) > 0 ? 1 : -1);      // round the tree, not through it
  c.shown2 = (c.shown2 || 0) + dt; if (c.shown2 > .085) { const jump = c.shown2; c.shown2 = 0; c.phase0 = (c.phase0 || 0) + jump * (c.speed > .3 ? 19 : 0); c.phase = c.phase0; c.idle = 0; c.itch = 0; animate(c, .0001, time); hangArms(c, t); }      // moves like a picture book turned by hand
  c.group.position.set(c.x, c.base, c.z); c.group.rotation.set(0, c.heading, 0); faceMe(c, c.side * (.32 + .12 * Math.sin(t * 31))); smileAt(c, 1 + .1 * Math.sin(t * 23), ...eye);
  const foot = Math.floor(c.phase / Math.PI); if (foot !== c.foot) { c.foot = foot; const way = angleGap(Math.atan2(c.x - m.x, c.z - m.z), yaw + Math.PI); freezePlay('step', .75 * Math.max(0, 1 - d / 26) ** 1.4, 1.25, clamp(-Math.sin(way) * .8, -.8, .8)); }
  if (d < 1.2 && Math.abs((c.base || 0) - (m.base || 0) - m.y) < 2.2) { freeze.stage = 'scare'; freeze.scared = freeze.face = true; freeze.left = FREEZE.scare; coldRim.hidden = false; c.heading = want; c.group.rotation.y = want; standStill(c); freezePlay('shriek', 1.1, .8, 0, FREEZE.scare - .08); freezePlay('gr-snarl1', .8, 1.35, 0, FREEZE.scare - .08); freezePlay('blow', .9, .55); }
  else if (t > FREEZE.give) { c.group.visible = false; c.tag2.hidden = true; freeze.stage = 'over'; freeze.until = freeze.t + 1.8; }      // outrun: it is simply not there any more
}
function hangArms(c, t) { const u = c.model.userData; u.arms.forEach((arm, i) => { const s = i ? 1 : -1; arm.shoulder.rotation.set(.12 * Math.sin(t * 40 + i * 2), 0, s * .04); arm.elbow.rotation.set(-.02, 0, 0); arm.wrist.rotation.set(.3, 0, 0); }); u.torso.rotation.set(-.1, 0, c.side * .09); }
// Afterwards, on the real friend: a second too long.
function grinOn(f, dt) {
  const u = f.model.userData, stop = () => { f.grin = 0; dropSmile(f); u.face.lips.forEach(b => b.scale.setScalar(1)); }; f.grinBy -= dt; if (!f.group.visible && !u.smile || freeze.on || f.down > 0 || f.grinBy <= 0) return stop();
  if (!u.smile) wearSmile(f); if (f.group.visible) { faceMe(f, .12); smileAt(f, .92, mine.x, (mine.base || 0) + mine.y + 1.62, mine.z); } if (onView(f.x, f.z, f.base || 0)) f.grin -= dt; if (f.grin <= 0) stop();
}
const coldRim = document.createElement('div'); coldRim.hidden = true; coldRim.style.cssText = 'position:fixed;inset:0;z-index:2;pointer-events:none;background:radial-gradient(ellipse at 50% 48%,transparent 38%,rgba(6,0,0,.62) 74%,#050000 100%)'; document.body.append(coldRim);
function freezeFace(look) {                            // the camera, while it has you: nothing but its face
  const c = freeze.copy, u = c.model.userData, k = 1 - freeze.left / FREEZE.scare; u.head.scale.set(1.22 + .12 * k, 1, 1); c.group.updateMatrixWorld(true); const at = u.head.localToWorld(V(0, .1, .06)), away = .4 - .16 * smooth(k, 0, .22) + .02 * Math.sin(k * 60), s = Math.sin(c.heading), z = Math.cos(c.heading);
  u.body.material.color.setScalar(mine.torchUp > .3 ? .62 : 1 + .8 * Math.max(day.dark, mine.cave ? .8 : 0)); camera.position.set(at.x + s * away, at.y + .015, at.z + z * away); look.copy(at); sky.position.copy(camera.position);
}
function copyTag() {                                   // it has the same name over its head
  const c = freeze.copy, el = c?.tag2; if (!el) return; const p = onScreen(spotAt.set(c.x, (c.base || 0) + 2.12, c.z)), out = p.z > 1 || !c.group.visible || freeze.face; show2(el, 'hidden', out); if (!out) show2(el, 'transform', `translate(-50%,-100%) translate(${Math.round((p.x + 1) / 2 * innerWidth)}px,${Math.round((1 - p.y) / 2 * innerHeight)}px)`);
}

// ----- The owner may send it to a friend -----
const CHILL = { code: '0808', id: 'freeze', name: 'The Freeze', says: 'It comes for the friend nearest to you, at the next quiet moment. They will not know why', touch: 'It comes for the friend nearest to you, at the next quiet moment. They will not know why' };
async function pressFreeze() {
  if (!OWNER.key) return; const a = [...friends].sort((p, q) => Math.hypot(p.x - mine.x, p.z - mine.z) - Math.hypot(q.x - mine.x, q.z - mine.z))[0]; if (!net.on || !a) return decree(CHILL.name, 'It needs a friend to come for');
  const verb = 'freeze:' + a.id; if (net.guest) return askOwner(verb);
  const nonce = newNonce(); if (await proven(verb, 'here', 0, nonce, await signed(OWNER.key, verb, 'here', 0, nonce)) && net.host && friends.includes(a)) { sendFreeze(a.id, true); decree(CHILL.name, 'It will come for ' + a.name); }
}
function ownerFreeze(verb, c) { const id = Number(verb.slice(7)), a = byId(id); if (!a) return; sendFreeze(id, true); send(c, { k: 'decree', t: CHILL.name, s: 'It will come for ' + a.name }); }      // asked by a guest who has proved to be the owner
