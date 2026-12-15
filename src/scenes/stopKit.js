import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createCouple } from '../world/avatar/index.js';
import { createMarketSet } from '../world/marketSet.js';
import { disposeGroup } from '../world/stage.js';
import { createAlbumButton } from '../ui/notes.js';

// Base comum das paradas da praça (glögi, piparkoogid, árvore, carrossel):
// o mesmo cenário do mercado visto de perto, o casal, uma câmera que desliza
// suave entre enquadramentos, uma linha de dica e uma camada de toque.

export function createStopKit({ stage, ui, manager, content }, { crowd = 0 } = {}) {
  const group = new THREE.Group();
  const set = createMarketSet(content, { crowd });
  group.add(set.group);
  const couple = createCouple();
  group.add(couple.group);
  couple.play('hold');

  // Ponto local de uma barraca (frente em +z) no mundo.
  const stallPoint = (id, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(set.stallMatrix(id));
  const stallYaw = (id) => set.stalls.find((s) => s.id === id).ry;

  // Câmera: posição e alvo seguem o "quero" com amortecimento.
  const cam = { pos: new THREE.Vector3(0, 6, 12), look: new THREE.Vector3(), wantPos: new THREE.Vector3(0, 6, 12), wantLook: new THREE.Vector3(), speed: 1.6 };
  function shot(pos, look, { snap = false, speed = 1.6 } = {}) {
    cam.wantPos.copy(pos);
    cam.wantLook.copy(look);
    cam.speed = speed;
    if (snap) {
      cam.pos.copy(pos);
      cam.look.copy(look);
    }
  }

  // Interface: dica embaixo, camada de toque e o botão do álbum.
  const hint = h('p', { class: 'hint breathe hidden-soft' });
  const title = h('div', { class: 'goal-pill hidden-soft' });
  const bottom = h('div', { class: 'bottom' });
  const screen = h('div', { class: 'screen stop' }, h('div', { class: 'top' }, title), h('div', { class: 'spacer' }), bottom, h('div', { class: 'hint-row' }, hint));
  const tapLayer = h('button', { class: 'tap-layer', type: 'button', 'aria-label': 'tap' });
  let onTap = null;
  tapLayer.addEventListener('click', () => {
    const fn = onTap;
    if (!fn) return;
    onTap = null;
    tapLayer.classList.remove('active');
    fn();
  });
  const album = createAlbumButton({ ui, content, progress: manager.progress });

  // Balão de fala preso a um ponto do mundo (atendente).
  const bubble = h('div', { class: 'stall-bubble hidden' }, h('p', { class: 'bubble-text' }));
  let bubbleAt = null;
  const tmpV = new THREE.Vector3();
  function placeBubble() {
    if (!bubbleAt) return;
    tmpV.copy(bubbleAt).project(stage.camera);
    const r = stage.renderer.domElement.getBoundingClientRect();
    const half = bubble.offsetWidth / 2 + 8;
    const x = THREE.MathUtils.clamp((tmpV.x * 0.5 + 0.5) * r.width, half, r.width - half);
    const y = Math.max(110, (-tmpV.y * 0.5 + 0.5) * r.height);
    bubble.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }

  const timers = [];
  const kit = {
    say(text, worldPos) {
      bubbleAt = text ? worldPos.clone() : null;
      if (text) bubble.firstChild.textContent = text;
      bubble.classList.toggle('hidden', !text);
      placeBubble();
    },
    group,
    set,
    couple,
    stallPoint,
    stallYaw,
    shot,
    ui: { screen, bottom, hint, title },
    album,
    showHint(text) {
      hint.textContent = text;
      hint.classList.toggle('hidden-soft', !text);
    },
    showTitle(text) {
      title.textContent = text;
      title.classList.toggle('hidden-soft', !text);
    },
    // Espera um toque em qualquer lugar da tela.
    waitTap(text) {
      kit.showHint(text);
      return new Promise((resolve) => {
        tapLayer.classList.add('active');
        onTap = () => {
          kit.showHint('');
          resolve();
        };
      });
    },
    wait(ms) {
      return new Promise((r) => timers.push(setTimeout(r, ms)));
    },
    // Texto grande que salta no meio da tela (ex.: "Terviseks!").
    pop(text, cls = '') {
      const el = h('div', { class: `pop-text ${cls}` }, text);
      ui.append(el);
      timers.push(setTimeout(() => el.remove(), 2200));
    },
    enter() {
      ui.append(screen, tapLayer, bubble, album.el);
      stage.scene.add(group);
      stage.setMood('evening');
      couple.setFar(false);
      stage.camera.position.copy(cam.pos);
      stage.camera.lookAt(cam.look);
    },
    update(dt, t) {
      const k = 1 - Math.exp(-dt * cam.speed);
      cam.pos.lerp(cam.wantPos, k);
      cam.look.lerp(cam.wantLook, k);
      stage.camera.position.copy(cam.pos);
      stage.camera.lookAt(cam.look);
      couple.update(dt, t);
      set.update(dt, t, stage.camera, stage.renderer);
      placeBubble();
    },
    exit() {
      timers.forEach(clearTimeout);
      onTap = null;
      stage.setMood('bright');
      disposeGroup(group);
    },
  };
  if (import.meta.env.DEV) window.__stopKit = kit;
  return kit;
}

// Caneca de cerâmica com vapor (para o glögi).
export function createMug(color = 0xc8283c) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 16), mat);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.01, 6, 12, Math.PI * 1.3), mat);
  handle.position.set(0.058, 0, 0);
  handle.rotation.z = -Math.PI * 0.65;
  const drink = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.005, 16), new THREE.MeshStandardMaterial({ color: 0x5a1218, roughness: 0.2 }));
  drink.position.y = 0.045;
  g.add(body, handle, drink);
  return g;
}

// Vapor que sobe de um ponto que se mexe (Points com poucos flocos).
export function createSteam(count = 10) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c2 = cv.getContext('2d');
  const gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  c2.fillStyle = gr;
  c2.fillRect(0, 0, 64, 64);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.16, map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.4, depthWrite: false }));
  pts.frustumCulled = false;
  const src = new THREE.Vector3();
  const seeds = Array.from({ length: count }, (_, i) => ({ ph: i / count, dx: (Math.random() - 0.5) * 0.06 }));
  return {
    points: pts,
    update(t, from) {
      from.getWorldPosition(src);
      seeds.forEach((s, i) => {
        const k = (t * 0.5 + s.ph) % 1;
        pos[i * 3] = src.x + s.dx * k + Math.sin(t * 2 + i) * 0.02;
        pos[i * 3 + 1] = src.y + 0.06 + k * 0.45;
        pos[i * 3 + 2] = src.z + s.dx * k;
      });
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export { disposeGroup };
