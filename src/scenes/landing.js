import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createPlane } from '../world/plane.js';
import { createForest, createHills, createStars, createAurora } from '../world/scenery.js';
import { createOldTownRow, createOlafSpire } from '../world/oldtown.js';
import { disposeGroup } from '../world/stage.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 5: pouso. O avião desce na pista nevada em frente à cidade velha,
// para, e aparece "Tere tulemast Tallinna! Welcome to Tallinn".

const TOUCH_T = 3.0; // segundos até tocar a pista
const STOP_T = 4.6; // segundos até parar
const RUNWAY_Y = 0.045; // topo da pista: a origem do jato é a base das rodas

export function createLanding({ stage, ui, manager, content }) {
  const c = content.landing;
  const group = new THREE.Group();

  const plane = createPlane();
  plane.group.scale.setScalar(0.9);
  group.add(plane.group);
  const forest = createForest([{ z: -30, count: 30, scale: 2.4, speed: 1 }]);
  const aurora = createAurora();
  // Casas da praça da Prefeitura atrás da pista e a torre de Santo Olavo ao fundo.
  const row = createOldTownRow({ z: -13, repeat: 2 });
  const olaf = createOlafSpire();
  olaf.position.set(-6, 0, -22);
  group.add(row, olaf, forest.group, createHills(), createStars(), aurora.group);

  // Pista com luzinhas.
  const runway = new THREE.Mesh(new THREE.BoxGeometry(30, 0.04, 2.4), new THREE.MeshStandardMaterial({ color: 0x4a5266, roughness: 0.8 }));
  runway.position.set(0, 0.02, 0);
  group.add(runway);
  const lights = [];
  for (let i = 0; i < 16; i++) {
    for (const z of [-1.3, 1.3]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
      l.position.set(-14 + i * 1.9, 0.1, z);
      group.add(l);
      lights.push(l);
    }
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.045, 0.12), new THREE.MeshBasicMaterial({ color: 0xf5f5f5 }));
    dash.position.set(-14 + i * 1.9, 0.03, 0);
    group.add(dash);
  }

  let t0 = null;
  let landed = false;
  let timers = [];
  const title = h('h1', { class: 'title landing-title' }, c.estonian);
  const sub = h('p', { class: 'subtitle landing-sub' }, c.english);
  const go = h('button', { class: 'btn red hidden-soft', type: 'button' }, c.continue);
  const top = h('div', { class: 'top hidden-soft' }, title, sub);
  const screen = h('div', { class: 'screen' }, top, h('div', { class: 'bottom' }, go));

  // Trajetória: desce da esquerda, toca a pista e desacelera até parar.
  function path(s) {
    if (s < TOUCH_T) {
      const k = s / TOUCH_T;
      return { x: -12 + 12 * k, y: RUNWAY_Y + 4.2 * (1 - k) ** 2, pitch: -0.18 * (1 - k) + 0.08 * k };
    }
    const k = Math.min(1, (s - TOUCH_T) / (STOP_T - TOUCH_T));
    const ease = 1 - (1 - k) ** 2;
    return { x: 0 + 1.2 * ease, y: RUNWAY_Y, pitch: 0.04 * (1 - k) };
  }

  return {
    enter() {
      stage.setCamera([0, 3.4, 15], [0.6, 3.6, -4]);
      stage.scene.add(group);
      ui.append(screen);
      go.addEventListener('click', () => {
        sfx.tap();
        manager.next();
      });
    },
    update(dt, t) {
      if (t0 === null) t0 = t;
      const s = t - t0;
      const p = path(s);
      plane.group.position.set(p.x, p.y, 0);
      plane.gear.visible = s > TOUCH_T * 0.45;
      plane.update(dt, t, { pitch: p.pitch, spin: s < STOP_T ? 1 : 0.15 });
      aurora.update(t);
      lights.forEach((l, i) => (l.material.color.setHSL(0.11, 1, 0.65 + 0.3 * Math.max(0, Math.sin(t * 4 - i * 0.4)))));
      if (!landed && s >= TOUCH_T) {
        landed = true;
        buzz([25, 40, 25]);
        sfx.land();
        timers.push(setTimeout(() => top.classList.remove('hidden-soft'), 700));
        timers.push(setTimeout(() => go.classList.remove('hidden-soft'), 2200));
      }
    },
    exit() {
      timers.forEach(clearTimeout);
      disposeGroup(group);
    },
  };
}
