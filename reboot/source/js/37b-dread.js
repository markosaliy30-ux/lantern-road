// ---------- His presence: the room goes quiet for him, and so do you. Before the fight, and only to be seen and heard: his attacks know nothing of it ----------
const dread = { k: 0, beat: 0, walked: 0, x: 0, z: 0, flare: 0, chin: 0, set: null };
function lowThud(vol, from = 62, to = 30, long = .26, wait = 0) {
  const a = audio; if (!a.ctx || !a.out) return; const t = a.ctx.currentTime + wait, o = a.ctx.createOscillator(), g = a.ctx.createGain(); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g); g.connect(a.out); o.start(t); o.stop(t + long + .02);
}
on('stage', (s, was) => { if (s === 'king') Object.assign(dread, { x: king.x, z: king.z, walked: 0, beat: .4 }); if (s === 'fight' && was === 'king') { dread.flare = 1; lowThud(.8, 74, 24, 1.1); } });
everyFrame(44, dt => {
  const d = dread, s = game.stage, p = me(); if (still() || !p) return; const near = s === 'hall' ? .45 : s === 'king' ? 1 : 0; d.k += (near - d.k) * (1 - Math.exp(-dt * (near ? .9 : 5)));
  if (d.k > .02 && ['hall', 'king'].includes(s)) for (const f of fires) if (f.z < -4 && f.z > -70 && Math.abs(f.x) < 20) f.k = Math.min(f.k, 1 - .62 * d.k);      // every flame in his hall makes itself small
  if (d.flare > 0) { if (d.flare === 1) for (const f of fires) if (f.k > .05 && f.z < -4 && Math.abs(f.x) < 20) f.k = 1.9; d.flare = Math.max(0, d.flare - dt); }      // and then he lets them burn
  if (s === 'king') {                                  // his steps: slow, and felt through the floor
    const go = Math.hypot(king.x - d.x, king.z - d.z); d.x = king.x; d.z = king.z; if (go < .5) d.walked += go;
    if (d.walked > .78) { d.walked = 0; shake(.17); lowThud(.6, 58, 26, .34); puff(king.x, king.y + .04, king.z, 5, .3, 0, .4, 0, 1.2, .35, .3); for (const f of fires) if (f.z < -4) f.k *= .72; }
  }
  const weak = s === 'fight' && p.hp < 35 && !p.dead; if (s === 'king' || s === 'hall' && d.k > .2 || weak) { if ((d.beat -= dt) < 0) { d.beat = weak ? .78 : s === 'king' ? .92 : 1.25; const v = weak ? .3 : .34 * Math.max(.4, d.k); lowThud(v, 54, 34, .16); lowThud(v * .7, 48, 30, .18, .2); } }      // your own heart
  if (s === 'king' || d.flare > 0) for (const q of players) if (!q.dead) { const t = game.time * 34 + q.id * 5; q.jolt.x += Math.sin(t) * .0035; q.jolt.y += Math.sin(t * 1.31) * .0045; }      // the axe will not keep still
});
// He looks at you from under his brow, and his head never moves for nothing.
everyFrame(36, dt => {
  const d = dread, h = king.u.head, s = game.stage, calm = (s === 'king' || s === 'fight') && !king.move && !king.stunned; if (still()) return; d.chin += ((calm ? .17 : 0) - d.chin) * (1 - Math.exp(-dt * 3)); if (d.chin < .002) return;
  if (h.rotation.x !== d.set) { h.rotation.x += d.chin; h.rotation.z *= 1 - d.chin * 5; d.set = h.rotation.x; }
});
