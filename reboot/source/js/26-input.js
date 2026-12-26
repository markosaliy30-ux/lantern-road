// ---------- Keys and mouse: only for whoever sits at this machine ----------
const keys = new Set(), myHand = { attack: false, block: false, roll: 0, lock: 0 }, view = { yaw: 0, pitch: .16, free: 0, snap: true };
const lookBehind = heading => { view.yaw = heading; view.pitch = .16; view.snap = true; };
const listening = () => !game.menu && !['title', 'book'].includes(game.stage);
const turnView = (dx, dy) => { const s = (STORE.settings.sense ?? 1) * .0028; view.yaw -= dx * s; view.pitch = clamp(view.pitch + dy * s * .8, -.5, 1.05); view.free = .8; };
addEventListener('keydown', e => { if (e.target.matches?.('input') || !listening()) return; if (['Space', 'Tab'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) { if (e.code === 'Space') myHand.roll = 2; if (e.code === 'Tab' || e.code === 'KeyQ') myHand.lock = 2; } keys.add(e.code); });
const letGo = () => { keys.clear(); myHand.attack = myHand.block = false; }, press = (b, down) => { if (b === 0) myHand.attack = down; if (b === 2) myHand.block = down; if (b === 1 && down) myHand.lock = 2; };
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', letGo); canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mousedown', e => { if (!listening()) return; e.preventDefault(); if (document.pointerLockElement !== canvas) { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here: dragging turns the view instead */ } } press(e.button, true); });
addEventListener('mouseup', e => press(e.button, false));
addEventListener('mousemove', e => { if (!listening()) return; if (document.pointerLockElement === canvas) turnView(clamp(e.movementX, -250, 250), clamp(e.movementY, -250, 250)); else if (e.buttons) turnView(e.movementX, e.movementY); });
everyFrame(10, dt => {
  const p = me(); if (!p || p.driven) return; const i = p.input, k = c => keys.has(c); if (!listening()) { letGo(); myHand.roll = myHand.lock = 0; Object.assign(i, { mx: 0, mz: 0, attack: false, block: false, roll: false, lock: false, run: false }); return; }
  let x = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), y = (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  const lx = (k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0), ly = (k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0); if (lx || ly) { view.yaw -= lx * dt * 2.4; view.pitch = clamp(view.pitch + ly * dt * 1.5, -.5, 1.05); view.free = .8; }
  const a = view.yaw - (view.off || 0), s = Math.sin(a), c = Math.cos(a); i.mx = s * y - c * x; i.mz = c * y + s * x; i.attack = myHand.attack || k('KeyJ'); i.block = myHand.block || k('KeyK'); i.run = k('ShiftLeft') || k('ShiftRight'); i.roll = myHand.roll > 0; i.lock = myHand.lock > 0; myHand.roll = Math.max(0, myHand.roll - 1); myHand.lock = Math.max(0, myHand.lock - 1);
});
