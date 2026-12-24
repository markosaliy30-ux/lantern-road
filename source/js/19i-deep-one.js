// ---------- The Deep One ----------
// Our own Umibozu: black, smooth, bald, as tall as a cathedral, two pale eyes and no mouth. It sits in the pit with its face
// turned up, so that whoever comes down takes it for the floor. It harms nobody. Asked, it tells how the kingdoms came to be.
const DEEP_ONE = { x: VALE.pit.x + 7, y: valeFloor(VALE.pit.x + 7, VALE.pit.z + 5) + 16, z: VALE.pit.z + 5, tall: 64, hear: 46 }, TILT = -1.05;      // y: the root of the neck
const deepOne = { shore: false, t: 0, x: DEEP_ONE.x, y: DEEP_ONE.y, z: DEEP_ONE.z, heading: Math.PI / 2, nod: TILT, open: 0, gaze: [0, 0], kit: null, wait: 30, night: false, near: 99, told: 0, seq: 0, heard: 0, busy: 0 };
const TALE = [
  'You carry a light. So did they. Come nearer, little one. Nobody has asked me anything in nine hundred years.',
  'There was one land once, and one road through it, and no night. I walked there. The hills you know are where I set down my feet.',
  'Four sisters were given the land to keep. Then the dark was born, and they quarrelled. Each of them would have the day. None would have the night.',
  'The first hung lanterns along her road, and shut the Last Gate at the end of it. The Gate was not built to keep you in. It was built so that the dark would not hear you laughing.',
  'The second went south and west, and raised a castle so high that its spire holds the sun before morning does. She climbed it to see the day come. She has not come down.',
  'The third went south and east, to the elves under the leaves and the dwarves under the stone, and a dragon lay down at her door like a dog. They will tell you why it is in chains. Ask them, then, why the lock is on the inside.',
  'The fourth stayed here, in the green vale, and would not quarrel. So the night came to her, all of it, and she held it in her arms. It filled the valley to the brim. You call it a lake.',
  'I kept her door. I keep it still. What swims here is only what she dreams. Go up now, little light, and go slowly. If you see your own sun again, tell it that she asked after it.'
];
// ----- The words: they come up one by one, as if from a long way down -----
const taleBox = document.createElement('div'); taleBox.id = 'tale'; taleBox.setAttribute('role', 'status'); document.body.append(taleBox);
{ const st = document.createElement('style'); st.textContent = '#tale{position:fixed;left:50%;bottom:17%;width:min(700px,86vw);transform:translateX(-50%);text-align:center;pointer-events:none;z-index:2;font:500 clamp(17px,2.5vw,27px)/1.5 Georgia,serif;color:#d6e6e2;text-shadow:0 0 18px #02080a,0 2px 5px #000;transition:opacity 2.2s} #tale span{opacity:0;animation:rise-word 1.6s both} @keyframes rise-word{0%{opacity:0;transform:translateY(7px);filter:blur(5px)}100%{opacity:1}} body.menu #tale,body.vision #tale{visibility:hidden}'; document.head.append(st); }
function tellTale(text) {
  const words = text.split(' '); taleBox.textContent = ''; taleBox.style.opacity = 1; let at = .2;
  for (const w of words) { const s = document.createElement('span'); s.textContent = w; s.style.display = 'inline-block'; s.style.animationDelay = at.toFixed(2) + 's'; at += .13 + w.length * .022 + (/[.,]$/.test(w) ? w.endsWith('.') ? .75 : .3 : 0); taleBox.append(s, ' '); }
  deepOne.busy = at + 3.6; deepOne.fade = 2.4;
}
const skullAt = [0, 0, 0], skullGap = a => { const u = deepOne, b = -Math.sin(u.nod) * 12; skullAt[0] = u.x - Math.sin(u.heading) * b; skullAt[1] = u.y + Math.cos(u.nod) * 12; skullAt[2] = u.z - Math.cos(u.heading) * b; return Math.hypot(a.x - skullAt[0], (a.base || 0) - skullAt[1], a.z - skullAt[2]); };      // from the middle of its head
const mayAsk = (a = mine) => !!a.dive && !(a.down > 0) && !deepOne.shore && skullGap(a) < DEEP_ONE.hear;
// The greet key. One telling for the whole company: the host counts, and everyone who is near reads the same words.
function askDeepOne(a = hero) { if (!mayAsk(a)) return false; if (net.guest && a === mine) return true; if (deepOne.wait2 > 0) return true; const words = TALE[deepOne.told % TALE.length]; deepOne.told++; deepOne.seq++; deepOne.wait2 = 3 + words.length * .062; return true; }

// ----- Its body -----
// A tube through points, with a thickness at each.
function stalk(pts, thick, seg = 10, steps = 12) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), pos = [], uv = [], idx = [], n = seg + 1, f = c.computeFrenetFrames(steps, false);
  for (let i = 0; i <= steps; i++) { const t = i / steps, p = c.getPointAt(t), k = t * (thick.length - 1), a = Math.min(thick.length - 2, Math.floor(k)), r = thick[a] + (thick[a + 1] - thick[a]) * smooth(k - a, 0, 1); for (let j = 0; j <= seg; j++) { const w = j / seg * Math.PI * 2, x = Math.cos(w) * r, y = Math.sin(w) * r, N = f.normals[i], B = f.binormals[i]; pos.push(p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y); uv.push(j / seg * 3, t * 6); } }
  for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const EYE = { x: 5, y: 10.4, z: 9.1, r: 3.4 };
function buildDeepOne() {
  const root = new THREE.Group(), head = new THREE.Group(), INK = 0x5c676b, flat = geo => { const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3), C = new THREE.Color(); for (let i = 0; i < p.count; i++) { C.set(INK).multiplyScalar(.75 + .35 * n.getY(i) + .12 * Math.sin(p.getX(i) * .9 + p.getY(i) * .7) * Math.sin(p.getZ(i) * .8)); c.set([C.r, C.g, C.b], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo; };
  // The light of its own eyes on its brow and cheeks: the only thing that shows how large the rest of it is.
  const lit = (geo, on) => { const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count); if (on) for (let i = 0; i < p.count; i++) for (const s of [-1, 1]) { const x = s * (EYE.x + 1.2) - p.getX(i), y = EYE.y - p.getY(i), z = EYE.z + 5.5 - p.getZ(i), l = Math.hypot(x, y, z); a[i] += Math.max(0, (x * n.getX(i) + y * n.getY(i) + z * n.getZ(i)) / l) * 26 / (l * l + 5) * smooth(p.getZ(i), -4, 4); } geo.setAttribute('aGlow', new THREE.BufferAttribute(a, 1)); return geo; };
  const up = rows => hulk(rows, 32, 2).applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2));      // sections by height: half width, back, front
  const skull = up(Array.from({ length: 19 }, (_, i) => { const y = -4 + 30 * (1 - Math.cos(i / 18 * Math.PI)) / 2, t = clamp((y - 12.5) / 13.5, -1.3, 1), r = t > 0 ? 12 * Math.sqrt(1 - t * t) : 12 - 2.9 * smooth(-t, .1, 1.25); return [y, Math.max(.05, r * .97), Math.max(.05, r * 1.03), Math.max(.05, r * .93)]; }));
  const trunk = [up([[-60, 9, 7, 7], [-46, 12, 8, 8], [-32, 14, 8.4, 8.4], [-20, 19.5, 9, 9], [-12.5, 19, 9, 8.6], [-8, 16.2, 9, 8.4], [-4, 12, 9, 8.2], [0, 9.4, 9, 8], [3, 8, 8, 7]])];
  for (const s of [-1, 1]) {                            // long smooth arms, the hands lying open in the silt before it
    trunk.push(stalk([[s * 14, -13, 0], [s * 21, -20, 1], [s * 24, -34, 5], [s * 19, -42, 17], [s * 13, -43, 29]], [6.4, 6, 4.2, 3.7, 2.8, 3.2], 14, 18)); for (let i = 0; i < 4; i++) trunk.push(stalk([[s * 13 + (i - 1.5) * 1.5, -43, 28], [s * 12 + (i - 1.5) * 3, -41.5, 35], [s * 11 + (i - 1.5) * 4, -43.5, 42 - Math.abs(i - 1.4) * 2]], [1.5, 1.2, .5], 8, 7));
  }
  const deepInk = deepMaterial({ vertexColors: true, grain: .5, rough: .22, side: THREE.DoubleSide, spots: true, glow: 0x9fc4bc }), dryInk = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x141414, side: THREE.DoubleSide }), deepPale = deepMaterial({ vertexColors: true, glow: .5, grain: .16, rough: .12 }), dryPale = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const inks = [], pales = [], ink = (geo, on) => { const m = new THREE.Mesh(lit(flat(geo), on === head), deepInk); inks.push(m); on.add(m); return m; };
  ink(mergeGeometries(trunk), root); ink(skull, head); root.add(head);
  const eyes2 = [-1, 1].map(s => {
    const hole = new THREE.Group(); hole.position.set(s * EYE.x, EYE.y, EYE.z); hole.rotation.y = s * .26; hole.rotation.x = -.04; head.add(hole);
    const ball = new THREE.SphereGeometry(EYE.r, 40, 40).rotateX(Math.PI / 2), p = ball.attributes.position, c = new Float32Array(p.count * 3), C = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(Math.hypot(x, y), p.getZ(i)), w = Math.atan2(y, x), ray = .5 + .5 * Math.sin(w * 23 + Math.sin(w * 9) * 2); C.set(0xdfe9dd).lerp(new THREE.Color(0xa8bcb4), (1 - smooth(a, .66, .78)) * (.55 + .4 * ray)).lerp(new THREE.Color(0xeaf4e4), (1 - smooth(a, .3, .42)) * .5).lerp(new THREE.Color(0x10181c), (1 - smooth(a, .2, .235))).lerp(new THREE.Color(0x5c6c6a), smooth(a, .9, 1.35) * .7); c.set([C.r, C.g, C.b], i * 3); }
    ball.setAttribute('color', new THREE.BufferAttribute(c, 3)); const eye = new THREE.Mesh(ball, deepPale); pales.push(eye); hole.add(eye);
    const lid = t0 => new THREE.SphereGeometry(EYE.r * 1.07, 26, 9, Math.PI, Math.PI, t0, Math.PI / 2 + .03).rotateY(Math.PI), top = ink(lid(0), hole), low = ink(lid(Math.PI / 2 - .03), hole);
    const brow = ink(put3(new THREE.TorusGeometry(EYE.r * 1.08, .62, 8, 28), 0, 0, .35), hole); return { hole, eye, top, low, brow };
  });
  root.traverse(o => { o.frustumCulled = false; }); return { root, head, eyes: eyes2, under: true, look(under) { if (this.under === under) return; this.under = under; for (const m of inks) m.material = under ? deepInk : dryInk; for (const m of pales) m.material = under ? deepPale : dryPale; }, pale: deepPale, ink: deepInk, dry: dryPale, rings: null };
}

// ----- What the host decides: whether it rises tonight, and before whom -----
function deepOneMind(dt) {
  const u = deepOne; u.t += dt; u.wait2 = Math.max(0, (u.wait2 || 0) - dt);
  if (u.shore) { if (u.t > 62) { u.shore = false; u.t = 0; u.wait = 1e9; } return; }
  const night = day.dark > .8; if (night !== u.night) { u.night = night; if (night) u.wait = Math.random() < .6 ? 15 + Math.random() * 50 : 1e9; }
  if (!night) return; u.wait -= dt; if (u.wait > 0) return;
  const a = company().find(a => inVale(a) && !a.dive && !(a.down > 0) && valeShore(a.x, a.z) < 45); if (!a || company().some(b => b.dive && (b.base || 0) < -12)) { u.wait = 4; return; }      // nobody watching, or somebody down there with it
  deepOneRises(a);
}
function deepOneRises(a) {
  let x = a.x, z = a.z; const l = Math.hypot(VALE.x - x, VALE.z - z), dx = (VALE.x - x) / l, dz = (VALE.z - z) / l; for (let i = 0; i < 160 && (i < 62 || valeFloor(x, z) > -40); i++) { x += dx; z += dz; }
  Object.assign(deepOne, { shore: true, t: 0, sx: x, sz: z, sh: Math.atan2(a.x - x, a.z - z) });
}
const packDeepOne = () => ({ d: [deepOne.shore ? 1 : 0, near2(deepOne.t), near2(deepOne.sx || 0), near2(deepOne.sz || 0), near2(deepOne.sh || 0), deepOne.told, deepOne.seq], w: watcher.who ? watcher.who === mine ? 0 : watcher.who.id : -1 });
function heardDeepOne(m) { watcher.who = num(m.w) && m.w >= 0 ? byId(m.w) || null : null; const s = m.d, u = deepOne; if (!Array.isArray(s) || !s.slice(0, 7).every(num)) return; u.shore = !!s[0]; if (Math.abs(u.t - s[1]) > .5) u.t = s[1]; u.sx = clamp(s[2], -1100, -400); u.sz = clamp(s[3], -400, 300); u.sh = s[4]; u.told = Math.max(0, Math.floor(s[5])); u.seq = s[6]; if (u.met === undefined) { u.met = true; u.heard = u.seq; } }

// ----- Each frame -----
function updateDeepOne(dt, time) {
  updateWatcher(dt, time); updateSleeper(dt, time);
  const u = deepOne; if (net.guest) u.t += dt; else deepOneMind(dt); if (!inVale(mine)) { if (u.kit) u.kit.root.visible = false; return; }
  if (u.seq !== u.heard) { u.heard = u.seq; if (u.told > 0 && mayAsk()) { tellTale(TALE[(u.told - 1) % TALE.length]); if (sound.ctx && sound.on) { playFrom('gr-sleep', u.x, u.z, .8, 120, { rate: .2, dull: .3 }); playFrom('under', u.x, u.z, .7, 120, { rate: .4, dull: .4 }); } } }
  if (u.busy > 0) { u.busy -= dt; if (u.busy < u.fade) taleBox.style.opacity = 0; if (u.busy <= 0) taleBox.textContent = ''; }
  if (!net.guest) for (const a of company()) if (mayAsk(a) && u.open > .3) a.spared = Math.max(a.spared || 0, 3);      // nothing hunts before its face
  const under = underNow(), up = u.shore ? smooth(u.t, 0, 17) * (1 - smooth(u.t, 46, 62)) : 0;
  if (giantBodies) giantBodies.above = u.shore && up > 0; const e = camera.position, d = Math.hypot(e.x - u.x, e.y - u.y - 12, e.z - u.z); u.near = d;
  if (!u.kit) { if (!(under && Math.hypot(e.x - DEEP_ONE.x, e.z - DEEP_ONE.z) < 170 || u.shore)) return; u.kit = buildDeepOne(); scene.add(u.kit.root); }
  const k = u.kit; k.look(under); let who = null, gap = Infinity;
  for (const a of company()) if (inVale(a)) { const g = skullGap(a); if (g < gap) { gap = g; who = a; } }
  if (u.shore) { u.x = u.sx; u.z = u.sz; u.y = -46 + 51.5 * up; u.heading = u.sh; u.nod += (.06 - u.nod) * Math.min(1, dt); }
  else {
    if (u.x !== DEEP_ONE.x) { u.x = DEEP_ONE.x; u.y = DEEP_ONE.y; u.z = DEEP_ONE.z; u.nod = TILT; u.open = 0; }
    u.y = DEEP_ONE.y + Math.sin(time * .22) * .5; if (who && gap < 70 && u.open > .4) { const dx = who.x - u.x, dz = who.z - u.z, flat = Math.hypot(dx, dz), want = -clamp(Math.atan2((who.base || 0) - u.y - 14, flat), .1, 1.25); if (flat > 5) u.heading += clamp(angleGap(Math.atan2(dx, dz), u.heading), -.5, .5) * .22 * dt; u.nod += clamp(want - u.nod, -.4, .4) * .3 * dt; }
  }
  const seen = u.shore ? up > .55 : gap < 27 || gap < 62 && u.open > .1 || (u.linger = gap < 48 ? (u.linger || 0) + dt : 0) > 40; u.open = clamp(u.open + (seen ? u.open < .16 ? .035 : .2 : -.12) * dt, 0, 1);      // first a crack of light in what you took for stone; then all of it
  if (under ? d > 150 : !u.shore) { k.root.visible = false; return; }
  k.root.visible = true; k.root.position.set(u.x, u.y, u.z); k.root.rotation.y = u.heading; k.head.rotation.x = u.nod; k.root.updateMatrixWorld(true);
  const blink = (time * .107) % 1 > .975 ? 1 - Math.abs(((time * .107) % 1 - .9875) / .0125) : 0;
  k.eyes.forEach((q, i) => { const o = smooth(u.open - (i ? .12 : 0), 0, i ? .88 : 1) * (1 - blink * .95), at = who ? q.hole.worldToLocal(V(who.x, (who.base || 0) + (who.dive ? 0 : 1.6), who.z)).normalize() : V(0, 0, 1); q.top.rotation.x = -o * 1.02; q.low.rotation.x = o * 1.2; q.gx = (q.gx || 0) + (clamp(at.x, -.5, .5) - (q.gx || 0)) * Math.min(1, dt * 1.6); q.gy = (q.gy || 0) + (clamp(at.y, -.45, .45) - (q.gy || 0)) * Math.min(1, dt * 1.6); q.eye.rotation.set(-q.gy, q.gx, 0); q.eye.visible = o > .004; });
  const o1 = smooth(u.open, .1, 1) * (1 - blink * .9), beat = .92 + .08 * Math.sin(time * .6); k.pale.glow.value.setRGB(.62, .74, .7).multiplyScalar(beat); k.ink.glow.value.setRGB(.035, .055, .052).multiplyScalar(o1 * beat); k.dry.color.setRGB(.5, .6, .58);
  // It is solid: nobody swims into its head.
  if (mine.dive && !u.shore) { const h = k.head.localToWorld(V(0, 12, 0)), x = mine.x - h.x, y = (mine.base || 0) - h.y, z = mine.z - h.z, l = Math.hypot(x, y, z), r = 13.6; if (l < r && l > .01) { mine.x = h.x + x / l * r; mine.base = h.y + y / l * r; mine.z = h.z + z / l * r; } }
  if (u.shore) shoreWater(k, up, dt); else if (k.rings) k.rings.visible = false;
}
// Where it breaks the water: slow rings going out, and water running off its head.
function shoreWater(k, up, dt) {
  const u = deepOne; if (!k.rings) { k.rings = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.975, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fb8bc, transparent: true, depthWrite: false })); k.rings.add(m); } scene.add(k.rings); }
  k.rings.visible = up > .2 && !underNow(); k.rings.position.set(u.x, .12, u.z); k.rings.children.forEach((m, i) => { const t = (u.t * .07 + i / 4) % 1; m.scale.setScalar(12 + 46 * t); m.material.opacity = .2 * (1 - t) * smooth(t, 0, .12) * smooth(up, .2, .5); });
  if (u.t > 6 && u.t < 24 && Math.random() < dt * 9) { const a = Math.random() * 6.28; burst(V(u.x + Math.sin(a) * 11, Math.min(u.y + 9 + Math.random() * 4, 12), u.z + Math.cos(a) * 11), 0x6f8a90, 3, .6); }
}

// ---------- The Watcher ----------
// It never comes, and it never does anything. Two eyes, a little brighter than the water, at the edge of the view: turn to them
// and there is only water. Over many minutes they are nearer. The host only says whom it watches; that one's own screen does the rest.
const watcher = { who: null, turn: 40, near: 0, on: false, t: 0, wait: 25, life: 0, show: 0, call: 50, at: V(0, 0, 0), root: null, omen: 0, seen: 0 };
const WATCH_CALLS = [['gr-sniff', .24, .5], ['helpme2', .3, .42], ['lantern3', .27, .42], ['scream5', .17, .3], ['ragged2', .24, .6], ['gr-growl2', .22, .4]], sideWay = V(0, 0, 0), frontWay = V(0, 0, 0);
function watcherMind(dt) { const w = watcher; w.turn -= dt; const deepEnough = a => inDeep(a) && (a.base || 0) < -14; if (w.who && (!company().includes(w.who) || !deepEnough(w.who) && w.turn < 0)) w.who = null; if (w.turn > 0) return; w.turn = 150 + Math.random() * 150; const list = company().filter(deepEnough); w.who = list.length ? list[Math.floor(Math.random() * list.length)] : null; if (!w.who) w.turn = 6; }
function watcherCalls(loud = 1) { const w = watcher, back = yaw + (Math.random() - .5) * 1.1, r = 7 + 10 * (1 - w.near), c = WATCH_CALLS[Math.floor(Math.random() * WATCH_CALLS.length)]; w.called = (w.called || 0) + 1; if (sound.ctx && sound.on) playFrom(c[0], mine.x + Math.sin(back) * r, mine.z + Math.cos(back) * r, c[2] * 2.2 * loud, 60, { rate: c[1], dull: .45 }); }
function updateWatcher(dt, time) {
  const w = watcher; if (!net.guest) watcherMind(dt); const his = w.who === mine && underNow() && inDeep(mine) && mine.base < -14;
  w.near = clamp(w.near + (his ? dt / 420 : -dt / 300), 0, 1);      // seven minutes, all told
  if (!w.root) { if (!his) return; w.root = new THREE.Group(); const m = w.mat = new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false }); w.eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9).scale(.3, .21, .06), m); e.position.x = s * .92; e.rotation.z = s * .16; w.root.add(e); return e; }); w.root.visible = false; scene.add(w.root); }
  // A sound at your back, now and then; and nearly always when something worse has begun to listen.
  if (his) { let worse = false; for (const g of giants) if ((g.state === 'rest' || g.state === 'notice') && g.wary > .14 && g.away < 90) worse = true; if (worse && w.omen <= 0 && Math.random() < .85) { w.omen = 70; watcherCalls(1.25); } else if (worse && w.omen <= 0) w.omen = 70; w.omen -= dt; w.call -= dt; if (w.call < 0 && chase < .1) { w.call = 45 + Math.random() * 70 * (1.3 - w.near); watcherCalls(); } }
  const c = camera.position;
  if (!w.on) {
    w.show = Math.max(0, w.show - dt * 9); w.wait -= dt * (his && chase < .1 ? 1 : 0);
    if (w.wait <= 0 && his) {                          // at the very edge of what you see, in open water, a little below or above
      w.wait = 1.5; camera.getWorldDirection(frontWay); const side = Math.random() < .5 ? -1 : 1, half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), way = Math.atan2(frontWay.x, frontWay.z) - side * half * .84, r = 30 - 17 * w.near, x = c.x + Math.sin(way) * r, z = c.z + Math.cos(way) * r, y = clamp(c.y + frontWay.y * r + (Math.random() - .5) * r * .35, VALE.bed + 4, -12);
      if (valeFloor(x, z) < y - 2 && deepGap(x, y, z) > 1.5) { w.at.set(x, y, z); w.on = true; w.t = 0; w.life = 4 + Math.random() * 6; w.seen++; }
    }
  } else {
    w.t += dt; sideWay.copy(w.at).sub(c); const l = sideWay.length(); camera.getWorldDirection(frontWay); const off = Math.acos(clamp(frontWay.dot(sideWay) / l, -1, 1)), edge = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) * .56;
    if (off < edge || l < 7 || w.t > w.life || !his) { if (off < edge) w.met = (w.met || 0) + 1; w.on = false; w.wait = (16 + Math.random() * 34) * (1.25 - .6 * w.near); if (off > 1.5 && Math.random() < .5) watcherCalls(.8); }      // looked at: gone
    w.show = Math.min(1, w.show + dt * .55);
  }
  w.root.visible = w.show > .01 && underNow(); if (!w.root.visible) return; w.root.position.copy(w.at); w.root.lookAt(c); const blink = (time * .23) % 1 > .97 ? .08 : 1; for (const e of w.eyes) e.scale.set(1.15, blink, 1);
  hazeAt(w.at.y, w.mat.color); w.mat.color.multiplyScalar(1.5); w.mat.color.r += .012; w.mat.color.g += .026; w.mat.color.b += .026; w.mat.opacity = w.show * .8;
}

// ---------- The Sleeper ----------
// At the very bottom, against the eastern wall of the pit: something older than the vale, asleep with its knees drawn up. It only
// breathes. If you are loud, one eye half opens, finds you, and after a while closes again. It never moves otherwise.
const sleeper = { x: VALE.pit.x + 36, y: valeFloor(VALE.pit.x + 36, VALE.pit.z - 8) + .4, z: VALE.pit.z - 8, turn: -Math.PI / 2 + .25, open: 0, kit: null };
function buildSleeper() { return aside(9015, () => {
  const k = beastKit(1, 1), HIDE = 0x4d5a4a, DARK = 0x252d28, PALE = 0x7d8a72, P = Math.PI, skin = (x, y, z, ny) => blend3(HIDE, DARK, .5 + .5 * Math.sin(x * 1.3 + Math.sin(y * .9) * 2) * Math.sin(z * 1.1 + y * .7)).lerp(new THREE.Color(PALE), clamp(ny, 0, 1) * .25);
  const chest = k.bone(0, 0, 9, -2), head = k.bone(chest, 0, 16.5, 1.5), upright = (rows, seg = 22, bump = null) => hulk(rows, seg, 3, bump).applyMatrix4(new THREE.Matrix4().makeRotationX(-P / 2)), folds2 = (a, z) => .04 * Math.sin(z * 2.4 + Math.sin(a * 3)) + .03 * Math.sin(a * 7);
  k.add(upright([[-2, 9, 7, 6], [2, 8.5, 7.5, 6], [7, 7.4, 6.8, 5.4], [12, 8.2, 6, 5], [15.5, 7.4, 4.6, 4.4], [18, 3.6, 3, 3.4], [19, 2.6, 2.4, 2.8]], 24, folds2), skin, chest);
  k.add(put3(hulk([[-7.6, .4, .8, .5], [-6, 2.2, 2.8, 2], [-3, 3.9, 4.3, 3], [0, 4.4, 4.4, 3.4], [2.6, 3.7, 3.4, 3.2], [4.6, 2.4, 1.8, 2.8], [5.6, 1, .8, 1.6]], 24, 4, (a, z) => .07 * Math.max(0, Math.sin(a)) * Math.cos(a * 3) + .03 * Math.sin(z * 3 + a * 4)), 0, 21.4, 2.4, .3), skin, head);      // the skull runs far back, in three low lobes
  for (const s of [-1, 1]) {
    k.add(stalk([[s * 7, 15, -1], [s * 11.5, 11, 2], [s * 11, 6, 7], [s * 8.5, 9.4, 11]], [2.9, 2.4, 1.9, 1.6], 12, 18), skin, 0); for (let i = 0; i < 4; i++) { const a = -.5 + i * .33; k.add(stalk([[s * (8.4 - i * .8), 9.4, 11 + i * .1], [s * (7.6 - i * 1.2), 9.4, 13.6], [s * (7 - i * 1.4), 6.2, 15.4 + a]], [.95, .72, .5], 8, 9), skin, 0); k.add(put3(fang(.42, 2.6), s * (7 - i * 1.4), 6.6, 15.3 + a, P * .94), 0x20231c, 0); }      // hands on its knees
    k.add(stalk([[s * 5, 1, 0], [s * 8, 7.5, 8.5], [s * 7.6, 8.4, 11.4], [s * 7.4, 3, 12.5], [s * 7.6, -.6, 13.4]], [3.6, 3, 2.6, 2, 1.7], 12, 20), skin, 0); for (let i = 0; i < 3; i++) k.add(stalk([[s * 7.6, -.3, 13], [s * (6.2 + i * 1.5), .4, 16], [s * (5.8 + i * 1.9), -.6, 18.6]], [1.5, 1, .25], 8, 8), skin, 0);
    // Wings, folded about it like the walls of a tent, ragged at the foot
    const ribs = [[[2.5, 17, -4], [9, 27, -7], [13, 20, -2], [14.5, -1, 5]], [[2.5, 16, -4.4], [12, 25, -9], [17, 16, -6], [18, -1, -1]], [[2.5, 15, -4.8], [11, 22, -12], [15.5, 13, -12], [16, -1, -9]]].map(r => r.map(([x, y, z]) => [s * x, y, z])); for (const r of ribs) k.add(stalk(r, [1, .8, .5, .2], 7, 16), DARK, 0);
    for (let q = 0; q < 2; q++) { const A = new THREE.CatmullRomCurve3(ribs[q].map(p => V(...p))).getPoints(12), B = new THREE.CatmullRomCurve3(ribs[q + 1].map(p => V(...p))).getPoints(12), n = 12; const a = [], e = []; for (let i = 0; i <= n; i++) { a.push([A[i].x, A[i].y + (i === n ? 1.5 : 0), A[i].z]); e.push([B[i].x, B[i].y + (i === n ? 2.5 : 0), B[i].z]); } k.add(finOf(a, e), (x, y, z) => blend3(DARK, HIDE, .25 + .2 * Math.sin(y * 1.4 + x)), 0); }
    for (const [y, z, r] of [[22.9, 6.1, .42], [21.6, 6.9, .3], [23.6, 4.6, .34]]) k.add(put3(new THREE.TorusGeometry(r, r * .3, 5, 10), s * (z > 6.5 ? 2.1 : 2.9), y, z, 0, s * .7), DARK, head);      // eyes long shut
  }
  // What hangs where a mouth should be, each limb with a life of its own.
  k.parts.beard = []; for (let i = 0; i < 11; i++) { const u = (i - 5) / 5, x = u * 2.5, z = 7.3 - Math.abs(u) * 1.1 + (i % 2 ? .5 : 0), L = between(7, 11.5), b = []; for (let j = 0; j < 5; j++) b.push(k.bone(j ? b[j - 1] : head, x * (1 + j * .16), 19.2 - j * L / 5, z + Math.sin(j * .9) * .5)); const first = k.bones.indexOf(b[0]); k.add(stalk([0, 1, 2, 3, 4, 5].map(j => [x * (1 + j * .16), 19.6 - j * L / 5, z + Math.sin(j * .9) * .5]), [.85, .74, .6, .42, .24, .06], 8, 16), skin, (X, y) => { const t = clamp((19.2 - y) / (L / 5) - .3, 0, 4), q = Math.floor(t); return [first + q, first + Math.min(4, q + 1), t - q]; }); k.parts.beard.push(b); }
  k.done(); const g = k.parts, hole = g.hole = new THREE.Group(); hole.position.copy(head.worldToLocal(V(-3.1, 22.2, 5.4))); hole.rotation.set(-.05, -.5, .12); head.add(hole);
  const ball = new THREE.SphereGeometry(1.75, 32, 32).rotateX(P / 2), p = ball.attributes.position, c = new Float32Array(p.count * 3), C = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(Math.hypot(x, y), p.getZ(i)), ray = .5 + .5 * Math.sin(Math.atan2(y, x) * 31); C.set(0xb59a3c).lerp(new THREE.Color(0x5f6b2a), smooth(a, .3, .9) * (.6 + .4 * ray)); c.set([C.r, C.g, C.b], i * 3); } ball.setAttribute('color', new THREE.BufferAttribute(c, 3)); 
  const slit = new THREE.RingGeometry(.001, 1, 40, 8), sp = slit.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), a = x * .72, e = sp.getY(i) * .16 * (1 + .5 * Math.cos(x * 3)); sp.setXYZ(i, 1.79 * Math.sin(a) * Math.cos(e), 1.79 * Math.sin(e), 1.79 * Math.cos(a) * Math.cos(e)); } slit.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sp.count * 3).fill(.006), 3));      // the pupil lies across, like a goat's
  g.eye = new THREE.Mesh(mergeGeometries([ball, slit]), beastLamp()); hole.add(g.eye);
  const lid = t0 => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.92, 22, 8, P, P, t0, P / 2 + .04).rotateY(P), deepMaterial({ color: 0x3a453a, grain: .2, side: THREE.DoubleSide })); hole.add(m); return m; }; g.top = lid(0); g.low = lid(P / 2 - .04); return k;
}); }
function updateSleeper(dt, time) {
  const u = sleeper, c = camera.position, d = Math.hypot(c.x - u.x, c.y - u.y - 14, c.z - u.z), near = underNow() && d < 85; if (!u.kit) { if (!near) return; u.kit = buildSleeper(); giantBodies ? giantBodies.root.add(u.kit.root) : scene.add(u.kit.root); }
  const k = u.kit; k.root.visible = near; if (!near) return; k.root.position.set(u.x, u.y, u.z); k.root.rotation.y = u.turn; const breath = Math.sin(time * .34), deepIn = breath * Math.abs(breath);
  let loud = 0, who = null, gap = Infinity; for (const a of company()) if (inDeep(a)) { const r = Math.hypot(a.x - u.x, a.base - u.y - 15, a.z - u.z), n = divesLoud(a) * Math.max(0, 1 - r / 44); if (n > loud) loud = n; if (r < gap) { gap = r; who = a; } }
  u.woken = Math.max(0, (u.woken || 0) + (loud > .3 ? dt * 1.2 : -dt * .12)); if (u.woken > 1.6) u.woken = 1.6; const was = u.open; u.open += ((u.woken > .7 ? .5 : 0) - u.open) * Math.min(1, dt * .55); if (u.open > .12 && was <= .12) playFrom('gr-sleep', u.x, u.z, 1.6, 110, { rate: .17, dull: .5 });
  if (u.open > .3 && who === mine) dreadAt.hush = Math.max(dreadAt.hush, .8);
  k.bones[1].scale.set(1 + .018 * deepIn, 1 + .008 * deepIn, 1 + .03 * deepIn); k.bones[2].rotation.x = .16 + .02 * breath; k.parts.beard.forEach((b, i) => b.forEach((q, j) => q.rotation.set(.05 * Math.sin(time * .5 - j * .8 + i * 1.9) + .03 * breath, 0, .06 * Math.sin(time * .37 - j * .7 + i * 2.7))));
  const g = k.parts, at = who ? g.hole.worldToLocal(V(who.x, who.base, who.z)).normalize() : V(0, 0, 1); g.top.rotation.x = -u.open * 1.25; g.low.rotation.x = u.open * .5; u.gx = (u.gx || 0) + (clamp(at.x, -.45, .45) - (u.gx || 0)) * Math.min(1, dt * .9); u.gy = (u.gy || 0) + (clamp(at.y, -.3, .4) - (u.gy || 0)) * Math.min(1, dt * .9); g.eye.rotation.set(-u.gy, u.gx, 0); g.eye.visible = u.open > .004; g.eye.material.glow.value.setScalar(.5);
  u.snore = (u.snore ?? 3) - dt; if (u.snore < 0) { u.snore = 18; playFrom('gr-sleep', u.x, u.z, .7, 75, { rate: .24, dull: .35 }); }
}
