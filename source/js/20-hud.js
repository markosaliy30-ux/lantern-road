// ---------- Sparks and health bars ----------
// Sparks and dust: one small pool of square specks, drawn together.
const BITS = 260, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), BITS);
bits.frustumCulled = false; bits.visible = false; scene.add(bits);
const specks = Array.from({ length: BITS }, () => ({ p: V(0, -9, 0), v: V(0, 0, 0), life: 0, size: 0, blood: false, floor: null }));
let nextBit = 0;
function burst(at, color, count, force) {
  for (let i = 0; i < count; i++) {
    const b = specks[nextBit], a = Math.random() * 6.3, up = Math.random();
    b.p.copy(at); b.v.set(Math.cos(a), up * 1.3 - .2, Math.sin(a)).multiplyScalar(force * (.4 + Math.random() * .7));
    b.blood = false; b.life = .25 + Math.random() * .3; b.size = .018 + Math.random() * .022;
    bits.setColorAt(nextBit, tint(color, .6 + Math.random() * .4)); nextBit = (nextBit + 1) % BITS;
  }
  bits.instanceColor.needsUpdate = true;
}
// How high the surface is here: cobbles stand a little above the earth.
const floorAt = (x, z) => x < VALE.edge ? groundAt(x, z) + .02 : mine.cave ? caveFloor(x, z) + .014 : lakeGap(x, z) < 0 ? LAKE.y : Math.abs(x) < STREET ? .07 : Math.abs(x) < 12.3 && z > -52.3 && z < -29.8 ? .05 : .014;
// Blood: small drops thrown the way the blow was going. Where they land they leave pixel spots that dry up.
const SPOTS = 90, spotGeo = merge([[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [2, 0], [-1, -2], [0, 3]].map(([x, z]) => new THREE.PlaneGeometry(1.02, 1.02).rotateX(-Math.PI / 2).translate(x, 0, z)));
const spots = new THREE.InstancedMesh(spotGeo, new THREE.MeshLambertMaterial({ color: 0x5e0a08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), SPOTS);
spots.frustumCulled = false; spots.visible = false; spots.receiveShadow = true; scene.add(spots);
const stains = Array.from({ length: SPOTS }, () => ({ p: V(0, -9, 0), turn: 0, size: 0, age: 99 }));
let nextStain = 0;
function bleed(at, way, count, push = 1) {
  for (let i = 0; i < count; i++) {
    const b = specks[nextBit], a = way + (Math.random() - .5) * 1.5, force = (1 + Math.random() * 2.2) * push;
    b.p.copy(at); b.v.set(Math.sin(a) * force, .4 + Math.random() * 1.8 * push, Math.cos(a) * force); b.floor = indoors ? (hero.storey === 'upper' ? STOREY : 0) + SILL + .004 : null;
    b.life = 1.2; b.size = .018 + Math.random() * .024; b.blood = i % 3 === 0 ? 'spot' : 'drop';
    bits.setColorAt(nextBit, tint(0x8e0f0b, .7 + Math.random() * .5)); nextBit = (nextBit + 1) % BITS;
  }
  bits.instanceColor.needsUpdate = true;
}
function updateStains(dt) {
  spots.visible = stains.some(s => s.age < 24);
  if (!spots.visible) return;
  stains.forEach((s, i) => { s.age += dt; spots.setMatrixAt(i, matrix(s.p, s.turn, s.age < 24 ? s.size * Math.min(1, s.age * 9 + .3) * (1 - smooth(s.age, 17, 24)) : 0)); });
  spots.instanceMatrix.needsUpdate = true;
}
function updateBits(dt) {
  updateStains(dt); updateGore(dt);
  bits.visible = specks.some(b => b.life > 0);
  if (!bits.visible) return;
  specks.forEach((b, i) => {
    b.life -= dt; b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt);
    if (b.blood && b.life > 0 && b.p.y < (b.floor ?? floorAt(b.p.x, b.p.z))) {   // a drop reaches the ground
      if (b.blood === 'spot') { Object.assign(stains[nextStain], { turn: Math.random() * 6, size: .012 + Math.random() * .014, age: 0 }).p.set(b.p.x, b.floor ?? floorAt(b.p.x, b.p.z), b.p.z); nextStain = (nextStain + 1) % SPOTS; }
      b.life = 0; b.blood = false;
    }
    const low = mine.cave || b.p.y < 0 ? floorAt(b.p.x, b.p.z) + .016 : .03;    // hook: mere
    if (b.p.y < low) { b.p.y = low; b.v.multiplyScalar(.4); }
    bits.setMatrixAt(i, matrix(b.p, 0, b.life > 0 ? b.size * Math.min(1, b.life * 6) : 0));
  });
  bits.instanceMatrix.needsUpdate = true;
}
const bars = npcs.map(() => {
  const el = document.createElement('div');
  el.className = 'bar'; el.innerHTML = '<i></i>'; el.hidden = true;
  document.body.appendChild(el);
  return el;
});
const bubbles = npcs.map(() => {
  const el = document.createElement('div');
  el.className = 'say'; el.hidden = true;
  document.body.appendChild(el);
  return el;
});
// Change something on the page only when it really changed: every write makes the browser look at its layout again.
const shown = new WeakMap();
function show2(el, key, value) {
  let was = shown.get(el); if (!was) shown.set(el, was = {}); if (was[key] === value) return; was[key] = value;
  if (key === 'hidden') el.hidden = value; else if (key === 'text') el.textContent = value; else el.style[key] = value;
}
const healthBar = $('health').firstElementChild, spotAt = V(0, 0, 0), share = v => Math.round(v * 200) / 2 + '%';
function updateBars() {
  updateTags(); updatePrompt();
  show2(healthBar, 'width', share(hero.hp / hero.max));
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i], show = (n.angry || n.hp < n.max) && n.group.visible && !n.inside && !n.dead && !n.boss;
    const b = bubbles[i], talks = n.talk > 0 && !n.boss && n.group.visible, foot = (n.base || 0) + n.y;
    const p = show && !(n.fiend && (seizing(n) || n.state === 'peek')) && onScreen(spotAt.set(n.x, foot + (n.tall || 2.05), n.z)), bar = show && p.z <= 1; show2(bars[i], 'hidden', !bar);
    if (bar) {
      show2(bars[i], 'transform', `translate(${Math.round((p.x + 1) / 2 * innerWidth - 25)}px,${Math.round((1 - p.y) / 2 * innerHeight)}px)`);
      show2(bars[i].firstElementChild, 'width', share(n.hp / n.max));
    }
    const q = talks && onScreen(spotAt.set(n.x, foot + 2.2, n.z)), speaks = talks && q.z <= 1; show2(b, 'hidden', !speaks);
    if (speaks) {
      show2(b, 'text', n.words);
      const bx = clamp((q.x + 1) / 2 * innerWidth, 140, innerWidth - 140), by = Math.max(bx > innerWidth - 290 ? 176 : 40, (1 - q.y) / 2 * innerHeight);   // on screen, and clear of the honour panel
      show2(b, 'transform', `translate(-50%,-100%) translate(${Math.round(bx)}px,${Math.round(by)}px)`);
    }
  }
}

