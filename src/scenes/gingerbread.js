import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { createStopKit } from './stopKit.js';
import { showNote } from '../ui/notes.js';
import { sfx, buzz } from '../audio/sfx.js';

// Cena 8: barraca de piparkoogid. A atendente oferece; o Daniel entrega à
// Marta um biscoito de gengibre em forma de coração; ela decora com o dedo
// (glacê branco desenhado num canvas, que vira a textura do biscoito 3D);
// depois aparece o bilhete 2 e voltam para a praça.

const CW = 512;

// Contorno do coração (o mesmo no canvas e no biscoito 3D).
function heartPath(ctx2d, map) {
  const P = (x, y) => map(x, y);
  ctx2d.beginPath();
  ctx2d.moveTo(...P(0, -1));
  ctx2d.bezierCurveTo(...P(-0.35, -0.65), ...P(-1.25, -0.15), ...P(-1.15, 0.45));
  ctx2d.bezierCurveTo(...P(-1.05, 1.05), ...P(-0.3, 1.2), ...P(0, 0.62));
  ctx2d.bezierCurveTo(...P(0.3, 1.2), ...P(1.05, 1.05), ...P(1.15, 0.45));
  ctx2d.bezierCurveTo(...P(1.25, -0.15), ...P(0.35, -0.65), ...P(0, -1));
  ctx2d.closePath();
}
const toCanvas = (x, y) => [((x + 1.3) / 2.6) * CW, (1 - (y + 1.15) / 2.6) * CW];

function cookieGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(-0.35, -0.65, -1.25, -0.15, -1.15, 0.45);
  s.bezierCurveTo(-1.05, 1.05, -0.3, 1.2, 0, 0.62);
  s.bezierCurveTo(0.3, 1.2, 1.05, 1.05, 1.15, 0.45);
  s.bezierCurveTo(1.25, -0.15, 0.35, -0.65, 0, -1);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 20 });
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.3) / 2.6, (p.getY(i) + 1.15) / 2.6);
  g.translate(0, 0, -0.06);
  return g;
}

// Massa do biscoito pintada no canvas (base para o glacê).
function paintCookie(g) {
  g.clearRect(0, 0, CW, CW);
  g.save();
  heartPath(g, toCanvas);
  const grd = g.createRadialGradient(CW / 2, CW * 0.45, 30, CW / 2, CW / 2, CW * 0.5);
  grd.addColorStop(0, '#c98446');
  grd.addColorStop(0.8, '#b06a33');
  grd.addColorStop(1, '#8a4e22');
  g.fillStyle = grd;
  g.fill();
  g.clip();
  g.fillStyle = 'rgba(90,45,15,0.25)';
  for (let i = 0; i < 70; i++) {
    g.beginPath();
    g.arc(Math.random() * CW, Math.random() * CW, 1.5 + Math.random() * 2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function createGingerbread(ctx) {
  const { content, manager, ui, stage } = ctx;
  const c = content.gingerbread;
  const kit = createStopKit(ctx);
  const { couple, stallPoint, stallYaw } = kit;
  const ry = stallYaw('gingerbread');
  const out = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
  const side = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry));
  const standAt = stallPoint('gingerbread', 0, 0, 1.45);
  couple.group.position.copy(standAt);
  couple.group.rotation.y = ry + Math.PI; // de frente para o balcão
  const behind = (d, hgt, s = 0) => standAt.clone().addScaledVector(out, d).addScaledVector(side, s).add(new THREE.Vector3(0, hgt, 0));
  kit.shot(behind(4.4, 2.7, -1.2), stallPoint('gingerbread', 0, 1.5, -0.4), { snap: true });
  const vendorHead = kit.set.vendors.heads.gingerbread;

  // Biscoito 3D com a textura do canvas.
  const canvas = h('canvas', { class: 'cookie-canvas', width: CW, height: CW });
  const g2 = canvas.getContext('2d');
  paintCookie(g2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const cookie = new THREE.Mesh(cookieGeometry(), [
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }),
    new THREE.MeshStandardMaterial({ color: 0x9a5a2a, roughness: 0.85 }),
  ]);
  cookie.scale.setScalar(0.085);
  const cookieHolder = new THREE.Group(); // holdItem ajusta a escala do suporte
  cookieHolder.add(cookie);

  // ---------- decoração com o dedo ----------
  let drawn = 0;
  let last = null;
  function pointAt(e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * CW, ((e.clientY - r.top) / r.height) * CW];
  }
  function stroke(a, b) {
    g2.save();
    heartPath(g2, toCanvas);
    g2.clip();
    g2.lineCap = g2.lineJoin = 'round';
    // Sombra leve + glacê branco + brilho, para parecer relevo.
    g2.strokeStyle = 'rgba(80,40,10,0.35)';
    g2.lineWidth = 18;
    g2.beginPath();
    g2.moveTo(a[0] + 2, a[1] + 3);
    g2.lineTo(b[0] + 2, b[1] + 3);
    g2.stroke();
    g2.strokeStyle = '#fffaf2';
    g2.lineWidth = 14;
    g2.beginPath();
    g2.moveTo(...a);
    g2.lineTo(...b);
    g2.stroke();
    g2.strokeStyle = 'rgba(255,255,255,0.9)';
    g2.lineWidth = 4;
    g2.beginPath();
    g2.moveTo(a[0] - 2, a[1] - 3);
    g2.lineTo(b[0] - 2, b[1] - 3);
    g2.stroke();
    g2.restore();
    drawn += Math.hypot(b[0] - a[0], b[1] - a[1]);
    tex.needsUpdate = true;
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    last = pointAt(e);
    stroke(last, [last[0] + 0.1, last[1] + 0.1]);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!last) return;
    const p = pointAt(e);
    stroke(last, p);
    last = p;
  });
  const up = () => (last = null);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  function decorate() {
    return new Promise((resolve) => {
      const clear = h('button', { class: 'btn ghost small', type: 'button' }, c.clear);
      const done = h('button', { class: 'btn small', type: 'button' }, c.done);
      const panel = h('div', { class: 'cookie-panel' }, h('p', { class: 'cookie-hint' }, c.hint), canvas, h('div', { class: 'row' }, clear, done));
      const overlay = h('div', { class: 'cookie-overlay' }, panel);
      ui.append(overlay);
      requestAnimationFrame(() => overlay.classList.add('show'));
      clear.addEventListener('click', () => {
        paintCookie(g2);
        tex.needsUpdate = true;
        drawn = 0;
        sfx.tap();
      });
      done.addEventListener('click', () => {
        sfx.yes();
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 350);
        resolve();
      });
    });
  }

  async function run() {
    kit.showTitle(c.title);
    await kit.wait(700);
    kit.say(content.square.stalls.gingerbread.vendorLine, vendorHead);
    await kit.wait(2600);
    kit.say(null);
    // O Daniel entrega o coração para a Marta.
    couple.play('idle');
    // Viram para a praça; o Daniel mostra o coração e a câmera fica de frente.
    couple.group.rotation.y = ry;
    couple.daniel.holdItem('R', cookieHolder, [0, -0.1, 0.06]);
    couple.daniel.anim.setCup('R');
    couple.daniel.play('present');
    kit.shot(behind(2.5, 1.55, 0.1), behind(0, 1.15, 0.1), { speed: 1.3 });
    await kit.waitTap(c.give);
    sfx.open();
    couple.marta.holdItem('L', cookieHolder, [0, -0.1, 0.06]);
    couple.daniel.play('idle');
    couple.marta.anim.setCup('L');
    couple.marta.play('present');
    await kit.wait(500);
    await decorate();
    buzz([20, 30, 20]);
    // Ela mostra o biscoito decorado (câmera chega perto).
    kit.shot(behind(1.7, 1.4, 0), behind(0, 1.2, 0), { speed: 1.4 });
    kit.pop(c.after, 'small');
    couple.daniel.play('signature');
    await kit.wait(2400);
    kit.showTitle('');
    await showNote({ ui, content, progress: manager.progress, id: 'gingerbread' });
    kit.album.refresh();
    manager.go('square');
  }

  return {
    enter() {
      kit.enter();
      run();
    },
    update(dt, t) {
      kit.update(dt, t);
      if (cookieHolder.parent) {
        // O coração fica sempre de frente para a câmera, balançando de leve.
        cookie.lookAt(stage.camera.position);
        cookie.rotateZ(Math.sin(t * 1.5) * 0.15);
      }
    },
    exit() {
      kit.exit();
      tex.dispose();
    },
  };
}
