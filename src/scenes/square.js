import * as THREE from 'three';
import nipplejs from 'nipplejs';
import { h } from '../ui/dom.js';
import { createCouple } from '../world/avatar/index.js';
import { createOldTown, createOlafSpire } from '../world/oldtown.js';
import { createTownHall, createTree, createStalls, createCarousel, createSantaHouse, createSignpost, createStage, createFestoons, createCrowd } from '../world/market.js';
import { disposeGroup } from '../world/stage.js';
import { saveProgress } from '../sceneManager.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 6: praça da Prefeitura (Raekoja plats) no mercado de Natal, a partir
// das fotos de referência: barracas de madeira com telhado nevado em fileiras,
// árvore alta de luzes douradas, varais de luz, palco, casas com telhados
// brancos nos quatro lados, gente passeando. Joystick no lado esquerdo;
// arrastar no lado direito gira a câmera (no computador: setas/WASD + Q/E).

const GOALS = ['glogi', 'gingerbread', 'tree', 'carousel', 'rink', 'viewpoint'];
const GOAL_POS = {
  glogi: [-10.6, 0.5],
  gingerbread: [10.6, 0.5],
  tree: [0, 4.8],
  carousel: [13, 7.6],
  rink: [-18, 12],
  viewpoint: [-18, -9],
};
const BOUNDS = { x0: -18.8, x1: 18.8, z0: -12.2, z1: 14.5 };
const CAM_BOX = { x0: -20.8, x1: 20.8, z0: -14, z1: 17.8 }; // a câmera não entra nas casas
const SPEED = 3.3;
const ARRIVE = 1.3;

function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dfe6f2';
  g.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 9; x++) {
      const v = 160 + Math.floor(rnd() * 30);
      g.fillStyle = `rgb(${v - 4},${v - 8},${v - 14})`;
      g.beginPath();
      g.roundRect(x * 32 + (y % 2 ? 16 : 0) - 16 + 3, y * 32 + 3, 26, 26, 8);
      g.fill();
      if (rnd() > 0.45) {
        g.fillStyle = 'rgba(245,248,255,0.9)';
        g.beginPath();
        g.ellipse(x * 32 + 8 + rnd() * 16, y * 32 + 8 + rnd() * 16, 7 + rnd() * 8, 4 + rnd() * 5, rnd() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(28, 24);
  t.anisotropy = 4;
  return t;
}

// Caminhos do público: voltas retangulares pelos corredores entre as barracas.
function loopPath(i) {
  const lanes = [
    { x0: -9.5, x1: 9.5, z0: -3.6, z1: 4.6 },
    { x0: -16.5, x1: 16.5, z0: -9.0, z1: 10.0 },
    { x0: -10.5, x1: 10.5, z0: -4.0, z1: 5.0 },
  ];
  const L = lanes[i % lanes.length];
  const off = ((i * 37) % 10) / 10 - 0.5;
  const x0 = L.x0 + off;
  const x1 = L.x1 - off;
  const z0 = L.z0 + off * 0.6;
  const z1 = L.z1 - off * 0.6;
  const w = x1 - x0;
  const hgt = z1 - z0;
  const per = 2 * (w + hgt);
  const dir = i % 2 ? 1 : -1;
  return {
    speed: 1.0 + ((i * 7) % 5) * 0.12,
    at(t) {
      let d = (((t * dir) % per) + per) % per;
      let x;
      let z;
      let hd;
      if (d < w) (x = x0 + d), (z = z0), (hd = Math.PI / 2);
      else if ((d -= w) < hgt) (x = x1), (z = z0 + d), (hd = 0);
      else if ((d -= hgt) < w) (x = x1 - d), (z = z1), (hd = -Math.PI / 2);
      else (d -= w), (x = x0), (z = z1 - d), (hd = Math.PI);
      if (dir < 0) hd += Math.PI;
      return [x, z, hd, true];
    },
  };
}

export function createSquare({ stage, ui, manager, content }) {
  const c = content.square;
  const group = new THREE.Group();
  const progress = manager.progress;
  const step = Math.min(progress.squareStep ?? 0, GOALS.length - 1);
  const goal = GOALS[step];
  const targets = goal === 'carousel' ? ['carousel', 'rink'] : [goal];

  // ---------- cenário ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 40), new THREE.MeshStandardMaterial({ map: cobbleTexture(), color: 0xd6ccc4, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.01, 1.5);
  group.add(ground);

  const hall = createTownHall();
  hall.position.set(-3, 0, -14.6);
  group.add(hall);
  // Casas nos quatro lados, com telhados nevados (uma malha só por material).
  group.add(
    createOldTown([
      { x: -21.6, z: 1, ry: Math.PI / 2, repeat: 2, shift: 1 },
      { x: 21.6, z: 1, ry: -Math.PI / 2, repeat: 2, shift: 3 },
      { x: 0, z: 18.4, ry: Math.PI, repeat: 2, shift: 2 },
      { x: 15.2, z: -15, ry: 0, repeat: 1, shift: 4 },
    ]),
  );
  const olaf = createOlafSpire();
  olaf.position.set(-12, 0, -30);
  group.add(olaf);

  const tree = createTree({ height: 13 });
  group.add(tree);

  // Barracas em fileiras, com corredores (como nas fotos).
  const stalls = [];
  for (const x of [-12.5, -8.5, -4.5, 4.5, 8.5, 12.5]) {
    stalls.push({ x, z: -6.4, ry: 0 });
    stalls.push({ x, z: 7.4, ry: Math.PI });
  }
  stalls.push({ x: -13.5, z: 0.5, ry: Math.PI / 2, sign: content.glogi.title });
  stalls.push({ x: 13.5, z: 0.5, ry: -Math.PI / 2, sign: content.gingerbread.title });
  for (const x of [-15, -11, -7, 9.5, 13.5]) stalls.push({ x, z: -10.6, ry: 0 });
  group.add(createStalls(stalls));

  const stageTent = createStage();
  stageTent.position.set(4.5, 0, -11.6);
  group.add(stageTent);
  const carousel = createCarousel();
  carousel.group.position.set(13, 0, 11.6);
  group.add(carousel.group);
  const santa = createSantaHouse();
  santa.position.set(-13.5, 0, 12.6);
  santa.rotation.y = Math.PI;
  group.add(santa);
  const rinkSign = createSignpost(content.rink.title, -1);
  rinkSign.position.set(-18.6, 0, 13.6);
  const viewSign = createSignpost(content.viewpoint.title, -1);
  viewSign.position.set(-18.6, 0, -7.4);
  group.add(rinkSign, viewSign);
  // Varais de luz do topo da árvore até a cumeeira das barracas mais próximas.
  const ends = stalls
    .filter((st) => Math.abs(st.z) < 8)
    .map((st) => [st.x - Math.sin(st.ry) * 1.2, 3.5, st.z - Math.cos(st.ry) * 1.2]);
  group.add(createFestoons([0, 12.4, 0], ends, { sag: 1.6 }));

  const crowd = createCrowd(34, loopPath);
  group.add(crowd.group);

  // Obstáculos (círculos no chão). O centro da barraca fica um pouco atrás da frente.
  const colliders = [
    [0, 0, 3.4],
    [13, 11.6, 3.1],
    [-13.5, 13.4, 2.2],
    [4.5, -11.6, 3.2],
    ...stalls.map((s) => [s.x - Math.sin(s.ry) * 1.1, s.z - Math.cos(s.ry) * 1.1, 1.9]),
  ];

  // ---------- os dois ----------
  const couple = createCouple();
  const start = step > 0 ? GOAL_POS[GOALS[step - 1]] : [0, 10.5];
  const pos = new THREE.Vector3(start[0], 0, start[1]);
  couple.group.position.copy(pos);
  group.add(couple.group);
  couple.play('hold');
  let heading = Math.PI;

  // Câmera em órbita: yaw (volta em torno do casal) e pitch (inclinação).
  let yaw = 0;
  let pitch = 0.75;
  let yawVel = 0;
  const DIST = 11.5;
  const camTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  function placeCamera(snap, dt = 1) {
    const look = pos.clone().add(new THREE.Vector3(-Math.sin(yaw) * 2.5, 1.3, -Math.cos(yaw) * 2.5));
    const want = new THREE.Vector3(
      pos.x + Math.sin(yaw) * Math.cos(pitch) * DIST,
      1.3 + Math.sin(pitch) * DIST,
      pos.z + Math.cos(yaw) * Math.cos(pitch) * DIST,
    );
    // Se a câmera sairia da praça (entraria nas casas), chega mais perto pelo mesmo raio.
    const dir = want.clone().sub(look);
    let k = 1;
    for (const [axis, lo, hi] of [['x', CAM_BOX.x0, CAM_BOX.x1], ['z', CAM_BOX.z0, CAM_BOX.z1]]) {
      if (want[axis] > hi) k = Math.min(k, (hi - look[axis]) / dir[axis]);
      if (want[axis] < lo) k = Math.min(k, (lo - look[axis]) / dir[axis]);
    }
    want.copy(look).addScaledVector(dir, Math.max(0.35, k));
    if (snap) {
      camPos.copy(want);
      camTarget.copy(look);
    } else {
      camPos.lerp(want, Math.min(1, dt * 5));
      camTarget.lerp(look, Math.min(1, dt * 6));
    }
    stage.camera.position.copy(camPos);
    stage.camera.lookAt(camTarget);
  }

  // ---------- caminho de luzinhas e marcador ----------
  const DOTS = 56;
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), DOTS);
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
  function updatePath(t) {
    // Segue a reta até o objetivo e contorna os obstáculos (passos curtos).
    const g = GOAL_POS[targets[0]];
    const b = new THREE.Vector3(g[0], 0, g[1]);
    const p = pos.clone();
    let n = 0;
    for (let i = 0; i < 260 && n < DOTS; i++) {
      const to = b.clone().sub(p);
      if (to.length() < 0.8) break;
      p.addScaledVector(to.normalize(), 0.15);
      for (const [cx, cz, r] of colliders) {
        const vx = p.x - cx;
        const vz = p.z - cz;
        const d = Math.hypot(vx, vz);
        if (d < r + 0.3) {
          const tx = -vz / (d || 1);
          const tz = vx / (d || 1);
          const side = Math.sign(tx * (b.x - p.x) + tz * (b.z - p.z)) || 1;
          p.x = cx + (vx / (d || 1)) * (r + 0.3) + tx * side * 0.12;
          p.z = cz + (vz / (d || 1)) * (r + 0.3) + tz * side * 0.12;
        }
      }
      if (i % 4 === 3) {
        dummy.position.set(p.x, 0.12, p.z);
        dummy.scale.setScalar(0.7 + 0.6 * Math.max(0, Math.sin(t * 5 - n * 0.45)));
        dummy.updateMatrix();
        dots.setMatrixAt(n++, dummy.matrix);
      }
    }
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (let i = n; i < DOTS; i++) dots.setMatrixAt(i, dummy.matrix);
    dots.instanceMatrix.needsUpdate = true;
  }

  // ---------- interface ----------
  const goalText = targets.map((t) => c.goals[t]).join(' · ');
  const hint = h('p', { class: 'hint breathe' }, c.joystickHint);
  const hint2 = h('p', { class: 'hint breathe' }, c.rotateHint);
  const screen = h(
    'div',
    { class: 'screen square' },
    h('div', { class: 'top' }, h('div', { class: 'goal-pill' }, h('span', { class: 'goal-star' }, c.goalIcon), h('span', {}, goalText))),
    h('div', { class: 'bottom' }, h('div', { class: 'hint-row' }, hint, hint2)),
  );
  const joyZone = h('div', { class: 'joy-zone left' });
  const lookZone = h('div', { class: 'joy-zone right' });
  let joy = null;
  const input = { x: 0, y: 0 };
  const keys = new Set();
  const onKey = (e) => {
    if (e.type === 'keydown') {
      keys.add(e.code);
      hint.classList.add('hidden-soft');
    } else keys.delete(e.code);
  };
  // Arrastar no lado direito gira a câmera.
  let looking = null;
  const lookDown = (e) => {
    looking = { id: e.pointerId, x: e.clientX, y: e.clientY };
    lookZone.setPointerCapture?.(e.pointerId);
    hint2.classList.add('hidden-soft');
  };
  const lookMove = (e) => {
    if (!looking || e.pointerId !== looking.id) return;
    const dx = e.clientX - looking.x;
    const dy = e.clientY - looking.y;
    looking.x = e.clientX;
    looking.y = e.clientY;
    yaw -= dx * 0.009;
    yawVel = -dx * 0.009;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.005, 0.28, 1.05);
  };
  const lookUp = (e) => {
    if (looking && e.pointerId === looking.id) looking = null;
  };
  let arrived = false;
  let timers = [];

  function arrive(target) {
    if (arrived) return;
    arrived = true;
    couple.play('hold');
    sfx.yes();
    buzz([20, 40, 20]);
    progress.squareStep = GOALS.indexOf(target) + 1;
    saveProgress(progress);
    timers.push(setTimeout(() => manager.go(target), 900));
  }

  return {
    enter() {
      ui.append(screen, joyZone, lookZone);
      joy = nipplejs.create({ zone: joyZone, mode: 'dynamic', color: '#fff6e6', size: 120, threshold: 0.05 });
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
      lookZone.addEventListener('pointerdown', lookDown);
      lookZone.addEventListener('pointermove', lookMove);
      lookZone.addEventListener('pointerup', lookUp);
      lookZone.addEventListener('pointercancel', lookUp);
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      stage.scene.add(group);
      stage.setMood('evening');
      couple.setFar(true);
      placeCamera(true);
    },

    update(dt, t) {
      // Q/E giram a câmera no computador; o giro do dedo continua um pouquinho (inércia).
      if (keys.has('KeyQ')) yaw += dt * 1.6;
      if (keys.has('KeyE')) yaw -= dt * 1.6;
      if (!looking) {
        yaw += yawVel;
        yawVel *= Math.pow(0.02, dt);
      }

      const ix = input.x + (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      const iy = input.y + (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      const mag = Math.min(1, Math.hypot(ix, iy));
      const moving = !arrived && mag > 0.08;
      if (moving) {
        // Movimento relativo à câmera: para cima = para onde a câmera olha.
        const nx = ix / (Math.hypot(ix, iy) || 1);
        const ny = iy / (Math.hypot(ix, iy) || 1);
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);
        const dx = (rx * nx + fx * ny) * mag;
        const dz = (rz * nx + fz * ny) * mag;
        pos.x += dx * SPEED * dt;
        pos.z += dz * SPEED * dt;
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
      placeCamera(false, dt);

      carousel.update(dt, t);
      crowd.update(dt, t);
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
      stage.setMood('bright');
      joy?.destroy();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      disposeGroup(group);
    },
  };
}
