// ---------- How it ends: his fall and what he understands; your fall and his turned back ----------
const SLUMP = { ...EASY, r: [-.25, -.3, .3], b: [-.3, -.5, .8], l: [.25, -.3, .3], lw: 1, lb: [.3, -.5, .8], t: [.62, 0, .04], y: -.46, h: [0, -.06], f: [-.15, -.38, .17, -.34], fy: [-.1, .15], k: [.02, .02], hd: [.5, 0, .05] };
const DRAINED = { ...SLUMP, r: [-.22, -.28, .22], l: [.24, -.29, .2], t: [.34, 0, .02], hd: [.3, 0, 0] };
kingMove('undone', [[0, { r: [-.5, .3, .1], b: [-.7, .5, .2], l: [.46, .3, .02], lw: 1, lb: [.7, .5, .1], t: [-.42, -.3, .1], y: -.06, h: [0, -.1], f: [-.22, -.28, .18, .1], hd: [.2, .2, 0] }],
  [.42, { r: [-.46, .05, .2], b: [-.5, -.4, .7], l: [.4, .02, .22], lw: 1, lb: [.4, -.5, .7], t: [.12, -.2, .1], y: -.12, h: [-.03, -.08], f: [-.2, -.44, .18, -.05], hd: [.3, .1, 0] }],
  [.95, { r: [-.34, .12, .4], b: [-.1, -.9, .4], l: [.36, -.02, .24], lw: 1, lb: [.3, -.8, .4], t: [.5, .12, -.08], y: -.17, h: [.03, .02], f: [-.2, -.3, .2, .12], hd: [.1, -.1, 0] }],
  [1.45, { r: [-.32, .16, .42], b: [-.06, -.95, .3], l: [.36, -.06, .22], lw: 1, lb: [.3, -.8, .4], t: [.42, .1, -.1], y: -.14, h: [.02, .0], f: [-.18, -.26, .2, .1], hd: [.0, -.1, 0] }],
  [2.0, { ...SLUMP, r: [-.3, -.02, .4], b: [-.1, -.7, .7], l: [.32, -.16, .3], t: [.5, .1, -.02], y: -.44, f: [-.17, -.36, .19, -.16], hd: [.2, 0, 0] }], [2.18, { ...SLUMP, y: -.475, t: [.72, 0, 0] }], [2.7, SLUMP], [3.6, { ...SLUMP, r: [-.24, -.33, .26], l: [.24, -.33, .26], t: [.58, 0, .02] }], [30, { ...SLUMP, r: [-.24, -.33, .26], l: [.24, -.33, .26], t: [.56, 0, .02] }]], {});
kingMove('seesYou', [[0, { ...SLUMP, r: [-.24, -.33, .26], l: [.24, -.33, .26], t: [.58, 0, .02] }], [1.5, { ...DRAINED, hd: [-.05, 0, .06] }], [3.2, { ...DRAINED, t: [.18, 0, .02], hd: [-.12, 0, .08] }], [40, { ...DRAINED, t: [.2, 0, .02], hd: [-.12, 0, .08] }]], {});
kingMove('reaches', [[0, { ...DRAINED, t: [.18, 0, .02], hd: [-.12, 0, .08] }], [1.0, { ...DRAINED, r: [-.3, .2, .4], t: [.26, .16, 0], hd: [-.12, 0, .06] }], [1.6, { ...DRAINED, r: [-.26, .44, .46], t: [.3, .2, 0], hd: [-.14, 0, .05] }], [2.4, { ...DRAINED, r: [-.26, .41, .46], t: [.32, .2, 0], hd: [-.1, 0, .05] }], [3.5, { ...DRAINED, r: [-.2, -.26, .3], t: [.46, .05, .02], hd: [.25, 0, .04] }], [40, { ...DRAINED, r: [-.2, -.28, .28], t: [.5, .02, .02], hd: [.34, 0, .04] }]], {});
const ONSIDE = { ...EASY, r: [-.02, -.02, .4], l: [.12, -.2, .34], lw: 1, t: [.5, .1, 0], y: -.4, f: [-.1, .12, .1, -.06], k: [.02, .06], fy: [-.1, .1], hd: [.22, 0, 0] };
kingMove('sinks', [[0, { ...DRAINED, r: [-.2, -.28, .28], t: [.5, .02, .02], hd: [.34, 0, .04] }], [.9, { ...DRAINED, r: [-.3, -.4, .34], t: [.72, -.1, .22], h: [-.04, -.04], hd: [.3, 0, .1] }], [1.7, { ...DRAINED, r: [-.36, -.3, .34], t: [.66, -.12, .34], y: -.47, h: [-.08, -.04], hd: [.2, 0, .16] }], [2.9, { ...ONSIDE, t: [.55, 0, .2] }], [4, ONSIDE], [60, ONSIDE]], { sink: [1.25, 3.0] });
// He lets himself down on his right side; whatever part is lowest rests on the floor.
const RESTS = [['head', .11, 0, .13], ['chest', .2, 0, .2], ['chest', .08, 0, .17], ['torso', .1, 0, .17], ['hips', 0, 0, .18]];
function kingTumble(a, u) {
  const m = a.move && MOVES[a.move], g = a.group; if (!m?.sink) { if (a.sunk) { a.air = false; a.sunk = false; placeFeet(a); } return; }
  const s = clamp((a.t - m.sink[0]) / (m.sink[1] - m.sink[0]), 0, 1), on = s < .8 ? smooth(s, 0, .8) ** 1.5 * 1.03 : 1 + .03 * Math.cos((s - .8) / .2 * Math.PI) * (1 - s) / .2; a.air = s > .12; a.sunk = true; if (s <= 0) return;
  const h = .42 * a.size; g.rotation.set(.12 * on, a.heading, 1.38 * on, 'YXZ'); g.position.y += h; g.position.sub(_low.set(0, h, 0).applyQuaternion(g.quaternion)); g.updateMatrixWorld(true); let low = 9;
  for (const [b, y, z, r] of RESTS) low = Math.min(low, boneAt(u[b], 0, y, z, _low).y - r * a.size); for (const l of u.legs) low = Math.min(low, boneAt(l.knee, 0, 0, .02, _low).y - .075 * a.size, boneAt(l.foot, 0, -.03, .04, _low).y - .05 * a.size);
  g.position.y += (a.y - low) * Math.min(1, on * 1.4);
}

const dropBlade = (w, v) => { if (!w.visible) return; letFall(w, v); const glowing = w.material.userData.uGlow.value; const was = glowing.x; let last = 1; during(1.7, k => { const q = Math.max(0, 1 - k) * (1 + .5 * Math.sin(k * 40) * (1 - k)); glowing.setScalar(was * q - 1.2 * (1 - q)); last = q; }); };
function beginEnding(at = null, who = null) {               // guests are told where he fell and to whom he speaks
  if (reel.on && reel.kind === 'ending') return; if (net.guest && at?.isVector3) { king.x = at.x; king.z = at.z; placeFeet(king); king.u.cloak.fresh = true; } reel.who = who || nearest(); quenchLight(); hideChain(); king.awake = false; king.solid = true; king.speed = 0; king.y = 0; king.hang = 0; king.freeze = 0; reel.skip = null; players.forEach(p => { p.hooked = false; p.locked = false; });
  king.state = 'down'; king.scene = null; king.warp = null; playFilm('ending', endScene); if (!net.guest) emit('kingDown', V(king.x, 0, king.z), reel.who);
}
on('kingDown', beginEnding);
function* endScene() {
  const p = players.includes(reel.who) ? reel.who : nearest(), F = V(p.x - king.x, 0, p.z - king.z); if (F.lengthSq() < .01) F.set(0, 0, 1); F.normalize(); const S = V(F.z, 0, -F.x), aim = V(0, 0, 0), eye = V(0, 0, 0), facingYou = Math.atan2(F.x, F.z), out = (f, s, y) => eye.set(king.x, y, king.z).addScaledVector(F, f).addScaledVector(S, s);
  seen.set(p.x, 1.5, p.z); king.look = seen; king.stare = false; king.lookRate = 3; king.mood = 'shock'; king.breath = 3; const turnFrom = king.heading, turn = angleTo(turnFrom, facingYou); during(.9, k => { king.heading = turnFrom + turn * k; });
  // The last blow goes through him; two steps, and his knees do not hold.
  { const far = Math.max(3.9, Math.hypot(p.x - king.x, p.z - king.z)); p.x = king.x + F.x * far; p.z = king.z + F.z * far; keepInside(p, .36); placeFeet(p); }      // out of the picture
  act(king, 'undone', { blend: .12 }); shoot(t => out(3.0 - t * .06, 2.7 - t * .12, 1.0), () => aim.copy(spotOn('chest', 0, 0, 0)), { fov: 48, ease: .35 }); during(3, k => { heat.k = .9 * (1 - k); }); yield .5; king.look = null; yield 1.42;
  // Unseen, the player stands before him.
  const d = clamp(Math.hypot(p.x - king.x, p.z - king.z), 2.7, 3.4); Object.assign(p, { x: king.x + F.x * d, z: king.z + F.z * d, heading: facingYou + Math.PI, move: null, vx: 0, vz: 0, speed: 0, kx: 0, kz: 0 }); placeFeet(p); seen.set(p.x, 1.55, p.z);
  { const k = V(king.x, 0, king.z); smoke(k, 12); emit2('blow', k, .7); shake(.35); } king.fist2 = 0; const w1 = king.u.sword, w2 = king.u.sword2; yield .3; king.dropped = true; dropBlade(w1, V(-S.x * .5 + F.x * .5, .2, -S.z * .5 + F.z * .5)); yield .32; if (king.twin) { king.dropped2 = true; dropBlade(w2, V(S.x * .7 + F.x * .3, .3, S.z * .7 + F.z * .3)); }
  king.mood = 'spent'; yield .5; shoot(t => out(1.75, -1.9 + t * .05, .34), () => aim.copy(w1.position).setY(.12).lerp(_hw.set(king.x, .7, king.z), .35), { fov: 40 }); yield 2.3;
  // Silence. Then he lifts his head.
  king.breath = 2; shoot(t => out(2.0 - t * .05, .42 - t * .02, .98 + Math.min(.12, t * .03)), () => aim.copy(spotOn('head', 0, .06, .02)), { fov: 27 }); yield .6; act(king, 'seesYou', { blend: .4 }); king.look = seen; king.stare = true; king.lookRate = 1.1; king.mood = 'hate'; king.moodRate = 2; yield 1.5; king.mood = 'shock'; yield .35; const a = kingSays('won-1'); yield until(a + .5);
  // Those eyes.
  king.moodRate = 1.6; king.mood = 'sorrow'; shoot(t => eye.set(p.x, 1.9, p.z).addScaledVector(F, 1.0 - t * .03).addScaledVector(S, .78), () => aim.copy(spotOn('head', 0, 0, 0)), { fov: 40 }); yield .5; const b = kingSays('won-2'); act(king, 'reaches', { blend: .5, rate: .8 }); yield until(b + .4);
  king.mood = 'grief'; king.lookRate = 1; shoot(t => out(1.55 - t * .03, -.5, .92), () => aim.copy(spotOn('head', 0, .06, .02)), { fov: 28 }); yield .3; const c = kingSays('won-3'); yield until(c + .5);
  // He sinks to the ground. He breathes; he will live.
  king.mood = 'spent'; king.moodRate = 2; king.tumble = kingTumble; act(king, 'sinks', { blend: .5 }); king.look = null; king.lookRate = 1.5; shoot(t => out(2.9 + t * .06, 1.5, .8 + t * .08), () => aim.set(king.x, .5, king.z).lerp(spotOn('chest'), .4), { fov: 44 }); yield 2.6; { const k = spotOn('chest').setY(0); smoke(k, 8); emit2('blow', k, .3); } king.breath = 2.2; yield 1.9;
  if (!net.guest) setStage('won'); const rise = V(eye.x, eye.y, eye.z); shoot(t => rise.set(king.x, 1.3 + t * .42, king.z).addScaledVector(F, 3.1 + t * .32).addScaledVector(S, 1.2 - t * .05), () => aim.set(king.x, .45, king.z), { fov: 46, ease: 2.5 });
}

// ----- All of you have fallen: he lowers the blade and turns his back -----
kingMove('lowers', [[0, KREADY], [.9, { ...KREADY, r: [-.36, -.1, .1], b: [-.2, -.75, .6], t: [.06, -.1, 0], y: -.02, f: [-.17, -.08, .17, .12], l: [.31, -.16, .06], lw: .5, lb: [.2, -.75, .6], hd: [.1, 0, 0] }], [2.4, { ...KREADY, r: [-.34, -.16, .06], b: [-.15, -.8, .55], t: [.14, -.04, 0], y: -.02, f: [-.16, -.05, .16, .08], l: [.31, -.17, .05], lw: .5, lb: [.15, -.8, .55], hd: [.16, 0, 0] }], [30, { ...KREADY, r: [-.34, -.16, .06], b: [-.15, -.8, .55], t: [.14, -.04, 0], y: -.02, f: [-.16, -.05, .16, .08], l: [.31, -.17, .05], lw: .5, lb: [.15, -.8, .55], hd: [.16, 0, 0] }]], {});
function* downScene() {
  const p = me(), F = V(p.x - king.x, 0, p.z - king.z), far = F.length(); if (far < .01) F.set(0, 0, 1); F.normalize(); const S = V(F.z, 0, -F.x), eye = V(0, 0, 0), aim = V(0, 0, 0); seen.set(p.x, .4, p.z);
  king.speed = 0; king.awake = false; king.look = seen; king.stare = true; king.lookRate = 2; king.mood = 'hate'; yield () => !king.move; king.state = 'after'; king.y = 0; king.air = false; king.warp = null; hideChain(); act(king, 'lowers', { blend: .35 }); king.breath = 2.6;
  // From the floor, past the one who lies there.
  shoot(t => eye.set(p.x, .55 + t * .06, p.z).addScaledVector(F, 2.7 + t * .12).addScaledVector(S, 1.25), () => aim.set(p.x, .3, p.z).lerp(spotOn('chest', 0, .1, 0), .72), { fov: 46, ease: 1.6 }); const t0 = king.heading, turn = angleTo(t0, Math.atan2(F.x, F.z)); during(1.1, k => { king.heading = t0 + turn * k; }); yield 1.9;
  king.mood = 'sorrow'; king.moodRate = 1.5; yield .6; king.stare = false; king.look = null; king.lookRate = 2; const h0 = king.heading; king.move = null; king.stance = STANCES.kingWalk; king.stanceName = 'leaves'; king.settle = .5; during(1.5, k => { king.heading = h0 + Math.PI * k; }); yield .7; king.along = [0, 1];
  reel.frame.push(dt => { king.speed += (1.15 - king.speed) * Math.min(1, dt * 2); king.x += Math.sin(king.heading) * king.speed * dt; king.z += Math.cos(king.heading) * king.speed * dt; const x = king.x, z = king.z; keepInside(king, .7); if (Math.hypot(king.x - x, king.z - z) > .001) king.speed *= .8; });
}
on('stage', s => { if (s === 'down') { quenchLight(); hideChain(); playFilm('down', downScene, { bars: false }); } if (s === 'won' && !(reel.on && reel.kind === 'ending')) beginEnding(); });

// ----- How you fall: thrown on your back by a great blow, spun round by a cut, or folded over by anything else -----
const LIMP = { r: [-.42, .2, .06], b: [-.6, .7, .2], s: .5, two: 0, l: [.4, .14, .1], lw: 1, t: [.06, .1, .06], y: .012, f: [-.17, 0, .15, .03], k: [0, .035], hd: [.1, .35, .1] };
heroMove('dieBack', [[0, HOLD], [.14, { ...LIMP, r: [-.4, .3, .2], l: [.36, .36, .24], t: [-.5, .1, .04], y: -.12, h: [0, -.12], f: [-.16, .1, .14, .16], hd: [.4, 0, 0] }], [.42, { ...LIMP, r: [-.44, .5, .1], l: [.42, .5, .12], t: [-.3, .1, 0], k: [.1, .22], hd: [-.3, 0, 0] }], [.7, { ...LIMP, t: [.02, .1, .02], hd: [-.12, .1, 0] }], [.86, { ...LIMP, t: [.12, .1, .05], hd: [.12, .2, .05] }], [1.3, LIMP], [60, LIMP]], { length: 60, fall: [.05, .6], lay: [-1.46, .08] });
const CURLED = s => ({ ...LIMP, r: [-.1, -.02, .36], b: [-.4, .1, .9], l: [.12, -.12, .34], t: [.42, .1 * s, 0], y: -.14, f: [-.1, .16, .1, -.04], k: [.1, .04], hd: [.25, 0, .1 * s] });
for (const [name, s] of [['dieLeft', 1], ['dieRight', -1]]) heroMove(name, [[0, HOLD], [.16, { r: [-.34, .1, .22], b: [-.6, .1, .8], s: .55, two: 0, l: [.3, .1, .1], lw: 1, t: [.05, .95 * s, -.2 * s], y: -.1, h: [.05 * s, 0], f: [-.15, -.1, .13, .12], hd: [.1, .3 * s, 0] }], [.5, { ...LIMP, r: [-.3, -.1, .3], b: [-.4, -.1, .9], l: [.3, -.14, .22], t: [.42, .8 * s, -.3 * s], y: -.36, h: [.08 * s, 0], f: [-.15, -.24, .15, .02], hd: [.3, .2 * s, 0] }], [1.05, CURLED(s)], [1.5, CURLED(s)], [60, CURLED(s)]], { length: 60, fall: [.42, 1.08], lay: [.12, -1.36 * s] });
on('playerDown', p => { if (!p.local) return; const m = king.move && MOVES[king.move], h = m?.hits?.find(h => king.t <= h.t[1] + .05), left = h?.by === 'left', how = king.move === 'hook' ? 'die' : h?.great || h?.quake || king.move === 'lunge' || h?.dmg >= 44 ? 'dieBack' : h ? left ? 'dieLeft' : 'dieRight' : 'die'; if (how !== 'die') act(p, how, { blend: .08 }); });
