import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const $ = id => document.getElementById(id);
const HALF = 84;                       // half the width of the first part of the map: road, town and woods
const SHIRE = { x0: -180, x1: 132, z0: -148, z1: 84 };  // farmland to the east and north, and Brackenford to the west
const NOOK = { x0: -276, x1: -84, z0: -260, z1: -68 };   // the north-west corner: the dark wood, the mountain and the wizard's tower
const LAND = { x0: -300, x1: SHIRE.x1, z0: NOOK.z0, z1: 116 };   // a box round the whole map, with the lake's corner (MERE, in 02c-mere.js)

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd9b896, 38, 115);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);

// Sky: a big sphere with a vertical colour gradient.
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(230, 24, 12),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying float h; void main(){ vec3 c = mix(vec3(.69,.48,.30), vec3(.11,.22,.44), smoothstep(0.0,.6,h)); gl_FragColor = vec4(c,1.0);\n#include <colorspace_fragment>\n}'
  })
);
scene.add(sky);

const hemi = new THREE.HemisphereLight(0xcfdcf5, 0x5a5030, 1.25);
hemi.layers.enableAll();
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffcf8a, 2.3);
sun.layers.enableAll();
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

const NEW_SOUNDS_OK = true;                          // the user listened to the three chase themes and chose the first, the drums (THEME 0 in 19h-giants.js)
