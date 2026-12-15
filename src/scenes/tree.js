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

  couple.group.position.set(0, 0, 4.9);
  couple.group.rotation.y = Math.PI; // de frente para a árvore
  kit.shot(new THREE.Vector3(1.2, 1.7, 9.6), new THREE.Vector3(0, 3.6, 0), { snap: true });

  let lighting = -1; // tempo desde o toque (-1 = ainda apagada)
  let orbit = -1;
  const sparkles = createSparkles(90, 0xffe08a);
  kit.group.add(sparkles.points);

  async function run() {
    await kit.wait(700);
    await kit.waitTap(c.hint);
    sfx.light();
    buzz([20]);
    lighting = 0;
    // A câmera sobe acompanhando as luzes.
    kit.shot(new THREE.Vector3(1.0, 2.6, 14.2), new THREE.Vector3(0, 7.2, 0), { speed: 0.5 });
    await kit.wait(LIGHT_TIME * 1000 + 300);
    sparkles.burst(new THREE.Vector3(0, H + 0.85, 0));
    sfx.full();
    couple.play('cheer');
    await kit.wait(1600);
    couple.play('hold');
    orbit = 0;
    await kit.wait(2500);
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
      }
      if (orbit >= 0) {
        // Volta lenta em torno da árvore, olhando para o meio dela.
        orbit += dt;
        // Raio pequeno: o corredor entre a árvore e as barracas.
        const a = orbit * 0.25;
        const r = 6.4;
        kit.shot(new THREE.Vector3(Math.sin(a) * r, 1.9, Math.cos(a) * r), new THREE.Vector3(0, 6.8, 0), { speed: 0.9 });
      }
      sparkles.update(dt);
      kit.update(dt, t);
    },
    exit: () => kit.exit(),
  };
}
