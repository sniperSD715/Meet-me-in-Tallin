import * as THREE from 'three';
import { collector, at, box, windowAt } from './oldtown.js';

// Mercado de Natal da Raekoja plats: Prefeitura gótica com a torre fina,
// árvore gigante, barracas de madeira, carrossel e casinha do Papai Noel.

const EXTRA = {
  stone: () => new THREE.MeshStandardMaterial({ color: 0xd3cab8, roughness: 0.9 }),
  stoneDark: () => new THREE.MeshStandardMaterial({ color: 0x9d9483, roughness: 0.9 }),
  slate: () => new THREE.MeshStandardMaterial({ color: 0x3b4352, roughness: 0.7 }),
  spire: () => new THREE.MeshStandardMaterial({ color: 0x2c4a42, roughness: 0.5, metalness: 0.2 }),
  arch: () => new THREE.MeshStandardMaterial({ color: 0x2a2620, emissive: 0x5a3b18, emissiveIntensity: 0.5, roughness: 0.9 }),
  plank: () => new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.85 }),
  plankDark: () => new THREE.MeshStandardMaterial({ color: 0x5e3b22, roughness: 0.85 }),
  pine: () => new THREE.MeshStandardMaterial({ color: 0x1d5a40, roughness: 0.8 }),
  pineDark: () => new THREE.MeshStandardMaterial({ color: 0x154632, roughness: 0.8 }),
  santaRed: () => new THREE.MeshStandardMaterial({ color: 0xb8212c, roughness: 0.7 }),
  cream: () => new THREE.MeshStandardMaterial({ color: 0xf3e6c8, roughness: 0.8 }),
  bulbs: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
};

// Lâmpadas coloridas (ou quentes) como pontos brilhantes numa malha só.
function bulbs(c, points, palette = [0xffd27a]) {
  const g = new THREE.IcosahedronGeometry(0.07, 1);
  points.forEach((p, i) => {
    const gg = g.clone();
    const col = new THREE.Color(palette[i % palette.length]);
    const n = gg.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) arr.set([col.r, col.g, col.b], k * 3);
    gg.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    c.addColored('bulbs', gg, at(p[0], p[1], p[2]));
  });
}

// O coletor do oldtown descarta cores; aqui precisamos delas para as lâmpadas.
function marketCollector() {
  const c = collector(EXTRA);
  const colored = [];
  c.addColored = (key, geo, m) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    g.deleteAttribute('uv');
    colored.push(g);
  };
  const build = c.build;
  c.build = () => {
    const group = build();
    if (colored.length) {
      const merged = colored.length === 1 ? colored[0] : mergeColored(colored);
      group.add(new THREE.Mesh(merged, EXTRA.bulbs()));
    }
    return group;
  };
  return c;
}
function mergeColored(list) {
  let count = 0;
  for (const g of list) count += g.attributes.position.count;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const FESTIVE = [0xff4d5e, 0xffd25e, 0x5ee0ff, 0x7dff8a, 0xff9ad5, 0xffffff];

// ---------- Prefeitura (Tallinna raekoda) ----------

export function createTownHall() {
  const c = marketCollector();
  const W = 16;
  const H = 6.4;
  const D = 5;
  box(c, 'stone', W, H, D, 0, H / 2, -D / 2);
  // Arcada do térreo: arcos pontudos escuros e iluminados por dentro.
  for (let i = 0; i < 7; i++) {
    const x = -W / 2 + 1.4 + i * ((W - 2.8) / 6);
    const s = new THREE.Shape();
    s.moveTo(-0.65, 0);
    s.lineTo(0.65, 0);
    s.lineTo(0.65, 1.7);
    s.quadraticCurveTo(0.6, 2.4, 0, 2.75);
    s.quadraticCurveTo(-0.6, 2.4, -0.65, 1.7);
    s.closePath();
    c.add('arch', new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), at(x, 0, 0.0));
    box(c, 'stoneDark', 0.3, 2.9, 0.3, x + 0.85, 1.45, 0.12);
  }
  // Janelas góticas altas no andar de cima.
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 2 + i * ((W - 4) / 5);
    windowAt(c, x, 4.6, 0.03, 0.55, 1.5, i % 3 !== 1);
  }
  // Ameias no topo e telhado de ardósia íngreme.
  for (let i = 0; i < 22; i++) box(c, 'stone', 0.45, 0.6, 0.5, -W / 2 + 0.36 + i * ((W - 0.7) / 21), H + 0.3, 0.05);
  const r = new THREE.Shape();
  r.moveTo(-D / 2, 0);
  r.lineTo(0, 3.2);
  r.lineTo(D / 2, 0);
  r.closePath();
  const rg = new THREE.ExtrudeGeometry(r, { depth: W - 0.4, bevelEnabled: false });
  rg.translate(0, 0, -(W - 0.4) / 2);
  c.add('slate', rg, at(0, H, -D / 2 - 0.2, Math.PI / 2));
  box(c, 'snow', W - 0.4, 0.1, 1.2, 0, H + 2.85, -D / 2 - 0.2);
  // Gárgulas/dragões (calhas) sob o telhado.
  for (const x of [-5, 5]) box(c, 'spire', 0.2, 0.2, 0.9, x, H - 0.2, 0.4);
  // Torre octogonal fina com galeria e flecha.
  const tx = W / 2 - 2.2;
  const tz = -0.6;
  c.add('stone', new THREE.CylinderGeometry(1.15, 1.25, 13, 8), at(tx, 6.5, tz));
  c.add('stoneDark', new THREE.CylinderGeometry(1.4, 1.4, 0.35, 8), at(tx, 13.1, tz));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(c, 'stone', 0.18, 0.9, 0.18, tx + Math.sin(a) * 1.25, 13.7, tz + Math.cos(a) * 1.25);
  }
  c.add('stoneDark', new THREE.CylinderGeometry(1.35, 1.35, 0.25, 8), at(tx, 14.25, tz));
  c.add('spire', new THREE.CylinderGeometry(0.55, 0.95, 1.6, 8), at(tx, 15.2, tz));
  c.add('spire', new THREE.SphereGeometry(0.6, 12, 8), at(tx, 16.3, tz));
  c.add('spire', new THREE.CylinderGeometry(0.3, 0.45, 1.4, 8), at(tx, 17.4, tz));
  c.add('spire', new THREE.SphereGeometry(0.38, 12, 8), at(tx, 18.3, tz));
  c.add('spire', new THREE.ConeGeometry(0.35, 3.2, 8), at(tx, 20.2, tz));
  // O guardião dourado no topo (o "Velho Toomas").
  box(c, 'gold', 0.05, 1.0, 0.05, tx, 22.1, tz);
  box(c, 'gold', 0.12, 0.45, 0.1, tx, 22.5, tz);
  box(c, 'gold', 0.4, 0.28, 0.03, tx + 0.22, 22.75, tz);
  for (let i = 0; i < 3; i++) windowAt(c, tx, 3 + i * 3.2, tz + 1.22, 0.4, 0.9, i !== 1);
  return c.build();
}

// ---------- árvore gigante ----------

export function createTree({ height = 10 } = {}) {
  const c = marketCollector();
  box(c, 'plankDark', 0.6, 1.2, 0.6, 0, 0.6, 0);
  const tiers = 6;
  const lights = [];
  const balls = [];
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const r = 3.6 * (1 - k) + 0.5;
    const y = 1 + k * (height - 2.4);
    const h = height / tiers + 1.2;
    c.add(i % 2 ? 'pineDark' : 'pine', new THREE.ConeGeometry(r, h, 14), at(0, y + h / 2, 0));
    c.add('snow', new THREE.ConeGeometry(r * 0.5, h * 0.3, 14), at(0, y + h * 0.88, 0));
    // Luzinhas em espiral e bolas na borda de cada camada.
    for (let j = 0; j < 18; j++) {
      const a = (j / 18) * Math.PI * 2 + i * 0.6;
      lights.push([Math.sin(a) * r * 0.92, y + 0.25 + (j % 3) * 0.15, Math.cos(a) * r * 0.92]);
      if (j % 3 === 0) balls.push([Math.sin(a + 0.3) * r * 0.85, y + 0.5, Math.cos(a + 0.3) * r * 0.85, j]);
    }
  }
  bulbs(c, lights, FESTIVE);
  const ballGeo = new THREE.SphereGeometry(0.2, 12, 8);
  balls.forEach(([x, y, z, j]) => c.add(j % 2 ? 'santaRed' : 'gold', ballGeo, at(x, y, z)));
  // Estrela no topo.
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? 0.32 : 0.75;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const star = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 });
  star.translate(0, 0, -0.1);
  c.add('lamp', star, at(0, height + 0.9, 0));
  return c.build();
}

// ---------- barraca de madeira ----------

function signTexture(text, bg = '#7a2a1d') {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(4, 4, 504, 120, 24);
  g.fill();
  g.strokeStyle = '#f2c14e';
  g.lineWidth = 8;
  g.stroke();
  g.fillStyle = '#fff6e6';
  // Diminui a letra até o texto caber na placa.
  let size = 72;
  do {
    g.font = `800 ${size}px system-ui, sans-serif`;
    size -= 4;
  } while (g.measureText(text).width > 450 && size > 24);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Barraca de madeira com telhado nevado, balcão e varal de luzes.
 * Olha para +z. sign: texto da placa (vem do content.js) ou null.
 */
export function createStall({ sign = null, roof = 'santaRed' } = {}) {
  const c = marketCollector();
  const W = 3;
  const D = 2.2;
  const H = 2.4;
  box(c, 'plank', W, H, D, 0, H / 2, -D / 2);
  for (let i = 0; i < 6; i++) box(c, 'plankDark', 0.04, H, 0.04, -W / 2 + 0.25 + i * 0.5, H / 2, 0.02);
  box(c, 'arch', W - 0.5, 1.1, 0.1, 0, 1.75, 0.0); // abertura de venda (iluminada por dentro)
  box(c, 'plankDark', W + 0.2, 0.12, 0.6, 0, 1.15, 0.25); // balcão
  // Telhado de duas águas com neve.
  const s = new THREE.Shape();
  s.moveTo(-D / 2 - 0.35, 0);
  s.lineTo(0, 1.1);
  s.lineTo(D / 2 + 0.35, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W + 0.4, bevelEnabled: false });
  g.translate(0, 0, -(W + 0.4) / 2);
  c.add(roof, g, at(0, H, -D / 2, Math.PI / 2));
  box(c, 'snow', W + 0.45, 0.1, 1.1, 0, H + 0.82, -D / 2 + 0.42, 0, 0, Math.atan2(1.1, D / 2 + 0.35));
  box(c, 'snow', W + 0.45, 0.1, 1.1, 0, H + 0.82, -D / 2 - 0.42, 0, 0, -Math.atan2(1.1, D / 2 + 0.35));
  // Varal de luzes na beira do telhado.
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const x = -W / 2 - 0.1 + ((W + 0.2) * i) / 12;
    pts.push([x, H - 0.05 - 0.12 * Math.sin((i / 12) * Math.PI * 3) ** 2, 0.38]);
  }
  bulbs(c, pts, [0xffd27a, 0xff6b6b, 0xffd27a, 0x7dd3ff]);
  // Guirlanda de pinho na frente.
  for (let i = 0; i < 9; i++) c.add('pine', new THREE.IcosahedronGeometry(0.16, 0), at(-W / 2 + 0.2 + i * 0.32, H - 0.25, 0.34));
  const group = c.build();
  if (sign) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), new THREE.MeshBasicMaterial({ map: signTexture(sign), transparent: true }));
    m.position.set(0, H + 0.55, 0.42);
    group.add(m);
  }
  return group;
}

// ---------- carrossel ----------

export function createCarousel() {
  const c = marketCollector();
  const R = 2.6;
  c.add('cream', new THREE.CylinderGeometry(R, R + 0.1, 0.35, 24), at(0, 0.18, 0));
  c.add('gold', new THREE.CylinderGeometry(0.18, 0.18, 3.6, 10), at(0, 2.1, 0));
  c.add('santaRed', new THREE.ConeGeometry(R + 0.3, 1.3, 24), at(0, 4.5, 0));
  c.add('cream', new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.4, 24, 1, true), at(0, 3.75, 0));
  c.add('snow', new THREE.ConeGeometry(1.2, 0.6, 24), at(0, 4.95, 0));
  c.add('gold', new THREE.SphereGeometry(0.22, 12, 8), at(0, 5.3, 0));
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    pts.push([Math.sin(a) * (R + 0.32), 3.55, Math.cos(a) * (R + 0.32)]);
  }
  bulbs(c, pts, [0xffd27a, 0xffffff]);
  const base = c.build();
  // Cavalinhos (giram e sobem/descem).
  const rotor = new THREE.Group();
  const horses = [];
  const hc = marketCollector();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.sin(a) * (R - 0.6);
    const z = Math.cos(a) * (R - 0.6);
    box(hc, 'gold', 0.06, 3.2, 0.06, x, 1.9, z);
  }
  rotor.add(hc.build());
  const horseMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.5 });
  const saddle = new THREE.MeshStandardMaterial({ color: 0xc8283c, roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 10), horseMat);
    body.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.32, 4, 8), horseMat);
    head.position.set(0.45, 0.3, 0);
    head.rotation.z = -0.6;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.36), saddle);
    seat.position.y = 0.22;
    h.add(body, head, seat);
    for (const lx of [-0.25, 0.25]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), horseMat);
      leg.position.set(lx, -0.35, 0);
      h.add(leg);
    }
    h.position.set(Math.sin(a) * (R - 0.6), 1.3, Math.cos(a) * (R - 0.6));
    h.rotation.y = a + Math.PI / 2;
    rotor.add(h);
    horses.push(h);
  }
  const group = new THREE.Group();
  group.add(base, rotor);
  return {
    group,
    update(dt, t, speed = 0.4) {
      rotor.rotation.y += dt * speed;
      horses.forEach((h, i) => (h.position.y = 1.3 + Math.sin(t * 2 + i * 1.3) * 0.25));
    },
  };
}

// ---------- casinha do Papai Noel ----------

export function createSantaHouse() {
  const c = marketCollector();
  box(c, 'santaRed', 3.2, 2.6, 2.6, 0, 1.3, -1.3);
  for (let i = 0; i < 5; i++) box(c, 'cream', 3.22, 0.06, 2.62, 0, 0.4 + i * 0.5, -1.3);
  const s = new THREE.Shape();
  s.moveTo(-1.65, 0);
  s.lineTo(0, 1.6);
  s.lineTo(1.65, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 3.0, bevelEnabled: false });
  g.translate(0, 0, -1.5);
  c.add('snow', g, at(0, 2.6, -1.3));
  box(c, 'door', 0.8, 1.6, 0.08, -0.6, 0.8, 0.02);
  box(c, 'gold', 0.07, 0.07, 0.06, -0.35, 0.8, 0.08);
  windowAt(c, 0.8, 1.5, 0.03, 0.7, 0.7, true);
  box(c, 'chimney', 0.5, 1.4, 0.5, 0.9, 3.6, -1.8);
  // Guirlanda na porta.
  c.add('pine', new THREE.TorusGeometry(0.2, 0.07, 6, 14), at(-0.6, 1.3, 0.1));
  return c.build();
}

// ---------- placa de direção (saídas da praça) ----------

/** Poste de madeira com placa em forma de seta. dir: -1 aponta para a esquerda (oeste). */
export function createSignpost(text, dir = -1) {
  const c = marketCollector();
  box(c, 'plankDark', 0.16, 2.6, 0.16, 0, 1.3, 0);
  box(c, 'snow', 0.22, 0.08, 0.22, 0, 2.64, 0);
  const group = c.build();
  const board = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-1.1, -0.3);
  shape.lineTo(0.9, -0.3);
  shape.lineTo(1.25, 0);
  shape.lineTo(0.9, 0.3);
  shape.lineTo(-1.1, 0.3);
  shape.closePath();
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x7a2a1d, roughness: 0.8 }));
  plate.position.z = -0.04;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), new THREE.MeshBasicMaterial({ map: signTexture(text), transparent: true }));
  label.position.set(-0.1, 0, 0.05);
  board.add(plate, label);
  board.position.y = 2.15;
  board.rotation.y = dir < 0 ? Math.PI / 2 : -Math.PI / 2; // a placa fica de lado, de frente para quem vem da praça
  board.scale.x = dir < 0 ? -1 : 1;
  label.scale.x = dir < 0 ? -1 : 1; // o texto não fica espelhado
  group.add(board);
  return group;
}
