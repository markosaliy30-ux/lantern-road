// ---------- He learns: what he has understood about you, and what he says when he does ----------
// key, name (short, for the menu), line (what he says aloud), text (what the menu tells).
const LEARN = [
  { key: 'dodge-left', name: 'Your left', line: 'Water that always runs left digs its own grave.', text: 'You mostly roll to your left. His blows now follow you to that side.' },
  { key: 'dodge-right', name: 'Your right', line: 'You lean to the right as a guilty man leans to the door.', text: 'You mostly roll to your right. His blows now follow you to that side.' },
  { key: 'dodge-back', name: 'Falling back', line: 'He who only steps back will one day meet the wall.', text: 'You mostly roll away from him. His blows now reach further and he steps after you.' },
  { key: 'early-roll', name: 'Rolling early', line: 'You leave before the storm. I will teach the thunder to wait.', text: 'You roll before the blow falls. He now holds his sword back longer before he strikes.' },
  { key: 'block', name: 'Hiding behind the axe', line: 'A shut door only teaches the storm to knock harder.', text: 'You hold your guard up. He now kicks it open; roll away from the kick.' },
  { key: 'parry', name: 'Parrying', line: 'You wait for my blade. Then learn to wait longer.', text: 'You parry well. He now feints: the blow you see first is not the one that comes.' },
  { key: 'flee', name: 'Keeping away', line: 'Wounds heal in the dark, traitor. So I bring you into the light!', text: 'You keep away to heal. He now throws a hook on a chain and drags you back; roll aside.' },
  { key: 'greed', name: 'One blow too many', line: 'The greedy hand stays in the jar. I take the hand.', text: 'You strike too often in a row. He now answers the last of them with a quick cut.' },
  { key: 'circling', name: 'Going round him', line: 'Wolves circle too. I have buried many wolves.', text: 'You walk round to his back. He now turns on his heel and cuts behind him.' },
  { key: 'spam', name: 'The same opening', line: 'You knock at the same door each time. I have moved the door.', text: 'You always begin the same way. He now steps back from your first blow and answers it.' }
];
const learnt = {};                                     // key: level 0..3; lasts through all five tries
const knows = key => learnt[key] || 0;                 // his level: 0 nothing, 1 noticed, 2 sure, 3 certain
// How much of a habit he must see for levels 1, 2 and 3. A friend beside you makes him need more.
const PROOF = { 'dodge-left': [5, 12, 21], 'dodge-right': [5, 12, 21], 'dodge-back': [5, 12, 21], 'early-roll': [5, 12, 21], block: [6, 14, 24], parry: [5, 12, 20], flee: [13, 34, 60], greed: [9, 20, 32], circling: [16, 38, 64], spam: [4, 10, 17] };
const mind = { seen: {}, fought: 0, quiet: 0, next: null, waited: 0, near: new Map() };
const NEVER_BEFORE = 14, BETWEEN = 12;                 // seconds of fighting before the first, and between two
function forgetHabits() { for (const k in learnt) delete learnt[k]; mind.seen = {}; mind.fought = mind.quiet = mind.waited = 0; mind.next = mind.last = null; mind.near.clear(); }      // a new save; not a new try
function habit(key, much = 1) {
  if (game.stage !== 'fight' || net.guest || !PROOF[key]) return; const have = mind.seen[key] = Math.max(0, (mind.seen[key] || PROOF[key][knows(key) - 1] || 0) + much), at = knows(key);
  if (much > 0 && !mind.next && at < 3 && mind.fought > NEVER_BEFORE && mind.quiet > (key === mind.last ? 40 : BETWEEN) && have >= PROOF[key][at] * (1 + .4 * (players.length - 1))) { mind.next = key; mind.waited = 0; }
}
function learnNow(key) {                               // he says it, and from now on he does it
  learnt[key] = Math.min(3, knows(key) + 1); mind.quiet = 0; mind.next = null; mind.last = key;
  emit('adapt', key, learnt[key]); emit('say', 'adapt-' + key);
}
const mindOf = p => { let m = mind.near.get(p); if (!m) mind.near.set(p, m = { hits: [], angle: null, round: 0, last: -9, how: '', since: 9, parried: -9, rolled: -9, same: [] }); return m; };
const untilBlow = () => { const m = king.move && MOVES[king.move], h = m && m.hits && m.hits.find(h => h.t[1] > king.t); return h ? (h.t[0] - king.t) / (king.rate || 1) : null; };
on('roll', p => {
  if (game.stage !== 'fight' || net.guest) return; const m = mindOf(p), left = untilBlow(); m.rolled = mind.fought;
  if (left !== null) habit('early-roll', left > .5 && king.t > .15 ? 1 : -.7);
});
// Told by 25-player.js: 'roll' with the angle between the way to him and the way rolled; 'guard' with seconds.
function watchHabit(p, what, much) {
  if (what === 'roll') { const side = Math.sin(much), ahead = Math.cos(much), which = Math.hypot(king.x - p.x, king.z - p.z) > 9 ? '' : Math.abs(side) > .6 ? side > 0 ? 'dodge-left' : 'dodge-right' : ahead < 0 ? 'dodge-back' : ''; for (const k of ['dodge-left', 'dodge-right', 'dodge-back']) habit(k, k === which ? 1 : -.45); }
  if (what === 'guard') habit('block', much * .25);
}
on('parry', p => { if (!p || p === king) return; mindOf(p).parried = mind.fought; habit('parry', 1); habit('block', -.6); });
on('blocked', p => { if (p && p !== king) habit('block', 1); });
on('hit', (who, target, damage) => {
  if (net.guest || game.stage !== 'fight') return;
  if (who === king) { if (target && !target.dead) habit('parry', -.4); return; }
  if (target !== king || !players.includes(who)) return; const m = mindOf(who), t = mind.fought; m.hits = m.hits.filter(h => t - h < 2.6); m.hits.push(t); const soon = untilBlow(); if (king.stunned) m.hits.length = 0; else if (m.hits.length >= 6 || soon !== null && soon < .32 && king.t > .25 && m.hits.length >= 2) { habit('greed', 1); m.hits.length = 0; }      // not a clean three-blow answer: only the one more, or striking into his swing
  if (t - m.last > 2.2) {                              // a new opening: how did it begin?
    const how = t - m.parried < 1.6 ? 'parry' : t - m.rolled < 1.3 ? 'roll' : who.run > .5 ? 'run' : 'walk', same = m.same.filter(s => s === how).length; m.same.push(how); if (m.same.length > 4) m.same.shift(); habit('spam', same >= 3 ? 1 : -.8);
  }
  m.last = t;
});
everyFrame(33, dt => {
  if (game.stage !== 'fight' || net.guest || still() || film.on) return; mind.fought += dt; mind.quiet += dt; let away = 0, up = 0;
  for (const p of players) {
    if (p.dead) continue; up++; const m = mindOf(p), dx = p.x - king.x, dz = p.z - king.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    if (d > 5.5 || p.input.run && d > 2.2 && p.input.mx * dx + p.input.mz * dz > .25 * d) away++;      // far off, or running from him
    if (m.angle !== null && d < 5.5) { const turned = angleTo(m.angle, a), fast = Math.abs(turned) / Math.max(dt, 1e-4); m.round += (turned / Math.max(dt, 1e-4) - m.round) * Math.min(1, dt * 1.5); if (fast < 6 && Math.abs(m.round) > .45) habit('circling', Math.abs(turned)); else habit('circling', -dt * .15); }
    m.angle = a;
  }
  if (up) habit('flee', away ? dt * away / up : -dt * .2);
  // He tells you in a pause between two blows, never in the middle of one.
  if (mind.next && up) { mind.waited += dt; if (!king.move && (king.y || 0) < .01) { const key = mind.next; king.vx = king.vz = king.speed = 0; kingDo('learn'); learnNow(key); } }
});
on('stage', s => { if (s === 'title') forgetHabits(); });      // whoever plays next is somebody else; what was saved comes back with the save
