// ---------- Alexander in the fight: how he thinks, how his blows land, what they do to him ----------
const KING_HP = 2100, perFriend = .82;                 // each friend makes him that much tougher
const king = makeActor(makeKingBody(), { name: 'Alexander the Crusader', heavy: true, lidded: true, stairs: true, gripL: -.09, girth: .55, stance: STANCES.king, stanceName: 'king', hp: KING_HP, max: KING_HP, phase: 1, awake: false, solid: false, state: 'sit',
  cool: 0, target: null, poise: 100, poiseRest: 9, hangLeft: 0, did: [], hitBy: [], glinted: 0, cast: 0, trace: [null, null], streaks: [makeStreak(0), makeStreak(0)], side: 1, safe: false, count: 1, last: '', twinSpread: .4, lookRate: 5 });
const blades = [king.u.sword, king.u.sword2], kingFar = p => Math.hypot(p.x - king.x, p.z - king.z), kingWay = p => Math.atan2(p.x - king.x, p.z - king.z), offBy = p => Math.abs(angleTo(king.heading, kingWay(p)));
const glowTo = (i, k) => blades[i].material.userData.uGlow.value.set(k, k, k);

function standKing(x, z, heading) { Object.assign(king, { x, z, y: 0, heading, move: null, air: false, speed: 0, run: 0, tumble: null, freeze: 0, loose: 0, dropped: false, dropped2: false, extra: null, warp: null, shown: null, blend: 1 }); placeFeet(king); king.u.cloak.fresh = true; king.jolt.set(0, 0, 0); king.joltV.set(0, 0, 0); }
// Everything about him as before the first blow. (Where he sits or stands and where his helm lies: 38-entrance.js.)
function readyKing() {
  const n = Math.max(1, players.length); Object.assign(king, { max: Math.round(KING_HP * (1 + perFriend * (n - 1) + .05 * (n - 1) ** 2)), phase: 1, awake: false, solid: false, twin: false, poise: 100, poiseRest: 9, cool: 1, target: null, did: [], last: '', safe: false, scene: null, stunned: false, hook: null, count: 1, mood: 'hate', lookRate: 5, talk: 0, act: null });
  king.hp = king.max; for (const w of blades) for (let i = falling.length - 1; i >= 0; i--) if (falling[i].m === w) falling.splice(i, 1); king.u.arms[0].wrist.add(king.u.sword); king.u.arms[1].wrist.add(king.u.sword2); king.u.sword2.visible = false; glowTo(0, 1.6); glowTo(1, 0); bladeProp.visible = true; quenchLight(); hideChain(); cleanFloor(); heat.k = 0;
}
function resetFight() { readyKing(); kingWaits(); }      // kingWaits: 38-entrance.js
function startFight() { Object.assign(king, { awake: true, solid: true, state: 'fight', cool: 1.5, did: ['cuts3', 'cuts2'], stance: STANCES.king, stanceName: 'king', look: null }); film.on = false; setStage('fight'); for (const p of players) if (!p.dead) p.locked = true; }

// ----- Choosing -----
function chooseTarget() {
  const here = alive(); if (!here.length) return null; let best = null, score = -Infinity;
  for (const p of here) { const d = kingFar(p), s = -d * .28 + (p.healing ? 2.4 : 0) + (p.hp < 40 ? .6 : 0) - (p === king.target ? king.count * .9 : 0) + Math.random() * 1.2; if (s > score) { score = s; best = p; } }
  king.count = best === king.target ? king.count + 1 : 1; return king.target = best;
}
// Both blades at once: how far he must dash between the two so that each of them stands at the end of a blade. null: they stand too wide, or too close together.
function forkDash(p, q) { const a = kingWay(p), half = angleTo(a, kingWay(q)) / 2, d = [kingFar(p), kingFar(q)], side = Math.min(...d) * Math.sin(Math.abs(half)), far = (d[0] + d[1]) / 2 * Math.cos(half); return Math.abs(half) > .27 && Math.abs(half) < 1.3 && Math.abs(d[0] - d[1]) < 1.2 && Math.max(...d) * Math.sin(Math.abs(half)) < 1.8 && side > .45 ? clamp(far - Math.sqrt(Math.max(.2, 1.85 ** 2 - side * side)), -.4, 3.6) : null; }
function chooseMove(p) {
  const d = kingFar(p), off = offBy(p), group = alive(), near = group.filter(q => kingFar(q) < 3.6), behind = near.find(q => offBy(q) > 1.9), two = king.phase > 1, roll = Math.random();
  if (behind && (group.length > 1 ? roll < .6 : off > 1.9) && roll < .6 + .15 * knows('circling')) { king.target = behind; return 'backcut'; }
  if (knows('flee') && d > 4.6 && d < 13 && (p.healing || p.unhurt > 4 && p.hp < p.max || roll < .1) && king.last !== 'hook' && roll < .45 + .17 * knows('flee')) return 'hook';
  if (knows('block') && p.guarding && d < 2.9 && roll < .3 + .18 * knows('block')) return 'kick';
  if (two && group.length > 1) { const other = group.filter(q => q !== p && kingFar(q) < 5.2).find(q => { return forkDash(p, q) !== null; }); if (other && roll < .4) { king.other = other; return 'twin'; } }
  if (p.healing && d > 3.6 && roll < .7) return two && roll < .3 ? 'light' : 'leap';
  const list = []; let sum = 0; for (const name in MOVES) {
    const m = MOVES[name]; if (!m.king || !m.weight || m.twin && !two || d < m.near || d > m.far) continue; let w = m.weight * (king.did.includes(name) ? .22 : 1) * (two && !m.twin ? .62 : 1);
    if (near.length > 1 && ['spin', 'whirl', 'plunge'].includes(name)) w *= 1.6 + .5 * near.length; if (name === 'feint') w *= 1 + .9 * knows('parry'); if (name === 'lunge') w *= 1 + .5 * knows('dodge-back'); if (name === 'spin' || name === 'whirl') w *= 1 + .3 * knows('circling'); if (name === 'plunge') w *= d < 5 ? 1 : .4; list.push([name, w]); sum += w;
  }
  let r = Math.random() * sum; for (const [name, w] of list) if ((r -= w) <= 0) return name; return null;
}
function kingDo(name, rate = 1) {
  const m = MOVES[name]; act(king, name, { rate, blend: m.hits ? .26 : .14 }); Object.assign(king, { hitBy: m.hits?.map(() => new Set()) || [], glinted: 0, cast: 0, went: 0, trace: [null, null], hangLeft: 0, swung: 0, hook: null, landing: null, twist: 0, start: king.heading }); endHop();
  if (net.guest) return; king.last = name; if (!m.weight && !m.quick) return; king.did.push(name); if (king.did.length > 2) king.did.shift();
  const early = knows('early-roll'), parries = knows('parry'); if (m.hang && Math.random() < .3 + .14 * (early + parries)) king.hangLeft = between2(.14, .3) + .13 * early + (name === 'feint' ? .1 * parries : 0);
}
const between2 = (a, b) => a + Math.random() * (b - a);      // chance that is not part of the map
function think(dt) {
  const p = king.target && !king.target.dead ? king.target : chooseTarget(); if (!p) { king.speed = 0; return; }
  if (p.dead) return; const d = kingFar(p), way = kingWay(p); king.look = { x: p.x, y: 1.5, z: p.z }; king.cool -= dt; const off = angleTo(king.heading, way); king.heading += clamp(off, -dt * 2.9, dt * 2.9);
  if (king.cool <= 0 && alive().length && (Math.abs(off) < .75 || kingFar(p) < 3.4)) { const name = chooseMove(chooseTarget()); if (name) { king.vx = king.vz = 0; return kingDo(name); } }
  // Stalking: heavy steps round you, always a little closer; running when you are far.
  if ((king.turnSide = (king.turnSide || 0) - dt) < 0) { king.side = Math.random() < .5 ? -1 : 1; king.turnSide = between2(1.2, 3); }
  const hurry = d > 7.5, ideal = king.cool > .5 ? 3.5 : 2.4, ahead = clamp((d - ideal) * .9, -.7, 1), round = d < 6 ? (1 - Math.abs(ahead)) * .8 * king.side : 0, l = Math.hypot(ahead, round) || 1, v = hurry ? 4.3 : (.9 + .9 * Math.min(1, l)) * (king.phase > 1 ? 1.2 : 1) * Math.min(1, l * 1.4), a = way + Math.atan2(round, ahead);
  king.vx += (Math.sin(a) * v - king.vx) * (1 - Math.exp(-dt * 4)); king.vz += (Math.cos(a) * v - king.vz) * (1 - Math.exp(-dt * 4)); king.x += king.vx * dt; king.z += king.vz * dt; kingWalks(dt);
}
function kingWalks(dt) { king.speed = Math.hypot(king.vx, king.vz); king.run += (smooth(king.speed, 2.6, 3.9) - king.run) * (1 - Math.exp(-dt * 5)); if (king.speed > .1) { const d = angleTo(king.heading, Math.atan2(king.vx, king.vz)); king.along[0] = Math.sin(d); king.along[1] = Math.cos(d); } king.stanceName = king.run > .5 ? 'kingRun' : king.speed > .5 ? 'kingWalk' : 'king'; king.stance = STANCES[king.stanceName]; king.settle = .35; }

// ----- A move going on. The same code shows it on every machine; only the host decides anything -----
function runMove(dt) {
  const m = MOVES[king.move], host = !net.guest, p = king.target, t0 = king.t; const crowd = host && m.weight !== undefined && m.free ? alive().length - 1 : 0, over = Math.max(m.hits?.at(-1)?.t[1] || 0, m.rings?.at(-1) || 0, m.casts?.at(-1)[0] || 0); let left = dt * king.rate * (crowd > 0 && !m.down && over && king.t > over + .1 ? 1 + .27 * crowd : 1);      // several of you: he recovers faster
  
  if (m.hang && king.hangLeft > 0 && king.t + left >= m.hang) { king.hangLeft -= left; left = Math.max(0, m.hang - king.t) + (king.hangLeft < 0 ? -king.hangLeft : 0); } king.t += left; const t = king.t, dk = t - t0, passed = at => t0 < at && t >= at;
  // The warning: always the same time before the blow, however long he has held it back.
  const tells = m.hits ? m.hits.filter(h => !h.quake) : []; if (king.glinted < tells.length + (m.tellAt ? 1 : 0)) { if (m.tellAt && !king.told && t >= m.tellAt) { king.told = true; glint(blades[0], m.tell); if (!tells.length) king.glinted++; } const h = tells[king.glinted]; if (h && (h.t[0] - t + Math.max(0, m.hang && t <= m.hang && h.t[0] > m.hang ? king.hangLeft : 0)) / king.rate < .42) { if (!m.tellAt) { glint(blades[h.by === 'left' ? 1 : 0], h.tell); if (h.by === 'both') glint(blades[1], h.tell, 1); } king.glinted++; } }
  if (host && p && !p.dead && m.track) {               // he turns with you, but not for ever; and he has learnt which way you go
    const lvl = Math.max(knows('dodge-left'), knows('dodge-right')), more = lvl * .035, next = m.hits?.find(h => h.t[0] > t); if (t < m.track + (p.move === 'roll' ? more : 0)) { const side = lvl && next && next.t[0] - t < .5 && p.move !== 'roll' ? (knows('dodge-left') > knows('dodge-right') ? -1 : 1) * .07 * lvl : 0; king.heading += clamp(angleTo(king.heading, kingWay(p) + side), -dt * 1, dt * 1) * (t < m.track * .8 ? 3.4 : 2.1) * (m.quick ? 3 : 1); }
  }
  if (m.fork && host && t0 < m.go[0][0] && king.other && p) king.dash = forkDash(p, king.other) ?? king.dash ?? 1.5;
  if (m.go) for (const [a, b, far0] of Array.isArray(m.go[0]) ? m.go : [m.go]) if (t > a && t0 < b) { const far = m.fork ? king.dash ?? far0 : far0;
    let k = Math.min(t, b) - Math.max(t0, a); k = k / (b - a) * far * (far > 0 ? 1 + .12 * knows('dodge-back') : 1); if (m.home && host && p) { const w = kingWay(p), room = kingFar(p); if (room > .9) { king.x += Math.sin(w) * k; king.z += Math.cos(w) * k; } } else if (host && (far < 0 || !p || m.fork || kingFar(p) > 1.35)) { king.x += Math.sin(king.heading) * k; king.z += Math.cos(king.heading) * k; }
  }
  if (m.turn) { const [a, b, all] = m.turn, k = (clamp(t, a, b) - clamp(t0, a, b)) / (b - a) * all; king.heading += k; }
  if (m.fly) {
    const [a, b, high] = m.fly; if (host && !king.landing && t >= a && p) { const d = clamp(kingFar(p) - 1.35, 0, 8.5), w = kingWay(p); king.heading = w; king.landing = { x0: king.x, z0: king.z, x: king.x + Math.sin(w) * d, z: king.z + Math.cos(w) * d }; dust(king.x, king.z, 14); }
    if (passed(a)) leapSeen(m); const k = clamp((t - a) / (b - a), 0, 1); king.air = k > 0 && k < 1; king.y = king.air ? 4 * high * k * (1 - k) : 0; if (host && king.landing) { const L = king.landing, e = k * (2 - k) * .4 + k * .6; king.x = L.x0 + (L.x - L.x0) * e; king.z = L.z0 + (L.z - L.z0) * e; } if (passed(b)) placeFeet(king);
  }
  if (m.hops) runHops(m, t, t0); for (const h of m.hits || []) if (passed(h.t[0] - .06) && !h.quake) { emit('swing', king, !!h.great); whooshFor(m, h); }
  if (m.slam && passed(m.slam[0])) { const h = m.hits?.find(h => h.at), [x, z] = outAt(king, 0, (h?.at[1] || .6) / king.size + .3), big = m.slam[1]; emit('blow', V(x, 0, z), big); shake(.35 * big + .15); dust(x, z, Math.round(18 * big), .7 * big); sparks(V(x, .1, z), Math.round(12 * big), true); groundBreak(x, z, big); }
  for (const c of m.casts || []) if (passed(c[0])) { castLight(king.x + Math.sin(king.heading) * 1.4, king.z + Math.cos(king.heading) * 1.4, king.heading, c[1]); shake(.2); }
  for (const r of m.rings || []) if (passed(r)) { castRing(king.x + Math.sin(king.heading) * .5, king.z + Math.cos(king.heading) * .5); shake(.3); }
  if (m.hook) runHook(m, t, t0); king.stunned = !!m.down && t > m.down[0] && t < m.down[1];
  if (t >= m.length || host && m.free && t >= m.free && king.cool < 0) { king.move = null; king.told = false; king.air = false; king.settle = .3; king.stunned = false; hideChain(); if (host && !king.scene) king.cool = between2(.25, .8) * (king.phase > 1 ? .75 : 1) / (1 + .45 * (alive().length - 1)); }
}
const _hookAt = V(0, 0, 0);
// The hook: out along the floor, and home with whatever it has caught.
function runHook(m, t, t0) {
  const [a, b] = m.hook, from = boneAt(king.u.arms[1].wrist, 0, -.1, 0), k = king.hook ||= { far: 0, back: false, who: null, way: 0 };
  if (t < a) { const w = t * t * 9 + t * 4, r = .35 + .95 * smooth(t, .2, .9), y = smooth(t, .15, .5); _hookAt.set(from.x + Math.sin(w) * r, from.y - .5 * (1 - y) + .3 * y * Math.sin(w + 1), from.z + Math.cos(w) * r); drawChain(from, _hookAt, .06); if (Math.floor(w / TURN) !== Math.floor((t0 * t0 * 9 + t0 * 4) / TURN)) sayWind('air', .55 + .5 * t, null, 1.2 + t * .5); return; }
  if (t0 < a) { const g = king.target; k.way = king.heading; if (g) { const f = Math.hypot(g.x - king.x, g.z - king.z) / 27 * (.7 + .12 * knows('flee')); k.way += clamp(angleTo(k.way, Math.atan2(g.x + (g.vx || 0) * f - king.x, g.z + (g.vz || 0) * f - king.z)), -.6, .6); }      // thrown at where you are running to: turn or roll
    k.x = king.x; k.z = king.z; emit('swing', king, false); sayWind('stab', 1.2, null, .8); } const step = t - t0; if (!k.back) k.far += step * 27; else k.far -= step * (k.who ? 13 : 22); if (k.far > 13.5 || t > b) k.back = true;
  const at = V(king.x + Math.sin(k.way) * Math.max(.7, k.far), .55, king.z + Math.cos(k.way) * Math.max(.7, k.far)); if (!k.back) for (const p of players) if (p.local && !safeNow(p) && (ox => Math.abs(ox[0]) < .75 && ox[1] < k.far + .6 && ox[1] > k.far - step * 27 - .6)([(p.x - king.x) * Math.cos(k.way) - (p.z - king.z) * Math.sin(k.way), (p.x - king.x) * Math.sin(k.way) + (p.z - king.z) * Math.cos(k.way)])) { k.who = p; k.back = true; p.hooked = true; act(p, 'hookedPull', { blend: .06 }); p.unhurt = 0; lose(p, 8, true); emit('hooked', p); bleed(at, k.way, 10); if (p === me()) shake(.5); break; }
  if (k.who) { const p = k.who; if (k.far > 1.7 && !p.dead) { p.x = king.x + Math.sin(k.way) * k.far; p.z = king.z + Math.cos(k.way) * k.far; keepInside(p, .36); p.heading = k.way + Math.PI; at.y = 1; } else if (p.hooked) { p.hooked = false; if (!net.guest) { king.t = Math.max(king.t, 2.0); king.target = p; king.chain = 'cleave'; } } }
  if (k.back && k.far < .8) hideChain(); else drawChain(from, at, k.back ? .5 : .12);
}

// ----- What the blades touch. Every machine asks this only about its own player -----
const _a0 = V(0, 0, 0), _b0 = V(0, 0, 0), _pt = V(0, 0, 0);
function bladeHits() {
  const m = king.move && MOVES[king.move], t = king.t; blades.forEach((w, i) => { if (!w.visible || !m?.hits) { king.trace[i] = null; return; } const now = [w.localToWorld(V(0, .1, 0)), w.localToWorld(V(0, SWORD.tip + .04, 0))], was = king.trace[i] || now; king.trace[i] = now;
    m.hits.forEach((h, n) => { if (h.at || t < h.t[0] || t > h.t[1] + .03 || (h.by === 'left' ? i !== 1 : h.by !== 'both' && i !== 0)) return; for (const p of players) if (p.local && king.hitBy[n] && !king.hitBy[n].has(p)) {
      let hit = null; for (let s = 0; s <= 4 && !hit; s++) { _a0.lerpVectors(was[0], now[0], s / 4); _b0.lerpVectors(was[1], now[1], s / 4); for (let j = 0; j <= 8 && !hit; j++) { _pt.lerpVectors(_a0, _b0, j / 8); if (_pt.y < 1.95 && _pt.y > -.2 && Math.hypot(_pt.x - p.x, _pt.z - p.z) < .44) hit = _pt.clone(); } }
      if (hit) land(p, m, h, n, hit);
    } }); });
  if (m?.hits) m.hits.forEach((h, n) => { if (!h.at || t < h.t[0] || t > h.t[1]) return; const [x, z] = [king.x + Math.sin(king.heading) * h.at[1] + Math.cos(king.heading) * h.at[0], king.z + Math.cos(king.heading) * h.at[1] - Math.sin(king.heading) * h.at[0]]; for (const p of players) if (p.local && king.hitBy[n] && !king.hitBy[n].has(p) && Math.hypot(p.x - x, p.z - z) < h.r + .25) land(p, m, h, n, null); });
  for (const p of players) if (p.local && !p.dead) {
    for (const r of rings) if (r.on && !r.hit.has(p) && Math.abs(Math.hypot(p.x - r.x, p.z - r.z) - r.r) < .32) { if (strike(p, { name: 'ring', dmg: 32, tell: 'red', x: r.x, z: r.z, push: 4 }) !== 'missed') r.hit.add(p); }
    for (const c of crescents) if (c.on && !c.hit.has(p)) { const dx = p.x - c.x, dz = p.z - c.z, s = Math.sin(c.way), q = Math.cos(c.way), ahead = dx * s + dz * q, side = dx * q - dz * s; if (Math.abs(ahead) < .5 && Math.abs(side) < 1.75 && strike(p, { name: 'light', dmg: 36, tell: 'red', x: c.x - s, z: c.z - q, push: 6 }) !== 'missed') c.hit.add(p); }
  }
}
function land(p, m, h, n, at) {
  const by = king.hitBy, what = strike(p, { name: king.move, dmg: h.dmg * (1.14 + .05 * (players.length - 1)), tell: h.tell, great: h.great, breaks: h.breaks, x: king.x, z: king.z, at: at || V(p.x, 1.1, p.z), push: h.breaks ? 8 : h.great ? 7 : 5 }); if (what === 'missed') return; by[n].add(p); if (h.great) for (let j = n + 1; j < m.hits.length; j++) if (m.hits[j].quake) by[j].add(p);
  if (what !== 'parried') king.freeze = Math.max(king.freeze, h.great ? .1 : .06); if (what === 'blocked' && h.breaks || what === 'hit' && h.breaks) king.chain = king.chain || (king.move === 'kick' ? 'cleave' : 'sweep');
}

// ----- What is done to him -----
function hitKing(p, m) {
  const d = kingFar(p), way = Math.atan2(king.x - p.x, king.z - p.z); if (!king.awake || king.y > 1 || d > m.reach + king.girth + .1 || Math.abs(angleTo(p.heading, way)) > 1.1) return; p.struck.add('king'); if (king.safe) { sparks(V(king.x - Math.sin(way) * .4, 1.4, king.z - Math.cos(way) * .4), 6); return; }
  const dmg = m.damage * (m.great ? .7 + .6 * (p.power || 0) : 1); p.freeze = m.great ? .13 : m.heavy ? .09 : .055; if (p === me()) { shake(m.great ? .5 : m.heavy ? .3 : .16); kick((Math.random() - .5) * .02, m.heavy ? .03 : .012); }
  if (net.guest) { net.send(['strike', { dmg, heavy: !!m.heavy, x: p.x, z: p.z }]); woundKing(p, dmg, m.heavy); return; } hearStrike(p, { dmg, heavy: !!m.heavy, great: !!m.great, x: p.x, z: p.z, combo: p.combo });
}
function woundKing(p, dmg, heavy) {                    // only how it looks
  const from = Math.atan2(p.x - king.x, p.z - king.z), at = V(king.x + Math.sin(from) * .42, 1.25 + Math.random() * .3, king.z + Math.cos(from) * .42); bleed(at, from, heavy ? 18 : 9, heavy ? 1.2 : .9); sparks(at, heavy ? 10 : 5); jolt(king, from, heavy ? 3.2 : 1.7, (Math.random() - .5) * .6); king.flash = .09; king.freeze = Math.max(king.freeze, heavy ? .09 : .045); impactFrame(at, heavy ? 'heavy' : 'light'); return at;
}
function hearStrike(p, d) {                            // host: an axe has landed
  if (!king.awake || king.safe || net.guest || !p) return; const dmg = clamp(+d.dmg || 0, 0, 90) * (king.stunned ? 1.6 : 1), at = woundKing({ x: +d.x || p.x, z: +d.z || p.z }, dmg, d.heavy); king.hp = Math.max(king.phase < 2 ? king.max * .5 : 0, king.hp - dmg); emit('hit', p, king, dmg, at); poiseLoss(d.great ? 16 : d.heavy ? 9 : 4);
  if (king.hp <= 0) { king.awake = king.solid = false; king.state = 'down'; king.safe = true; quenchLight(); hideChain(); return beginEnding(); }
  if (king.phase < 2 && king.hp <= king.max * .5 && !king.scene) return takeSecondBlade();
  const m = king.move && MOVES[king.move], open = !m || king.move !== 'broken2' && !king.stunned && m.free && king.t > (m.hits?.at(-1)?.t[1] ?? 0) + .12; if (open && !king.scene && kingFar(p) < 3.2 && knows('greed') && (d.combo || 0) >= 3 && Math.random() < .3 + .2 * knows('greed')) { king.target = p; kingDo('backcut', 1.05); }
  else if (!m && knows('spam') && (d.combo || 0) < 2 && Math.random() < .2 * knows('spam')) { kingDo('stepback', 1.2); king.chain = 'lunge'; }
}
function poiseLoss(n) { king.poiseRest = 0; if (king.stunned || king.scene) return; king.poise -= n / (1 + .5 * (players.length - 1)); if (king.poise > 0) return; king.poise = 100; king.chain = null; hideChain(); king.y = 0; kingDo('broken2'); emit('stagger', king); shake(.4); sparks(V(king.x, 1.5, king.z), 24, true); }
function hearParry(p) {                                // host: somebody turned his blade aside
  if (!king.awake || net.guest || !king.move) return; const m = MOVES[king.move]; king.freeze = Math.max(king.freeze, .11); if (p) jolt(king, Math.atan2(p.x - king.x, p.z - king.z), 2.4, .5); const was = king.move; poiseLoss(24); if (king.move !== was) return;
  const more = m.hits && m.hits.some(h => !h.quake && h.t[0] > king.t + .1); if (!more) { king.chain = null; kingDo('parried'); }
}

// ----- Half dead: he goes to the dead knight, and takes the blade out of him -----
const TAKE = { blow: .35, kneel: 1.0, touch: 3.5, out: 4.5, up: 5.3, end: 6.6 };
{
  const F = [-.2, -.24, .16, .2], reachDown = { r: [-.24, .0, .34], b: [-.05, -1, .12], e: [1, 0, 0], t: [.42, .06, 0], y: -.44, h: [0, 0], f: [-.16, -.36, .2, .24], lw: 1, l: [.05, -.1, .44], lb: [0, -1, 0], le: [1, 0, 0], hd: [.3, 0, 0] };
  kingMove('take', [[0, KREADY], [.7, { ...reachDown, l: [.2, .1, .3], t: [.3, .1, 0], y: -.2 }], [1.3, reachDown], [2.6, { ...reachDown, t: [.48, .06, 0], hd: [.42, 0, 0] }], [3.1, { ...reachDown, l: [.1, .3, .42], t: [.3, .1, 0], hd: [.1, 0, 0] }], [3.5, { ...reachDown, l: [.09, .41, .5], t: [.26, 0, 0], y: -.4, hd: [-.1, 0, 0] }], [3.8, { ...reachDown, l: [.09, .41, .5], t: [.34, 0, 0], y: -.42, hd: [-.05, 0, 0] }],
    [4.5, { ...reachDown, l: [.16, .5, .4], t: [-.02, .1, 0], y: -.16, f: F, hd: [-.2, 0, 0] }], [4.95, { ...SCORN, l: [.26, .76, .2], lb: [.1, .97, .2], le: [0, -.2, 1], r: [-.44, .06, .1], b: [-.6, -.6, .3], t: [-.22, .2, 0], y: .02, hd: [-.4, 0, 0] }], [5.24, { ...SCORN, l: [.2, .74, .22], lb: [-.5, .86, .1], le: [-.86, -.5, 0], r: [-.2, .7, .34], b: [.5, .86, .1], e: [.86, -.5, 0], t: [-.12, 0, 0], y: -.1, hd: [-.2, 0, 0] }], [5.33, { ...SCORN, l: [.18, .7, .22], lb: [-.5, .86, .1], le: [-.86, -.5, 0], r: [-.18, .66, .34], b: [.5, .86, .1], e: [.86, -.5, 0], t: [.1, 0, 0], y: -.2, hd: [0, 0, 0] }], [5.45, { ...SCORN, r: [-.54, .14, .02], b: [-.92, -.3, .1], l: [.54, .14, .02], lb: [.92, -.3, .1], t: [-.4, 0, 0], y: .03, f: [-.26, -.16, .26, .16], hd: [-.5, 0, 0] }], [6.05, { ...SCORN, r: [-.54, .1, .04], l: [.54, .1, .04], t: [-.34, 0, 0], f: [-.26, -.16, .26, .16], hd: [-.4, 0, 0] }], [6.42, XGUARD], [6.9, KREADY]], { free: 6.6, scene: true });
}
function takeSecondBlade() {
  king.scene = 'walk'; king.safe = true; king.chain = null; hideChain(); quenchLight(); king.move = null; king.air = false; king.y = 0; king.clock = 0; emit('wave', V(king.x, 0, king.z)); shake(.8); dust(king.x, king.z, 40, 1); pushAway(9); kingDo('parried');
}
function pushAway(force) { emit('gust'); for (const p of players) if (p.local && !p.dead) { const w = kingWay(p), k = force * smooth(9 - kingFar(p), 0, 5); p.kx += Math.sin(w) * k; p.kz += Math.cos(w) * k; if (k > 2 && !safeNow(p)) act(p, 'blocked', { blend: .08 }); p.mercy = 1; } }
const bladeSpot = () => ({ x: PLACE.blade.x - .5 * KING_SIZE, z: PLACE.blade.z + .12 * KING_SIZE });
function secondBladeScene(dt) {
  const s = bladeSpot(), dx = s.x - king.x, dz = s.z - king.z, d = Math.hypot(dx, dz); king.look = { x: PLACE.blade.x, y: 1, z: PLACE.blade.z };
  if (king.scene === 'walk') {
    if (king.move) return; const w = Math.atan2(dx, dz), v = d > 3 ? 4.4 : clamp(d * 1.6, .6, 2.4); king.heading += clamp(angleTo(king.heading, d > .8 ? w : R), -dt * 4.5, dt * 4.5); king.vx += (Math.sin(w) * v - king.vx) * (1 - Math.exp(-dt * 6)); king.vz += (Math.cos(w) * v - king.vz) * (1 - Math.exp(-dt * 6)); if (d > .08) { king.x += king.vx * dt; king.z += king.vz * dt; } kingWalks(dt);
    if (d <= .12) { king.vx = king.vz = king.speed = 0; king.run = 0; if (Math.abs(angleTo(king.heading, R)) < .06) { king.x = s.x; king.z = s.z; king.heading = R; king.scene = 'take'; kingDo('take'); emit('phase', 2); filmBlade(); } } return;
  }
  if (king.scene === 'take' && !king.move) { king.scene = null; king.safe = false; king.cool = .5; king.chain = Math.random() < .5 ? 'scissor' : 'whirl'; }
}
function takeShown(t0, t) {                            // what happens at which moment; also on a friend's machine
  const passed = at => t0 < at && t >= at; if (passed(.1) && !net.guest) { emit('say', 'phase'); king.mood = 'sorrow'; }
  if (passed(TAKE.touch)) { bladeProp.visible = false; king.u.sword2.visible = king.twin = true; king.twinTake = 0; king.phase = 2; king.mood = 'fury'; emit('taken'); shake(.5); burst(boneAt(king.u.arms[1].wrist, 0, -.1, 0), 0xffe9a0, 40, 4, { stretch: 1 }); if (!net.guest) { emit('say', 'taken'); } }
  if (t > TAKE.touch && t < TAKE.up) { const k = smooth(t, TAKE.touch, TAKE.touch + 1.2); glowTo(1, k * (1.7 + 1.6 * Math.sin(k * Math.PI))); king.u.sword2.localToWorld(_v.set(0, SWORD.tip * k, 0)); if (Math.random() < .8) fling(_v, _w.set((Math.random() - .5) * 1.2, .8, (Math.random() - .5) * 1.2), 0xffd873, { life: .5, size: .03, fall: 1 }); }
  if (passed(TAKE.up + .15)) { shake(.7); emit('blow', V(king.x, 0, king.z), .8); dust(king.x, king.z, 30, .8); groundBreak(king.x, king.z, 1.5); flare(king, 9, 4); sayWind('heavy', 1.5); sayWind('turn', 1, null, .9, .05); pushAway(7); }
}
function filmBlade() {                                 // a short scene: his face, the hand on the grip, the light
  if (me()?.dead) return; let t = 0; film.on = true; const p = V(0, 0, 0), l = V(0, 0, 0), b = PLACE.blade, cut2 = (a, c, d, e, k) => { p.set(...a).lerp(_v.set(...c), k); l.set(...d).lerp(_w.set(...e), k); };
  film.shot = dt => { t += dt; const k = king.t; if (king.move !== 'take' || k > 6.3) { film.on = false; film.shot = null; view.snap = true; return; }
    if (k < 2.9) cut2([b.x + 1.9, .95, b.z + 1.8], [b.x + 1.5, 1.15, b.z + 1.35], [b.x - .4, 1.15, b.z], [b.x - .3, 1.3, b.z], smooth(k, 0, 2.9)); else if (k < 4.15) cut2([b.x + .75, 1.45, b.z + .95], [b.x + .7, 1.3, b.z + .85], [b.x, 1.05, b.z], [b.x - .05, 1.15, b.z], smooth(k, 2.9, 4.1)); else cut2([b.x + 2.2, .7, b.z + 2.1], [b.x + 3, .55, b.z + 2.6], [b.x - .4, 1.7, b.z], [b.x - .5, 2.3, b.z], smooth(k, 4.15, 5.8));
    camera.position.copy(p); camera.lookAt(l); cam.fov = 40; };
}

// ----- Every frame -----
everyFrame(30, dt => {
  if (still() || game.stage === 'town') return; const k = king, t0 = k.t, fighting = game.stage === 'fight' && k.state === 'fight';
  if (net.guest) followKing(dt); if (k.freeze <= 0 && fighting) {
    if (k.move) { runMove(dt); if (MOVES[k.move]?.scene) takeShown(t0, k.t); } else if (!net.guest) {
      if (k.scene) secondBladeScene(dt); else if (k.chain) { const c = k.chain; k.chain = null; kingDo(c); } else if (alive().length) think(dt); }
    if (!net.guest) { k.poiseRest += dt; if (k.poiseRest > 4) k.poise = Math.min(100, k.poise + dt * 7); if ((!k.air || k.hopping) && !k.scene) keepInside(k, .55); }
  } else if (game.stage === 'down' && k.state === 'fight') { if (k.move) runMove(dt); else { k.speed *= .94; k.vx = k.vz = 0; k.look = null; } }
  if (fighting) { heat.k += ((k.phase > 1 ? 1 : .35) - heat.k) * Math.min(1, dt * .8); const m = k.move && MOVES[k.move]; if (!k.scene) k.mood = k.stunned ? 'spent' : m?.hits && k.t > m.hits[0].t[0] - .4 ? 'strain' : k.phase > 1 ? 'fury' : 'hate'; k.breath = k.phase > 1 ? 1.8 : 1.2; }
  k.warp = k.move === 'twin' && k.other ? spreadBlades : null; if (!k.posed) animate(k, dt, game.time); k.flash = Math.max(0, (k.flash || 0) - dt); k.u.body.material.userData.uFlash.value = k.flash > 0 ? .55 : 0;
  const frozen = k.freeze > 0; cutAir(k, frozen ? 0 : dt); if (fighting && !frozen) bladeHits();
});
function spreadBlades(a, P) { const o = king.other, me2 = king.target; if (!o || !me2) return; const mid = angleTo(kingWay(me2), kingWay(o)) / 2; if (!net.guest && king.t < 1) king.heading += clamp(angleTo(king.heading, kingWay(me2) + mid), -.06, .06); const w = clamp(Math.abs(mid), .15, 1.5) - (king.t < .97 ? .3 : .42); for (const [i, s] of [[AT.b, -1], [AT.lb, 1]]) { const x = P[i], z = P[i + 2], c = Math.cos(w * s), q = Math.sin(w * s); P[i] = x * c + z * q; P[i + 2] = z * c - x * q; } }
