import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createGiftBox, createSparkles } from '../world/props.js';
import { disposeGroup } from '../world/stage.js';
import { unlockAudio } from '../audio/audio.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 1: abertura. Caixa de presente na neve; o toque libera o áudio e abre a caixa.

const READY_MS = 1500; // tempo mínimo do "getting ready"
const OPEN_MS = 2600; // duração da animação de abrir (tampa voa, cartão sai) antes de trocar de cena

export function createOpening({ stage, ui, manager, content }) {
  const c = content.opening;
  const group = new THREE.Group();
  const b = content.boarding;
  const gift = createGiftBox({ airline: b.airline, header: b.header, from: b.from, to: b.to });
  const sparkles = createSparkles(70);
  group.add(gift.group, sparkles.points);

  let state = 'loading'; // loading -> ready -> opening
  let lidVel = new THREE.Vector3();
  let lidSpin = 0;
  let openT = 0;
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
    lidVel.set(3.4, 6.8, 1.6); // a tampa sai voando para o lado (não cai de volta na caixa)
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
        openT += dt;
        // O cartão sobe de dentro da caixa e vira de frente para a câmera.
        const k = Math.min(1, Math.max(0, (openT - 0.25) / 0.9));
        const ease = 1 - (1 - k) ** 3;
        gift.ticket.position.y = 0.8 + 1.9 * ease;
        gift.ticket.scale.setScalar(1 + 0.5 * ease);
        // Vira de frente para a câmera, com um balancinho.
        gift.ticket.lookAt(stage.camera.position);
        gift.ticket.rotateZ(Math.sin(openT * 3) * 0.06 * ease);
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
