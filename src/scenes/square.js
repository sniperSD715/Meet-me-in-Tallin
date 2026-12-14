import * as THREE from 'three';
import nipplejs from 'nipplejs';
import { h } from '../ui/dom.js';
import { createCouple } from '../world/avatar/index.js';
import { createOldTownRow } from '../world/oldtown.js';
import { createTownHall, createTree, createStall, createCarousel, createSantaHouse, createSignpost } from '../world/market.js';
import { disposeGroup } from '../world/stage.js';
import { saveProgress } from '../sceneManager.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 6: praça da Prefeitura (Raekoja plats). Joystick: os dois andam de mãos
// dadas; um caminho de luzinhas leva ao objetivo escrito no topo.

const GOALS = ['glogi', 'gingerbread', 'tree', 'carousel', 'rink', 'viewpoint'];
// Onde fica cada objetivo (ponto de chegada no chão).
const GOAL_POS = {
  glogi: [-6.1, 0],
  gingerbread: [6.1, 0],
  tree: [0, 2.4],
  carousel: [-5, -3.4],
  rink: [-14, 8.5],
  viewpoint: [-14, -8],
};
const BOUNDS = { x0: -15.2, x1: 15.2, z0: -10.4, z1: 12.5 };
const SPEED = 3.2;
const CAM_OFFSET = new THREE.Vector3(0, 6.5, 10.5);
const LOOK_AHEAD = 3; // a câmera olha um pouco à frente do casal
const ARRIVE = 1.25;

// Chão de pedras com neve nas juntas (textura gerada).
function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dfe6f2';
  g.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      // Pedras discretas, cinza-azuladas sob a neve.
      const v = 168 + Math.floor(rnd() * 26);
      g.fillStyle = `rgb(${v - 8},${v - 4},${v + 6})`;
      g.beginPath();
      g.roundRect(x * 32 + (y % 2 ? 16 : 0) - 16 + 3, y * 32 + 3, 26, 26, 8);
      g.fill();
      // neve salpicada
      if (rnd() > 0.55) {
        g.fillStyle = 'rgba(245,248,255,0.85)';
        g.beginPath();
        g.ellipse(x * 32 + 10 + rnd() * 12, y * 32 + 10 + rnd() * 12, 6 + rnd() * 6, 4 + rnd() * 4, rnd() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 26);
  t.anisotropy = 4;
  return t;
}

export function createSquare({ stage, ui, manager, content }) {
  const c = content.square;
  const group = new THREE.Group();
  const progress = manager.progress;
  const step = Math.min(progress.squareStep ?? 0, GOALS.length - 1);
  const goal = GOALS[step];
  // O carrossel é opcional: dá para seguir direto para a pista de gelo.
  const targets = goal === 'carousel' ? ['carousel', 'rink'] : [goal];

  // ---------- cenário ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: cobbleTexture(), roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.01, 6);
  group.add(ground);

  const hall = createTownHall();
  hall.position.set(0, 0, -11.2);
  group.add(hall);
  const west = createOldTownRow({ z: 0 });
  west.rotation.y = Math.PI / 2;
  west.position.set(-17, 0, 1);
  const east = createOldTownRow({ z: 0, repeat: 1 });
  east.rotation.y = -Math.PI / 2;
  east.position.set(17, 0, 1);
  group.add(west, east);

  const tree = createTree({ height: 10 });
  tree.position.set(0, 0, -1);
  group.add(tree);

  const stalls = [
    { x: -8, z: 0, ry: Math.PI / 2, sign: content.glogi.title, roof: 'santaRed' },
    { x: 8, z: 0, ry: -Math.PI / 2, sign: content.gingerbread.title, roof: 'santaRed' },
    { x: -8.3, z: -5, ry: Math.PI / 2, roof: 'awningGreen' },
    { x: -8.3, z: 5, ry: Math.PI / 2, roof: 'awningGreen' },
    { x: 8.3, z: -5, ry: -Math.PI / 2, roof: 'awningGreen' },
    { x: 8.3, z: 5, ry: -Math.PI / 2, roof: 'santaRed' },
    { x: -4.2, z: 7.6, ry: Math.PI, roof: 'santaRed' },
    { x: 4.2, z: 7.6, ry: Math.PI, roof: 'awningGreen' },
  ];
  for (const s of stalls) {
    const m = createStall({ sign: s.sign ?? null, roof: s.roof });
    m.position.set(s.x, 0, s.z);
    m.rotation.y = s.ry;
    group.add(m);
  }
  const carousel = createCarousel();
  carousel.group.position.set(-5, 0, -7);
  group.add(carousel.group);
  const santa = createSantaHouse();
  santa.position.set(6, 0, -6.5);
  group.add(santa);
  const rinkSign = createSignpost(content.rink.title, -1);
  rinkSign.position.set(-15, 0, 10.2);
  const viewSign = createSignpost(content.viewpoint.title, -1);
  viewSign.position.set(-15, 0, -6.4);
  group.add(rinkSign, viewSign);

  // Obstáculos (círculos no chão).
  const colliders = [
    [0, -1, 3.6],
    [-5, -7, 3.1],
    [6, -7.6, 2.2],
    ...stalls.map((s) => [s.x, s.z, 1.75]),
  ];

  // ---------- os dois ----------
  const couple = createCouple();
  const start = step > 0 ? GOAL_POS[GOALS[step - 1]] : [0, 10];
  const pos = new THREE.Vector3(start[0], 0, start[1] + (step > 0 ? 1.2 : 0));
  couple.group.position.copy(pos);
  couple.group.rotation.y = Math.PI; // de frente para a praça (para o norte)
  group.add(couple.group);
  couple.play('hold');
  let heading = Math.PI;

  // ---------- caminho de luzinhas e marcador ----------
  const DOTS = 48;
  const dotGeo = new THREE.SphereGeometry(0.09, 10, 8);
  const dots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a }), DOTS);
  dots.frustumCulled = false;
  group.add(dots);
  const markers = targets.map((t) => {
    const m = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0xffcf4d, emissive: 0xffb300, emissiveIntensity: 0.7 }));
    arrow.rotation.x = Math.PI;
    m.add(ring, arrow);
    m.position.set(GOAL_POS[t][0], 0, GOAL_POS[t][1]);
    m.userData = { ring, arrow };
    group.add(m);
    return m;
  });
  const dummy = new THREE.Object3D();
  const tmp = new THREE.Vector3();
  function pathPoint(a, b, ctrl, t) {
    // Bézier quadrática.
    const u = 1 - t;
    return tmp.set(u * u * a.x + 2 * u * t * ctrl.x + t * t * b.x, 0.12, u * u * a.z + 2 * u * t * ctrl.z + t * t * b.z);
  }
  function updatePath(t) {
    const a = pos;
    const g = GOAL_POS[targets[0]];
    const b = new THREE.Vector3(g[0], 0, g[1]);
    // Se a reta passa perto da árvore, curva o caminho em volta dela.
    const ctrl = a.clone().lerp(b, 0.5);
    const ab = b.clone().sub(a);
    const len = ab.length();
    for (const [cx, cz, r] of colliders) {
      const ac = new THREE.Vector3(cx, 0, cz).sub(a);
      const k = THREE.MathUtils.clamp(ac.dot(ab) / (len * len || 1), 0, 1);
      const closest = a.clone().addScaledVector(ab, k);
      const d = closest.distanceTo(new THREE.Vector3(cx, 0, cz));
      if (d < r + 0.6 && k > 0.05 && k < 0.95) {
        const away = closest.clone().sub(new THREE.Vector3(cx, 0, cz));
        if (away.lengthSq() < 1e-4) away.set(-ab.z, 0, ab.x);
        ctrl.copy(new THREE.Vector3(cx, 0, cz)).addScaledVector(away.normalize(), (r + 1.6) * 2 - (len > 0 ? 0 : 0));
        break;
      }
    }
    const n = Math.min(DOTS, Math.max(2, Math.floor(len / 0.6)));
    for (let i = 0; i < DOTS; i++) {
      if (i < n) {
        const p = pathPoint(a, b, ctrl, (i + 1) / (n + 1));
        dummy.position.copy(p);
        const pulse = 0.7 + 0.6 * Math.max(0, Math.sin(t * 5 - i * 0.45));
        dummy.scale.setScalar(pulse);
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      dots.setMatrixAt(i, dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  }

  // ---------- interface ----------
  const goalText = targets.map((t) => c.goals[t]).join(' · ');
  const hint = h('p', { class: 'hint breathe' }, c.joystickHint);
  const screen = h(
    'div',
    { class: 'screen square' },
    h('div', { class: 'top' }, h('div', { class: 'goal-pill' }, h('span', { class: 'goal-star' }, c.goalIcon), h('span', {}, goalText))),
    h('div', { class: 'bottom' }, hint),
  );
  const zone = h('div', { class: 'joy-zone' });
  let joy = null;
  const input = { x: 0, y: 0 };
  const keys = new Set();
  const onKey = (e) => {
    if (e.type === 'keydown') {
      keys.add(e.code);
      hint.classList.add('hidden-soft');
    }
    else keys.delete(e.code);
  };
  let arrived = false;
  let timers = [];

  function arrive(target) {
    if (arrived) return;
    arrived = true;
    couple.play('hold');
    sfx.yes();
    buzz([20, 40, 20]);
    const idx = GOALS.indexOf(target);
    progress.squareStep = idx + 1;
    saveProgress(progress);
    timers.push(setTimeout(() => manager.go(target), 900));
  }

  return {
    enter() {
      ui.append(screen, zone);
      joy = nipplejs.create({ zone, mode: 'dynamic', color: '#fff6e6', size: 120, threshold: 0.05 });
      joy.on('move', (evt, data) => {
        const d = data ?? evt.data;
        if (!d?.vector) return;
        const f = Math.min(1, (d.force ?? 1) * 1.1);
        input.x = d.vector.x * f;
        input.y = d.vector.y * f;
        hint.classList.add('hidden-soft');
      });
      joy.on('end', () => {
        input.x = 0;
        input.y = 0;
      });
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      stage.scene.add(group);
      stage.setCamera(pos.clone().add(CAM_OFFSET).toArray(), [pos.x, 1.2, pos.z - LOOK_AHEAD]);
      couple.setFar(true);
    },

    update(dt, t) {
      // Teclado (no computador) soma ao joystick.
      let ix = input.x + (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      let iy = input.y + (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      const mag = Math.min(1, Math.hypot(ix, iy));
      const moving = !arrived && mag > 0.08;
      if (moving) {
        // Para cima no joystick = para dentro da tela (-z).
        const dx = (ix / (Math.hypot(ix, iy) || 1)) * mag;
        const dz = (-iy / (Math.hypot(ix, iy) || 1)) * mag;
        pos.x += dx * SPEED * dt;
        pos.z += dz * SPEED * dt;
        // Colisões: empurra para fora dos obstáculos e mantém dentro da praça.
        for (const [cx, cz, r] of colliders) {
          const vx = pos.x - cx;
          const vz = pos.z - cz;
          const d = Math.hypot(vx, vz);
          if (d < r) {
            pos.x = cx + (vx / (d || 1)) * r;
            pos.z = cz + (vz / (d || 1)) * r;
          }
        }
        pos.x = THREE.MathUtils.clamp(pos.x, BOUNDS.x0, BOUNDS.x1);
        pos.z = THREE.MathUtils.clamp(pos.z, BOUNDS.z0, BOUNDS.z1);
        const want = Math.atan2(dx, dz);
        let diff = want - heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        heading += diff * Math.min(1, dt * 8);
      }
      if (moving !== (couple.mode === 'holdWalk')) couple.play(moving ? 'holdWalk' : 'hold');
      couple.group.position.copy(pos);
      couple.group.rotation.y = heading;
      couple.update(dt, t);

      // Câmera acompanha de cima (~45°), suave.
      const cam = stage.camera;
      const want = pos.clone().add(CAM_OFFSET);
      cam.position.lerp(want, Math.min(1, dt * 4));
      cam.lookAt(cam.position.x - CAM_OFFSET.x, 1.2, cam.position.z - CAM_OFFSET.z - LOOK_AHEAD);

      carousel.update(dt, t);
      updatePath(t);
      markers.forEach((m, i) => {
        m.userData.arrow.position.y = 2.6 + Math.sin(t * 3 + i) * 0.25;
        m.userData.arrow.rotation.y = t * 2;
        m.userData.ring.scale.setScalar(1 + 0.12 * Math.sin(t * 4));
      });
      for (const target of targets) {
        const g = GOAL_POS[target];
        if (Math.hypot(pos.x - g[0], pos.z - g[1]) < ARRIVE) arrive(target);
      }
    },

    exit() {
      timers.forEach(clearTimeout);
      joy?.destroy();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      disposeGroup(group);
    },
  };
}
