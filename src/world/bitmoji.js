import * as THREE from 'three';
import coupleUrl from '../assets/bitmoji/couple.webp';
import danielWaveUrl from '../assets/bitmoji/daniel-wave.webp';

// Daniel e Marta são os bonecos dos avatares do Snapchat deles (pedido do Daniel),
// recortados dos prints (ref/avatars/cutout.py) e colocados no cenário 3D como
// figuras de papel em pé: sempre viradas para a câmera, com sombra no chão,
// quicando e balançando ao andar e virando para o lado em que vão.

export const BITMOJI = {
  couple: { url: coupleUrl, height: 1.9 }, // os dois abraçados (Marta à esquerda)
  danielWave: { url: danielWaveUrl, height: 1.9 },
};

const loader = new THREE.TextureLoader();
const textures = new Map();
function getTexture(url) {
  if (!textures.has(url)) {
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.userData.shared = true; // disposeGroup não libera
    textures.set(url, tex);
  }
  return textures.get(url);
}

const LEAN = 0.55; // quanto a figura se inclina para trás, na direção da câmera (0..1)
const tmp = new THREE.Vector3();

export function createBitmoji(kind = 'couple') {
  const { url, height } = BITMOJI[kind];
  const group = new THREE.Group(); // posição no chão
  const turn = new THREE.Group(); // gira para encarar a câmera
  const figure = new THREE.Group(); // inclina, quica e balança
  group.add(turn);
  turn.add(figure);

  // Sombra macia no chão.
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x0b1633, transparent: true, opacity: 0.28, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  group.add(shadow);

  const material = new THREE.MeshBasicMaterial({
    map: getTexture(url),
    transparent: true,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
    toneMapped: false, // cores exatamente como no avatar
  });
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.translate(0, 0.5, 0); // origem nos pés
  const plane = new THREE.Mesh(geometry, material);
  plane.visible = false;
  figure.add(plane);

  // Ajusta a proporção quando a imagem carrega.
  const tex = material.map;
  let width = 1;
  const fit = () => {
    width = (tex.image.width / tex.image.height) * height;
    plane.scale.set(width, height, 1);
    shadow.scale.set(width * 0.42, width * 0.16, 1);
    plane.visible = true;
  };
  let fitted = false;

  let walking = false;
  let walkAmount = 0;
  let phase = 0;
  let facing = 1; // 1 = como no print; -1 = espelhado
  let flip = 1;

  return {
    group,
    // Liga/desliga o andar (quica e balança).
    setWalking(on) {
      walking = on;
    },
    // Vira para a direção do movimento na tela (dx > 0 = para a direita).
    face(dx) {
      if (Math.abs(dx) > 1e-3) facing = dx > 0 ? 1 : -1;
    },
    update(dt, t, camera) {
      // Encara a câmera (só no eixo vertical) e inclina para trás na direção dela.
      group.getWorldPosition(tmp);
      const dx = camera.position.x - tmp.x;
      const dz = camera.position.z - tmp.z;
      turn.rotation.y = Math.atan2(dx, dz);
      const pitch = Math.atan2(camera.position.y - tmp.y - height * 0.5, Math.hypot(dx, dz));
      figure.rotation.x = -Math.max(0, pitch) * LEAN;

      if (!fitted && tex.image && tex.image.width) {
        fit();
        fitted = true;
      }
      walkAmount += ((walking ? 1 : 0) - walkAmount) * Math.min(1, dt * 8);
      phase += dt * 9 * walkAmount;
      // Virada suave (a figura "gira" como uma carta).
      flip += (facing - flip) * Math.min(1, dt * 10);
      plane.scale.x = width * (Math.abs(flip) < 0.05 ? 0.05 * Math.sign(flip || 1) : flip);

      const bob = Math.abs(Math.sin(phase)) * 0.07 * walkAmount;
      const breathe = 1 + Math.sin(t * 2.2) * 0.008 * (1 - walkAmount);
      plane.position.y = bob;
      plane.scale.y = height * breathe;
      figure.rotation.z = Math.sin(phase) * 0.05 * walkAmount;
      shadow.material.opacity = 0.28 - bob * 1.2;
    },
  };
}
