// ---------- Ponds, pond plants and ducks ----------
const WATER = -.14;
const ripples = { value: Array.from({ length: 12 }, () => new THREE.Vector4(999, 999, 0, 0)) };
const waterMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { ...HILLS, uTime: wind, uDucks: ripples, uLight: daylight, uTop: skyLook.top, fogColor: { value: scene.fog.color } },
  vertexShader: `#include <hills>
    attribute float edge; varying vec3 w; varying float vEdge;
    void main(){ vEdge = edge; vec4 p = modelMatrix*vec4(position,1.0); p.y += hillAt(p.xyz).x; w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `
    uniform float uTime; uniform vec4 uDucks[12]; uniform vec3 fogColor, uLight, uTop; varying vec3 w; varying float vEdge;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    // Smooth noise with its slope, so ripples need only one lookup each.
    vec3 noise(vec2 p){
      vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f), du = 6.0*f*(1.0-f);
      float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
      return vec3(a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y, du * (vec2(b-a, c-a) + (a-b-c+d)*u.yx));
    }
    void main(){
      vec2 p = w.xz; vec2 slope = vec2(0.0);
      float gust = noise(p*.35 - uTime*.12).x;                       // patches of breeze cross the pond
      slope += noise(p*2.2 + vec2(uTime*.32, uTime*.2)).yz * .034;
      slope += noise(p*5.1 - vec2(uTime*.55, -uTime*.4)).yz * .03 * (.35 + gust);
      slope += noise(p*12.0 + vec2(uTime*.9, uTime*.7)).yz * .017 * gust;
      for (int i = 0; i < 12; i++) {                                  // rings and wake around each duck
        vec4 d = uDucks[i]; vec2 q = p - d.xy; float r = length(q);
        if (r > 2.6) continue;
        vec2 dir = vec2(sin(d.w), cos(d.w)); float back = -dot(q, dir), side = abs(dot(q, vec2(dir.y, -dir.x)));
        float vee = exp(-pow((side - back*.42 - .1)*9.0, 2.0)) * step(0.0, back) * exp(-back*1.1) * smoothstep(.25, .9, d.z);
        slope += q/max(r,.01) * cos(r*21.0 - uTime*8.0) * .1 * d.z * exp(-r*2.3) * smoothstep(.1,.3,r);
        slope += vec2(dir.y, -dir.x) * sign(dot(q, vec2(dir.y, -dir.x))) * vee * .3;
      }
      vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
      vec3 view = normalize(cameraPosition - w), r = reflect(-view, n);
      float f = .03 + .97*pow(1.0 - max(dot(view,n),0.0), 4.2);
      vec3 sky = mix(fogColor * 1.03, uTop, smoothstep(0.0,.6,r.y));
      float az = atan(r.x, r.z), trees = .16 + .07*sin(az*9.0) + .05*sin(az*23.0+1.0) + .02*sin(az*61.0);
      sky = mix(vec3(.022,.04,.014)*(1.0 + r.y*4.0)*uLight, sky, smoothstep(trees-.035, trees+.035, r.y));   // reflected tree line
      float shallow = smoothstep(.62, 1.0, vEdge);
      vec3 body = mix(vec3(.010,.034,.026), vec3(.085,.085,.035), shallow) * uLight;
      vec3 c = mix(body, sky, f);
      vec3 s = normalize(vec3(.68,.42,.36));
      c += vec3(1.0,.72,.38) * (pow(max(dot(r,s),0.0), 420.0) * 3.0 + pow(max(dot(r,s),0.0), 24.0) * .10);
      float lap = vEdge + (noise(p*4.0 + uTime*.25).x - .5)*.05 + sin(uTime*1.1 + p.x*2.0)*.006;
      c = mix(c, vec3(.55,.52,.42), smoothstep(.965,.985,lap) * (1.0-smoothstep(.985,1.01,lap)) * .4);  // thin line lapping the bank
      float far = smoothstep(45.0, 120.0, length(cameraPosition - w));
      gl_FragColor = vec4(mix(c, fogColor, far), mix(clamp(.86 + f, 0.0, .985), .45 + f*.55, shallow*shallow));
      #include <colorspace_fragment>
    }`
});
{
  const bedMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  waterMat.side = THREE.DoubleSide;
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rp = rockGeo.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < rp.count; i++) {
    v.fromBufferAttribute(rp, i);
    v.multiplyScalar(1 + .22 * Math.sin(v.x * 5 + v.y * 3) * Math.sin(v.z * 4));
    rp.setXYZ(i, v.x, v.y, v.z);
  }
  rockGeo.computeVertexNormals();
  const rocks = [], pebbles = [], pads = [], lilies = [], reeds = [];
  const around = (pond, a, r) => [pond.x + Math.cos(a) * r, pond.z + Math.sin(a) * r];
  for (const pond of PONDS) {
    // The bowl: rings from the bank down to the muddy middle.
    const pos = [], col = [], idx = [], N = 64, c = new THREE.Color();
    const rings = [[1, 0], [.95, -.14], [.86, -.34], [.6, -.62], [.3, -.76], [.01, -.8]];
    rings.forEach(([f, y], k) => {
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2, [x, z] = around(pond, a, rim(pond, a) * f);
        pos.push(x, y, z);
        c.set([0x5d4a2c, 0x4a3b22, 0x34331d, 0x232a18, 0x172014, 0x121a10][k]).multiplyScalar(between(.85, 1.15));
        col.push(c.r, c.g, c.b);
        if (k < rings.length - 1 && i < N) { const q = k * (N + 1) + i; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
      }
    });
    const bowl = new THREE.BufferGeometry();
    bowl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bowl.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    bowl.setIndex(idx); bowl.computeVertexNormals();
    scene.add(new THREE.Mesh(bowl, bedMat));
    const wp = [], we = [], wi = [], RINGS = [0, .35, .62, .78, .9, .975];   // a disc that knows how near its edge it is
    RINGS.forEach((f, k) => {
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2, [x, z] = around(pond, a, rim(pond, a) * f);
        wp.push(x, 0, z); we.push(f / .975);
        if (k < RINGS.length - 1 && i < N) { const q = k * (N + 1) + i; wi.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
      }
    });
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); surface.setAttribute('edge', new THREE.Float32BufferAttribute(we, 1)); surface.setIndex(wi);
    const water = new THREE.Mesh(surface, waterMat);
    water.position.y = WATER; water.renderOrder = 2; scene.add(water);

    for (let a = 0; a < 6.28; a += .9 / pond.r) {      // stones on the bank
      const [x, z] = around(pond, a, rim(pond, a) * between(.98, 1.04)), s = between(.1, .3);
      rocks.push(matrix(V(x, -.03, z), rand() * 6, V(s * 1.3, s * .65, s), between(-.2, .2), between(-.2, .2)));
    }
    for (let i = 0; i < pond.r * 22; i++) {            // pebbles in the mud and shallows
      const a = rand() * 6.3, f = between(.9, 1.05), [x, z] = around(pond, a, rim(pond, a) * f), s = between(.03, .085);
      pebbles.push(matrix(V(x, f > 1 ? 0 : (f - 1) * 2.6, z), rand() * 6, V(s * 1.3, s * .6, s)));
    }
    for (let i = 0; i < pond.r * 3; i++) {             // lily pads near the edges
      const a = rand() * 6.3, [x, z] = around(pond, a, rim(pond, a) * between(.6, .86));
      pads.push(matrix(V(x, WATER + .008 + i * .0003, z), rand() * 6.3, between(.13, .26)));
      if (i % 4 === 0) lilies.push(matrix(V(x, WATER + .02, z), rand() * 6, between(.8, 1.3)));
    }
    for (let c2 = 0; c2 < pond.r * 1.6; c2++) {        // clumps of reeds and cattails
      const a = rand() * 6.3, [x, z] = around(pond, a, rim(pond, a) * between(.86, .99));
      for (let i = 0; i < 9; i++) reeds.push(matrix(V(x + between(-.3, .3), -.3, z + between(-.3, .3)), rand() * 6.3, between(.7, 1.25)));
    }
  }
  // Round the great lake: beds of reeds with gaps between them, boulders, and shingle where the grass stops.
  aside(828, () => {
    for (let i = 0; i < 2600; i++) {
      const x = between(-278, -194), z = between(-32, 88), gap = lakeGap(x, z); if (gap < -3 || gap > 2) continue;
      const landing = x > -210 && Math.abs(z - 27) < 7, bed = Math.sin(x * .13 + z * .19) + Math.sin(z * .31 - x * .07) * .6, y = lakeBed(x, z);
      if (!landing && gap < .8 && bed > -.25 && rand() < .75) for (let k = 0; k < 8; k++) { const X = x + between(-.45, .45), Z = z + between(-.45, .45); reeds.push(matrix(V(X, lakeBed(X, Z) - .05, Z), rand() * 6.3, between(1, 1.7))); }
      else if (rand() < .16) { const s = between(.12, .5); rocks.push(matrix(V(x, y - s * .12, z), rand() * 6, V(s * 1.3, s * .7, s), between(-.2, .2), between(-.2, .2))); if (s > .4 && gap > 0) solids.push([x, z, s]); }
      else for (let k = 0; k < 5; k++) { const X = x + between(-.6, .6), Z = z + between(-.6, .6), s = between(.04, .11); pebbles.push(matrix(V(X, lakeBed(X, Z), Z), rand() * 6, V(s * 1.3, s * .6, s))); }
    }
  });
  scattered(rockGeo, new THREE.MeshLambertMaterial({ color: 0x76746a, flatShading: true }), rocks, true);
  scattered(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x7d776a, flatShading: true }), pebbles);
  const pad = new THREE.CircleGeometry(1, 18, .25, Math.PI * 2 - .5).rotateX(-Math.PI / 2);
  instanced(pad, new THREE.MeshLambertMaterial({ color: 0x3f7a30, side: THREE.DoubleSide }), pads).renderOrder = 3;
  const bloom = [paint(new THREE.SphereGeometry(.025, 8, 6).translate(0, .04, 0), 0xf5c518)];
  for (const [n, len, lift, color] of [[9, .12, .03, 0xf6d9e4], [7, .09, .07, 0xfbeef3]]) for (let i = 0; i < n; i++)
    bloom.push(paint(new THREE.SphereGeometry(1, 5, 3).scale(.028, .009, len / 2).translate(0, 0, len / 2)
      .rotateX(-Math.atan(lift / len) * 1.6).rotateY(i / n * 6.283), color));
  instanced(merge(bloom), new THREE.MeshLambertMaterial({ vertexColors: true }), lilies);
  const reed = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.PlaneGeometry(.03, 1, 1, 4).translate(0, .5, 0), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k); p.setX(k, p.getX(k) * (1 - t * .9)); p.setZ(k, t * t * .22); }
    g.computeVertexNormals(); g.rotateY(i * 1.7).translate(Math.cos(i * 2) * .06, 0, Math.sin(i * 2) * .06);
    reed.push(paint(g, (x, y) => new THREE.Color(0x3b6422).lerp(new THREE.Color(0xa9b453), y)));
  }
  reed.push(paint(limb(V(0, 0, 0), V(0, 1.15, 0), .008, .005), 0x76803a),
    paint(new THREE.CapsuleGeometry(.024, .15, 1, 6).translate(0, 1.0, 0), 0x5b361c));
  tileKit.reed = merge(reed);                          // hook: nature
  scattered(merge(reed), windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.1, .07, false, false, 'plant'), reeds);
}

// A smooth duck-shaped surface along the z axis: slices of [along, halfWidth, halfHeight, height].
function hull(rings, color) {
  const g = loft(rings.map(([s, w, h, y]) => [s, w, h, -y]), { seg: 24, sub: 3 }).rotateX(Math.PI / 2);
  return paint(g, color);
}
const duckMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide });
function makeDuck(drake, baby) {
  const n = (x, y, z) => .8 + .4 * Math.abs(Math.sin(x * 171 + z * 93) * Math.sin(y * 133 + z * 57));  // feather speckle
  const c = new THREE.Color();
  const tone = (hex, x, y, z) => c.set(hex).multiplyScalar(baby ? 1 : n(x, y, z)).clone();
  const coat = (x, y, z) => {
    if (baby) return c.set(0xd8bc66).lerp(new THREE.Color(0x73602f), smooth(y, .045, .12)).clone();   // soft down
    if (!drake) return tone(y < 0 ? 0xb29a73 : Math.sin(z * 120 + x * 60) > .3 ? 0x4f3822 : 0x9c7c50, x, y, z);
    if (z < -.19) return tone(0x171a18, x, y, z);
    if (z > .14) return tone(0x5e2b1c, x, y, z);       // chestnut chest
    return tone(y > .09 ? 0x76695a : 0xbdbab2, x, y, z);
  };
  // The duck is one mesh; bones move the body, neck, head, wings and feet.
  const duck = new THREE.Group(), bones = [], pieces = [];
  const bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  const add = (b, geo) => {
    duck.updateMatrixWorld(true); geo.applyMatrix4(b.matrixWorld); geo.deleteAttribute('uv');
    const n = geo.attributes.position.count, id = bones.indexOf(b);
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : id), 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 1), 4));
    pieces.push(geo.index ? geo.toNonIndexed() : geo);
  };
  const body = bone(duck, 0, 0, 0);
  add(body, hull([[-.3, .008, .006, .13], [-.26, .045, .022, .11], [-.2, .09, .06, .075], [-.09, .13, .095, .045], [.03, .137, .105, .04],
    [.13, .118, .098, .045], [.2, .075, .075, .055], [.235, .02, .025, .065]], coat));
  // Folded wings: shoulder feathers, a blue-and-white bar, then long dark tips.
  const wings = baby ? [] : [-1, 1].map(side => {
    const w = bone(body, side * .1, .1, .1);
    const feather = (rings, color) => add(w, hull(rings, color).translate(side * .012, -.1, -.1));
    feather([[-.2, .014, .03, .098], [-.12, .026, .05, .088], [-.02, .03, .064, .078], [.08, .026, .052, .068], [.15, .006, .012, .065]],
      (x, y, z) => z < -.075 && y < .1 ? (z < -.145 || z > -.09 ? c.set(0xeeeae0).clone() : c.set(0x2a4fb0).clone()) : tone(Math.sin(z * 95) > .55 ? (drake ? 0x5f554a : 0x4f3822) : drake ? 0x8b8074 : 0x86663f, x, y, z));
    feather([[-.34, .003, .004, .128], [-.26, .012, .016, .117], [-.17, .018, .027, .106], [-.1, .012, .02, .1]], (x, y, z) => tone(0x2c251f, x, y, z));
    return w;
  });
  if (drake) add(body, paint(new THREE.TorusGeometry(.028, .007, 6, 12, 4.4).rotateY(Math.PI / 2).translate(0, .155, -.25), 0x0d1010));
  const neck = bone(body, 0, .085, .16);
  const curve = new THREE.CatmullRomCurve3([V(0, -.03, -.02), V(0, .06, .035), V(0, .125, .025), V(0, .165, .045)]);
  const tube = new THREE.TubeGeometry(curve, 12, .036, 14);
  const tp = tube.attributes.position, q = V(0, 0, 0);
  for (let k = 0; k < tp.count; k++) {
    const t = Math.floor(k / 15) / 12, mid = curve.getPointAt(t);
    q.fromBufferAttribute(tp, k).sub(mid).multiplyScalar(1 + 1.15 * Math.pow(1 - t, 2.2)).add(mid);
    tp.setXYZ(k, q.x, q.y, q.z);
  }
  tube.computeVertexNormals();
  add(neck, paint(tube, (x, y, z) => drake && !baby ? (y > .09 ? tone(0x0f6b45, x, y, z) : y > .068 ? c.set(0xf2f0e8).clone() : tone(0x5e2b1c, x, y, z)) : coat(x, y + .1, z)));
  const head = bone(neck, 0, .17, .048);
  add(head, hull([[-.06, .006, .006, 0], [-.045, .036, .038, 0], [-.005, .05, .052, .006], [.035, .043, .044, .004], [.065, .026, .024, -.008], [.078, .012, .01, -.012]],
    (x, y, z) => baby ? c.set(0xdcc06a).lerp(new THREE.Color(0x66532a), Math.max(smooth(y, .012, .04), 1 - smooth(Math.abs(y - .012), .003, .013))).clone() : drake ? tone(0x0f6b45, x, y, z)
      : tone(Math.abs(y - .012) < .008 ? 0x3d2b1a : 0xb0905f, x, y, z)));
  add(head, hull([[.06, .024, .017, -.01], [.095, .022, .009, -.017], [.128, .019, .006, -.022], [.145, .007, .003, -.023]],
    () => c.set(baby ? 0x6d5138 : drake ? 0xdba51c : 0xc97a22).clone()));
  for (const s of [-1, 1]) add(head, paint(new THREE.SphereGeometry(.0085, 8, 6).translate(s * .043, .016, .028), 0x050403));
  for (const s of [-1, 1]) add(head, paint(new THREE.SphereGeometry(.0026, 5, 4).translate(s * .0505, .0205, .032), 0xffffff));   // a glint in the eye
  const feet = [-1, 1].map(s => {                      // orange webbed feet, seen through the water
    const leg = bone(body, s * .06, -.03, -.06);
    add(leg, paint(limb(V(0, 0, 0), V(0, -.1, 0), .012, .01), 0xd8701c));
    add(leg, paint(new THREE.CircleGeometry(.055, 3, -.52, 1.04).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(0, -.1, .04), 0xd8701c));
    return leg;
  });
  duck.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(mergeGeometries(pieces), duckMat);
  const whole = mesh.geometry, plain = coarse(whole, .05); mesh.onAway = d => { mesh.visible = d < 80; mesh.geometry = d < 22 ? whole : plain; };
  duck.add(mesh); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(V(0, .1, 0), .55); mesh.castShadow = true;
  if (baby) head.scale.setScalar(1.25);                // ducklings have big heads
  scene.add(duck);
  return { duck, mesh, body, neck, head, feet, wings };
}
const ducks = [];
function addDuck(pond, drake, mother) {
  const d = makeDuck(drake, !!mother);
  Object.assign(d, {
    pond, mother, drake, size: mother ? .48 : 1.05, x: pond.x + between(-2, 2), z: pond.z + between(-2, 2), dir: rand() * 6.3,
    speed: 0, tx: pond.x, tz: pond.z, think: rand() * 3, act: 'swim', until: 0, phase: rand() * 9, dip: 0
  });
  if (mother) { d.x = mother.x + between(-.4, .4); d.z = mother.z + between(-.4, .4); }
  d.duck.scale.setScalar(d.size);
  ducks.push(d);
  return d;
}
addDuck(PONDS[0], true); addDuck(PONDS[0], false); addDuck(PONDS[0], true);
const hen = addDuck(PONDS[1], false); addDuck(PONDS[1], true);
for (let i = 0; i < 4; i++) addDuck(PONDS[1], false, hen);
addDuck(PONDS[2], true); addDuck(PONDS[2], false);

const crumbs = { x: 0, z: 0, until: -1 };                // where bread was last thrown
const inside = (pond, x, z, margin) => Math.hypot(x - pond.x, z - pond.z) < rim(pond, Math.atan2(z - pond.z, x - pond.x)) - margin;
function updateDucks(dt, time, player) {
  let follow = 0;
  ducks.forEach((d, i) => {
    d.mesh.onAway(Math.hypot(d.x - camera.position.x, d.z - camera.position.z));
    const p = d.pond, scared = Math.hypot(player.x - d.x, player.z - d.z) < rim(p, 0) * .45 + 1.6 && !d.mother;
    d.think -= dt;
    if (d.mother) {                                    // ducklings trail their mother in a line
      const back = .3 + .23 * follow++;
      d.tx = d.mother.x - Math.sin(d.mother.dir) * back; d.tz = d.mother.z - Math.cos(d.mother.dir) * back;
      d.act = 'swim';
    } else if (scared) {
      const a = Math.atan2(d.z - player.z, d.x - player.x);
      d.tx = p.x + Math.cos(a) * p.r * .55; d.tz = p.z + Math.sin(a) * p.r * .55; d.act = 'swim';
    } else if (time < crumbs.until && p === PONDS[0]) {   // hurry over for bread, then peck at it
      const a = i * 2.4; d.tx = crumbs.x + Math.cos(a) * .35; d.tz = crumbs.z + Math.sin(a) * .35;
      d.act = Math.hypot(d.tx - d.x, d.tz - d.z) < .45 ? 'peck' : 'swim';
    } else if (d.think <= 0) {                         // pick something new to do
      const roll = rand();
      d.think = between(2.5, 7);
      d.act = d === hen ? 'swim' : roll < .2 ? 'dabble' : roll < .34 ? 'preen' : roll < .43 ? 'rest' : roll < .52 ? 'flap' : 'swim';
      if (d.act === 'flap') d.think = 1.6;
      const a = rand() * 6.3, r = Math.sqrt(rand()) * rim(p, a) * .68;
      d.tx = p.x + Math.cos(a) * r; d.tz = p.z + Math.sin(a) * r;
    }
    const gap = Math.hypot(d.tx - d.x, d.tz - d.z);
    let want = 0, steer = d.dir;
    if (d.act === 'swim' && gap > .2) {
      // Paddle in bursts, then glide.
      want = d.mother ? clamp(gap * 1.4, 0, .7) : scared ? .85 : .3 * (.65 + .5 * Math.max(0, Math.sin(time * 1.7 + d.phase)));
      let vx = (d.tx - d.x) / gap, vz = (d.tz - d.z) / gap;
      for (const o of ducks) {                         // keep a little space
        const q = Math.hypot(d.x - o.x, d.z - o.z);
        if (o !== d && o.pond === p && q < .55 * d.size && q > .001) { vx += (d.x - o.x) / q * 1.4; vz += (d.z - o.z) / q * 1.4; }
      }
      steer = Math.atan2(vx, vz);
    }
    d.speed += (want - d.speed) * Math.min(1, dt * 1.4);
    const turn = Math.atan2(Math.sin(steer - d.dir), Math.cos(steer - d.dir));
    d.dir += clamp(turn, -dt * 1.8, dt * 1.8);
    const nx = d.x + Math.sin(d.dir) * d.speed * dt, nz = d.z + Math.cos(d.dir) * d.speed * dt;
    if (inside(p, nx, nz, .55)) { d.x = nx; d.z = nz; } else { d.tx = p.x; d.tz = p.z; d.dir += dt * 1.8; }

    d.dip += ((d.act === 'dabble' ? 1 : 0) - d.dip) * Math.min(1, dt * 2.5);
    const paddle = d.speed * 22;
    d.duck.position.set(d.x, WATER + .012 * d.size + Math.sin(time * 2.1 + d.phase) * .007, d.z);
    d.duck.rotation.y = d.dir;
    d.body.rotation.set(d.dip * 1.35 + Math.sin(time * 2.4 + d.phase) * .025, 0, Math.sin(time * paddle * .5 + d.phase) * .045 * Math.min(1, d.speed * 3) - turn * d.speed * .12);
    // Now and then one rears up and beats its wings.
    d.rise = (d.rise || 0) + ((d.act === 'flap' ? 1 : 0) - (d.rise || 0)) * Math.min(1, dt * 6);
    d.body.rotation.x -= d.rise * .75; d.body.position.y = d.dip * .02 + d.rise * .07;
    d.wings.forEach((w, k) => w.rotation.set(0, (k ? 1 : -1) * d.rise * 1.1, (k ? 1 : -1) * d.rise * (.7 + Math.sin(time * 34) * .75)));
    d.body.rotation.y = Math.sin(time * 16 + d.phase) * .09 * smooth(Math.sin(time * .5 + d.phase), .93, 1);   // tail waggle
    const preen = d.act === 'preen';
    d.neck.rotation.x = d.dip * .9 + Math.sin(time * paddle * .5) * .08 * d.speed + (d.act === 'rest' ? -.35 : 0) + (d.act === 'peck' ? .75 + Math.sin(time * 7 + d.phase) * .45 : 0) - d.rise * .2 + (preen ? .25 : 0);
    d.neck.rotation.y += ((preen ? 1.1 : Math.sin(time * .7 + d.phase) * .25) - d.neck.rotation.y) * Math.min(1, dt * 3);
    d.head.rotation.y = preen ? 1.3 + Math.sin(time * 13) * .18 : Math.sin(time * 1.3 + d.phase) * .15;
    d.head.rotation.x = preen ? .75 + Math.sin(time * 9) * .12 : -d.neck.rotation.x * .6;
    d.feet.forEach((f, k) => f.rotation.x = Math.sin(time * (paddle + d.dip * 9) + k * Math.PI) * (.55 * Math.min(1, d.speed * 3 + d.dip)) + .2);
    if (i < 12) ripples.value[i].set(d.x, d.z, (.25 + d.speed * 2.2 + d.dip + d.rise * 1.2) * d.size, d.dir);
  });
}

