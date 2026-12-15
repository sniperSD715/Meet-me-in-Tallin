import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
  // Dupla face: vista de baixo, a árvore não fica oca.
  pine: () => new THREE.MeshStandardMaterial({ color: 0x1d5a40, roughness: 0.8, side: THREE.DoubleSide }),
  pineDark: () => new THREE.MeshStandardMaterial({ color: 0x154632, roughness: 0.8, side: THREE.DoubleSide }),
  santaRed: () => new THREE.MeshStandardMaterial({ color: 0xb8212c, roughness: 0.7 }),
  cream: () => new THREE.MeshStandardMaterial({ color: 0xf3e6c8, roughness: 0.8 }),
  bulbs: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
  // Tons de madeira das barracas (parede e tábua de destaque).
  w_dark: () => new THREE.MeshStandardMaterial({ color: 0x5e3b22, roughness: 0.85 }),
  w_darkA: () => new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.85 }),
  w_medium: () => new THREE.MeshStandardMaterial({ color: 0x8c5c36, roughness: 0.85 }),
  w_mediumA: () => new THREE.MeshStandardMaterial({ color: 0xab7748, roughness: 0.85 }),
  w_reddish: () => new THREE.MeshStandardMaterial({ color: 0x7a3a26, roughness: 0.85 }),
  w_reddishA: () => new THREE.MeshStandardMaterial({ color: 0x9c5236, roughness: 0.85 }),
  w_tallinnRed: () => new THREE.MeshStandardMaterial({ color: 0xd6954c, roughness: 0.8 }), // madeira clara cor de mel
  w_tallinnRedA: () => new THREE.MeshStandardMaterial({ color: 0xe8b06a, roughness: 0.8 }),
  inside: () => new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.9 }),
  shelf: () => new THREE.MeshStandardMaterial({ color: 0xb98a5a, roughness: 0.85 }),
  tRed: () => new THREE.MeshStandardMaterial({ color: 0xb3202c, roughness: 0.65 }),
  ornament: () => new THREE.MeshStandardMaterial({ map: ornamentTexture(), roughness: 0.65 }),
  copper: () => new THREE.MeshStandardMaterial({ color: 0xc46a32, roughness: 0.3, metalness: 0.8 }),
  barrel: () => new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.85 }),
  straw: () => new THREE.MeshStandardMaterial({ color: 0xd8b860, roughness: 0.95 }),
  wicker: () => new THREE.MeshStandardMaterial({ color: 0xb08040, roughness: 0.95 }),
  jute: () => new THREE.MeshStandardMaterial({ color: 0xa88a5a, roughness: 1 }),
  yarnRed: () => new THREE.MeshStandardMaterial({ color: 0xc8283c, roughness: 1 }),
  mailRed: () => new THREE.MeshStandardMaterial({ color: 0xc0202a, roughness: 0.4, metalness: 0.3 }),
  plaid: () => new THREE.MeshStandardMaterial({ color: 0x9a2a2a, roughness: 0.9 }),
};

// Ornamento popular estoniano: faixa vermelha com losangos e cruzinhas brancas.
let ornamentTex = null;
function ornamentTexture() {
  if (ornamentTex) return ornamentTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#b3202c';
  g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#fff6ea';
  g.fillRect(0, 6, 128, 3);
  g.fillRect(0, 55, 128, 3);
  for (const cx of [32, 96]) {
    g.beginPath();
    g.moveTo(cx, 14);
    g.lineTo(cx + 18, 32);
    g.lineTo(cx, 50);
    g.lineTo(cx - 18, 32);
    g.closePath();
    g.fill();
    g.fillStyle = '#b3202c';
    g.beginPath();
    g.moveTo(cx, 22);
    g.lineTo(cx + 10, 32);
    g.lineTo(cx, 42);
    g.lineTo(cx - 10, 32);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff6ea';
    g.fillRect(cx - 2, 29, 4, 6);
  }
  for (const cx of [0, 64, 128]) {
    g.fillRect(cx - 2, 24, 4, 16);
    g.fillRect(cx - 8, 30, 16, 4);
  }
  ornamentTex = new THREE.CanvasTexture(c);
  ornamentTex.colorSpace = THREE.SRGBColorSpace;
  ornamentTex.wrapS = THREE.RepeatWrapping;
  ornamentTex.anisotropy = 4;
  return ornamentTex;
}

// Lâmpadas coloridas (ou quentes) como pontos brilhantes numa malha só.
function bulbs(c, points, palette = [0xffd27a], detail = 1) {
  const g = new THREE.IcosahedronGeometry(0.07, detail);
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
  const c = collector(EXTRA, { uvKeys: ['ornament'] });
  const colored = [];
  c.addColored = (key, geo, m) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    if (c.base) g.applyMatrix4(c.base);
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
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

// Brilho redondo (para luzes que cintilam e o halo da estrela).
function glowTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,240,200,0.75)');
  gr.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

// Camada da árvore: cone aberto com a borda recortada em pontas de galho.
function branchTier(r, h, seed) {
  const seg = 28;
  const g = new THREE.ConeGeometry(r, h, seg, 3, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const x = p.getX(i);
    const z = p.getZ(i);
    const ring = Math.round(((h / 2 - y) / h) * 3); // 0 no topo, 3 na borda
    if (ring === 0) continue;
    const a = Math.atan2(x, z);
    const j = Math.round((a / (Math.PI * 2)) * seg);
    const tip = j % 2 === 0;
    const wob = 1 + 0.05 * Math.sin(a * 5 + seed);
    const k = ring === 3 ? (tip ? 1.14 : 0.9) * wob : wob;
    p.setXYZ(i, x * k, y - (ring === 3 && tip ? 0.18 : 0), z * k);
  }
  return g;
}

// Raio da árvore numa altura (envelope das camadas), para enfeitar por fora.
function treeRadius(y, height) {
  const k = THREE.MathUtils.clamp((y - 1.2) / (height - 1.6), 0, 1);
  return 3.5 * (1 - k) ** 1.05 + 0.25;
}

// Laço pequeno de veludo para pendurar nos galhos.
function bowGeometry(s = 1) {
  const parts = [-1, 1].map((d) => new THREE.SphereGeometry(0.16 * s, 8, 6).scale(1.3, 0.8, 0.45).translate(d * 0.17 * s, 0, 0));
  parts.push(new THREE.SphereGeometry(0.07 * s, 6, 4));
  for (const d of [-1, 1]) parts.push(new THREE.BoxGeometry(0.07 * s, 0.32 * s, 0.03 * s).rotateZ(d * 0.35).translate(d * 0.07 * s, -0.17 * s, 0));
  return mergeGeometries(parts.map((x) => (x.index ? x.toNonIndexed() : x)).map((x) => (x.deleteAttribute('uv'), x)));
}

/**
 * Árvore de Natal da praça: alta, cheia e muito enfeitada (o espetáculo da
 * praça). Galhos recortados com neve, centenas de bolas de vidro, festão
 * dourado e fio de pérolas em espiral, laços vermelhos, luzes quentes que
 * cintilam, estrela grande com halo e presentes na base.
 * Retorna um Group com userData.update(t, renderer).
 */
export function createTree({ height = 13 } = {}) {
  const c = marketCollector();
  box(c, 'plankDark', 0.7, 1.4, 0.7, 0, 0.7, 0);
  // Tronco que sobe por dentro até perto do topo, e a "parte de baixo" de
  // cada camada (galhos escuros), para quem olha a árvore de baixo.
  c.add('plankDark', new THREE.CylinderGeometry(0.12, 0.38, height - 1.5, 10), at(0, (height - 1.5) / 2 + 0.6, 0));
  const tiers = 11;
  const lights = [];
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const r = 3.3 * (1 - k) ** 1.05 + 0.3;
    const y = 1.2 + k * (height - 2.8);
    const h = height / tiers + 1.5;
    c.add(i % 2 ? 'pineDark' : 'pine', branchTier(r, h, i * 1.7), at(0, y + h / 2, 0, i * 0.37));
    // Fundo da camada: cone raso e escuro do tronco até a borda.
    c.add('pineDark', new THREE.ConeGeometry(r * 0.98, h * 0.45, 20, 1, true), at(0, y + h * 0.225 - 0.05, 0, i));
    // Neve nas pontas de cima de cada camada.
    c.add('snow', new THREE.ConeGeometry(r * 0.42, h * 0.22, 14, 1, true), at(0, y + h * 0.9, 0, i));
  }
  // Fio de luzes em espiral (lâmpadas fixas, as que piscam vêm depois).
  const turns = 7;
  for (let i = 0; i <= 260; i++) {
    const f = i / 260;
    const y = 1.0 + f * (height - 1.6);
    const a = f * turns * Math.PI * 2;
    const rr = treeRadius(y, height) * 0.98;
    lights.push([Math.sin(a) * rr, y, Math.cos(a) * rr]);
  }
  bulbs(c, lights, [0xffd58a, 0xfff1c9, 0xffc46b, 0xffe7a8], 1);

  // Festão dourado em espiral (no sentido contrário ao das luzes).
  const garland = [];
  for (let i = 0; i <= 120; i++) {
    const f = i / 120;
    const y = 1.3 + f * (height - 2.4);
    const a = -f * 4.5 * Math.PI * 2 + 1;
    const rr = treeRadius(y, height) * 1.02 + 0.06;
    garland.push(new THREE.Vector3(Math.sin(a) * rr, y - 0.25 * Math.abs(Math.sin(a * 2)), Math.cos(a) * rr));
  }
  c.add('gold', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garland), 320, 0.075, 5), at(0, 0, 0));
  // Fio de pérolas vermelhas (outra espiral).
  for (let i = 0; i <= 150; i++) {
    const f = i / 150;
    const y = 1.6 + f * (height - 3.2);
    const a = -f * 4.5 * Math.PI * 2 + 2.6;
    const rr = treeRadius(y, height) * 1.0 + 0.04;
    c.add('santaRed', new THREE.IcosahedronGeometry(0.06, 0), at(Math.sin(a) * rr, y - 0.2 * Math.abs(Math.sin(a * 2)), Math.cos(a) * rr));
  }
  // Laços de veludo vermelho.
  const bow = bowGeometry(1.3);
  for (let i = 0; i < 22; i++) {
    const f = (i + 0.5) / 22;
    const y = 2.0 + f * (height - 4);
    const a = i * 2.4;
    const rr = treeRadius(y, height) * 0.97 + 0.08;
    c.add('santaRed', bow.clone(), at(Math.sin(a) * rr, y, Math.cos(a) * rr, a));
  }
  // Presentes na base, debaixo dos galhos.
  const giftColors = ['santaRed', 'gold', 'cream', 'pine', 'santaRed', 'cream', 'gold', 'santaRed', 'cream', 'pineDark', 'gold', 'santaRed'];
  giftColors.forEach((key, i) => {
    const a = (i / giftColors.length) * Math.PI * 2 + 0.2;
    const rr = 2.55 + (i % 3) * 0.28;
    const w = 0.45 + ((i * 7) % 5) * 0.08;
    const hh = 0.35 + ((i * 3) % 4) * 0.1;
    const x = Math.sin(a) * rr;
    const z = Math.cos(a) * rr;
    box(c, key, w, hh, w, x, hh / 2, z, a);
    const rib = key === 'gold' ? 'santaRed' : 'gold';
    box(c, rib, w + 0.02, hh + 0.02, 0.08, x, hh / 2, z, a);
    box(c, rib, 0.08, hh + 0.02, w + 0.02, x, hh / 2, z, a);
    c.add(rib, bowGeometry(0.6), at(x, hh + 0.06, z, a));
  });
  // Saia de neve em volta do tronco.
  c.add('snow', new THREE.CylinderGeometry(3.3, 3.5, 0.12, 28), at(0, 0.06, 0));
  // Estrela grande no topo.
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? 0.45 : 1.05;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const starGeo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
  starGeo.translate(0, 0, -0.11);
  const group = c.build();
  const star = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc24a, emissiveIntensity: 1.6, metalness: 0.3, roughness: 0.3 }));
  star.position.y = height + 0.85;
  group.add(star);
  const glowTex = glowTexture();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
  halo.scale.setScalar(5);
  halo.position.y = height + 0.85;
  group.add(halo);

  // Bolas de vidro (um desenho só): vermelhas, douradas, prateadas e algumas azul-gelo.
  const balls = [];
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const r = 3.3 * (1 - k) ** 1.05 + 0.3;
    const y = 1.2 + k * (height - 2.8);
    const h = height / tiers + 1.5;
    const n = Math.round(30 * (1 - k) + 6);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + i * 0.9 + (j % 2) * 0.13;
      const f = 0.05 + ((j * 5) % 7) / 7 * 0.45; // fração da altura da camada
      const rr = r * (1 - f) * 1.03 + 0.05;
      balls.push({ p: new THREE.Vector3(Math.sin(a) * rr, y + f * h - 0.1, Math.cos(a) * rr), s: 0.75 + ((j * 3) % 5) * 0.12 });
    }
  }
  const BALL_COLORS = [0xc8102e, 0xe8b84a, 0xd8dde6, 0xc8102e, 0xe8b84a, 0x9fd8ff];
  const ballMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.55 }), balls.length);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  balls.forEach((b, i) => {
    m4.makeScale(b.s, b.s, b.s).setPosition(b.p);
    ballMesh.setMatrixAt(i, m4);
    ballMesh.setColorAt(i, col.setHex(BALL_COLORS[i % BALL_COLORS.length]));
  });
  group.add(ballMesh);

  // Luzes que cintilam: pontos com brilho, cada um no seu ritmo (um desenho só).
  // Acender a árvore (parada 9): as luzes acendem de baixo para cima até litY.
  const lit = { value: height + 3 };
  const sparkle = { value: 1 };
  group.traverse((o) => {
    if (o.isMesh && o.material.isMeshBasicMaterial && o.material.vertexColors) {
      o.material.onBeforeCompile = (sh) => {
        sh.uniforms.litY = lit;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vY;\nuniform float litY;')
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.16, 1.0, smoothstep(litY + 0.2, litY - 0.6, vY));');
      };
    }
  });
  const TW = 420;
  const tpos = new Float32Array(TW * 3);
  const tcol = new Float32Array(TW * 3);
  const tph = new Float32Array(TW);
  const pal = [0xffd58a, 0xfff4d6, 0xffc46b, 0xffffff].map((h) => new THREE.Color(h));
  for (let i = 0; i < TW; i++) {
    const y = 1.3 + Math.pow(Math.random(), 1.25) * (height - 1.8);
    const a = Math.random() * Math.PI * 2;
    const rr = treeRadius(y, height) * (0.85 + Math.random() * 0.2);
    tpos.set([Math.sin(a) * rr, y, Math.cos(a) * rr], i * 3);
    pal[i % pal.length].toArray(tcol, i * 3);
    tph[i] = Math.random();
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tpos, 3));
  tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  tg.setAttribute('phase', new THREE.BufferAttribute(tph, 1));
  const twMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, scale: { value: 400 }, map: { value: glowTex }, litY: lit, sparkle },
    vertexShader: `
      attribute vec3 color; attribute float phase;
      uniform float time; uniform float scale; uniform float litY; uniform float sparkle;
      varying vec3 vC; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.5 + 0.5 * sin(time * (1.5 + phase * 2.0) + phase * 6.2831);
        vA = (0.35 + 0.65 * tw * tw) * sparkle * smoothstep(litY + 0.2, litY - 0.6, position.y);
        vC = color;
        gl_PointSize = 0.42 * scale * (0.6 + 0.6 * tw) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec3 vC; varying float vA;
      void main() { float a = texture2D(map, gl_PointCoord).a * vA; gl_FragColor = vec4(vC * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const twinkles = new THREE.Points(tg, twMat);
  group.add(twinkles);

  const size = new THREE.Vector2();
  const starOn = { value: 1 };
  group.userData.update = (t, renderer) => {
    twMat.uniforms.time.value = t;
    if (renderer) twMat.uniforms.scale.value = renderer.getDrawingBufferSize(size).y * 0.5;
    star.rotation.y = t * 0.6;
    const k = starOn.value;
    star.material.emissiveIntensity = 0.15 + 1.45 * k;
    halo.visible = k > 0.01;
    halo.material.opacity = (0.7 + 0.15 * Math.sin(t * 2.2)) * k;
    halo.scale.setScalar((4.6 + 0.5 * Math.sin(t * 1.7)) * (0.4 + 0.6 * k));
  };
  // lit: 0 (apagada) a 1 (acesa até a estrela); sparkle: luzes que cintilam.
  group.userData.setLit = (v) => {
    lit.value = -0.5 + v * (height + 1.5);
    starOn.value = THREE.MathUtils.clamp((v - 0.9) / 0.1, 0, 1);
  };
  group.userData.setSparkle = (v) => (sparkle.value = v);
  group.userData.height = height;
  return group;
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
  // Cavalinho de carrossel (frente em +x): corpo, pescoço erguido, cabeça,
  // orelhas, crina e rabo dourados, sela vermelha e patas empinadas.
  const horseMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b84a, roughness: 0.3, metalness: 0.5 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc8283c, roughness: 0.5 });
  const T = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    g = g.index ? g.toNonIndexed() : g;
    g.deleteAttribute('uv');
    return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  };
  const leg = (x, z, up) => {
    // Coxa + canela; as da frente dobradas (empinando).
    const parts = [T(new THREE.CapsuleGeometry(0.055, 0.26, 3, 8), x, -0.27, z, 0, 0, up ? 0.9 : 0.15)];
    parts.push(up ? T(new THREE.CapsuleGeometry(0.045, 0.2, 3, 8), x + 0.2, -0.38, z, 0, 0, -0.6) : T(new THREE.CapsuleGeometry(0.045, 0.22, 3, 8), x - 0.02, -0.55, z));
    return parts;
  };
  const horseGeo = mergeGeometries([
    T(new THREE.CapsuleGeometry(0.2, 0.5, 6, 14), 0, 0, 0, 0, 0, Math.PI / 2, 1, 1, 0.85),
    T(new THREE.CapsuleGeometry(0.11, 0.3, 4, 10), 0.36, 0.24, 0, 0, 0, -0.55),
    T(new THREE.CapsuleGeometry(0.09, 0.2, 4, 10), 0.53, 0.42, 0, 0, 0, Math.PI / 2 + 0.35),
    T(new THREE.ConeGeometry(0.03, 0.09, 6), 0.47, 0.57, 0.045, 0.2),
    T(new THREE.ConeGeometry(0.03, 0.09, 6), 0.47, 0.57, -0.045, -0.2),
    ...leg(0.25, 0.09, true), ...leg(0.25, -0.09, true), ...leg(-0.25, 0.09, false), ...leg(-0.25, -0.09, false),
  ]);
  const maneGeo = mergeGeometries([
    ...[0, 1, 2, 3, 4].map((i) => T(new THREE.SphereGeometry(0.06, 8, 6), 0.27 + i * 0.055, 0.24 + i * 0.075, 0, 0, 0, 0, 0.8, 1, 0.6)),
    T(new THREE.CapsuleGeometry(0.05, 0.28, 3, 8), -0.42, -0.08, 0, 0, 0, -0.5),
    T(new THREE.TorusGeometry(0.05, 0.012, 6, 12), 0.55, 0.36, 0.085, 0, 0, 0),
  ]);
  const saddleGeo = mergeGeometries([
    T(new THREE.CylinderGeometry(0.19, 0.19, 0.3, 14, 1, false, 0, Math.PI), 0, 0.13, 0, Math.PI / 2, 0, 0, 1, 1, 0.55),
    T(new THREE.BoxGeometry(0.06, 0.24, 0.42), 0.02, 0.02, 0, 0, 0, 0),
  ]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = new THREE.Group();
    h.add(new THREE.Mesh(horseGeo, horseMat), new THREE.Mesh(maneGeo, goldMat), new THREE.Mesh(saddleGeo, redMat));
    h.position.set(Math.sin(a) * (R - 0.6), 1.58, Math.cos(a) * (R - 0.6));
    h.rotation.y = a; // de lado, olhando para a frente do giro
    h.scale.setScalar(1.35);
    rotor.add(h);
    horses.push(h);
  }
  const group = new THREE.Group();
  group.add(base, rotor);
  return {
    group,
    horses,
    update(dt, t, speed = 0.4) {
      rotor.rotation.y += dt * speed;
      // Sobem e descem sem as patas encostarem no piso (topo do piso em 0,35).
      horses.forEach((h, i) => (h.position.y = 1.58 + Math.sin(t * 2 + i * 1.3) * 0.16));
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

// ---------- conjunto de barracas (uma malha só por material) ----------

// Medidas da barraca (frente em z = 0, olhando para +z; fundo em z = -D).
export const STALL = { W: 3, D: 2.4, H: 2.3, COUNTER_Y: 1.12, WIN_TOP: 2.18 };

// Caixa com o ornamento estoniano: o padrão se repete ao longo da largura.
function ornBox(c, w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const rep = Math.max(1, Math.round(w / (h * 2)));
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep);
  c.add('ornament', g, at(x, y, z, ry, rz, rx));
}

function starGeometry(r = 0.32) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? r * 0.43 : r;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
  g.translate(0, 0, -0.04);
  return g;
}

// Objetos na frente da barraca (coordenadas da barraca).
function stallFront(c, type) {
  const barrel = (x, z, h = 0.8, r = 0.3) => {
    c.add('barrel', new THREE.CylinderGeometry(r * 0.92, r * 0.92, h, 12), at(x, h / 2, z));
    c.add('barrel', new THREE.CylinderGeometry(r, r, h * 0.6, 12), at(x, h / 2, z));
    for (const y of [0.15, h - 0.15]) c.add('iron', new THREE.TorusGeometry(r * 0.97, 0.02, 4, 16).rotateX(Math.PI / 2), at(x, y, z));
  };
  const crate = (x, y, z, s = 0.5, key = 'w_mediumA') => {
    box(c, key, s, s * 0.7, s, x, y + s * 0.35, z);
    box(c, 'w_darkA', s + 0.02, 0.05, s + 0.02, x, y + s * 0.6, z);
  };
  switch (type) {
    case 'barrels':
      barrel(-1.05, 1.05);
      barrel(1.05, 1.05);
      // Banco com manta xadrez (onde os dois sentam na cena 7).
      box(c, 'w_darkA', 1.5, 0.08, 0.42, 0, 0.46, 1.75);
      for (const x of [-0.6, 0.6]) box(c, 'w_dark', 0.08, 0.44, 0.34, x, 0.22, 1.75);
      box(c, 'plaid', 0.6, 0.03, 0.44, -0.25, 0.51, 1.75);
      break;
    case 'barrel':
      barrel(1.05, 1.0, 1.05, 0.32);
      break;
    case 'barrelJars':
      barrel(1.05, 1.0, 0.85);
      for (let i = 0; i < 3; i++) c.add('gold', new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), at(0.95 + i * 0.1, 0.9, 1.0));
      break;
    case 'basket':
    case 'yarn':
      c.add('wicker', new THREE.CylinderGeometry(0.42, 0.34, 0.42, 14), at(1.0, 0.21, 0.95));
      for (let i = 0; i < 4; i++) c.add(type === 'yarn' ? (i % 2 ? 'yarnRed' : 'cream') : 'w_reddishA', new THREE.IcosahedronGeometry(0.13, 1), at(0.85 + (i % 2) * 0.28, 0.45, 0.85 + (i >> 1) * 0.22));
      break;
    case 'crates':
    case 'strawCrates':
      crate(-1.05, 0, 0.95);
      crate(-1.05, 0.35, 0.95, 0.42);
      crate(1.05, 0, 0.95, 0.46);
      if (type === 'strawCrates') for (const x of [-1.05, 1.05]) box(c, 'straw', 0.4, 0.06, 0.4, x, x < 0 ? 0.68 : 0.36, 0.95);
      break;
    case 'crate':
      crate(1.0, 0, 0.95, 0.55);
      break;
    case 'lanterns':
      for (const x of [-1.15, 1.15]) {
        box(c, 'iron', 0.22, 0.03, 0.22, x, 0.02, 0.8);
        c.add('lamp', new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8), at(x, 0.15, 0.8));
        c.add('iron', new THREE.ConeGeometry(0.15, 0.12, 4), at(x, 0.32, 0.8, Math.PI / 4));
      }
      break;
    case 'sack':
      c.add('jute', new THREE.CylinderGeometry(0.26, 0.3, 0.5, 12), at(1.0, 0.25, 0.95));
      c.add('w_reddishA', new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), at(1.0, 0.47, 0.95));
      break;
    case 'snowkid':
      for (const [r, y] of [[0.3, 0.28], [0.22, 0.72], [0.16, 1.02]]) c.add('snow', new THREE.IcosahedronGeometry(r, 2), at(1.1, y, 1.0));
      c.add('tRed', new THREE.TorusGeometry(0.17, 0.04, 6, 14).rotateX(Math.PI / 2), at(1.1, 0.9, 1.0));
      c.add('lamp', new THREE.ConeGeometry(0.03, 0.12, 6).rotateX(Math.PI / 2), at(1.1, 1.02, 1.18));
      break;
    case 'mailbox':
      box(c, 'iron', 0.08, 1.0, 0.08, 1.35, 0.5, 0.7);
      box(c, 'mailRed', 0.36, 0.45, 0.3, 1.35, 1.15, 0.7);
      c.add('mailRed', new THREE.CylinderGeometry(0.15, 0.15, 0.36, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), at(1.35, 1.38, 0.7));
      break;
    case 'beehive':
      for (let i = 0; i < 3; i++) box(c, 'white', 0.5, 0.24, 0.42, 1.05, 0.12 + i * 0.25, 0.95);
      box(c, 'w_darkA', 0.6, 0.06, 0.5, 1.05, 0.78, 0.95);
      break;
    case 'rockinghorse': {
      const x = 1.05;
      c.add('santaRed', new THREE.CapsuleGeometry(0.17, 0.5, 4, 10).rotateZ(Math.PI / 2), at(x, 0.62, 1.0, Math.PI / 2));
      c.add('santaRed', new THREE.CapsuleGeometry(0.11, 0.26, 4, 8).rotateZ(-0.5), at(x, 0.85, 1.32, Math.PI / 2));
      for (const dx of [-0.14, 0.14]) c.add('w_mediumA', new THREE.TorusGeometry(0.55, 0.03, 4, 16, 1.4).rotateZ(-Math.PI / 2 - 0.7), at(x + dx, 0.58, 1.0, Math.PI / 2));
      c.add('cream', new THREE.BoxGeometry(0.08, 0.2, 0.3), at(x, 0.88, 0.95));
      break;
    }
    case 'log':
      c.add('barrel', new THREE.CylinderGeometry(0.25, 0.27, 0.55, 10), at(1.05, 0.28, 0.95));
      box(c, 'w_mediumA', 0.04, 0.5, 0.04, 1.08, 0.72, 0.95, 0, 0.35);
      box(c, 'iron', 0.04, 0.12, 0.2, 1.0, 0.92, 0.95, 0, 0.35);
      break;
    default:
      break;
  }
}

// Item grande no balcão (cobre): caldeirão, chapa, tacho ou jarras.
function stallBig(c, type) {
  const y = STALL.COUNTER_Y + 0.06;
  switch (type) {
    case 'cauldron':
      c.add('copper', new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), at(0, y + 0.3, 0.15));
      c.add('copper', new THREE.TorusGeometry(0.3, 0.025, 6, 20).rotateX(Math.PI / 2), at(0, y + 0.3, 0.15));
      c.add('plaid', new THREE.CylinderGeometry(0.27, 0.27, 0.02, 16), at(0, y + 0.27, 0.15));
      box(c, 'iron', 0.03, 0.5, 0.03, 0.18, y + 0.45, 0.1, 0, -0.5);
      break;
    case 'griddle':
      box(c, 'iron', 1.2, 0.07, 0.45, 0, y + 0.035, 0.15);
      for (let i = 0; i < 4; i++) c.add('plaid', new THREE.TorusGeometry(0.08, 0.03, 5, 12, 5.5).rotateX(Math.PI / 2), at(-0.4 + i * 0.27, y + 0.09, 0.15));
      break;
    case 'pan':
      c.add('copper', new THREE.CylinderGeometry(0.32, 0.26, 0.14, 16), at(0, y + 0.07, 0.15));
      c.add('w_reddishA', new THREE.CylinderGeometry(0.29, 0.29, 0.02, 16), at(0, y + 0.13, 0.15));
      box(c, 'w_mediumA', 0.03, 0.45, 0.03, 0.12, y + 0.3, 0.15, 0, 0.5);
      break;
    case 'jugs':
      for (const x of [-0.25, 0.25]) {
        c.add('copper', new THREE.CylinderGeometry(0.1, 0.13, 0.32, 12), at(x, y + 0.16, 0.12));
        c.add('copper', new THREE.TorusGeometry(0.07, 0.015, 4, 10), at(x + 0.13, y + 0.18, 0.12));
      }
      break;
    default:
      break;
  }
}

// Uma barraca pela ficha, dentro de um coletor já posicionado (c.base).
function stallInto(c, cfg) {
  const { W, D, H, COUNTER_Y, WIN_TOP } = STALL;
  const wood = `w_${cfg.wood}`;
  const woodA = `${wood}A`;
  const red = cfg.wood === 'tallinnRed';
  // Paredes: fundo, laterais e a frente com o vão de venda aberto.
  box(c, wood, W, H, 0.08, 0, H / 2, -D + 0.04);
  for (const sx of [-1, 1]) box(c, wood, 0.08, H, D, sx * (W / 2 - 0.04), H / 2, -D / 2);
  box(c, wood, W, COUNTER_Y, 0.08, 0, COUNTER_Y / 2, -0.04);
  box(c, wood, W, H - WIN_TOP, 0.08, 0, (H + WIN_TOP) / 2, -0.04);
  for (const sx of [-1, 1]) box(c, wood, 0.25, WIN_TOP - COUNTER_Y, 0.08, sx * (W / 2 - 0.125), (COUNTER_Y + WIN_TOP) / 2, -0.04);
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) box(c, woodA, 0.03, H, 0.06, sx * (W / 2 + 0.005), H / 2, -0.3 - i * 0.45);
  // Frente do balcão: vermelha com ornamento (vermelho de Tallinn) ou tábuas.
  if (red) {
    box(c, 'tRed', W, COUNTER_Y - 0.05, 0.03, 0, (COUNTER_Y - 0.05) / 2, 0.01);
    ornBox(c, W, 0.22, 0.035, 0, COUNTER_Y - 0.2, 0.012);
  } else {
    for (let i = 0; i < 7; i++) box(c, woodA, 0.05, COUNTER_Y, 0.03, -W / 2 + 0.2 + i * 0.43, COUNTER_Y / 2, 0.01);
  }
  // Interior: chão escuro e duas prateleiras no fundo.
  box(c, 'inside', W - 0.16, 0.04, D - 0.16, 0, 0.02, -D / 2);
  for (const y of [1.42, 1.82]) box(c, 'shelf', W - 0.2, 0.04, 0.38, 0, y, -D + 0.27);
  // Balcão.
  box(c, red ? 'w_tallinnRedA' : woodA, W + 0.2, 0.1, 0.6, 0, COUNTER_Y + 0.05, 0.18);
  if (cfg.big) stallBig(c, cfg.big);
  // Toldo basculante (tampa de madeira escorada para cima).
  if (cfg.shutter) {
    const len = 0.85;
    const a = 0.55;
    box(c, woodA, W - 0.3, 0.04, len, 0, WIN_TOP + Math.sin(a) * len * 0.5, 0.04 + Math.cos(a) * len * 0.5, 0, 0, -a);
    for (const sx of [-1, 1]) box(c, 'w_dark', 0.03, 0.03, 0.62, sx * (W / 2 - 0.3), WIN_TOP + 0.18, 0.3, 0, 0, -1.1);
  }
  // Telhado grosso de neve (como nas fotos: as barracas ficam brancas por cima).
  const s = new THREE.Shape();
  s.moveTo(-D / 2 - 0.45, 0);
  s.lineTo(-D / 2 - 0.45, 0.18);
  s.lineTo(0, 1.25);
  s.lineTo(D / 2 + 0.45, 0.18);
  s.lineTo(D / 2 + 0.45, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W + 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  g.translate(0, 0, -(W + 0.5) / 2);
  c.add('snow', g, at(0, H, -D / 2, Math.PI / 2));
  // Testeira (beira do telhado) e faixa da placa.
  if (red) {
    ornBox(c, W + 0.6, 0.16, 0.06, 0, H + 0.03, 0.47);
    box(c, 'tRed', 2.5, 0.72, 0.05, 0, 3.02, 0.47, 0, 0, -0.15);
  } else {
    box(c, 'w_dark', W + 0.6, 0.14, 0.08, 0, H + 0.03, 0.47);
    box(c, 'w_dark', 2.5, 0.72, 0.05, 0, 3.02, 0.47, 0, 0, -0.15);
  }
  // Guirlanda sobre o vão.
  for (let i = 0; i < 11; i++) {
    const x = -W / 2 + 0.25 + i * 0.25;
    c.add('pine', new THREE.IcosahedronGeometry(0.13, 0), at(x, WIN_TOP - 0.02 - 0.06 * Math.sin((i / 10) * Math.PI), 0.08));
    if (cfg.garland !== 'green' && i % 2) {
      const key = cfg.garland === 'brazil' ? (i % 4 === 1 ? 'green' : 'straw') : i % 4 === 1 ? 'santaRed' : 'gold';
      c.add(key, new THREE.IcosahedronGeometry(0.06, 1), at(x, WIN_TOP - 0.13 - 0.06 * Math.sin((i / 10) * Math.PI), 0.14));
    }
  }
  // Topo: estrela iluminada ou pinheirinho na cumeeira.
  if (cfg.top === 'star') c.add('lamp', starGeometry(0.3), at(0, H + 1.65, -D / 2 + 0.3));
  if (cfg.top === 'pine') {
    c.add('pine', new THREE.ConeGeometry(0.28, 0.75, 8), at(0, H + 1.65, -D / 2 + 0.3));
    c.add('snow', new THREE.ConeGeometry(0.14, 0.22, 8), at(0, H + 1.93, -D / 2 + 0.3));
  }
  // Luzinhas quentes na beira do telhado.
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push([-W / 2 - 0.2 + ((W + 0.4) * i) / 10, H - 0.08 - 0.1 * Math.sin((i / 10) * Math.PI * 4) ** 2, 0.5]);
  bulbs(c, pts, [0xffd27a, 0xfff0c4]);
  stallFront(c, cfg.front);
}

// Placas: todas num atlas de canvas (uma textura e um desenho só).
function signsAtlas(list) {
  const CW = 512;
  const CH = 160;
  const cols = 2;
  const rows = Math.ceil(list.length / cols);
  const cv = document.createElement('canvas');
  cv.width = CW * cols;
  cv.height = THREE.MathUtils.ceilPowerOfTwo(CH * rows);
  const g = cv.getContext('2d');
  const cells = list.map((it, i) => {
    const x = (i % cols) * CW;
    const y = Math.floor(i / cols) * CH;
    g.fillStyle = it.red ? '#fff6ea' : '#7a2a1d';
    g.beginPath();
    g.roundRect(x + 6, y + 6, CW - 12, CH - 12, 26);
    g.fill();
    g.strokeStyle = it.red ? '#b3202c' : '#f2c14e';
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = it.red ? '#b3202c' : '#fff6e6';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 64;
    do {
      g.font = `800 ${size}px system-ui, sans-serif`;
      size -= 4;
    } while (g.measureText(it.sign).width > CW - 60 && size > 22);
    g.fillText(it.sign, x + CW / 2, y + 66);
    g.font = '600 28px system-ui, sans-serif';
    g.globalAlpha = 0.85;
    g.fillText(it.signSub ?? '', x + CW / 2, y + 120);
    g.globalAlpha = 1;
    return { u0: x / cv.width, v0: 1 - (y + CH) / cv.height, u1: (x + CW) / cv.width, v1: 1 - y / cv.height };
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, cells };
}

/**
 * Barracas do mercado, todas numa malha só por material.
 * layout: [{ id, x, z, ry }] (posições do square.js); configs: STALLS
 * (stallsConfig.js); texts: content.square.stalls (placa e subtítulo).
 * Retorna { group, matrices: { id: Matrix4 } } para o interior e os atendentes.
 */
export function createStalls(layout, configs, texts) {
  const c = marketCollector();
  const matrices = {};
  for (const st of layout) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(st.x, 0, st.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, st.ry, 0)), new THREE.Vector3(1, 1, 1));
    matrices[st.id] = m;
    c.base = m;
    stallInto(c, configs[st.id]);
  }
  c.base = null;
  const group = c.build();
  // Placas (estoniano grande, inglês menor) num desenho só.
  const list = layout.map((st) => ({ ...texts[st.id], red: configs[st.id].wood === 'tallinnRed', m: matrices[st.id] }));
  const { tex, cells } = signsAtlas(list);
  const geos = list.map((it, i) => {
    const pg = new THREE.PlaneGeometry(2.3, 0.72);
    const uv = pg.attributes.uv;
    const cl = cells[i];
    for (let k = 0; k < uv.count; k++) uv.setXY(k, cl.u0 + uv.getX(k) * (cl.u1 - cl.u0), cl.v0 + uv.getY(k) * (cl.v1 - cl.v0));
    pg.applyMatrix4(at(0, 3.02, 0.5, 0, 0, -0.15));
    pg.applyMatrix4(it.m);
    return pg;
  });
  group.add(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ map: tex, transparent: true })));
  return { group, matrices };
}

// ---------- palco iluminado (tenda branca) ----------

export function createStage() {
  const c = marketCollector();
  box(c, 'plankDark', 6, 0.6, 3.6, 0, 0.3, 0);
  for (const x of [-2.9, 2.9]) for (const z of [-1.7, 1.7]) box(c, 'white', 0.14, 3.6, 0.14, x, 2.1, z);
  const s = new THREE.Shape();
  s.moveTo(-3.3, 0);
  s.quadraticCurveTo(0, 2.2, 3.3, 0);
  s.lineTo(3.3, 0.15);
  s.quadraticCurveTo(0, 2.4, -3.3, 0.15);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -2);
  c.add('lamp', g, at(0, 3.85, 0));
  box(c, 'glassDark', 5.8, 3.2, 0.1, 0, 2.2, -1.75); // fundo do palco
  const pts = [];
  for (let i = 0; i <= 16; i++) pts.push([-2.9 + (5.8 * i) / 16, 3.75, 1.75]);
  bulbs(c, pts, [0x7db8ff, 0xffffff, 0xb48cff]);
  return c.build();
}

// ---------- varais de luz (do topo da árvore até as barracas) ----------

export function createFestoons(from, ends, { sag = 1.2, per = 26 } = {}) {
  const c = marketCollector();
  const wire = [];
  const pts = [];
  for (const e of ends) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...e);
    let prev = null;
    for (let i = 0; i <= per; i++) {
      const t = i / per;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(Math.PI * t) * sag;
      if (prev) wire.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
      if (i > 0 && i < per) pts.push([p.x, p.y - 0.06, p.z]);
      prev = p;
    }
  }
  bulbs(c, pts, [0xffd58a, 0xfff1c9, 0xffc46b]);
  const group = c.build();
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3a3226 })));
  return group;
}

// ---------- público passeando ----------

const COATS = [0x8e2b2b, 0x2d3e63, 0x3c5a45, 0x6b4f3a, 0xb7472a, 0x2a2a2e, 0x7a6a8a, 0xc9a227, 0x4a6b8a, 0x9c3d54];
const HATS = [0xd9473f, 0xf2efe6, 0x2a3a5a, 0x4c7a5a, 0xe0b23a, 0x8a8a8a];

/**
 * Pessoas simples (casaco, cabeça, gorro) em três malhas instanciadas.
 * paths: função (i) -> { at(t) -> [x, z, heading], speed } para cada pessoa.
 */
export function createCrowd(count, pathFor) {
  const bodyGeo = new THREE.CapsuleGeometry(0.26, 0.75, 4, 10);
  bodyGeo.translate(0, 0.75, 0);
  const headGeo = new THREE.SphereGeometry(0.19, 12, 10);
  headGeo.translate(0, 1.45, 0);
  const hatGeo = new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  hatGeo.translate(0, 1.5, 0);
  const mk = (geo, color) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }), count);
    m.frustumCulled = false;
    return m;
  };
  const bodies = mk(bodyGeo, 0xffffff);
  const heads = mk(headGeo, 0xf0c8a8);
  const hats = mk(hatGeo, 0xffffff);
  const col = new THREE.Color();
  const people = [];
  for (let i = 0; i < count; i++) {
    bodies.setColorAt(i, col.setHex(COATS[i % COATS.length]));
    hats.setColorAt(i, col.setHex(HATS[(i * 3) % HATS.length]));
    people.push({ path: pathFor(i), t: Math.random() * 100, s: 0.85 + Math.random() * 0.3 });
  }
  const group = new THREE.Group();
  group.add(bodies, heads, hats);
  const d = new THREE.Object3D();
  return {
    group,
    update(dt, t) {
      people.forEach((p, i) => {
        p.t += dt * p.path.speed;
        const [x, z, hd, moving] = p.path.at(p.t);
        d.position.set(x, moving ? Math.abs(Math.sin(p.t * 9)) * 0.05 : 0, z);
        d.rotation.set(0, hd, moving ? Math.sin(p.t * 9) * 0.04 : 0);
        d.scale.setScalar(p.s);
        d.updateMatrix();
        bodies.setMatrixAt(i, d.matrix);
        heads.setMatrixAt(i, d.matrix);
        hats.setMatrixAt(i, d.matrix);
      });
      bodies.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      hats.instanceMatrix.needsUpdate = true;
    },
  };
}
