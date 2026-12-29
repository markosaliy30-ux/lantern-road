// ---------- What Alexander does while he waits for you to come to him (stage 'dare') ----------
// Slow and few things: far away he is a statue; when you hesitate he tilts his head; then he wipes the hand that held the man on his cloak; at last the sword leaves the floor.
const WAITING = { r: [-.03, .29, .37], b: [0, -1, .08], e: [1, 0, 0], s: -.1, l: [.045, .32, .36], lw: 1, t: [.12, 0, 0], f: [-.19, .02, .19, .06], fy: [-.35, .35], hd: [.22, 0, 0] };
const wp = p => stanceOf({ ...WAITING, ...p }), WAIT_POSES = {
  doubt: wp({ t: [-.02, .2, -.1], h: [-.06, -.03], hd: [.02, -.12, .3] }),                       // you stop: he leans back a little and looks at you askance
  behind: wp({ l: [.46, .1, -.22], t: [.02, .34, -.1], h: [.05, -.02], hd: [.1, 0, .06] }), wiped: wp({ l: [.4, -.2, -.24], t: [.1, .42, -.16], h: [.06, -.02], hd: [.1, 0, .06] }), shown: wp({ l: [.42, .12, .34], t: [.02, -.02, .02], hd: [.1, 0, -.06] }),
  pull: wp({ r: [-.24, .5, .3], b: [-.06, -.92, .3], e: [.9, -.2, -.3], l: [.34, .0, .16], t: [-.08, -.34, .06], h: [-.05, -.02], hd: [.08, 0, .1] }),
  low: wp({ r: [-.42, -.08, .06], b: [-.62, -.52, .46], e: [0, -1, -.3], s: .03, l: [.32, -.14, .08], lw: .7, t: [.06, -.26, .12], y: -.03, h: [-.08, 0], f: [-.22, -.1, .19, .16], fy: [-.6, .2], hd: [.0, 0, .12] }),
  sway: wp({ r: [-.42, -.08, .1], b: [-.5, -.52, .62], e: [0, -1, -.3], s: .03, l: [.32, -.14, .08], lw: .7, t: [.1, .04, -.08], y: -.05, h: [.08, .02], f: [-.22, -.1, .19, .16], fy: [-.6, .2], hd: [.04, 0, -.1] })
};
const waits = { on: false, k: 0, t: 0, still: 0, far: 0, wipe: -1, near: -1, low: 0, act: '', spark: 0, now: stanceOf(WAITING), to: null, rate: 2.2 }, _wt = V(0, 0, 0);
const isWaiting = () => (game.stage === 'dare' || game.stage === 'king') && king.stanceName === 'await' && !king.move;
on('stage', s => { if (!['dare', 'king'].includes(s)) Object.assign(waits, { k: 0, t: 0, still: 0, far: 0, wipe: -1, near: -1, low: 0, act: '' }); });
everyFrame(29.5, dt => {                                // after the director has said how he stands, before he is drawn
  const w = waits; if (still()) return; w.on = isWaiting(); if (!w.on) { w.k = 0; w.act = ''; return; }
  if (game.stage === 'dare' && !reel.on) {
    const p = nearest(), d = Math.hypot(p.x - king.x, p.z - king.z), closing = w.far ? (w.far - d) / Math.max(dt, .001) : 0; w.far = d; w.t += dt; w.still = closing > .4 ? 0 : w.still + dt;
    if (w.near < 0 && d < 12.5) { w.near = 0; w.low = 0; } else if (w.near > 1.6 && d > 17) w.near = -1; if (w.wipe < 0 && w.near < 0 && d < 22 && w.t > .6) w.wipe = 0;
  }
  if (w.near >= 0) w.near += dt; else if (w.wipe >= 0 && w.wipe < 9) w.wipe += dt; const q = w.wipe, n = w.near; let to = null;
  if (n >= 0) { to = n < .6 ? 'pull' : Math.sin((n - .6) * 1.15) > -.2 ? 'low' : 'sway'; w.rate = n < 1.4 ? 5 : 2; }
  else if (q >= 0 && q < 2.9) { to = q < .6 ? 'behind' : q < 1.05 ? 'wiped' : q < 1.4 ? 'behind' : q < 1.95 ? 'wiped' : 'shown'; w.rate = 6; if (q > 2.6) to = null; }
  else { to = w.still > 1.4 && w.t > 2 ? 'doubt' : null; w.rate = 2.2; }
  w.act = to || ''; const e = 1 - Math.exp(-dt * w.rate), P = to ? WAIT_POSES[to] : STANCES.kingAwait; if (w.k === 0) { w.k = 1; if (game.stage === 'dare') w.now.set(game.tries ? STANCES.kingAwait : STANCES.kingCalm || STANCES.kingAwait); }
  const down = to === 'low' || to === 'sway'; for (let j = 0; j < POSE; j++) w.now[j] += (P[j] - (down && j === AT.b + 1 ? w.low : 0) - w.now[j]) * e;
  if (down) { king.u.sword.localToWorld(_wt.set(0, SWORD.tip, 0)); w.low = clamp(w.low + (_wt.y - .02) * dt * 5, -.45, .45); const moved = Math.abs(_wt.x - (w.x ?? _wt.x)) / Math.max(dt, .001); w.x = _wt.x; if (moved > .12 && _wt.y < .12 && (w.spark -= dt) < 0) { w.spark = .1; _wt.y = .02; sparks(_wt, 2); } }
});
{ const fighting = king.over; king.over = (a, P, time) => { if (waits.on && waits.k) P.set(waits.now); else fighting(a, P, time); }; }
// The bowed head of 37b-dread.js takes every tilt away; these few are meant.
everyFrame(37, () => { if (still()) return; const h = king.u.head, c = Math.min(1, dread.chin * 5); if (waits.on && waits.k) h.rotation.z += waits.now[AT.hd + 2] * c; else if (!king.move && manner.k > .01 && atEase()) h.rotation.z += manner.now[AT.hd + 2] * manner.k * c; });
// However he turns, the point stays in the one spot of stone it stands in.
const stuckAt = V(0, 0, 0); let stuck = false;
everyFrame(32, () => {
  if (still()) return; const w = waits; if (!w.on || !w.k || w.near >= 0 || game.stage !== 'dare' || reel.on) { stuck = false; return; } king.u.sword.localToWorld(_wt.set(0, SWORD.tip, 0)); if (!stuck) { if (w.act || Math.abs(w.now[AT.b]) > .03 || king.blend < 1) return; stuck = true; stuckAt.copy(_wt); }
  if (_wt.distanceTo(stuckAt) < .6) leanOnSword(stuckAt); else stuck = false;
});
