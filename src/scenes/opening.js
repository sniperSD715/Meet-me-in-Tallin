import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createGiftBox, createSparkles } from '../world/props.js';
import { disposeGroup } from '../world/stage.js';
import { unlockAudio } from '../audio/audio.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 1: abertura. Caixa de presente na neve; o toque libera o áudio e abre a caixa.

const READY_MS = 1500; // tempo mínimo do "getting ready"
const OPEN_MS = 1400; // duração da animação de abrir antes de trocar de cena

export function createOpening({ stage, ui, manager, content }) {
  const c = content.opening;
  const group = new THREE.Group();
  const gift = createGiftBox();
  const sparkles = createSparkles(70);
  group.add(gift.group, sparkles.points);

  let state = 'loading'; // loading -> ready -> opening
  let lidVel = new THREE.Vector3();
  let lidSpin = 0;
  let timers = [];

  const bottom = h('div', { class: 'bottom' }, h('p', { class: 'subtitle breathe' }, c.loading));
  const screen = h(
    'div',
    { class: 'screen' },
    h('div', { class: 'top fade-in' }, h('h1', { class: 'title' }, c.title)),
    bottom,
  );

  function showReady() {
    state = 'ready';
    screen.style.pointerEvents = 'auto'; // a tela inteira vira o botão
    bottom.replaceChildren(
      h('button', { class: 'btn pulse fade-in', type: 'button' }, c.tap),
      h('p', { class: 'hint fade-in' }, c.sound),
    );
  }

  function open() {
    if (state !== 'ready') return;
    state = 'opening';
    unlockAudio(); // precisa ser dentro do toque
    buzz(25);
    sfx.open();
    bottom.replaceChildren();
    lidVel.set(1.2, 7.5, 0.8);
    lidSpin = 5;
    sparkles.burst(new THREE.Vector3(0, 1.8, 0));
    timers.push(setTimeout(() => manager.go(manager.resumeTarget()), OPEN_MS));
  }

  return {
    enter() {
      stage.setCamera([0, 6.2, 8.2], [0, 1.2, 0]);
      stage.scene.add(group);
      ui.append(screen);
      screen.addEventListener('pointerup', open);
      timers.push(setTimeout(showReady, READY_MS));
    },

    update(dt, t) {
      sparkles.update(dt);
      if (state === 'opening') {
        lidVel.y -= 14 * dt;
        gift.lid.position.addScaledVector(lidVel, dt);
        gift.lid.rotation.z -= lidSpin * dt;
        gift.lid.rotation.x += lidSpin * 0.4 * dt;
        return;
      }
      // Caixa girando devagar; de vez em quando dá pulinhos ("ficando pronta").
      gift.group.rotation.y = t * 0.45;
      const hop = Math.max(0, Math.sin(t * (state === 'ready' ? 4 : 2.5)));
      const strength = state === 'ready' ? 0.22 : 0.08;
      gift.lid.position.y = 1.6 + hop * hop * strength;
      gift.group.rotation.z = Math.sin(t * 9) * hop * 0.03;
    },

    exit() {
      timers.forEach(clearTimeout);
      timers = [];
      screen.removeEventListener('pointerup', open);
      disposeGroup(group);
    },
  };
}
