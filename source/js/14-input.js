// ---------- Input ----------
const keys = new Set();
// Choices kept for next time, on this computer only.
const SAVE = (() => { try { return JSON.parse(localStorage.getItem('lantern-road')) || {}; } catch { return {}; } })();
const save = (k, v) => { SAVE[k] = v; try { localStorage.setItem('lantern-road', JSON.stringify(SAVE)); } catch { /* private window */ } };
let menu = 'title';                                  // 'title', 'pause', or null while playing
let seat = null;                                     // the barber's chair, while the player is in it
const idleHands = () => menu || seat || desk || !hideSign.dark.hidden;
addEventListener('keydown', e => {
  if (vision.on) { e.preventDefault(); if (!e.repeat) endVision(); return; }          // any key skips the view from above
  if (e.target.matches?.('input')) { if (e.code === 'Escape') e.target.blur(); return; }
  if (menu && ['Space', 'Enter'].includes(e.code)) return;                    // let the menu's own buttons have them
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'Escape' && !e.repeat) return MAP.open ? toggleMap(false) : glass.on ? lookOut() : desk ? closeDesk() : seat ? standUp() : aiming() ? letGo() : performance.now() - aim.freed < 400 ? undefined : escapeMenu();
  if (menu) return;
  if (desk) { if (!e.repeat && ['KeyT', 'KeyE'].includes(e.code)) closeDesk(); return; }
  if (seat) { if (!e.repeat && (/^Key[TE]$/.test(e.code) || seat.throne && /^(Key[WASD]|Arrow.*|Space)$/.test(e.code))) standUp(); return; }      // hook: boss (the throne)
  keys.add(e.code);
  if (e.repeat) return;
  typeDigit(e.code);
  if (e.code === 'Space') spring();
  if (e.code === 'KeyF' || e.code === 'KeyJ') hit3();
  if (e.code === 'KeyV') mine.might ? hit3() : stab();
  if (e.code === 'KeyB') nextWeapon();
  if (e.code === 'KeyR' && !mine.might) toggleSword();
  if (e.code === 'KeyG') mine.might ? hit3() : leapSlash();
  if ((e.code === 'KeyC' || e.code === 'KeyE') && !mine.fly) roll();
  if (e.code === 'KeyT') useOrGreet();
  if (e.code === 'KeyY') toggleBow();                    // hook: bow
  if (e.code === 'KeyU') eatSome();                      // hook: bow (hunger)
  if (e.code === 'KeyX' || e.code === 'KeyL') toggleTorch();
  if (e.code === 'KeyZ') toggleAim();
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'KeyK') whistle();                      // hook: horses
  if (e.code === 'KeyN') micKey();                       // hook: vale-voice
  if (e.code === 'KeyH') openMenu('pause', 'controls');
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); holdGuard = false; });

let yaw = 0, pitch = .28, dist = 4.8;
const turnView = (dx, dy) => { yaw -= dx * .006 * (eyes.k > .5 ? .7 : 1); pitch = clamp(pitch + dy * .004, float3.sunk ? -1.3 : eyes.on || bowOut() ? -.75 : -.05, float3.sunk ? 1.4 : 1.25); };      // hook: vale-water (under water you look all round)
const eyes = { on: false, k: 0, off: 9 };            // seeing through the character's own eyes, while something hunts them
const pointers = new Map();
let pinch = 0;
const stick = { x: 0, y: 0, id: null };
const canvas = renderer.domElement;

// ----- The held view -----
// Z holds the view: the mouse turns it with no button down, and the character always faces where you look.
// `on` is whether it is wanted now; the choice itself is kept in SAVE.lock and comes back after the menu.
const aim = { on: !!SAVE.lock, k: 0, side: 1, was: false, held: false, asked: false, freed: -9e9, x: .5, moved: -9e9 };
const aiming = () => aim.on && !menu && !seat && !desk && !MAP.open;
const mouseHeld = () => document.pointerLockElement === canvas;
function holdMouse(yes) {
  if (yes === mouseHeld() || touching) return;
  if (!yes) { aim.asked = true; return document.exitPointerLock(); }
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here: the free mouse turns the view instead */ }
}
function mindView() {                                  // take or give back the mouse as menus, the map and the barber's chair come and go
  const now = aiming(); if (now === aim.was) return;
  aim.was = now; document.body.classList.toggle('aiming', now); pads.lock.classList.toggle('lit', aim.on); if (now || !eyes.on || menu) holdMouse(now);
}
function toggleAim() {
  if (idleHands()) return;
  aim.on = !aim.on; save('lock', aim.on); mindView(); play('sheathe', .05, 2.4);
  tell(touching ? aim.on ? 'View held: you face where you look' : 'View let go' : aim.on ? 'View held. The mouse turns you; Z lets go' : 'View let go');
}
function letGo() { aim.on = false; aim.freed = performance.now(); mindView(); tell('View let go. Z holds it again, Esc opens the menu'); }
document.addEventListener('pointerlockchange', () => {
  const has = mouseHeld(); if (!has && aim.held && !aim.asked && aiming() && document.hasFocus()) letGo();      // Esc: the browser takes the mouse back by itself
  aim.held = has; aim.asked = false; if (has && !aiming() && !eyes.on) holdMouse(false);
});
function updateAim(dt) {
  mindView(); aim.k = clamp(aim.k + (aim.was || bowOut() ? 4 : -4) * dt, 0, 1);
  if (aim.was && !touching && !mouseHeld() && performance.now() - aim.moved < 1500) {      // no hold on the mouse: pushed against the edge of the window, the view keeps turning
    const push = Math.max(0, aim.x - .93) - Math.max(0, .07 - aim.x); if (push) yaw -= push / .07 * 2.6 * dt;
  }
  if (!SAVE.toldView && hero.drawn && npcs.some(n => n.angry) && !aim.was && !menu) { save('toldView', 1); tell(touching ? 'Tap the ring at the top to keep facing your enemy' : 'Press Z to hold the view while you fight'); }
  if (aim.was) { const lit = hero.drawn && !!foeFor(2.6); if (lit !== aim.lit) $('aim').classList.toggle('on', aim.lit = lit); }
}

// Buttons of the mouse, whether pressed alone or while another is already down (then they arrive as a movement).
let press = null;
const mouse = e => e.pointerType === 'mouse' && !touching;
function buttonDown(e) {
  if (e.button !== 0) return;
  if (mouse(e) && (aiming() || mouseHeld() || bowOut() || e.buttons & 2)) { press = null; return hit3(); }      // the view is already in hand, so a press can only be a blow
  press = { x: e.clientX, y: e.clientY, at: performance.now() };
}
function buttonUp(e) {                                 // a quick click without dragging attacks
  if (e.button === 0 && press && performance.now() - press.at < 300 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7 && !touching && !idleHands()) hit3();
  if (e.button === 0) press = null;
}
canvas.addEventListener('pointerdown', e => {
  if (idleHands()) return;
  buttonDown(e); if (pointers.size) press = null;
  if (mouseHeld()) return;
  if (mouse(e) && (eyes.on || aiming())) holdMouse(true);
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  pinch = 0;
});
canvas.addEventListener('pointermove', e => {
  if (e.button === 0 && !idleHands()) e.buttons & 1 ? buttonDown(e) : buttonUp(e);
  const held = mouseHeld(); if (!held) { aim.x = e.clientX / innerWidth; aim.moved = performance.now(); }
  if (held || (aiming() && mouse(e))) return turnView(clamp(e.movementX, -250, 250) * .55, clamp(e.movementY, -250, 250) * .65);
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) zoom((pinch - d) * .015);
    pinch = d;
  } else {
    turnView(dx, dy);
  }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerup', buttonUp);
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => { pointers.delete(e.pointerId); pinch = 0; });
const zoom = d => glass.on ? glass.zoom = clamp(glass.zoom + d * 9, 20, 68) : dist = THREE.MathUtils.clamp(dist + d, 2.2, 11);
addEventListener('wheel', e => zoom(e.deltaY * .004), { passive: true });

// ----- Phones and tablets -----
// A laptop with a touchscreen keeps the keyboard layout: only devices whose main pointer is a finger get buttons.
const handheld = (() => {
  const ua = navigator.userAgent, fingers = navigator.maxTouchPoints > 0;
  if (!fingers || /CrOS|Windows/.test(ua)) return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || matchMedia('(hover: none) and (pointer: coarse)').matches;
})();
const HANDS = ['Automatic', 'Always', 'Never'];
let touching = false;                                // are the on-screen controls showing?
const zone = $('zone'), stickEl = $('stick'), knob = $('knob');
function layHands() {
  const h = SAVE.hands || 0; touching = h === 1 || (h === 0 && handheld);
  $('touch').hidden = !touching; document.body.classList.toggle('touch', touching);
  $('touch').style.setProperty('--ks', clamp(innerHeight / 400, .78, 1.12));
}
const HALFSTICK = 64;
const moveStick = e => {
  const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, l = Math.hypot(dx, dy), far = Math.min(1, l / 48), dead = far < .16 ? 0 : 1;
  stick.x = l ? dx / l * far * dead : 0; stick.y = l ? dy / l * far * dead : 0;
  if (l > 92) { stick.ox += dx / l * (l - 92); stick.oy += dy / l * (l - 92); placeStick(); }      // the base follows a thumb that drifts
  knob.style.transform = `translate(${stick.x * 42}px,${stick.y * 42}px)`; stickEl.classList.toggle('run', far > .95);
};
const placeStick = () => { const r = zone.getBoundingClientRect(); stickEl.style.left = stick.ox - r.left - HALFSTICK + 'px'; stickEl.style.top = stick.oy - r.top - HALFSTICK + 'px'; stickEl.style.bottom = 'auto'; };
zone.addEventListener('pointerdown', e => { if (stick.id !== null || idleHands()) return; zone.setPointerCapture(e.pointerId); stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; placeStick(); stickEl.classList.add('on'); moveStick(e); });
zone.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
const dropStick = () => { stick.x = stick.y = 0; stick.id = null; knob.style.transform = ''; stickEl.classList.remove('on', 'run'); stickEl.style.left = stickEl.style.top = stickEl.style.bottom = ''; };
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, e => { if (e.pointerId === stick.id) dropStick(); });
const hit3 = () => mine.dive || laden() ? undefined : mine.might ? unleash() : bowOut() ? pullBow() : attack();      // with a great weapon in hand every blow is its own
const spring = () => { if (mine.mount) return horseJump(); /* hook: horses */ if (aloft(mine) || mine.dive) return; jump(laden() ? 2.6 : mine.moon ? 8.2 : SPRING); };      // laden(), here and above: hook: quests
const DO = { attack: () => hit3(), stab: () => mine.might ? hit3() : stab(), roll: () => { if (!mine.fly) roll(); }, jump: () => spring(), sword: () => { if (!mine.might) toggleSword(); }, might: () => nextWeapon(), torch: () => toggleTorch(), bow: () => toggleBow(), lock: () => toggleAim(), map: () => toggleMap(), horse: () => whistle(), menu: () => openMenu('pause') };
const pads = Object.fromEntries([...document.querySelectorAll('#touch [data-do]')].map(b => [b.dataset.do, b]));
for (const [name, b] of Object.entries(pads)) {
  let at = null;
  const up = () => { at = null; b.classList.remove('held'); if (name === 'guard') holdGuard = false; };
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); if (idleHands()) return; b.setPointerCapture(e.pointerId); b.classList.add('held');
    if (name === 'guard') { holdGuard = true; if (!hero.drawn) toggleSword(); } else if (name !== 'menu') DO[name]();
    at = [e.clientX, e.clientY];
  });
  if (name === 'menu') b.addEventListener('click', DO.menu);                  // on release, so the same touch can't press what appears underneath
  b.addEventListener('pointermove', e => { if (!at) return; turnView(e.clientX - at[0], e.clientY - at[1]); at = [e.clientX, e.clientY]; });   // sliding off a button turns the view
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, up);
}
addEventListener('contextmenu', e => { if (touching) e.preventDefault(); });
function updatePads() {
  if (!touching) return;
  const m = hero.move && MOVES[hero.move], show = (n, v) => { v = Math.round(clamp(v, 0, 1) * 40) / 40; if (pads[n].cool !== v) { pads[n].cool = v; pads[n].style.setProperty('--c', v); } };
  show('roll', (hero.rollWait || 0)); show('stab', hero.move === 'stab' ? 1 - hero.t / m.length : m ? 1 : 0); show('attack', m && !m.next && m.hit ? 1 - hero.t / m.length : 0); show('sword', hero.move === 'draw' || hero.move === 'sheathe' ? 1 - hero.t / m.length : 0);
}
