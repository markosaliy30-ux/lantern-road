// ---------- The Barbour: the barber-surgeon's shop ----------
// Sit in his chair to change how you look. The camera comes round to face you and he snips while you choose.
const SHOP = HOUSES.find(h => KINDS[h.id] === 'barber'), CHAIR = [-.55, -.6];
const barber = npcs.find(n => n.barber);
TASKS.chair = { free: true, pose(a, u, t, w, feet) {
  u.hips.position.y += (.6 - u.hips.position.y) * w; u.hips.position.z -= .05 * w; u.torso.rotation.x -= .03 * w; u.head.rotation.y += Math.sin(t * .6) * .07 * w;
  feet.forEach((f, i) => { f[0] += ((i ? .13 : -.13) - f[0]) * w; f[1] = ANKLE; f[2] += (.4 - f[2]) * w; f[3] = 0; });
  both(u, .3, .06, .24, w); grip(u.arms[0], -1, null, .5); grip(u.arms[1], 1, null, .5);
} };
const atChair = () => { if (hero.house !== SHOP || hero.storey === 'upper') return false; const [x, z] = toWorld(SHOP, ...CHAIR); return Math.hypot(hero.x - x, hero.z - z) < 1.5; };
let hoodBack = false;
function sitDown() {
  if (busy(hero)) return;
  const [x, z] = toWorld(SHOP, ...CHAIR); keys.clear(); holdGuard = false; dropStick();
  seat = { x, z, heading: SHOP.turn, near: 1, dist: 1.05 }; Object.assign(hero, { drawn: false, act: null, speed: 0, task: { name: 'chair' }, taskFor: 0, guard: false });
  document.body.classList.add('seated'); drawBarber(); $('barber').hidden = false; if (barber && !barber.dead && !barber.inside) { feel(barber, 'glad', 20); if (!net.guest) say(barber, 'greet', true); }
}
function holdSeat() { if (seat.throne) return holdThrone();      // hook: boss
  hero.x = seat.x; hero.z = seat.z; hero.heading = heading = seat.heading; hero.speed = 0; hero.base = SILL; hero.y = hero.vy = hero.kx = hero.kz = 0; hero.wasIn = null; hero.house = SHOP; hero.storey = 'lower'; }
function standUp() {
  if (!seat) return; if (seat.throne) return leaveThrone();      // hook: boss
  seat = null; hero.task = null; [hero.x, hero.z] = toWorld(SHOP, CHAIR[0], CHAIR[1] + .78); hero.wasIn = null; yaw = SHOP.turn; hoodBack = false; tailor(); shareLook();
  document.body.classList.remove('seated'); $('barber').hidden = true;
}
function shareLook() { save('look', LOOK); drawPosters(); tellLook(); }
function seatView(look, dt) {                         // look is where the camera points; both are changed here
  if (seat.throne) return throneView(look);            // hook: boss
  posture(dt); seat.dist += ((seat.near ? 1.02 : 2.12) - seat.dist) * Math.min(1, dt * 5);
  const d = seat.dist, side = d * Math.tan(camera.fov * Math.PI / 360) * camera.aspect * ($('barber').offsetWidth + 14) / innerWidth, y = SILL + (d < 1.5 ? 1.27 : 1.27 - (d - 1.02) * .26), z = CHAIR[1] + .72 * seat.stood;
  const [ex, ez] = toWorld(SHOP, CHAIR[0] + side + .12, z + d + .12), [tx, tz] = toWorld(SHOP, CHAIR[0] + side, z);
  camera.position.set(ex, y + .1, ez); look.set(tx, y, tz);
}
// What can be chosen, by page. Each row is a list from CHOICES (18-player.js) and its words, in the same order; a row without words shows colours.
const TABS = {
  looks: ['Looks'],
  hair: ['Hair', ['cut', 'Cut', ['Short', 'Long', 'Braided', 'Shaved', 'Curls', 'Tousled', 'Bowl cut', 'Monk\'s ring', 'Shaved sides', 'Top knot', 'Bun', 'Two braids', 'Long waves', 'Shoulder length', 'High tail', 'Thick locks']], ['hair', 'Colour'],
    ['beard', 'Beard', ['Trimmed', 'None', 'Full', 'Stubble', 'Moustache', 'Curled moustache', 'Goatee', 'Side whiskers', 'Forked', 'Braided', 'Long']], ['brows', 'Brows', ['Plain', 'Heavy', 'Thin', 'Fierce', 'One raised', 'None']]],
  face: ['Face', ['face', 'Face', ['Strong', 'Soft', 'Old', 'Broad', 'Gaunt', 'Young', 'Big nose']], ['skin', 'Skin'], ['eyes', 'Eyes'], ['mark', 'Marks', ['None', 'Scar', 'Claw marks', 'Eyepatch', 'War paint', 'Paint stripes', 'Half painted', 'Freckles', 'Tattoo', 'Runes', 'Soot', 'Skull paint']], ['trim', 'Paint']],
  head: ['Head', ['head', 'Head', ['Hood up', 'Hood down', 'Cap', 'Straw hat', 'Bare', 'Circlet', 'Crown', 'Flowers', 'Headscarf', 'Feathered hat', 'Wide hat', 'Fur hat', 'Pointed hat', 'Linen coif', 'Deep cowl', 'Wolf\'s head', 'Jester\'s cap', 'Horned helm', 'Great helm']], ['cloak', 'Colour'], ['trim', 'Trim']],
  clothes: ['Clothes', ['outfit', 'Dress', ['Wanderer', 'Man-at-arms', 'Noble', 'Monk', 'Hunter', 'Gown', 'Black knight', 'Smith', 'Furs', 'Waistcoat', 'Scholar', 'Crusader']], ['coat', 'Cloth'], ['pattern', 'Pattern', ['Plain', 'Bordered', 'Striped', 'Halved', 'Quartered', 'Checked', 'Diamonds', 'Banded']], ['trim', 'Trim'], ['hose', 'Hose'],
    ['belt', 'Belt', ['Its own', 'Sash', 'Wide', 'Rope']], ['hands', 'Hands', ['Its own', 'Bare', 'Gloves', 'Gauntlets', 'Wrappings']], ['build', 'Build', ['Usual', 'Slim', 'Broad', 'Stout']]],
  cloak: ['Cloak', ['cape', 'Cloak', ['Its own', 'None', 'Short', 'Long', 'Half', 'Fur collar', 'Tattered']], ['cloak', 'Colour'], ['trim', 'Trim']]
};
// Ready-made looks. Colours are given by their number; face, skin, eyes and build stay your own.
const READYMADE = [
  ['Wanderer', {}], ['Townsguard', { outfit: 'guard' }], ['Young lord', { outfit: 'noble', head: 'feather', cut: 'shoulder', beard: 'goatee', coat: 3, cloak: 1, trim: 1, hose: 7, cape: 'half' }], ['Friar', { outfit: 'monk', head: 'down', cut: 'tonsure', beard: 0, coat: 15, cloak: 15, hose: 0 }],
  ['Forester', { outfit: 'hunter', head: 'up', coat: 2, cloak: 4, hose: 0, cape: 'short' }], ['Lady of the manor', { outfit: 'gown', head: 'circlet', cut: 'waves', beard: 0, coat: 14, trim: 1, cloak: 9 }], ['Black knight', { outfit: 'knight', head: 'up', cloak: 10, coat: 18, hose: 6, trim: 4 }],
  ['Blacksmith', { outfit: 'smith', head: 'bandana', cut: 'bald', beard: 2, coat: 9, cloak: 1, mark: 'soot', belt: 'wide', hands: 'gloves' }], ['Northman', { outfit: 'furs', head: 'horned', cut: 'braids', beard: 'braided', hair: 10, coat: 15, cape: 'fur', cloak: 7, mark: 'stripes', brows: 'thick', trim: 5 }], ['Jester', { head: 'jester', pattern: 'diamonds', coat: 8, cloak: 11, trim: 1, hose: 9, beard: 0, cape: 'none', brows: 'raised' }],
  ['Old scholar', { outfit: 'scholar', head: 'pointed', cut: 'long', beard: 'long', hair: 8, coat: 3, cloak: 2, trim: 1, brows: 'thick' }], ['Outlaw', { outfit: 'hunter', head: 'cowl', mark: 'patch', beard: 'stubble', coat: 6, cloak: 6, cape: 'torn', hands: 'gloves', hose: 1 }], ['Crusader', { outfit: 'surcoat', head: 'helm', coat: 9, trim: 4, cape: 'long', cloak: 9 }], ['Monarch', { outfit: 'noble', head: 'crown', cape: 'fur', coat: 4, cloak: 1, trim: 1, beard: 2 }], ['Wolf hunter', { outfit: 'furs', head: 'wolf', mark: 'claws', coat: 6, cloak: 7, beard: 'forked', cape: 'none' }], ['May queen', { outfit: 'gown', head: 'garland', cut: 'curls', beard: 0, coat: 16, trim: 6, mark: 'freckles', cloak: 4 }]
];
const YOURS = ['face', 'skin', 'eyes', 'build', 'hair'];
const lookOf = o => cleanLook(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' && k !== 'beard' ? v : Math.max(0, CHOICES[k].indexOf(v))])));
function anyLook() {                                   // something different each time, but mostly somebody you could meet
  const r = Math.random, any = (k, n = CHOICES[k].length) => Math.floor(r() * n), or0 = (k, chance) => r() < chance ? any(k) : 0, o = {}; for (const k in CHOICES) o[k] = any(k);
  if (r() < .92) o.skin = Math.floor(r() * 13); if (r() < .8) o.hair = Math.floor(r() * 13); if (r() < .85) o.eyes = Math.floor(r() * 8);
  Object.assign(o, { mark: or0('mark', .4), brows: or0('brows', .5), build: or0('build', .5), pattern: or0('pattern', .5), trim: or0('trim', .7), belt: or0('belt', .35), hands: or0('hands', .35), cape: or0('cape', .6) }); if (CHOICES.outfit[o.outfit] === 'gown' && r() < .7) o.beard = CHOICES.beard.indexOf(0);
  return cleanLook(o);
}
const chair = { undo: [], came: null, turn: 0, at: 0 };
function preview() {                                   // while he works on your hair the hat is off, and a closed helm is off while he sees to your face
  const head = pick(LOOK, 'head'), wear = pick(LOOK, 'outfit'), hoods = wear === 'wanderer' || WEARS[wear]?.up === 'hood', shut = head === 'helm' || head === 'up' && WEARS[wear]?.up === 'helm';
  hoodBack = !!seat && (seat.tab === 'hair' ? HATS[head] !== 'none' : seat.tab === 'face' && shut); tailor(hoodBack ? { head: hoods && (head === 'up' || head === 'cowl') ? 'down' : 'bare' } : {});
}
function wearLook(o, keep = true) {                    // put on a whole look at once
  if (keep) remember(); Object.assign(LOOK, cleanLook(o)); preview(); play('sheathe', .12, 1.7); drawBarber(); save('look', LOOK);
}
const remember = () => { const l = JSON.stringify(LOOK); if (chair.undo.at(-1) !== l) chair.undo.push(l); if (chair.undo.length > 60) chair.undo.shift(); };
function drawBarber() {
  if (!seat.tab) { seat.tab = 'hair'; chair.undo = []; chair.came = { ...LOOK }; chair.turn = 0; seat.dist = 1.05; seat.stood = 0; preview(); }
  const box = $('barber'), old = box.querySelector('.page'), at = old?.dataset.tab === seat.tab ? old.scrollTop : 0, make = (tag, cls, text, go) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (go) e.onclick = go; return e; };
  box.innerHTML = '<h2>The Barbour</h2>'; const tabs = make('nav', 'tabs'), page = make('div', 'page'), foot = make('div', 'foot'); page.dataset.tab = seat.tab;
  for (const [id, [name]] of Object.entries(TABS)) { const b = make('button', id === seat.tab ? 'on' : '', name, () => openTab(id)); b.setAttribute('aria-pressed', id === seat.tab); tabs.append(b); }
  if (seat.tab === 'looks') {
    const p = make('div', 'ready'); page.append(make('p', '', 'A whole look at once. Your face, skin and hair colour stay your own.'));
    for (const [name, o] of READYMADE) p.append(make('button', 'word', name, () => { const l = lookOf(o); for (const k of YOURS) if (!(k in o)) l[k] = LOOK[k]; wearLook(l); }));
    page.append(p, make('button', 'word back', 'Back to how I came in', () => wearLook(chair.came)));
  }
  for (const [k, label, words] of TABS[seat.tab].slice(1)) {
    const f = make('fieldset'), p = make('div', 'picks'); f.append(make('legend', '', label), p);
    CHOICES[k].forEach((c, i) => {
      let text = words?.[i]; if (k === 'head' && i < 2) text = LOOK.outfit === 1 ? ['Helmet', 'Mail collar'][i] : { helm: ['Closed helm', 'Helm off'], coif: ['Mail hood', 'Mail collar'] }[WEARS[pick(LOOK, 'outfit')]?.up]?.[i] || text;
      const b = make('button', words ? 'word' : 'dab', text, () => change(k, i)); if (!words) { if (c === null) b.classList.add('own'); else b.style.background = '#' + c.toString(16).padStart(6, '0'); b.setAttribute('aria-label', c === null ? label + ': its own' : `${label} ${i + 1}`); }
      b.setAttribute('aria-pressed', LOOK[k] === i); if (LOOK[k] === i) b.classList.add('on'); p.append(b);
    });
    page.append(f);
  }
  const small = { hair: hoodBack ? 'Your head is bare while he works.' : '', face: 'Paint gives war paint its colour.', cloak: '' }[seat.tab]; if (small) page.append(make('small', '', small));
  const turn = d => { const b = make('button', 'turn', d < 0 ? '\u21ba' : '\u21bb', () => { chair.turn += d * Math.PI / 4; }); b.setAttribute('aria-label', d < 0 ? 'Turn left' : 'Turn right'); return b; }, undo = make('button', 'word', 'Undo', undoLook); undo.disabled = !chair.undo.length;
  foot.append(turn(-1), turn(1), make('button', 'word', 'Surprise me', () => wearLook(anyLook())), undo, make('button', 'done', 'Stand up', standUp)); box.append(tabs, page, foot); page.scrollTop = at;
}
function undoLook() { const l = chair.undo.pop(); if (l) wearLook(JSON.parse(l), false); }
function openTab(id) { if (!seat?.tab) return; const was = hoodBack; seat.tab = id; seat.near = id === 'hair' || id === 'face' || id === 'head' ? 1 : 0; chair.turn = Math.round(chair.turn / TAU) * TAU; if (was || id === 'hair' || id === 'face') preview(); drawBarber(); }
function change(k, i) {
  if (!seat || LOOK[k] === i) return; remember(); LOOK[k] = i; preview();
  play('sheathe', .12, 1.9 + Math.random() * .3);   // snip
  drawBarber(); save('look', LOOK);
}
// For clothes you get up and stand before the chair, so that all of you can be seen, from every side.
function posture(dt) {
  const up = !seat.near, k = Math.min(1, dt * 6); if (up !== !hero.task) { hero.task = up ? null : { name: 'chair' }; hero.taskFor = 0; }
  seat.stood += ((up ? 1 : 0) - seat.stood) * k; [seat.x, seat.z] = toWorld(SHOP, CHAIR[0], CHAIR[1] + .72 * seat.stood); chair.at += (chair.turn - chair.at) * Math.min(1, dt * 9); seat.heading = SHOP.turn + chair.at; hero.idle = Math.min(hero.idle, 2.5);      // no scratching while he looks you over
}
let twist = null;                                      // dragging beside the panel turns you round; so do the arrow keys
canvas.addEventListener('pointerdown', e => { if (seat?.tab) twist = { id: e.pointerId, x: e.clientX }; });
addEventListener('pointermove', e => { if (!twist || e.pointerId !== twist.id) return; if (!seat?.tab) { twist = null; return; } chair.turn += (e.clientX - twist.x) * .011; twist.x = e.clientX; });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { if (twist?.id === e.pointerId) twist = null; });
addEventListener('keydown', e => { if (seat?.tab && !menu && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { chair.turn += (e.code === 'ArrowLeft' ? -1 : 1) * .35; e.preventDefault(); } });
function useOrGreet() { if (seat) return standUp(); if (rideOrLeave() || deepAct()) return; const use = !busy(hero) && useHere(); if (use) return use.go(); if (askDeepOne()) { if (net.guest) toHost({ k: 'greet' }); } else if (atChair()) sitDown(); else if (glass.on || atRail()) lookOut(); else { greet(); if (net.guest) toHost({ k: 'greet' }); } }
$('prompt').onclick = useOrGreet;
let prompted = '';
function updatePrompt() {
  let text = '';
  if (!seat && !desk && !menu && !busy(hero) && !MAP.open) {
    const d = rideDeed() || deepDeed(); if (d) text = d[0]; else      // hook: vale-water
    if (text = useHere()?.text || '') ; else      // hook: deeds
    if (mayAsk() && deepOne.open > .5) text = deepOne.busy > 0 ? '' : 'Speak to it'; else      // hook: vale-giants (and askDeepOne above)
    if (atChair()) text = 'Sit in the chair';
    else if (glass.on) text = 'Step back'; else if (atRail()) text = 'Look out over the land';
    else if (graves.some(g => Math.hypot(g.x - hero.x, g.z - hero.z) < 2.2)) text = 'Kneel';
    else if (touching && !hero.drawn && npcs.some(n => free(n) && together(n, hero) && Math.hypot(n.x - hero.x, n.z - hero.z) < 2.6)) text = 'Greet';
  }
  if (mine.mount && text) text = rideWords();          // hook: horses
  if (seat?.throne && !menu) text = throneWords();     // hook: boss
  if (text === prompted) return;
  prompted = text; $('prompt').hidden = !text; $('prompt').textContent = ''; if (!touching) { const b = document.createElement('b'); b.textContent = 'T'; $('prompt').append(b); } $('prompt').append(text);
}
