// ---------- The soldier he throws at your feet; the long walk towards him; and the gate that falls shut behind you ----------
// `soldier` is made in 37c-soldier.js. Each machine lets him land before its own player.
const thrown = { done: false, x: 0, z: -16, breath: 0, heart: 0, hidden: null, look: V(0, 0, 0) };
const lens = { k: 0, want: 0, at: 5, deep: 2, rate: 6, on: null, range: null, hunt: null, wide: .021, edge: 0, lids: 0, dark: 0, tired: 0 };
// The camera of this film never cuts after the first picture: one eye (p) that looks at one place (l).
const rig = { p: V(0, 0, 0), l: V(0, 0, 0), fov: 40, roll: 0, base: V(0, 0, 0), aim: V(0, 0, 0), p0: V(0, 0, 0), l0: V(0, 0, 0), way: V(0, 0, 1), t: 0 };
const _ce = V(0, 0, 0), _cl = V(0, 0, 0), _cb = V(0, 0, 0), _ch = V(0, 0, 0), softly = (dt, r) => 1 - Math.exp(-dt * r);

// ----- What is in focus -----
function focusOn(point, deep, rate = 6) { lens.on = point; lens.range = deep; lens.rate = rate; lens.hunt = null; }      // point: () => a place; deep: () => metres round it that stay sharp
function lensOff() { Object.assign(lens, { k: 0, want: 0, on: null, hunt: null, wide: .021, edge: 0, lids: 0, dark: 0, tired: 0 }); lensGone(); }      // hunt(d, dt): the lens is looking for something at d metres and does not find it at once
everyFrame(67, dt => {                                 // after every camera has found its place
  const n = lens; if (n.on && !still()) { const d = Math.max(.12, _cb.copy(n.on()).distanceTo(camera.position)), e = softly(dt, n.rate); n.at = n.hunt ? n.hunt(d, dt) : n.at * Math.exp(Math.log(d / n.at) * e); n.deep += (n.range(d) - n.deep) * e; }
  if (!still()) n.k += (n.want - n.k) * softly(dt, 5); if (n.k < .01 && !n.want) n.k = 0; const on = n.k > 0 || n.edge > .01 || n.lids > .001 || n.dark > .001; composite.uniforms.uNear.value.set(camera.near, camera.far, on ? 1 : 0); if (!on) return;
  lensUse.uWide.value = n.wide; lensUse.uLens.value.set(n.k, n.at, n.deep, n.edge); lensUse.uEye.value.set(clamp(n.lids, 0, 1), clamp(n.dark, 0, 1), n.tired, 0);
});

// ----- Sounds made on the spot: a dying man's breath, and the gate -----
function breathSound(vol, long, pitch = 1) {           // in, a short stop, and out with a rattle
  const a = audio; if (!a.ctx || !a.out || a.ctx.state !== 'running') return; const c = a.ctx, t = c.currentTime, n = c.sampleRate * long | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let low = 0;
  for (let i = 0; i < n; i++) { const k = i / n, puffs = k < .42 ? Math.sin(k / .42 * Math.PI) ** 1.5 * .7 : k > .5 ? Math.sin(((k - .5) / .5) ** .6 * Math.PI) ** 1.2 * (1 + .45 * Math.sin(i / c.sampleRate * 150)) : 0; low += (Math.random() * 2 - 1 - low) * .5; d[i] = low * puffs; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(1150 * pitch, t); f.frequency.linearRampToValueAtTime(1500 * pitch, t + long * .4); f.frequency.linearRampToValueAtTime(520 * pitch, t + long); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(a.out); s.start(t);
}
function boom() {                                      // heard on small speakers too: most of it lies between 90 and 400 Hz
  const a = audio; if (!a.ctx || !a.out || a.ctx.state !== 'running') return; const c = a.ctx, t = c.currentTime, to = (node, v) => { const g = c.createGain(); g.gain.value = v; node.connect(g); g.connect(a.out); const w = c.createGain(); w.gain.value = 1; g.connect(w); w.connect(a.room); };
  for (const [from, end, long, v, type] of [[230, 88, .55, .75, 'triangle'], [128, 46, 1.3, 1, 'sine'], [410, 190, .16, .4, 'square']]) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(end, t + long); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g); to(g, 1); o.start(t); o.stop(t + long + .05); }
  const n = c.sampleRate * .7 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate * 9); const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(260, t + .4); s.connect(f); to(f, .9); s.start(t);
  play1('slam', { vol: 1.5, rate: .62, vary: 0, room: 1.2 }); play1('shut', { vol: 1.3, rate: .55, vary: 0, room: 1.2 }); play1('chain', { vol: .5, rate: .7, vary: 0, room: 1, wait: .09 }); play1('slam', { vol: .4, rate: .5, vary: 0, room: 1.4, wait: .42 });      // and the far end of the hall answers
}

// ----- The soldier, wherever the story is -----
function setSoldier() {                                // called by kingWaits
  const s = game.stage; if (['title', 'wake', 'book', 'town'].includes(s)) { if (soldier.shown) soldier.show(false); return; }      // also called while the files are still being read
  if (game.tries > 0 || thrown.done) { soldier.show(true); if (!['lying', 'dead'].includes(soldier.state)) soldier.layAt(thrown.x, thrown.z); soldier.hideHead(false); return; }
  soldier.show(true); soldier.hold(); act(king, 'choke', { blend: .01 }); king.blend = 1;
}
// In the film he fell before everybody's own feet; from the next try on he lies in one place for all friends.
on('stage', s => { if (s === 'hall' && game.tries > 0 && net.on) { thrown.x = 0; thrown.z = PLACE.stand.z + 27; soldier.layAt(thrown.x, thrown.z); } });
everyFrame(28, () => {
  if (still()) return; const s = game.stage; if (s === 'hall' || s === 'dare') { watchPlayer(); king.lookRate = 1.4; if (!king.move) { const calm = reel.on && !game.tries && STANCES.kingCalm; king.stance = calm || STANCES.kingAwait; king.stanceName = calm ? 'kingCalm' : 'await'; king.speed = 0; } }
});

// ----- The film -----
function beginDare() {                                 // you are in: he throws him, once; or he has done it before and only waits
  setStage('dare'); if (game.tries > 0 || thrown.done) { kingWaits(); return; }
  playFilm('cast', castScene, { skip: !net.guest && !!saved().seen }); reel.skip = () => { emit('castSkipped'); castOver(); };
}
on('castSkipped', () => { if (net.guest) castOver(); });
function castOver(back = .9) {                         // however it ended: he waits, the man lies there, and your eyes are your own
  if (reel.kind !== 'cast') return; reel.kind = ''; thrown.done = true; if (king.move === 'choke' || king.move === 'cast') king.move = null; if (!['lying', 'dead'].includes(soldier.state)) { thrown.x = me().x; thrown.z = me().z; soldier.layAt(thrown.x, thrown.z); } else if (soldier.state === 'lying') soldier.die();
  soldier.hideHead(false); soldier.pleads = 0; lensOff(); for (const p of players) p.eye = null; endFilm(back); if (!thrown.first) showHead(); lookBehind(Math.PI);
}
on('stage', s => { if (reel.kind === 'cast' && s !== 'dare') castOver(.01); });
on('stage', s => { if (['title', 'wake', 'town'].includes(s)) { soldier.show(false); Object.assign(thrown, { x: 0, z: -16 }); } });
on('bodyThud', (pos, force = .5) => { if (reel.kind === 'cast' && reel.on) { shake(.18 + .5 * force); kick((Math.random() - .5) * .02 * force, .035 * force); rig.base.y -= .16 * force; } });
// Your own head is not in the way of your own eyes.
const hideOwnHead = () => { thrown.hidden = me(); me().u.head.scale.setScalar(.001); }, showHead = () => { if (thrown.hidden) thrown.hidden.u.head.scale.setScalar(1); thrown.hidden = null; thrown.first = false; };
everyFrame(53, () => { const p = thrown.hidden; if (p && !(reel.on && reel.kind === 'cast') && (reel.back >= 1 || camera.position.distanceTo(boneAt(p.u.head, 0, 0, 0, _ch)) > .62)) showHead(); });

function rigShot() { reel.shot = null; shoot(() => rig.p, () => rig.l, { raw: true, still: 0, fov: rig.fov }); const s = reel.shot; reel.frame.push(() => { s.fov = s.was = rig.fov; s.roll = rig.roll; if (reel.shot !== s) return false; }); }
const ankles = (p, out) => { const a = boneAt(p.u.legs[0].foot, 0, .06, .02, out), b = boneAt(p.u.legs[1].foot, 0, .06, .02, _ch); return a.add(b).multiplyScalar(.5); };
const CLOSE = { off: V(.78, -.02, -.19), eye: V(0, 0, 0) };      // from his head to the camera
function* castScene() {
  const p = me(), helm = () => spotOn('head', 0, 0, .1), him = () => soldier.pos; Object.assign(lens, { k: 1, want: 1 }); king.look = null; king.breath = 1; king.mood = 'fury';
  // 1. Far away, at the end of the silence. Everybody already stands where he will land: working out his fall takes a moment, and must not be felt later.
  gather(27); thrown.x = p.x; thrown.z = p.z; const long = 2.7; soldier.aim?.(p.x, p.z, long);
  lens.at = Math.hypot(king.x - p.x, king.z - p.z) + 3; focusOn(helm, d => d * .4); shoot(...shoulderShot(1, 26, 3.1)); yield 1.1;
  // 2. Both right before the glass: the soldier's head, and behind his throat the one who holds it. The lens cannot decide.
  p.heading = Math.atan2(king.x - p.x, king.z - p.z); p.eye = king.u.head.getWorldPosition(V(0, 0, 0)); rig.t = 0; rig.fov = 37; rig.roll = 0; let go = false; const near = soldier.head.clone(), far = helm(); near.y = Math.min(near.y, far.y + .1);
  const lookAtUs = () => { king.look = CLOSE.eye; king.lookRate = 3; }, breathe = () => 37 * (1 + .075 * Math.log(lens.at / 1.5)), hold = t => {      // a real lens changes the size of the picture a little while it searches
    _ce.copy(near).add(CLOSE.off).addScaledVector(CLOSE.off, -.02 * t); _ce.x += Math.sin(t * 2.3) * .004 + Math.sin(t * 7.1) * .0016; _ce.y += Math.sin(t * 1.9 + 1) * .005 + Math.sin(t * 8.3) * .0018; _cl.lerpVectors(near, far, .5); _cl.y -= .05; _cl.y += Math.sin(t * 5.7) * .002; CLOSE.eye.copy(_ce); };
  hold(0); rig.p.copy(_ce); rig.l.copy(_cl); lookAtUs(); reel.frame.push(() => { if (go) return false; lookAtUs(); }); rigShot();
  reel.frame.push(dt => { if (go) return false; rig.t += dt; hold(rig.t); rig.p.copy(_ce); rig.l.copy(_cl); rig.fov = breathe(); }); focusOn(helm, () => .25 * lens.at + .75 * smooth(rig.t, 1.2, 2), 9); lens.deep = .1; soldier.pleads = 1; lens.wide = .026; lens.at = .45;
  lens.hunt = d => { const a = soldier.head.distanceTo(camera.position), at = [[0, a * .62], [.75, a * .86], [1.35, d * 1.22], [1.75, d * .95], [2, d]], t = rig.t; let i = 0; while (i < at.length - 1 && t > at[i + 1][0]) i++; if (i === at.length - 1) return d; const [t0, x] = at[i], [t1, y] = at[i + 1]; return x * (y / x) ** smooth(t, t0, t1); };
  yield 3.4;
  // 3. Without effort. The focus jumps to him, and the eye runs after him.
  act(king, 'cast', { blend: .2, rate: 2 }); yield () => king.t >= .1; king.rate = 1; yield () => king.t >= .55; go = true; thrown.x = p.x; thrown.z = p.z; soldier.throwTo(p.x, p.z, long); emit('swing', king, true); focusOn(him, d => .9 + d * .22, 13); lens.hunt = d => { const k = Math.min(1, t / .28); lens.wide = .024 - .003 * k; return d * (1 + .7 * (1 - k)); }; let t = 0, down = false;
  const fovHeld = rig.fov; king.lookRate = 1.6; rig.base.copy(soldier.pos); rig.aim.copy(rig.l); rig.p0.copy(rig.p); rig.way.set(p.x - king.x, 0, p.z - king.z).normalize(); lens.want = .9;
  reel.frame.push(dt => {
    if (down) return false; t += dt; const w = smooth(t, .05, .75), s = soldier.pos, a = Math.PI * smooth(t, 0, 1.15), far = 3.1 - .5 * smooth(t, 1, long), side = -Math.sin(a) * far * .9 - .55 * smooth(t, .6, 1.4), along = Math.cos(a) * far, y0 = rig.base.y;
    _cb.copy(s); rig.base.lerp(_cb, softly(dt, 8)); rig.base.y = y0 + (s.y - y0) * softly(dt, 11); _ce.copy(rig.base).addScaledVector(rig.way, along); _ce.x -= rig.way.z * side; _ce.z += rig.way.x * side; _ce.y = Math.max(.3, .62 + rig.base.y * .85 + .1 * Math.sin(t * 9) * (1 - smooth(t, long - .6, long)));
    rig.p.lerpVectors(rig.p0, _ce, w); _cl.copy(s).addScaledVector(rig.way, .5 * w); _cl.y = s.y * .8 + .16; rig.aim.lerp(_cl, softly(dt, 13)); rig.l.copy(rig.aim); rig.fov = fovHeld + (52 - fovHeld) * smooth(t, .1, .8); rig.roll = .05 * Math.sin(t * 7) * (1 - smooth(t, 1.2, long));
  });
  yield .2; king.look = null; yield () => ['lying', 'dead'].includes(soldier.state) || t > long + 1.2;
  // 4. No cut: on, and into his head.
  p.eye = thrown.look; down = true; const head = V(0, 0, 0), eye = V(0, 0, 0), look = V(0, 0, 0), boots = V(0, 0, 0), face = V(0, 0, 0), into = 1.55; t = 0; let inside = 0, hidden = false; rig.p0.copy(rig.p); rig.l0.copy(rig.l); const fov0 = rig.fov, roll0 = rig.roll;
  let up = 0, sway = 1; const first = dt => {            // what he sees; he lies on his side
    soldier.eye(eye, look); eye.y = Math.max(.15, eye.y); ankles(p, boots); boots.lerp(p.u.legs.map(l => boneAt(l.foot, 0, .02, 0, V(0, 0, 0))).sort((a, b) => a.distanceTo(eye) - b.distanceTo(eye))[0], .75); boneAt(p.u.head, 0, .08, .1, face); look.copy(boots); look.y += .03; look.lerp(face, up); const q = game.time; look.x += (Math.sin(q * 1.1) * .035 + Math.sin(q * 2.7) * .012) * sway; look.y += (Math.sin(q * .8 + 2) * .03 + Math.sin(q * 3.1) * .01) * sway; void dt;
  };
  focusOn(() => soldier.head, d => .5 + d * .25, 7); lens.wide = .021;
  reel.frame.push(dt => {
    if (inside < 0) return false; t += dt; first(dt); head.copy(soldier.head); thrown.look.copy(head); const k = clamp(t / into, 0, 1), s = k < 1 ? (k * k * (3 - 2 * k) * .45 + k ** 3.2 * .55) : 1;
    if (k < 1) { _cb.copy(head).addScaledVector(rig.way, -.95); _cb.y += .8; const a = (1 - s) ** 2, b = 2 * s * (1 - s), c = s * s; rig.p.set(0, 0, 0).addScaledVector(rig.p0, a).addScaledVector(_cb, b).addScaledVector(eye, c); rig.l.lerpVectors(rig.l0, head, smooth(k, 0, .4)).lerp(look, smooth(k, .5, .96)); }
    else { rig.p.copy(eye); rig.p.y += Math.sin(game.time * 1.9) * .004 * sway; rig.l.copy(look); }
    rig.fov = k < 1 ? THREE.MathUtils.lerp(THREE.MathUtils.lerp(fov0, 38, smooth(k, 0, .6)), 72, smooth(k, .62, 1)) : 72 - 30 * up; rig.roll = THREE.MathUtils.lerp(roll0, .5, smooth(k, .55, 1)) - .22 * up;
    if (!hidden && (k > .93 || rig.p.distanceTo(head) < .4)) { hidden = true; soldier.hideHead(true); } lens.tired = smooth(k, .7, 1); lens.edge = .75 * smooth(k, .72, 1); if (k < 1) lens.lids = .42 * Math.sin(Math.PI * smooth(k, .82, 1)) + .1 * smooth(k, .8, 1); if (k >= 1) inside = 1;
  });
  yield () => inside === 1;
  // 5. His eyes: two boots, his own hand, and somebody up there.
  focusOn(() => up > .4 ? face : boots, d => .55 + d * .4, 5); breathSound(.5, 1.1); lowThud(.5, 90, 46, .2); lowThud(.4, 80, 42, .2, .22); const blink = (n, most = 1, from = .1, to = .16) => during(n, k => { lens.lids = from + (to - from) * k + (most - from) * Math.sin(Math.PI * k); });
  soldier.reach(p); yield .5; blink(.34, .7); yield .75; breathSound(.45, 1.35, .95); lowThud(.45, 86, 44, .2); lowThud(.36, 78, 40, .2, .25);
  yield 1.0; during(.8, k => { up = k; }); yield 1.05; breathSound(.34, 1.7, .85); lowThud(.36, 80, 40, .22); lowThud(.28, 74, 38, .22, .34); during(.7, k => { lens.lids = .16 + .22 * k; });
  yield .75; during(1.1, k => { up = 1 - .75 * k; sway = 1 - k; lens.lids = .38 + .62 * k ** 1.4; lens.edge = .75 + .25 * k; lens.dark = smooth(k, .75, 1); }); yield .55; soldier.die(); yield .6; lowThud(.3, 70, 34, .3); lens.dark = 1; yield .55;
  // 6. Your own eyes, looking down at him.
  inside = -1; soldier.hideHead(false); hideOwnHead(); thrown.first = true; let since = 0, gaze = 0; rig.fov = 62; rig.roll = 0; p.eye = thrown.look; lens.lids = 0; lens.tired = 0; lens.edge = 0; lens.want = .55; focusOn(() => soldier.head, d => .8 + d * .5, 9);
  const mine = dt => { since += dt; const q = game.time; boneAt(p.u.head, 0, 0, 0, rig.p); const s = Math.sin(p.heading), c = Math.cos(p.heading); rig.p.x += s * .4; rig.p.z += c * .4; rig.p.y += .08 + Math.sin(q * 1.6) * .006; ankles(p, _cl); rig.l.copy(soldier.head).lerp(_cl, .4); rig.l.x += s * .3; rig.l.z += c * .3; rig.l.y += Math.min(.4, since * .04); rig.l.x += Math.sin(q * .9) * .015; if (gaze) rig.l.lerp(_cl.set(king.x, 1.1, king.z).sub(rig.p).normalize().multiplyScalar(2).add(rig.p), gaze); }; mine(0);
  reel.frame.push(mine); during(1.4, k => { lens.dark = 1 - k; }); lens.dark = 1; yield 1.95;
  // 7. You look up. He is still standing there, and he is waiting. And out again, over your shoulder.
  king.move = null; focusOn(helm, d => d * .5, 6); during(1.05, k => { gaze = k; }); yield 1.25;
  castOver(1.7); thrown.first = false;
}
everyFrame(62, () => {                                 // he never comes to you. You go to him.
  if (game.stage !== 'dare' || reel.on || net.guest || still()) return; if (players.some(p => !p.dead && (Math.hypot(p.x - PLACE.stand.x, p.z - PLACE.stand.z) < 7 || p.z < PLACE.stand.z + 4))) beginEntrance(game.tries > 0);
});

// ----- The gate -----
const slam = { due: false, wait: 0 };
on('stage', s => { slam.due = s === 'fight' && (gateOpen.k > 0 || gateOpen.going); slam.wait = .3; if (s === 'town') gateOpen.now(true); });
function slamGate() { if (gateOpen.k <= 0 || gateOpen.slam) return; gateOpen.going = false; gateOpen.slam = .001; play1('swing', { vol: .8, rate: .45, vary: 0, room: 1 }); }
everyFrame(39, dt => {                                 // everybody who still breathes must be inside; whoever is late is pushed in
  if (!slam.due || still()) return; const p = me(), line = HALL.south - 1; if (!p.dead && p.z > line) { p.z += (line - .25 - p.z) * softly(dt, 14); p.x = clamp(p.x, -2.6, 2.6); }
  if ((slam.wait -= dt) < 0 && players.every(q => q.dead || q.z < line)) { slam.due = false; slamGate(); }
});
on('gateSlammed', () => {
  boom(); shake(.95); kick(0, .05); for (const f of fires) if (f.z < 2) f.k = Math.min(f.k, .12);
  for (let i = 0; i < 9; i++) puff((i - 4) * .8, .3 + Math.random() * 8 * (1 - Math.abs(i - 4) / 7), -.8, 12, .3, 0, .3, -3.4, 2.6, .9, .3);      // dust shot out of every joint
  for (let y = .5; y < 9; y += 1.1) puff(0, y, -.8, 10, .15, 0, -.3, -4.4, 2.2, .8, .4); puff(0, 8.6, -4.4, 26, 1.6, 0, -1.6, -.4, 3, .7, .55); for (const s of [-1, 1]) puff(s * 3.2, .2, -4.4, 30, .7, -s * .6, .6, -2, 2.8, .9, .3);
});
