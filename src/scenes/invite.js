import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createHeart, createHeartGeometry, createSparkles } from '../world/props.js';
import { disposeGroup } from '../world/stage.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 2: convite. "Yes" segue em frente; "Think again" encolhe e foge,
// e na 3ª tentativa vira "Nice try" e some.

const MAX_DODGES = 3;
const MARGIN = 16;

export function createInvite({ stage, ui, manager, content }) {
  const c = content.invite;
  const group = new THREE.Group();

  const heart = createHeart(1.1, 0xf0435f);
  heart.position.set(0, 2.6, 0);
  group.add(heart);

  const sparkles = createSparkles(60, 0xff9fb4);
  group.add(sparkles.points);

  // Coraçõezinhos da comemoração (geometria compartilhada).
  const smallGeo = createHeartGeometry(0.28);
  const smallMats = [0xe0384f, 0xff7a95, 0xf2c14e].map(
    (color) => new THREE.MeshLambertMaterial({ color, flatShading: true }),
  );
  const flyers = [];

  let state = 'asking'; // asking -> yes
  let dodges = 0;
  let yesAt = 0;
  let clock = 0;
  let timers = [];

  const yesBtn = h('button', { class: 'btn red', type: 'button' }, c.yes);
  const noBtn = h('button', { class: 'btn ghost', type: 'button' }, c.thinkAgain);

  const screen = h(
    'div',
    { class: 'screen' },
    h('div', { class: 'top' }),
    h(
      'div',
      { class: 'bottom fade-in' },
      h(
        'div',
        { class: 'card' },
        h('p', { class: 'greeting' }, c.greeting),
        h('p', { class: 'question' }, c.question),
      ),
      h('div', { class: 'row' }, yesBtn, noBtn),
    ),
  );

  // Sorteia um lugar longe do dedo e fora do botão "Yes".
  function pickSpot(fingerX, fingerY, w, h2) {
    const yes = yesBtn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let best = null;
    let bestDist = -1;
    for (let i = 0; i < 24; i++) {
      const x = MARGIN + Math.random() * Math.max(1, vw - w - MARGIN * 2);
      const y = MARGIN + 60 + Math.random() * Math.max(1, vh - h2 - MARGIN * 2 - 60);
      const overlapsYes =
        x < yes.right + 12 && x + w > yes.left - 12 && y < yes.bottom + 12 && y + h2 > yes.top - 12;
      if (overlapsYes) continue;
      const d = Math.hypot(x + w / 2 - fingerX, y + h2 / 2 - fingerY);
      if (d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
      if (d > 220) break;
    }
    return best || { x: MARGIN, y: MARGIN + 60 };
  }

  function dodge(e) {
    e.preventDefault();
    e.stopPropagation();
    if (state !== 'asking' || dodges >= MAX_DODGES) return;
    dodges++;
    buzz(12);
    sfx.dodge();

    const rect = noBtn.getBoundingClientRect();
    if (!noBtn.classList.contains('runaway')) {
      // Sai da fileira e passa a flutuar a partir de onde estava. Vai para a raiz
      // da interface: um ancestral com animação de transform quebraria o position: fixed.
      ui.append(noBtn);
      noBtn.classList.add('runaway');
      noBtn.style.left = `${rect.left}px`;
      noBtn.style.top = `${rect.top}px`;
      noBtn.getBoundingClientRect(); // força o layout antes de animar
    }
    if (dodges >= MAX_DODGES) noBtn.textContent = c.niceTry;

    // Encolhe a cada fuga; no "Nice try" dá um pulinho para dar para ler.
    const scale = [1, 0.8, 0.62, 0.78][dodges];
    noBtn.style.transform = `scale(${scale})`;
    const spot = pickSpot(e.clientX ?? rect.left, e.clientY ?? rect.top, rect.width, rect.height);
    noBtn.style.left = `${spot.x}px`;
    noBtn.style.top = `${spot.y}px`;

    if (dodges >= MAX_DODGES) {
      timers.push(setTimeout(() => noBtn.classList.add('gone'), 1100));
      timers.push(setTimeout(() => noBtn.remove(), 1600));
    }
  }

  // No computador, o "Think again" também foge do mouse.
  function dodgeMouse(e) {
    if (e.pointerType === 'mouse') dodge(e);
  }

  function sayYes() {
    if (state !== 'asking') return;
    state = 'yes';
    yesAt = clock;
    buzz([30, 40, 30]);
    sfx.yes();
    yesBtn.disabled = true;
    noBtn.classList.add('gone');
    sparkles.burst(heart.position);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(smallGeo, smallMats[i % smallMats.length]);
      m.position.copy(heart.position);
      m.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 3);
      m.userData.spin = (Math.random() - 0.5) * 6;
      flyers.push(m);
      group.add(m);
    }
    timers.push(setTimeout(() => manager.next(), 1700));
  }

  return {
    enter() {
      stage.setCamera([0, 6.5, 8.5], [0, 2, 0]);
      stage.scene.add(group);
      ui.append(screen);
      yesBtn.addEventListener('click', sayYes);
      noBtn.addEventListener('pointerdown', dodge);
      noBtn.addEventListener('pointerenter', dodgeMouse);
      noBtn.addEventListener('click', (e) => e.preventDefault());
    },

    update(dt, t) {
      clock = t;
      sparkles.update(dt);
      heart.rotation.y = Math.sin(t * 0.8) * 0.5;
      heart.position.y = 2.6 + Math.sin(t * 1.6) * 0.12;
      // Batida do coração; depois do "Yes" ele cresce num pulo.
      let s = 1 + Math.max(0, Math.sin(t * 5)) ** 6 * 0.08;
      if (state === 'yes') s += Math.min(0.5, (t - yesAt) * 1.5);
      heart.scale.setScalar(s);

      for (const m of flyers) {
        m.userData.vel.y -= 5 * dt;
        m.position.addScaledVector(m.userData.vel, dt);
        m.rotation.y += m.userData.spin * dt;
      }
    },

    exit() {
      timers.forEach(clearTimeout);
      timers = [];
      disposeGroup(group);
    },
  };
}
