// ---------- Input ----------
const keys = new Set();
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Space') jump();
  if (e.code === 'KeyF' || e.code === 'KeyJ') attack();
  if (e.code === 'KeyR') toggleSword();
  if (e.code === 'KeyG') leapSlash();
  if (e.code === 'KeyC' || e.code === 'KeyE') roll();
  if (e.code === 'KeyT') greet();
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'Escape' && MAP.open) toggleMap(false);
  if (e.code === 'KeyH') $('help').hidden = !$('help').hidden;
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); holdGuard = false; });

let yaw = 0, pitch = .28, dist = 4.8;
const pointers = new Map();
let pinch = 0;
const stick = { x: 0, y: 0, id: null };
const canvas = renderer.domElement;

canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  if (e.button === 2) { holdGuard = true; return; }
  press = pointers.size ? null : { x: e.clientX, y: e.clientY, at: performance.now() };
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  pinch = 0;
});
canvas.addEventListener('pointermove', e => {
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
    yaw -= dx * .006;
    pitch = THREE.MathUtils.clamp(pitch + dy * .004, -.05, 1.25);
  }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerup', e => {             // a quick click without dragging attacks
  if (e.button === 2) { holdGuard = false; return; }
  if (press && performance.now() - press.at < 300 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7) attack();
});
let press = null;
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => { pointers.delete(e.pointerId); pinch = 0; });
const zoom = d => dist = THREE.MathUtils.clamp(dist + d, 2.2, 11);
addEventListener('wheel', e => zoom(e.deltaY * .004), { passive: true });

// On-screen joystick for touchscreens.
const stickEl = $('stick'), knob = $('knob');
if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) { stickEl.style.display = 'block'; }
const moveStick = e => {
  const r = stickEl.getBoundingClientRect();
  let x = (e.clientX - r.left - 60) / 45, y = (e.clientY - r.top - 60) / 45;
  const l = Math.max(1, Math.hypot(x, y));
  stick.x = x / l; stick.y = y / l;
  knob.style.transform = `translate(${stick.x * 35}px,${stick.y * 35}px)`;
};
stickEl.addEventListener('pointerdown', e => { stickEl.setPointerCapture(e.pointerId); stick.id = e.pointerId; moveStick(e); });
stickEl.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
for (const type of ['pointerup', 'pointercancel']) stickEl.addEventListener(type, () => {
  stick.x = stick.y = 0; stick.id = null; knob.style.transform = '';
});

