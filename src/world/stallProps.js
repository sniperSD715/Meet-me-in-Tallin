import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STALL } from './market.js';

// Interior das barracas: kit de produtos low-poly feitos em código, desenhados
// com InstancedMesh (um desenho por tipo de produto para a praça inteira),
// fundos pintados em canvas (um atlas, um desenho), vapor, chamas e o móbile.

const { W, D, COUNTER_Y, WIN_TOP } = STALL;
const SHELF_Y = [1.44, 1.84];
const SHELF_Z = -D + 0.27;
const PER_SHELF = 7;

// ---------- geometria dos produtos (base em y = 0, frente para +z) ----------

// Pinta a geometria com uma cor por vértice (multiplica a cor da instância).
function tint(g, v = 1) {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  const col = new THREE.Color(v, v, v);
  if (typeof v !== 'number') col.set(v);
  for (let i = 0; i < n; i++) col.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
function part(g, m, v = 1) {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  g.applyMatrix4(m);
  return tint(g, v);
}
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
const merge = (...parts) => mergeGeometries(parts);

function gingerShape() {
  // Bonequinho de gengibre (contorno simples, sem curvas).
  const p = [[0, 0.11], [0.025, 0.1], [0.028, 0.08], [0.012, 0.07], [0.05, 0.06], [0.05, 0.045], [0.02, 0.045], [0.03, 0], [0.012, 0], [0, 0.025]];
  const s = new THREE.Shape();
  const pts = [...p, ...p.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false, curveSegments: 1 });
}

const KIT = {
  mug: () => merge(
    part(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 8), M(0, 0.05)),
    part(new THREE.CylinderGeometry(0.042, 0.042, 0.005, 8), M(0, 0.1), 0.45),
    part(new THREE.TorusGeometry(0.028, 0.009, 3, 6), M(0.055, 0.055)),
  ),
  jar: () => merge(
    part(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 8), M(0, 0.055)),
    part(new THREE.CylinderGeometry(0.054, 0.054, 0.028, 8), M(0, 0.124), 0xf4ecdc),
  ),
  bottle: () => merge(
    part(new THREE.CylinderGeometry(0.038, 0.04, 0.17, 8), M(0, 0.085)),
    part(new THREE.CylinderGeometry(0.014, 0.03, 0.07, 6), M(0, 0.205)),
    part(new THREE.BoxGeometry(0.05, 0.05, 0.004), M(0, 0.08, 0.04), 0xf2e6c8),
  ),
  cookie: () => part(gingerShape(), M(0, 0, -0.007), 1),
  sock: () => merge(
    part(new THREE.BoxGeometry(0.06, 0.14, 0.02), M(0, -0.07)),
    part(new THREE.BoxGeometry(0.1, 0.05, 0.02), M(0.02, -0.165)),
    part(new THREE.BoxGeometry(0.066, 0.03, 0.024), M(0, -0.01), 0xffffff),
  ),
  mitten: () => merge(
    part(new THREE.BoxGeometry(0.08, 0.11, 0.025), M(0, -0.075)),
    part(new THREE.BoxGeometry(0.03, 0.05, 0.022), M(0.05, -0.07, 0, 0, 0, -0.5)),
    part(new THREE.BoxGeometry(0.086, 0.035, 0.03), M(0, -0.012), 0xffffff),
  ),
  hat: () => merge(
    part(new THREE.SphereGeometry(0.075, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), M(0, 0.03)),
    part(new THREE.CylinderGeometry(0.078, 0.078, 0.035, 8, 1, true), M(0, 0.017), 0.8),
    part(new THREE.IcosahedronGeometry(0.03, 0), M(0, 0.11), 0xffffff),
  ),
  candle: () => merge(
    part(new THREE.CylinderGeometry(0.028, 0.03, 0.15, 7), M(0, 0.075)),
    part(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 3), M(0, 0.16), 0.2),
  ),
  bauble: () => merge(
    part(new THREE.SphereGeometry(0.05, 7, 5), M(0, -0.06)),
    part(new THREE.CylinderGeometry(0.012, 0.012, 0.015, 6), M(0, -0.006), 0xe8c060),
  ),
  bread: () => merge(
    part(new THREE.SphereGeometry(0.06, 7, 4), new THREE.Matrix4().makeScale(1.6, 0.75, 1).setPosition(0, 0.04, 0)),
    part(new THREE.BoxGeometry(0.008, 0.01, 0.1), M(-0.03, 0.083, 0, 0, 0, 0), 0.75),
    part(new THREE.BoxGeometry(0.008, 0.01, 0.1), M(0.03, 0.083, 0, 0, 0, 0), 0.75),
  ),
  box: () => merge(
    part(new THREE.BoxGeometry(0.12, 0.08, 0.1), M(0, 0.04)),
    part(new THREE.BoxGeometry(0.125, 0.084, 0.018), M(0, 0.04), 0xfff1c8),
    part(new THREE.BoxGeometry(0.018, 0.084, 0.105), M(0, 0.04), 0xfff1c8),
  ),
  cone: () => merge(
    part(new THREE.ConeGeometry(0.04, 0.12, 7).rotateX(Math.PI), M(0, 0.06)),
    part(new THREE.IcosahedronGeometry(0.035, 0), M(0, 0.125), 0x8a5a30),
  ),
  toy: () => merge(
    part(new THREE.BoxGeometry(0.11, 0.055, 0.06), M(0, 0.045)),
    part(new THREE.BoxGeometry(0.045, 0.05, 0.062), M(-0.035, 0.095), 0.85),
    part(new THREE.CylinderGeometry(0.012, 0.012, 0.035, 5), M(0.035, 0.09), 0.3),
    ...[-0.035, 0.035].map((x) => part(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 7).rotateX(Math.PI / 2), M(x, 0.022), 0.25)),
  ),
  plate: () => merge(
    part(new THREE.CylinderGeometry(0.08, 0.06, 0.014, 9), M(0, 0.007)),
    part(new THREE.CylinderGeometry(0.05, 0.05, 0.002, 9, 1, true), M(0, 0.015), 0.82),
  ),
  // Auxiliares: barbante dos pendurados, lâmpada do teto e chama.
  string: () => tint(new THREE.CylinderGeometry(0.003, 0.003, 1, 3).translate(0, -0.5, 0), 0.35),
  lamp: () => tint(new THREE.IcosahedronGeometry(0.07, 1)),
  flame: () => tint(new THREE.ConeGeometry(0.014, 0.045, 5).translate(0, 0.022, 0)),
};

const MATERIAL = {
  bauble: { roughness: 0.22, metalness: 0.45 },
  bottle: { roughness: 0.18, metalness: 0.1 },
  jar: { roughness: 0.3 },
  mug: { roughness: 0.35 },
  plate: { roughness: 0.35 },
};

// ---------- fundos pintados (um atlas para todos os tipos) ----------

const BG_TYPES = ['bottles', 'cookieJars', 'pans', 'flour', 'baubles', 'candles', 'redFabric', 'nuts', 'chalkboard', 'socks', 'sheepskin', 'cards', 'honey', 'toys', 'brazil', 'planks', 'belts', 'ceramics', 'jam'];
const CELL = 128;
const COLS = 8;

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function paintBg(g, type, r) {
  const S = CELL;
  const fill = (c) => {
    g.fillStyle = c;
    g.fillRect(0, 0, S, S);
  };
  const dots = (n, colors, rad) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[i % colors.length];
      g.beginPath();
      g.arc(r() * S, r() * S, rad * (0.6 + r() * 0.6), 0, Math.PI * 2);
      g.fill();
    }
  };
  const planks = (base, line) => {
    fill(base);
    g.fillStyle = line;
    for (let x = 0; x < S; x += 16) g.fillRect(x, 0, 2, S);
  };
  switch (type) {
    case 'bottles':
      planks('#5a3420', '#3a2010');
      for (let y = 20; y < S; y += 42) for (let x = 8; x < S; x += 18) {
        g.fillStyle = ['#3a1a14', '#6a2418', '#2a3a20'][(x + y) % 3];
        g.fillRect(x, y, 10, 26);
        g.fillRect(x + 3, y - 10, 4, 10);
      }
      break;
    case 'cookieJars':
      planks('#9a6a3e', '#7a4e2a');
      for (let y = 30; y < S; y += 46) {
        g.fillStyle = '#5a3a22';
        g.fillRect(0, y + 20, S, 5);
        for (let x = 10; x < S; x += 28) {
          g.fillStyle = 'rgba(240,230,210,0.7)';
          g.fillRect(x, y, 18, 20);
          g.fillStyle = '#b06a33';
          g.beginPath();
          g.arc(x + 9, y + 12, 5, 0, Math.PI * 2);
          g.fill();
        }
      }
      break;
    case 'pans':
      planks('#4a2e1a', '#2e1a0e');
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#2a2a2c';
        g.beginPath();
        g.arc(14 + i * 25, 40 + (i % 2) * 40, 11, 0, Math.PI * 2);
        g.fill();
        g.fillRect(12 + i * 25, 10 + (i % 2) * 40, 4, 20);
      }
      break;
    case 'flour':
      fill('#e8dcc4');
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? '#c8b088' : '#d8c4a0';
        g.beginPath();
        g.ellipse(15 + (i % 3) * 48, 40 + Math.floor(i / 3) * 56, 20, 26, 0, 0, Math.PI * 2);
        g.fill();
      }
      break;
    case 'baubles':
      fill('#1f2f5c');
      dots(26, ['#e8b84a', '#c8283c', '#9fd8ff', '#ffffff'], 6);
      break;
    case 'candles':
      fill('#3a2416');
      for (let x = 8; x < S; x += 20) {
        const h = 30 + r() * 40;
        g.fillStyle = ['#e8c060', '#f5f1e8', '#c8283c'][Math.floor(r() * 3)];
        g.fillRect(x, S - 20 - h, 10, h);
        g.fillStyle = '#ffd27a';
        g.beginPath();
        g.ellipse(x + 5, S - 26 - h, 3, 6, 0, 0, Math.PI * 2);
        g.fill();
      }
      break;
    case 'redFabric':
      fill('#a8202a');
      for (let x = 0; x < S; x += 12) {
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(x, 0, 5, S);
      }
      dots(14, ['#e8b84a'], 3);
      break;
    case 'nuts':
      fill('#a8865a');
      g.strokeStyle = 'rgba(80,50,20,0.35)';
      for (let i = 0; i < S; i += 6) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, S);
        g.moveTo(0, i);
        g.lineTo(S, i);
        g.stroke();
      }
      dots(40, ['#6a4020', '#8a5a30'], 4);
      break;
    case 'chalkboard':
      planks('#6a4020', '#4a2810');
      g.fillStyle = '#1e2a24';
      g.fillRect(14, 14, S - 28, S - 28);
      g.fillStyle = 'rgba(240,240,230,0.8)';
      for (let i = 0; i < 6; i++) g.fillRect(24, 28 + i * 14, 40 + r() * 36, 3);
      break;
    case 'socks':
      fill('#f2ece0');
      for (let y = 0; y < S; y += 16) {
        g.fillStyle = ['#c8283c', '#2c5fd2', '#8a8a8a'][(y / 16) % 3];
        for (let x = 0; x < S; x += 16) {
          g.beginPath();
          g.moveTo(x, y + 4);
          g.lineTo(x + 8, y + 12);
          g.lineTo(x + 16, y + 4);
          g.lineTo(x + 8, y + 8);
          g.fill();
        }
      }
      break;
    case 'sheepskin':
      fill('#e8dccb');
      dots(60, ['#f5efe4', '#d8cbb6'], 9);
      break;
    case 'cards':
      fill('#b88a58');
      dots(40, ['#a07a48'], 2);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = ['#f5f1e8', '#c8283c', '#2f7a62'][i % 3];
        g.fillRect(10 + (i % 3) * 40, 12 + Math.floor(i / 3) * 40, 26, 30);
      }
      break;
    case 'honey': {
      fill('#c88a1c');
      g.strokeStyle = '#f2c040';
      g.lineWidth = 3;
      for (let y = 0, row = 0; y < S + 16; y += 14, row++) for (let x = row % 2 ? 8 : 0; x < S + 16; x += 16) {
        g.beginPath();
        for (let k = 0; k < 6; k++) g.lineTo(x + 8 * Math.cos((k * Math.PI) / 3), y + 8 * Math.sin((k * Math.PI) / 3));
        g.closePath();
        g.stroke();
      }
      break;
    }
    case 'toys':
      fill('#d8b888');
      dots(80, ['#a8885a'], 1.5);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = ['#c8283c', '#2c5fd2', '#2f7a62', '#e8b84a'][i % 4];
        g.fillRect(12 + (i % 3) * 40, 20 + Math.floor(i / 3) * 52, 24, 18);
      }
      break;
    case 'brazil':
      fill('#1f8a3a');
      g.fillStyle = '#f2d23a';
      g.beginPath();
      g.moveTo(S / 2, 18);
      g.lineTo(S - 10, S / 2);
      g.lineTo(S / 2, S - 18);
      g.lineTo(10, S / 2);
      g.fill();
      g.fillStyle = '#1f3f9a';
      g.beginPath();
      g.arc(S / 2, S / 2, 24, 0, Math.PI * 2);
      g.fill();
      break;
    case 'planks':
      planks('#c8a070', '#a07a4a');
      break;
    case 'belts':
      fill('#f0e6d0');
      for (let y = 0; y < S; y += 10) {
        g.fillStyle = ['#c8283c', '#2c4f9a', '#e8b84a', '#2f7a62', '#f0e6d0'][(y / 10) % 5];
        g.fillRect(0, y, S, 6);
      }
      break;
    case 'ceramics':
      fill('#f2ece0');
      g.strokeStyle = '#1f4fa8';
      g.lineWidth = 2;
      for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) {
        g.strokeRect(x + 2, y + 2, 28, 28);
        g.beginPath();
        g.arc(x + 16, y + 16, 8, 0, Math.PI * 2);
        g.stroke();
      }
      break;
    case 'jam':
      fill('#f5f1e8');
      g.fillStyle = 'rgba(200,40,60,0.55)';
      for (let i = 0; i < S; i += 16) {
        g.fillRect(i, 0, 8, S);
        g.fillRect(0, i, S, 8);
      }
      break;
    default:
      fill('#6a4a30');
  }
}

function bgAtlas() {
  const cv = document.createElement('canvas');
  cv.width = CELL * COLS;
  cv.height = CELL * Math.ceil(BG_TYPES.length / COLS);
  cv.height = THREE.MathUtils.ceilPowerOfTwo(cv.height);
  const g = cv.getContext('2d');
  BG_TYPES.forEach((type, i) => {
    g.save();
    g.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL);
    g.beginPath();
    g.rect(0, 0, CELL, CELL);
    g.clip();
    paintBg(g, type, rnd(i * 977 + 13));
    g.restore();
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const cell = (type) => {
    const i = Math.max(0, BG_TYPES.indexOf(type));
    const x = (i % COLS) * CELL;
    const y = Math.floor(i / COLS) * CELL;
    return [x / cv.width, 1 - (y + CELL) / cv.height, (x + CELL) / cv.width, 1 - y / cv.height];
  };
  return { tex, cell };
}

function steamTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

// ---------- montagem ----------

/**
 * matrices: { id: Matrix4 } das barracas (createStalls); configs: STALLS.
 * Retorna { group, update(dt, t, camPos), photoAnchors, triangles }.
 */
export function createStallProps(matrices, configs) {
  const group = new THREE.Group();
  const lists = {};
  const push = (kind, stallM, local, color) => {
    (lists[kind] ??= []).push({ m: new THREE.Matrix4().multiplyMatrices(stallM, local), color });
  };
  const flames = [];
  const steam = [];
  const near = []; // barracas com animação: { pos, kind, ... }
  const photoAnchors = {};
  const bgGeos = [];
  const { tex, cell } = bgAtlas();
  const tmp = new THREE.Vector3();

  for (const [id, sm] of Object.entries(matrices)) {
    const cfg = configs[id];
    const center = new THREE.Vector3(0, 1.5, -D / 2).applyMatrix4(sm);
    // Prateleiras: a lista da ficha repetida até encher as duas.
    SHELF_Y.forEach((y, row) => {
      for (let i = 0; i < PER_SHELF; i++) {
        const [kind, color] = cfg.shelf[(i + row * 3) % cfg.shelf.length];
        const x = -W / 2 + 0.3 + (i * (W - 0.6)) / (PER_SHELF - 1);
        // Pendurados (meia, luva, bola) ficam em pé na prateleira; pratos encostados.
        const hangs = kind === 'sock' || kind === 'mitten' || kind === 'bauble';
        const local = kind === 'plate' ? M(x, y + 0.08, SHELF_Z - 0.06, -1.25) : M(x, y + 0.02 + (hangs ? 0.17 : 0), SHELF_Z, 0, (i % 3) * 0.4 - 0.4);
        push(kind, sm, local, color);
        if (kind === 'candle') flames.push({ m: new THREE.Matrix4().multiplyMatrices(sm, M(x, y + 0.19, SHELF_Z)), center });
      }
    });
    // Balcão: uma fileira, deixando o meio livre quando há item grande.
    const n = cfg.counter.length;
    const xs = [];
    if (cfg.big) {
      for (let i = 0; i < n; i++) xs.push((i % 2 ? 1 : -1) * (0.75 + Math.floor(i / 2) * 0.28));
    } else {
      for (let i = 0; i < n; i++) xs.push(-W / 2 + 0.4 + (i * (W - 0.8)) / Math.max(1, n - 1));
    }
    cfg.counter.forEach(([kind, color], i) => {
      const local = kind === 'sock' || kind === 'mitten' || kind === 'bauble' ? M(xs[i], COUNTER_Y + 0.27, 0.3) : M(xs[i], COUNTER_Y + 0.1, 0.3, 0, i * 0.7);
      push(kind, sm, local, color);
      if (kind === 'candle') flames.push({ m: new THREE.Matrix4().multiplyMatrices(sm, M(xs[i], COUNTER_Y + 0.27, 0.3)), center });
    });
    // Pendurados no alto do vão, com barbante.
    cfg.hang.forEach(([kind, color], i) => {
      const k = cfg.hang.length;
      const x = -W / 2 + 0.45 + (i * (W - 0.9)) / Math.max(1, k - 1);
      const drop = 0.18 + (i % 2) * 0.1;
      push('string', sm, new THREE.Matrix4().makeScale(1, drop, 1).setPosition(x, WIN_TOP - 0.04, -0.15), 0xffffff);
      const local = kind === 'cookie' ? M(x, WIN_TOP - 0.04 - drop - 0.11, -0.15) : kind === 'box' ? M(x, WIN_TOP - 0.04 - drop - 0.08, -0.15, 0, 0, 0, 0.9) : M(x, WIN_TOP - 0.04 - drop, -0.15, 0, i);
      push(kind, sm, local, color);
    });
    // Luz interior (lâmpada no teto com a cor da ficha).
    push('lamp', sm, M(0, WIN_TOP + 0.02, -D / 2), cfg.glow);
    // Fundo pintado, tingido pela luz da barraca.
    // Duas cópias da célula lado a lado (o atlas não repete sozinho).
    const [u0, v0, u1, v1] = cell(cfg.bg);
    const halves = [-1, 1].map((s) => {
      const h = new THREE.PlaneGeometry((W - 0.18) / 2, 1.7);
      const a = h.attributes.uv;
      for (let k = 0; k < a.count; k++) a.setXY(k, u0 + a.getX(k) * (u1 - u0), v0 + a.getY(k) * (v1 - v0));
      h.translate((s * (W - 0.18)) / 4, 1.3, -D + 0.09);
      h.applyMatrix4(sm);
      return tint(h, new THREE.Color(0xffffff).lerp(new THREE.Color(cfg.glow), 0.35));
    });
    bgGeos.push(...halves);
    // Vapor sobre o item grande ou o balcão.
    if (cfg.steam) for (let i = 0; i < 8; i++) steam.push({ origin: new THREE.Vector3((Math.random() - 0.5) * 0.3, COUNTER_Y + 0.4, 0.15).applyMatrix4(sm), phase: i / 8, drift: (Math.random() - 0.5) * 0.25 });
    // Móbile de aviõezinhos (b6).
    if (cfg.mobile) {
      const mob = createMobile();
      mob.position.set(-0.85, WIN_TOP - 0.05, -0.55).applyMatrix4(sm);
      group.add(mob);
      near.push({ pos: center, update: (dt) => (mob.rotation.y += dt * 0.5) });
    }
    // Onde fica a foto escondida.
    if (cfg.photo) {
      const local = cfg.photo === 'hang' ? M(0.95, WIN_TOP - 0.42, -0.1) : M(-0.95, COUNTER_Y + 0.22, 0.32, -0.25, 0.15);
      const p = new THREE.Vector3();
      const q = new THREE.Quaternion();
      new THREE.Matrix4().multiplyMatrices(sm, local).decompose(p, q, tmp);
      photoAnchors[id] = { position: p, quaternion: q, mode: cfg.photo };
    }
  }

  // Um InstancedMesh por tipo de produto.
  const meshes = {};
  let triangles = 0;
  for (const [kind, items] of Object.entries(lists)) {
    const geo = KIT[kind]();
    const mat = kind === 'lamp' || kind === 'string'
      ? new THREE.MeshBasicMaterial({ vertexColors: true })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...(MATERIAL[kind] ?? {}) });
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, i) => {
      mesh.setMatrixAt(i, it.m);
      mesh.setColorAt(i, new THREE.Color(it.color));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
    meshes[kind] = mesh;
    triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * items.length;
  }

  // Chamas das velas (piscam só quando a barraca está perto da câmera).
  let flameMesh = null;
  if (flames.length) {
    const g = KIT.flame();
    flameMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffc04a }), flames.length);
    flames.forEach((f, i) => flameMesh.setMatrixAt(i, f.m));
    group.add(flameMesh);
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3 * flames.length;
  }

  // Fundos: um desenho só.
  const bg = new THREE.Mesh(mergeGeometries(bgGeos), new THREE.MeshBasicMaterial({ map: tex, vertexColors: true }));
  group.add(bg);
  triangles += bgGeos.length * 2;

  // Vapor: um Points só.
  let steamPts = null;
  if (steam.length) {
    const pos = new Float32Array(steam.length * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    steamPts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.45, map: steamTexture(), transparent: true, opacity: 0.32, depthWrite: false, color: 0xfff6ea }));
    steamPts.frustumCulled = false;
    group.add(steamPts);
  }

  const fm = new THREE.Matrix4();
  const fs = new THREE.Matrix4();
  function update(dt, t, camPos) {
    if (steamPts) {
      const a = steamPts.geometry.attributes.position;
      steam.forEach((s, i) => {
        const k = (t * 0.35 + s.phase) % 1;
        a.setXYZ(i, s.origin.x + s.drift * k + Math.sin(t + i) * 0.05, s.origin.y + k * 1.1, s.origin.z + s.drift * k * 0.5);
      });
      a.needsUpdate = true;
      steamPts.material.opacity = 0.3;
    }
    if (flameMesh) {
      let changed = false;
      flames.forEach((f, i) => {
        if (f.center.distanceToSquared(camPos) > 18 * 18) return;
        const s = 0.8 + 0.25 * Math.sin(t * 13 + i * 2.1) + 0.12 * Math.sin(t * 29 + i);
        fs.makeScale(1, s, 1);
        fm.multiplyMatrices(f.m, fs);
        flameMesh.setMatrixAt(i, fm);
        changed = true;
      });
      if (changed) flameMesh.instanceMatrix.needsUpdate = true;
    }
    for (const n of near) if (n.pos.distanceToSquared(camPos) < 20 * 20) n.update(dt, t);
  }

  return { group, update, photoAnchors, triangles: Math.round(triangles), meshes };
}

// Móbile com três aviõezinhos de madeira pendurados (b6).
function createMobile() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.7 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc8283c, roughness: 0.6 });
  const plane = mergeGeometries([
    new THREE.CapsuleGeometry(0.025, 0.12, 2, 6).rotateZ(Math.PI / 2),
    new THREE.BoxGeometry(0.03, 0.006, 0.2),
    new THREE.BoxGeometry(0.006, 0.05, 0.04).translate(-0.08, 0.025, 0),
  ].map((x) => (x.index ? x.toNonIndexed() : x)));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.008, 3, 16).rotateX(Math.PI / 2), wood));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const p = new THREE.Mesh(plane, i === 1 ? red : wood);
    p.position.set(Math.cos(a) * 0.22, -0.22, Math.sin(a) * 0.22);
    p.rotation.y = -a;
    g.add(p);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.2, 3), wood);
    s.position.set(Math.cos(a) * 0.22, -0.1, Math.sin(a) * 0.22);
    g.add(s);
  }
  return g;
}
