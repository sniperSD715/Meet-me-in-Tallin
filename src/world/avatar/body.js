import * as THREE from 'three';
import { buildSkeleton, sweep, skinnedMesh, ss } from './rig.js';
import { skinMat } from './materials.js';

// Peças de corpo usadas pelos dois avatares. Cada personagem tem as próprias
// medidas (d) e monta as próprias roupas em cima destas funções.

// Direção do braço na pose de referência (levemente aberto, "pose A").
export const armDir = (d, side) => [side * Math.sin(d.armAngle), -Math.cos(d.armAngle), 0];

export function makeJoints(d) {
  const J = {
    hips: { parent: null, pos: [0, d.pelvisY, 0] },
    spine: { parent: 'hips', pos: [0, d.waistY, 0] },
    chest: { parent: 'spine', pos: [0, d.chestY, 0.005] },
    neck: { parent: 'chest', pos: [0, d.neckY, 0] },
    head: { parent: 'neck', pos: [0, d.headY, 0.005] },
  };
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const dir = armDir(d, side);
    const arm = [side * d.shoulderX, d.shoulderY, 0];
    const fore = arm.map((v, i) => v + dir[i] * d.upperArm);
    const hand = fore.map((v, i) => v + dir[i] * d.forearm);
    J[`shoulder_${s}`] = { parent: 'chest', pos: [side * d.clavX, d.shoulderY - 0.015, 0] };
    J[`arm_${s}`] = { parent: `shoulder_${s}`, pos: arm };
    J[`forearm_${s}`] = { parent: `arm_${s}`, pos: [fore[0], fore[1], fore[2] + 0.005] };
    J[`hand_${s}`] = { parent: `forearm_${s}`, pos: hand };
    J[`thigh_${s}`] = { parent: 'hips', pos: [side * d.hipX, d.hipY, 0] };
    J[`shin_${s}`] = { parent: `thigh_${s}`, pos: [side * d.hipX, d.kneeY, 0.01] };
    J[`foot_${s}`] = { parent: `shin_${s}`, pos: [side * d.hipX, d.ankleY, 0] };
  }
  return J;
}

// Esqueleto + grupo do personagem (montado na origem, pose de referência).
export function makeRig(d, extra = {}) {
  // extra: ossos adicionais (ex.: correntes do cabelo), já com o pai definido.
  const sk = buildSkeleton({ ...makeJoints(d), ...extra });
  const group = new THREE.Group();
  group.add(sk.root);
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(sk.list);
  return { ...sk, group, skeleton, d };
}

// Posição de uma junta (pose de referência) e conversão para o espaço local do osso.
export const jointPos = (rig, name) => new THREE.Vector3(...rig.joints[name].pos);
export function attach(rig, boneName, object, worldPos) {
  // Prende um objeto rígido ao osso, a partir de uma posição no espaço do personagem.
  const p = jointPos(rig, boneName);
  object.position.sub(p);
  if (worldPos) object.position.add(worldPos);
  rig.bones[boneName].add(object);
  return object;
}

// Malha presa aos ossos a partir de uma varredura.
export function skinSweep(rig, material, opts) {
  return skinnedMesh(sweep({ index: rig.index, ...opts }), material, rig.skeleton);
}

// Pescoço (pele) do peito até dentro da cabeça.
export function buildNeck(rig, skin, r) {
  const d = rig.d;
  const m = skinSweep(rig, skinMat(skin), {
    points: [[0, d.shoulderY - 0.04, -0.005], [0, d.neckY, 0], [0, d.headY + 0.06, 0.01]],
    bones: ['chest', 'neck'],
    profile: (u) => ({ rx: r * (1.08 - 0.1 * u), rz: r * (1.0 - 0.08 * u) }),
    radial: 24,
  });
  rig.group.add(m);
  return m;
}

// ---------- mãos ----------

const capsules = new Map();
function capsule(r, len) {
  const key = `${r.toFixed(4)}-${len.toFixed(4)}`;
  if (!capsules.has(key)) {
    const g = new THREE.CapsuleGeometry(r, len, 3, 10);
    g.userData.shared = true;
    capsules.set(key, g);
  }
  return capsules.get(key);
}

/**
 * Mão com 4 dedos e polegar articulados, presa ao osso hand_X.
 * h: { skin, palmLen, palmW, palmT, fr, seg: [l1, l2, l3], scale }
 * Retorna { set(curl, spread, thumb) }.
 */
export function buildHand(rig, side, h) {
  const s = side > 0 ? 'L' : 'R';
  const d = rig.d;
  const m = skinMat(h.skin);
  const root = new THREE.Group();
  // Alinha com o braço (a mão "pendurada" na direção do antebraço).
  root.rotation.z = side * d.armAngle;
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m);
  palm.scale.set(h.palmT / 2, h.palmLen / 2, h.palmW / 2);
  palm.position.y = -h.palmLen * 0.45;
  root.add(palm);
  // Pulso suave ligando ao antebraço.
  const wrist = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m);
  wrist.scale.set(h.palmT * 0.55, h.palmLen * 0.25, h.palmW * 0.42);
  root.add(wrist);

  const inward = -side; // os dedos dobram para o lado da palma (para dentro)
  const fingers = [];
  const zs = [1.5, 0.5, -0.5, -1.5];
  const lens = [0.95, 1.05, 1.0, 0.8];
  zs.forEach((z, i) => {
    const chain = [];
    let parent = new THREE.Group();
    parent.position.set(0, -h.palmLen * 0.88, z * h.palmW * 0.24);
    root.add(parent);
    h.seg.forEach((l, k) => {
      const len = l * lens[i];
      const joint = k === 0 ? parent : new THREE.Group();
      if (k > 0) {
        joint.position.y = -h.seg[k - 1] * lens[i];
        parent.add(joint);
      }
      const r = h.fr * (1 - k * 0.12);
      const seg = new THREE.Mesh(capsule(r, len), m);
      seg.position.y = -len / 2;
      joint.add(seg);
      chain.push(joint);
      parent = joint;
    });
    fingers.push(chain);
  });
  // Polegar: sai da frente da palma, apontando para baixo e para a frente.
  const thumb = [];
  let tp = new THREE.Group();
  tp.position.set(inward * h.palmT * 0.2, -h.palmLen * 0.25, h.palmW * 0.48);
  tp.rotation.set(0.55, 0, inward * 0.35);
  root.add(tp);
  [h.seg[0] * 0.9, h.seg[1] * 0.95].forEach((len, k) => {
    const joint = k === 0 ? tp : new THREE.Group();
    if (k > 0) {
      joint.position.y = -h.seg[0] * 0.9;
      tp.add(joint);
    }
    const seg = new THREE.Mesh(capsule(h.fr * 1.12, len), m);
    seg.position.y = -len / 2;
    joint.add(seg);
    thumb.push(joint);
    tp = joint;
  });

  attach(rig, `hand_${s}`, root, jointPos(rig, `hand_${s}`));
  return {
    root,
    // curl 0 (aberta) .. 1.4 (fechada); spread abre os dedos; thumbIn fecha o polegar.
    set(curl = 0.3, spread = 0, thumbIn = 0) {
      fingers.forEach((chain, i) => {
        chain.forEach((j, k) => {
          j.rotation.z = inward * curl * (k === 0 ? 0.8 : 1.1);
          if (k === 0) j.rotation.x = spread * (zs[i] * 0.12);
        });
      });
      thumb[0].rotation.set(0.55 - thumbIn * 0.3, 0, inward * (0.35 + thumbIn * 0.5));
      thumb[1].rotation.z = inward * (0.2 + thumbIn * 0.6);
    },
  };
}

// ---------- roupas ----------

// Pesos para barras que ficam sobre as coxas (camisa, quadril da calça):
// a parte de cada lado acompanha um pouco a coxa, então a perna não atravessa.
export function hemWeights(d, base, topY, bottomY, amount = 0.45) {
  return (u, x, y) => {
    const k = amount * ss(topY, bottomY, y) * ss(0.01, 0.07, Math.abs(x));
    const side = x > 0 ? 'thigh_L' : 'thigh_R';
    const w = [[side, k]];
    if (base.length === 1) w.push([base[0], 1 - k]);
    else {
      const t = ss(base[2], base[3], y); // mistura entre dois ossos pela altura
      w.push([base[0], (1 - t) * (1 - k)], [base[1], t * (1 - k)]);
    }
    return w;
  };
}

// Dobras de tecido no perfil (pequenas ondas em volta e ao longo da peça).
export const folds = (th, u, amp = 0.03, n = 5, m = 9) => 1 + amp * Math.sin(n * th + m * u) * Math.sin(3 * th - 4 * u + 1);
