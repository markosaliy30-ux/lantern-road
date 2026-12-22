// ---------- Buttons ----------
$('who').onclick = e => {
  characters[current].visible = false;
  current = current === 'wanderer' ? 'guard' : 'wanderer';
  characters[current].visible = true;
  e.target.textContent = 'Character: ' + (current === 'wanderer' ? 'Wanderer' : 'Man-at-arms');
  drawPosters();
  e.target.blur();                     // so Space jumps and does not press the button
};

const QUALITY = [
  { name: 'Low', ratio: .7, blades: .4, shadows: false },
  { name: 'Medium', ratio: 1, blades: .7, shadows: true },
  { name: 'High', ratio: 1.25, blades: 1, shadows: true }
];
let quality = 1;
function applyQuality() {
  const q = QUALITY[quality];
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.ratio));
  renderer.setSize(innerWidth, innerHeight);
  sun.castShadow = q.shadows;
  makeTargets();
  $('quality').textContent = 'Quality: ' + q.name;
}
$('pixel').onclick = e => {
  pixel = (pixel + 1) % PIXELS.length; makeTargets();
  e.target.textContent = 'Pixels: ' + PIXELS[pixel].name; e.target.blur();
};
$('quality').onclick = e => { quality = (quality + 1) % 3; sharp = ceiling = 1; applyQuality(); e.target.blur(); };
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  applyQuality();
});
camera.aspect = innerWidth / innerHeight;
camera.updateProjectionMatrix();
applyQuality();

