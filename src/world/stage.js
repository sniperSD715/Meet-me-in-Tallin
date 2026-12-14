import * as THREE from 'three';
import { createSnow, getFlakeTexture } from './snow.js';

// Palco compartilhado por todas as cenas: renderer, câmera, chão, luzes e neve.
// Cada cena põe seus objetos num grupo próprio e o remove ao sair.

const MAX_PIXEL_RATIO = 1.5; // resolução de renderização limitada (celular de 3 anos)
export const NIGHT = 0x0b1633;
export const DEFAULT_CAMERA = { position: [0, 14, 14], target: [0, 0, 0] }; // ~45 graus

export function createStage(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  scene.fog = new THREE.Fog(NIGHT, 18, 45);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(30, 32),
    new THREE.MeshLambertMaterial({ color: 0x7d8fb8 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x1a2550, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.2);
  sun.position.set(4, 10, 6);
  scene.add(sun);

  const snow = createSnow(camera);
  scene.add(snow.points);

  function setCamera(position = DEFAULT_CAMERA.position, target = DEFAULT_CAMERA.target) {
    camera.position.set(...position);
    camera.lookAt(...target);
  }
  setCamera();

  // Em tela estreita (celular em pé) abre um pouco o campo de visão.
  function onResize() {
    const aspect = window.innerWidth / window.innerHeight;
    camera.aspect = aspect;
    camera.fov = aspect < 0.7 ? 55 : 45;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);
  onResize();

  const updaters = new Set();
  const timer = new THREE.Timer();
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    const t = timer.getElapsed();
    snow.update(dt, t);
    for (const fn of updaters) fn(dt, t);
    renderer.render(scene, camera);
  });

  return {
    renderer,
    scene,
    camera,
    setCamera,
    onUpdate(fn) {
      updaters.add(fn);
      return () => updaters.delete(fn);
    },
  };
}

// Libera geometria e materiais de um grupo removido da cena
// (menos os marcados userData.shared, reaproveitados entre cenas).
export function disposeGroup(group) {
  group.removeFromParent();
  group.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData.shared) obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    mats.forEach((m) => {
      if (m.userData.shared) return;
      if (m.map && m.map !== getFlakeTexture()) m.map.dispose();
      m.dispose();
    });
  });
}
