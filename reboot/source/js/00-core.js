// ---------- Core: the picture, small helpers, and what every part shares ----------
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const $ = id => document.getElementById(id);
await new Promise(ok => setTimeout(ok, 60));          // let the loading words appear before the hard work begins
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.body.prepend(renderer.domElement);
const canvas = renderer.domElement, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, .1, 260);
scene.fog = new THREE.Fog(0x07060a, 6, 60);
// Lights: the map sets their colours and places. Layer 0: the world. Layer 1: characters, drawn as pixel art.
const hemi = new THREE.HemisphereLight(0x8a93b0, 0x2a1c12, .6); hemi.layers.enableAll();
const sun = new THREE.DirectionalLight(0xbfd0ff, 1.2); sun.layers.enableAll(); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
scene.add(hemi, sun, sun.target);

let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a, b) => a + rand() * (b - a);      // repeatable: the same map for everybody
const aside = (s, fn) => { const was = seed; seed = s; try { return fn(); } finally { seed = was; } };      // use it round everything random that builds something
const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), R = Math.PI / 2, TURN = Math.PI * 2;
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k), angleTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const wind = { value: 0 };                             // seconds since the start, also for shaders
const merge = list => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));
const matrix = (pos, ry = 0, scale = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof scale === 'number' ? V(scale, scale, scale) : scale);
function canvasTexture(size, draw, pixel = false) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (pixel) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } else t.anisotropy = 4; return t;
}
function paint(geo, color) {                           // one colour, or a colour per vertex
  const p = geo.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.set(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
}

// ----- What is happening. Everybody may listen; see CONTRACT.md for the names -----
const game = { stage: 'title', hearts: 5, tries: 0, time: 0, slot: null, won: null, menu: true };      // stage: title, wake, book, gate, hall, king, fight, down, lost, won
const ears = {}, on = (name, fn) => (ears[name] ||= []).push(fn), emit = (name, ...a) => { for (const fn of ears[name] || []) fn(...a); };
const setStage = s => { if (game.stage === s) return; const was = game.stage; game.stage = s; emit('stage', s, was); };
const steps = [], everyFrame = (order, fn) => { steps.push([order, fn]); steps.sort((a, b) => a[0] - b[0]); };      // 10 input, 20 players, 30 king, 40 map, 50 camera, 60 hud

// ----- Everybody who fights. players[0] is always whoever sits at this machine -----
const players = [], me = () => players[0];

// ----- What was saved. One save has: hearts, tries, won, met (has the book been read), learnt (what he has adapted to) -----
const STORE = (() => { try { return JSON.parse(localStorage.getItem('lantern-road-reboot')) || {}; } catch { return {}; } })();
STORE.slots ||= [null, null, null]; STORE.settings ||= {};
const store = () => { try { localStorage.setItem('lantern-road-reboot', JSON.stringify(STORE)); } catch { /* private window */ } };
const saved = () => STORE.slots[game.slot] || {}, autosave = more => { if (game.slot === null || net.guest) return; STORE.slots[game.slot] = { ...saved(), ...more, at: Date.now() }; store(); emit('saved'); };
const net = { on: false, host: false, guest: false, send() {}, id: 0 };      // filled in by 80-net.js
const later = [], after = (s, fn) => later.push({ t: s, fn }), clearLater = () => { later.length = 0; };      // in game time, so tests can step it
everyFrame(5, dt => { for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) later.splice(i, 1)[0].fn(); });
