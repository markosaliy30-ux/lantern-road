// ---------- How bodies move: poses in time, arms and legs that reach, feet that stay where they were put ----------
// Everything is measured in the body's own 1.86 m, seen from itself: x to its left (its right hand is -x), z ahead.
//   r    right hand (from the waist, turning with the chest)    b where the weapon points    e where its edge looks
//   s    how far up the haft that hand holds                   two  1: the left hand holds the same haft (at a.gripL)
//   l    left hand on its own, lw how much    lb / le the second blade in it
//   t    chest: bend forward, turn to its left, lean to its right    y  hips lower    h  hips shifted [x, z]
//   f    where the feet want to stand [right x, z, left x, z]   fy  toes out   k  how high each foot is held
//   hd   head on top of looking about [nod, turn, tilt]
const FIELDS = { r: 3, b: 3, e: 3, t: 3, y: 1, h: 2, f: 4, fy: 2, k: 2, two: 1, s: 1, l: 3, lb: 3, le: 3, lw: 1, hd: 3 }, AT = {};
let POSE = 0; for (const f in FIELDS) { AT[f] = POSE; POSE += FIELDS[f]; }
const EASY = { r: [-.27, -.19, .04], b: [0, -1, 0], e: [0, 0, 1], t: [0, 0, 0], y: 0, h: [0, 0], f: [-.11, -.03, .11, .03], fy: [-.22, .22], k: [0, 0], two: 0, s: 0, l: [.27, -.19, .04], lb: [0, -1, .1], le: [0, 0, 1], lw: 0, hd: [0, 0, 0] };
const stanceOf = (p, base = EASY) => { const o = new Float32Array(POSE); for (const f in FIELDS) { const v = p[f] ?? base[f] ?? EASY[f]; if (FIELDS[f] === 1) o[AT[f]] = v; else for (let i = 0; i < FIELDS[f]; i++) o[AT[f] + i] = v[i]; } return o; };
// A move is a list of [time, pose, base]. Between them everything flows in one smooth line and only rests where two poses are alike.
function flow(list, base = EASY) {
  const at = list.map(k => k[0]), P = list.map(k => stanceOf(k[1], k[2] || base)), M = P.map(() => new Float32Array(POSE)), n = P.length;
  for (let i = 1; i < n - 1; i++) for (let j = 0; j < POSE; j++) { const a = (P[i][j] - P[i - 1][j]) / (at[i] - at[i - 1]), b = (P[i + 1][j] - P[i][j]) / (at[i + 1] - at[i]); M[i][j] = a * b <= 0 ? 0 : 2 * a * b / (a + b) * 1.0; }
  return { at, P, M, length: at[n - 1] };
}
// The same, but a key marked ONLY speaks just for the fields it names, so hips can lead, chest follow and blade come last.
const ONLY = { only: true };
function tracked(list, base = EASY) {
  const tracks = Object.keys(FIELDS).map(f => ({ ...flow(list.filter(k => k[2] !== ONLY || f in k[1]).map(k => k[2] === ONLY ? [k[0], k[1]] : k), base), from: AT[f], to: AT[f] + FIELDS[f] })); return { tracks, length: list.at(-1)[0] };
}
// `held`: while a blow can land, the pose is exactly that of `blow`; the rest of the move is woven round it without a seam.
function weave(list, blow, held, base) {
  const core = flow(blow, base), edge = held.flat().map(t => { const [a, b, c] = [t - 1e-3, t, t + 1e-3].map(q => sampleOf(core, q, new Float32Array(POSE), 0, POSE)); return { t, P: Object.fromEntries(Object.keys(FIELDS).map(f => [f, FIELDS[f] === 1 ? b[AT[f]] : b.slice(AT[f], AT[f] + FIELDS[f])])), M: a.map((v, j) => (c[j] - v) / 2e-3) }; });
  const m = tracked([...list.filter(k => !held.some(([a, b]) => k[0] > a - .02 && k[0] < b + .02)), ...edge.map(e => [e.t, e.P])].sort((a, b) => a[0] - b[0]), base);
  for (const k of m.tracks) for (const e of edge) { k.M[k.at.indexOf(e.t)].set(e.M); } return { ...m, core, held };
}
function sample(m, t, out) { if (m.held?.some(h => t >= h[0] && t <= h[1])) sampleOf(m.core, t, out, 0, POSE); else if (m.tracks) for (const k of m.tracks) sampleOf(k, t, out, k.from, k.to); else sampleOf(m, t, out, 0, POSE); return out; }
function sampleOf(m, t, out, from, to) {
  const { at, P, M } = m; let i = 0; while (i < at.length - 2 && t > at[i + 1]) i++;
  const d = at[i + 1] - at[i], u = clamp((t - at[i]) / d, 0, 1), u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2, a = P[i], b = P[i + 1], ma = M[i], mb = M[i + 1];
  const s = u3 * (u * (u * 6 - 15) + 10), snap = h2 + (s - h2) * .5;      // from rest to rest: held longer, crossed faster
  for (let j = from; j < to; j++) out[j] = ma[j] === 0 && mb[j] === 0 ? a[j] + (b[j] - a[j]) * snap : h0 * a[j] + h1 * d * ma[j] + h2 * b[j] + h3 * d * mb[j]; return out;
}
const mixPose = (a, b, k, out) => { for (let j = 0; j < POSE; j++) out[j] = a[j] + (b[j] - a[j]) * k; return out; };

// ----- Reaching -----
const Q = () => new THREE.Quaternion(), _m = new THREE.Matrix4(), _x = V(0, 0, 0), _y = V(0, 0, 0), _z = V(0, 0, 0);
const facing = (y, z, out = Q()) => { _y.copy(y).normalize(); _z.copy(z).addScaledVector(_y, -z.dot(_y)); if (_z.lengthSq() < 1e-6) _z.set(_y.y, _y.z, _y.x).addScaledVector(_y, -(_y.y * _y.x + _y.z * _y.y + _y.x * _y.z)); _z.normalize(); return out.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(_y, _z), _y, _z)); };
const _up = V(0, 0, 0), _fore = V(0, 0, 0), _to = V(0, 0, 0), _pole = V(0, 0, 0), _u = V(0, 0, 0), _f = V(0, 0, 0), _bend = V(0, 0, 0), _q = Q(), _q2 = Q(), _q3 = Q(), Z1 = V(0, 0, 1);
function armTo(arm, side, target, weight, out = .9, drop = -.45) {      // shoulder and elbow turned so that the palm arrives there; target in chest space
  if (weight <= .001) return; _up.set(side * .04, -.3, 0); _fore.set(side * .012, -.335, .026); const a = _up.length(), b = _fore.length();
  _to.copy(target).sub(arm.shoulder.position); const d = clamp(_to.length(), Math.abs(a - b) + .02, a + b - .004); _to.normalize();
  _pole.set(side * out, drop, -.35); _pole.addScaledVector(_to, -_pole.dot(_to)).normalize();
  const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1); _u.copy(_to).multiplyScalar(c).addScaledVector(_pole, Math.sqrt(1 - c * c)); _f.copy(_to).multiplyScalar(d).addScaledVector(_u, -a).normalize();
  _bend.copy(_f).addScaledVector(_u, -_f.dot(_u)); if (_bend.lengthSq() < 1e-5) _bend.copy(_pole).negate();
  facing(_u, _bend, _q).multiply(facing(_up, Z1, _q2).invert()); _q3.setFromUnitVectors(_fore.normalize(), _f.applyQuaternion(_q2.copy(_q).invert()));
  arm.shoulder.quaternion.slerp(_q, weight); arm.elbow.quaternion.slerp(_q3, weight);
}
const _aim = V(0, 0, 0), _t = Q();
function grip(arm, side, along, weight, twist = 1.3) {  // close the fingers; turn the fist along what it holds (a direction in chest space)
  arm.fingers.rotation.z = -side * (.28 + 1.2 * weight); arm.tips.rotation.z = -side * (.32 + 1.15 * weight); if (!along || weight < .01) { arm.wrist.quaternion.identity(); return; }
  _aim.copy(along).normalize().applyQuaternion(_t.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).invert()); _t.setFromUnitVectors(Z1, _aim); const angle = 2 * Math.acos(clamp(Math.abs(_t.w), 0, 1));
  arm.wrist.quaternion.identity().slerp(_t, weight * Math.min(1, twist / Math.max(angle, .001)));
}
function hold(weapon, arm, side, blade, edge, s) {     // lay the haft in the palm, pointing exactly where the pose says
  _t.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.wrist.quaternion).invert(); weapon.quaternion.copy(_t).multiply(facing(blade, edge, _q));
  weapon.position.set(0, -s, 0).applyQuaternion(weapon.quaternion).add(_aim.set(-side * .012, -.062, .012));
}
// ----- Legs -----
const THIGH = .42, SHIN = .41, ANKLE = .09, BALL = .13;
const _hq = Q(), _k = V(0, 0, 0), _euler = new THREE.Euler();
function solveLeg(hips, leg, x, y, z, yaw, pitch) {     // the ankle goes to x, y, z (in the body's space)
  _hq.copy(hips.quaternion).invert(); _k.set(x, y, z).sub(hips.position).applyQuaternion(_hq).sub(leg.hip.position); const d = clamp(_k.length(), .2, THIGH + SHIN - .0015); _k.normalize();
  _pole.set(Math.sin(yaw), 0, Math.cos(yaw)).applyQuaternion(_hq); _pole.addScaledVector(_k, -_pole.dot(_k)).normalize();
  const c = clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1), bend = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
  _u.copy(_k).multiplyScalar(c).addScaledVector(_pole, Math.sqrt(1 - c * c)).negate(); facing(_u, _pole, leg.hip.quaternion); leg.knee.rotation.set(bend, 0, 0);
  _q.copy(hips.quaternion).multiply(leg.hip.quaternion).multiply(leg.knee.quaternion).invert(); leg.foot.quaternion.copy(_q).multiply(_q2.setFromEuler(_euler.set(pitch, yaw, 0, 'YXZ')));
}
// One foot during a stride: c from 0 to 1 beginning at the heel strike. Gives [forward, height, pitch].
function curveThrough(k, t) {
  let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const p = k[i], q = k[i + 1], o = k[i - 1] || p, r = k[i + 2] || q, d = q[0] - p[0], u = (t - p[0]) / d, u2 = u * u, u3 = u2 * u;
  return [1, 2, 3].map(j => { const m0 = (q[j] - o[j]) / (q[0] - o[0]) * d, m1 = (r[j] - p[j]) / (r[0] - p[0]) * d; return (2 * u3 - 3 * u2 + 1) * p[j] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * q[j] + (u3 - u2) * m1; });
}
function stride(c, half, duty, run) {
  const end = .75 + run * .2, first = -.32 * (1 - run * .6), planted = (z, p) => p >= 0 ? [z + BALL - BALL * Math.cos(p) + ANKLE * Math.sin(p) * .4, ANKLE * Math.cos(p) + BALL * Math.sin(p), p] : [z, ANKLE - p * .05, p];
  if (c < duty) { const s = c / duty; return planted(half * (1 - 2 * s), s < .2 ? first * (1 - s / .2) : end * smooth(s, .55, 1.02)); }
  const s = (c - duty) / (1 - duty), a = planted(-half, end), b = planted(half, first), e = s * s * (3 - 2 * s), lift = Math.sin(Math.PI * Math.pow(s, .8));
  const step = [a[0] + (b[0] - a[0]) * (e * .8 + s * .2), a[1] + (b[1] - a[1]) * e + lift * (.03 + run * .24), a[2] + (b[2] - a[2]) * smooth(s, .1, .85) + lift * run * .5]; if (run < .01) return step;
  const by = curveThrough([[0, ...a], [.36, -half * .78, .56, 1.55], [.68, half * .62, .43, .42], [.88, half * 1.16, .2, -.22], [1, ...b]], s); return step.map((v, i) => v + (by[i] - v) * run);
}

// ----- Somebody who moves -----
const newFoot = () => ({ x: 0, z: 0, y: 0, yaw: 0, pitch: 0, go: -1, dur: .3, fx: 0, fz: 0, fy: 0, fyaw: 0, lift: 0, set: false });
function makeActor(model, more) {
  const a = { model, u: model.userData, size: model.userData.size, group: new THREE.Group(), x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, speed: 0, run: 0, along: [0, 1], gaitAt: 0, step: 0, move: null, t: 0, rate: 1, hang: 0, stance: null, over: null,
    shown: null, from: stanceOf({}), blend: 1, blendTime: .15, tag: '', now: stanceOf({}), work: stanceOf({}), feet: [newFoot(), newFoot()], lean: 0, bank: 0, wasSpeed: 0, wasHeading: 0, jolt: V(0, 0, 0), joltV: V(0, 0, 0), look: null, gaze: [0, 0], freeze: 0, gripL: .14, haste: 1, mood: 'calm', face: {}, blink: 2, talk: 0, breath: 1, air: false, spin: 0, ...more };
  a.group.add(model); scene.add(a.group); return a;
}
const MOVES = {};                                      // name: { ...flow, more }
function act(a, name, { rate = 1, blend = .13, at = 0 } = {}) { a.seq = (a.seq || 0) + 1; a.move = name; a.t = at; a.rate = rate; a.hang = 0; a.done = 0; restart(a, blend); }
const restart = (a, blend) => { (a.shown ? a.from.set(a.shown) : 0); a.blend = a.shown ? 0 : 1; a.blendTime = blend; };
const outAt = (a, x, z) => { const c = Math.cos(a.heading) * a.size, s = Math.sin(a.heading) * a.size; return [a.x + x * c + z * s, a.z - x * s + z * c]; };
const inAt = (a, wx, wz) => { const c = Math.cos(a.heading) / a.size, s = Math.sin(a.heading) / a.size, dx = wx - a.x, dz = wz - a.z; return [dx * c - dz * s, dx * s + dz * c]; };
const jolt = (a, from, power, twist = 0) => { const d = from - a.heading; a.joltV.x -= Math.cos(d) * power; a.joltV.z += Math.sin(d) * power; a.joltV.y += twist * power; };      // a blow arriving from this direction (of the world)
const placeFeet = a => a.feet.forEach(f => { f.set = false; });

const _hand = V(0, 0, 0), _blade = V(0, 0, 0), _edge = V(0, 0, 0), _left = V(0, 0, 0), _lb = V(0, 0, 0);
// A blade that comes down bites into the stone a hand deep and stays there; it does not vanish into it.
const BITE = -.16, _d0 = V(0, 0, 0), _d1 = V(0, 0, 0);
function notThroughFloor(a, u) {
  if (a.state !== 'fight' || a.move === 'plunge' || a.move === 'take') return; for (const [w, lost] of [[u.sword, a.dropped], [u.sword2, a.dropped2]]) {
    if (!w?.visible || lost) continue; w.localToWorld(_d0.set(0, 0, 0)); w.localToWorld(_d1.set(0, SWORD.tip, 0)); if (_d1.y > BITE || _d0.y < .1) continue; const g = _d0.y; _d1.sub(_d0); const l = _d1.length(), flat = Math.hypot(_d1.x, _d1.z); if (flat < l * .12) continue;
    _d0.copy(_d1).divideScalar(l); const y = (BITE - g) / l, f = Math.sqrt(1 - y * y) / (flat / l); _d1.set(_d0.x * f, y, _d0.z * f); _t.setFromUnitVectors(_d0, _d1); w.parent.getWorldQuaternion(_q3); w.getWorldQuaternion(_q2).premultiply(_t); w.quaternion.copy(_q3.invert()).multiply(_q2); w.updateMatrixWorld(true);
  }
}
function animate(a, dt, time) {
  if (a.freeze > 0) { a.freeze -= dt; dt = 0; }          // both stop for an instant when a blow lands
  const u = a.u, k = a.size, P = a.now, m = a.move && MOVES[a.move];
  // ----- What is asked of the body -----
  const speed = a.speed / k, run = a.run, walk = smooth(speed, .05, .5) * (m ? m.walk || 0 : 1) * (a.air ? 0 : 1);
  if (m) { sample(m, a.t, P); if (a.warp) a.warp(a, P); } else P.set((a.stance || STANCES.easy)); if (!m && a.over) a.over(a, P, time);
  const tag = a.move ? a.move + a.seq : a.stanceName || ''; if (tag !== a.tag) { if (a.tag !== '' && a.blend >= 1) restart(a, a.move ? .13 : a.settle || .3); a.tag = tag; }
  a.blend = Math.min(1, a.blend + dt / a.blendTime); if (a.blend < 1) mixPose(a.from, P, a.move ? 1 - (1 - a.blend) ** 3 : a.blend * a.blend * (3 - 2 * a.blend), P); a.shown = a.shown || new Float32Array(POSE); a.shown.set(P);
  if (dt > 0) {
    const turned = angleTo(a.wasHeading, a.heading) / dt, e = r => 1 - Math.exp(-dt * r); a.lean += (clamp((speed - a.wasSpeed) / dt * .02, -.15, .15) - a.lean) * e(7); a.bank += (clamp(turned * .02, -.13, .13) * walk - a.bank) * e(7); a.wasSpeed = speed; a.wasHeading = a.heading;
    const s = Math.min(dt, .03); a.joltV.addScaledVector(a.jolt, -170 * s).multiplyScalar(Math.exp(-13 * s)); a.jolt.addScaledVector(a.joltV, s); a.jolt.clampLength(0, .75);
  }
  const length = a.heavy ? .8 + .4 * speed : .6 + .36 * speed + run * .4, duty = (a.heavy ? .66 : .6) - run * .27, half = duty * length / 2 * walk;
  if (walk > .01) a.gaitAt += dt * speed / length; const cycle = i => ((a.gaitAt + i * .5) % 1 + 1) % 1, c0 = cycle(0), beat = i => (cycle(i) < .5) ? 1 : 0;
  // ----- Hips, back and head -----
  const T = AT.t, tw = P[T + 1], bend = P[T], tip = P[T + 2], swing = Math.cos(c0 * TURN) * walk, sway = Math.sin(c0 * TURN) * walk, br = a.breath, breathe = Math.sin(time * (1.5 + br * .7) + a.gaitAt) * br, idle = 1 - walk;
  const bounce = (-.02 * Math.cos((c0 - .05) * TURN * 2) * (1 - run) - .034 * Math.cos((c0 - .13) * TURN * 2) * run) * walk * (a.heavy ? 1.7 : 1);
  let hipY = .945 - (.02 + run * .022) * walk + bounce + P[AT.y] - Math.abs(a.jolt.x) * .05; const hx = P[AT.h] + sway * (a.heavy ? .035 : .015) + Math.sin(time * .7) * .006 * idle, hz = P[AT.h + 1] + a.jolt.x * .16;
  u.hips.rotation.set(run * .13 + bend * .18 + a.lean * .3, tw * .24 + swing * (.07 + run * .13), sway * .035 + tip * .25);
  u.torso.rotation.set(bend * .36 + walk * .02 + run * .09 + a.lean * .4 + a.jolt.x * .5, tw * .34 - swing * (.08 + run * .15), tip * .35 - sway * .015 + a.bank * .5 + a.jolt.z * .5);
  u.chest.rotation.set(bend * .46 + run * .07 + a.lean * .3 + a.jolt.x * .5 + breathe * .012, tw * .42 - swing * (.07 + run * .15) + a.jolt.y, tip * .4 - sway * .015 + a.bank * .5 + a.jolt.z * .5); u.chest.position.y = .21 + breathe * .0028; u.chest.scale.set(1 + breathe * .006, 1, 1 + breathe * .014);
  // ----- Feet: put down in the world, and left there until they are needed elsewhere -----
  const F = AT.f, K = AT.k, planted = 1 - walk, busy = a.feet.map((f, i) => f.go >= 0);
  a.feet.forEach((f, i) => {
    if (!a.air && f.set) { const [bx, bz] = outAt(a, (i ? .1 : -.1) + P[AT.h], P[AT.h + 1]), d = Math.hypot(f.x - bx, f.z - bz), most = .8 * k; if (d > most) { f.x = bx + (f.x - bx) * most / d; f.z = bz + (f.z - bz) * most / d; } }      // dragged along in a dash
    const side = i ? 1 : -1, [wx, wz] = outAt(a, P[F + i * 2], P[F + i * 2 + 1]), wyaw = a.heading + P[AT.fy + i];
    if (!f.set || a.air) { f.x = wx; f.z = wz; f.y = 0; f.yaw = wyaw; f.pitch = 0; f.go = -1; f.set = true; }
    if (walk > .5) {                                   // walking or running: the legs swing with the distance covered
      const [z, y, p] = stride(cycle(i), half, duty, run), st = (a.heavy ? .115 : .1) - walk * (.02 + run * .035), [sx, sz] = outAt(a, side * st + z * a.along[0], z * a.along[1]), e = f.gait = Math.min(1, (f.gait || 0) + dt * 8);
      f.x += (sx - f.x) * e; f.z += (sz - f.z) * e; f.y += (y - ANKLE - f.y) * e; f.pitch += (p * (a.along[1] < -.3 ? -.4 : 1) - f.pitch) * e; f.yaw += angleTo(f.yaw, a.heading + side * .12) * e; f.go = -1;
      if (dt > 0) { const down = cycle(i) < duty; if (down && !f.down) emit('step', a, V(f.x, a.y, f.z), a.heavy || run > .6); f.down = down; } return;
    }
    f.gait = 0; const err = Math.hypot(wx - f.x, wz - f.z) / k, turnErr = Math.abs(angleTo(f.yaw, wyaw)), up = f.y > .02 && f.go < 0;
    if (f.go < 0 && dt > 0 && (up || (!busy[1 - i] || err > .42) && (err > (m ? .085 : .13) || turnErr > .55 || !m && speed < .1 && err > .05 && (f.rest = (f.rest || 0) + dt) > .5))) { Object.assign(f, { go: 0, fx: f.x, fz: f.z, fy: f.y, fyaw: f.yaw, rest: 0, dur: clamp((a.heavy ? .34 : .24) - err * .12, a.heavy ? .15 : .11, .4) / (a.haste || 1), lift: clamp(.03 + err * .16, .03, .15) }); busy[i] = true; }
    if (f.go >= 0 && dt > 0) {
      f.go = Math.min(1, f.go + dt / f.dur); const e = smooth(f.go, 0, 1); f.x = f.fx + (wx - f.fx) * e; f.z = f.fz + (wz - f.fz) * e; f.yaw = f.fyaw + angleTo(f.fyaw, wyaw) * e; f.y = f.fy * (1 - e) + Math.sin(Math.PI * f.go) * f.lift; f.pitch = Math.sin(Math.PI * Math.min(1, f.go * 1.6)) * .35 * (err > .1 || f.lift > .06 ? 1 : .3) - smooth(f.go, .6, .85) * (1 - smooth(f.go, .85, 1)) * .22;
      if (f.go >= 1) { f.go = -1; f.y = 0; f.pitch = 0; emit('step', a, V(f.x, a.y, f.z), a.heavy && f.lift > .06); }
    }
  });
  // Where the ankles are, in the body's own space; the hips sink just enough for both to be reached, and heels rise if that is not enough.
  let room = 9; const ankles = a.feet.map((f, i) => {
    const [x, z] = inAt(a, f.x, f.z), under = a.stairs && !a.air ? (floorAt(f.x, f.z) - a.y) / k : 0, kUp = P[K + i], fold = Math.max(0, kUp), y = ANKLE + f.y + fold + under; let pitch = f.pitch + fold * 1.6; const far = Math.hypot(x - (i ? 1 : -1) * .095 - hx, z - hz) , over = clamp(far - .47, 0, .3);
    pitch += over * 1.7; const lift = over * .16 + (pitch > 0 ? BALL * Math.sin(Math.min(pitch, 1.3)) * (walk > .5 ? 0 : .8) : 0); const o = [x, y + lift, z, f.yaw - a.heading, pitch]; if (!a.air) room = Math.min(room, o[1] + .03 + Math.sqrt(Math.max(.03, (THIGH + SHIN - .008) ** 2 - Math.min(far, .56) ** 2))); return o;
  });
  if (!a.air && !(run > .5)) { const e = .03, gap = clamp((room - hipY) / e, -1, 1); hipY = Math.min(room, hipY) - e * .25 * (1 - Math.abs(gap)) ** 2; } else if (run > .5) { const free = Math.max(...ankles.map(o => o[1] + .03 + Math.sqrt(Math.max(.03, .822 ** 2 - (o[2] - hz) ** 2)))); hipY = Math.min(hipY, free); }
  u.hips.position.set(hx, hipY, hz); u.legs.forEach((leg, i) => solveLeg(u.hips, leg, ...ankles[i]));
  // The head keeps looking at whatever matters, as far as a neck allows.
  let gy = 0, gx = 0; if (a.look) { const dx = a.look.x - a.x, dz = a.look.z - a.z, d = Math.hypot(dx, dz); gy = clamp(angleTo(a.heading, Math.atan2(dx, dz)), -1.75, 1.75); if (Math.abs(gy) > 1.7 && !a.stare) gy *= .3; gx = clamp(-Math.atan2(a.look.y - (a.y + 1.62 * k + P[AT.y] * k), Math.max(d, .4)), -.6, .6); }
  const e = 1 - Math.exp(-dt * (a.lookRate || 6)); a.gaze[0] += (gx - a.gaze[0]) * e; a.gaze[1] += (gy - a.gaze[1]) * e; const H = AT.hd, bodyTurn = tw * (a.look ? 1 : .35) - swing * .1, bodyBend = u.hips.rotation.x + u.torso.rotation.x + u.chest.rotation.x;
  u.head.rotation.set(clamp(a.gaze[0] - bodyBend * (a.look ? .8 : .45), -.85, .7) + P[H] - a.jolt.x * .5, clamp(a.gaze[1] - bodyTurn, -1.25, 1.25) + P[H + 1], P[H + 2] - tip * .5 - a.bank * .5, 'YXZ');
  // ----- Arms -----
  const armed = u.axe || u.sword, held = armed && !a.dropped, two = a.twin ? 0 : P[AT.two], own = a.twin ? 1 : P[AT.lw]; _blade.fromArray(P, AT.b).normalize(); _edge.fromArray(P, AT.e); _hand.fromArray(P, AT.r); _hand.y -= .21;
  const stir = m ? .35 : 1; _hand.x += swing * .02 * stir; _hand.y += breathe * .005 + bounce * .5 + Math.abs(swing) * run * .03; _hand.z -= swing * (.02 + run * .07) * stir; if (!m && run > .3 && a.trail) _hand.z -= .04 * run;
  u.arms.forEach((arm, i) => { const s = Math.cos(cycle(i) * TURN) * walk, side = i ? 1 : -1; arm.shoulder.rotation.set(s * (.4 + run * .62) + run * .1, -side * run * Math.max(0, -s) * .35, side * ((a.heavy ? .16 : .06) + run * .1) + breathe * .008 * side); arm.elbow.rotation.set(-.16 - walk * .1 - run * (1.32 - Math.max(0, s) * .3) - Math.max(0, -s) * (.35 + run * .25), 0, 0); });
  armTo(u.arms[0], -1, _hand, a.loose ? 1 - a.loose : 1, a.elbow || .9); grip(u.arms[0], -1, held ? _blade : null, held ? 1 : .25 + (a.fist || 0));
  if (two > .01) { _left.copy(_hand).addScaledVector(_blade, a.gripL - P[AT.s]); _left.x += .015; }
  if (own > .01 || two > .01) { _lb.fromArray(P, AT.l); _lb.y -= .21; if (two > .01) _lb.lerp(_left, two / (two + own)); armTo(u.arms[1], 1, _lb, Math.min(1, two + own) * (1 - (a.loose || 0)), .8); }
  const twin = u.sword2?.visible && !a.dropped2 && a.twin; if (twin) { _lb.fromArray(P, AT.lb).normalize(); grip(u.arms[1], 1, _lb, 1); _left.fromArray(P, AT.le); hold(u.sword2, u.arms[1], 1, _lb, _left, .05); } else grip(u.arms[1], 1, two > .3 ? _blade : null, two > .3 ? two : .3 + (a.fist2 || 0));
  if (held) hold(armed, u.arms[0], -1, _blade, _edge, P[AT.s]);
  if (a.extra) a.extra(a, u, dt, time);
  showFace(a, u, dt, time);
  // ----- And the whole of him in the world -----
  a.group.position.set(a.x, a.y, a.z); a.group.rotation.set(0, a.heading, 0); if (a.tumble) a.tumble(a, u, dt); a.group.updateMatrixWorld(true); if (a.heavy) notThroughFloor(a, u);
  if (u.cloak && !a.still) cloakWall(a, k), u.cloak.update(dt, a.gust || walk * .4);
}
// Faces: [brow down, brow turn (+ furious, - sad), lids, corners of the mouth up, mouth open, lower lids]
const FACES = { calm: [0, 0, 0, 0, 0, 0], fury: [.008, .34, .12, -.006, .12, .5], hate: [.0075, .42, .3, -.009, .0, .6], strain: [.009, .4, .42, .005, .4, .8], scorn: [.004, .2, .34, .004, 0, .3], sorrow: [-.004, -.42, .26, -.008, .05, .25], grief: [-.003, -.5, .5, -.012, .22, .7], shock: [-.01, -.12, -.35, -.002, .35, -.1], spent: [-.001, -.25, .62, -.005, .15, .2] };
function showFace(a, u, dt, time) {
  const f = a.face, want = FACES[a.mood] || FACES.calm, now = f.now ||= want.slice(), e = 1 - Math.exp(-dt * (a.moodRate || 7)); for (let i = 0; i < 6; i++) now[i] += (want[i] - now[i]) * e;
  a.blink -= dt; if (a.blink < -.13) a.blink = 1.2 + Math.random() * 3.4; const shut = a.blink < 0 ? Math.sin(Math.min(1, -a.blink / .13) * Math.PI) : 0; let open = now[4]; a.talk = Math.max(0, a.talk - dt);
  f.word = (f.word || 0) + ((a.talk > 0 ? Math.max(0, .5 + .5 * Math.sin(time * 19) * Math.sin(time * 7.3 + 1) + .25 * Math.sin(time * 31)) : 0) - (f.word || 0)) * (1 - Math.exp(-dt * 26)); open = Math.min(1, open + f.word * .85);
  const face = u.face; face.jaw.rotation.x = open * .3; face.jaw.position.set(0, .075 - open * .003, .02); face.gape.scale.set(1 - open * .12, .02 + open * .98, .35 + open * .65); face.gape.position.y = .0525 - open * .008;
  face.brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.set(s * .032 - s * Math.max(0, now[1]) * .008, .156 - now[0] + shut * -.0015, .0965); b.rotation.z = s * now[1]; }); face.lips.forEach((b, i) => { b.position.y = -.0225 + now[3]; });
  const lid = clamp(now[2] + shut, -.4, 1); if (a.lidded) { face.lids.forEach((b, i) => { b.rotation.x = -.95 + lid * 1.05 * (i ? 1 : 1.12); }); face.lows.forEach(b => { b.rotation.x = .75 - now[5] * .5; }); } else face.lids.forEach(b => { b.scale.set(1, Math.max(.01, lid), 1); });
  const dart = f.dart ||= [0, 0, 0]; if ((dart[2] -= dt) < 0) { dart[0] = (Math.random() - .5) * .0022; dart[1] = (Math.random() - .5) * .001; dart[2] = .3 + Math.random() * 1.4; } face.eyes.forEach((b, i) => { b.position.x = (i ? 1 : -1) * .031 + clamp(dart[0] + (a.gaze[1] - u.head.rotation.y - u.chest.rotation.y * .4) * .002, -.004, .004); b.position.y = .131 + dart[1]; });
}
const STANCES = { easy: stanceOf({}) };
