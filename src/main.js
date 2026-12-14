import * as THREE from 'three';
import { content } from './content.js';

// Etapa 0: tela azul-noite com neve caindo.

const MAX_PIXEL_RATIO = 1.5; // resolução de renderização limitada (celular de 3 anos)
const SNOW_COUNT = 900;
const AREA = { x: 30, y: 22, zMin: -18, zMax: 14 };
const NEAR_CAMERA_SQ = 9 * 9; // flocos perto da lente viram bolas enormes: são reciclados

const container = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1633);
scene.fog = new THREE.Fog(0x0b1633, 18, 45);

// Câmera de cima, a ~45 graus.
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 14, 14);
camera.lookAt(0, 0, 0);

// Chão de neve simples.
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(30, 32),
  new THREE.MeshLambertMaterial({ color: 0x7d8fb8 }),
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x1a2550, 0.9));

// Textura redonda e suave para os flocos (gerada em código, sem asset).
function makeFlakeTexture() {
  const size = 32;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.6)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

const positions = new Float32Array(SNOW_COUNT * 3);
const speeds = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i++) {
  positions[i * 3] = (Math.random() - 0.5) * AREA.x;
  positions[i * 3 + 1] = Math.random() * AREA.y;
  positions[i * 3 + 2] = AREA.zMin + Math.random() * (AREA.zMax - AREA.zMin);
  speeds[i] = 0.8 + Math.random() * 1.2;
}
// Posição inicial: ninguém perto da câmera.
for (let i = 0; i < SNOW_COUNT; i++) {
  const k = i * 3;
  while (
    (positions[k] - camera.position.x) ** 2 +
      (positions[k + 1] - camera.position.y) ** 2 +
      (positions[k + 2] - camera.position.z) ** 2 < NEAR_CAMERA_SQ
  ) {
    positions[k + 1] = Math.random() * AREA.y;
    positions[k + 2] = AREA.zMin + Math.random() * (AREA.zMax - AREA.zMin);
  }
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    size: 0.25,
    map: makeFlakeTexture(),
    transparent: true,
    depthWrite: false,
    fog: true,
  }),
);
scene.add(snow);

// Texto da tela (de content.js).
document.getElementById('ui').innerHTML =
  `<h1>${content.opening.title}</h1><p>${content.opening.loading}</p>`;

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

const timer = new THREE.Timer();
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  const pos = snowGeo.attributes.position.array;
  for (let i = 0; i < SNOW_COUNT; i++) {
    const k = i * 3;
    pos[k + 1] -= speeds[i] * dt;
    pos[k] += Math.sin(t * 0.7 + i) * 0.15 * dt;
    const dx = pos[k] - camera.position.x;
    const dy = pos[k + 1] - camera.position.y;
    const dz = pos[k + 2] - camera.position.z;
    if (pos[k + 1] < 0 || dx * dx + dy * dy + dz * dz < NEAR_CAMERA_SQ) {
      pos[k + 1] = AREA.y;
      pos[k] = (Math.random() - 0.5) * AREA.x;
      pos[k + 2] = AREA.zMin + Math.random() * (AREA.zMax - AREA.zMin);
    }
  }
  snowGeo.attributes.position.needsUpdate = true;
  renderer.render(scene, camera);
});
