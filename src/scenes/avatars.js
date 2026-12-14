import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createBitmoji } from '../world/bitmoji.js';
import { disposeGroup } from '../world/stage.js';

// Vitrine dos bonecos (só desenvolvimento): ?scene=avatars ou #avatars
// Arrastar para os lados faz o casal andar até lá; o botão troca a câmera.

const VIEWS = [
  { label: 'closeUp', position: [0, 2.2, 5.2], target: [0, 1.0, 0] },
  { label: 'gameView', position: [0, 6, 6.5], target: [0, 0.8, 0] },
];
const LIMIT = 1.1; // até onde eles andam para os lados (cabe na tela em pé)
const SPEED = 1.6;

export function createAvatars({ stage, ui, content }) {
  const c = content.dev;
  const group = new THREE.Group();
  const couple = createBitmoji('couple');
  group.add(couple.group);

  let view = 0;
  let targetX = 0;
  let dragging = false;

  const viewBtn = h('button', { class: 'btn small ghost', type: 'button' }, c[VIEWS[1].label]);
  const screen = h(
    'div',
    { class: 'screen' },
    h('div', { class: 'top' }, h('p', { class: 'hint' }, c.dragToWalk)),
    h('div', { class: 'bottom' }, h('div', { class: 'row wrap' }, viewBtn)),
  );

  function toggleView() {
    view = (view + 1) % VIEWS.length;
    const cam = VIEWS[view];
    stage.setCamera(cam.position, cam.target);
    viewBtn.textContent = c[VIEWS[(view + 1) % VIEWS.length].label];
  }

  // Converte a posição do dedo na tela para um x no chão.
  const toX = (clientX) => ((clientX / window.innerWidth) * 2 - 1) * LIMIT;
  const onDown = (e) => {
    dragging = true;
    targetX = toX(e.clientX);
  };
  const onMove = (e) => {
    if (dragging) targetX = toX(e.clientX);
  };
  const onUp = () => (dragging = false);

  return {
    enter() {
      stage.setCamera(VIEWS[0].position, VIEWS[0].target);
      stage.scene.add(group);
      ui.append(screen);
      viewBtn.addEventListener('click', toggleView);
      stage.renderer.domElement.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    update(dt, t) {
      const x = couple.group.position.x;
      const dx = targetX - x;
      const moving = Math.abs(dx) > 0.03;
      couple.setWalking(moving);
      if (moving) {
        couple.face(dx);
        couple.group.position.x += Math.sign(dx) * Math.min(Math.abs(dx), SPEED * dt);
      }
      couple.update(dt, t, stage.camera);
    },
    exit() {
      stage.renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposeGroup(group);
    },
  };
}
