import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createStopKit } from './stopKit.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 10 (opcional): o carrossel da praça. "Hop on for a ride?" com Ride e
// Maybe later. Na volta, cada um monta num cavalinho, o carrossel acelera e
// a câmera acompanha de fora. Sem bilhete, só alegria. Depois, praça.

const SADDLE_Y = 0.3; // topo da sela no cavalinho
const SEAT_Y = 0.62; // altura do quadril do avatar sentado (pés em y = 0)
const RIDE_TIME = 11;

export function createCarousel(ctx) {
  const { content, manager } = ctx;
  const c = content.carousel;
  const kit = createStopKit(ctx);
  const { couple, set } = kit;
  const car = set.carousel;
  const center = car.group.position.clone();

  // O carrossel fica no fim do corredor central: os dois chegam pelo norte
  // (lado da árvore) e a câmera fica no corredor, sem barracas no caminho.
  couple.group.position.set(center.x + 0.5, 0, center.z - 3.9);
  couple.group.rotation.y = 0; // de frente para o carrossel
  kit.shot(new THREE.Vector3(center.x - 2.2, 2.6, center.z - 9.5), new THREE.Vector3(center.x, 1.9, center.z), { snap: true });

  let ride = -1;
  let speed = 0.4;

  function ask() {
    return new Promise((resolve) => {
      const yes = h('button', { class: 'btn', type: 'button' }, c.ride);
      const no = h('button', { class: 'btn ghost small', type: 'button' }, c.skip);
      const box = h('div', { class: 'ask' }, yes, no);
      kit.ui.bottom.append(box);
      const done = (v) => {
        box.remove();
        resolve(v);
      };
      yes.addEventListener('click', () => done(true));
      no.addEventListener('click', () => done(false));
    });
  }

  function mount() {
    // Cada um no seu cavalinho (vizinhos), virado para a frente do cavalo.
    const [hm, hd] = car.horses;
    for (const [av, horse] of [[couple.marta, hm], [couple.daniel, hd]]) {
      av.anim.setAstride(true);
      av.sit(SEAT_Y);
      horse.add(av.group);
      av.group.position.set(0, (SADDLE_Y * 1.35 - SEAT_Y) / 1.35, 0);
      av.group.scale.setScalar(1 / 1.35); // o cavalinho é ampliado; o avatar não
      av.group.rotation.set(0, Math.PI / 2, 0);
    }
    couple.sit(SEAT_Y);
  }

  function dismount() {
    for (const av of [couple.marta, couple.daniel]) {
      av.anim.setAstride(false);
      couple.group.add(av.group);
      av.group.rotation.set(0, 0, 0);
      av.group.scale.setScalar(1);
      av.group.position.set(av === couple.marta ? -0.3 : 0.3, 0, 0);
    }
    couple.play('hold');
  }

  async function run() {
    kit.showTitle(content.square.landmarks.carousel);
    await kit.wait(500);
    kit.showHint(c.hint);
    const go = await ask();
    kit.showHint('');
    if (!go) {
      sfx.tap();
      manager.go('square');
      return;
    }
    sfx.yes();
    buzz([20]);
    mount();
    ride = 0;
    await kit.wait(2200);
    kit.pop(c.whee);
    await kit.wait(RIDE_TIME * 1000 - 2200);
    ride = -1;
    await kit.wait(1800);
    dismount();
    await kit.wait(400);
    manager.go('square');
  }

  return {
    enter() {
      kit.enter();
      run();
    },
    update(dt, t) {
      if (ride >= 0) {
        ride += dt;
        speed += (1.1 - speed) * Math.min(1, dt * 0.8);
        // A câmera gira devagar em volta, de fora.
        const a = Math.PI + 0.35 * Math.sin(ride * 0.22);
        // Olha para a borda mais próxima, por onde os dois passam a cada volta.
        kit.shot(new THREE.Vector3(center.x + Math.sin(a) * 7, 2.2, center.z + Math.cos(a) * 7), new THREE.Vector3(center.x + Math.sin(a) * 2, 1.6, center.z + Math.cos(a) * 2), { speed: 1.5 });
      } else {
        speed += (0.4 - speed) * Math.min(1, dt * 1.2);
      }
      set.carouselSpeed = speed;
      kit.update(dt, t);
    },
    exit: () => kit.exit(),
  };
}
