// The thrown soldier, played by somebody who does everything wrong. node tests/scene.js [part ...]: film skip out still behind pause retry title
const parts = process.argv.slice(2); let bad = 0, now = ''; const ok = (n, v, more = '') => { console.log(v ? 'ok   ' : 'WRONG', now + ':', n, v ? '' : JSON.stringify(more)); if (!v) bad++; };
const helpers = () => {
  G.ev('canvas').requestPointerLock = () => {};       // a headless browser drops the mouse at once and would open the menu
  G.state = () => { const p = G.players[0], k = G.ev('king'), c = G.camera.position; return { stage: G.game.stage, film: G.ev('film.on'), kind: G.ev('reel.kind'), soldier: G.ev('soldier.state'), shown: G.ev('soldier.shown'), group: G.ev('soldier.group.visible'), lens: G.ev('[lens.k,lens.edge,lens.lids,lens.dark].map(v=>+v.toFixed(2))'), head: +p.u.head.scale.x.toFixed(2), sHead: G.ev('soldier.hideHead.length') >= 0, p: [p.x, p.y, p.z].map(v => +v.toFixed(2)), king: [k.x, k.z].map(v => +v.toFixed(2)), move: k.move, cam: +Math.hypot(c.x - p.x, c.z - p.z).toFixed(2), camY: +c.y.toFixed(2), bars: document.body.classList.contains('filming'), gate: +G.ev('gateOpen.k').toFixed(2), eye: !!p.eye }; };
  G.nan = () => { const out = []; G.ev('scene').traverse(o => { if (![...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(Number.isFinite)) out.push(o.name || o.type); }); if (!G.camera.position.toArray().every(Number.isFinite)) out.push('camera'); return out; };
  G.aim = (x, z) => { const q = G.players[0]; G.ev(`view.yaw = ${Math.atan2(x - q.x, z - q.z)}`); };
  G.walk = (x, z, s = 20, near = .6) => { let i = 0; const q = G.players[0]; G.ev("keys.add('KeyW'); keys.add('ShiftLeft')"); while (i++ < s * 30 && Math.hypot(q.x - x, q.z - z) > near && !G.ev('film.on')) { G.aim(x, z); G.step(1, 1 / 30); } G.ev('keys.clear()'); return Math.hypot(q.x - x, q.z - z); };
  G.key = (c, t = 'keydown') => dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })); G.press = c => { G.key(c); G.key(c, 'keyup'); };
  G.run = s => G.step(Math.round(s * 30), 1 / 30);
  G.tap = t => { const b = [...document.querySelectorAll('#menu button')].find(b => b.textContent.includes(t)); if (!b) throw Error('no button ' + t); b.click(); };
  G.start = (slot, more = {}) => { G.ev('STORE').slots[slot] = { met: true, hearts: 5, tries: 0, learnt: {}, at: Date.now(), ...more }; G.ev("openMenu('title')"); G.tap('Play'); G.tap('Save ' + (slot + 1)); G.tap('Alone'); };
  G.toFilm = () => { let i = 0; const q = G.players[0]; G.ev("keys.add('KeyW')"); while (i++ < 600 && !G.ev('film.on')) { G.aim(0, -44); G.step(1, 1 / 30); } G.ev('keys.clear()'); return i / 30; };
  G.film = (s = 40) => { let i = 0; while (i++ < s * 30 && G.ev('film.on')) G.step(1, 1 / 30); return i / 30; };
  G.skip = () => { G.key('KeyF'); G.run(.95); G.key('KeyF', 'keyup'); };
};
require('./harness.js')(async p => {
  const go = (f, a) => p.evaluate(f, a), state = () => go(() => G.state()), want = async t => (!parts.length || parts.includes(t)) && (now = t);
  await go(helpers); const D = process.env.PICS, shot = async n => { if (D) { await go(() => { G.draw(); }); await p.shot(D + '/' + n + '.png'); } };
  // After any film: your own eyes, your own head, his body on the floor, and legs that obey
  const free = async (n, stage = 'dare') => { await go(() => G.run(2.2)); const s = await state(); ok(n + ', film over and picture clear', s.stage === stage && !s.film && !s.bars && s.lens.every(v => v < .02) && s.head === 1 && !s.eye && s.cam > .8 && s.cam < 7 && s.camY > .3, s); ok(n + ', he lies there dead or lying', s.shown && s.group && ['dead', 'lying'].includes(s.soldier), s); ok(n + ', no broken numbers', !(await go(() => G.nan())).length, await go(() => G.nan())); const d = await go(() => { const q = G.players[0], x = q.x, z = q.z; G.ev("keys.add('KeyS')"); G.run(.6); G.ev('keys.clear()'); return Math.hypot(q.x - x, q.z - z); }); ok(n + ', you can walk', d > .4, d); };
  if (await want('film')) {
    await go(() => G.start(0)); let s = await state(); ok('he holds the soldier when you come in', s.stage === 'hall' && s.soldier === 'held' && s.move === 'choke', s); ok('the film begins while you walk', await go(() => G.toFilm()) < 12); const skipShown = await go(() => document.querySelector('#filmskip').classList.contains('on')); ok('no skipping what you have not seen', !skipShown);
    await go(() => G.skip()); ok('a held key does nothing the first time', (await state()).film); const t = await go(() => G.film()); ok('it ends by itself, ' + t.toFixed(1) + ' s', t < 30); await free('after the whole film'); await shot('film-end');
  }
  if (await want('skip')) for (const at of [.1, 2.2, 4.6, 8, 12.5]) { await go(a => { G.ev('toTitle()'); G.start(0, { seen: true }); G.ev('thrown.done = false'); G.toFilm(); G.run(a); }, at); const was = await state(); await go(() => G.skip()); ok('at ' + at + ' s the held key ends it', !(await state()).film, was); await free('skipped at ' + at); await shot('skip-' + at); }
  const dare = more => go(m => { G.ev('toTitle()'); G.start(0, { seen: true, ...m }); G.toFilm(); G.run(.2); if (G.ev('film.on')) G.skip(); G.run(2); return G.game.stage; }, more);
  if (await want('out')) {
    await dare(); await go(() => G.walk(0, 3, 20)); await go(() => G.run(2)); let s = await state(); ok('out through the gate: nothing breaks', s.stage === 'dare' && s.p[2] > 0 && s.cam < 7 && !s.film, s); await go(() => { G.walk(0, 14, 10); G.run(5); }); s = await state(); ok('further out he still waits', s.stage === 'dare' && s.king[1] === -44 && s.gate > .9, s); await shot('out');
    await go(() => { G.walk(0, -2, 15); G.walk(0, -12, 15); }); s = await state(); ok('back in: no second throw', s.stage === 'dare' && !s.film && s.p[2] < -9, s); await go(() => { let i = 0; while (G.game.stage === 'dare' && i++ < 900) { G.aim(0, -44); G.ev("keys.add('KeyW')"); G.step(1, 1 / 30); } G.ev('keys.clear()'); }); ok('you reach him all the same', (await state()).stage === 'king', await state());
  }
  if (await want('still')) { await dare(); const a = await state(); await go(() => G.run(60)); const s = await state(); ok('a minute of standing: he waits, the body stays', s.stage === 'dare' && s.king[1] === a.king[1] && s.p[2] === a.p[2] && s.soldier === a.soldier && s.shown, s); ok('no broken numbers', !(await go(() => G.nan())).length); }
  if (await want('behind')) {
    await dare(); await go(() => { G.walk(9.5, -36, 20); G.walk(10.9, -44, 20); G.walk(10.9, -50, 20); }); let s = await state(); ok('along the wall past him: either he waits or the talk begins', ['dare', 'king'].includes(s.stage), s); if (s.stage === 'dare') { await go(() => G.walk(3, -53, 20)); s = await state(); ok('behind him the talk begins', s.stage === 'king', s); }
    const r = await go(() => { let i = 0, far = 0; while (G.game.stage === 'king' && i++ < 1500) { G.step(1, 1 / 30); const c = G.camera.position; if (G.ev('solidAt')(c.x, c.y, c.z)) far++; } return [i / 30, far]; }); s = await state(); ok('from behind the talk ends in the fight, ' + r[0].toFixed(1) + ' s', s.stage === 'fight', s); ok('its camera never inside a wall', r[1] < 4, r); await go(() => { let i = 0; while (G.ev('gateOpen.k') > 0 && i++ < 90) { G.players[0].hp = 100; G.step(1, 1 / 30); } }); ok('and the gate shuts', (await state()).gate === 0, await state()); await shot('behind');
  }
  if (await want('pause')) for (const at of [1, 5.2, 10, 14.5]) {
    await go(a => { G.ev('toTitle()'); G.start(0); G.ev('STORE').slots[0].seen = false; G.ev('thrown.done = false'); G.toFilm(); G.run(a); G.press('Escape'); }, at); const a = await state(), menu = await go(() => G.game.menu); if (!menu) { await go(() => G.ev("openMenu('pause')")); } const e = await go(() => { G.run(4); return [G.ev('reel.t'), G.game.menu]; }); const b = await state(); ok('at ' + at + ' s the world stands still in the menu' + (menu ? '' : ' (Esc itself did not open it)'), a.camY === b.camY && a.cam === b.cam && a.soldier === b.soldier && JSON.stringify(a.lens) === JSON.stringify(b.lens), [a, b, e]);
    await go(() => { G.ev('closeMenu()'); G.film(); }); await free('paused at ' + at);
  }
  if (await want('retry')) {
    await dare(); const walkUp = () => go(() => { let i = 0; while (G.game.stage === 'dare' && i++ < 1200) { G.aim(G.ev('king.x'), G.ev('king.z')); G.ev("keys.add('KeyW')"); G.step(1, 1 / 30); } G.ev('keys.clear()'); let k = 0; while (G.game.stage === 'king' && k++ < 1800) G.step(1, 1 / 30); return [i / 30, k / 30, G.game.stage]; });
    for (const n of [1, 2]) {
      const w = await walkUp(); ok('try ' + n + ': up to him and into the fight', w[2] === 'fight', w); const body = await go(() => [G.ev('soldier.head.x'), G.ev('soldier.head.z')]); await go(() => { G.run(2); }); ok('gate shut, try ' + n, (await state()).gate === 0, await state());
      await go(() => { let i = 0; while (G.game.stage === 'fight' && i++ < 3000) { G.players[0].hp = Math.min(G.players[0].hp, 15); G.step(1, 1 / 30); } i = 0; while (G.game.stage !== 'hall' && i++ < 900) G.step(1, 1 / 30); G.run(1); }); let s = await state(); ok('back at the open gate, ' + (5 - n) + ' hearts', s.stage === 'hall' && s.gate === 1 && await go(() => G.game.hearts) === 5 - n, s); const after = await go(() => [G.ev('soldier.head.x'), G.ev('soldier.head.z')]); ok('the body lies where it lay', Math.hypot(body[0] - after[0], body[1] - after[1]) < 1.2 && s.shown, [body, after]);
      await go(() => { let i = 0; while (G.game.stage === 'hall' && i++ < 600) { G.aim(0, -44); G.ev("keys.add('KeyW')"); G.step(1, 1 / 30); } G.ev('keys.clear()'); }); s = await state(); ok('no second throw', s.stage === 'dare' && !s.film && s.soldier !== 'held', s); await free('retry ' + n);
    }
  }
  if (await want('title')) for (const at of [1.5, 5, 9.5, 14]) {
    await go(a => { G.ev('toTitle()'); G.start(1); G.toFilm(); G.run(a); G.ev("openMenu('pause')"); G.tap('Save and leave'); G.run(1); }, at); let s = await state(); ok('left at ' + at + ' s: title, nothing left over', s.stage === 'title' && !s.film && !s.bars && !s.shown && s.head === 1, s);
    await go(() => G.start(2)); s = await state(); ok('a new game at once: he holds the soldier again', s.stage === 'hall' && s.soldier === 'held' && s.gate === 1 && s.move === 'choke', s); await go(() => G.toFilm()); ok('and throws him', (await state()).film, await state()); const t = await go(() => G.film()); ok('the film runs to its end, ' + t.toFixed(1) + ' s', t > 8 && t < 30); await free('second game after ' + at);
  }
  console.log(bad + ' wrong, ' + p.errors.length + ' errors');
}, { width: 480, height: 300 }).catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
