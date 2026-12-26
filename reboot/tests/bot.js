// A made-up player fights him: node tests/bot.js <fights> <skill 0..1> <players> [learnt level]
// It sees a warning late (reaction), sometimes misreads it, and gets greedy. Prints how the fights ended.
const open = require('./harness.js'), [, , fights = 4, skill = .5, count = 1, level = 0, quiet = ''] = process.argv;
const BOT = `window.bots = (skill, count) => {
  const rnd = Math.random; return players.slice(0, count).map(p => { p.driven = true; const b = { p, plan: null, t: 0, side: rnd() < .5 ? -1 : 1, react: .34 - .12 * skill, wrong: .34 * (1 - skill) + .012, sloppy: .085 * (1 - skill) + .016, greed: .7 * (1 - skill) + .03, seen: '', fickle: [.03, .25, .5][Math.floor(rnd() * 3)] };
    b.go = dt => {
      const i = p.input, k = king; Object.assign(i, { mx: 0, mz: 0, attack: false, block: false, roll: false, run: false, lock: false }); if (p.dead) return; if (!p.locked) i.lock = rnd() < .2;
      const dx = k.x - p.x, dz = k.z - p.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, m = k.move && MOVES[k.move], mine = !players[1] || k.target === p || d < 3.4; b.t -= dt;
      // What is coming? The next blow of his move, once seen for as long as a reaction takes.
      let next = null; if (m && mine) { const list = [...(m.hits || []).filter(h => !h.quake).map((h, n) => ({ t: h.t[0] + (h.at ? 0 : .05), tell: h.tell, id: k.seq + ':' + n, by: h })), ...(m.hook ? [{ t: 1.1 + d / 27, tell: 'red', id: k.seq + 'hook' }] : []), ...(m.casts || []).map((c, n) => ({ t: c[0] + (d - 1.4) / 12.5, tell: 'red', id: k.seq + 'cast' + n }))];
        for (const h of list) { const left = (h.t - k.t + (m.hang && k.t <= m.hang && h.t > m.hang ? Math.max(0, k.hangLeft) : 0)) / k.rate; if (left > -.02 && (!next || left < next.left)) next = { ...h, left }; } if (next && next.id.includes('cast') === false && next.by && !next.by.at && d > 7) next = null; }
      for (const r of rings) if (r.on) { const left = (Math.hypot(p.x - r.x, p.z - r.z) - r.r) / r.speed; if (left > 0 && left < .6 && (!next || left < next.left)) next = { left, tell: 'red', id: 'ring' + r.x + Math.round(r.reach - r.r < 0) + rings.indexOf(r) + Math.round((game.time - r.r / r.speed)), ring: 1 }; }
      if (next && next.id !== b.seen && next.left < .42) { b.seen = next.id; b.plan = null; if (.42 - b.react > 0) { const wrong = rnd() < b.wrong, parry = next.tell === 'gold' && rnd() < .35 + .5 * skill; b.plan = { do: parry ? 'parry' : 'roll', at: Math.max(0, next.left - (parry ? .09 : .1)) + (rnd() - .5) * 2 * b.sloppy * 2.2 + (wrong ? (rnd() < .5 ? -.2 : .24) : 0), side: rnd() < .8 ? b.side : -b.side, ring: next.ring }; if (rnd() < b.fickle) b.side *= -1; } }
      if (b.plan) { b.plan.at -= dt; if (b.plan.at <= 0) { if (b.plan.do === 'parry') { i.block = true; b.hold = .16; } else { i.roll = true; const s = b.plan.side, a = b.plan.ring ? 1 : m && m.near > 2 ? .1 : .35; i.mx = ux * a + uz * s; i.mz = uz * a - ux * s; } b.plan = null; } return; }
      if (b.hold > 0) { b.hold -= dt; i.block = true; return; }
      const threat = m && (m.hits || m.hook) && m.hits?.at(-1) && k.t < m.hits.at(-1).t[1], hurt = p.hp < 45 && p.unhurt < 30 && skill > .3;
      if (hurt && !k.stunned && !m) { i.mx = -ux; i.mz = -uz; i.run = d < 6; if (d > 9) i.mx = i.mz = 0; return; }
      const open = k.stunned || m && !threat && (m.free ?? 9) - k.t > .35 || !m && rnd() < .02 + b.greed * .1 || threat && rnd() < b.greed * .02;
      if (d > 2.15) { if (!threat || k.stunned || d > 4) { i.mx = ux; i.mz = uz; i.run = d > 5; } } else if (open) b.want = k.stunned ? 3 : rnd() < b.greed ? 3 : 2;
      if (b.want > 0 && d < 2.5 && (!p.move || p.t > .43)) { i.attack = !p.was.attack; if (i.attack) b.want--; }
    }; return b; }); };
window.fight = (skill, count, level, limit = 420) => { game.menu = false; while (players.length < count) { const p = newPlayer(players.length, 'P' + players.length, true); p.u.cloak.update = () => {}; } players.forEach(p => { p.u.cloak.update = () => {}; }); king.u.cloak.update = () => {};
  if (!(window.storyTry = ((window.storyTry ?? -1) + 1) % 5)) forgetHabits(); if (level)      /* he forgets only with a new story of five tries */
   for (const l of LEARN) learnt[l.key] = level; clearLater(); resetFight(); king.u.helm.visible = false; standKing(0, -44, 0); players.forEach((p, i) => putPlayer(p, (i - (count - 1) / 2) * 1.5, -38, Math.PI)); game.stage = 'hall'; startFight(); window.B = bots(skill, count);
  const by = {}, got = {}, parried = {}; window.tally = { by, got, parried }; const t0 = G.time; let s = 0; while (game.stage === 'fight' && G.time - t0 < limit) { for (const b of B) b.go(1 / 60); G.step(1); if (king.phase > 1 && !s) s = G.time - t0; }
  return { end: king.hp <= 0 ? 'WON' : players.every(p => p.dead) ? 'dead' : 'time', secs: Math.round(G.time - t0), king: Math.round(king.hp / king.max * 100), second: Math.round(s), learnt: JSON.stringify(learnt) }; };
on('hit', (w, p, dmg) => { if (w === king && window.tally) { const k = king.move || 'light/ring'; tally.by[k] = (tally.by[k] || 0) + Math.round(dmg); } });`;
module.exports = BOT; if (require.main === module) open(async p => {
  await p.evaluate(s => G.ev(s), BOT); await p.evaluate(() => G.ev('for (let i = steps.length - 1; i >= 0; i--) if (steps[i][0] >= 40 && ![48, 50].includes(steps[i][0])) steps.splice(i, 1); 0')); let won = 0; const all = {};
  for (let i = 0; i < +fights; i++) { const r = await p.evaluate(`JSON.stringify([window.fight ? window.fight(${skill}, ${count}, ${level}) : 0, tally.by])`); const [a, by] = JSON.parse(r); if (a.end === 'WON') won++; for (const k in by) all[k] = (all[k] || 0) + by[k]; if (!quiet) console.log(JSON.stringify(a)); }
  console.log(`skill ${skill}, players ${count}, learnt ${level}: won ${won} of ${fights}; damage by`, JSON.stringify(all));
}, { width: 320, height: 200 }).catch(e => { console.log(String(e).slice(0, 1500)); process.exit(1); });
