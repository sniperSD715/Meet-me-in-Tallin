import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createAvatar, createCouple } from '../world/avatar/index.js';
import { disposeGroup } from '../world/stage.js';

// Vitrine dos avatares 3D (só desenvolvimento): ?scene=avatars ou #avatars
// Escolhe quem aparece, o gesto e a câmera; arrastar gira.

const WHO = ['daniel', 'marta', 'both'];
const MOVES = {
  daniel: ['idle', 'walk', 'wave', 'signature', 'cheer'],
  marta: ['idle', 'walk', 'wave', 'signature', 'cheer'],
  both: ['idle', 'holdWalk', 'hold', 'wave', 'signature', 'cheer'],
};
const VIEWS = {
  body: { daniel: [[0, 1.1, 4.2], [0, 0.62, 0]], marta: [[0, 1.05, 4.0], [0, 0.58, 0]], both: [[0, 1.1, 4.9], [0, 0.62, 0]] },
  face: { daniel: [[0, 1.76, 0.78], [0, 1.71, 0]], marta: [[0, 1.68, 0.75], [0, 1.63, 0]], both: [[0, 1.72, 2.3], [0, 1.64, 0]] },
  game: { daniel: [[0, 5.5, 5.5], [0, 0.8, 0]], marta: [[0, 5.5, 5.5], [0, 0.8, 0]], both: [[0, 5.5, 5.5], [0, 0.8, 0]] },
};

export function createAvatars({ stage, ui, content }) {
  const c = content.dev;
  const root = new THREE.Group();
  let who = location.hash.includes('marta') ? 'marta' : location.hash.includes('both') ? 'both' : 'daniel';
  let view = 'body';
  let move = 'idle';
  let actor = null;
  let spin = 0;
  let dragging = false;
  let lastX = 0;

  const whoRow = h('div', { class: 'row wrap' });
  const moveRow = h('div', { class: 'row wrap' });
  const viewRow = h('div', { class: 'row wrap' });
  const screen = h(
    'div',
    { class: 'screen' },
    h('div', { class: 'top' }, h('p', { class: 'hint' }, c.dragToTurn)),
    h('div', { class: 'bottom tight' }, whoRow, moveRow, viewRow),
  );

  function button(label, active, onclick) {
    return h('button', { class: `btn tiny${active ? ' red' : ''}`, type: 'button', onclick }, label);
  }

  function render() {
    whoRow.replaceChildren(...WHO.map((w) => button(c[w], w === who, () => setWho(w))));
    moveRow.replaceChildren(...MOVES[who].map((m) => button(c[m], m === move, () => setMove(m))));
    viewRow.replaceChildren(...Object.keys(VIEWS).map((v) => button(c[`view_${v}`], v === view, () => setView(v))));
  }

  function setWho(w) {
    who = w;
    if (actor) disposeGroup(actor.group);
    actor = w === 'both' ? createCouple() : createAvatar(w);
    root.add(actor.group);
    if (!MOVES[who].includes(move)) move = 'idle';
    actor.play(move);
    setView(view);
  }
  function setMove(m) {
    move = m;
    actor.play(m);
    render();
  }
  function setView(v) {
    view = v;
    const [pos, target] = VIEWS[v][who];
    stage.setCamera(pos, target);
    render();
  }

  const onDown = (e) => {
    dragging = true;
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
      stage.scene.add(root);
      ui.append(screen);
      setWho(who);
      stage.renderer.domElement.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    update(dt, t) {
      root.rotation.y = spin;
      actor?.update(dt, t);
    },
    exit() {
      stage.renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposeGroup(root);
    },
  };
}
