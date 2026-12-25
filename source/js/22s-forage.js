// ---------- Food for the taking: apples in the orchards, berries on the brambles ----------
// Each player's own. A tree or a bush that has been picked is bare for a few minutes.
const forage = { picked: new Map(), at: null, kind: '', look: 0, x: 1e9, z: 0 }, REGROW = 240;
for (const t of ACRES.orchard) orchards.push([t.x, t.z]);      // the farms' own trees
function forageNear() {                                // looked up again only after a step or two
  if (mine.house || mine.cave || mine.y > .5 || mine.swim || mine.ride || doomsday.ruined || mine.x < 180 || hideGame.phase) return null; const F = forage;
  if (Math.abs(F.x - mine.x) + Math.abs(F.z - mine.z) > .3 || wind.value > F.look) {
    F.x = mine.x; F.z = mine.z; F.look = wind.value + 1; F.at = null; let least = 2.3;
    for (const [kind, list, reach] of [['apple', orchards, 2.3], ['berries', brambles, 1.7]]) for (const t of list) { const d = Math.hypot(t[0] - mine.x, t[1] - mine.z); if (d < reach && d < least && !(F.picked.get(t) > wind.value)) { least = d; F.at = t; F.kind = kind; } }
  }
  return F.at;
}
USES.push([() => forageNear() ? forage.kind === 'apple' ? 'Pick an apple' : 'Eat the berries' : '', () => {
  const t = forageNear(); if (!t || mine.move || mine.down > 0 || bow.t >= 0 || bow.skin) return; const apple = forage.kind === 'apple'; if (apple && bag.apple > 9) return tell('You cannot carry more apples');
  mine.speed = 0; mine.heading = heading = Math.atan2(t[0] - mine.x, t[1] - mine.z);
  if (apple) { bag.apple++; keepBag(); mine.act = { name: 'pluck', length: 1.2, t: 0 }; peal('cloth', .3, 1.4); tell('A ripe apple. You carry ' + bag.apple + (touching ? '. Tap the bread to eat' : '. Press U to eat')); }
  else { if (hunger.on) { if (mine.food > 97) return tell('You are not hungry'); mine.food = Math.min(100, mine.food + 8); save('food', Math.round(mine.food)); } mine.act = { name: 'eat', length: 1.2, t: 0 }; hunger.bite = 1; peal('cloth', .25, 1.7); tell('Sweet blackberries'); }
  const picked = (t.taken || 0) + 1; t.taken = picked; if (picked >= (apple ? 3 : 2)) { t.taken = 0; forage.picked.set(t, wind.value + REGROW); }
  forage.at = null; forage.look = 0; showFood();
}]);
