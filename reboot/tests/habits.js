// Somebody with one habit only: does he learn it, and does the hook come? node tests/habits.js flee|block|early-roll|dodge-back
const K = process.argv[2] || 'flee';
require('./harness.js')(async p => { const r = await p.evaluate(K => {
  G.ev('STORE').slots[0] = { met: true, hearts: 5, tries: 1, learnt: {}, at: 1 }; G.ev('play(0)'); G.step(60, 1 / 30); G.ev('putPlayer(me(), 0, -12, me().heading)'); for (let i = 0; i < 900 && G.game.stage !== 'fight'; i++) G.step(1, 1 / 30);
  const q = G.players[0], k = G.ev('king'), got = {}, seen = new Set(); G.ev("window.__h = 0; on('hooked', () => window.__h++); 0"); q.driven = true; let t = 0;
  for (; t < 150 * 30 && G.game.stage === 'fight'; t++) {
    q.hp = 100; const dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz) || 1, I = q.input; I.attack = I.block = I.roll = I.run = false; I.mx = I.mz = 0; seen.add(k.move || k.state);
    if (K === 'flee') { const wall = Math.abs(q.x) > 10 || q.z > -8 || q.z < -52, a = wall ? Math.atan2(-q.x, -30 - q.z) + .5 : Math.atan2(dx, dz) + .15; I.mx = Math.sin(a); I.mz = Math.cos(a); I.run = d < 7; if (d > 8.5) I.mx = I.mz = 0; q.hp = 80; } if (K === 'block') { I.block = true; if (d > 3) { I.mx = -dx / d; I.mz = -dz / d; } }
    if (K === 'early-roll' || K === 'dodge-back') { if (d > 3.2) { I.mx = -dx / d; I.mz = -dz / d; } const wind = k.move && k.move !== 'idle'; if (wind && !q.__was) { I.roll = true; const s = K === 'dodge-back' ? 1 : 0; I.mx = s ? dx / d : -dz / d * (t % 2 ? 1 : -1); I.mz = s ? dz / d : dx / d * (t % 2 ? 1 : -1); } q.__was = wind; }
    G.step(1, 1 / 30); for (const [n, v] of Object.entries(G.ev('learnt'))) if (!got[n]) got[n] = [v, Math.round(t / 30)];
  } return { K, sec: Math.round(t / 30), got, hooked: window.__h, seen: [...seen].map(String).slice(0, 30), stage: G.game.stage }; }, K); console.log(JSON.stringify(r)); }, { width: 200, height: 120 });
