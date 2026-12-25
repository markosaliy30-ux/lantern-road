// ---------- Actors: the player and the people on the road ----------
const Q = () => new THREE.Quaternion(), E = (x, y, z) => Q().setFromEuler(new THREE.Euler(x, y, z));
const vec = a => V(a[0], a[1], a[2]);

// Poses. Hand positions are measured from the waist; the character's right is -x.
// r: sword hand, blade: where the blade points, t: torso turn, y: hip height,
// R / L: each leg as [forward(-)/back, out to the side, knee bend], two: both hands on the grip.
const STAND = { r: [-.27, -.19, .04], blade: [0, -1, 0], t: [0, 0, 0], y: 0, R: [0, 0, .04], L: [0, 0, .04] };
const key = (at, p) => ({ at, ...STAND, ...p });
const READY = { r: [-.33, -.06, .2], blade: [-.15, -.3, .94] };
// Timed and posed from the reference clips: draw, basic slash and jump slash.
const DRAW = [key(0, {}), key(.18, { r: [.08, .02, .22], t: [.12, .35, 0], blade: [.2, -.8, -.55] }),
  key(.45, { r: [.15, .03, .17], t: [.18, .48, 0], blade: [.15, -.75, -.65] }),
  key(.72, { r: [.05, .24, .36], t: [.08, .3, 0], blade: [.65, -.4, -.3] }),
  key(.98, { r: [-.08, .48, .38], t: [0, .1, 0], blade: [.9, .25, .25] }),
  key(1.22, { r: [-.6, .52, .16], t: [-.03, -.15, -.04], blade: [-.55, .75, .3] }),
  key(1.48, { r: [-.52, .1, .22], t: [0, -.08, 0], blade: [-.45, 0, .9] }), key(1.75, READY)];
const SLASH = [key(0, { ...READY }), key(.16, { r: [.1, .12, .3], blade: [.2, .6, .2], t: [0, .4, 0], two: 1 }),
  key(.36, { r: [.2, .5, .14], blade: [.35, .65, -.68], t: [-.08, .72, 0], two: 1, R: [.15, .12, .2], L: [-.2, .1, .25] }),
  key(.48, { r: [.02, .34, .44], blade: [-.05, .45, .9], t: [.18, .1, 0], y: -.04, two: 1 }),
  key(.6, { r: [-.24, .02, .34], blade: [-.75, -.5, .42], t: [.45, -.5, 0], y: -.1, two: 1, R: [-.4, .14, .55], L: [.2, .08, .2] }),
  key(.76, { r: [-.27, -.04, .22], blade: [-.65, -.6, -.4], t: [.52, -.68, 0], y: -.1, two: 1, R: [-.4, .14, .55], L: [.2, .08, .2] }),
  key(1.1, { ...READY })];
// The next two follow on from the basic slash to make a three-hit combo.
const SLASH2 = [key(0, { r: [-.27, -.04, .22], blade: [-.65, -.6, -.4], t: [.4, -.65, 0], two: 1 }),
  key(.2, { r: [-.24, .14, .28], blade: [-.9, 0, -.1], t: [.15, -.6, 0], two: 1 }),
  key(.34, { r: [0, .28, .48], blade: [-.1, .2, .97], t: [.1, .05, 0], two: 1, R: [.2, .1, .2], L: [-.45, .1, .55], y: -.08 }),
  key(.5, { r: [.25, .4, .24], blade: [.85, .45, -.2], t: [0, .65, 0], two: 1, R: [.2, .1, .2], L: [-.45, .1, .55], y: -.08 }),
  key(.85, { ...READY })];
const CHOP = [key(0, { r: [.2, .38, .22], blade: [.6, .6, -.2], t: [0, .5, 0], two: 1 }),
  key(.3, { r: [-.02, .7, .04], blade: [0, .45, -.9], t: [-.22, 0, 0], two: 1, y: -.03 }),
  key(.5, { r: [-.02, .1, .48], blade: [0, -.3, .95], t: [.55, -.05, 0], two: 1, y: -.16, R: [-.75, .12, .9], L: [.35, .08, .35] }),
  key(.75, { r: [-.02, -.02, .4], blade: [0, -.65, .76], t: [.6, -.05, 0], two: 1, y: -.16, R: [-.75, .12, .9], L: [.35, .08, .35] }),
  key(1.1, { ...READY })];
const LEAP = [key(0, { r: [-.02, -.05, .3], blade: [0, -.7, .7], two: 1 }),
  key(.18, { r: [-.02, -.1, .28], blade: [0, -.75, .65], t: [.38, 0, 0], two: 1, y: -.16, R: [-.6, .2, 1.1], L: [-.6, .2, 1.1] }),
  key(.36, { r: [-.02, .72, .14], blade: [0, .85, -.5], t: [-.2, 0, 0], two: 1, R: [-.15, .34, .25], L: [.1, .34, .45] }),
  key(.66, { r: [-.02, .72, .02], blade: [0, .4, -.92], t: [-.3, 0, 0], two: 1, R: [-.3, .36, .4], L: [.15, .36, .7] }),
  key(.8, { r: [-.02, .24, .48], blade: [0, .15, 1], t: [.35, 0, 0], two: 1, R: [-.5, .3, .55], L: [-.1, .3, .45] }),
  key(.92, { r: [-.02, -.12, .4], blade: [0, -.75, .66], t: [.9, 0, 0], two: 1, y: -.22, R: [-.9, .28, 1.25], L: [-.5, .28, 1.15] }),
  key(1.4, { r: [-.02, -.12, .4], blade: [0, -.75, .66], t: [.82, 0, 0], two: 1, y: -.2, R: [-.85, .28, 1.2], L: [-.5, .28, 1.1] }),
  key(1.9, { ...READY })];
// From the stab clip: both hands draw back to the hip with the body side-on, then everything goes forward behind the point.
const STAB = [key(0, { ...READY }), key(.2, { r: [-.2, .02, .2], blade: [.45, .12, .9], t: [.12, -.45, 0], two: 1, y: -.05, R: [.2, .12, .25], L: [-.3, .08, .35] }),
  key(.4, { r: [-.27, .07, .06], blade: [.72, .24, .69], t: [.22, -.82, 0], two: 1, y: -.13, R: [.3, .14, .5], L: [-.45, .1, .75] }), key(.47, { r: [-.27, .07, .05], blade: [.73, .24, .68], t: [.23, -.84, 0], two: 1, y: -.135, R: [.3, .14, .5], L: [-.47, .1, .77] }),
  key(.6, { r: [-.06, .37, .54], blade: [-.1, .32, 1], t: [.32, .12, 0], two: 1, y: -.19, R: [.62, .12, .1], L: [-.95, .1, 1.05] }), key(.84, { r: [-.06, .36, .54], blade: [-.1, .3, 1], t: [.34, .1, 0], two: 1, y: -.19, R: [.62, .12, .1], L: [-.95, .1, 1.05] }),
  key(1.2, { ...READY })];
const KNEEL = { ...STAND, r: [-.3, -.22, .12], blade: [-.3, -.8, .5], t: [.45, 0, 0], y: -.4, R: [-1.45, .05, 1.5, 0], L: [.15, .05, 1.7, 1.35] };

const ONKNEES = { ...KNEEL, t: [.2, 0, 0], y: -.42, R: [.15, .06, 1.7, 1.35], arm: 0, body: 1, leg: 1 };
// The same movement with a slower wind-up and follow-through around the moment `at`.
const paced = (keys, at, before, after) => keys.map(k => ({ ...k, at: k.at < at ? k.at * before : at * before + (k.at - at) * after }));
// Tucked up tight for a roll; the whole body is turned over in animate().
const TUCK = { r: [-.22, 0, .42], blade: [-1, .12, -.15], t: [1.35, 0, 0], y: -.42, two: 1, R: [-2.05, .06, 2.35], L: [-1.95, .07, 2.3] };
const ROLL = [key(0, { ...READY, t: [.3, .1, 0], y: -.1 }), key(.09, { r: [-.16, .3, .52], blade: [-1, .1, .1], t: [.85, .22, 0], y: -.3, two: 1, R: [-.5, .06, 1.2], L: [.1, .06, .5] }), key(.2, TUCK), key(.46, TUCK),
  key(.58, { r: [-.3, -.02, .36], blade: [-.7, 0, .7], t: [.95, .1, 0], y: -.52, two: .4, R: [-.62, .06, 1.1], L: [.16, .06, .6] }), key(.74, { r: [-.32, -.05, .3], blade: [-.4, -.1, .9], t: [.42, .05, 0], y: -.2, R: [-.42, .05, .7], L: [.1, .05, .3] }), key(.9, READY)];
const MOVES = {
  roll: { keys: ROLL, length: .9, roll: true },
  draw: { keys: DRAW, length: 1.75 }, sheathe: { keys: DRAW, length: .9, reverse: true },
  slash1: { keys: SLASH, length: 1.1, speed: 1.25, hit: [.45, .66], damage: 20, next: 'slash2' },
  slash2: { keys: SLASH2, length: .85, speed: 1.15, hit: [.24, .5], damage: 22, next: 'slash3' },
  slash3: { keys: CHOP, length: 1.1, speed: 1.15, hit: [.38, .58], damage: 32, heavy: true },
  stab: { keys: STAB, length: 1.2, speed: 1.2, hit: [.5, .74], damage: 26, reach: 2.75, narrow: .84 },
  leap: { keys: LEAP, length: 1.9, speed: 1.15, hit: [.74, .98], damage: 45, heavy: true },
  // The boss. Each swing is drawn back slowly, so it can be read, and then comes down fast.
  bossCut: { keys: paced(SLASH, .4, 2.0, 1.1), length: 1.65, hit: [.86, 1.12], damage: 17, reach: 3.0, next: 'bossBack' },
  bossBack: { keys: paced(SLASH2, .24, 1.7, 1.15), length: 1.12, hit: [.41, .72], damage: 17, reach: 3.0, next: 'bossChop' },
  bossChop: { keys: paced(CHOP, .36, 2.3, 1.2), length: 1.75, hit: [.83, 1.1], damage: 26, reach: 3.1, heavy: true },
  bossSlam: { keys: paced(LEAP, .7, 1.45, 1.1), length: 2.3, hit: [1.05, 1.3], damage: 32, reach: 3.3, heavy: true, crush: true },
  bossRush: { keys: [key(0, READY), key(.7, { r: [-.34, .22, -.06], blade: [.1, .1, 1], t: [.1, -.55, 0], y: -.14, R: [.3, .1, .4], L: [-.5, .1, .6] }), key(.95, { r: [-.12, .3, .5], blade: [0, .02, 1], t: [.42, .1, 0], y: -.08 }), key(2.1, { r: [-.12, .3, .52], blade: [0, 0, 1], t: [.42, .1, 0], y: -.08 }), key(2.6, READY)], length: 2.6, hit: [.85, 2.1], damage: 26, reach: 2.4, heavy: true, legs: 0 }
};

function sample(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1], f = smooth(t, a.at, b.at), mix = (x, y) => mixTo(x, y, f);
  return { r: mix(a.r, b.r), blade: mix(a.blade, b.blade), t: mix(a.t, b.t), y: a.y + (b.y - a.y) * f,
    R: mix(a.R, b.R), L: mix(a.L, b.L), two: (a.two || 0) * (1 - f) + (b.two || 0) * f };
}

// Two poses held or blended toward: guarding, and the ways of kneeling and sitting.
const GUARD = { ...STAND, r: [-.1, .3, .4], blade: [.72, .62, .1], t: [.12, .12, 0], y: -.06, two: 1, R: [.25, .1, .3], L: [-.35, .08, .4] };
const mixTo = (x, y, f) => x.map((v, k) => v + ((y[k] ?? 0) - v) * f);
const blendPose = (a, b, f) => ({ r: mixTo(a.r, b.r, f), blade: mixTo(a.blade, b.blade, f), t: mixTo(a.t, b.t, f), y: a.y + (b.y - a.y) * f,
  R: mixTo(a.R, b.R, f), L: mixTo(a.L, b.L, f), two: (a.two || 0) + ((b.two || 0) - (a.two || 0)) * f,
  arm: a.arm + (b.arm - a.arm) * f, body: a.body + (b.body - a.body) * f, leg: a.leg + (b.leg - a.leg) * f });

// Two-bone reach: turn shoulder and elbow so the palm arrives at the target.
const basis = (down, front) => {
  const y = down.clone().normalize(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize();
  return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
};
function reach(arm, side, target, weight, out = .9) {  // side: -1 right, +1 left
  if (weight <= .001) return;
  const upper = V(side * .04, -.3, 0), fore = V(side * .012, -.335, .026), a = upper.length(), b = fore.length();
  const to = target.clone().sub(arm.shoulder.position);
  const d = clamp(to.length(), Math.abs(a - b) + .02, a + b - .004), dir = to.normalize();
  const pole = V(side * out, -.45, -.35);              // elbows point out, down and back
  pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const u = dir.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c));
  const f = dir.clone().multiplyScalar(d).addScaledVector(u, -a).normalize();
  let bend = f.clone().addScaledVector(u, -f.dot(u));
  if (bend.lengthSq() < 1e-5) bend = pole.clone().negate();
  const shoulder = basis(u, bend).multiply(basis(upper, V(0, 0, 1)).invert());
  const elbow = Q().setFromUnitVectors(fore.clone().normalize(), f.applyQuaternion(shoulder.clone().invert()));
  arm.shoulder.quaternion.slerp(shoulder, weight);
  arm.elbow.quaternion.slerp(elbow, weight);
}
// Close the fingers and turn the wrist so the fist lines up with whatever it holds.
const FIST = V(0, 0, 1), FLAT = V(1, 0, 0), aimAt = V(0, 0, 0), turn = Q();
function grip(arm, side, along, weight, twist = 1.35) {
  arm.fingers.rotation.z = -side * (.28 + 1.2 * weight); arm.tips.rotation.z = -side * (.32 + 1.15 * weight);
  if (!along || weight < .01) { arm.wrist.quaternion.identity(); return; }
  aimAt.copy(along).applyQuaternion(turn.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).invert());
  turn.setFromUnitVectors(FIST, aimAt);
  const angle = 2 * Math.acos(clamp(Math.abs(turn.w), 0, 1));
  arm.wrist.quaternion.identity().slerp(turn, weight * Math.min(1, twist / Math.max(angle, .001)));
}

// ----- Legs: feet are placed first, then hips and knees are solved to meet them -----
const THIGH = .42, SHIN = .41, ANKLE = .09, BALL = .13;
// Where one foot is during a stride. c runs 0 to 1 from heel strike; returns [forward, height, pitch].
function stride(c, half, duty, run) {
  const end = .75 + run * .2, start = -.32 * (1 - run * .6);
  const planted = (z, p) => p >= 0 ? [z + BALL - BALL * Math.cos(p) + ANKLE * Math.sin(p) * .4, ANKLE * Math.cos(p) + BALL * Math.sin(p), p]
    : [z, ANKLE - p * .05, p];
  if (c < duty) {                                      // on the ground: travels straight back, heel then toe
    const s = c / duty;
    return planted(half * (1 - 2 * s), s < .2 ? start * (1 - s / .2) : end * smooth(s, .55, 1.02));
  }
  const s = (c - duty) / (1 - duty), a = planted(-half, end), b = planted(half, start), e = s * s * (3 - 2 * s);
  const lift = Math.sin(Math.PI * Math.pow(s, .8));
  const step = [a[0] + (b[0] - a[0]) * (e * .8 + s * .2), a[1] + (b[1] - a[1]) * e + lift * (.03 + run * .24), a[2] + (b[2] - a[2]) * smooth(s, .1, .85) + lift * run * .5];
  if (run < .01) return step;
  // Running: the heel kicks up behind, the knee drives through, then the shin reaches out for the ground.
  const by = curveThrough([[0, ...a], [.36, -half * .78, .56, 1.55], [.68, half * .62, .43, .42], [.88, half * 1.16, .2, -.22], [1, ...b]], s);
  return mixTo(step, by, run);
}
// A smooth path through timed points, used for the foot in the air.
function curveThrough(k, t) {
  let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const p = k[i], q = k[i + 1], o = k[i - 1] || p, r = k[i + 2] || q, d = q[0] - p[0], u = (t - p[0]) / d, u2 = u * u, u3 = u2 * u;
  return [1, 2, 3].map(j => { const m0 = (q[j] - o[j]) / (q[0] - o[0]) * d, m1 = (r[j] - p[j]) / (r[0] - p[0]) * d; return (2 * u3 - 3 * u2 + 1) * p[j] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * q[j] + (u3 - u2) * m1; });
}
// The foot position a pose asks for, from its hip and knee angles.
function poseFoot(p, side, y, grounded) {
  const h = p[0], k = p[0] + p[2], len = THIGH * Math.cos(h) + SHIN * Math.cos(k);
  const fy = .92 + y - len;
  return [side * (.095 + Math.sin(p[1]) * .8), grounded ? Math.max(ANKLE, p[3] ? fy : 0) : fy, -(THIGH * Math.sin(h) + SHIN * Math.sin(k)), p[3] || (grounded ? 0 : .5)];
}
const local = V(0, 0, 0), unturn = Q();
function solveLeg(hips, leg, foot) {
  local.set(foot[0], foot[1], foot[2]).sub(hips.position).applyQuaternion(unturn.copy(hips.quaternion).invert()).sub(leg.hip.position);
  const down = Math.hypot(local.x, local.y), d = clamp(Math.hypot(down, local.z), .16, THIGH + SHIN - .002);
  const to = Math.atan2(-local.z, down);
  const a = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
  const k = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
  leg.hip.rotation.set(to - a, 0, Math.atan2(local.x, -local.y), 'ZXY');
  leg.knee.rotation.set(k, 0, 0);
  leg.foot.rotation.set(foot[3] - (to - a) - k - hips.rotation.x, 0, -leg.hip.rotation.z * .8);
}

function makeActor(model, extra) {
  return { model, group: new THREE.Group(), x: 0, z: 0, y: 0, vy: 0, heading: 0, speed: 0, phase: rand() * 6, idle: rand() * 5,
    move: null, t: 0, rate: 1, queued: false, struck: new Set(), drawn: false, armed: true, guard: false, hp: 100, max: 100, down: 0,
    kx: 0, kz: 0,                                      // knockback speed
    jolt: 0, joltV: 0, joltDir: 0, joltSide: 0,        // how far a blow has bent them, as a spring
    freeze: 0, along: [0, 1],                          // brief stop on impact; walking direction seen from the body
    lean: 0, bank: 0, wasSpeed: 0, wasHeading: 0, cape: [0, 0, 0, 0], heave: 0, itch: 0,
    source: '', from: null, shown: null, blend: 1, ...extra };
}
function start(a, name, rate = 1) {
  a.seq = (a.seq || 0) + 1; a.move = name; a.t = 0; a.rate = rate; a.queued = false; a.guard = false; a.struck.clear();
}
const REST = { ...STAND, arm: 0, body: 0, leg: 0, two: 0 };

function animate(a, dt, time) {
  if (a.mount && !a.riding) return animateRider(a, dt, time);      // hook: horses
  if (a.fiend) return fiendPose(a, dt, time);
  if (a.pose) return a.pose(a, dt, time);              // hook: beasts (a body with its own way of moving)
  if (a.freeze > 0) { a.freeze -= dt; dt = 0; }        // both fighters stop for an instant on impact
  const u = a.model.userData, rolling = a.move === 'roll';
  a.gait = (a.gait ?? 1) + ((rolling ? 0 : 1) - (a.gait ?? 1)) * Math.min(1, dt * 14);
  const run = smooth(a.speed, 2.1, 4.4) * a.gait, walk = smooth(a.speed, .05, .7) * a.gait;
  const length = .6 + .36 * a.speed + run * .4, duty = .6 - run * .27, half = duty * length / 2 * walk;
  a.phase += dt * a.speed / length * Math.PI * 2;
  a.idle = a.speed > .15 || a.move || a.drawn || a.task || a.y > 0 || a.spring ? 0 : a.idle + dt;
  const h = hopStep(a, dt, a.speed / length), air = a.y > .02 || rolling, cycle = i => ((a.phase / (Math.PI * 2) + i * .5) % 1 + 1) % 1, c0 = cycle(0);
  if (dt > 0) {                                        // lean into starts, stops and turns
    const turned = Math.atan2(Math.sin(a.heading - a.wasHeading), Math.cos(a.heading - a.wasHeading)) / dt;
    a.lean += (clamp((a.speed - a.wasSpeed) / dt * .022, -.16, .16) - a.lean) * Math.min(1, dt * 7);
    a.bank += (clamp(turned * .02, -.14, .14) * walk - a.bank) * Math.min(1, dt * 7);
    a.wasSpeed = a.speed; a.wasHeading = a.heading;
    a.joltV += (-a.jolt * 190 - a.joltV * 15) * dt; a.jolt += a.joltV * dt;
  }

  // ----- What the arms and body are asked to do -----
  const m = a.move && MOVES[a.move];
  let pose = REST, source = 'none';
  if (m) {
    a.t += dt * (m.speed || 1) * a.rate;
    pose = sample(m.keys, m.reverse ? DRAW[DRAW.length - 1].at * (1 - a.t / m.length) : a.t);
    const attacking = !!m.hit;
    pose.arm = pose.body = a.move === 'sheathe' ? smooth(m.length - a.t, 0, .3) : 1; pose.leg = attacking ? m.legs ?? 1 : rolling ? 1 : 0;
    source = a.move;
    if (a.move === 'draw' && a.t > .42) a.drawn = true;
    if (a.move === 'sheathe' && a.t > m.length * .76) a.drawn = false;
    if (a.t >= m.length) {
      const next = a.queued && m.next;
      a.move = null;
      if (next) start(a, next);
    }
  } else if (a.dead) { pose = a.dead.t < 0 ? ONKNEES : a.dead.knelt ? blendPose(ONKNEES, LIMP, smooth(a.dead.t, .3, 1.1)) : LIMP; source = a.dead.t < 0 ? 'dying' : 'dead'; }
  else if (a.down > 0 || a.slain > 0) { pose = a.slain > 0 ? LIMP : { ...KNEEL, arm: 1, body: 1, leg: 1 }; source = 'down'; }
  else if (a.guard) { pose = { ...GUARD, arm: 1, body: 1, leg: 1 }; source = 'guard'; }
  else if (a.drawn) { pose = { ...STAND, r: mixTo(READY.r, [-.37, -.13, -.1], run), blade: mixTo(READY.blade, [-.16, -.34, -.93], run), arm: 1 - run * .12, body: .2 * (1 - run), leg: 0 }; source = 'ready'; }   // carried low and trailing at a run
  // Every change of move starts from exactly where the body already is.
  if (source !== a.source) {
    a.from = a.shown || pose; a.blend = 0; a.source = source;
    a.blendTime = source === 'none' ? .28 : source === 'dying' ? .55 : source === 'down' || source === 'dead' ? .3 : source === 'guard' ? .12 : source === 'ready' ? .22 : .13;
    if (source === 'none') a.rest = { ...a.from, arm: 0, body: 0, leg: 0 };
  }
  if (source === 'none') pose = a.rest || REST;
  a.blend = Math.min(1, a.blend + dt / a.blendTime);
  if (a.blend < 1) pose = blendPose(a.from, pose, a.blend * a.blend * (3 - 2 * a.blend));
  a.shown = pose;
  const legs = pose.leg * (1 - walk * .6 * (1 - h.w)), still = 1 - h.k, sunk = Math.min(.44, h.down + h.dip) * (1 - pose.leg * .7);

  // ----- Hips, spine and head -----
  const swing = Math.cos(c0 * Math.PI * 2) * walk * still + h.side * h.go * h.k, bounce = still * (-.02 * Math.cos((c0 - .05) * Math.PI * 4) * (1 - run) - .034 * Math.cos((c0 - .13) * Math.PI * 4) * run) * walk;
  const breathe = Math.sin(time * 1.9 + a.phase * .1);
  let hipY = .945 - (.02 + run * .022) * walk + bounce + pose.y * legs - sunk;
  u.hips.position.set(0, hipY, -sunk * .3 * (1 - h.go * .6));
  u.hips.rotation.set(run * .13 + (h.body[1] + sunk * .5) * (1 - pose.leg), swing * (.07 + run * .13), Math.sin(c0 * Math.PI * 2) * .035 * walk * still);
  u.torso.position.y = .04 + breathe * .003 * (1 - walk);
  u.torso.rotation.set(.025 * walk + run * (.17 + .025 * Math.cos((c0 - .1) * Math.PI * 4) * still) + a.lean + h.body[0] + h.dip * (1.5 - h.go * .4), -swing * (.15 + run * .3), -Math.sin(c0 * Math.PI * 2) * .03 * walk * still + a.bank);
  u.torso.rotation.x += (pose.t[0] - u.torso.rotation.x) * pose.body;
  u.torso.rotation.y += (pose.t[1] - u.torso.rotation.y) * pose.body;
  u.torso.rotation.z += pose.t[2] * pose.body;
  u.head.rotation.set(-run * .2 - a.lean * .6 + (h.body[2] - h.dip * 1.1) * (1 - pose.body) - pose.t[0] * .45 * pose.body, -(u.torso.rotation.y + u.hips.rotation.y) * .75, -a.bank * .5);
  if (a.jolt) {                                        // bend away from the blow
    u.torso.rotation.x -= a.jolt * Math.cos(a.joltDir); u.torso.rotation.z += a.jolt * Math.sin(a.joltDir) * .8;
    u.torso.rotation.y += a.jolt * a.joltSide; u.head.rotation.x += a.jolt * .7 * Math.cos(a.joltDir); u.hips.position.z -= a.jolt * .1;
  }

  // ----- Arms at rest or swinging -----
  u.arms.forEach((arm, i) => {
    const s = Math.cos(cycle(i) * Math.PI * 2) * walk, side = i ? 1 : -1;
    // Running arms pump from the shoulder: hand past the hip behind, up toward the chin and slightly inward in front.
    arm.shoulder.rotation.set(s * (.4 + run * .62) + run * .1, -side * run * Math.max(0, -s) * .35, side * (.05 + run * .1) + breathe * .006 * side);
    arm.elbow.rotation.set(-.16 - walk * .1 - run * (1.32 - Math.max(0, s) * .3) - Math.max(0, -s) * (.35 + run * .25), 0, 0);
    hopArm(a, h, arm, i, side);
    grip(arm, side, null, run * .75);
  });

  // ----- Feet -----
  const reachUp = [];
  const feet = u.legs.map((leg, i) => {
    const side = i ? 1 : -1;
    let f;
    const [z, y, p] = stride(cycle(i), half, duty, run), stance = .1 - walk * (.025 + run * .035);
    f = [side * stance + z * a.along[0], ANKLE + (y - ANKLE) * walk, z * a.along[1] + (i ? .02 : -.02) * (1 - walk), p * walk];
    if (h.up) f = hopFoot(a, h, i, side, f, u.hips.position.y);
    if (legs > .001) f = mixTo(f, poseFoot(i ? pose.L : pose.R, side, pose.y, !air), air ? pose.leg : legs);
    if (h.up) f[1] = Math.max(f[1], soleHeight(f[3]) - a.y / (a.size || 1));
    // How high the hips may be while this leg still reaches its foot.
    reachUp.push(f[1] + .03 + Math.sqrt(Math.max(.02, (THIGH + SHIN - .006) ** 2 - f[2] ** 2 - (f[0] - side * .095) ** 2)));
    return f;
  });
  const hold = rolling ? 0 : h.up ? (1 - smooth(h.left, 0, .1)) * (1 - pose.leg) : 1;
  if (hold) {                                          // sink just enough for both feet to stay planted
    const room = run > .5 && legs < .1 ? Math.max(...reachUp) : Math.min(...reachUp), k = .025, gap = clamp((room - u.hips.position.y) / k, -1, 1), low = Math.min(room, u.hips.position.y) - k * .25 * (1 - Math.abs(gap)) ** 2;
    u.hips.position.y += (low - u.hips.position.y) * hold;
  }

  // Idle: stand easy, shift weight, then scratch the back of the head.
  const itch = a.idle > 0 ? smooth(a.idle % 9, 2.6, 3.3) * (1 - smooth(a.idle % 9, 6.1, 6.9)) : 0; a.itch = a.move ? 0 : a.itch + clamp(itch - a.itch, -dt * 9, dt * 9);      // the hand comes down quickly, but not at once, when they move off
  if (a.idle > 0 || a.itch > 0) {
    const t = a.idle % 9, w = a.itch;
    u.hips.position.x = Math.sin(a.idle * .7) * .022 + w * .014;
    u.hips.rotation.z += Math.sin(a.idle * .7) * .03;
    u.torso.rotation.z -= w * .09 + Math.sin(a.idle * .7) * .03;
    u.head.rotation.set(w * .08 + Math.sin(a.idle * .43) * .03, -w * .08 + Math.sin(a.idle * .31) * .16 * (1 - w), -w * .24);
    reach(u.arms[0], -1, V(-.09 + Math.sin(time * 9) * .012 * w, .66 + Math.sin(time * 9) * .01, -.09), w);
    if (w > 0) grip(u.arms[0], -1, null, .45 * w + Math.sin(time * 9) * .12 * w);
  }
  if (a.carry) CARRY[a.carry](u);
  if (a.task) { a.taskFor += dt; TASKS[a.task.name].pose(a, u, a.taskFor, smooth(a.taskFor, 0, .5), feet); }
  if (a.act) {                                         // a gesture laid over whatever they are doing
    const g = a.act; g.t += dt;
    if (g.t >= g.length || a.move || a.dead) a.act = null; else ACTS[g.name](u, smooth(g.t, 0, .22) * (1 - smooth(g.t, g.length - .3, g.length)), g.t, feet);
  }
  // Struck: the free hand lets go and grips the other shoulder, the body twists away and rocks back.
  let ow = 0;
  if (a.wince) {
    const h = a.wince; h.t += dt; ow = smooth(h.t, 0, .13) * (1 - smooth(h.t, .42, .85)) * (m?.hit || rolling ? .25 : 1); if (h.t > .85 || a.dead) a.wince = null;
    u.torso.rotation.y -= .5 * ow; u.torso.rotation.x += .12 * ow; u.torso.rotation.z -= .1 * ow; u.head.rotation.y += .45 * ow; u.head.rotation.x += .12 * ow; u.hips.position.z -= .05 * ow; u.hips.position.y -= .035 * ow;
    reach(u.arms[1], 1, V(-.2, .33, .27), ow, .25); grip(u.arms[1], 1, null, .7 * ow);
  }
  if (a.grief > 0 && !a.angry) { u.head.rotation.x += .26; u.torso.rotation.x += .09; }
  showFace(a, u, dt, time);
  if (rolling) u.head.rotation.x = .8 * smooth(a.t, .02, .16) * (1 - smooth(a.t, .5, .72));      // chin to chest
  if (a.gaze) u.head.rotation.y += a.gaze;
  u.legs.forEach((leg, i) => solveLeg(u.hips, leg, feet[i]));

  // ----- Sword arm: hand to its place, then the wrist turns the blade -----
  if (pose.arm > .001) {
    const hand = vec(pose.r), blade = vec(pose.blade).normalize();
    if (!m && !a.guard && a.drawn) hand.add(V(swing * .03, breathe * .006 + run * Math.abs(swing) * .03, swing * (-.05 - run * .1)));
    if (!m && h.k) hand.add(V(-.09 * Math.max(0, h.body[3]), h.body[3] * .9, h.body[3] < 0 ? h.body[3] * 1.2 : 0));
    if (!m && a.drawn) blade.applyAxisAngle(FLAT, -(h.body[0] + h.body[1] + sunk * 1.6) * (1 - run * .5));      // the point stays off the ground when they bend
    if (ow) hand.lerp(V(-.33, -.13, .1), ow * .8);
    reach(u.arms[0], -1, hand, pose.arm);
    if (pose.two * (1 - ow) > .01) {
      const w = pose.two * pose.arm * (1 - ow);
      reach(u.arms[1], 1, hand.clone().addScaledVector(blade, -.1).add(V(.015, 0, 0)), w, .7);
      grip(u.arms[1], 1, blade, w);
    }
    if (a.drawn) grip(u.arms[0], -1, blade, 1);
    a.blade = blade;
  }
  if (u.sword) {
    u.sword.visible = a.drawn;
    u.hilt.forEach(h => h.visible = !a.drawn && !a.disarmed);
    if (a.drawn) {
      const arm = u.arms[0];
      if (pose.arm <= .001) grip(arm, -1, a.blade || vec(READY.blade).normalize(), 1);
      aimAt.copy(a.blade || vec(READY.blade).normalize()).applyQuaternion(turn.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.wrist.quaternion).invert());
      u.sword.quaternion.setFromUnitVectors(UP, aimAt);
    }
  }

  carryTorch(a, u, dt, time, rolling || a.dead || a.down > 0 ? 1 : ow);

  // The cape trails behind on two springs, so it lags, swings through and settles.
  if (u.cape) {
    const c = a.cape, up = h.up ? (.04 + .16 * smooth(h.t, .1, .4) + clamp(-a.vy, 0, 6) * .085) * h.big : 0, gust = Math.sin(c0 * Math.PI * 4), step = Math.min(dt, .03);
    const want = rolling ? .05 : .03 + run * (.36 + gust * .07) + walk * .06 + a.lean * 1.2 + up * (1 - run * .45) + Math.sin(time * 6.3) * (.015 + .05 * run), low = rolling ? .7 : run * (.12 - gust * .22) + up * .45 + Math.sin(time * 6.3 - 1.3) * (.02 + .12 * run);
    c[1] += ((want - c[0]) * 70 - c[1] * 9) * step; c[0] += c[1] * step;
    c[3] += ((low - c[2]) * 45 - c[3] * 6 - c[1] * 2) * step; c[2] += c[3] * step;
    u.cape[0].rotation.set(Math.max(c[0] - u.torso.rotation.x * .5, h.up || h.k ? capeClear(u) * h.k : 0, 0), 0, -a.bank * 1.2 + swing * .03);
    u.cape[1].rotation.set(clamp(c[2], -.25, .9), 0, -a.bank);
  }
  a.group.position.set(a.x, a.y + (a.base || 0), a.z);
  if (a.dead) fallDead(a, dt);
  else if (rolling) {                                  // over the shoulders and back onto the feet
    // The body turns at the pace a ball of its size would, a little across one shoulder, and always rests on whatever part of it is lowest.
    const s = clamp((a.t - .05) / .53, 0, 1), over = (s + Math.sin(s * Math.PI * 2 - Math.PI) * .07 * (1 - s)) * Math.PI * 2, k = Math.sin(s * Math.PI), h = .5;
    a.group.rotation.set(over, a.heading + .2 * k, -.32 * k * Math.sin(s * Math.PI), 'YXZ'); a.group.position.add(V(0, h, 0)).sub(V(0, h, 0).applyQuaternion(a.group.quaternion));
    a.group.updateMatrixWorld(true); let low = Infinity;
    for (const [bone, x, y, z, r] of [[u.head, 0, .15, 0, .1], [u.torso, 0, .4, -.05, .13], [u.torso, 0, .16, -.05, .12], [u.hips, 0, 0, -.03, .13], [u.legs[0].knee, 0, 0, .02, .06], [u.legs[1].knee, 0, 0, .02, .06], [u.legs[0].foot, 0, -.05, .06, .035], [u.legs[1].foot, 0, -.05, .06, .035]]) low = Math.min(low, aimAt.set(x, y, z).applyMatrix4(bone.matrixWorld).y - r);
    a.group.position.y += ((a.base || 0) + a.y - low) * smooth(a.t, 0, .1) * (1 - smooth(a.t, .7, .9));
  } else { a.group.rotation.x = 0; a.group.rotation.y = a.heading; if (a.swim || a.swimK > .01) swimPose(a, u, dt, time); if (a.dive || a.diveK > .01) divePose(a, u, dt, time); }      // hook: vale-water (divePose)
  const swinging = m?.hit && a.t > m.hit[0] - .12 && a.t < m.hit[1] + .1;
  smearLimbs(a, dt, swinging ? 1 : 0);             // only sword swings smear
}

// ----- Swimming -----
// Laid over the finished pose: treading water when still, breast-stroke at an easy pace, front crawl when pushing hard,
// and arms and legs everywhere while falling. The whole body tips forward about the chest.
const SWIM_BONES = u => [u.hips, u.torso, u.head, ...u.arms.flatMap(m => [m.shoulder, m.elbow, m.wrist]), ...u.legs.flatMap(l => [l.hip, l.knee, l.foot])];
const swimWas = Array.from({ length: 15 }, Q), swimHips = V(0, 0, 0), swimUp = V(0, 0, 0), swimTurn = Q(), swimEuler = new THREE.Euler();
// A smooth loop through poses given as [when, ...numbers].
function loopThrough(k, t) { t = ((t % 1) + 1) % 1; let i = 0; while (i < k.length - 1 && t >= k[i + 1][0]) i++; const p = k[i], q = k[i + 1] || [1, ...k[0].slice(1)], f = smooth(t, p[0], q[0]); return p.slice(1).map((v, j) => v + (q[j + 1] - v) * f); }
const BREAST_ARM = [[0, .05, 1.06, .1], [.16, .1, 1.04, .1], [.4, .56, .72, .2], [.56, .3, .3, .36], [.68, .07, .36, .34], [.84, .05, .8, .24]];      // out to the side, along the body, in front of the chest
const BREAST_LEG = [[0, .06, .09, -.05, 1.35], [.45, .07, .1, -.04, 1.3], [.68, .17, .5, .3, 1.1], [.8, .4, .42, .02, .2], [.92, .3, .14, -.05, .9]];      // out, up, forward, toes
const CRAWL_ARM = [[0, .1, 1.08, .02], [.12, .1, 1.02, .2], [.32, .13, .62, .56], [.52, .19, .1, .42], [.6, .27, -.1, .04], [.71, .42, .18, -.34], [.83, .4, .66, -.44], [.93, .2, 1, -.24]];
function swimPose(a, u, dt, time) {
  a.swimK = clamp((a.swimK || 0) + (a.swim ? 4.5 : -4) * dt, 0, 1); const k = smooth(a.swimK, 0, 1); if (k <= 0) return;
  const air = a.swim && (a.y > .4 || a.fall && a.fall.stage !== 'swirl' && a.fall.stage !== 'under' || !a.cave && whirlGap(a.x, a.z) < 2.6), ease = 1 - Math.exp(-dt * 6);
  a.crawls = (a.crawls || 0) + (smooth(a.speed, 1.65, 2.2) - (a.crawls || 0)) * ease; a.glides = (a.glides || 0) + ((air ? 0 : smooth(a.speed, .15, .85)) - (a.glides || 0)) * ease; a.flails = (a.flails || 0) + ((air ? 1 : 0) - (a.flails || 0)) * ease * 1.6;
  const go = a.glides, crawl = a.crawls * go, still = 1 - go, wild = Math.min(1, a.flails); a.stroke = (a.stroke || 0) + dt * (go * (.62 + crawl * .28 + a.speed * .06)); const c = a.stroke, two = Math.PI * 2, roll = Math.sin(c * two) * .5 * crawl, pull = smooth(c % 1, .3, .55) * (1 - smooth(c % 1, .62, .85)) * go * (1 - crawl);
  const bones = SWIM_BONES(u); bones.forEach((b, i) => swimWas[i].copy(b.quaternion)); swimHips.copy(u.hips.position);
  u.hips.position.set(0, .945, 0); u.hips.rotation.set(0, roll * .55, Math.sin(time * 1.3) * .03 * still); u.torso.rotation.set(-.12 * go - pull * .2 + .1 * still, roll * .5 + Math.sin(time * 1.1) * .08 * still, 0);
  u.head.rotation.set(-.85 * go + crawl * .25 - pull * .22 - .1 * still - wild * .5, crawl * (-.25 + Math.max(0, Math.sin(c * two + .4)) * -.9) + Math.sin(time * .6) * .2 * still, crawl * -.2 * Math.max(0, Math.sin(c * two)));
  u.arms.forEach((arm, i) => {
    const s = i ? 1 : -1, q = loopThrough(BREAST_ARM, c), w = loopThrough(CRAWL_ARM, c + i * .5), scull = time * 3.1 + i * .4;
    let x = q[0] + (w[0] - q[0]) * crawl, y = q[1] + (w[1] - q[1]) * crawl, z = q[2] + (w[2] - q[2]) * crawl; const lift = crawl * smooth((c + i * .5) % 1, .55, .75) * (1 - smooth((c + i * .5) % 1, .85, 1));
    x += (.5 + Math.sin(scull) * .13 - x) * still; y += (.2 + Math.cos(scull * 2) * .03 - y) * still; z += (.24 + Math.cos(scull) * .13 - z) * still;
    if (wild) { const f = time * 7 + i * 2.6; x += (.42 + Math.sin(f) * .2 - x) * wild; y += (.75 + Math.cos(f * .8) * .3 - y) * wild; z += (Math.sin(f * 1.3) * .34 - z) * wild; }
    arm.shoulder.quaternion.identity(); arm.elbow.quaternion.identity(); reach(arm, s, V(s * x, y, z), 1, .9 + lift * 1.4); grip(arm, s, null, .05);
  });
  u.legs.forEach((leg, i) => {
    const s = i ? 1 : -1, f = loopThrough(BREAST_LEG, c + .08), kick = Math.sin(c * two * 3 + i * Math.PI), egg = time * 3.4 + i * Math.PI;
    let x = f[0] + (.09 - f[0]) * crawl, y = f[1] + (.12 - f[1]) * crawl, z = f[2] + (.07 + kick * .14 - f[2]) * crawl, p = f[3] + (1.25 - f[3]) * crawl;
    x += (.2 + Math.cos(egg) * .12 - x) * still; y += (.3 + Math.sin(egg) * .06 - y) * still; z += (.06 + Math.sin(egg) * .22 - z) * still; p += (.5 - p) * still;
    if (wild) { const g = time * 6 + i * 2.9; z += (Math.sin(g) * .34 - z) * wild; y += (.34 + Math.cos(g) * .16 - y) * wild; }
    solveLeg(u.hips, leg, [s * x, y, z, p]);
  });
  bones.forEach((b, i) => b.quaternion.slerp(swimWas[i], 1 - k)); u.hips.position.lerpVectors(swimHips, u.hips.position, k);
  if (u.cape) { const f = Math.sin(time * 2.1) * .05; u.cape[0].rotation.set(-.06 * go + .3 * still + wild * 1.4 + f, 0, roll * .3); u.cape[1].rotation.set(-f * 1.5 + .1, 0, 0); }
  const tip = (.1 * still + go * (1.32 + crawl * .06 - pull * .16)) * (1 - wild) + wild * (a.fall?.stage === 'drop' || a.y > .4 ? time * 2.6 % 6.283 : .5), chest = 1.27, sink = .2 * still + .1 * go;
  swimTurn.setFromEuler(swimEuler.set(tip * k, a.heading, Math.sin(time * 1.2) * .04 * k, 'YXZ')); a.group.rotation.copy(swimEuler);
  const top = (a.base || 0) + a.y + SWIM_DEEP; swimUp.set(0, chest, 0).applyQuaternion(swimTurn);
  a.group.position.set(a.x - swimUp.x * k, (a.base || 0) + a.y + (SWIM_DEEP - sink + pull * .09 + Math.sin(time * 1.9) * .025 - swimUp.y) * k, a.z - swimUp.z * k);
}

// Trunks, posts and other round obstacles, sorted into 4 m squares so only nearby ones are checked.
let grid = null;
const NONE = [];
function solidsNear(x, z) {
  if (!grid) {
    grid = new Map();
    for (const s of solids) for (let i = Math.floor((s[0] - s[2] - 2.6) / 4); i <= Math.floor((s[0] + s[2] + 2.6) / 4); i++) for (let k = Math.floor((s[1] - s[2] - 2.6) / 4); k <= Math.floor((s[1] + s[2] + 2.6) / 4); k++) {
      const id = i * 1000 + k; (grid.get(id) || grid.set(id, []).get(id)).push(s);
    }
  }
  return grid.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) || NONE;
}

// Houses and walls (blocks), sorted into 16 m squares in the same way.
const blockGrid = { of: null, n: 0, cells: null };
function blocksAt(x, z) {
  const G = blockGrid;
  if (!G.cells || G.n !== blocks.length || G.of !== blocks[blocks.length - 1]) { G.cells = new Map(); G.n = blocks.length; G.of = blocks[blocks.length - 1]; for (const b of blocks) for (let i = Math.floor((b.x0 - 2) / 16); i <= Math.floor((b.x1 + 2) / 16); i++) for (let k = Math.floor((b.z0 - 2) / 16); k <= Math.floor((b.z1 + 2) / 16); k++) { const id = i * 1000 + k; (G.cells.get(id) || G.cells.set(id, []).get(id)).push(b); } }
  return G.cells.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)) || NONE;
}
function collide(a) {
  if (a.house) return collideIndoors(a);
  if (a.cave) return walkCave(a);
  if (deepCollide(a)) return;                          // hook: vale-water
  if (a.x < VALE.edge) return valeCollide(a);               // hook: vale-land
  a.onStep = false; if (a.x > 400 && oakWall(a)) return;      // hook: oakhaven (up on the city wall)
  if (walkHigh(a)) return;                             // hook: wonders (crags, decks and other high ground)
  if (portcullis.y < 1.7 && Math.abs(a.x) < 3 && Math.abs(a.z - ARENA.gate) < .55) a.z = ARENA.gate + (a.z < ARENA.gate ? -.55 : .55);
  if (a.x < -80) { if (walkTower(a)) return; }
  if (a.x > 700 && walkGold(a)) return;                // hook: hall
  [a.x, a.z] = keepOnLand(a.x, a.z, .6);
  for (const [x, z, r] of solidsNear(a.x, a.z)) {                    // slide around trunks and posts
    const d = Math.hypot(a.x - x, a.z - z), min = r + .22;
    if (d < min && d > .001) { a.x = x + (a.x - x) / d * min; a.z = z + (a.z - z) / d * min; }
  }
  for (const b of blocksAt(a.x, a.z)) {                // and stay out of houses
    const l = a.x - (b.x0 - .25), r = b.x1 + .25 - a.x, n = a.z - (b.z0 - .25), f = b.z1 + .25 - a.z, m = Math.min(l, r, n, f);
    if (m <= -.4 || (b.house && !a.walk4 && threshold(a, b.house)) || m <= 0) continue;
    if (m === l) a.x -= l; else if (m === r) a.x += r; else if (m === n) a.z -= n; else a.z += f;
  }
  if (a.x < -80 && walkPeak(a)) return;
  if (a.x > 360 && a.x < 560 && wade(a)) return;      // hook: land (the river of the east and its bridges)
  if (a.x < MERE.x1 && a.z > MERE.z0 && enterLake(a)) return;
  const pond = pondAt(a.x, a.z, .25);                  // stay on the bank
  if (pond) {
    const q = Math.atan2(a.z - pond.z, a.x - pond.x), r = rim(pond, q) + .25;
    a.x = pond.x + Math.cos(q) * r; a.z = pond.z + Math.sin(q) * r;
  }
  if (footing(a)) return;                              // hook: timber (terraces, steps, tree decks)
  a.base = a.house ? SILL : (a.base || 0) + ((a.onStep ? SILL : 0) - (a.base || 0)) * .3;
}
function fall(a, dt) {
  a.vy -= 13 * dt; a.y = Math.max(0, a.y + a.vy * dt);
  if (a.y === 0) a.vy = 0;
}
function slide(a, dt) {                               // knockback dies away quickly
  a.x += a.kx * dt; a.z += a.kz * dt;
  const k = Math.exp(-7 * dt); a.kx *= k; a.kz *= k;
  if (a === mine) drift(a, dt);                        // the pull of the mere
}
const turnTo = (a, want, rate) => a.heading += Math.atan2(Math.sin(want - a.heading), Math.cos(want - a.heading)) * Math.min(1, rate);
const busy = a => a.move || a.down > 0;

