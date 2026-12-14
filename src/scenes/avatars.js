import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createCouple } from '../world/characters.js';
import { disposeGroup } from '../world/stage.js';

// Vitrine dos avatares (só desenvolvimento): ?scene=avatars
// Arrastar gira os dois; botões trocam a pose e a distância da câmera.

// Vistas: corpo inteiro, rostos de perto e a câmera prevista para a praça (~45°).
const VIEWS = [
  { label: 'fullBody', position: [0, 1.5, 4.3], target: [0, 1.0, 0] },
  { label: 'faces', position: [0, 1.66, 1.9], target: [0, 1.6, 0] },
  { label: 'gameView', position: [0, 5.5, 5.5], target: [0, 0.9, 0] },
];

export function createAvatars({ stage, ui, content }) {
  const c = content.dev;
  const group = new THREE.Group();
  const couple = createCouple();
  group.add(couple.group);

  let mode = 'idle';
  let view = 0;
  let spin = 0;
  let dragging = false;
  let lastX = 0;
  let autoSpin = true;

  const buttons = {
    wave: h('button', { class: 'btn small', type: 'button' }, c.wave),
    walk: h('button', { class: 'btn small', type: 'button' }, c.walk),
    view: h('button', { class: 'btn small ghost', type: 'button' }, c[VIEWS[1].label]),
  };
  const screen = h(
    'div',
    { class: 'screen' },
    h('div', { class: 'top' }, h('p', { class: 'hint' }, c.dragToTurn)),
    h('div', { class: 'bottom' }, h('div', { class: 'row wrap' }, buttons.wave, buttons.walk, buttons.view)),
  );

  function setMode(next) {
    mode = mode === next ? 'idle' : next;
    couple.holdHands(mode === 'walk');
    couple.setPose(mode === 'walk' ? 'walk' : mode === 'wave' ? 'wave' : 'idle');
    buttons.wave.classList.toggle('red', mode === 'wave');
    buttons.walk.classList.toggle('red', mode === 'walk');
  }

  function toggleView() {
    view = (view + 1) % VIEWS.length;
    const cam = VIEWS[view];
    stage.setCamera(cam.position, cam.target);
    buttons.view.textContent = c[VIEWS[(view + 1) % VIEWS.length].label];
  }

  const onDown = (e) => {
    dragging = true;
    autoSpin = false;
    lastX = e.clientX;
  };
  const onMove = (e) => {
    if (!dragging) return;
    spin += (e.clientX - lastX) * 0.012;
    lastX = e.clientX;
  };
  const onUp = () => (dragging = false);

  return {
    enter() {
      stage.setCamera(VIEWS[0].position, VIEWS[0].target);
      stage.scene.add(group);
      ui.append(screen);
      buttons.wave.addEventListener('click', () => setMode('wave'));
      buttons.walk.addEventListener('click', () => setMode('walk'));
      buttons.view.addEventListener('click', toggleView);
      stage.renderer.domElement.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    update(dt, t) {
      if (autoSpin) spin = Math.sin(t * 0.4) * 0.6;
      group.rotation.y = spin;
      couple.update(dt, t);
    },
    exit() {
      stage.renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposeGroup(group);
    },
  };
}
