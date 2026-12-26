// ---------- Small films: his entrance ----------
// A film is a script that is played step by step: `yield 1.2` waits so many seconds, `yield () => ...` waits until that is true.
style2(`
.filmbar{position:fixed;left:0;right:0;height:11.5vh;background:#000;pointer-events:none;z-index:3;transform:scaleY(0);transition:transform .9s cubic-bezier(.4,0,.2,1)} .filmbar.top{top:0;transform-origin:top} .filmbar.low{bottom:0;transform-origin:bottom} .filmbar.on{transform:none}
body.filming :is(#hearts,#mybars,#kingbar,#prompt){opacity:0!important} body.filming #hud{z-index:6} body.filming #words{background:none;font-size:min(23px,3.6vh);width:min(980px,70vw)} body.filming #words{bottom:1.2vh} #filmskip{position:fixed;right:22px;bottom:3.6vh;z-index:4;color:#cdbb92;font-size:15px;opacity:0;transition:opacity .5s;pointer-events:none} #filmskip.on{opacity:.85} #filmskip i{display:block;height:2px;background:#cdbb92;margin-top:4px;transform-origin:left;transform:scaleX(0)}
`);
function style2(css) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }
const filmBars = ['top', 'low'].map(c => { const d = document.createElement('div'); d.className = 'filmbar ' + c; document.body.append(d); return d; });
const filmSkip = document.createElement('div'); filmSkip.id = 'filmskip'; filmSkip.innerHTML = 'Hold to skip<i></i>'; document.body.append(filmSkip);

const reel = { on: false, kind: '', script: null, wait: 0, t: 0, shot: null, back: 1, held: 0, down: false, may: false, lean: null, frame: [], pos: V(0, 0, 0), quat: new THREE.Quaternion() };
function playFilm(kind, script, { bars = true, skip = false } = {}) {
  Object.assign(reel, { on: true, kind, script: script(), wait: 0, t: 0, shot: null, held: 0, down: false, may: skip, lean: null, frame: [] }); film.on = true; film.shot = reelShot; king.along = [0, 1];
  reel.bars = bars; filmSkip.classList.toggle('on', skip);
}
function endFilm(back = .9) {                           // and the camera glides home
  if (!reel.on) return; Object.assign(reel, { on: false, script: null, lean: null, frame: [], back: 0, backTime: back }); film.on = false; film.shot = null; if (!reel.shot) reel.back = 1; reel.shot = null;
   filmSkip.classList.remove('on');
}
// Black bars and no hearts or health while a scene runs, also in the short one with the second blade (34-king.js).
everyFrame(62, () => { const want = film.on && (!reel.on || reel.bars); if (want !== reel.barred) { reel.barred = want; filmBars.forEach(b => b.classList.toggle('on', want)); document.body.classList.toggle('filming', want); } });
// Says a line and tells how long it lasts. Guests hear it from the host.
const LASTS = { notice: 3.3, enter: 5, traitor: 4.1, helm: 3.6, fight: 4 };      // until his voice is loaded
function lineTime(key) { const say = typeof SAYS !== 'undefined' && SAYS[key]; if (!say) return 3; const many = !Array.isArray(say), b = audio.bufs['v:' + (many ? `${key}.${crowd()}` : key)]; return b ? b.duration : LASTS[key] || 2 + (many ? say[crowd()] : say[0]).length * .05; }
function kingSays(key) { const wait = Math.max(0, speech.left), s = lineTime(key); if (!net.guest) emit('say', key); return reel.t + wait + s; }
on('speaks', (key, long) => { king.talk = Math.max(.3, long - .25); });      // his mouth follows the voice
const until = t => () => reel.t >= t;

// ----- The camera of a film: cuts, or glides (ease: seconds) from the picture before -----
const eyeAt = V(0, 0, 0), lookingAt = V(0, 0, 0), _from = V(0, 0, 0), _toward = V(0, 0, 0), _ray = V(0, 0, 0);
function shoot(eye, look, { fov = 40, ease = 0, still = .012, roll = 0 } = {}) { if (!reel.shot) { eyeAt.copy(camera.position); camera.getWorldDirection(lookingAt).multiplyScalar(4).add(eyeAt); reel.fov = camera.fov; } reel.shot = { eye, look, fov, ease, still, roll, t: 0, from: eyeAt.clone(), aim: lookingAt.clone(), was: reel.fov || 50 }; }
const inTheOpen = (eye, aim) => {                       // walk from what we look at back to the camera and stop before a wall
  const d = eye.distanceTo(aim), n = Math.ceil(d / .35); if (typeof solidAt !== 'function' || !solidAt(eye.x, eye.y, eye.z)) return eye; for (let i = n; i > 1; i--) { _ray.lerpVectors(aim, eye, i / n); if (!solidAt(_ray.x, _ray.y, _ray.z)) return eye.copy(_ray).lerp(aim, .02); } return eye;
};
const gameEye = V(0, 0, 0), gameTurn = new THREE.Quaternion();
function reelShot(dt) {
  const s = reel.shot, now = game.time; if (!s) return;
  s.t += dt; _from.copy(s.eye(s.t)); _toward.copy(s.look(s.t)); const k = s.ease ? smooth(s.t / s.ease, 0, 1) : 1; if (k < 1) { _from.lerpVectors(s.from, _from, k); _toward.lerpVectors(s.aim, _toward, k); }
  inTheOpen(_from, _toward); eyeAt.copy(_from); lookingAt.copy(_toward); cam.fov = reel.fov = THREE.MathUtils.lerp(s.was, s.fov, k); const w = s.still * _from.distanceTo(_toward) * .3;      // somebody holds this camera
  camera.position.copy(_from); camera.position.x += Math.sin(now * .9) * w; camera.position.y += Math.sin(now * 1.3 + 1) * w * .7; camera.lookAt(_toward); if (s.roll) camera.rotateZ(s.roll); reel.pos.copy(camera.position); reel.quat.copy(camera.quaternion);
}
everyFrame(52, dt => {
  if (film.on || reel.back >= 1) return; reel.back = Math.min(1, reel.back + dt / reel.backTime); const k = smooth(reel.back, 0, 1); gameEye.copy(camera.position); gameTurn.copy(camera.quaternion);
  camera.position.lerpVectors(reel.pos, gameEye, k); camera.quaternion.slerpQuaternions(reel.quat, gameTurn, k);
});

// ----- While a film runs: nobody can act (film.on); held long enough, a key skips it -----
for (const n of ['keydown', 'mousedown']) addEventListener(n, e => { if (!e.repeat) reel.down = true; }); for (const n of ['keyup', 'mouseup', 'blur']) addEventListener(n, () => { reel.down = false; });      // a key still held from walking does not count
everyFrame(29, dt => {
  if (!reel.on || still()) return; reel.t += dt; if (typeof reel.wait === 'number') reel.wait -= dt;
  if (reel.may && !net.guest) { reel.held = reel.down ? reel.held + dt : 0; filmSkip.lastChild.style.transform = `scaleX(${Math.min(1, reel.held / .8)})`; if (reel.held > .8) { reel.skip?.(); return; } }
  if (king.move && king.state !== 'fight') { king.t = Math.min(king.t + dt * king.rate, MOVES[king.move].length); }
  for (const f of [...reel.frame]) if (f(dt) === false) reel.frame = reel.frame.filter(g => g !== f);
  for (let guard = 0; reel.on && reel.script && guard < 20; guard++) {
    if (typeof reel.wait === 'function' ? !reel.wait() : reel.wait > 0) break; const n = reel.script.next(); if (n.done) { reel.script = null; break; } reel.wait = n.value ?? 0;
  }
});
// Something that happens over so many seconds: during(2, k => ...) with k from 0 to 1, soft at both ends.
const during = (s, fn) => { let t = 0; reel.frame.push(dt => { t = Math.min(s, t + dt); fn(smooth(t / s, 0, 1), dt); return t < s; }); };

// ----- Dust and sparks -----
const SMOKE = 70, smokeAt = new Float32Array(SMOKE * 3), smokeLook = new Float32Array(SMOKE * 2), smokeBits = Array.from({ length: SMOKE }, () => ({ life: 0 })); let smokeNext = 0;
const smokeGeo = new THREE.BufferGeometry(); smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokeAt, 3)); smokeGeo.setAttribute('look', new THREE.BufferAttribute(smokeLook, 2));
const smokeMesh = new THREE.Points(smokeGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tall: { value: 600 } },
  vertexShader: 'attribute vec2 look; varying float v; uniform float tall; void main(){ v = look.y; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = look.x * tall * projectionMatrix[1][1] / max(.2, -p.z); }',
  fragmentShader: 'varying float v; void main(){ float a = smoothstep(1.0, .1, length(gl_PointCoord - .5) * 2.0); gl_FragColor = vec4(.34, .3, .26, a * a * v); }' }));
smokeMesh.frustumCulled = false; scene.add(smokeMesh);
const _bit = V(0, 0, 0);
function smoke(pos, n = 8, { size = .5, speed = .8, spark = false, up = .35 } = {}) {
  if (spark) return burst(_bit.copy(pos).setY(pos.y + .03), 0xffb84a, n, speed * 2.4, { stretch: 1, size: .015 });
  for (let i = 0; i < n; i++) { const b = smokeBits[smokeNext = (smokeNext + 1) % SMOKE], a = Math.random() * TURN, v = speed * (.35 + Math.random()); Object.assign(b, { life: 1, fade: .45 + Math.random() * .5, x: pos.x, y: pos.y + .04, z: pos.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (.3 + Math.random()), size: size * (.5 + Math.random() * .7) }); }
}
everyFrame(46, dt => {
  smokeMesh.material.uniforms.tall.value = canvas.height * .5; let any = false;
  smokeBits.forEach((b, i) => { if (b.life > 0) { any = true; if (!still()) { b.life -= dt * b.fade; const drag = Math.exp(-dt * 2.6); b.vx *= drag; b.vz *= drag; b.vy *= drag; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } }
    smokeAt.set([b.x || 0, b.life > 0 ? b.y : -9, b.z || 0], i * 3); smokeLook.set([b.size * (1.7 - b.life * .9) || 0, Math.max(0, b.life) * .34], i * 2); });
  smokeMesh.visible = any; if (any) { smokeGeo.attributes.position.needsUpdate = smokeGeo.attributes.look.needsUpdate = true; }
});

// ----- The helm: on his head, in his hands, or on the floor, where it rolls, rocks and lies still -----
const HELMET = { r: .165 * KING_SIZE, mode: 'head', v: V(0, 0, 0), spin: V(0, 0, 0), grip: null, quiet: true };
const _axis = V(0, 0, 0), _side = V(0, 0, 0), _p = V(0, 0, 0), _hw = V(0, 0, 0), _qq = Q(), _qr = Q(), helmOf = () => king.u.helm;
function helmOn() { const h = helmOf(); HELMET.mode = 'head'; king.u.head.add(h); h.position.set(0, .135, -.006); h.quaternion.identity(); h.scale.setScalar(1); h.visible = true; king.u.crown.visible = false; }
function helmLies(x = -1.9, z = PLACE.stand.z + 3.1) { const h = helmOf(); scene.attach(h); h.scale.setScalar(KING_SIZE); h.position.set(x, HELMET.r, z); h.quaternion.setFromEuler(new THREE.Euler(R, 0, .9, 'YXZ')); HELMET.mode = 'floor'; HELMET.v.set(0, 0, 0); HELMET.landed = true; HELMET.quiet = false; HELMET.lying = 1; king.u.crown.visible = true; }
const palm = (i, out) => boneAt(king.u.arms[i].wrist, 0, -.06, .012, out);
// A flat hand against the side of the helm: palm inward, fingers along the steel.
const _hx = V(0, 0, 0), _hy = V(0, 0, 0), _hz = V(0, 0, 0);
function layHand(arm, side, w, flat = 0) {
  boneAt(arm.wrist, 0, 0, 0, _hy); boneAt(arm.elbow, 0, 0, 0, _hz); _hy.sub(_hz).normalize(); _hy.y += .35 * (1 - flat); if (flat) _hy.z += .8; _hx.copy(side); _hy.addScaledVector(_hx, -_hy.dot(_hx)).normalize().negate(); _hz.crossVectors(_hx, _hy);
  _qr.setFromRotationMatrix(_m.makeBasis(_hx, _hy, _hz)); arm.elbow.getWorldQuaternion(_qq).invert(); arm.wrist.quaternion.slerp(_qq.multiply(_qr), w); if (!flat) { arm.fingers.rotation.z *= 1 - .3 * w; arm.tips.rotation.z *= 1 - .2 * w; } arm.wrist.updateMatrixWorld(true);
}
// Both arms bent so that the helm really is between the palms, however the pose was drawn.
const HELM_HALF = .149, _want = V(0, 0, 0), _err = V(0, 0, 0), _mid = V(0, 0, 0), _t0 = V(0, 0, 0), _chestIn = new THREE.Matrix4();
function holdHelm(side, w) {
  const u = king.u, k = KING_SIZE; if (HELMET.mode === 'head') boneAt(u.head, 0, .125, 0, _mid); else { palm(0, _mid); palm(1, _want); _mid.add(_want).multiplyScalar(.5); }
  _chestIn.copy(u.chest.matrixWorld).invert(); u.arms.forEach((arm, i) => {
    const s = i ? 1 : -1; _want.copy(_mid).addScaledVector(side, s * HELM_HALF * k).applyMatrix4(_chestIn); palm(i, _side2).applyMatrix4(_chestIn); _want.lerp(_side2, 1 - w); _want.x += s * .5 * w * (1 - w) * .3; _t0.copy(_want);
    for (let n = 0; n < 4; n++) { armTo(arm, s, _t0, 1, .85, -.45 - .3 * w); arm.shoulder.updateMatrixWorld(true); layHand(arm, side, w); palm(i, _err).applyMatrix4(_chestIn); _t0.add(_want).sub(_err); }
  });
}
const _side2 = V(0, 0, 0);
// His left fist upon the worn pommel at the end of the throne's arm; he pushes himself up from it.
function restFist(w) {
  const arm = king.u.arms[1]; _chestIn.copy(king.u.chest.matrixWorld).invert(); palm(1, _side2).applyMatrix4(_chestIn); _want.set(PLACE.seat.x + .78, 2.115, PLACE.seat.z + .37).applyMatrix4(_chestIn).lerp(_side2, 1 - w); _t0.copy(_want);
  for (let n = 0; n < 4; n++) { armTo(arm, 1, _t0, 1, .8, -.45); arm.shoulder.updateMatrixWorld(true); layHand(arm, UP, w, 1); palm(1, _err).applyMatrix4(_chestIn); _t0.add(_want).sub(_err); }
}
function helmInHands() { const h = helmOf(); scene.attach(h); HELMET.mode = 'hands'; HELMET.k = 0; HELMET.p0 = h.position.clone(); HELMET.off = null; HELMET.tip = 0; king.u.crown.visible = true; }
function helmThrown(vx, vy, vz) { HELMET.mode = 'floor'; HELMET.v.set(vx, vy, vz); HELMET.spin.set(5, 1.5, 3); HELMET.landed = false; HELMET.quiet = false; HELMET.lying = 0; }
everyFrame(31, dt => {
  if (typeof king === 'undefined' || dt <= 0 || still()) return; const h = helmOf();
  const rest = king.stanceName === 'brood' ? king.move === 'rise' ? 1 - smooth(king.t, 1, 1.6) : king.move ? 0 : 1 : 0; if (rest > 0) restFist(rest);
  const lay = king.move === 'unhelm' ? smooth(king.t, .85, 1.45) * (1 - smooth(king.t, 4.26, 4.4)) : 0; if (lay > 0) { _side.set(1, 0, 0).applyQuaternion(king.u.chest.getWorldQuaternion(_qq)); holdHelm(_side, lay); }
  if (HELMET.mode === 'hands') {
    palm(0, _p); palm(1, _hw); _side.subVectors(_hw, _p); const wide = _side.length(); _p.add(_hw).multiplyScalar(.5); king.u.chest.getWorldQuaternion(_qq); _side.normalize(); _axis.set(0, 1, 0).applyQuaternion(king.u.head.getWorldQuaternion(_qr)); if (HELMET.tip) _axis.lerp(_hw.set(0, 0, 1).applyQuaternion(_qq), HELMET.tip).normalize();
    _hw.crossVectors(_side, _axis).normalize(); facing(_axis, _hw, _qr); if (!HELMET.off) HELMET.off = h.position.clone().sub(_p); HELMET.off.multiplyScalar(Math.exp(-dt * 6)); h.position.copy(_p).add(HELMET.off); h.quaternion.slerp(_qr, 1 - Math.exp(-dt * 10)); HELMET.wide = wide; return;
  }
  if (HELMET.mode !== 'floor') return;
  const near = (a, r) => { const dx = h.position.x - a.x, dz = h.position.z - a.z, d = Math.hypot(dx, dz) || .01; if (d < r && h.position.y < .6 && HELMET.landed) { const s = Math.min(3.2, .5 + (a.speed || 0) * .7); HELMET.v.x += (dx / d * s - HELMET.v.x) * .6; HELMET.v.z += (dz / d * s - HELMET.v.z) * .6; if (s > 1.4 && h.position.y < HELMET.r + .02) HELMET.v.y = .5 + s * .25; h.position.x = a.x + dx / d * r; h.position.z = a.z + dz / d * r; HELMET.quiet = false; } };
  for (const p of players) if (!p.dead) near(p, .3 + HELMET.r * .7); if (HELMET.landed) near(king, .42 + HELMET.r * .7);
  if (HELMET.quiet) return; const v = HELMET.v, ground = HELMET.r;
  v.y -= 9.8 * dt; h.position.addScaledVector(v, dt); _hw.set(h.position.x, 0, h.position.z); if (typeof keepInside === 'function') { const x = _hw.x, z = _hw.z; keepInside(_hw, HELMET.r + .45); if (Math.abs(_hw.x - x) > 1e-4) v.x *= -.4; if (Math.abs(_hw.z - z) > 1e-4) v.z *= -.4; h.position.x = _hw.x; h.position.z = _hw.z; }
  const spinNow = HELMET.spin.length(); if (h.position.y > ground + .015) { if (spinNow > .01) h.quaternion.premultiply(_qq.setFromAxisAngle(_axis.copy(HELMET.spin).divideScalar(spinNow), spinNow * dt)); if (HELMET.landed) HELMET.spin.multiplyScalar(Math.exp(-dt)); }
  if (h.position.y <= ground) {
    h.position.y = ground;
    if (v.y < -.9) { const hard = -v.y; if (!HELMET.landed) { HELMET.landed = true; if (!net.guest) emit('helmet', h.position.clone()); smoke({ x: h.position.x, y: 0, z: h.position.z }, 7, { size: .4 }); smoke({ x: h.position.x, y: 0, z: h.position.z }, 6, { spark: true, speed: 1.6 }); } v.y = hard * .36; v.x *= .8; v.z *= .8; v.x += (Math.random() - .5) * hard * .1; HELMET.spin.set(v.z * 5, (Math.random() - .5) * 4, -v.x * 5); } else v.y = 0;
    // On the floor it lies on its side and rolls like a barrel with a face: it rocks before it lies still.
    _axis.set(0, 1, 0).applyQuaternion(h.quaternion); const tall = _axis.y; _hw.copy(_axis); _hw.y = 0; if (_hw.lengthSq() < .001) _hw.set(1, 0, 0); _hw.normalize(); HELMET.lying = Math.min(1, (HELMET.lying || 0) + dt * 3);
    _qq.setFromUnitVectors(_axis, _hw); h.quaternion.premultiply(_qr.identity().slerp(_qq, 1 - Math.exp(-dt * 11 * HELMET.lying)));
    _side.set(_hw.z, 0, -_hw.x); let roll = v.x * _side.x + v.z * _side.z, slide = v.x * _hw.x + v.z * _hw.z; _p.set(0, 0, 1).applyQuaternion(h.quaternion); const face = Math.atan2(_p.x * _side.x + _p.z * _side.z, _p.y); roll += -Math.sin(2 * (face - .9)) * 1.15 * dt * HELMET.lying; roll *= Math.exp(-dt * 1.15); slide *= Math.exp(-dt * 5); v.x = _side.x * roll + _hw.x * slide; v.z = _side.z * roll + _hw.z * slide;
    h.quaternion.premultiply(_qq.setFromAxisAngle(_hw, roll / HELMET.r * dt)); if (Math.abs(roll) + Math.abs(slide) < .02 && Math.abs(tall) < .02 && Math.abs(Math.sin(2 * (face - .9))) < .06) { HELMET.quiet = true; v.set(0, 0, 0); }
  }
});
// The host's helm is the true one: a guest's is drawn gently to where the host says it lies.
let helmTold = 0; everyFrame(81, dt => { if (!net.host || HELMET.mode !== 'floor' || !HELMET.landed || (helmTold -= dt) > 0) return; helmTold = HELMET.quiet ? 1 : .1; const h = helmOf().position; net.send(['helm', +h.x.toFixed(2), +h.z.toFixed(2)]); });
function readHelm(d) {
  if (!d.every(Number.isFinite) || HELMET.mode !== 'floor' || !HELMET.landed) return; const h = helmOf(), dx = d[0] - h.position.x, dz = d[1] - h.position.z, far = Math.hypot(dx, dz); if (far < .03) return;
  if (far > 3) { h.position.x = d[0]; h.position.z = d[1]; HELMET.v.set(0, 0, 0); } else { h.position.x += dx * .12; h.position.z += dz * .12; } HELMET.quiet = false;
}
on('blow', (pos, size = 1) => { if (HELMET.mode === 'floor' && HELMET.landed && pos && size > .4) { const d = Math.hypot(helmOf().position.x - pos.x, helmOf().position.z - pos.z); if (d < 2.6) { HELMET.v.y = Math.max(HELMET.v.y, size * (1.9 - d * .6)); HELMET.v.x += (helmOf().position.x - pos.x) * .5; HELMET.v.z += (helmOf().position.z - pos.z) * .5; HELMET.quiet = false; } } });

// ----- His moves in it -----
const BROOD = { ...EASY, r: [-.12, .27, .46], b: [0, -.9, .46], e: [1, 0, 0], s: -.02, t: [.2, -.08, -.04], y: -.43, h: [0, -.12], f: [-.2, .42, .24, .32], fy: [-.35, .4], l: [.47, .1, .2], lw: 1, hd: [.24, .04, .04] };
const AWAIT = { ...EASY, r: [-.03, .29, .37], b: [0, -1, .08], e: [1, 0, 0], s: -.1, l: [.045, .32, .36], lw: 1, t: [.12, 0, 0], f: [-.19, .02, .19, .06], fy: [-.35, .35], hd: [.22, 0, 0] };
const MARCH = { ...KREADY, r: [-.4, -.18, -.02], b: [-.24, -.34, -.9], e: [0, -1, .3], t: [.1, -.06, 0], y: -.02, l: [.31, -.14, .08], lw: .3 }, DRAG = { ...MARCH, b: [-.2, -.6, -.77] };
STANCES.kingBrood = stanceOf(BROOD); STANCES.kingAwait = stanceOf(AWAIT); STANCES.kingMarch = stanceOf(MARCH); STANCES.kingDrag = stanceOf(DRAG);
kingMove('rise', [[0, BROOD, EASY], [.55, { ...BROOD, t: [.44, -.02, 0], h: [0, -.08], l: [.4, .03, .13], hd: [-.1, 0, 0] }, EASY], [1.15, { ...BROOD, r: [-.1, .3, .44], t: [.82, .02, .03], y: -.41, h: [0, .04], f: [-.2, .33, .22, .16], l: [.4, -.06, .02], hd: [-.35, 0, 0] }, EASY],
  [1.75, { ...BROOD, r: [-.09, .4, .4], t: [.86, .05, .05], y: -.26, h: [0, .13], f: [-.2, .24, .21, .08], l: [.1, .42, .36], hd: [-.4, 0, 0] }, EASY], [2.15, { ...BROOD, r: [-.09, .38, .4], t: [.8, .04, .06], y: -.24, h: [0, .12], f: [-.2, .2, .2, .04], l: [.07, .43, .38], hd: [-.35, 0, 0] }, EASY],
  [3.0, { ...BROOD, r: [-.1, .3, .42], t: [.34, 0, 0], y: -.06, h: [0, .06], f: [-.19, .1, .19, -.04], l: [.04, .35, .41], hd: [-.05, 0, 0] }, EASY], [3.7, { ...AWAIT, r: [-.1, .24, .42], b: [0, -.95, .3], l: [.03, .28, .4], t: [-.06, 0, 0], f: [-.18, .06, .18, -.06], hd: [.12, 0, 0] }, EASY]], {});
kingMove('unhelm', [[0, DRAG], [.5, { ...AWAIT, r: [-.36, .6, .3], b: [-.02, -1, .06], l: [.32, -.05, .14], lw: .6, t: [-.08, -.2, 0], hd: [0, 0, 0] }], [.7, { ...AWAIT, r: [-.36, .37, .33], b: [-.02, -1, .06], l: [.32, -.05, .14], lw: .6, t: [.2, -.08, 0], y: -.05, hd: [0, 0, 0] }], [.95, { ...AWAIT, r: [-.36, .38, .33], b: [-.02, -1, .06], l: [.32, -.05, .14], lw: .6, t: [.1, -.05, 0], hd: [0, 0, 0] }],
  [1.5, { ...AWAIT, r: [-.14, .69, .06], l: [.14, .69, .06], t: [.06, 0, 0], hd: [.3, 0, 0] }], [1.75, { ...AWAIT, r: [-.14, .69, .05], l: [.14, .69, .05], t: [.1, 0, 0], hd: [.34, 0, 0] }], [2.3, { ...AWAIT, r: [-.14, .93, .1], l: [.14, .93, .1], t: [-.04, 0, 0], y: .0, hd: [.34, 0, 0] }], [2.95, { ...AWAIT, r: [-.14, .36, .42], l: [.14, .36, .42], t: [.12, 0, 0], hd: [.42, 0, 0] }],
  [3.9, { ...AWAIT, r: [-.14, .33, .4], l: [.14, .33, .4], t: [.17, 0, 0], hd: [.5, 0, .05] }], [4.15, { ...AWAIT, r: [-.34, .44, .1], l: [.1, .42, .26], t: [-.06, -.62, .04], y: -.05, f: [-.2, -.16, .18, .12], hd: [.2, .2, 0] }], [4.36, { ...AWAIT, r: [-.16, .08, .52], l: [.26, .1, .1], t: [.42, .22, 0], y: -.12, f: [-.2, -.16, .18, .3], hd: [.3, 0, 0] }],
  [4.75, { ...AWAIT, r: [-.12, -.12, .34], l: [.33, -.04, .02], lw: .8, t: [.46, .3, 0], y: -.12, f: [-.2, -.14, .18, .28], hd: [.42, 0, 0] }], [5.7, { ...AWAIT, r: [-.3, -.17, .12], l: [.32, -.15, .1], lw: .7, t: [.34, .05, 0], y: -.06, f: [-.19, -.08, .18, .14], hd: [.5, 0, 0] }]], {});
kingMove('faceUp', [[0, { ...AWAIT, r: [-.3, -.17, .12], l: [.32, -.15, .1], lw: .7, t: [.34, .05, 0], y: -.06, f: [-.19, -.08, .18, .14], hd: [.5, 0, 0] }], [1.0, { ...AWAIT, r: [-.31, -.16, .12], l: [.33, -.14, .12], lw: .7, t: [.26, 0, 0], y: -.05, f: [-.19, -.08, .18, .14], hd: [.02, 0, .07] }], [20, { ...AWAIT, r: [-.32, -.15, .1], l: [.34, -.13, .1], lw: .7, t: [.16, 0, 0], y: -.03, f: [-.19, -.08, .18, .14], hd: [-.04, 0, .1] }]], {});
const HAIL = { ...KREADY, r: [-.16, .78, .2], b: [.02, 1, .1], e: [1, 0, .35], l: [.36, .0, .1], lw: .7, t: [-.16, .1, 0], y: .0, f: [-.18, -.1, .18, .14], hd: [-.16, 0, 0] };
kingMove('hail', [[0, { ...AWAIT, r: [-.32, -.15, .1], l: [.34, -.13, .1], lw: .7, t: [.16, 0, 0], f: [-.19, -.08, .18, .14] }], [.42, { ...AWAIT, r: [-.36, .37, .33], b: [-.02, -1, .06], l: [.33, -.1, .1], lw: .7, t: [.16, -.12, 0], y: -.05, f: [-.19, -.08, .18, .14] }], [.6, { ...AWAIT, r: [-.36, .36, .33], b: [-.02, -1, .06], l: [.33, -.1, .1], lw: .7, t: [.2, -.16, 0], y: -.08, f: [-.19, -.08, .18, .14] }],
  [.86, { ...KREADY, r: [-.4, .42, .26], b: [-.3, -.8, .5], e: [0, 1, .5], t: [-.02, -.3, 0], y: -.02, f: [-.19, -.08, .18, .14] }], [1.35, { ...HAIL, r: [-.22, .66, .3], b: [-.12, .7, .7], e: [.8, -.3, .4], t: [-.08, -.1, 0] }], [1.75, HAIL], [3.0, { ...HAIL, r: [-.16, .8, .19], t: [-.2, .1, 0] }], [3.35, { ...KREADY, r: [-.34, .34, .34], b: [-.1, .5, .86], t: [.02, -.3, 0] }], [3.9, KREADY]], {});
kingMove('hailShort', [[0, AWAIT, EASY], [.35, { ...AWAIT, r: [-.03, .3, .36], t: [.2, 0, 0], y: -.05, hd: [-.02, 0, 0] }, EASY], [.75, { ...KREADY, r: [-.3, .42, .34], b: [-.2, -.7, .7], e: [0, 1, .6], t: [-.02, -.3, 0], y: -.02 }], [1.15, { ...HAIL, r: [-.22, .66, .3], b: [-.12, .7, .7], e: [.8, -.3, .4], t: [-.08, -.1, 0] }], [1.5, HAIL], [2.0, HAIL], [2.35, { ...KREADY, r: [-.34, .34, .34], b: [-.1, .5, .86], t: [.02, -.3, 0] }], [2.85, KREADY]], {});

// The sword stands with its point in the stone while he leans on it, whatever his hands do.
const _tip = V(0, 0, 0), _pal = V(0, 0, 0), _dir = V(0, 0, 0), _sq = Q();
function leanOnSword(tip) {
  const u = king.u, w = u.sword; palm(0, _pal); _dir.subVectors(tip, _pal); const d = _dir.length() / KING_SIZE, s = clamp(SWORD.tip - d, -.14, .16); _dir.normalize(); _side.set(1, 0, 0).applyQuaternion(king.group.quaternion);
  facing(_dir, _side, _sq); u.arms[0].wrist.getWorldQuaternion(_qq).invert(); w.quaternion.copy(_qq).multiply(_sq); w.position.set(0, -s, 0).applyQuaternion(w.quaternion).add(_pal.set(.012, -.06, .012)); w.updateMatrixWorld(true);
}
everyFrame(31, () => { if (reel.on && reel.lean) leanOnSword(reel.lean); });
const swordGlow = k => king.u.sword.material.userData.uGlow.value.setScalar(k * 1.6);
// A white-gold light that runs up the blade.
const runner = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8).scale(.032, .15, .07), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.7) })); runner.layers.set(1); runner.visible = false;
function lightUp(seconds = .8) { king.u.sword.add(runner); runner.visible = true; during(seconds, k => { const y = SWORD.from + (SWORD.tip - SWORD.from) * k; runner.position.set(0, y, 0); runner.scale.set(1 - k * .6, 1, 1 - k * .7); swordGlow(-.3 + 3.1 * k); if (Math.random() < .5) smoke(boneAt(king.u.sword, 0, y, 0, _tip), 1, { spark: true, speed: .5, up: .2 }); if (k >= 1) { runner.visible = false; during(1.6, q => swordGlow(2.8 - 1.8 * q)); } }); }
// The stone splits where the point goes in, and stays split.
const crack = (() => { const list = []; aside(91, () => { for (let i = 0; i < 7; i++) { const a = i / 7 * TURN + between(-.3, .3), l = between(.12, .34); list.push(paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([Math.cos(a) * .012, 0, -Math.sin(a) * .012, Math.sin(a) * l, 0, Math.cos(a) * l, -Math.cos(a) * .012, 0, Math.sin(a) * .012], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)), 0x040405)); }
  for (let i = 0; i < 9; i++) { const a = rand() * TURN, d = between(.06, .24), g = new THREE.TetrahedronGeometry(between(.018, .045)).rotateX(rand() * 3).rotateY(rand() * 3).translate(Math.sin(a) * d, .008, Math.cos(a) * d); g.deleteAttribute('uv'); list.push(paint(g, tint(0x6c675f, between(.6, 1.1)))); } });
  const m = new THREE.Mesh(merge(list), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; })();
function plantSword() { const w = king.u.sword; w.updateMatrixWorld(true); scene.attach(w); king.dropped = 'planted'; const t = w.localToWorld(V(0, SWORD.tip - .08, 0)); crack.position.set(t.x, .02, t.z); crack.visible = true; }
function takeSword() { const w = king.u.sword; king.u.arms[0].wrist.add(w); w.scale.setScalar(1); w.visible = true; king.dropped = false; }

// ----- Where he is before it begins -----
const kingSeatY = () => typeof floorAt === 'function' ? floorAt(0, PLACE.seat.z + .3) : 1.2;
function kingWaits() {                                 // on the throne, helm on; or, after a try, already standing with his face bare
  if (reel.on) endFilm(.01); takeSword(); king.move = null; king.speed = 0; king.run = 0; king.look = null; king.shown = null; king.blend = 1; king.tag = ''; king.y = 0; king.gaze = [0, 0]; king.fist2 = 0; king.breath = 2; king.heading = 0;
  if (game.tries > 0) { king.x = PLACE.stand.x; king.z = PLACE.stand.z; king.stance = STANCES.kingAwait; king.stanceName = 'await'; king.mood = 'hate'; if (HELMET.mode !== 'floor') helmLies(); swordGlow(.8); }
  else { king.x = PLACE.seat.x; king.z = PLACE.seat.z; king.y = kingSeatY(); king.stance = STANCES.kingBrood; king.stanceName = 'brood'; king.mood = 'fury'; helmOn(); swordGlow(-.3); }
  crack.visible = game.tries > 0 && crack.visible; placeFeet(king); king.u.cloak.fresh = true; king.state = 'sit'; king.awake = king.solid = false; king.vx = king.vz = 0; king.twin = false; king.dropped2 = false; king.tumble = null; king.sunk = king.air = false; king.along = [0, 1]; king.stare = false; king.moodRate = 7; king.haste = 1; king.jolt.set(0, 0, 0); king.joltV.set(0, 0, 0);
}
on('stage', s => { if (typeof king !== 'undefined' && ['title', 'wake', 'gate'].includes(s) || s === 'hall' && game.fresh !== false) kingWaits(); if (reel.on && reel.kind === 'entrance' && !['king', 'fight'].includes(s)) endFilm(.01); if (s === 'fight' && reel.on && reel.kind === 'entrance') enterDone(); });

// ----- The entrance -----
const spotOn = (b, x = 0, y = 0, z = 0) => boneAt(king.u[b] || b, x, y, z, V(0, 0, 0)), seen = V(0, 0, 0);
function enterDone() {
  if (reel.kind !== 'entrance') return; if (HELMET.mode !== 'floor') helmLies(); takeSword(); swordGlow(1); runner.visible = false; king.x = PLACE.stand.x; king.z = PLACE.stand.z; king.y = 0; king.speed = 0; king.breath = 1; king.fist2 = 0; king.stare = false; king.haste = 1; king.lookRate = 6; king.mood = 'hate';
  king.stance = STANCES.king; king.stanceName = 'king'; king.move = null; reel.kind = ''; endFilm(); heat.k = .6; if (!net.guest) autosave({ seen: true }); startFight();
}
function nearest() { let best = me(), d = 1e9; for (const p of players) { const e = Math.hypot(p.x - king.x, p.z - king.z); if (!p.dead && e < d) { d = e; best = p; } } return best; }
function watchPlayer() { const p = nearest(); seen.set(p.x, 1.5, p.z); king.look = seen; }
function shoulderShot(side = 1, fov = 30, far = 2.5) {            // past the player's shoulder at him
  const back = V(0, 0, 0), aim = V(0, 0, 0); return [t => { const p = me(), dx = king.x - p.x, dz = king.z - p.z, d = Math.hypot(dx, dz) || 1, b = far - Math.min(.7, t * .16); return back.set(p.x - dx / d * b - dz / d * .62 * side, 1.72, p.z - dz / d * b + dx / d * .62 * side); }, () => aim.copy(spotOn('chest')), { fov }];
}
function beginEntrance(short = game.tries > 0) {
  if (reel.on && reel.kind === 'entrance') return; kingWaits(); setStage('king'); reel.skip = enterDone; heat.k = Math.max(heat.k, .15);
  playFilm('entrance', short ? shortScene : longScene, { skip: !net.guest && (game.tries > 0 || !!saved().seen) });
}
function seatOf(p) { return players.filter(q => q.id < p.id).length; }      // the same at every machine: on each of them players[0] is somebody else
const gather = (left = 10.5) => { const far = PLACE.stand.z + left; players.forEach(p => { const i = seatOf(p); if (p.z > far && (p === me() || !net.on)) { p.z = far + Math.abs(i - (players.length - 1) / 2) * .4; p.x = clamp(p.x, -3, 3) * .5 + (i - (players.length - 1) / 2) * 1.6; p.heading = Math.PI; placeFeet(p); p.u.cloak.fresh = true; if (p === me()) lookBehind(Math.PI); } }); };
function* shortScene() {
  watchPlayer(); king.lookRate = 2.2; reel.frame.push(watchPlayer); shoot(...shoulderShot(1, 30, 4)); yield .9;
  const aim = V(0, 0, 0), eye = V(0, 0, 0), end = kingSays('retry-' + Math.min(4, game.tries)); yield .25;
  shoot(t => eye.set(king.x + 1.15 - t * .06, 1.55, king.z + 3.1 - t * .12), () => aim.copy(spotOn('head', 0, -.02, 0)), { fov: 34 }); king.breath = 2.4; gather(14); yield Math.max(1.3, end - reel.t - 1.9);
  act(king, 'hailShort', { blend: .3 }); yield .5; shoot(t => eye.set(king.x + 1.3, .75, king.z + 3.6), () => aim.copy(spotOn('head', 0, .3, 0)), { fov: 52, ease: .8 }); yield .6; lightUp(.55); during(1.2, k => { heat.k = .3 + .4 * k; }); yield .75;
  yield until(end); shoot(...shoulderShot(1, 46)); yield .55; yield () => !net.guest || game.stage !== 'king'; enterDone();
}
function* longScene() {
  const aim = V(0, 0, 0), eye = V(0, 0, 0), tip = V(king.x - .02, 0, king.z + 1.28); tip.y = (typeof floorAt === 'function' ? floorAt(tip.x, tip.z) : 0) - .05; reel.lean = tip; king.stairs = true; king.lookRate = 1.1; king.breath = 3; king.fist2 = .15;
  // He sits and does not move; only his breath.
  shoot(...shoulderShot(1, 19, 5.2)); yield 1.5;
  const hand = king.u.arms[1].wrist; shoot(t => eye.copy(spotOn(hand)).add(_hw.set(.1, .36 - t * .02, .8 - t * .05)), () => aim.copy(spotOn(hand, 0, -.05, .02)), { fov: 24 }); yield .3; during(.7, k => { king.fist2 = .15 + .85 * k; }); yield .6;
  // The helm turns towards you, slowly, as if it were very heavy.
  const line1 = kingSays('notice'); yield .55; watchPlayer(); reel.frame.push(watchPlayer); king.lookRate = 1.3; shoot(t => eye.copy(spotOn('head')).add(_hw.set(.5 - t * .05, -.08, 1.75 - t * .13)), () => aim.copy(spotOn('head', 0, .1, 0)), { fov: 27 }); yield until(line1 + .05);
  // He stands up: the weight of the steel, of the day, of all of them.
  const line2 = kingSays('enter'); act(king, 'rise', { blend: .35, rate: 1.06 }); const z0 = king.z; let went = 0; during(3.2, k => { king.z += (k * .42) - went; went = k * .42; }); during(3.6, k => { heat.k = .15 + .4 * k; });
  shoot(t => eye.set(1.5 - t * .12, .95 + t * .1, z0 + 4.6 - t * .12), () => aim.copy(spotOn('chest', 0, .1, 0)), { fov: 37, still: .02 }); yield .82; emit2('blow', tip.clone(), .35); smoke(tip, 9); smoke(tip, 6, { spark: true, speed: .8 }); yield .7; smoke(tip, 7, { size: .4 }); yield .95; smoke(tip, 5); yield .85;
  // Down the steps. Meanwhile, unseen, the players have come closer.
  gather(); 
  reel.lean = null; king.move = null; king.stance = STANCES.kingMarch; king.stanceName = 'march'; king.settle = .55; const goal = PLACE.stand.z, down = V(0, 0, 0); let stop = false, scrape = 0;
  reel.frame.push(dt => {
    const left = goal - king.z, want = stop ? 0 : left > 1.1 ? 2 : Math.max(.45, left * 1.6); king.speed += (want - king.speed) * Math.min(1, dt * (left > 1.1 ? 2.2 : 6)); if (left < .04) { stop = true; king.speed = 0; king.z = goal; king.y = 0; return false; }
    king.z += king.speed * dt; king.y = stairsY(king.z);
    if (king.stanceName === 'drag' && (scrape -= dt) < 0) { boneAt(king.u.sword, 0, SWORD.tip, 0, down); if (down.y < .12) { down.y = .01; smoke(down, 2, { spark: true, speed: .9, up: .3 }); scrape = .05; } }
  });
  yield .15; shoot(t => eye.set(1.35, .62, -53.4 + t * .1), () => aim.set(king.x, king.y + .32, king.z + .15), { fov: 36 }); yield () => king.z > -54.7; king.stance = STANCES.kingDrag; king.stanceName = 'drag'; if (king.z < -50.4) { king.z = -50.4; king.y = 0; placeFeet(king); king.u.cloak.fresh = true; }      // a cut: nobody needs to see every step
  king.mood = 'fury'; shoot(t => eye.set(king.x + .75 - t * .16, 1.25, king.z + 4.3 - t * .1), () => aim.copy(spotOn('chest', 0, .12, 0)), { fov: 36, still: .03 }); yield until(line2 + .1); const line3 = kingSays('traitor'); yield () => stop; king.stairs = false;
  // The helm comes off.
  shoot(t => eye.set(king.x + 1.0 - t * .1, 1.75, king.z + 2.9 - t * .1), () => aim.copy(spotOn('chest', 0, .3, .1)), { fov: 40, ease: .9 }); yield .15; act(king, 'unhelm', { blend: .4 }); king.haste = 1; yield .7; plantSword(); const foot = V(crack.position.x, 0, crack.position.z); emit2('blow', foot, .5); smoke(foot, 9); smoke(foot, 8, { spark: true, speed: 1 });
  reel.frame = reel.frame.filter(f => f !== watchPlayer); yield .45; king.look = null; king.lookRate = 3; yield .62; helmInHands(); king.mood = 'grief'; yield 1.15; during(.8, k => { HELMET.tip = -.35 * k; }); yield 1.05; yield until(line3 - .3);
  king.mood = 'fury'; yield () => king.t > 4.26; helmThrown(-1.25, .5, 3.1); king.fist2 = 0;
  const fallen = helmOf(); shoot(t => eye.set(king.x - 2.5, .3, king.z + 5.2 + t * .05), () => aim.copy(fallen.position).setY(.3).lerp(_hw.set(king.x, 1.2, king.z), .5), { fov: 44 }); yield 1.4;
  // And this is what is left of an eighteen-year-old.
  act(king, 'faceUp', { blend: .4 }); shoot(t => eye.set(king.x + .22 - t * .03, 1.72, king.z + 1.75 - t * .06), () => aim.copy(spotOn('head', 0, .085, .03)), { fov: 24, still: .02 }); king.breath = 3.2; yield .3; king.lookRate = 1.8; watchPlayer(); king.stare = true; reel.frame.push(watchPlayer); yield .45; king.mood = 'fury'; const line4 = kingSays('helm'); yield until(line4 + .1);
  // The sword answers him.
  king.mood = 'hate'; act(king, 'hail', { blend: .35 }); shoot(t => eye.set(king.x + .95 - t * .05, .62, king.z + 2.7), () => aim.copy(spotOn('head', 0, .3, 0)), { fov: 60 }); yield .52; takeSword(); emit2('blow', foot, .3); smoke(foot, 6); smoke(foot, 5, { spark: true }); yield .5; const line5 = kingSays('fight'); yield .55; lightUp(.75); during(1.6, k => { heat.k = .55 + .45 * k; }); if (typeof shake === 'function') shake(.3); yield .35;
  king.mood = 'fury'; yield 1.35; shoot(...shoulderShot(1, 48)); yield until(Math.max(line5 - .3, reel.t + .6)); yield () => !net.guest || game.stage !== 'king'; enterDone();
}
const emit2 = (...a) => { if (!net.guest) emit(...a); };      // guests get it from the host
// How high he is on the steps: a slope for the body; the feet find the steps themselves.
const stairsY = z => typeof STEPS === 'undefined' ? 0 : clamp((STEPS.z + .16 - z) / STEPS.deep, 0, STEPS.n) * STEPS.high;
