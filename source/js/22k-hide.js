// ---------- Hide and seek ----------
// The host starts it, keeps the clock and decides who is found; every screen shows it. One player counts with closed eyes while the
// others hide. Whoever is touched is found, and helps to look for the rest. The state itself (hideGame) is in 22b-multiplayer.js.
const HIDEPLACES = [                                   // how far one may go, how long to hide, how long to look
  { name: 'The town', hide: 60, seek: 240, inside: a => a.x > -75 && a.x < 75 && a.z > -92 && a.z < 72 && !a.cave },
  { name: 'The old land', hide: 90, seek: 480, inside: a => a.x > VALE.edge },
  { name: 'Everywhere', hide: 120, seek: 900, inside: () => true }];
const TOUCH = 1.7, OUTFOR = 12, HINT = 45;             // metres; seconds outside before one is found; seconds between hints
const hideRun = { round: 0, first: null, place: 0, who: 0, fly: false, wings: false, clock: 0, hint: 0, out: new Map(), hold: null, at: 0, taken: [] };
const seeks = a => hideGame.seekers.includes(a.id), nameOf = a => a?.name || 'Traveller';
const mayWing = a => hideGame.phase === 1 ? !seeks(a) : hideGame.phase === 2 && hideGame.fly && seeks(a);      // who has wings: those hiding while it is counted, and the seekers if the host says so
const clockOf = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const tellHide = () => toAll({ k: 'hide', p: hideGame.phase, t: near2(hideGame.t), s: hideGame.seekers, a: hideGame.place, n: hideGame.round, f: hideGame.fly ? 1 : 0, g: company().filter(a => a.guise >= 0).map(a => [a.id, a.guise]) });
const tellOne = (a, text) => a === mine ? note(text) : send(net.conns.get(a.id), { k: 'note', t: text });
function startHide() {                                 // host only
  if (!net.host || !friends.length) return; const all = company(), first = all.find(a => a.id === hideRun.who) || all[0], w = HIDEPLACES[hideRun.place];
  Object.assign(hideGame, { phase: 1, t: w.hide, seekers: [first.id], place: hideRun.place, fly: hideRun.fly, round: ++hideRun.round }); Object.assign(hideRun, { first: null, clock: 0, hint: HINT, all: all.map(a => a.id), grace: 1.5 }); hideRun.out.clear();
  gatherHide(); tellHide(); shoutHide(nameOf(first) + ' counts. Everybody else: hide!', w.name + '. ' + clockOf(w.hide) + ' to hide, and you can fly'); drawParty(); drawFriends(); closeMenu();
}
const shoutHide = (big, small) => herald(big, small);
function endHide(big, small) {                         // host only
  if (!hideGame.phase) return; clearHide(); tellHide(); if (big) shoutHide(big, small);
  const all = company(); hideRun.who = all.some(a => a.id === hideRun.first) ? hideRun.first : all[(all.findIndex(a => a.id === hideRun.who) + 1) % all.length].id;      // the first one found counts next time
  drawFriends();
}
function clearHide() { for (const a of company()) wearGuise(a, -1); if (!net.guest) for (const n of hideRun.taken) if (n.dead && !doomsday.on) raise(n); hideRun.taken = []; hideGame.phase = 0; hideGame.seekers = []; hideRun.hold = null; hideRun.out.clear(); if (hideRun.wings) { hideRun.wings = false; dropOwn(); } drawParty(); showHide(); }
function gatherHide() {                                // everybody to the middle of the town, on their own feet
  if (seat) standUp(); if (mine.house) leave(); const x = (mine.id - 1.5) * 1.3, z = 6;
  Object.assign(mine, { x, z, base: 0, y: 0, vy: 0, kx: 0, kz: 0, speed: 0, lift: 0, soar: 0, fly: false, swim: false, wet: 0, dive: false, ride: 0, fall: null, spring: null, tower: null, house: null, cave: false, valeWas: null, down: 0, move: null, act: null, hp: mine.max, heading: Math.PI });
  heading = Math.PI; yaw = 0; pitch = .24; view.base = 0; collide(mine); hideRun.hold = null;
}
function findOne(a, by) {                              // host only
  if (seeks(a)) return; wearGuise(a, -1); hideGame.seekers.push(a.id); hideRun.first ??= a.id; hideRun.out.delete(a.id); tellHide(); drawParty();
  const left = company().filter(b => !seeks(b)).length;
  if (!left) endHide('Everybody is found!', by ? nameOf(by) + ' found ' + nameOf(a) + ' last' : nameOf(a) + ' went too far away');
  else shoutHide(nameOf(a) + ' is found!', (by ? '' : 'Too far away. ') + left + ' still hiding');
}
function hostHide(dt) {
  const g = hideGame, all = company(); g.seekers = g.seekers.filter(id => all.some(a => a.id === id));
  for (const a of all) if (!hideRun.all.includes(a.id)) { hideRun.all.push(a.id); if (!seeks(a)) g.seekers.push(a.id); tellHide(); }      // came later: helps to look
  if (all.length < 2 || !g.seekers.length) return endHide('Hide and seek is over', 'Not enough players'); const hidden2 = all.filter(a => !seeks(a)); if (!hidden2.length) return endHide('Hide and seek is over', 'Nobody is hiding any more');
  g.t -= dt; hideRun.clock -= dt; hideRun.grace -= dt; if (hideRun.clock <= 0) { hideRun.clock = .5; tellHide(); }
  if (g.phase === 1) { if (g.t <= 0) { g.phase = 2; g.t = HIDEPLACES[g.place].seek; tellHide(); drawParty(); shoutHide('Ready or not, here I come!', clockOf(g.t) + ' to find ' + (hidden2.length === 1 ? nameOf(hidden2[0]) : 'all ' + hidden2.length)); } }
  else if (g.t <= 0) return endHide(hidden2.length === 1 ? nameOf(hidden2[0]) + ' was never found!' : 'Those hiding win!', 'The time is up');
  if (hideRun.grace > 0) return;                       // the others are still on their way to the middle
  for (const a of hidden2) {
    if (HIDEPLACES[g.place].inside(a)) hideRun.out.delete(a.id); else { const was = hideRun.out.get(a.id) || 0, now = was + dt; hideRun.out.set(a.id, now); if (!was || Math.floor(was / 4) !== Math.floor(now / 4)) tellOne(a, 'Too far! Go back, or you are found'); if (now > OUTFOR) { findOne(a, null); if (!g.phase) return; continue; } }
    if (g.phase === 2) for (const b of all) if (seeks(b) && !(b.down > 0) && Math.hypot(a.x - b.x, a.z - b.z) < TOUCH && !a.cave === !b.cave && (a.house || null) === (b.house || null) && Math.abs((a.base || 0) + a.y - (b.base || 0) - b.y) < 2) { findOne(a, b); if (!g.phase) return; break; }
  }
  if (g.phase === 2 && (hideRun.hint -= dt) <= 0) {    // a little help: how far the nearest is, not where
    hideRun.hint = HINT; for (const b of all) if (seeks(b)) { const d = Math.min(...all.filter(a => !seeks(a)).map(a => Math.hypot(a.x - b.x, a.z - b.z))); tellOne(b, d < 12 ? 'Somebody is hiding very near you!' : 'The nearest one hiding is about ' + Math.round(d / 10) * 10 + ' metres away'); }
  }
}
// ----- A disguise. Strike down a villager while the seeker is looking, and you may walk about as them. The hints go on as before. -----
const mayGuise = (a, n) => hideGame.phase === 2 && (a === mine || a.friend) && !seeks(a) && !!n.look && !n.boss && !n.bandit && !n.fiend && !n.grendel && !n.holy;
function wearGuise(a, i) {                             // on every screen; -1: their own clothes again
  if ((a.guise ?? -1) === i) return; a.guise = i; if (i >= 0) { a.move = null; a.drawn = a.guard = false; a.queued = false; const n = npcs[i]; if (n?.dead) { n.dead.pool = true; setTimeout(() => { if (n.dead && a.guise === i) n.gone = true; }, 1600); } }
  if (a === mine) tailor(); else redress(a, a.look);
}
function takeGuise(a, n) {                             // host only: n has just fallen by the hand of a
  const i = npcs.indexOf(n); if (net.host) toAll({ k: 'die', i, x: n.x, z: n.z, fx: a.x, fz: a.z, b: 'slash1', c: null, p: 0 });
  hideRun.taken.push(n); wearGuise(a, i); tellHide(); tellOne(a, 'You look like ' + n.name.split(',')[0] + ' now. Drawing your sword ends it');
  for (const o of npcs) if (!o.boss && !o.bandit && !o.fiend && !o.grendel) { o.angry = false; o.scared = 0; o.calm = 0; }      // nobody saw a thing
}
const throwOff = a => { if (a.guise >= 0) { wearGuise(a, -1); tellHide(); tellOne(a, 'Your disguise is gone'); } };
fromGuest.unguise = a => throwOff(a);
fromHost.hide = m => {
  if (![0, 1, 2].includes(m.p) || !num(m.t) || !Array.isArray(m.s) || !HIDEPLACES[m.a] || !num(m.n)) return;
  if (!m.p) { if (hideGame.phase) { clearHide(); drawFriends(); } return; } const s = m.s.filter(num).slice(0, MOST), news = m.n !== hideGame.round || !hideGame.phase, turned = news || m.p !== hideGame.phase || s.join() !== hideGame.seekers.join();
  const worn = new Map((Array.isArray(m.g) ? m.g : []).filter(e => Array.isArray(e) && npcs[e[1]]?.look));
  for (const a of company()) wearGuise(a, worn.get(a.id) ?? -1);
  Object.assign(hideGame, { phase: m.p, t: clamp(m.t, 0, 3600), seekers: s, place: m.a, round: m.n, fly: !!m.f }); if (news) { gatherHide(); closeMenu(); } if (turned) { drawParty(); drawFriends(); }
};
function updateHide(dt) {                              // every frame, after the players have moved
  if (!net.on) { if (hideGame.phase) clearHide(); return; } if (!hideGame.phase) return;
  if (net.host) hostHide(dt); else hideGame.t = Math.max(0, hideGame.t - dt);
  if (hideGame.phase === 1 && seeks(mine)) { const h = hideRun.hold ||= [mine.x, mine.z, mine.base || 0]; Object.assign(mine, { x: h[0], z: h[1], base: h[2], y: 0, vy: 0, speed: 0 }); } else hideRun.hold = null;
  if (mine.guise >= 0 && (mine.drawn || mine.move && (MOVES[mine.move].hit || mine.move === 'draw'))) { if (net.host) throwOff(mine); else if (!(hideRun.asked > wind.value)) { hideRun.asked = wind.value + 1; toHost({ k: 'unguise' }); } }
  // Everybody is equal here: no cheats of one's own, small ones least of all. Only the wings the game gives.
  if (!hideGame.phase) return; const wings = mayWing(mine); if (OWN.some(id => id !== 'fly' && cheat.own[id]) || !wings && (cheat.own.fly || mine.fly)) dropOwn(); if (wings) cheat.own.fly = true;
  if (wings !== hideRun.wings) { hideRun.wings = wings; if (wings) decree('You can fly!', touching ? byCode['1111'].touch : byCode['1111'].says); else if (!seeks(mine)) decree('Your wings are gone', 'Stay hidden'); }
  showHide();
}
const hideSign = (() => { const top = document.createElement('div'), dark = document.createElement('div'); top.id = 'hidetop'; top.hidden = true; top.setAttribute('role', 'status'); dark.id = 'hidedark'; dark.hidden = true; dark.append(document.createElement('b'), document.createElement('span')); document.body.append(dark, top); return { top, dark }; })();
function showHide() {
  const g = hideGame, blind = g.phase === 1 && seeks(mine), { top, dark } = hideSign; if (dark.hidden === blind) dark.hidden = !blind; if (top.hidden !== (!g.phase || blind)) top.hidden = !g.phase || blind; if (!g.phase) return;
  if (blind) { const n = String(Math.max(0, Math.ceil(g.t))); if (dark.firstChild.textContent !== n) { dark.firstChild.textContent = n; dark.lastChild.textContent = 'Your eyes are closed. No peeking!'; } return; }
  const left = company().filter(a => !seeks(a)).length, text = (g.phase === 1 ? 'Hide! ' : seeks(mine) ? 'Seek! ' : 'Stay hidden ') + clockOf(g.t) + (g.phase === 2 && seeks(mine) ? ' · ' + left + ' hiding' : ''); if (top.textContent !== text) top.textContent = text;
}
const hideWord = a => !hideGame.phase ? '' : seeks(a) ? hideGame.phase === 1 ? ' (counting)' : ' (seeking)' : ' (hiding)';
function hideRows(s, el, button) {                     // in the menu, under Multiplayer
  const row = (id, name, value, fn) => { const b = button('', 'row', fn); b.id = id; b.append(el('span', name), el('b', value)); s.append(b); }; s.append(el('h2', 'Hide and seek'));
  if (hideGame.phase) { s.append(el('p', 'A game is on: ' + HIDEPLACES[hideGame.place].name.toLowerCase() + '.')); if (net.host) s.append(button('Stop hide and seek', 'seal plain', () => endHide('Hide and seek is over', ''))); return; }
  if (!net.host) { s.append(el('p', 'Whoever made the room can start a game.')); return; } const all = company(); if (!all.some(a => a.id === hideRun.who)) hideRun.who = 0;
  row('hidewhere', 'Where', HIDEPLACES[hideRun.place].name, () => { hideRun.place = (hideRun.place + 1) % HIDEPLACES.length; drawFriends(); });
  row('hidewho', 'Who counts first', nameOf(all.find(a => a.id === hideRun.who)), () => { hideRun.who = all[(all.findIndex(a => a.id === hideRun.who) + 1) % all.length].id; drawFriends(); });
  row('hidefly', 'The seeker', hideRun.fly ? 'Flies' : 'Walks', () => { hideRun.fly = !hideRun.fly; drawFriends(); });
  if (friends.length) { const b = button('Start hide and seek', 'seal', startHide); b.id = 'hidestart'; s.append(b); } else s.append(el('p', 'It needs at least one friend in the room.'));
  const p = el('p'); p.append(el('small', 'One counts with closed eyes. The others can fly until the counting is over, and hide. No other cheats work. Touch somebody to find them. While the seeker looks, those hiding can strike down a villager and walk about as them, until they draw their sword. Name tags are hidden during the game, and friends near you can hear you talk.')); s.append(p);
}
