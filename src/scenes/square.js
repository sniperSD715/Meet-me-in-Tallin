import * as THREE from 'three';
import nipplejs from 'nipplejs';
import { h } from '../ui/dom.js';
import { createCouple } from '../world/avatar/index.js';
import { createMarketSet } from '../world/marketSet.js';
import { disposeGroup } from '../world/stage.js';
import { saveProgress } from '../sceneManager.js';
import { isTodo } from '../content.js';
import { createAlbumButton } from '../ui/notes.js';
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
  carousel: [0, 10.2],
  rink: [-18, 12],
  viewpoint: [-18, -9],
};
const BOUNDS = { x0: -18.8, x1: 18.8, z0: -12.2, z1: 14.5 };
const CAM_BOX = { x0: -20.8, x1: 20.8, z0: -14, z1: 17.8 }; // a câmera não entra nas casas
const SPEED = 3.3;
const ARRIVE = 1.3;

export function createSquare({ stage, ui, manager, content }) {
  const c = content.square;
  const group = new THREE.Group();
  const progress = manager.progress;
  const step = Math.min(progress.squareStep ?? 0, GOALS.length - 1);
  const goal = GOALS[step];
  const targets = goal === 'carousel' ? ['carousel', 'rink'] : [goal];

  // ---------- cenário (o mesmo das paradas) ----------
  const set = createMarketSet(content);
  group.add(set.group);
  const { tree, stalls, fronts, props, vendors } = set;
  // A árvore só fica completa (luzes que cintilam, estrela) depois de acesa na parada.
  if ((progress.squareStep ?? 0) < 3) {
    tree.userData.setSparkle(0);
    tree.userData.setLit(0.9);
  }

  // Obstáculos (círculos no chão). O centro da barraca fica um pouco atrás da frente.
  const colliders = [
    [0, 0, 3.4],
    [0, 14.2, 3.1],
    [-13.5, 13.4, 2.2],
    [4.5, -11.6, 3.2],
    ...stalls.map((s) => [s.x - Math.sin(s.ry) * 1.1, s.z - Math.cos(s.ry) * 1.1, 1.9]),
  ];

  // ---------- os dois ----------
  const couple = createCouple();
  // Volta de uma parada repetida: começa na frente dela.
  const back = progress.returnTo;
  delete progress.returnTo;
  const start = back ? GOAL_POS[back] : step > 0 ? GOAL_POS[GOALS[step - 1]] : [0, 10.5];
  const pos = new THREE.Vector3(start[0], 0, start[1]);
  couple.group.position.copy(pos);
  group.add(couple.group);
  couple.play('hold');
  let heading = Math.PI;
  // Teste no computador: window.__squareDebug.go(x, z, yaw) teleporta o casal.
  if (import.meta.env.DEV) window.__squareDebug = { go: (x, z, y = yaw, pt = pitch) => (pos.set(x, 0, z), (yaw = y), (pitch = pt)) };

  // Câmera em órbita: yaw (volta em torno do casal) e pitch (inclinação).
  let yaw = 0;
  let pitch = 0.75;
  let yawVel = 0;
  // Distância da câmera: o jogador aproxima/afasta (botões, pinça, roda).
  const DIST_MIN = 4.2;
  const DIST_MAX = 17;
  let dist = progress.camDist ?? 11.5;
  let distWant = dist;
  const zoomBy = (k) => {
    distWant = THREE.MathUtils.clamp(distWant * k, DIST_MIN, DIST_MAX);
    progress.camDist = distWant;
  };
  const camTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  function placeCamera(snap, dt = 1) {
    const look = pos.clone().add(new THREE.Vector3(-Math.sin(yaw) * 2.5, 1.3, -Math.cos(yaw) * 2.5));
    const want = new THREE.Vector3(
      pos.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      1.3 + Math.sin(pitch) * dist,
      pos.z + Math.cos(yaw) * Math.cos(pitch) * dist,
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
  // Dois dedos no lado direito: pinça para aproximar/afastar.
  const touches = new Map();
  let pinch = 0;
  const pinchDist = () => {
    const [a, b] = [...touches.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const lookDown = (e) => {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      pinch = pinchDist();
      looking = null;
      return;
    }
    looking = { id: e.pointerId, x: e.clientX, y: e.clientY };
    lookZone.setPointerCapture?.(e.pointerId);
    hint2.classList.add('hidden-soft');
  };
  const lookMove = (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && pinch) {
      const d = pinchDist();
      if (d > 10) zoomBy(pinch / d);
      pinch = d;
      return;
    }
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
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch = 0;
    if (looking && e.pointerId === looking.id) looking = null;
  };
  const onWheel = (e) => zoomBy(1 + THREE.MathUtils.clamp(e.deltaY, -100, 100) * 0.0015);
  const zoomBtns = h(
    'div',
    { class: 'zoom-btns' },
    h('button', { class: 'zoom-btn', type: 'button', 'aria-label': c.zoomIn, onclick: () => zoomBy(0.75) }, c.zoomIn),
    h('button', { class: 'zoom-btn', type: 'button', 'aria-label': c.zoomOut, onclick: () => zoomBy(1 / 0.75) }, c.zoomOut),
  );
  let arrived = false;
  let timers = [];

  // ---------- balão do atendente (um por vez, a menos de 2,5 m) ----------
  const BUBBLE_DIST = 2.5;
  const bubbleText = h('p', { class: 'bubble-text' });
  const bubbleNote = h('p', { class: 'bubble-note' });
  const bubble = h('div', { class: 'stall-bubble hidden' }, bubbleText, bubbleNote);
  let bubbleId = null;
  const headPos = new THREE.Vector3();
  function bubbleFor(id) {
    const st = c.stalls[id];
    if (!st) return null;
    if (id === 'c1') {
      // Barraca secreta: sem vendedor; o bilhete só aparece quando o Daniel escrever.
      const note = isTodo(st.note) && !import.meta.env.DEV ? '' : st.note;
      return { text: st.foundLine, note };
    }
    return st.vendorLine ? { text: st.vendorLine, note: '' } : null;
  }
  function updateBubble() {
    let best = null;
    let bestD = BUBBLE_DIST;
    for (const f of fronts) {
      const d = Math.hypot(pos.x - f.x, pos.z - f.z);
      if (d < bestD) (bestD = d), (best = f.id);
    }
    const info = best && !photoOpen ? bubbleFor(best) : null;
    if (!info) {
      if (bubbleId) bubble.classList.add('hidden');
      bubbleId = null;
      return;
    }
    if (best !== bubbleId) {
      bubbleId = best;
      bubbleText.textContent = info.text;
      bubbleNote.textContent = info.note;
      bubbleNote.style.display = info.note ? '' : 'none';
      bubble.classList.remove('hidden');
    }
    const lay = stalls.find((st) => st.id === best);
    if (vendors.heads[best]) headPos.copy(vendors.heads[best]);
    else headPos.set(lay.x, 2.3, lay.z);
    headPos.project(stage.camera);
    const r = stage.renderer.domElement.getBoundingClientRect();
    const half = bubble.offsetWidth / 2 + 8;
    const x = THREE.MathUtils.clamp((headPos.x * 0.5 + 0.5) * r.width, half, r.width - half);
    const y = Math.max(90, (-headPos.y * 0.5 + 0.5) * r.height);
    bubble.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }

  // ---------- fotos escondidas (só as que existem em public/photos) ----------
  const photoSpots = [];
  let photoOpen = false;
  for (const [id, path] of Object.entries(c.hiddenPhotos ?? {})) {
    const anchor = props.photoAnchors[id];
    if (!anchor) continue;
    const img = new Image();
    img.onload = () => {
      if (disposed) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      const aspect = img.naturalWidth / img.naturalHeight || 1;
      const ph = 0.3;
      const pw = Math.min(0.42, ph * aspect);
      const frame = new THREE.Mesh(new THREE.PlaneGeometry(pw + 0.05, ph + 0.09), new THREE.MeshStandardMaterial({ color: 0xfbf8f0, roughness: 0.8, side: THREE.DoubleSide }));
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex }));
      pic.position.set(0, 0.02, 0.002);
      const polaroid = new THREE.Group();
      polaroid.add(frame, pic);
      polaroid.position.copy(anchor.position);
      polaroid.quaternion.copy(anchor.quaternion);
      group.add(polaroid);
      const f = fronts.find((x) => x.id === id);
      photoSpots.push({ id, path, polaroid, x: f.x, z: f.z, found: progress.photos.includes(path) });
    };
    img.src = path;
  }
  const photoImg = h('img', { class: 'photo-img', alt: '' });
  const photoCard = h(
    'div',
    { class: 'photo-card hidden' },
    h('div', { class: 'photo-frame' }, photoImg, h('p', { class: 'photo-caption' }, c.photoFound), h('button', { class: 'btn', onclick: () => closePhoto() }, c.photoClose)),
  );
  function openPhoto(spot) {
    spot.found = true;
    if (!progress.photos.includes(spot.path)) progress.photos.push(spot.path);
    saveProgress(progress);
    photoImg.src = spot.path;
    photoCard.classList.remove('hidden');
    photoOpen = true;
    input.x = input.y = 0;
    sfx.yes();
    buzz([15, 30, 15]);
  }
  function closePhoto() {
    photoCard.classList.add('hidden');
    photoOpen = false;
  }
  function updatePhotos(t) {
    for (const sp of photoSpots) {
      sp.polaroid.rotation.z = Math.sin(t * 1.3 + sp.x) * 0.05;
      if (!sp.found && !photoOpen && !arrived && Math.hypot(pos.x - sp.x, pos.z - sp.z) < 1.6) openPhoto(sp);
    }
  }
  let disposed = false;

  const album = createAlbumButton({ ui, content, progress, onOpen: () => { input.x = input.y = 0; } });

  // ---------- repetir paradas já feitas ----------
  const REPLAYABLE = ['glogi', 'gingerbread', 'tree', 'carousel'];
  const doneStops = REPLAYABLE.filter((id) => GOALS.indexOf(id) < (progress.squareStep ?? 0) && !targets.includes(id));
  // Ao voltar de uma parada, o botão só aparece depois de se afastar um pouco.
  const armed = Object.fromEntries(doneStops.map((id) => [id, !(start[0] === GOAL_POS[id][0] && start[1] === GOAL_POS[id][1])]));
  const replayBtn = h('button', { class: 'btn small replay-btn hidden-soft', type: 'button' });
  let replayId = null;
  replayBtn.addEventListener('click', () => {
    if (!replayId || arrived) return;
    arrived = true;
    sfx.yes();
    progress.returnTo = replayId;
    saveProgress(progress);
    manager.go(replayId);
  });
  function updateReplay() {
    let found = null;
    for (const id of doneStops) {
      const d = Math.hypot(pos.x - GOAL_POS[id][0], pos.z - GOAL_POS[id][1]);
      if (d > 3) armed[id] = true;
      if (armed[id] && d < 1.8) found = id;
    }
    if (found === replayId) return;
    replayId = found;
    if (found) replayBtn.textContent = c.replay[found];
    replayBtn.classList.toggle('hidden-soft', !found);
  }

  // ---------- medidor de FPS (?fps) para testar no celular ----------
  const showFps = new URLSearchParams(location.search).has('fps');
  const fpsBox = showFps ? h('div', { class: 'fps-meter' }) : null;
  let fpsFrames = 0;
  let fpsTime = 0;
  function updateFps(dt) {
    if (!fpsBox) return;
    fpsFrames++;
    fpsTime += dt;
    if (fpsTime < 0.5) return;
    const info = stage.renderer.info.render;
    fpsBox.textContent = `${Math.round(fpsFrames / fpsTime)} fps · ${info.calls} draws · ${(info.triangles / 1000).toFixed(0)}k tris`;
    fpsFrames = 0;
    fpsTime = 0;
  }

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
      ui.append(screen, joyZone, lookZone, zoomBtns, replayBtn, bubble, photoCard, album.el);
      if (fpsBox) ui.append(fpsBox);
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
      window.addEventListener('wheel', onWheel, { passive: true });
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
      if (keys.has('Equal') || keys.has('NumpadAdd')) zoomBy(1 - dt);
      if (keys.has('Minus') || keys.has('NumpadSubtract')) zoomBy(1 + dt);
      dist += (distWant - dist) * Math.min(1, dt * 6);
      // De perto aparecem os detalhes pequenos dos avatares.
      couple.setFar(dist > 8);
      if (!looking) {
        yaw += yawVel;
        yawVel *= Math.pow(0.02, dt);
      }

      const ix = input.x + (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      const iy = input.y + (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      const mag = Math.min(1, Math.hypot(ix, iy));
      const moving = !arrived && !photoOpen && mag > 0.08;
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

      set.update(dt, t, stage.camera, stage.renderer);
      updatePhotos(t);
      updateBubble();
      updateReplay();
      updateFps(dt);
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
      disposed = true;
      timers.forEach(clearTimeout);
      stage.setMood('bright');
      joy?.destroy();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('wheel', onWheel);
      disposeGroup(group);
    },
  };
}
