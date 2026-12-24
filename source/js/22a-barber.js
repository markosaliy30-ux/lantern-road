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
function holdSeat() { hero.x = seat.x; hero.z = seat.z; hero.heading = heading = seat.heading; hero.speed = 0; hero.base = SILL; hero.y = hero.vy = hero.kx = hero.kz = 0; hero.wasIn = null; hero.house = SHOP; hero.storey = 'lower'; }
function standUp() {
  if (!seat) return;
  seat = null; hero.task = null; [hero.x, hero.z] = toWorld(SHOP, CHAIR[0], CHAIR[1] + .78); hero.wasIn = null; yaw = SHOP.turn; hoodBack = false; tailor(); shareLook();
  document.body.classList.remove('seated'); $('barber').hidden = true;
}
function shareLook() { save('look', LOOK); drawPosters(); tellLook(); }
function seatView(look, dt) {                         // look is where the camera points; both are changed here
  seat.dist += ((seat.near ? 1.02 : 2.05) - seat.dist) * Math.min(1, dt * 5);
  const d = seat.dist, side = d * Math.tan(camera.fov * Math.PI / 360) * camera.aspect * ($('barber').offsetWidth + 14) / innerWidth, y = SILL + (d < 1.5 ? 1.27 : 1.27 - (d - 1.02) * .26);
  const [ex, ez] = toWorld(SHOP, CHAIR[0] + side + .12, CHAIR[1] + d + .12), [tx, tz] = toWorld(SHOP, CHAIR[0] + side, CHAIR[1]);
  camera.position.set(ex, y + .1, ez); look.set(tx, y, tz);
}
const ROWS = [['cut', 'Hair', ['Short', 'Long', 'Braided', 'Shaved']], ['hair', 'Colour'], ['beard', 'Beard', ['Trimmed', 'None', 'Full']], ['skin', 'Skin'], ['face', 'Face', ['Strong', 'Soft', 'Old']], ['eyes', 'Eyes'],
  ['head', 'Head', ['Hood up', 'Hood down', 'Cap', 'Straw hat', 'Bare']], ['cloak', 'Cloak'], ['coat', 'Tunic'], ['hose', 'Hose'], ['outfit', 'Dress', ['Wanderer', 'Man-at-arms']]];
function drawBarber() {
  const box = $('barber'); box.innerHTML = '<h2>The Barbour</h2><small>Teeth pulled, wounds bound, beards trimmed</small>';
  for (const [k, label, words] of ROWS) {
    const f = document.createElement('fieldset'), l = document.createElement('legend'), p = document.createElement('div'); l.textContent = label; p.className = 'picks';
    CHOICES[k].forEach((c, i) => {
      const b = document.createElement('button'); b.className = words ? 'word' : 'dab'; if (words) b.textContent = k === 'head' && LOOK.outfit === 1 ? ['Helmet', 'Mail collar', 'Cap', 'Straw hat', 'Bare'][i] : words[i]; else { b.style.background = '#' + c.toString(16).padStart(6, '0'); b.setAttribute('aria-label', `${label} ${i + 1}`); }
      b.setAttribute('aria-pressed', LOOK[k] === i); if (LOOK[k] === i) b.classList.add('on'); b.onclick = () => change(k, i); p.append(b);
    });
    f.append(l, p); box.append(f);
  }
  const done = document.createElement('button'); done.className = 'done'; done.textContent = 'Stand up'; done.onclick = standUp; box.append(done);
}
function change(k, i) {
  LOOK[k] = i; const box = $('barber'), at = box.scrollTop;
  const face = ['cut', 'hair', 'beard', 'skin', 'face', 'eyes', 'head'].includes(k); seat.near = face ? 1 : 0;
  hoodBack = ['cut', 'hair', 'beard'].includes(k) ? true : k === 'head' ? false : hoodBack;      // the hood comes back while he works on your hair
  tailor(hoodBack && LOOK.head === 0 ? { head: pick(LOOK, 'outfit') === 'guard' ? 'bare' : 'down' } : {});
  play('sheathe', .12, 1.9 + Math.random() * .3);   // snip
  drawBarber(); box.scrollTop = at; save('look', LOOK);
}
function useOrGreet() { if (rideOrLeave() || deepAct()) return; if (askDeepOne()) { if (net.guest) toHost({ k: 'greet' }); } else if (atChair()) sitDown(); else if (glass.on || atRail()) lookOut(); else { greet(); if (net.guest) toHost({ k: 'greet' }); } }
$('prompt').onclick = useOrGreet;
let prompted = '';
function updatePrompt() {
  let text = '';
  if (!seat && !menu && !busy(hero) && !MAP.open) {
    const d = rideDeed() || deepDeed(); if (d) text = d[0]; else      // hook: vale-water
    if (mayAsk() && deepOne.open > .5) text = deepOne.busy > 0 ? '' : 'Speak to it'; else      // hook: vale-giants (and askDeepOne above)
    if (atChair()) text = 'Sit in the chair';
    else if (glass.on) text = 'Step back'; else if (atRail()) text = 'Look out over the land';
    else if (graves.some(g => Math.hypot(g.x - hero.x, g.z - hero.z) < 2.2)) text = 'Kneel';
    else if (touching && !hero.drawn && npcs.some(n => free(n) && together(n, hero) && Math.hypot(n.x - hero.x, n.z - hero.z) < 2.6)) text = 'Greet';
  }
  if (text === prompted) return;
  prompted = text; $('prompt').hidden = !text; $('prompt').textContent = ''; if (!touching) { const b = document.createElement('b'); b.textContent = 'T'; $('prompt').append(b); } $('prompt').append(text);
}
