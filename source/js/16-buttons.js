// ---------- Buttons ----------
const setRow = (id, text) => { $(id).lastElementChild.textContent = text; };

const QUALITY = [
  { name: 'Low', ratio: .7, blades: .4, shadows: false },
  { name: 'Medium', ratio: 1, blades: .7, shadows: true },
  { name: 'High', ratio: 1.25, blades: 1, shadows: true }
];
let quality = [0, 1, 2].includes(SAVE.quality) ? SAVE.quality : handheld ? 0 : 1;     // phones start on Low
function applyQuality() {
  const q = QUALITY[quality];
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.ratio));
  renderer.setSize(innerWidth, innerHeight);
  sun.castShadow = q.shadows;
  makeTargets();
  setRow('quality', q.name);
}
pixel = PIXELS[SAVE.pixel] ? SAVE.pixel : 0; setRow('pixel', PIXELS[pixel].name);
$('pixel').onclick = () => {
  pixel = (pixel + 1) % PIXELS.length; makeTargets();
  setRow('pixel', PIXELS[pixel].name); save('pixel', pixel);
};
$('quality').onclick = () => { quality = (quality + 1) % 3; sharp = ceiling = 1; applyQuality(); save('quality', quality); };
$('showfps').onclick = () => { save('fps', !(SAVE.fps ?? true)); showFps(); };
const showFps = () => { $('fps').hidden = !(SAVE.fps ?? true); setRow('showfps', $('fps').hidden ? 'Off' : 'On'); };
$('hands').onclick = () => { save('hands', ((SAVE.hands || 0) + 1) % 3); layHands(); setRow('hands', HANDS[SAVE.hands]); };
layHands(); showFps(); setRow('hands', HANDS[SAVE.hands || 0]);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  applyQuality(); layHands();
});
camera.aspect = innerWidth / innerHeight;
camera.updateProjectionMatrix();
applyQuality();


let speedFirst = SAVE.favour !== 1; const showFavour = () => setRow('favour', speedFirst ? 'Speed first' : 'Sharpness first');
$('favour').onclick = () => { speedFirst = !speedFirst; save('favour', speedFirst ? 0 : 1); ceiling = 1; showFavour(); }; showFavour();
