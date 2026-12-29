// ---------- Small things that say he has fought all night, and that the hall has stood too long. Only to be looked at: nothing here touches the fight ----------
const tired = { breath: 1, drip: 1, step: 0, scrape: 0, wet: 0, crumb: 3, drops: [], next: 2, a: V(0, 0, 0), b: V(0, 0, 0) }, LEAKS = [[-7.5, -17], [5.2, -26], [-3.4, -41], [8.6, -48]];
on('hit', (who, target, dmg, at) => { if (target === king && at) puff(at.x, at.y, at.z, 5, .12, 0, .5, 0, .8, .16, .6); if (who === king) tired.wet = 9; });      // chips and old dust fly off his plates; your blood stays on his blade
on('blow', (pos, size = 1) => { if (game.stage === 'town') return; for (const f of fires) { const d = Math.hypot(f.x - pos.x, f.z - pos.z); if (d < 9 * size + 2) f.k *= .45 + .05 * d; }      // flames duck, pebbles jump
  for (let i = 0; i < 4; i++) { const a = Math.random() * TURN, r = 1 + Math.random() * 3; puff(pos.x + Math.sin(a) * r, .04, pos.z + Math.cos(a) * r, 2, .1, 0, 1.4, 0, .5, .1, 1); } });
everyFrame(43, dt => {
  if (still() || !['hall', 'dare', 'king', 'fight', 'down'].includes(game.stage)) return; const w = tired, k = king, hurt = 1 - clamp(k.hp / k.max, 0, 1), awake = k.awake || ['dare', 'king'].includes(game.stage), bare = k.u.helm.parent !== k.u.head;
  if (awake) {
    if ((w.breath -= dt) < 0) { w.breath = 2.9 - 1.7 * hurt; const p = boneAt(k.u.head, 0, -.05, .16, w.a), s = Math.sin(k.heading), c = Math.cos(k.heading); if (bare) puff(p.x, p.y, p.z, 3 + Math.round(hurt * 3), .03, s * .5, .16, c * .5, 1.3, .17); }      // his breath in the cold, faster as he tires
    if (hurt > .15 && (w.drip -= dt) < 0) { w.drip = (.25 + Math.random() * .9) / hurt; const arm = k.u.arms[Math.random() < .7 ? 1 : 0].wrist; bleed(boneAt(arm, 0, -.08, 0, w.a), Math.random() * TURN, 1 + (hurt > .6 ? 1 : 0), .12); }      // he bleeds where he stands, and leaves a trail
    if (k.speed > .8 && k.y < .1 && (w.step -= dt * k.speed) < 0) { w.step = 1.3; puff(k.x, .05, k.z, 3, .25, 0, .35, 0, .9, .3, .25); }
    const blade = k.u.sword; if (blade.visible) { const tip = blade.localToWorld(w.b.set(0, blade.userData.tip || 1.2, 0)); if (w.wet > 0) { w.wet -= dt; if (Math.random() < dt * 3) bleed(tip, 0, 1, .05); } if (tip.y < .09 && k.speed > .6 && (w.scrape -= dt) < 0) { w.scrape = .12; sparks(tip, 2); } }
  }
  if ((w.crumb -= dt) < 0) { w.crumb = 3 + Math.random() * 5 - 2 * heat.k; const x = (Math.random() - .5) * 20, z = -8 - Math.random() * 44; puff(x, vaultAt(x, z) - .4, z, 6, .2, 0, -2.4, 0, 2.6, .22, .55); }      // the roof lets go of a little more
  if ((w.next -= dt) < 0) { w.next = .7 + Math.random() * 1.3; const l = LEAKS[Math.floor(Math.random() * 4)]; w.a.set(l[0], 7, l[1]); w.b.set(0, -2, 0); fling(w.a, w.b, 0x9fb4c8, { life: 2, size: .02, stretch: 1 }); after(.95, () => { if (game.stage !== 'town') puff(l[0], .03, l[1], 3, .06, 0, .7, 0, .4, .1); }); }      // water through the cracks
});
