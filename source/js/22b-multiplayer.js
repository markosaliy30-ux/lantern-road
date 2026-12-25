// ---------- Playing with friends ----------
// Players connect to each other directly (WebRTC). A public meeting server (PeerJS) only introduces them, by room code.
// Everything that arrives is checked before use: numbers must be numbers, and names must be ones this game knows.
const PEER_LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', PEER_HASH = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
const LETTERS_OK = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', GAME_VERSION = 14, MOST = 4, near2 = v => Math.round(v * 100) / 100;
const hideGame = { phase: 0, t: 0, seekers: [], place: 0, round: 0, fly: false };      // hide and seek: 0 off, 1 somebody counts, 2 they look (22k-hide.js)
let tagsShown = SAVE.tags !== 0; const showTags = () => setRow('tags', tagsShown ? 'On' : 'Off'); $('tags').onclick = () => { tagsShown = !tagsShown; save('tags', tagsShown ? 1 : 0); showTags(); }; showTags();
const roomInLink = (location.hash.match(/room=([A-Za-z0-9]{5})\b/) || [])[1]?.toUpperCase() || '';
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), num = v => typeof v === 'number' && Number.isFinite(v);
const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 14) || 'Traveller';
const send = (c, m) => { if (c?.open) c.send(m); };
const toAll = (m, but) => { for (const [id, c] of net.conns) if (id !== but) send(c, m); };
const toHost = m => { if (net.guest) send(net.conns.get(0), m); };
const byId = id => id === net.id ? mine : friends.find(f => f.id === id);
// Do something as if another player were the one at the keys.
function asPlayer(a, fn) { if (a === hero) return fn(); const was = hero, faced = heading; hero = a; try { return fn(); } finally { hero = was; if (a !== mine) heading = faced; } }
const company = () => { party.length = 1; party[0] = mine; for (const f of friends) party.push(f); return party; }, party = [];      // everybody playing, without making a new list each time
const inCourtyard = a => a.z < ARENA.near + .5 && Math.abs(a.x) < ARENA.half;
function nearestPlayer(n) {                            // who a villager, robber or the Warden is minding
  if (!friends.length) return mine;
  let best = null, gap = Infinity;
  for (const a of company()) {                         // it keeps after the one it is hunting unless somebody else is clearly nearer
    const d = Math.hypot(a.x - n.x, a.z - n.z) + (a.down > 0 ? 200 : 0) + (n.boss && !inCourtyard(a) ? 400 : 0) + (!!a.cave !== !!n.cave ? 400 : 0) + (n.fiend && !reachable(a) ? 300 : 0) - (n.prey === a ? 3 : 0) - (n.fiend ? voiceCarries(a) * 18 : 0);      // the thing in the wood goes after voices
    if (d < gap) { gap = d; best = a; }
  }
  return best;
}

// ----- Bodies of the other players -----
function addFriend(id, name, look) {
  const a = makeActor(makeCharacter(dressed(cleanLook(look), { npc: true })), { id, friend: true, name: cleanName(name), look: cleanLook(look), x: mine.x, z: mine.z, heard: -1, hits: {}, woman: false, vox: 'm1' });
  a.group.add(a.model); scene.add(a.group); a.group.visible = false; friends.push(a);
  a.tag = document.createElement('div'); a.tag.className = 'tag'; a.tag.append(a.name, document.createElement('i')); a.tag.hidden = true; document.body.append(a.tag);
  drawParty(); return a;
}
function dropFriend(a) { if (!a) return; voiceGone(a); undress(a); scene.remove(a.group); a.tag.remove(); friends.splice(friends.indexOf(a), 1); drawParty(); }
function redress(a, look, plated = a.plated) { a.look = cleanLook(look); a.plated = plated; undress(a); a.model = makeCharacter(guiseOf(a) || dressed(a.look, { npc: true, plated })); a.group.add(a.model); }
const packBody = a => [near2(a.x), near2(a.z), near2(a.y), near2(a.heading), near2(a.speed), near2(a.along[0]), near2(a.along[1]), a.move || '', a.seq || 0, near2(a.t), (a.drawn ? 1 : 0) | (a.guard ? 2 : 0) | (a.down > 0 ? 4 : 0) | (a.armed && a.disarmed ? 8 : 0), Math.round(a.hp), a.house ? a.house.id : -1, near2(a.base || 0)];
const packHero = a => [...packBody(a), a.storey === 'upper' ? 2 : a.storey === 'stairs' ? 1 : 0, a.plated ? 1 : 0, a.task?.name === 'chair' ? 1 : 0, a.act?.name || '', a.torch ? 1 : 0, (a.cave ? 1 : 0) | (a.swim ? 2 : 0) | (a.fly ? 4 : 0) | (a.dive ? 256 : 0) | (a.spell ? 512 : 0) | (a.ride || 0) << 12 | packCharms(a), near2(a.size || 1), near2(a === mine ? yaw : a.view ?? a.heading + Math.PI), near2(a.vy || 0), a.holds || 0];      // hook: beasts (which way the camera looks)
const goodBody = s => Array.isArray(s) && s.length >= 14 && [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13].every(i => num(s[i])) && (s[7] === '' || own(MOVES, s[7]));
function heardBody(a, s) {
  const [x, z] = s[13] < -20 || s[0] < VALE.edge ? [s[0], s[1]] : keepOnLand(s[0], s[1], 0), p = a.to, now = performance.now() / 1000, gap = p ? clamp(now - p.at, .03, 1.2) : 1;
  if (p && Math.hypot(x - p.x, z - p.z) > 14 && Math.hypot(x - p.x, z - p.z) > 32 * gap) p.x = x, p.z = z;      // put somewhere else, not running
  const vx = p ? clamp((x - p.x) / gap, -30, 30) : 0, vz = p ? clamp((z - p.z) / gap, -30, 30) : 0;
  a.to = { x, z, y: clamp(s[2], 0, s[13] < -20 ? 40 : 60), h: s[3], speed: clamp(s[4], 0, a.mount ? 13 : 9), along: [clamp(s[5], -1, 1), clamp(s[6], -1, 1)], base: s[0] < VALE.edge ? clamp(s[13], -420, 300) : clamp(s[13], -100, 90), vx, vz, at: now, age: 0 };
  if (s[13] < -20 && a.base < -20 && Math.abs(a.to.base - a.base) > 8) { a.y = Math.max(0, a.y + a.base - a.to.base); a.base = a.to.base; a.arc = a.spring = null; a.leapt = false; }      // hook: nether. Over the brink: the floor is suddenly far below them
  if (a.mount) steadyRider(a);                         // hook: horses
  if (!p || Math.hypot(a.x - x, a.z - z) > (a.mount ? 10 : 5)) { a.x = x; a.z = z; a.heading = s[3]; a.base = a.to.base; }
  if (s[8] !== a.heard) { a.heard = s[8]; if (s[7]) { start(a, s[7]); a.t = clamp(s[9], 0, MOVES[s[7]].length); a.wasAir = false; } else a.move = null; }
  else if (!s[7] && a.move && a.t < MOVES[a.move].length - .3) a.move = null;       // they were interrupted
  if (!a.move) a.drawn = !!(s[10] & 1);
  a.guard = !!(s[10] & 2) && !a.move; a.down = s[10] & 4 ? 1 : 0; a.disarmed = !!(s[10] & 8); a.hp = clamp(s[11], 0, a.max); a.house = HOUSES[s[12]] || null;
}
// A friend's jump is played here from its beginning, as one smooth arc, instead of being pieced together from a few heights a second.
function heardJump(a, vy) {
  const y = a.to.y, pull = pullOf(a), v = Math.sqrt((vy || 0) ** 2 + 2 * pull * y);
  if (vy === null || a.swim || a.fly || a.down > 0) { a.arc = a.spring = null; return; }
  if (y <= .02) { a.leapt = false; return; }
  if (a.arc) { if (Math.abs(v - a.arc.v) > .5 + a.arc.v * .12) { if (vy > 0 && a.vy < 0) a.arc.again = v; else a.arc = null; } }      // jumped again, or thrown: not the arc that was expected
  else if (vy > .3 && a.y === 0 && v < 11) startArc(a, v, a.move || y > 1 ? 0 : CROUCH);
}
function startArc(a, v, wait) { a.arc = { v }; a.leapt = true; a.spring = wait ? { t: wait, v } : null; if (!wait) a.vy = v; }
function flyArc(a, dt) {
  if (a.spring) { if ((a.spring.t -= dt) > 0) return; a.vy = a.spring.v; a.spring = null; }
  a.vy -= pullOf(a) * dt; a.y = Math.max(0, a.y + a.vy * dt);
  if (a.y === 0) { const next = a.arc.again; a.arc = null; a.vy = 0; if (next) startArc(a, next, CROUCH); }
}
function follow(a, dt) {                               // glide toward where they were last heard to be
  const t = a.to; if (!t || a.freeze > 0) return;
  t.age += dt; const k = 1 - Math.exp(-dt * 12), on = Math.min(t.age, .22);
  if (a.mount) glideRider(a, t, dt); else { a.x += (t.x + t.vx * on - a.x) * k; a.z += (t.z + t.vz * on - a.z) * k; }      // hook: horses
  a.speed += ((t.age > .8 ? 0 : t.speed) - a.speed) * k; turnTo(a, t.h, dt * 13); a.along = mixTo(a.along, t.along, k);
  if (a.arc) flyArc(a, dt);
  else { const was = a.y; if (!a.leapt || t.age > .5) a.y += (t.y - a.y) * Math.min(1, dt * 22); if (a.y < .015) a.y = 0; a.vy = a.y && dt ? a.vy + ((a.y - was) / dt - a.vy) * Math.min(1, dt * 14) : 0; }      // leapt: already down here, though the last word had them in the air
  a.base = (a.base || 0) + (t.base - (a.base || 0)) * k;
  if (a.speed > .3) for (const h of HOUSES) if (Math.abs(h.x - a.x) < 5 && Math.abs(h.z - a.z) < 5) { const [x, z] = toLocal(h, a.x, a.z); if (Math.abs(x) < 1 && Math.abs(z - h.d / 2) < 1.6) h.door.hold = .5; }
}
function updateFriends(dt, time) {
  for (const a of friends) {
    follow(a, dt); a.group.visible = !!a.to && !a.cave === !mine.cave && (!a.house || !!a.house.room) && Math.hypot(a.x - mine.x, a.z - mine.z) < (a.mount ? 170 : 60);      // hook: horses
    if (a.group.visible) { animate(a, dt, time); charmPose(a, dt, time); } else if (a.freeze > 0) a.freeze -= dt;
  }
  updateFreeze(dt, time); updateHide(dt); for (const f of EACH) f(dt, time);
}
function updateTags() {
  if (freeze.on) copyTag();
  for (const a of friends) {
    const b = standIn(a), p = onScreen(spotAt.set(b.x, (b.base || 0) + b.y + 2.12 * (b.size || 1), b.z)), d = Math.hypot(b.x - mine.x, b.z - mine.z), out = !tagsShown || hideGame.phase > 0 || freeze.face || p.z > 1 || !a.cave !== !mine.cave || !a.to || d > 90; show2(a.tag, 'hidden', out);
    if (out) continue;
    show2(a.tag, 'transform', `translate(-50%,-100%) translate(${Math.round((p.x + 1) / 2 * innerWidth)}px,${Math.round((1 - p.y) / 2 * innerHeight)}px)`); show2(a.tag, 'opacity', d > 45 ? .6 : 1);
    if (a.tag.life !== a.hp) { a.tag.life = a.hp; a.tag.lastChild.style.setProperty('--hp', share(a.hp / a.max)); }
  }
}

// ----- Villagers, robbers and the Warden, as the host sees them -----
const packNpc = n => {
  const h = n.inside ? n.visit?.h : n.house, F = (n.angry ? 1 : 0) | (n.scared > 0 ? 2 : 0) | (n.weeping ? 4 : 0) | (n.inside ? 8 : 0) | (n.gone ? 16 : 0) | (n.grief > 0 ? 32 : 0) | (n.rage ? 64 : 0) | (n.stun > 0 ? 128 : 0);
  const b = packBody(n); b[12] = h ? h.id : -1; return [npcs.indexOf(n), ...b, F, n.task?.name || '', n.carry || '', n.moodFor > 0 ? n.mood : '', near2(n.gaze || 0), n.visit?.spot ?? -1, ...(n.act ? [n.act.name, near2(n.act.length), near2(n.act.t)] : [])];
};
function revive(n) { for (const [bone, stump] of n.cuts || []) { bone.scale.setScalar(1); stump.parent?.remove(stump); } n.cuts = []; n.dead = null; n.down = 0; n.group.rotation.set(0, 0, 0); }
// Back from the dead for good, whole and as good as new: the revived one keeps no trace of the fight.
function raise(n) {
  if (n.dead) revive(n); unchar(n);
  Object.assign(n, { gone: false, hp: n.max, down: 0, stun: 0, freeze: 0, move: null, act: null, angry: false, scared: 0, grief: 0, mourn: null, weeping: false, wince: null, talk: 0, kx: 0, kz: 0, y: 0, vy: 0, jolt: 0, joltV: 0 });
  if (!n.fiend) n.disarmed = false;
  if (n.boss) resetBoss(); else if (n.fiend) fiendVanish(n, 8);
}
function heardNpc(m) {
  const n = Array.isArray(m) && npcs[m[0]], s = n && m.slice(1); if (!n || !goodBody(s) || !num(s[14]) || doomsday.kept.has(n)) return;                 // hook: nuke (fallen here already)
  const F = s[14];
  if (n.dead) { if (n.bandit && F & 16) return; raise(n); }      // the host only sends the living, so this one is alive after all
  heardBody(n, s); if (n.grendel && n.cave !== s[13] < -20) { n.cave = !n.cave; n.x = n.to.x; n.z = n.to.z; n.base = n.to.base; }      // above or below: the picture of him follows at once
  n.angry = !!(F & 1); n.scared = F & 2 ? 1 : 0; n.weeping = !!(F & 4); n.gone = !!(F & 16); n.grief = F & 32 ? 1 : 0; n.rage = !!(F & 64);
  const h = HOUSES[s[12]], spot = s[19];
  if (F & 8 && h?.room && h.room.nooks[spot]) { const k = h.room.nooks[spot]; n.inside = false; n.house = h; [n.x, n.z] = toWorld(h, k[0], k[1]); Object.assign(n.to, { x: n.x, z: n.z, h: h.turn + k[2], speed: 0, vx: 0, vz: 0, base: SILL }); s[15] = 'inside'; } else n.inside = !!(F & 8);
  const task = own(TASKS, s[15]) ? s[15] : null, carry = own(n.tools, s[16]) ? s[16] : null;
  if ((n.task?.name || null) !== task) { if (n.tool) n.tool.visible = false; n.task = task && { name: task }; n.taskFor = 0; n.tool = task && n.tools[TASKS[task].tool] || null; if (n.tool) n.tool.visible = true; }
  if (n.carry !== carry) { if (n.carry) n.tools[n.carry].visible = false; n.carry = carry; if (carry) n.tools[carry].visible = true; }
  if (own(FACES, s[17])) { n.mood = s[17]; n.moodFor = 1.5; } n.gaze = num(s[18]) ? clamp(s[18], -1.2, 1.2) : 0;
  if (own(ACTS, s[20]) && num(s[21]) && num(s[22])) { if (n.act?.name !== s[20]) n.act = { name: s[20], length: clamp(s[21], .2, 9), t: clamp(s[22], 0, 9) }; } else n.act = null;
}
function mirror(n, dt) {                               // on a guest's screen: no thinking, only following
  n.talk -= dt; n.moodFor -= dt;
  if (n.dead) { n.speed = 0; if (n.dead.t < 1) { slide(n, dt); collide(n); } return; }
  follow(n, dt);
}
function sendWorld() {
  net.tick++;
  for (const [id, c] of net.conns) {
    const a = byId(id); if (!a?.to || !c.open || c.dataChannel?.bufferedAmount > 200000) continue;                  // a slow line: skip one rather than pile up
    const list = peopleFor(a);                         // hook: folk
    send(c, { k: 'world', p: [mine, ...friends].filter(f => f.id !== id).map(f => [f === mine ? 0 : f.id, packHero(f), voiceWord(f)]), n: list, b: [boss.state, Math.round(boss.hp), portcullis.shut ? 1 : 0], h: honour.score, r: robbery.state === 'robbing' ? npcs.indexOf(robbery.victim) : -1, d: net.duel ? 1 : 0, x: net.charms ? 1 : 0, l: cheat.loose ? 1 : 0, c: Math.round(day.t * 1e4) / 1e4, f: [fiend.state, fiend.prey ? (fiend.prey === mine ? 0 : fiend.prey.id) : -1, near2(fiend.out || 0)], g: packGrendel(), v: packGiants(a), e: doomsday.on ? near2(doomsday.t) : -1, es: survivors() });      // hook: beasts (g), nuke (e)
  }
}
function heardWorld(m) {
  net.quiet = 0;
  if (Array.isArray(m.p)) for (const e of m.p.slice(0, MOST)) if (Array.isArray(e)) { heardHero(byId(e[0]), e[1]); heardVoice(byId(e[0]), e[2]); }
  if (Array.isArray(m.n)) for (const e of m.n.slice(0, 80)) heardNpc(e);
  if (Array.isArray(m.b) && num(m.b[1])) { boss.state = ['wait', 'rise', 'roar', 'fight', 'reel', 'dead'].includes(m.b[0]) ? m.b[0] : 'wait'; if (!boss.dead) boss.hp = clamp(m.b[1], 0, boss.max); portcullis.shut = !!m.b[2]; }
  if (num(m.c)) { const off = ((m.c - day.t + 1.5) % 1 + 1) % 1 - .5; day.t = (day.t + (Math.abs(off) > .004 ? off : off * .1) + 1) % 1; }
  if (Array.isArray(m.f) && FIEND_STATES.includes(m.f[0])) { fiend.state = m.f[0]; fiend.prey = m.f[1] < 0 ? null : byId(m.f[1]) || null; fiend.out = num(m.f[2]) ? clamp(m.f[2], -1, 1) : 0; }
  if (num(m.e)) hearDoom(m.e); hearSurvivors(m.es);                         // hook: nuke
  heardGrendel(m.g);                                   // hook: beasts
  heardGiants(m.v);                                    // hook: vale-giants
  if (num(m.h) && m.h !== honour.score) { honour.score = clamp(m.h, -100, 100); showRank(); }
  robbery.victim = npcs[m.r] || null; robbery.state = robbery.victim ? 'robbing' : 'none'; net.duel = !!m.d; net.charms = !!m.x; cheat.loose = !!m.l;
}
function heardHero(a, s) {
  if (!a || a === mine || !goodBody(s)) return;
  const act = own(ACTS, s[17]) ? s[17] : null, sits = !!s[16];
  const wasDeep = a.cave, dived = a.dive; a.dive = !!(s[19] & 256); a.spell = !!(s[19] & 512); a.ride = a.dive ? s[19] >> 12 & 3 : 0; heardBody(a, s); if (!!dived !== a.dive) a.base = a.to.base;      // hook: vale-water
  a.torch = !!s[18]; a.cave = !!(s[19] & 1); if (!!wasDeep !== a.cave) { a.base = a.to.base; a.y = a.to.y; } gemHeard(a);      // hook: mere, emerald
   a.swim = !!(s[19] & 2); heardCharms(a, s[19], s[20]); if (num(s[21])) a.view = s[21]; heardJump(a, num(s[22]) ? clamp(s[22], -40, 12) : null); a.storey = ['lower', 'stairs', 'upper'][s[14]] || 'lower'; if (!!s[15] !== !!a.plated) redress(a, a.look, !!s[15]);
  if (sits !== !!a.task) { a.task = sits ? { name: 'chair' } : null; a.taskFor = 0; }
  a.holds = Number.isInteger(s[23]) ? s[23] & 255 : 0;
  if (act && a.act?.name !== act) a.act = { name: act, length: act === 'pray' ? 5 : 1.6, t: 0 }; else if (!act) a.act = null;
}

// ----- Blows between players' screens -----
// Called from hurt() when somebody else's body is struck.
function hurtFriend(a, from, damage, move) {
  if (from.freeze !== undefined) from.freeze = .07; a.freeze = .07; burst(V(a.x, (a.base || 0) + 1.2, a.z), 0xe8d9b8, 5, 2.2);
  const player = from === mine || from.friend; if (player && !net.duel) return;
  if (net.guest) { if (from === mine) toHost({ k: 'duel', to: a.id, m: from.move }); return; }
  send(net.conns.get(a.id), { k: 'hurt', d: damage, i: player ? -1 : npcs.indexOf(from), p: from === mine ? 0 : from.id ?? -1, x: near2(from.x), z: near2(from.z), c: move.crush ? 1 : 0 });
}
// A guest's own blow on a villager: show it at once, and let the host decide what it did.
function claimHit(victim, from, damage) {
  const at = V(victim.x + (from.x - victim.x) * .3, (victim.base || 0) + victim.y + 1.2, victim.z + (from.z - victim.z) * .3), heavy = damage >= 30, blocked = victim.guard && Math.abs(facing(victim, from)) < 1.2;
  victim.freeze = from.freeze = blocked ? .06 : heavy ? .16 : .1; impactFrame(at, blocked ? 'clash' : heavy ? 'heavy' : 'light'); shake = Math.max(shake, blocked ? .3 : heavy ? .8 : .4);
  burst(at, blocked ? 0xffd98a : 0xe8d9b8, blocked ? 14 : 5, 3); if (!blocked) { bleed(at, Math.atan2(victim.x - from.x, victim.z - from.z), heavy ? 28 : 16); victim.wince = { t: 0 }; }
  toHost({ k: 'hit', i: npcs.indexOf(victim), m: from.move });
}
const fromGuest = {                                    // what the host accepts from a friend; a is their body here
  me(a, m) { a.silent = 0; heardHero(a, m.s); heardVoice(a, m.v); },
  look(a, m) { redress(a, m.l); toAll({ k: 'look', id: a.id, l: a.look }, a.id); },
  hit(a, m) {
    const n = npcs[m.i], v = own(MOVES, m.m) && !m.m.startsWith('boss') && MOVES[m.m], now = performance.now() / 1000;
    if (!n || !v?.hit || n.inside || n.dead || a.down > 0 || Math.hypot(n.x - a.x, n.z - a.z) > 6 * Math.max(1, a.size || 1) || a.hits[m.i] > now) return;
    a.hits[m.i] = now + .25; if (a.move !== m.m) start(a, m.m); a.t = Math.max(a.t, v.hit[0]); asPlayer(a, () => hurt(n, a, v.damage * heft(a), v));
  },
  parry(a, m) { const n = npcs[m.i]; if (!n || n.dead || Math.hypot(n.x - a.x, n.z - a.z) > 7) return; if (n.boss) staggerBoss(n, 45); else { n.move = null; n.stun = 1.1; } },
  greet(a) { if (!(a.greets > performance.now())) { a.greets = performance.now() + 900; asPlayer(a, () => askDeepOne(a) || greet()); } },      // hook: vale-giants (askDeepOne)
  duel(a, m) {
    const v = own(MOVES, m.m) && !m.m.startsWith('boss') && MOVES[m.m], b = byId(m.to), now = performance.now() / 1000; if (!net.duel || !v?.hit || !b || b === a || a.down > 0 || Math.hypot(b.x - a.x, b.z - a.z) > 6 || a.hits['p' + m.to] > now) return;
    a.hits['p' + m.to] = now + .25; if (b === mine) hurt(mine, a, v.damage, {}); else hurtFriend(b, a, v.damage, {});
  }
};
const fromHost = {                                     // what a guest accepts from the host
  world: heardWorld,
  join(m) { if (num(m.id) && !byId(m.id) && friends.length < MOST) { addFriend(m.id, m.name, m.l); note(cleanName(m.name) + ' has joined'); } },
  bye(m) { const a = byId(m.id); if (a && a !== mine) { note(a.name + ' has left'); dropFriend(a); } },
  look(m) { const a = byId(m.id); if (a && a !== mine) redress(a, m.l); },
  hurt(m) { if (!num(m.d) || !num(m.x) || !num(m.z) || mine.down > 0) return; const from = npcs[m.i] || (m.p !== undefined && byId(m.p)) || { x: m.x, z: m.z, y: 0, freeze: 0, kx: 0, kz: 0 }; if (from !== mine) hurt(mine, from, clamp(m.d, 0, 60), { crush: !!m.c }); },
  wave(m) { if (num(m.x) && num(m.z) && num(m.r)) shockwave(m.x, m.z, clamp(m.r, 1, 14), !!m.b); },
  say(m) { const n = npcs[m.i], f = own(LINES, m.w) && n && LINES[m.w][n.woman ? 'f' : 'm'], t = f && f[m.j]; if (typeof t !== 'string') return; n.words = t; n.talk = Math.max(2.4, t.length * .075); speak(n, `${m.w}.${n.vox}.${m.j}`, !!m.u); },
  boss(m) { if (Number.isInteger(m.i)) speak(boss, 'boss.w.' + m.i, true); },
  note(m) { note(String(m.t).slice(0, 90)); }, herald(m) { banner(String(m.t).slice(0, 60), String(m.s ?? '').slice(0, 90)); },
  deed(m) { if (!num(m.p) || !num(m.s)) return; net.hearing = true; honour.score = clamp(m.s - m.p, -100, 100); deed(m.p, String(m.w || '').slice(0, 80), m.by); honour.score = clamp(m.s, -100, 100); net.hearing = false; showRank(); },
  die(m) {
    const n = npcs[m.i]; if (!n || n.dead || !num(m.x) || !num(m.z) || !num(m.fx) || !num(m.fz)) return;
    n.x = m.x; n.z = m.z; n.inside = false; if (n.tool) n.tool.visible = false; if (n.carry) { n.tools[n.carry].visible = false; n.carry = null; } n.task = n.tool = null;
    if (n.boss) { portcullis.shut = false; waves.length = 0; mine.hp = mine.max; }
    net.hearing = true; die(n, { x: m.fx, z: m.fz, killer: !!m.p }, own(MOVES, m.b) ? m.b : 'slash1', own(CUTS, m.c) ? m.c : null); net.hearing = false;
  },
  away(m) { net.away = !!m.v; drawParty(); }
};
const note = text => { $('note').textContent = text; $('note').classList.remove('show'); void $('note').offsetWidth; $('note').classList.add('show'); };
// Things the whole company should hear about.
const shout = text => { note(text); if (net.host) toAll({ k: 'note', t: text }); };
const herald = (text, small = '') => { banner(text, small); if (net.host) toAll({ k: 'herald', t: text, s: small }); };
const tellLook = () => { if (net.guest) toHost({ k: 'look', l: LOOK }); else if (net.host) toAll({ k: 'look', id: 0, l: LOOK }); };

// ----- Each frame -----
let courtEmpty = 0;
function updateNet(dt) {
  if (!net.on) return;
  try { updateVoice(dt); } catch (e) { console.error(e); voiceOff(); }      // whatever goes wrong with a voice, the game goes on
  net.clock -= dt; net.quiet += dt;
  if (net.guest) {
    if (net.clock <= 0) { net.clock = 1 / 15; toHost({ k: 'me', s: packHero(mine), v: voiceWord(mine) }); }
    if (net.quiet > 3 !== !!net.lost) { net.lost = net.quiet > 3; drawParty(); }
    return;
  }
  if (net.clock <= 0) { net.clock = 1 / 12; sendWorld(); }
  for (const a of [...friends]) if ((a.silent = (a.silent || 0) + dt) > 90) hangUp(a.id);
  courtEmpty = boss.angry && !boss.rampage && ![mine, ...friends].some(a => a.down <= 0 && inCourtyard(a)) ? courtEmpty + dt : 0;
  if (courtEmpty > 5) { courtEmpty = 0; resetBoss(); shout('The Warden goes back to his post'); }
}

// ----- Meeting up -----
let loading = null, attempt = 0;                      // one download however often it is asked for; the latest attempt wins
const loadPeer = () => globalThis.Peer ? Promise.resolve() : loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = PEER_LIB; s.integrity = PEER_HASH; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { loading = null; s.remove(); no(Error('library')); }; document.head.append(s); });
const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(n => LETTERS_OK[n % 32]).join('');
const say2 = text => { net.busy = text; if ($('netmsg')) $('netmsg').textContent = text; };
const TROUBLE = { 'peer-unavailable': "There's no road with that code. Check the letters, and that your friend still has the game open.", 'browser-incompatible': "This browser can't connect to other players.", library: "Couldn't load the part that connects players. Check your internet connection.", late: "Couldn't connect. Some school and work networks block games like this. Try another network." };
const trouble = type => TROUBLE[type] || "Couldn't reach the meeting place. Check your internet connection and try again.";
const dropAttempt = () => { const p = net.peer; net.peer = null; p?.destroy(); };
const makePeer = id => new Peer(id, { debug: 0, ...globalThis.LANTERN_PEER });
async function hostRoad(tries = 0) {
  if (net.on) return;
  const turn = ++attempt; say2('Lighting the lanterns…'); try { await loadPeer(); } catch { return say2(trouble('library')); }
  if (net.on || turn !== attempt) return; dropAttempt();
  const code = newCode(), peer = net.peer = makePeer('lantern-road-' + code);
  peer.on('open', () => { if (net.peer !== peer) return; Object.assign(net, { on: true, host: true, guest: false, code, id: 0, duel: false, charms: false, busy: '' }); mine.id = 0; drawFriends(); drawParty(); });
  peer.on('connection', c => c.on('open', () => c.on('data', m => welcome(c, m))));
  peer.on('disconnected', () => { if (net.peer === peer && !peer.destroyed) setTimeout(() => { if (net.peer === peer && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2500); });    // friends already here stay connected
  peer.on('error', e => { if (net.peer !== peer || net.on) return; peer.destroy(); net.peer = null; if (e.type === 'unavailable-id' && tries < 4) return hostRoad(tries + 1); say2(trouble(e.type)); });
}
function welcome(c, m) {                               // the host hears from a guest
  if (!m || typeof m !== 'object') return;
  if (c.friend) { if (own(fromGuest, m.k) && friends.includes(c.friend)) fromGuest[m.k](c.friend, m); return; }
  if (m.k !== 'hi' || c.refused) return;
  if (m.v !== GAME_VERSION || friends.length >= MOST - 1) { c.refused = true; send(c, { k: 'no', why: m.v !== GAME_VERSION ? 'version' : 'full' }); setTimeout(() => c.close(), 800); return; }
  const id = [1, 2, 3].find(i => !net.conns.has(i)), a = c.friend = addFriend(id, m.name, m.l); net.conns.set(id, c); c.on('close', () => { if (net.conns.get(id) === c) hangUp(id); });
  const [x, z] = mine.house ? toWorld(mine.house, 0, mine.house.d / 2 + 1.6) : inCourtyard(mine) ? [0, -89] : [mine.x, mine.z];
  a.x = x; a.z = z;
  send(c, { k: 'welcome', id, x: near2(x), z: near2(z), h: honour.score, players: [[0, mine.name, LOOK], ...friends.filter(f => f !== a).map(f => [f.id, f.name, f.look])], dead: npcs.map((n, i) => n.dead && !n.bandit && !doomsday.kept.has(n) ? i : -1).filter(i => i >= 0), scars: armoury ? armoury.scars() : [], graves: graves.map(g => [near2(g.x), near2(g.z), near2(g.turn || 0), g.name]) });
  send(c, allHorses());                                // hook: horses
  toAll({ k: 'join', id, name: a.name, l: a.look }, id); note(a.name + ' has joined'); drawFriends();
}
function hangUp(id) { const c = net.conns.get(id), a = byId(id); net.conns.delete(id); try { c?.close(); } catch { /* already gone */ } if (a && a !== mine) { note(a.name + ' has left'); dropFriend(a); } toAll({ k: 'bye', id }); drawFriends(); }
async function joinRoad(code) {
  code = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (net.on) return;
  if (code.length !== 5) return say2('A room code has five letters and numbers.');
  const turn = ++attempt; say2('Walking to meet them…'); try { await loadPeer(); } catch { return say2(trouble('library')); }
  if (net.on || turn !== attempt) return; dropAttempt();                   // a corrected code replaces the attempt before it
  const peer = net.peer = makePeer(undefined), fail = why => { if (net.peer !== peer || net.on) return; clearTimeout(late); peer.destroy(); net.peer = null; say2(trouble(why)); }, late = setTimeout(() => fail('late'), 18000);
  peer.on('error', e => fail(e.type));
  peer.on('open', () => {
    const c = peer.connect('lantern-road-' + code, { reliable: true, serialization: 'json' });
    c.on('open', () => send(c, { k: 'hi', v: GAME_VERSION, name: mine.name, l: LOOK }));
    c.on('data', m => {
      if (!m || typeof m !== 'object' || net.peer !== peer) return;
      if (net.guest) { if (own(fromHost, m.k)) fromHost[m.k](m); return; }
      if (m.k === 'no') { clearTimeout(late); peer.destroy(); net.peer = null; say2(m.why === 'full' ? 'That road is full. Four can play together.' : 'You and your friend have different versions of the game. Both reload the page, then try again.'); }
      if (m.k === 'welcome' && num(m.id) && Array.isArray(m.players)) { clearTimeout(late); arrive(m, c, code); }
    });
    c.on('close', () => { if (net.peer === peer && net.guest) { leaveRoad(); note('The host has left. You walk on alone'); } else fail('late'); });
  });
}
function arrive(m, c, code) {
  mendDoom(); forgetHorses();                          // hook: nuke, horses
  Object.assign(net, { on: true, guest: true, host: false, id: m.id, code, quiet: 0, lost: false, away: false, own: honour.score, busy: '' }); net.conns.set(0, c); mine.id = m.id;
  if (seat) standUp();
  GANG.forEach(b => { if (!b.dead) b.gone = true; }); robbery.state = 'none'; robbery.victim = null;
  for (const p of m.players.slice(0, MOST)) if (Array.isArray(p) && num(p[0]) && p[0] !== m.id) addFriend(p[0], p[1], p[2]);
  for (const n of npcs) { n.mourn = n.robbed = null; n.visit = null; n.heard = -1; n.to = null; }
  const dead = Array.isArray(m.dead) ? m.dead : []; for (const n of npcs) if (n.fiend || n.dead && !n.bandit && !dead.includes(npcs.indexOf(n))) raise(n);      // alive there, so alive here
  if (!boss.dead) resetBoss(); graves.length = 0; graveMesh.count = 0; for (const i of dead) { const n = npcs[i]; if (n && !n.dead) { n.dead = { t: 999, back: 1, pool: true }; n.gone = true; n.down = Infinity; n.inside = false; if (n.boss) { n.state = 'dead'; n.angry = false; } } }
  for (const g of Array.isArray(m.graves) ? m.graves.slice(0, 24) : []) if (Array.isArray(g) && g.slice(0, 3).every(num) && !graves.some(o => Math.hypot(o.x - g[0], o.z - g[1]) < .4)) dig(g[0], g[1], g[2], String(g[3]).slice(0, 40));
  dropOwn(); if (cheat.dance > 0) stopDance(); restoreAll(); if (Array.isArray(m.scars) && m.scars.length) { openArmoury(); for (const l of m.scars.slice(0, 6)) if (Array.isArray(l) && l.length === 6 && l.every(num)) armoury.scar(l); }      // the land as it looks there
  if (num(m.x) && num(m.z)) { if (hero.house) leave(); hero.x = m.x + 1.2; hero.z = m.z + 1.2; collide(hero); }
  drawFriends(); drawParty(); closeMenu(); note('You are on the road with ' + (friends[0]?.name || 'a friend'));
}
function leaveRoad() {
  voiceOff(); const guest = net.guest; Object.assign(net, { on: false, host: false, guest: false, code: '', id: 0, duel: false, charms: false, busy: '', lost: false }); net.conns.clear(); const p = net.peer; net.peer = null; p?.destroy(); if (hideGame.phase) clearHide();
  while (friends.length) dropFriend(friends[0]);
  if (guest) { dropOwn(); cheat.loose = false; restoreAll(); }
  if (guest) { honour.score = net.own; showRank(); if (!boss.dead) resetBoss(); for (const n of npcs) { if (n.dead) continue; n.angry = false; n.vx = n.vz = n.stun = 0; n.act = null; if (n.task || n.carry) leaveTask(n); if (n.inside || n.house) { n.inside = false; if (n.house) [n.x, n.z] = toWorld(n.house, 0, n.house.d / 2 + 1); n.house = null; } n.base = 0; n.visit = null; if (n.fiend) fiendVanish(n, 8); else if (n.bandit) n.gone = true; } }
  drawFriends(); drawParty();
}
addEventListener('pagehide', () => net.peer?.destroy());
document.addEventListener('visibilitychange', () => { if (net.host) toAll({ k: 'away', v: document.hidden ? 1 : 0 }); });

// ----- The page in the menu, and the list in the corner -----
$('ver').textContent = 'Version ' + GAME_VERSION + '. Friends need the same one';
mine.name = SAVE.name ? cleanName(SAVE.name) : 'Traveller'; let typed = roomInLink;
function drawParty() {
  showMic(); const p = $('party'); p.hidden = !net.on; if (!net.on) return;
  p.textContent = ''; const b = document.createElement('b'); b.textContent = net.code; p.append('Room ', b);
  for (const a of friends) { const d = document.createElement('div'); d.textContent = a.name + hideWord(a); p.append(d); }
  if (net.guest && (net.lost || net.away)) { const d = document.createElement('div'); d.textContent = 'Waiting for the host…'; p.append(d); }
}
function drawFriends() {
  const s = $('p-friends'), el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }, button = (text, cls, fn) => { const b = el('button', text, cls); b.onclick = fn; return b; };
  s.textContent = ''; s.append(el('h2', net.on ? 'Your company' : 'Multiplayer'));
  const msg = el('p', net.busy); msg.id = 'netmsg'; msg.setAttribute('role', 'status');
  if (!net.on) {
    const l1 = el('label', 'Your name'), name = document.createElement('input'); name.maxLength = 14; name.value = SAVE.name || ''; name.placeholder = 'Traveller'; name.id = 'yourname'; l1.htmlFor = 'yourname'; name.autocomplete = 'off'; name.oninput = () => { mine.name = cleanName(name.value); save('name', name.value.trim() && mine.name); };
    const l2 = el('label', 'Join with a room code'), code = document.createElement('input'); code.id = 'code'; l2.htmlFor = 'code'; code.maxLength = 5; code.value = typed; code.autocomplete = 'off'; code.autocapitalize = 'characters'; code.spellcheck = false; code.oninput = () => { typed = code.value; }; code.onkeydown = e => { if (e.key === 'Enter') joinRoad(code.value); };
    s.append(l1, name, button('Host a room', 'seal', () => hostRoad()), l2, code, button('Join', 'seal', () => joinRoad(code.value)), button('Back', 'seal plain back'), msg, el('p'));
    s.lastChild.append(el('small', 'Up to four can play. Players connect to each other directly, so their computers can see each other\'s internet address. Only share codes with friends you know.'));
    return;
  }
  if (net.host) {
    s.append(el('p', 'Tell your friends this code. They press Multiplayer and type it in.')); const tiles = el('div'); tiles.id = 'roomcode'; tiles.setAttribute('aria-label', 'Room code ' + [...net.code].join(' ')); for (const ch of net.code) tiles.append(el('i', ch)); s.append(tiles);
    const copy = (label, text) => button(label, 'seal plain', async e => { try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } catch { say2(text); } });
    s.append(copy('Copy code', net.code)); if (location.protocol.startsWith('http')) s.append(copy('Copy link', location.href.split('#')[0] + '#room=' + net.code));
  }
  const ul = el('ul'); ul.append(el('li', mine.name + ' (you)')); for (const f of friends) { const li = el('li'); li.append(el('span', f.name)); voiceFriend(f, li, el, button); ul.append(li); } s.append(ul); hideRows(s, el, button); voicePage(s, el, button);
  if (net.host) {
    const duel = button('', 'row', () => { net.duel = !net.duel; shout(net.duel ? 'Friends can now hurt each other' : 'Friends can no longer hurt each other'); drawFriends(); }); duel.append(el('span', 'Friends can hurt each other'), el('b', net.duel ? 'On' : 'Off')); s.append(duel, charmRow(button, el));
  }
  s.append(button(menu === 'title' ? 'Start' : 'Continue', 'seal', closeMenu), button(net.host ? 'Close the room' : 'Leave', 'seal plain', leaveRoad), msg);
  if (net.host) { const p = el('p'); p.append(el('small', 'Keep this page open and in front: your game runs the world for everyone.')); s.append(p); }
}
