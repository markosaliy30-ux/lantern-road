// He never talks over himself: many lines at once, the second blade, a death in the middle of a line. node tests/speech.js
require('./harness.js')(async p => { const r = await p.evaluate(async () => {
  await G.ev('wakeUp()'); G.ev("window.said = []; on('speaks', (k, l) => window.said.push([k, game.time, l])); 0");
  G.ev('STORE').slots[0] = { met: true, hearts: 5, tries: 1, learnt: {}, at: 1 }; G.ev('play(0)'); G.step(60, 1 / 30); G.ev('putPlayer(me(), 0, -12, me().heading)'); for (let i = 0; i < 900 && G.game.stage !== 'fight'; i++) G.step(1, 1 / 30);
  G.ev("learnNow('flee'); learnNow('greed'); emit('say','one-left'); 0"); const live = n => { for (let i = 0; i < n; i++) { G.players[0].hp = 100; G.step(1, 1 / 30); } }; live(420); G.ev("hearStrike(me(), { dmg: 90 }); king.hp = king.max * .5 + 1; hearStrike(me(), { dmg: 5 }); 0"); let n = 0; while (G.ev('king.phase') < 2 && n++ < 600) { G.players[0].hp = 100; G.step(1, 1 / 30); } live(200);
  G.ev("learnNow('parry'); 0"); live(20); for (const q of G.players) { q.hp = 1; q.mercy = 0; } G.ev("lose(me(), 500, true); 0"); G.step(330, 1 / 30); return [window.said, G.game.stage]; });
  let bad = 0; r[0].forEach(([k, t, l], i) => { const free = i ? t - r[0][i - 1][1] - r[0][i - 1][2] : 1, ok = free > .2; if (!ok) bad++; console.log(ok ? 'ok   ' : 'WRONG', k.padEnd(16), 'at', t.toFixed(1), 'for', l.toFixed(1), 's, silence before:', free.toFixed(1)); }); console.log(r[1], bad, 'cut off'); if (bad) process.exitCode = 1;
}, { width: 200, height: 120 }).then(e => console.log(e.length, 'errors'));
