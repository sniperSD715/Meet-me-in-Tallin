import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createSnow, getFlakeTexture } from './snow.js';

// Palco compartilhado por todas as cenas: renderer, câmera, chão, luzes e neve.
// Cada cena põe seus objetos num grupo próprio e o remove ao sair.

// Resolução limitada: no máximo 2x e no máximo ~2,4 milhões de pixels
// (bordas nítidas sem pesar num celular de 3 anos).
const MAX_PIXEL_RATIO = 2;
const MAX_PIXELS = 2.4e6;
export const NIGHT = 0x0b1633;
const SKY_TOP = '#0f2152';
const SKY_HORIZON = '#4d6fb3';
const FOG = 0x3f5f9f;

// Céu em degradê (textura de fundo gerada em código).
function makeSky() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(0.65, '#2a4686');
  grad.addColorStop(1, SKY_HORIZON);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function pixelRatioFor(w, h) {
  const pr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  return Math.min(pr, Math.sqrt(MAX_PIXELS / (w * h)));
}
export const DEFAULT_CAMERA = { position: [0, 14, 14], target: [0, 0, 0] }; // ~45 graus

export function createStage(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(pixelRatioFor(window.innerWidth, window.innerHeight));
  renderer.setSize(window.innerWidth, window.innerHeight);
  // Mapeamento de tons neutro: clareia sem lavar as cores (pele, cabelo, casacos).
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = makeSky();
  scene.fog = new THREE.Fog(FOG, 22, 60);

  // Luz ambiente "de estúdio" gerada em código: dá o brilho suave e polido
  // dos materiais (pele, olhos, tecidos), como em avatares 3D.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(30, 32),
    new THREE.MeshStandardMaterial({ color: 0x8ea4cf, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Noite clara de mercado de Natal: céu azul, luz quente principal
  // (como das luzinhas) e luz fria de preenchimento pela frente.
  const hemi = new THREE.HemisphereLight(0xc4d6ff, 0x46557f, 1.0);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe3bd, 1.9);
  key.position.set(4, 9, 7);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd2ff, 0.7);
  fill.position.set(-5, 3, 8);
  scene.add(fill);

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
    renderer.setPixelRatio(pixelRatioFor(window.innerWidth, window.innerHeight));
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

  // Climas: 'bright' (padrão, claro) e 'evening' (mais quente e um pouco mais
  // baixo, para as luzinhas do mercado brilharem como nas fotos).
  const MOODS = {
    bright: { exp: 1.05, hemi: [0xc4d6ff, 0x46557f, 1.0], key: [0xffe3bd, 1.9], fill: 0.7, env: 0.4 },
    evening: { exp: 0.95, hemi: [0xb9c6ff, 0x5a4a5a, 0.75], key: [0xffc98a, 1.5], fill: 0.45, env: 0.3 },
  };
  function setMood(name = 'bright') {
    const m = MOODS[name] ?? MOODS.bright;
    renderer.toneMappingExposure = m.exp;
    hemi.color.setHex(m.hemi[0]);
    hemi.groundColor.setHex(m.hemi[1]);
    hemi.intensity = m.hemi[2];
    key.color.setHex(m.key[0]);
    key.intensity = m.key[1];
    fill.intensity = m.fill;
    scene.environmentIntensity = m.env;
  }

  return {
    renderer,
    scene,
    camera,
    setCamera,
    setMood,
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
      if (m.map && m.map !== getFlakeTexture() && !m.map.userData.shared) m.map.dispose();
      m.dispose();
    });
  });
}
