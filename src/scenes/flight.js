import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createPlane } from '../world/plane.js';
import { createForest, createHills, createStars, createAurora } from '../world/scenery.js';
import { createSparkles } from '../world/props.js';
import { disposeGroup } from '../world/stage.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 4: voo. Segurar sobe, soltar desce. 12 argolas douradas enchem o
// coração. Não tem derrota: argola perdida só passa. Skip aparece aos 20 s.

const PLANE_X = -1.5;
const SPEED = 3.4; // unidades por segundo
const SPACING = 5.6;
const Y_MIN = 1.3;
const Y_MAX = 6.6;
const SKIP_AFTER = 20;
const HEART_PATH = 'M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.1 5.4 3.1 1.8-2 3.3-3.1 5.4-3.1 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z';

function heartMeter() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'heart-meter');
  const defs = document.createElementNS(NS, 'defs');
  const clip = document.createElementNS(NS, 'clipPath');
  clip.setAttribute('id', 'heartClip');
  const rect = document.createElementNS(NS, 'rect');
  rect.setAttribute('x', 0);
  rect.setAttribute('width', 24);
  rect.setAttribute('y', 24);
  rect.setAttribute('height', 24);
  clip.append(rect);
  defs.append(clip);
  const outline = document.createElementNS(NS, 'path');
  outline.setAttribute('d', HEART_PATH);
  outline.setAttribute('class', 'heart-outline');
  const fill = document.createElementNS(NS, 'path');
  fill.setAttribute('d', HEART_PATH);
  fill.setAttribute('class', 'heart-fill');
  fill.setAttribute('clip-path', 'url(#heartClip)');
  svg.append(defs, outline, fill);
  return {
    svg,
    set(f) {
      const y = 24 - 20 * f - (f > 0 ? 3 : 0);
      rect.setAttribute('y', Math.max(0, y));
    },
  };
}

export function createFlight({ stage, ui, manager, content }) {
  const c = content.flight;
  const total = c.ringsTotal;
  const group = new THREE.Group();

  const plane = createPlane();
  plane.group.position.set(PLANE_X, 3.2, 0);
  plane.group.scale.setScalar(0.9);
  group.add(plane.group);

  const forest = createForest([
    { z: -5, count: 18, scale: 1.3, speed: 1 },
    { z: -12, count: 26, scale: 1.7, speed: 0.6 },
    { z: -22, count: 34, scale: 2.2, speed: 0.32 },
  ]);
  const aurora = createAurora();
  group.add(forest.group, createHills(), createStars(), aurora.group);

  // Argolas douradas (brilham sozinhas, como luzinhas).
  const ringGeo = new THREE.TorusGeometry(0.85, 0.11, 14, 40);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffcf4d, emissive: 0xffb300, emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.25 });
  const rings = [];
  for (let i = 0; i < total; i++) {
    const m = new THREE.Mesh(ringGeo, ringMat.clone());
    m.position.set(PLANE_X + 12 + i * SPACING, 3.4 + 1.9 * Math.sin(i * 0.95), 0);
    m.rotation.y = Math.PI / 2 - 0.55;
    group.add(m);
    rings.push({ m, state: 'live', t: 0 });
  }
  const sparkles = createSparkles(50, 0xffe08a);
  group.add(sparkles.points);

  let y = 3.2;
  let vy = 0;
  let holding = false;
  let started = false;
  let elapsed = 0;
  let caught = 0;
  let passed = 0;
  let ending = false;
  let timers = [];

  const meter = heartMeter();
  const counter = h('span', { class: 'ring-count' }, `${c.ringsLabel} 0/${total}`);
  const hint = h('p', { class: 'hint breathe' }, c.hint);
  const skip = h('button', { class: 'btn tiny ghost skip hidden-soft', type: 'button' }, c.skip);
  const banner = h('p', { class: 'flight-banner' });
  const screen = h(
    'div',
    { class: 'screen flight' },
    h('div', { class: 'top' }, h('div', { class: 'flight-hud' }, meter.svg, counter), banner),
    h('div', { class: 'bottom' }, hint),
  );

  const down = (e) => {
    if (e.target === skip) return;
    holding = true;
    if (!started) {
      started = true;
      hint.classList.add('hidden-soft');
    }
  };
  const up = () => (holding = false);
  const key = (e) => {
    if (e.code === 'Space') holding = e.type === 'keydown';
  };

  function finish() {
    if (ending) return;
    ending = true;
    banner.textContent = caught === total ? c.heartFull : c.almostThere;
    banner.classList.add('in');
    if (caught === total) sfx.full();
    timers.push(setTimeout(() => manager.next(), 1600));
  }

  return {
    enter() {
      stage.setCamera([0, 3.6, 13], [0, 3.4, 0]);
      stage.scene.add(group);
      ui.append(screen, skip);
      screen.style.pointerEvents = 'auto';
      screen.addEventListener('pointerdown', down);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      skip.addEventListener('click', () => {
        sfx.tap();
        manager.next();
      });
    },

    update(dt, t) {
      elapsed += dt;
      if (elapsed > SKIP_AFTER) skip.classList.remove('hidden-soft');

      // Física simples: segurar acelera para cima; soltar, plana para baixo.
      vy += (holding ? 13 : -8.5) * dt;
      vy *= Math.pow(0.35, dt);
      y += vy * dt;
      if (y < Y_MIN) (y = Y_MIN), (vy = Math.max(vy, 0));
      if (y > Y_MAX) (y = Y_MAX), (vy = Math.min(vy, 0));
      plane.group.position.y = y + Math.sin(t * 2.2) * 0.05;
      plane.update(dt, t, { pitch: THREE.MathUtils.clamp(vy * 0.09, -0.45, 0.45) });

      const speed = started ? SPEED : SPEED * 0.35;
      forest.update(dt, speed * 1.4);
      aurora.update(t);
      sparkles.update(dt);

      for (const r of rings) {
        if (started) r.m.position.x -= speed * dt;
        r.m.rotation.x = Math.sin(t * 2 + r.m.position.x) * 0.15;
        if (r.state === 'live' && r.m.position.x <= PLANE_X) {
          if (Math.abs(r.m.position.y - y) < 1.15) {
            r.state = 'caught';
            caught++;
            sfx.ring(caught - 1);
            buzz(18);
            sparkles.burst(r.m.position);
            meter.set(caught / total);
            counter.textContent = `${c.ringsLabel} ${caught}/${total}`;
            meter.svg.classList.remove('pop');
            void meter.svg.getBoundingClientRect();
            meter.svg.classList.add('pop');
          } else {
            r.state = 'missed';
            r.m.material.emissiveIntensity = 0.1;
            r.m.material.opacity = 0.5;
            r.m.material.transparent = true;
          }
          passed++;
        }
        if (r.state === 'caught') {
          r.t += dt;
          r.m.scale.setScalar(1 + r.t * 2.5);
          r.m.material.transparent = true;
          r.m.material.opacity = Math.max(0, 1 - r.t * 2.5);
        }
      }
      if (passed === total && rings[total - 1].m.position.x < PLANE_X - 4) finish();
    },

    exit() {
      timers.forEach(clearTimeout);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      disposeGroup(group);
    },
  };
}
