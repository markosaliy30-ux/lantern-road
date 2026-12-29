// ---------- How Alexander carries himself between two blows, while he has only one sword ----------
// Every blow of 32-king-moves.js ends in one of these; from there he strolls on, and passes from one to the next when nothing happens.
const AFTER = { sweep: 'shoulder', cleave: 'scrape', lunge: 'look', feint: 'shoulder', cuts2: 'scrape', cuts3: 'look', spin: 'shoulder', bash: 'scrape', leap: 'shoulder', backcut: 'shoulder', kick: 'scrape', stepback: 'point' };
const MANNERS = {
  shoulder: { pose: SHOULDER, next: 'roll', long: 2.6 }, roll: { pose: { ...SCRAPE, r: [-.5, .16, .1], t: [0, -.1, .08], hd: [-.06, 0, .1] }, next: 'scrape', long: .85 },
  scrape: { pose: SCRAPE, next: 'look', long: 2.4 }, look: { pose: GAZE_AT, next: 'shoulder', long: 1.7 }, point: { pose: { ...SCRAPE, r: [-.34, .28, .4], b: [.1, .02, 1], t: [.02, -.4, .08] }, next: 'scrape', long: .8 }
};
for (const n in MANNERS) MANNERS[n].at = stanceOf(MANNERS[n].pose, KREADY);
const manner = { name: 'shoulder', t: 0, k: 0, now: stanceOf(SHOULDER, KREADY), want: stanceOf(SHOULDER, KREADY), was: null, spark: 0, low: 0 }, _scraped = V(0, 0, 0);
const atEase = () => king.state === 'fight' && game.stage === 'fight' && !king.scene && !king.safe && king.phase < 2;
everyFrame(29, dt => {
  if (still() || !atEase()) { manner.k = 0; manner.was = king.move; return; } const m = manner;
  if (king.move) { const p = king.target; if (p && !p.dead) king.look = { x: p.x, y: 1.5, z: p.z }; m.was = king.move; m.t = 0; return; }      // his eyes never leave you
  if (m.was) { m.name = AFTER[m.was] || 'scrape'; m.k = 1; m.now.set(MANNERS[m.name].at); m.was = null; m.t = 0; }
  m.t += dt; if (m.t > MANNERS[m.name].long) { m.name = MANNERS[m.name].next; m.t = 0; }
  const e = 1 - Math.exp(-dt * 7), w = m.want, way = m.t / MANNERS[m.name].long; w.set(MANNERS[m.name].at); const B = AT.b, E = AT.e;
  if (m.name === 'roll') { const a = .35 - smooth(way, 0, 1) * (TURN + 1.6), c = Math.cos(a) * .72, s = Math.sin(a) * .72; w[B] = -.62; w[B + 1] = c; w[B + 2] = -s; w[E] = -.3; w[E + 1] = -s; w[E + 2] = -c; }      // the wrist lets the sword fall forward, round, and up again
  else if (m.name === 'look') { const a = -.5 + 2.2 * smooth(way, .1, .9); w[E] = -Math.cos(a); w[E + 1] = Math.sin(a) * .4; w[E + 2] = -Math.sin(a); }      // he turns the blade in the light
  if (m.name === 'scrape') { king.u.sword.localToWorld(_scraped.set(0, SWORD.tip, 0)); m.low = clamp(m.low + (_scraped.y - .03) * dt * 7, -.45, .45); w[B + 1] -= m.low; }      // whatever his stride does, the point stays on the floor
  const quick = m.name === 'roll' ? 1 - Math.exp(-dt * 26) : e; for (let j = 0; j < POSE; j++) m.now[j] += (w[j] - m.now[j]) * (j >= B && j < E + 3 ? quick : e);
  m.k += (1 - smooth(king.run, .15, .6) - m.k) * e;
  if (m.name === 'scrape' && king.speed > .5 && (m.spark -= dt) < 0) { m.spark = .09; king.u.sword.localToWorld(_scraped.set(0, SWORD.tip, 0)); if (_scraped.y < .16) { _scraped.y = .02; sparks(_scraped, 2); } }      // the point drags along the stones
});
king.over = (a, P) => { if (manner.k > .001 && atEase()) mixPose(P, manner.now, manner.k, P); };
