import * as THREE from 'three';
import { createDaniel } from './daniel.js';
import { createMarta } from './marta.js';
import { createAnimator } from './animator.js';
import { solveTwoBone } from './rig.js';

// Avatares 3D do Daniel e da Marta (reconstruções dos avatares do Snapchat).
// createAvatar('daniel' | 'marta') -> { group, anim, update(dt, t) }
// createCouple() -> os dois lado a lado (Marta à esquerda na tela, como no
// print), com mãos dadas resolvidas por cinemática inversa.

const builders = { daniel: createDaniel, marta: createMarta };

export function registerAvatar(name, fn) {
  builders[name] = fn;
}

export function createAvatar(name) {
  const av = builders[name]();
  const anim = createAnimator(av);
  // O corpo é ampliado por igual (sem distorcer as animações); a cabeça já
  // vem no tamanho de Sim.
  const group = new THREE.Group();
  av.rig.group.scale.setScalar(av.bodyScale ?? 1);
  group.add(av.rig.group);
  return {
    name,
    group,
    rig: av.rig,
    av,
    anim,
    play: (n) => anim.play(n),
    update(dt, t) {
      anim.update(dt, t);
      group.updateMatrixWorld(true);
      av.secondary?.(dt, t);
    },
  };
}

const _t = new THREE.Vector3();
const _p = new THREE.Vector3();

export function createCouple() {
  const group = new THREE.Group();
  const marta = createAvatar('marta');
  const daniel = createAvatar('daniel');
  marta.group.position.x = -0.3;
  daniel.group.position.x = 0.3;
  group.add(marta.group, daniel.group);
  let mode = 'idle';
  let phase = 0;

  // Mãos dadas: a mão esquerda dela e a direita dele vão para o mesmo ponto.
  function holdHands(dt) {
    const mb = marta.rig.bones;
    const db = daniel.rig.bones;
    mb.arm_L.getWorldPosition(_p);
    const ms = _p.clone();
    db.arm_R.getWorldPosition(_p);
    const ds = _p.clone();
    const mid = ms.clone().lerp(ds, 0.5);
    _t.set(mid.x, Math.min(ms.y, ds.y) - 0.42, mid.z + 0.13 + 0.035 * Math.sin(phase));
    const off = 0.022; // as palmas encostam, cada uma de um lado
    solveTwoBone(mb.arm_L, mb.forearm_L, mb.hand_L, _t.clone().add(new THREE.Vector3(-off, 0, 0)), ms.clone().add(new THREE.Vector3(0.1, -0.25, -0.35)));
    solveTwoBone(db.arm_R, db.forearm_R, db.hand_R, _t.clone().add(new THREE.Vector3(off, 0, 0)), ds.clone().add(new THREE.Vector3(-0.1, -0.25, -0.35)));
    mb.hand_L.rotation.set(0, -1.2, 0.2);
    db.hand_R.rotation.set(0, 1.2, -0.2);
    marta.av.hands.L.set(1.0, 0, 0.6);
    daniel.av.hands.R.set(1.0, 0, 0.6);
  }

  // Nível de detalhe: de longe, as peças minúsculas (cílios, brilhos, botões,
  // cadarços, sardas...) somem; poupa chamadas de desenho sem diferença visível.
  group.updateMatrixWorld(true);
  const tiny = [];
  const sphere = new THREE.Sphere();
  const scale = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    sphere.copy(o.geometry.boundingSphere);
    o.getWorldScale(scale);
    if (sphere.radius * Math.max(scale.x, scale.y, scale.z) < 0.03) tiny.push(o);
  });
  let far = false;

  return {
    group,
    marta,
    daniel,
    setFar(on) {
      if (on === far) return;
      far = on;
      for (const o of tiny) o.visible = !on;
    },
    get mode() {
      return mode;
    },
    // 'idle' | 'walk' | 'hold' (parados de mãos dadas) | 'holdWalk' | 'wave' | 'cheer' | 'signature'
    play(name) {
      mode = name;
      const holding = name === 'hold' || name === 'holdWalk';
      for (const a of [marta, daniel]) {
        a.anim.setWalking(name === 'holdWalk' || name === 'walk');
        a.anim.play(holding ? 'hold' : name);
      }
    },
    update(dt, t) {
      if (mode === 'holdWalk' || mode === 'walk') phase += dt * 7.5;
      marta.update(dt, t + 0.4);
      daniel.update(dt, t);
      if (mode === 'hold' || mode === 'holdWalk') {
        group.updateMatrixWorld(true);
        holdHands(dt);
      }
    },
  };
}
