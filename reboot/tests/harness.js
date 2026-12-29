// Opens the game in a headless browser with the frame loop stopped, so a test can step it by hand.
// open(async p => { await p.evaluate(() => { G.step(40); G.ev('any expression in the game'); }); await p.shot('file.png'); }, { width, height, init })
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), ROOT = path.join(__dirname, '..');
module.exports = async (fn, { width = 960, height = 600, init = null, phone = null } = {}) => {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); const mark = 'renderer.setAnimationLoop(now => {'; if (!html.includes(mark)) throw Error('frame loop not found');
  if (!html.includes('const soldier =')) html = html.replace('// ---------- Small films: his entrance', () => fs.readFileSync(path.join(__dirname, 'stub-soldier.js'), 'utf8') + '// ---------- Small films: his entrance');
  html = html.replace(mark, () => `window.G = { ev: s => eval(s), game, players, THREE, camera, time: 0,
    step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { this.time += dt; update(dt, this.time); } },
    draw() { renderer.info.autoReset = false; renderer.info.reset(); draw(); return [renderer.info.render.calls, renderer.info.render.triangles]; },
    free(px, py, pz, tx, ty, tz) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); return this.draw(); } }; window.ready = 1; (now => {`);
  const page = path.join(require('os').tmpdir(), 'reboot-test-' + process.pid + '-' + (module.exports.n = (module.exports.n || 0) + 1) + '.html'); fs.writeFileSync(page, html);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns'] }), p = await b.newPage({ viewport: { width, height }, ...phone });
  if (init) await p.addInitScript(init); p.errors = [];
  p.on('pageerror', e => { p.errors.push(e.message); console.log('PAGEERROR', e.message); }); p.on('console', m => { if (m.type() === 'error') { p.errors.push(m.text()); console.log(m.text().slice(0, 1200)); } });
  await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ path: r.request().url().includes('peerjs') ? path.join(ROOT, 'node_modules/peerjs/dist/peerjs.min.js') : path.join(ROOT, 'node_modules/three', r.request().url().split('three@0.170.0/')[1]), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  try {
    await p.goto('file://' + page, { waitUntil: 'commit' });
    for (let i = 0; !(await p.evaluate('window.ready')); i++) { if (p.errors.length || i > 200) throw Error('the game did not start: ' + p.errors.join(' | ')); await new Promise(r => setTimeout(r, 200)); }
    p.shot = name => p.screenshot({ path: name, timeout: 120000 }); await fn(p);
  } finally { await b.close(); fs.unlinkSync(page); } return p.errors;
};
