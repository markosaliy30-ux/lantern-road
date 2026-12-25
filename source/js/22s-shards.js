// ---------- Emeralds to break off and sell ----------
// Twelve small crystals in the Emerald Cave give one piece each. A broken one is whole again after a day. You carry three at most;
// the stallholders in town buy them. With friends the host settles who was first, and everybody sees the stump.
const GEM_PRICE = 20, GEM_MOST = 3, gemPick = { i: -1, t: 0 };
const shardStates = SHARDS.map(() => 0);               // seconds until it is whole again
const shardNear = () => { if (!gemHere(mine) || !gem.built || mine.y > .3 || mine.swim || mine.down > 0 || gemPick.i >= 0) return -1; let best = -1, least = 1.75; gem.shards.forEach((s, i) => { const d = Math.hypot(s.x - mine.x, s.z - mine.z); if (!(shardStates[i] > 0) && d < least && Math.abs(s.y - mine.base) < 1.5) { least = d; best = i; } }); return best; };
USES.push([() => shardNear() >= 0 ? 'Break off an emerald' : '', () => {
  const i = shardNear(); if (i < 0 || busy(mine)) return; if (bag.emerald >= GEM_MOST) return tell('Three is all you can carry. Sell them at a market stall');
  const s = gem.shards[i]; gemPick.i = i; gemPick.t = 0; gemPick.asked = false; mine.speed = 0; mine.heading = heading = Math.atan2(s.x - mine.x, s.z - mine.z); mine.act = { name: 'gather', length: 1.7, t: 0 };
}]);
function crackShard(i) { shardStates[i] = DAY; const s = gem.built && gem.shards[i]; if (!s) return; if (gemHere(mine)) { burst(V(s.x, s.y + .4, s.z), 0x7dffb4, 16, 1.6); peal('ring', nearness(s.x, s.z) * .09, 2.7); } }
function takeShard() { bag.emerald = Math.min(GEM_MOST, bag.emerald + 1); keepBag(); did('emerald'); play('ring', .12, 1.5); tell(SAVE.toldGem ? 'You carry ' + some(bag.emerald, 'emerald', 'emeralds') : 'An emerald! A market stall will give you ' + GEM_PRICE + ' crowns for it'); save('toldGem', 1); }
function giveShard(i, a) { crackShard(i); toAll({ k: 'shard', i, w: a.id || 0 }); if (a === mine) takeShard(); }
fromGuest.shard = (a, m) => { const p = Number.isInteger(m.i) && SHARDS[m.i]; if (!p || !a.cave) return; if (shardStates[m.i] > 0) return send(net.conns.get(a.id), { k: 'shard', i: m.i, w: -1 }); if (Math.hypot(a.x - p[0], a.z - p[1]) < 5) giveShard(m.i, a); };
fromHost.shard = m => { if (!Number.isInteger(m.i) || !SHARDS[m.i]) return; const mineToo = m.w === net.id && gemPick.asked; if (!(shardStates[m.i] > 0)) crackShard(m.i); if (mineToo) { gemPick.asked = false; takeShard(); } else if (m.w === -1 && gemPick.asked) { gemPick.asked = false; tell('Somebody was here before you'); } };
EACH.push(dt => {
  if (gemPick.i >= 0) { gemPick.t += dt; if (gemPick.t > .95 && !gemPick.done) { gemPick.done = true; if (!(mine.down > 0) && !(shardStates[gemPick.i] > 0)) { if (net.guest) { gemPick.asked = true; toHost({ k: 'shard', i: gemPick.i }); } else giveShard(gemPick.i, mine); } } if (gemPick.t > 1.6) { gemPick.i = -1; gemPick.done = false; } }
  for (let i = 0; i < shardStates.length; i++) { if (shardStates[i] > 0) shardStates[i] -= dt; const s = gem.built && gem.shards[i], broken = shardStates[i] > 0; if (s && !!s.gone !== broken) { s.gone = broken; const m = s.whole.clone(); if (broken) m.scale(V(1, .22, 1)); s.mesh.setMatrixAt(s.at, m); s.mesh.instanceMatrix.needsUpdate = true; } }
});
// What the market says about them: rows for the trade sheet in 22p-hunger.js.
const gemRows = n => bag.emerald ? [{ text: bag.emerald > 1 ? 'Sell ' + bag.emerald + ' emeralds' : 'Sell an emerald', value: bag.emerald * GEM_PRICE + ' crowns', go() { const k = bag.emerald; if (!k) return; bag.emerald = 0; earn(k * GEM_PRICE); did('soldgem', mine, k); n.talk = 0; mutter(n, ['By the saints, look at that green!', 'Where did you find this? No, do not tell me.', 'I have never held one before.'][Math.floor(Math.random() * 3)]); } }] : [];
