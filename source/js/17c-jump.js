// ---------- Jumping ----------
// The whole jump is worked out from height and upward speed alone, so a friend's jump on your screen looks like your own.
// In order: a quick crouch with the arms back, a push off the toes, the flight, legs reaching for the ground, and knees that take the weight.
const CROUCH = .06, SPRING = 4.6;                      // seconds from the key to leaving the ground; upward speed
const pullOf = a => a.moon ? 3.6 : 13;                 // gravity (moon boots: see 21-frame)
// Arms as [shoulder forward(-)/back, out to the side, elbow bend] for each moment: crouch, push, top, falling, touching down.
const HOP_ARMS = [[.8, .14, -.35], [-1.85, .26, -.5], [-.95, .92, -.7], [-.55, 1.05, -.6], [-.3, .5, -.7]];
const LEAP_LEAD = [[.45, .16, -1.1], [.95, .3, -.6], [.8, .62, -.4], [.42, .85, -.5], [.6, .34, -1.15]], LEAP_TRAIL = [[-.3, .1, -1.35], [-1.5, .24, -1.0], [-1.12, .5, -.85], [-.58, .8, -.8], [-.6, .22, -1.35]];
// Torso lean, hip tilt, head and how high the busy hand (sword, torch) rides at the same moments.
const HOP_BODY = [[.36, .24, -.3, -.13], [-.1, -.04, -.12, .26], [.14, -.1, 0, .18], [.1, 0, .16, .15], [.14, .06, .08, .02]], LEAP_BODY = [[.12, .06, -.06, -.06], [-.05, -.02, -.1, .2], [.08, .02, 0, .16], [.02, .02, .1, .12], [.04, .02, .04, .02]];
// Legs as [thigh forward(-)/back, out, knee bend, toes down].
const HOP_LONG = [.07, .02, .14, .95], HOP_TUCK = [[-.92, .05, 1.5, .5], [-.5, .08, 1.38, .8]], HOP_HANG = [[-.5, .06, .95, .6], [-.12, .09, .75, .85]], HOP_REACH = [[-.3, .05, .42, .12], [-.2, .07, .4, .3]];
const LEAP_LEGS = [[[-1.2, .02, 1.5, .3], [-1.05, .02, .75, .05]], [[.66, .03, .2, 1.2], [.46, .05, 1.0, 1.35]]];      // the leading leg early and late, then the trailing one

const soleHeight = p => p >= 0 ? ANKLE * Math.cos(p) + BALL * Math.sin(p) : ANKLE - p * .05;      // how high an ankle is with the foot on the ground
// Keeps count of where in a jump somebody is. Runs once a frame, before the pose is made.
function hopStep(a, dt, cadence) {
  const h = a.hop ||= { up: false, t: 9, left: 0, w: 0, push: 0, down: 0, dip: 0, dipV: 0, lead: 0, side: 1, go: 0, big: 0, tall: 1, wild: 0, steer: false, hit: 0, chosen: false, redo: false, body: [0, 0, 0, 0] };
  const other = a.swim || a.fly || a.fall && a.fall.stage !== 'leap' || a.dead || a.down > 0 || a.move === 'roll', size = a.size || 1, up = a.y > 0 && !other, pull = pullOf(a), ready = a.spring && !other ? a.spring : null;
  if ((ready || up && !h.up) && !h.chosen) {           // push off with whichever foot is on the ground, or has just left it
    const c = ((a.phase / (Math.PI * 2) + cadence * (ready ? CROUCH + .02 : .02)) % 1 + 1) % 1;
    h.chosen = true; h.lead = a.speed < .3 ? 1 - h.lead : c > .08 && c < .58 ? 1 : 0; h.redo = h.w > 0; h.big = ready ? 1 : 0;
  }
  const side = h.lead ? -1 : 1; h.side = h.redo ? h.side + clamp(side - h.side, -dt * 24, dt * 24) : side;
  if (ready) { h.t = 0; h.left = 1; h.push = h.down = (.2 - .1 * h.go) * smooth(1 - ready.t / CROUCH, -.1, 1); }
  if (up) {
    if (!h.up) { h.t = 0; h.steer = false; if (!a.spring && !h.down) h.push = 0; }
    h.t += dt; const speed = Math.sqrt(a.vy * a.vy + 2 * pull * a.y); h.left = (a.vy + speed) / pull; h.hit = speed;
    h.big = Math.max(h.big, smooth(h.t + h.left, .12, .45)); h.tall = clamp(speed * speed / (2 * pull) / size / .6, .4, 1);      // a giant hardly has time to tuck h.down = h.push * (1 - smooth(h.t, 0, .1));
    // The stride goes on unseen, timed so that the leading heel strikes just as they land.
    if (h.t > .2 && h.left > .26) h.steer = true;
    if (h.steer) { const want = h.lead * Math.PI - cadence * Math.PI * 2 * h.left; a.phase = want + Math.PI * 2 * Math.round((a.phase - want) / (Math.PI * 2)); }
  } else if (!ready) { h.chosen = false; h.down *= Math.exp(-dt * 14); }
  if (h.up && !up) { h.left = 0; if (!other) h.dipV = 9 * Math.tanh(h.hit / 9) / size ** .6 * h.big; }
  h.up = up;
  // The legs give under the weight like a spring that never bounces; a run rolls out of it sooner.
  if (up) { h.dip += (.045 * h.big * (1 - smooth(h.left, .02, .2)) - h.dip) * Math.min(1, dt * 22); h.dipV = 0; }
  else { const k = 9.2 + h.go * 3.8, e = Math.exp(-k * dt), n = h.dipV + k * h.dip; h.dip = (h.dip + n * dt) * e; h.dipV = (h.dipV - n * k * dt) * e; if (h.dip < .0005 && h.dipV < .01) h.dip = h.dipV = 0; }
  const forward = .3 + .7 * smooth(a.along[1], -.2, .6), go = smooth(a.speed, .5, 3.6) * forward; h.go += (go - h.go) * (up ? Math.min(1, dt * 6) : 1);
  h.w = clamp(h.w + dt * (up || ready ? 1 / .07 : -1 / (.34 - .12 * h.go)), 0, 1); if (other) h.w = Math.max(0, h.w - dt * 6);
  // Blend from moment to moment.
  const p = [smooth(h.t, 0, .14), smooth(h.t, .13, .36), 1 - smooth(h.left, .12, .4), 1 - smooth(h.left, 0, .13)];
  const bent = ready && h.redo ? smooth(1 - ready.t / CROUCH, 0, 1) : 1;      // jumping again straight out of a landing
  h.at = k => { let v = bent < 1 ? mixTo(k[4], k[0], bent) : k[0]; for (let i = 0; i < 4; i++) if (p[i] > 0) v = p[i] === 1 ? k[i + 1] : mixTo(v, k[i + 1], p[i]); return v; };
  h.k = smooth(h.w, 0, 1) * h.big; h.body = mixTo(h.at(HOP_BODY), h.at(LEAP_BODY), h.go).map(v => v * h.k); a.heave = h.body[3];
  h.wild = up ? smooth(-a.vy, 6.5, 11) : h.wild * Math.exp(-dt * 9);
  return h;
}
function hopArm(a, h, arm, i, side) {                  // over the arm swing that is already there
  if (h.k < .001) return;
  const [x, out, bend] = mixTo(h.at(HOP_ARMS), mixTo(h.at(LEAP_TRAIL), h.at(LEAP_LEAD), .5 + (i ? -.5 : .5) * h.side), smooth(h.go, 0, .65)), s = arm.shoulder.rotation, e = arm.elbow.rotation, wave = h.t * 10 + i * 2.2, k = h.k * (i ? 1 : 1 - a.itch);
  s.x += (x + (i ? -.1 : .1) * h.side * (1 - h.go) + Math.sin(wave) * .7 * h.wild - s.x) * k; s.y *= 1 - k; s.z += (side * (out + (Math.cos(wave) * .4 + .3) * h.wild) - s.z) * k; e.x += (bend - e.x) * k;
}
// Where a foot is in the air, given where the stride would have it on the ground.
function hopFoot(a, h, i, side, f, hipY) {
  const high = a.y / (a.size || 1), first = i === h.lead, late = first ? 0 : .05 * h.go;
  const push = 1 - smooth(h.t, .03 + late, .13 + late * 1.6), land = 1 - smooth(h.left, .02, .17 + .13 * h.go), w = 1 - (1 - Math.max(push, land)) * h.big * h.tall;
  const on = f.slice();
  if (push > 0) {                                      // the foot stays where it is and the heel comes up until the leg is straight
    const heel = Math.min(1.05, smooth(high + hipY - .945, -.13, .13) * 1.05) * (first ? 1 - h.go : 1);
    if (heel > on[3]) { on[1] += soleHeight(heel) - soleHeight(on[3]); on[2] += (BALL - BALL * Math.cos(heel) + ANKLE * Math.sin(heel) * .4) * (1 - h.go); on[3] = heel; }
    on[1] -= high * push / (push + land);
  }
  const j = first ? 0 : 1, up = smooth(h.t, .1, .32), reaching = 1 - smooth(h.left, .1, .34), loose = smooth(h.t, .5, 1.1) * smooth(h.left, .3, .8), sway = Math.sin(h.t * 2.3 + j * 2.5) * .16 * loose + Math.sin(h.t * 8 + j * 3) * .4 * h.wild;
  const stand = mixTo(mixTo(mixTo(HOP_LONG, HOP_TUCK[j], up), HOP_HANG[j], loose), HOP_REACH[j], reaching), leap = mixTo(mixTo(...LEAP_LEGS[j], smooth(h.t, .14, .42)), HOP_HANG[j], loose * .5); stand[0] += sway; leap[0] += sway;
  const s = poseFoot(stand, side, 0, false), l = poseFoot(leap, side, 0, false); l[0] += l[2] * a.along[0]; l[2] *= Math.max(.5, Math.abs(a.along[1])) * (a.along[1] < -.2 ? -1 : 1);
  const out = mixTo(mixTo(s, l, h.go), on, w);
  // A leg is never pulled quite straight: a knee that locks and lets go looks like a jerk.
  const dx = out[0] - side * .095, dy = out[1] - hipY + .03, d = Math.hypot(dx, dy, out[2]), soft = .75 + .075 * (1 - Math.exp(-(d - .75) / .075)), k = d > .75 ? 1 + (soft / d - 1) * smooth(h.t, -.03, .05) * (1 - land) : 1;
  out[0] = side * .095 + dx * k; out[1] = hipY - .03 + dy * k; out[2] *= k;
  out[1] = Math.max(out[1], soleHeight(out[3]) - high);      // never into the ground
  return out;
}
// How far back the cape must hang to clear a leg stretched out behind.
const capeClear = u => Math.max(...u.legs.map(l => Math.atan2(.27 * Math.sin(l.hip.rotation.x + u.hips.rotation.x) + .03, .52 + .27 * Math.cos(l.hip.rotation.x)))) - u.torso.rotation.x - u.hips.rotation.x;
