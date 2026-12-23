// ---------- Input ----------
const keys = new Set();
// Choices kept for next time, on this computer only.
const SAVE = (() => { try { return JSON.parse(localStorage.getItem('lantern-road')) || {}; } catch { return {}; } })();
const save = (k, v) => { SAVE[k] = v; try { localStorage.setItem('lantern-road', JSON.stringify(SAVE)); } catch { /* private window */ } };
let menu = 'title';                                  // 'title', 'pause', or null while playing
let seat = null;                                     // the barber's chair, while the player is in it
const idleHands = () => menu || seat;
addEventListener('keydown', e => {
  if (e.target.matches?.('input')) { if (e.code === 'Escape') e.target.blur(); return; }
  if (menu && ['Space', 'Enter'].includes(e.code)) return;                    // let the menu's own buttons have them
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'Escape' && !e.repeat) return MAP.open ? toggleMap(false) : glass.on ? lookOut() : seat ? standUp() : escapeMenu();
  if (menu) return;
  if (seat) { if (!e.repeat && (e.code === 'KeyT' || e.code === 'KeyE')) standUp(); return; }
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Space') jump();
  if (e.code === 'KeyF' || e.code === 'KeyJ') attack();
  if (e.code === 'KeyV') stab();
  if (e.code === 'KeyR') toggleSword();
  if (e.code === 'KeyG') leapSlash();
  if (e.code === 'KeyC' || e.code === 'KeyE') roll();
  if (e.code === 'KeyT') useOrGreet();
  if (e.code === 'KeyX' || e.code === 'KeyL') toggleTorch();
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'KeyH') openMenu('pause', 'controls');
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); holdGuard = false; });

let yaw = 0, pitch = .28, dist = 4.8;
const turnView = (dx, dy) => { yaw -= dx * .006 * (eyes.k > .5 ? .7 : 1); pitch = clamp(pitch + dy * .004, eyes.on ? -.75 : -.05, 1.25); };
const eyes = { on: false, k: 0, off: 9 };            // seeing through the character's own eyes, while something hunts them
const pointers = new Map();
let pinch = 0;
const stick = { x: 0, y: 0, id: null };
const canvas = renderer.domElement;

canvas.addEventListener('pointerdown', e => {
  if (idleHands()) return;
  if (eyes.on && !touching && document.pointerLockElement !== canvas) { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* look by dragging instead */ } }
  canvas.setPointerCapture(e.pointerId);
  if (e.button === 2) { holdGuard = true; return; }
  press = pointers.size ? null : { x: e.clientX, y: e.clientY, at: performance.now() };
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  pinch = 0;
});
canvas.addEventListener('pointermove', e => {
  if (document.pointerLockElement === canvas) return turnView(e.movementX, e.movementY);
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
canvas.addEventListener('pointerup', e => {             // a quick click without dragging attacks
  if (e.button === 2) { holdGuard = false; return; }
  if (press && performance.now() - press.at < 300 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7 && !touching && !idleHands()) attack();
});
let press = null;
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
const DO = { attack: () => attack(), stab: () => stab(), roll: () => roll(), jump: () => jump(), sword: () => toggleSword(), torch: () => toggleTorch(), map: () => toggleMap(), menu: () => openMenu('pause') };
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
$('map').addEventListener('pointerdown', () => { if (touching && MAP.open) toggleMap(false); });
addEventListener('contextmenu', e => { if (touching) e.preventDefault(); });
function updatePads() {
  if (!touching) return;
  const m = hero.move && MOVES[hero.move], show = (n, v) => { v = Math.round(clamp(v, 0, 1) * 40) / 40; if (pads[n].cool !== v) { pads[n].cool = v; pads[n].style.setProperty('--c', v); } };
  show('roll', (hero.rollWait || 0)); show('stab', hero.move === 'stab' ? 1 - hero.t / m.length : m ? 1 : 0); show('attack', m && !m.next && m.hit ? 1 - hero.t / m.length : 0); show('sword', hero.move === 'draw' || hero.move === 'sheathe' ? 1 - hero.t / m.length : 0);
}
