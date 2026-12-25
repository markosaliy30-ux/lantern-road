// ---------- The end of days: under the rock ----------
// Only the caves are deep enough. Whoever is in one (a.cave) when the wave reaches the place lives, player, villager or beast.
// Everybody's own screen decides about its own player; the others see it by whether they get up. The film is 22g, the deaths are 22h.
const CAVE_MOUTHS = [[HOLE.x, HOLE.z], [LAKE.x, LAKE.z], [MARCH.sites.emerald.x, MARCH.sites.emerald.z]];      // where one can go down; another cave: push it here
const refuge = { at: null, told: 0, stones: 0, dust: null, glow: 0 };
const underRock = a => !!a.cave || a === mine && crawl.way < 0;      // crawling in counts
function mouthNear() { let best = null, gap = Infinity; for (const m of CAVE_MOUTHS) { const d = Math.hypot(m[0] - mine.x, m[1] - mine.z); if (d < gap) { gap = d; best = m; } } return { gap, at: best }; }
// Near enough to run for it, or safe already: then there is no film before your eyes, but your own way in front of you.
const ownEyes = () => !OWNER.key && !(mine.down > 0) && (underRock(mine) || !mine.house && !mine.tower && mine.x > VALE.edge && mouthNear().gap < 120);
const faint = () => mine.cave && !nukeShow.film ? .4 : 1;      // how loud it is down there
function holdMe() { doomsday.spared = true; refuge.at = nukeShow.film ? NUKE.free + .3 : doomsday.t; refuge.told = 0; refuge.stones = 0; }
function hearSurvivors(list) {                          // a guest: whom the host counts among the living
  if (!Array.isArray(list) || !doomsday.done) return; const alive = new Set(list);
  npcs.forEach((n, i) => { if (n.holy) return; const fell = doomsday.kept.has(n); if (alive.has(i) && fell && doomsday.kept.get(n)) { comeBack(n, doomsday.kept.get(n)); doomsday.kept.delete(n); } else if (!alive.has(i) && !fell) reap(n); });
}
const survivors = () => doomsday.done ? npcs.flatMap((n, i) => n.holy || doomsday.kept.has(n) ? [] : [i]) : undefined;

// ----- What to do, in few words -----
{ const s = document.createElement('style'); s.textContent = `#refuge{position:fixed;left:50%;bottom:max(13vh,calc(env(safe-area-inset-bottom) + 84px));transform:translateX(-50%);z-index:5;pointer-events:none;display:flex;align-items:center;gap:14px;padding:8px 22px 10px;font:clamp(24px,4.4vmin,38px)/1.1 Fell,Georgia,serif;color:#fff1cf;background:rgba(40,8,4,.78);border:1px solid rgba(236,120,52,.75);border-radius:3px;white-space:nowrap} #refuge[hidden],body.menu #refuge,body.vision #refuge{display:none} #refuge svg{width:1em;height:1em;flex:none} #refuge svg[hidden]{display:none} body.touch #refuge{bottom:auto;top:max(64px,18vh)}`; document.head.append(s); }
const refugeSign = document.createElement('div'); refugeSign.id = 'refuge'; refugeSign.hidden = true; refugeSign.setAttribute('role', 'alert'); refugeSign.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1 21 13h-5.4v10H8.4V13H3z"/></svg><span></span>'; document.body.append(refugeSign);
function pointTheWay() {
  const D = doomsday, on = D.on && !D.me && !D.spared && !OWNER.key && D.t > .4; show2(refugeSign, 'hidden', !on); if (!on) return;
  const [arrow, words] = refugeSign.children, safe = underRock(mine), way = !safe && !nukeShow.film && ownEyes() ? mouthNear() : null, text = safe ? 'Stay in the cave' : way ? `Get to a cave. ${Math.max(5, Math.round(way.gap / 5) * 5)} m` : 'Get to a cave'; if (words.textContent !== text) words.textContent = text;
  if (arrow.hasAttribute('hidden') !== !way) arrow.toggleAttribute('hidden', !way); if (way) arrow.style.transform = `rotate(${(-angleGap(Math.atan2(way.at[0] - mine.x, way.at[1] - mine.z), yaw + Math.PI) * 57.3).toFixed(0)}deg)`;
}

// ----- Dust and grit out of the roof -----
function buildCaveDust() {                             // a few streams of it round the player, and a fine fall everywhere
  const N = 900, S = 22, pos = [], way = [], r = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(411), spots = Array.from({ length: S }, (_, i) => { const a = i * 2.4, d = 1.8 + Math.sqrt(i / S) * 11; return [Math.sin(a) * d, Math.cos(a) * d, r() * 3.2]; });
  for (let i = 0; i < N; i++) { const s = i % 3 ? spots[i % S] : [(r() - .5) * 24, (r() - .5) * 24, r() * 4]; pos.push(s[0], r(), s[1]); way.push(s[2] + r() * 1.6, r(), i % 3 ? .10 + r() * .22 : .6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3));
  const m = refuge.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 0 }, uAt: { value: V(0, 0, 0) }, uHigh: { value: 600 }, uGlow: { value: 0 } },
    vertexShader: `attribute vec3 way; uniform float uS, uHigh; uniform vec3 uAt; varying float vA, vK; void main(){ float t = uS - way.x; vK = way.y; float fine = step(.5, way.z), pace = mix(3.4 + way.y * 2.6, .7 + way.y * .7, fine), run = 8.0 / pace, f = fract(t / run + position.y); vec3 p = uAt + position * vec3(1.0, 0.0, 1.0); p.y += 7.5 - f * 8.0; p.xz += (vec2(fract(way.y * 91.0), fract(way.y * 37.0)) - .5) * way.z * (1.0 + f * 3.0);
      vA = t < 0.0 ? 0.0 : smoothstep(0.0, .4, t) * smoothstep(9.0, 4.0 + way.y * 3.0, uS) * smoothstep(0.0, .08, f) * mix(.9, .5, fine); vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp((fine > .5 ? .02 : .03 + .05 * way.y * way.y) * uHigh * projectionMatrix[1][1] * .5 / -v.z, 1.0, 14.0); if (-v.z < .8) vA = 0.0; }`,
    fragmentShader: 'uniform float uGlow; varying float vA, vK; void main(){ if (vA < .02) discard; gl_FragColor = vec4(mix(vec3(.20, .21, .25), vec3(.46, .44, .42), vK) * (1.0 + uGlow * 2.0), vA);\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 40; m.layers.set(2); scene.add(m); return m;
}
// Every frame while it lasts, after everything else has set its light.
function updateRefuge(dt) {
  pointTheWay(); const R = refuge, D = doomsday; if (!D.on) { if (R.dust) R.dust.visible = false; R.at = null; return; }
  const down = mine.cave && !nukeShow.film, calm = nukeShow.calm ? .3 : 1, u = D.t - NUKE.hit;
  if (down && u > 0 && u < 7) {                        // the light comes first: through the shaft and the cracks
    const gap = Math.min(Math.hypot(mine.x - PLUNGE.x, mine.z - PLUNGE.z), mouthNear().gap), k = smooth(u, 0, .12) * Math.exp(-u / 1.5) * calm, here = k * (.35 + .65 * smooth(60 - gap, 0, 50));
    R.glow = here; SHAFT_LIGHT.value.r += 5 * k; SHAFT_LIGHT.value.g += 3.6 * k; SHAFT_LIGHT.value.b += 2.2 * k; hemi.intensity += 5 * here; hemi.color.lerp(tmpColor.setRGB(1, .86, .62), Math.min(1, here * 1.4)); scene.fog.color.lerp(tmpColor.setRGB(.95, .66, .36), here * .55);
  } else R.glow = 0;
  if (R.at === null) return; const s = D.t - R.at; if (s > 11) { if (R.dust) R.dust.visible = false; return; } if (s < 0 || nukeShow.film) return;      // then the ground
  if (!R.told) { R.told = 1; peal('land', 1, .17); peal('heavy', .9, .12, .1); peal('falls', .7, .3); peal('bigsplash', .6, .2, .5); }
  shake = Math.max(shake, (2.6 * Math.exp(-s * .55) + 1.8 * Math.exp(-(((s - 2.6) / .45) ** 2)) + .25 * smooth(6.5, s, s + 1.5)) * smooth(s, 0, .15) * calm * (mine.cave ? 1 : .4));
  if (s > .6 + R.stones * .85 && R.stones < 6) { R.stones++; peal('land', .28 - R.stones * .03, .4 + Math.random() * .4); if (mine.cave) { const a = Math.random() * 6.3; burst(V(mine.x + Math.sin(a) * 2.5, (mine.base || 0) + .1, mine.z + Math.cos(a) * 2.5), 0x8a8880, 12, 2.6); } }
  if (mine.cave) { const m = R.dust || buildCaveDust(), U = m.material.uniforms; if (s < dt * 2 || !m.visible) U.uAt.value.set(mine.x, mine.base || CAVE.y, mine.z); U.uAt.value.y = mine.base || CAVE.y; U.uS.value = s; U.uHigh.value = worldTarget.height; U.uGlow.value = R.glow; m.visible = true; } else if (R.dust) R.dust.visible = false;
  if (R.told < 2 && s > 5) { R.told = 2; banner('The rock held', 'You are alive'); } else if (R.told < 3 && s > 9.6) { R.told = 3; note('Above you the land is in ruins'); }
}
