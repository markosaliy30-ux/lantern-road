// ---------- Hunger, food and the market ----------
// Each player's own, on their own screen: mine.food goes from 100 down to 0. Bread, apples and pies come from the stallholders,
// who also buy meat. Nobody dies of hunger: with nothing left you no longer heal, and your health sinks to a fifth.
const FOODS = { bread: [45, 4, 'bread'], apple: [18, 2, 'an apple'], pie: [80, 9, 'a pie'] }, MEAT_PRICE = 4, FASTED = 100 / (14 * 60);      // what it fills, crowns, name; lost in a second
const hunger = { on: SAVE.hunger !== 0, kept: 0, warned: false, drawn: '', bite: 0 };
mine.food = clamp(Number.isFinite(SAVE.food) ? SAVE.food : 100, 0, 100); if (!SAVE.firstBread) { save('firstBread', 1); bag.bread++; keepBag(); }
const fasting = () => hunger.on && !menu && !hideGame.phase && !vision.on && !nukeShow.film && !doomsday.on;      // is time running for the stomach?
const starving = () => hunger.on && mine.food <= 0 && !hideGame.phase && !doomsday.on;
const foodCount = () => bag.bread + bag.apple + bag.pie;
const showHunger = () => setRow('hunger', hunger.on ? 'On' : 'Off'); $('hunger').onclick = () => { hunger.on = !hunger.on; save('hunger', hunger.on ? 1 : 0); showHunger(); showFood(); }; showHunger();
ACTS.eat = (u, w, t) => { const chew = Math.sin(t * 13); arm0(u, -.03, .6 + chew * .012, .2, w, .9); u.head.rotation.x += (.08 + chew * .035) * w; u.torso.rotation.x += .03 * w; };
function eatSome() {
  if (menu || desk || seat || mine.down > 0) return; if (!hunger.on) return tell('Hunger is off in the settings'); if (mine.swim || mine.dive || bowDraws() || mine.move || mine.act?.name === 'eat') return;
  if (!foodCount()) return tell(bag.meat ? 'Raw meat is no meal. Sell it at a market stall and buy bread' : 'You have nothing to eat. A market stall sells bread');
  const gap = 100 - mine.food; if (gap < 3) return tell('You are not hungry');
  const has = Object.keys(FOODS).filter(k => bag[k] > 0).sort((a, b) => FOODS[a][0] - FOODS[b][0]), k = has.filter(k => FOODS[k][0] <= gap + 6).pop() || has[0];      // the most filling that is not wasted
  bag[k]--; keepBag(); mine.food = Math.min(100, mine.food + FOODS[k][0]); save('food', Math.round(mine.food)); hunger.warned = mine.food < 25; mine.act = { name: 'eat', length: 1.6, t: 0 }; hunger.bite = 1.2; peal('cloth', .25, 1.7); peal('step', .16, 1.5, .45); peal('step', .13, 1.6, .85);
  tell('You eat ' + FOODS[k][2] + (foodCount() ? '' : '. That was the last of your food')); showFood();
}
function showFood() {
  const el = $('food'), n = foodCount(), level = Math.round(mine.food), low = mine.food < 25; show2(el, 'hidden', !hunger.on || !!hideGame.phase || doomsday.on);
  const key = level + ' ' + n + ' ' + low; if (key === hunger.drawn) return; hunger.drawn = key; el.lastElementChild.firstElementChild.style.width = level + '%'; el.children[1].textContent = n; el.classList.toggle('low', low); el.setAttribute('aria-label', 'Hunger: ' + level + ' percent full. Food carried: ' + n + '. Press to eat');
}
$('food').onclick = eatSome; $('food').firstElementChild.after(document.createElement('b')); showFood();
EACH.push(dt => {
  if (hunger.bite > 0) hunger.bite -= dt;
  if (fasting() && !(mine.down > 0)) {
    mine.food = Math.max(0, mine.food - FASTED * (mine.speed > 3 ? 1.2 : 1) * dt);
    if (mine.food < 25 && !hunger.warned) { hunger.warned = true; tell(foodCount() ? touching ? 'You are hungry. Tap the bread to eat' : 'You are hungry. Press U to eat' : 'You are hungry. Hunt deer, sell the meat at a market stall and buy bread'); }
    if (mine.food <= 0) {
      if (!hunger.empty) { hunger.empty = true; tell('You are starving. Eat something soon'); }
      if (mine.hp > mine.max * .2 && !mine.safe) { mine.hp = Math.max(mine.max * .2, mine.hp - dt * .5); const s = sound.seen.get(mine); if (s) s.hp = Math.min(s.hp, mine.hp); }      // not a blow: no cry
    } else if (mine.food > 5) hunger.empty = false;
    if ((hunger.kept += dt) > 10) { hunger.kept = 0; save('food', Math.round(mine.food)); }
  }
  showFood();
});
POSES.push(a => {                                      // a piece of bread in the hand while eating
  const u = a.model.userData, on = a.act?.name === 'eat'; if (!on && !u.morsel) return;
  if (!u.morsel) { u.morsel = prop([dress(oval(.055, .04, .045), 0xc98a42), dress(oval(.03, .034, .04).translate(.03, .008, 0), 0xf0dcae)]); u.morsel.position.set(0, -.075, .05); u.arms[0].wrist.add(u.morsel); }
  u.morsel.visible = on && a.act.t < 1.35; if (on) u.morsel.scale.setScalar(a.act.t < .5 ? 1 : a.act.t < .95 ? .75 : .5);
});

// ----- The market -----
// Bakers, butchers and innkeepers (n.role) trade wherever they are at work, also in their own house; stallholders at their stall. sells: what they have; buys: do they take meat?
const ROLETRADE = { baker: { title: 'Bakery', small: 'Fresh from the oven', sells: ['bread', 'pie'], hello: ['Fresh bread! What will it be?', 'Pies are just out. Careful, hot.'] }, butcher: { title: 'Butcher', small: 'Meat bought, pies sold', sells: ['pie'], buys: true, hello: ['Got something for my hooks?', 'I buy venison. I sell pies.'] }, innkeeper: { title: 'The inn', small: 'Food for the road', sells: ['bread', 'pie'], buys: true, hello: ['Sit down, sit down. Hungry?', 'What will it be, traveller?'] } };
const STALL = { title: 'Market stall', small: 'Meat bought, food sold', sells: ['bread', 'apple', 'pie'], buys: true };
const sellers = npcs.filter(n => n.stops?.some(s => s[0] === 'sell') || ROLETRADE[n.role]).map(n => ({ n, at: ROLETRADE[n.role] ? null : n.stops.find(s => s[0] === 'sell'), role: ROLETRADE[n.role] || STALL }));      // hook: folk
const minds = s => s.at ? atStall(s) : !!s.n.task && atStall({ n: s.n, at: [0, s.n.x, s.n.z] });
const atStall = ({ n, at }) => !n.dead && !n.gone && !n.inside && !(n.down > 0) && !n.angry && !(n.scared > 0) && !(n.robbed) && Math.hypot(n.x - at[1], n.z - at[2]) < 2;      // at the stall, alive and at ease
const sellerNear = () => mine.cave || mine.y > .5 || robbery.victim ? null : sellers.find(s => (s.n.house || null) === (mine.house || null) && Math.hypot(s.n.x - mine.x, s.n.z - mine.z) < 3.6 && minds(s)) || null;
const SAYS = { meat: ['Fine venison. Here you are.', 'Fresh from the wood? I will take it.', 'That will be gone by noon.'], bread: ['Baked this morning.', 'Still warm. Mind your fingers.'], apple: ['The sweetest in the shire.', 'Good and crisp, these.'], pie: ['Best pie on the road.', 'Eat it while it is hot.'], hello: ['What will it be?', 'Bread, apples, pies! Come and look.', 'I buy meat too, if it is fresh.'] };
const saysTo = (n, what, own2) => { const l = own2 || SAYS[what]; n.talk = 0; mutter(n, l[Math.floor(Math.random() * l.length)]); n.stare = Math.max(n.stare || 0, 3); };
const some = (n, one, many) => n + ' ' + (n === 1 ? one : many);
function openTrade() {
  const s = sellerNear(); if (!s) return; const n = s.n, R = s.role; saysTo(n, 'hello', R.hello); mine.heading = heading = Math.atan2(n.x - mine.x, n.z - mine.z);
  const sell = k => { k = Math.min(k, bag.meat); if (k < 1) return; bag.meat -= k; earn(k * MEAT_PRICE); did('sold', mine, k); saysTo(n, 'meat'); showFood(); }, buy = k => ({ text: 'Buy ' + (k === 'bread' ? 'a loaf of bread' : k === 'pie' ? 'a meat pie' : FOODS[k][2]), value: FOODS[k][1] + ' crowns', off: bag.coins < FOODS[k][1], go() { if (!spend(FOODS[k][1])) return; bag[k]++; keepBag(); did('bought'); saysTo(n, k); showFood(); } });
  openDesk(R.title, R.small, () => [
    'You have ' + some(bag.coins, 'crown', 'crowns') + ', ' + some(bag.meat, 'piece of meat', 'pieces of meat') + ', ' + bag.bread + ' bread, ' + some(bag.apple, 'apple', 'apples') + ' and ' + some(bag.pie, 'pie', 'pies') + '.',
    ...(!R.buys ? [] : [{ text: 'Sell one piece of meat', value: MEAT_PRICE + ' crowns', off: !bag.meat, go: () => sell(1) }]), ...(R.buys && bag.meat > 1 ? [{ text: 'Sell all ' + bag.meat + ' pieces', value: bag.meat * MEAT_PRICE + ' crowns', go: () => sell(bag.meat) }] : []), ...(s.at && R.buys ? gemRows(n) : []), ...R.sells.map(buy),
    ...(bag.meat ? [] : ['Deer in the woods give good meat.'])], () => { if (!s.at && !net.guest) n.stare = Math.max(n.stare, .5); return (s.at ? minds(s) : atStall({ n, at: [0, n.x, n.z] })) && Math.hypot(n.x - mine.x, n.z - mine.z) < 4.6; });
}
USES.push([() => sellerNear() ? 'Trade' : '', openTrade]);
