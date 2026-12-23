// ---------- The thing in the dark wood ----------
// Only by night, only under the trees. It keeps behind a trunk and leans out to look; when you walk it creeps
// after you on all fours; when you stop, so does it. Its bird calls are not quite right. Then it runs.
const FIEND_STATES = ['gone', 'peek', 'creep', 'rise', 'chase', 'flee'], LANK = { leg: 1.42, arm: 1.5 }, FIEND_HP = 170;
const fiend = (() => {
  const model = makeCharacter({ style: 'man', fiend: true, rolled: true, skin: 0xd9b59a, hair: 0x1c1210, coat: 0x6a5638, accent: 0x5a4a34, hose: 0x46392e, stern: .3 });
  const f = makeActor(model, { x: -140, z: -110, fiend: true, bandit: true, armed: true, girth: .7, hp: FIEND_HP, max: FIEND_HP, state: 'gone', clock: 0, rest: 6, nerve: 0, out: 0, side: 1, low: 0, wild: 0, vx: 0, vz: 0, talk: 0, words: '', stops: [], stun: 0, gaze: 0, carry: null, tools: {}, quiet: 1e9, cool: 0, swipe: 0, call: 5, prey: null, inside: true });
  f.vox = 'm1'; f.woman = false; f.name = 'The Thing in the Wood'; f.seen = {}; f.grief = f.moodFor = f.stare = f.calm = 0; f.tone = .6; f.disarmed = true;
  f.group.add(model); scene.add(f.group); npcs.push(f); f.group.visible = false; return f;
})();
const hunting = f => f.state === 'rise' || f.state === 'chase';
const d0 = f => Math.hypot(f.x - hero.x, f.z - hero.z);
const reachable = a => !a.tower && a.x < -80 && !(a.down > 0) && !a.house;
function fiendVanish(f, rest) { f.state = 'gone'; f.inside = true; f.angry = false; f.prey = null; f.rest = rest; f.vx = f.vz = f.speed = 0; f.swipe = f.freeze = f.stun = 0; f.tree = null; }
// A trunk to hide behind, so far from the player and not too far from where it is now.
function hidingTree(f, near, away, from) {
  let best = null, score = Infinity;
  for (const t of darkTrees) {
    const d = Math.hypot(t[0] - hero.x, t[1] - hero.z); if (d < near || d > away || t === f.tree) continue;
    const s = from ? Math.hypot(t[0] - f.x, t[1] - f.z) + Math.random() * 5 + Math.abs(d - (near + away) / 2) * .6 : Math.random(); if (s < score) { score = s; best = t; }
  }
  return best;
}
const fiendWakes = () => { fiend.state = 'rise'; fiend.clock = 1.15; fiend.angry = true; fiend.prey = hero; fiend.hunt = 0; };
function thinkFiend(f, dt) {
  f.clock -= dt; f.stun -= dt; f.cool -= dt;
  if (f.dead) { f.vx = f.vz = f.speed = 0; if (f.dead.t < 1) { slide(f, dt); collide(f); } if (day.dark < .05 && (f.gone || d0(f) > 42)) { revive(f); f.gone = false; f.hp = f.max; fiendVanish(f, 10); } return; }
  const dx = hero.x - f.x, dz = hero.z - f.z, d = Math.hypot(dx, dz) || .01, toHero = Math.atan2(dx, dz), night = day.dark > .75;
  let vx = 0, vz = 0, face = toHero, turn = 6;
  if (f.state === 'gone') {
    f.inside = true; f.rest -= dt; if (!night) { f.hp = f.max; f.rest = Math.min(f.rest, 8); }
    if (night && f.rest <= 0 && reachable(hero) && (hero.base || 0) < 2 && inDarkwood(hero.x, hero.z) && gloom(hero.x, hero.z) > .12) {
      const t = hidingTree(f, 13, 24, false); f.rest = 1;
      if (t) { f.tree = t; f.state = 'peek'; f.clock = 2.5; f.look = false; f.out = 0; f.side = Math.random() < .5 ? -1 : 1; f.nerve = f.looks = 0; f.brave = 26 + Math.random() * 22; f.inside = false; f.x = t[0]; f.z = t[1]; f.base = 0; f.call = 1.5; f.prey = hero; behind(f, 1); f.heading = toHero; }
    }
    return;
  }
  if (!night && f.state !== 'flee') { f.state = 'flee'; f.clock = 9; }
  if (f.state === 'peek') {
    f.nerve += dt * (hero.drawn ? 1.3 : 1) * (hero.torch ? .85 : 1.15); f.angry = false; f.prey = hero;
    if (f.clock <= 0) { f.look = !f.look; f.clock = f.look ? 2.4 + Math.random() * 2.6 : .9 + Math.random() * 1.4; if (f.look) { f.looks = (f.looks || 0) + 1; if (Math.random() < .4) f.side = -f.side; } }
    f.out += ((f.look ? f.side : 0) - f.out) * Math.min(1, dt * (f.look ? 2.2 : 7)); behind(f, Math.min(1, dt * 8));
    if (d < 5.5 || f.nerve > f.brave) fiendWakes();
    else if (!reachable(hero) || !inDarkwood(hero.x, hero.z, 8) || d > 34) { if (d > 26) fiendVanish(f, 12); else { f.state = 'flee'; f.clock = 6; } }
    else if ((d > 15 || (hero.speed > .8 && f.nerve > 5)) && Math.abs(f.out) < .3 && !f.look && f.looks > 0) {
      const near = Math.max(6.5, 14 - f.nerve * .22), t = hidingTree(f, near, near + 7, true); if (t) { f.tree = t; f.state = 'creep'; f.clock = 9; f.looks = 0; }
    }
  } else if (f.state === 'creep') {
    f.nerve += dt; f.out *= Math.exp(-6 * dt);
    const still = hero.speed < .25 && d < 13 && f.nerve % 7 < 3.2, [tx, tz] = hide(f);       // stands stock-still if you stop
    if (Math.hypot(tx - f.x, tz - f.z) < .5 || f.clock <= 0) { f.state = 'peek'; f.look = false; f.clock = .8; f.side = Math.random() < .5 ? -1 : 1; }
    else if (!still) { [vx, vz] = steer(f, tx, tz, d < 10 ? 2.1 : 3.4); face = Math.atan2(vx, vz); turn = 7; }
    if (d < 4.6) fiendWakes(); if (!reachable(hero)) { f.state = 'flee'; f.clock = 6; }
  } else if (f.state === 'rise') { turn = 9; if (f.clock <= 0) { f.state = 'chase'; f.cool = .3; } }
  else if (f.state === 'chase') {
    f.hunt += dt; f.angry = true; turn = f.swipe > 0 ? 3 : 10;
    if (f.stun > 0) f.swipe = 0;
    else {
      if (f.swipe > 0) {
        const was = f.swipe; f.swipe += dt; if (was < .4 && f.swipe >= .4 && d < 2.35 && Math.abs(facing(f, hero)) < 1 && together(f, hero) && hero.y < 1.1) hurt(hero, f, 13, {});
        if (f.swipe > .85) { f.swipe = 0; f.cool = .5 + Math.random() * .7; } if (d > 1.3 && f.swipe < .42) { vx = dx / d * 3; vz = dz / d * 3; }
      } else if (d < 2.1 && f.cool <= 0) f.swipe = .001;
      else if (d > 1.55) [vx, vz] = steer(f, hero.x, hero.z, f.hunt < 1.2 ? 3.9 : 5.35);
      else { vx = dz / d * f.side * 1.4; vz = -dx / d * f.side * 1.4; }
    }
    if (hero.down > 0 || !reachable(hero) || f.hunt > 45 || (!inDarkwood(hero.x, hero.z, 16) && d > 5)) { f.state = 'flee'; f.clock = 8; f.angry = false; f.swipe = 0; }
  } else if (f.state === 'flee') {
    f.angry = false; f.prey = null; const a = Math.atan2(-dx, -dz) + Math.sin(f.clock * 1.3) * .5; [vx, vz] = steer(f, f.x + Math.sin(a) * 9, f.z + Math.cos(a) * 9, 5.8); face = Math.atan2(vx, vz); turn = 9;
    if (d > 38 || f.clock <= 0) fiendVanish(f, 26 + Math.random() * 30);
  }
  turnTo(f, face, dt * turn);
  if (f.state !== 'peek') { const k = Math.min(1, dt * 7); f.vx += (vx - f.vx) * k; f.vz += (vz - f.vz) * k; f.x += f.vx * dt; f.z += f.vz * dt; f.speed = Math.hypot(f.vx, f.vz); fall(f, dt); slide(f, dt); collide(f); }
  else { f.vx = f.vz = 0; f.speed = 0; }
}
// The spot behind its tree, as seen by the player, and how far it leans out past the trunk.
function hide(f) { const [x, z, r] = f.tree, dx = x - hero.x, dz = z - hero.z, d = Math.hypot(dx, dz) || 1, o = f.out * (r + .34); return [x + dx / d * (r + .42) + dz / d * o, z + dz / d * (r + .42) - dx / d * o]; }
function behind(f, k) { const [x, z] = hide(f); f.x += (x - f.x) * k; f.z += (z - f.z) * k; }
function fiendFalls(from) { if (net.guest) return; fiend.angry = false; fiend.prey = null; fiend.state = 'gone'; if (from === hero || from.friend) { deed(14, ''); toldAll('The wood is quiet again. For tonight'); } }
const toldAll = text => { note(text); };

// ----- Its body: long bones, moved by hand rather than by the villagers' walk -----
function fiendPose(a, dt, time) {
  if (a.freeze > 0) { a.freeze -= dt; dt = 0; }
  const u = a.model.userData, L1 = .42 * LANK.leg, L2 = .41 * LANK.leg, ease = r => Math.min(1, dt * r), s = a.state, P = Math.PI;
  if (net.guest) { a.riseFor = s === 'rise' ? (a.riseFor || 0) + dt : 0; if (s === 'chase' && a.prey && Math.hypot(a.prey.x - a.x, a.prey.z - a.z) < 2.1 && !(a.swipe > 0)) a.swipe = .001; if (a.swipe > 0) { a.swipe += dt; if (a.swipe > 1.3) a.swipe = 0; } }
  const cr = s === 'creep' ? 1 : 0, run = s === 'chase' || s === 'flee' ? smooth(a.speed, .6, 3.2) : 0;
  a.low += (cr - a.low) * ease(5); a.wild += (run - a.wild) * ease(9); a.high = (a.high || 0) + ((s === 'rise' ? 1 : 0) - (a.high || 0)) * ease(8); a.reel = (a.reel || 0) + ((a.stun > 0 ? 1 : 0) - (a.reel || 0)) * ease(12);
  if (dt > 0) { a.joltV += (-a.jolt * 170 - a.joltV * 13) * dt; a.jolt += a.joltV * dt; }
  a.phase += dt * (a.wild > .3 ? 8 + a.speed * 1.35 : a.speed * 2.6);
  const c = a.low * (a.dead ? 0 : 1), r = a.wild * (a.dead ? 0 : 1), still = (1 - c) * (1 - r), ph = a.phase, w = a.swipe || 0, up = w > 0 ? smooth(w, 0, .3) * (1 - smooth(w, .33, .46)) : 0, down = w > 0 ? smooth(w, .33, .46) * (1 - smooth(w, .6, .85)) : 0;
  const twitch = Math.sin(time * 1.3) > .93 ? Math.sin(time * 47) * .09 : 0, breath = Math.sin(time * 2.6), lean = -a.out * still;
  const pitch = 1.32 * c + r * (.3 + .06 * Math.sin(ph * 2)) + still * .06 - a.reel * .2, body = c * .1 + r * (.2 + .08 * Math.sin(ph * 2 + 1)) + still * (.3 + breath * .015) - a.high * .55 - up * .35 + down * .65 - a.reel * .45 - a.jolt * .8;
  let drop = 0;
  u.legs.forEach((leg, i) => {
    const q = ph + i * P, side = i ? 1 : -1, back = Math.max(0, -Math.sin(q));
    const th = c * (1.28 + .34 * Math.cos(q)) + r * (.38 + 1.05 * Math.cos(q)) + still * (.34 + (i ? .1 : -.06)) + a.high * -.2, kn = c * (2.3 + .25 * Math.sin(q)) + r * (.34 + 1.55 * back) + still * (.62 + (i ? .08 : 0)) + a.high * -.45;
    leg.hip.rotation.set(-th - pitch, 0, side * (.55 * c + .1 * still + .12 * r), 'ZXY'); leg.knee.rotation.set(Math.max(0, kn), 0, 0); leg.foot.rotation.set(th - kn + r * (.5 * back + .2) + c * .5, 0, -side * .4 * c);
    drop = Math.max(drop, (L1 * Math.cos(th) + L2 * Math.cos(th - Math.max(0, kn))) * (1 - .1 * c));
  });
  const hipY = (a.dead ? 1.2 : drop + .13) + r * .1 * Math.abs(Math.sin(ph));
  u.hips.position.set(0, hipY, c * -.25); u.hips.rotation.set(pitch, r * .22 * Math.cos(ph), c * .1 * Math.sin(ph));
  u.torso.rotation.set(body, r * -.5 * Math.cos(ph) + c * .12 * Math.cos(ph), r * .2 * Math.sin(ph) + lean * .5);
  u.head.rotation.set(-(pitch + body) * .92 + .08 * c + Math.sin(ph * 1.1) * .16 * r, twitch, (lean * .55 + r * .32 * Math.sin(ph * .5) + (still + c) * .22 * Math.sin(time * .43) + twitch) * (a.dead ? 0 : 1));
  u.arms.forEach((arm, i) => {
    const side = i ? 1 : -1, q = ph + (i ? 0 : P), lift = c ? Math.max(0, Math.sin(q)) : 0, f = Math.sin(ph * 1.13 + i * 2.1), g = Math.cos(ph * .87 + i * 1.7), hold = i === (a.out > 0 ? 0 : 1) ? Math.abs(a.out) * still : 0;
    let x = c * (-pitch - body + .62 + .42 * Math.cos(q)) + r * (-1.35 + 1.75 * f) + still * (-.12 - .3 + breath * .02) - a.high * 1.7 - up * 2.4 - down * .5 + a.reel * .6, z = c * .5 + r * (.55 + .6 * g) + still * .1 + a.high * .75 + up * .4 + a.reel * .8, e = c * (-1.25 - .3 * lift) + r * (-.75 + .7 * Math.sin(ph * 1.6 + i * 2.6)) + still * -.42 - a.high * .5 - up * .7 - down * .15;
    x += hold * -1.25; z += hold * .3; e += hold * -.55;
    arm.shoulder.rotation.set(x, 0, side * z); arm.elbow.rotation.set(Math.min(-.02, e), 0, 0); arm.wrist.rotation.set(r * .7 * Math.sin(ph * 2.1 + i) - c * 1.05 + hold * .5, 0, 0);
    const curl = .12 + still * (.18 + .12 * Math.sin(time * 5 + i * 2)) + a.high * -.2 + up * .3; arm.fingers.rotation.z = -side * curl; arm.tips.rotation.z = -side * (curl + .25);
  });
  const F = u.face; F.lids.forEach(l => l.scale.setScalar(a.dead ? 1 : .0001)); F.gape.scale.setScalar(.0001); F.tears.scale.setScalar(.0001); F.lips.forEach(l => l.scale.setScalar(.0001));
  F.brows.forEach((b, i) => { b.position.y = .163 + .006 * Math.sin(time * 1.9 + i); b.rotation.z = (i ? 1 : -1) * (a.high + r ? -.12 : .1); });
  a.group.position.set(a.x, a.y + (a.base || 0), a.z); a.group.rotation.set(0, a.heading, 0, 'XYZ');
  if (a.dead) fallDead(a, dt);
  smearLimbs(a, dt, 0);
}

// ----- What you hear -----
// The recorded birdsong, played at the wrong speed, cut short, and answered by something that is not a duck.
function wrongBird(near) {
  const t = sound.ctx.currentTime, kind = Math.floor(Math.random() * 4);
  const chirp = (rate, at, long, loud) => setTimeout(() => { const s = play('birds', near * loud, rate); if (!s) return; const n = sound.ctx.currentTime; s.source.playbackRate.setTargetAtTime(rate * (.6 + Math.random() * .35), n + long * .45, .1); s.gain.gain.setTargetAtTime(0, n + long, .05); s.source.stop(n + long + .5); }, at * 1000);
  if (kind === 0) { chirp(.52, 0, .8, 1); chirp(.52, 1.15, .8, 1); chirp(.43, 2.3, 1.4, 1); }
  else if (kind === 1) { chirp(1.75, 0, .22, .8); chirp(1.75, .4, .22, .8); chirp(.4, .95, 1.5, 1); }
  else if (kind === 2) { for (const [r, at] of [[.44, 0], [.44, .55], [.33, 1.4]]) setTimeout(() => play('quack', near * .55, r), at * 1000); }
  else { chirp(.75, 0, .5, .9); setTimeout(() => play('quack', near * .4, .36), 900); }
}
function fiendVoice(dt) {
  const f = fiend; if (!sound.ctx || !sound.on || f.inside || f.dead) { f.heardState = f.state; return; }
  const near = Math.min(.85, nearness(f.x, f.z, 46) * 1.25);
  if (f.state === 'rise' && f.heardState !== 'rise') { play('quack', .9, .3); play('birds', .5, 2.3)?.gain.gain.setTargetAtTime(0, sound.ctx.currentTime + 1, .2); setTimeout(() => play('quack', .8, .24), 260); }
  f.heardState = f.state; f.call -= dt;
  if (f.call <= 0) { if (hunting(f)) { play('quack', near * .7, .32 + Math.random() * .3); f.call = .5 + Math.random() * .9; } else { wrongBird(near); f.call = 4.5 + Math.random() * 5; } }
}

// ----- Through your own eyes -----
function throughTheirEyes(look, dt, time) {
  const f = fiend, hunted = !menu && !seat && f.prey === mine && hunting(f) && !f.inside && !f.dead && mine.down <= 0;
  if (hunted && !eyes.on) { eyes.on = true; eyes.turn = .7; pitch = .2; if (!eyes.told) { eyes.told = true; tell(touching ? 'It has seen you. Fight or run!' : 'It has seen you. Fight or run! Click once to look with the mouse'); } }
  eyes.off = hunted ? 0 : eyes.off + dt;
  if (eyes.on && (eyes.off > 1.1 || mine.down > 0)) { eyes.on = false; pitch = Math.max(pitch, .22); if (document.pointerLockElement) document.exitPointerLock(); }
  if (eyes.on && eyes.turn > 0) { eyes.turn -= dt; yaw += Math.atan2(Math.sin(Math.atan2(mine.x - f.x, mine.z - f.z) - yaw), Math.cos(Math.atan2(mine.x - f.x, mine.z - f.z) - yaw)) * Math.min(1, dt * 9); }
  eyes.k = clamp(eyes.k + (eyes.on ? 3.4 : -2.6) * dt, 0, 1); const k = eyes.k * eyes.k * (3 - 2 * eyes.k), u = mine.model.userData;
  u.head.scale.setScalar(k > .82 && !mine.dead ? .001 : 1); if (u.cape) u.cape[0].scale.setScalar(k > .82 ? .001 : 1);
  const fov = 55 + 15 * k; if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (k <= 0) return;
  const step = mine.speed > .3 && mine.y === 0 ? Math.sin(mine.phase * 2) * .016 * Math.min(2, mine.speed / 2) : 0, tilt = pitch - .2, low = mine.move === 'roll' ? Math.sin(clamp(mine.t / .9, 0, 1) * Math.PI) * .75 : mine.guard ? .06 : 0;
  const eye = V(mine.x - Math.sin(yaw) * .13, (mine.base || 0) + mine.y + 1.66 + step - low, mine.z - Math.cos(yaw) * .13), to = V(eye.x - Math.sin(yaw) * Math.cos(tilt), eye.y - Math.sin(tilt), eye.z - Math.cos(yaw) * Math.cos(tilt));
  const from = camera.position.clone(), aim = look.clone().sub(from).normalize().lerp(to.sub(eye), k); camera.position.lerpVectors(from, eye, k); look.copy(camera.position).add(aim); camera.lookAt(look); sky.position.set(camera.position.x, camera.position.y - 1.5, camera.position.z);
}

// ----- Leaning out from the wizard's lookout: the whole map, nothing in the way -----
const glass = { on: false, k: 0 };
const atRail = () => mine.tower && mine.tower.zone === 'rim' && !(mine.down > 0);
function lookOut() { glass.on = !glass.on; if (glass.on) { yaw = Math.atan2(PEAK.x - mine.x, PEAK.z - mine.z); pitch = .34; glass.zoom = 60; } }
function glassView(look, dt) {
  if (glass.on && (!atRail() || menu || mine.speed > .6 || mine.move)) glass.on = false;
  glass.k = clamp(glass.k + (glass.on ? 1.8 : -2.6) * dt, 0, 1); if (glass.k <= 0) return;
  const k = glass.k * glass.k * (3 - 2 * glass.k), dx = -Math.sin(yaw), dz = -Math.cos(yaw), eye = V(PEAK.x + dx * 10.4, TOWER.deck + 2.3, PEAK.z + dz * 10.4), from = camera.position.clone();
  const aim = look.clone().sub(from).normalize().lerp(V(dx * Math.cos(pitch), -Math.sin(pitch), dz * Math.cos(pitch)), k); camera.position.lerpVectors(from, eye, k); look.copy(camera.position).add(aim); camera.lookAt(look); camera.fov = 55 + (glass.zoom - 55) * k; camera.updateProjectionMatrix(); sky.position.copy(camera.position);
}
