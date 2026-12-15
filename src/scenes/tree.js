import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createStopKit } from './stopKit.js';
import { showNote } from '../ui/notes.js';
import { createSparkles } from '../world/props.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 9: a árvore de Natal. Começa apagada; "Tap to light the tree" acende
// as luzes de baixo para cima até a estrela, a câmera dá uma volta devagar,
// aparece o cartão "Since 1441" e depois o bilhete 3.

const LIGHT_TIME = 4.5;

export function createTree(ctx) {
  const { content, manager, ui } = ctx;
  const c = content.tree;
  const kit = createStopKit(ctx);
  const { couple, set } = kit;
  const tree = set.tree;
  const H = tree.userData.height;
  tree.userData.setLit(0);
  tree.userData.setSparkle(0);

  // Os dois chegam pelo corredor leste (do lado sul fica o carrossel, que
  // não deve aparecer). A câmera fica atrás deles, perto.
  couple.group.position.set(4.9, 0, 0.6);
  couple.group.rotation.y = -Math.PI / 2; // de frente para a árvore
  const CAM_SIDE = new THREE.Vector3(10.6, 2.0, 1.8);
  kit.shot(new THREE.Vector3(9.4, 1.7, 1.6), new THREE.Vector3(0, 3.4, 0), { snap: true });

  let lighting = -1; // tempo desde o toque (-1 = ainda apagada)
  let orbit = -1;
  let crane = -1;
  const sparkles = createSparkles(90, 0xffe08a);
  kit.group.add(sparkles.points);

  async function run() {
    await kit.wait(700);
    await kit.waitTap(c.hint);
    sfx.light();
    buzz([20]);
    lighting = 0;
    // A câmera inclina para cima acompanhando as luzes (ver update).
    await kit.wait(LIGHT_TIME * 1000 + 300);
    sparkles.burst(new THREE.Vector3(0, H + 0.85, 0));
    sfx.full();
    couple.play('cheer');
    await kit.wait(1600);
    couple.play('hold');
    orbit = 0;
    await kit.wait(7000);
    // Grua: a câmera sobe e mostra a árvore de cima, com as barracas em volta.
    orbit = -1;
    crane = 0;
    await kit.wait(5200);
    await card();
    await showNote({ ui, content, progress: manager.progress, id: 'tree' });
    kit.album.refresh();
    manager.go('square');
  }

  function card() {
    return new Promise((resolve) => {
      const btn = h('button', { class: 'btn small', type: 'button' }, c.continue);
      const el = h('div', { class: 'info-card' }, h('h2', {}, c.cardTitle), h('p', {}, c.cardText), btn);
      kit.ui.bottom.append(el);
      btn.addEventListener('click', () => {
        sfx.tap();
        el.remove();
        resolve();
      });
    });
  }

  return {
    enter() {
      kit.enter();
      run();
    },
    update(dt, t) {
      if (lighting >= 0 && lighting < LIGHT_TIME + 1) {
        lighting += dt;
        const k = Math.min(1, lighting / LIGHT_TIME);
        tree.userData.setLit(k * k * (3 - 2 * k) * 0.97 + 0.03 * k);
        tree.userData.setSparkle(Math.min(1, Math.max(0, (lighting - 0.6) / (LIGHT_TIME * 0.6))));
        if (orbit < 0) kit.shot(CAM_SIDE, new THREE.Vector3(0, 2.5 + 8 * k, 0), { speed: 1.2 });
      }
      if (orbit >= 0) {
        // Volta lenta em torno da árvore, olhando para o meio dela.
        orbit += dt;
        // Raio pequeno: o corredor entre a árvore e as barracas.
        // Começa do lado leste (onde a câmera já está) e gira devagar.
        const a = Math.PI / 2 + orbit * 0.25;
        const r = 7.6;
        kit.shot(new THREE.Vector3(Math.sin(a) * r, 2.3, Math.cos(a) * r), new THREE.Vector3(0, 7.2, 0), { speed: 0.9 });
      }
      if (crane >= 0) {
        crane += dt;
        const k = Math.min(1, crane / 4.5);
        const e = k * k * (3 - 2 * k);
        const a = Math.PI / 2 + 7 * 0.25 + crane * 0.08;
        const r = 7.6 + e * 5;
        kit.shot(new THREE.Vector3(Math.sin(a) * r, 2.3 + e * 21, Math.cos(a) * r), new THREE.Vector3(0, 7.2 - e * 5.4, 0), { speed: 1.4 });
      }
      sparkles.update(dt);
      kit.update(dt, t);
    },
    exit: () => kit.exit(),
  };
}
