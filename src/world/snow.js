import * as THREE from 'three';

// Neve caindo: um único THREE.Points, textura gerada em código.
const COUNT = 900;
const AREA = { x: 30, y: 22, zMin: -18, zMax: 14 };
const NEAR_CAMERA_SQ = 9 * 9; // flocos perto da lente viram bolas enormes: são reciclados

let flakeTexture = null;
export function getFlakeTexture() {
  if (flakeTexture) return flakeTexture;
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
  flakeTexture = new THREE.CanvasTexture(c);
  return flakeTexture;
}

export function createSnow(camera) {
  const positions = new Float32Array(COUNT * 3);
  const speeds = new Float32Array(COUNT);

  const nearCamera = (k) =>
    (positions[k] - camera.position.x) ** 2 +
      (positions[k + 1] - camera.position.y) ** 2 +
      (positions[k + 2] - camera.position.z) ** 2 <
    NEAR_CAMERA_SQ;

  const respawn = (k, top) => {
    for (let tries = 0; tries < 8; tries++) {
      positions[k] = (Math.random() - 0.5) * AREA.x;
      positions[k + 1] = top ? AREA.y : Math.random() * AREA.y;
      positions[k + 2] = AREA.zMin + Math.random() * (AREA.zMax - AREA.zMin);
      if (!nearCamera(k)) return;
    }
  };

  for (let i = 0; i < COUNT; i++) {
    respawn(i * 3, false);
    speeds[i] = 0.8 + Math.random() * 1.2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.25,
      map: getFlakeTexture(),
      transparent: true,
      depthWrite: false,
      fog: true,
    }),
  );
  points.frustumCulled = false;

  function update(dt, t) {
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3;
      positions[k + 1] -= speeds[i] * dt;
      positions[k] += Math.sin(t * 0.7 + i) * 0.15 * dt;
      if (positions[k + 1] < 0 || nearCamera(k)) respawn(k, true);
    }
    geometry.attributes.position.needsUpdate = true;
  }

  return { points, update };
}
