import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Casas da praça da Prefeitura de Tallinn (Raekoja plats), recriadas a partir
// da foto de referência: fachadas altas e coloridas, empenas (pontuda, com
// ombros curvos), telhados de telha vermelha, janelas de moldura branca com
// cruzeta, portas verdes, toldos, lampiões e neve nos telhados.
// Todas as peças do mesmo material viram uma malha só (poucas chamadas de desenho).

const MATS = {
  white: () => new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.7 }),
  glass: () => new THREE.MeshStandardMaterial({ color: 0x3a2a1a, emissive: 0xffbf66, emissiveIntensity: 0.85, roughness: 0.3 }),
  glassDark: () => new THREE.MeshStandardMaterial({ color: 0x24304a, emissive: 0x2a3550, emissiveIntensity: 0.3, roughness: 0.25 }),
  roof: () => new THREE.MeshStandardMaterial({ color: 0xb4452c, roughness: 0.75 }),
  roofDark: () => new THREE.MeshStandardMaterial({ color: 0x8e3220, roughness: 0.8 }),
  snowRoof: () => new THREE.MeshStandardMaterial({ color: 0xeef3fb, roughness: 0.95 }),
  snow: () => new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 }),
  green: () => new THREE.MeshStandardMaterial({ color: 0x2f7a62, roughness: 0.55 }),
  door: () => new THREE.MeshStandardMaterial({ color: 0x3f8a6c, roughness: 0.5 }),
  wood: () => new THREE.MeshStandardMaterial({ color: 0x6b4630, roughness: 0.7 }),
  awningRed: () => new THREE.MeshStandardMaterial({ color: 0xa3222e, roughness: 0.6 }),
  awningGreen: () => new THREE.MeshStandardMaterial({ color: 0x23705b, roughness: 0.6 }),
  lamp: () => new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0xffd27a, emissiveIntensity: 1.4 }),
  iron: () => new THREE.MeshStandardMaterial({ color: 0x2b2b2e, roughness: 0.5, metalness: 0.4 }),
  gold: () => new THREE.MeshStandardMaterial({ color: 0xe8b84a, roughness: 0.35, metalness: 0.6 }),
  chimney: () => new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.8 }),
};

// Coletor: geometrias por material, juntadas no fim.
export function collector(extra = {}, opts = {}) {
  // extra: { chave: () => material } para materiais além dos de MATS.
  // opts.uvKeys: materiais com textura (essas peças mantêm as coordenadas de textura).
  const uvKeys = new Set(opts.uvKeys ?? []);
  const bins = new Map();
  const wall = new Map(); // materiais de fachada por cor
  const api = {
    base: null, // matriz extra (posição/rotação do grupo de casas ou da barraca)
    winter: false, // telhados cobertos de neve
    add(key, geo, matrix) {
      if (api.winter && (key === 'roof' || key === 'roofDark')) key = 'snowRoof';
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (matrix) g.applyMatrix4(matrix);
      if (api.base) g.applyMatrix4(api.base);
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && !(n === 'uv' && uvKeys.has(key))) g.deleteAttribute(n);
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(g);
    },
    wallKey(color) {
      const k = `wall-${color}`;
      if (!wall.has(k)) wall.set(k, color);
      return k;
    },
    build() {
      const group = new THREE.Group();
      for (const [key, geos] of bins) {
        const material = key.startsWith('wall-')
          ? new THREE.MeshStandardMaterial({ color: wall.get(key), roughness: 0.85 })
          : (extra[key] ?? MATS[key])();
        const merged = mergeGeometries(geos);
        merged.computeVertexNormals();
        group.add(new THREE.Mesh(merged, material));
      }
      return group;
    },
  };
  return api;
}

const M = new THREE.Matrix4();
export const at = (x, y, z, ry = 0, rz = 0, rx = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

export function box(c, key, w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) {
  c.add(key, new THREE.BoxGeometry(w, h, d), at(x, y, z, ry, rz, rx));
}

// Janela com moldura branca, vidro aceso e cruzeta.
export function windowAt(c, x, y, z, w = 0.62, h = 0.95, lit = true) {
  box(c, 'white', w + 0.14, h + 0.14, 0.06, x, y, z);
  box(c, lit ? 'glass' : 'glassDark', w, h, 0.05, x, y, z + 0.02);
  box(c, 'white', 0.05, h, 0.05, x, y, z + 0.05);
  box(c, 'white', w, 0.05, 0.05, x, y + h * 0.15, z + 0.05);
  box(c, 'white', w + 0.24, 0.08, 0.14, x, y - h / 2 - 0.1, z + 0.04); // peitoril
}

// Grade de janelas numa fachada.
function windowGrid(c, cx, z, w, cols, rows, y0, dy, opts = {}) {
  const gap = w / cols;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < cols; i++) {
      const x = cx - w / 2 + gap * (i + 0.5);
      const lit = ((i * 7 + r * 3 + (opts.seed ?? 0)) % 5) !== 0; // algumas apagadas
      windowAt(c, x, y0 + r * dy, z, opts.ww ?? 0.6, opts.wh ?? 0.95, lit);
    }
  }
}

function door(c, x, z, w = 0.9, h = 1.7, awning) {
  box(c, 'white', w + 0.2, h + 0.15, 0.06, x, h / 2 + 0.05, z);
  box(c, 'door', w, h, 0.06, x, h / 2, z + 0.03);
  box(c, 'gold', 0.06, 0.06, 0.08, x + w * 0.3, h * 0.5, z + 0.07);
  if (awning) {
    box(c, awning, w + 0.7, 0.08, 0.7, x, h + 0.35, z + 0.32, 0, 0, 0.35);
    box(c, awning, w + 0.7, 0.22, 0.04, x, h + 0.2, z + 0.65);
  }
}

function lantern(c, x, y, z) {
  box(c, 'iron', 0.05, 0.05, 0.4, x, y + 0.1, z + 0.2);
  c.add('lamp', new THREE.CylinderGeometry(0.09, 0.07, 0.24, 6), at(x, y - 0.05, z + 0.4));
  c.add('iron', new THREE.ConeGeometry(0.13, 0.12, 6), at(x, y + 0.13, z + 0.4));
}

function chimney(c, x, y, z) {
  box(c, 'chimney', 0.45, 1.0, 0.45, x, y, z);
  box(c, 'snow', 0.52, 0.1, 0.52, x, y + 0.53, z);
}

// Telhado de duas águas com a cumeeira ao longo da largura (x).
function pitchedRoof(c, cx, y, z, w, d, h, key = 'roof') {
  const s = new THREE.Shape();
  s.moveTo(-d / 2 - 0.15, 0);
  s.lineTo(0, h);
  s.lineTo(d / 2 + 0.15, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.2, bevelEnabled: false });
  g.translate(0, 0, -(w + 0.2) / 2);
  c.add(key, g, at(cx, y, z, Math.PI / 2));
  // Neve: faixa na cumeeira e um pouco nas águas.
  const slope = Math.atan2(h, d / 2 + 0.15);
  const len = Math.hypot(h, d / 2 + 0.15);
  for (const side of [-1, 1]) {
    c.add('snow', new THREE.BoxGeometry(w + 0.25, 0.08, len * 0.45), at(cx, y + h * 0.78, z + side * (d / 2 + 0.15) * 0.22, 0, 0, side * slope));
  }
}

// Empena (frontão) na frente, extrudada para trás: a frente na cor da parede,
// as águas em telha. shape(points) em coordenadas locais (x, y), base em y = 0.
function gable(c, cx, y, z, d, points, wallKey) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (const p of points.slice(1)) s.lineTo(p[0], p[1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 });
  // Grupo 0 = frente/trás (parede), grupo 1 = laterais (telhado).
  const front = g.clone();
  front.clearGroups();
  const idxFront = [];
  const idxSide = [];
  const idx = g.index ? g.index.array : null;
  const count = idx ? idx.length : g.attributes.position.count;
  for (const grp of g.groups) {
    for (let i = grp.start; i < grp.start + grp.count; i++) (grp.materialIndex === 0 ? idxFront : idxSide).push(idx ? idx[i] : i);
  }
  void count;
  const make = (list) => {
    const out = g.clone();
    out.setIndex(list);
    return out;
  };
  const m = at(cx, y, z - d);
  c.add(wallKey, make(idxFront), m);
  c.add('roof', make(idxSide), m);
}

// ---------- as cinco casas da foto ----------

const D = 3; // profundidade das casas

function housePink(c, cx, z) {
  const w = 3.4;
  const h = 6.2;
  const wall = c.wallKey(0xf2c4b0);
  box(c, wall, w, h, D, cx, h / 2, z - D / 2);
  box(c, 'white', w + 0.1, 0.22, 0.2, cx, h - 0.1, z + 0.05); // cornija
  box(c, 'white', 0.18, h, 0.12, cx - w / 2 + 0.09, h / 2, z + 0.03); // cunhais
  box(c, 'white', 0.18, h, 0.12, cx + w / 2 - 0.09, h / 2, z + 0.03);
  windowGrid(c, cx, z + 0.03, w - 0.6, 3, 2, 3.0, 1.55, { seed: 1 });
  windowAt(c, cx + 0.95, 1.4, z + 0.03, 0.8, 1.2, true); // vitrine
  door(c, cx - 0.7, z + 0.02, 0.8, 1.7);
  pitchedRoof(c, cx, h, z - D / 2, w, D, 1.6);
  // Água-furtada.
  box(c, 'roof', 0.9, 0.9, 0.9, cx - 0.6, h + 0.6, z - 0.4);
  windowAt(c, cx - 0.6, h + 0.55, z + 0.06, 0.35, 0.45, true);
  lantern(c, cx + 1.4, 2.4, z);
}

function houseYellow(c, cx, z) {
  const w = 5.2;
  const h = 6.8;
  const wall = c.wallKey(0xf3d36b);
  box(c, wall, w, h, D, cx, h / 2, z - D / 2);
  for (const y of [2.45, 4.5, h - 0.15]) box(c, 'green', w + 0.15, 0.16, 0.22, cx, y, z + 0.06); // cornijas verdes
  box(c, 'white', w + 0.3, 0.5, 0.3, cx, h + 0.25, z + 0.02); // platibanda
  // Frontão central com brasão.
  box(c, wall, 2.4, 0.9, 0.3, cx, h + 0.9, z - 0.05);
  box(c, 'green', 2.6, 0.12, 0.34, cx, h + 1.38, z - 0.03);
  c.add('glassDark', new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20).rotateX(Math.PI / 2), at(cx, h + 0.9, z + 0.13));
  c.add('gold', new THREE.TorusGeometry(0.3, 0.04, 6, 20), at(cx, h + 0.9, z + 0.14));
  box(c, 'white', 0.05, 1.2, 0.05, cx - 0.9, h + 1.9, z - 0.05); // mastro
  windowGrid(c, cx, z + 0.03, w - 0.5, 5, 2, 3.3, 1.65, { seed: 2, ww: 0.58 });
  door(c, cx - 1.2, z + 0.02, 1.0, 1.8, 'awningGreen');
  door(c, cx + 1.4, z + 0.02, 0.9, 1.7);
  windowAt(c, cx + 0.2, 1.25, z + 0.03, 0.7, 1.1, true);
  pitchedRoof(c, cx, h + 0.5, z - D / 2, w, D, 1.4, 'roofDark');
  chimney(c, cx + 1.8, h + 1.6, z - 1.8);
}

function houseOrange(c, cx, z) {
  const w = 3.0;
  const h = 6.4;
  const wall = c.wallKey(0xe0663f);
  box(c, wall, w, h, D, cx, h / 2, z - D / 2);
  // Empena com ombros curvos (volutas) e ponta.
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, 0.25]];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 0.5;
    pts.push([w / 2 - 0.5 + 0.5 * Math.cos(a), 0.25 + 0.6 * Math.sin(a)]);
  }
  pts.push([0.35, 2.6], [0, 2.9], [-0.35, 2.6]);
  for (let i = 6; i >= 0; i--) {
    const a = (i / 6) * Math.PI * 0.5;
    pts.push([-w / 2 + 0.5 - 0.5 * Math.cos(a), 0.25 + 0.6 * Math.sin(a)]);
  }
  pts.push([-w / 2, 0.25]);
  gable(c, cx, h, z, D, pts, wall);
  box(c, 'white', w + 0.1, 0.18, 0.18, cx, h, z + 0.05);
  windowGrid(c, cx, z + 0.03, w - 0.6, 3, 3, 2.6, 1.3, { seed: 3, ww: 0.55, wh: 0.85 });
  windowAt(c, cx, h + 1.4, z + 0.03, 0.4, 0.5, true); // janelinha redonda na empena
  door(c, cx - 0.5, z + 0.02, 0.9, 1.6, 'awningRed');
  lantern(c, cx + 1.1, 2.3, z);
}

function houseMint(c, cx, z) {
  const w = 3.6;
  const h = 6.2;
  const wall = c.wallKey(0xa6d4c8);
  box(c, wall, w, h, D, cx, h / 2, z - D / 2);
  // Empena alta e pontuda com pináculo.
  gable(c, cx, h, z, D, [[-w / 2, 0], [w / 2, 0], [0, 3.4]], wall);
  box(c, 'white', w + 0.1, 0.16, 0.18, cx, h, z + 0.05);
  box(c, 'white', 0.25, 0.7, 0.25, cx, h + 3.6, z - 0.2);
  c.add('white', new THREE.ConeGeometry(0.22, 0.6, 6), at(cx, h + 4.25, z - 0.2));
  // Neve nas duas águas da empena.
  const ang = Math.atan2(3.4, w / 2);
  const len = Math.hypot(3.4, w / 2);
  box(c, 'snow', len, 0.1, D + 0.1, cx - w / 4, h + 1.72, z - D / 2, 0, ang);
  box(c, 'snow', len, 0.1, D + 0.1, cx + w / 4, h + 1.72, z - D / 2, 0, -ang);
  windowGrid(c, cx, z + 0.03, w - 0.6, 3, 2, 3.0, 1.6, { seed: 4 });
  windowAt(c, cx - 0.4, h + 1.0, z + 0.03, 0.5, 0.7, true);
  windowAt(c, cx + 0.4, h + 1.0, z + 0.03, 0.5, 0.7, true);
  c.add('white', new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), at(cx, h + 2.15, z + 0.04));
  door(c, cx - 0.8, z + 0.02, 0.9, 1.75, 'awningGreen');
  windowAt(c, cx + 0.8, 1.3, z + 0.03, 0.7, 1.1, true);
  lantern(c, cx - 1.5, 2.4, z);
}

function houseCream(c, cx, z) {
  const w = 5.2;
  const h = 6.0;
  const wall = c.wallKey(0xeee2c8);
  box(c, wall, w, h, D, cx, h / 2, z - D / 2);
  box(c, 'white', w + 0.15, 0.22, 0.22, cx, h - 0.1, z + 0.06);
  box(c, 'white', w + 0.1, 0.12, 0.16, cx, 2.35, z + 0.05);
  windowGrid(c, cx, z + 0.03, w - 0.5, 5, 2, 3.0, 1.55, { seed: 5, ww: 0.55 });
  // Telhado mansarda vermelho com água-furtadas.
  const s = new THREE.Shape();
  s.moveTo(-D / 2 - 0.1, 0);
  s.lineTo(-D / 2 + 0.3, 1.2);
  s.lineTo(-0.3, 1.9);
  s.lineTo(0.3, 1.9);
  s.lineTo(D / 2 - 0.3, 1.2);
  s.lineTo(D / 2 + 0.1, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.2, bevelEnabled: false });
  g.translate(0, 0, -(w + 0.2) / 2);
  c.add('roof', g, at(cx, h, z - D / 2, Math.PI / 2));
  box(c, 'snow', w + 0.25, 0.08, 0.8, cx, h + 1.93, z - D / 2);
  for (const dx of [-1.6, 0, 1.6]) {
    box(c, wall, 0.75, 0.85, 0.6, cx + dx, h + 0.75, z - 0.1);
    box(c, 'roof', 0.9, 0.12, 0.75, cx + dx, h + 1.22, z - 0.1);
    windowAt(c, cx + dx, h + 0.7, z + 0.22, 0.38, 0.5, true);
  }
  chimney(c, cx - 2.0, h + 2.1, z - 1.6);
  for (const dx of [-1.5, 1.5]) door(c, cx + dx, z + 0.02, 0.9, 1.7);
  box(c, 'awningRed', 2.2, 0.08, 0.7, cx, 2.0, z + 0.32, 0, 0, 0.35);
  windowAt(c, cx, 1.25, z + 0.03, 1.4, 1.1, true);
}

const ORDER = [housePink, houseYellow, houseOrange, houseMint, houseCream];
const WIDTHS = [3.4, 5.2, 3.0, 3.6, 5.2];

/**
 * Fileira de casas da praça, centrada em x = 0, fachadas olhando para +z.
 * repeat: quantas vezes repetir a sequência (variando a ordem).
 */
export function createOldTownRow({ z = 0, repeat = 1 } = {}) {
  const c = collector();
  const seq = [];
  for (let r = 0; r < repeat; r++) for (let i = 0; i < ORDER.length; i++) seq.push((i + r * 2) % ORDER.length);
  const total = seq.reduce((s, i) => s + WIDTHS[i] + 0.05, 0);
  let x = -total / 2;
  for (const i of seq) {
    const w = WIDTHS[i];
    ORDER[i](c, x + w / 2, z);
    x += w + 0.05;
  }
  return c.build();
}

// Torre da igreja de Santo Olavo (pontuda e verde), para o fundo.
export function createOlafSpire() {
  const c = collector();
  const wall = c.wallKey(0xd9cdb6);
  box(c, wall, 2.6, 12, 2.6, 0, 6, 0);
  box(c, 'white', 2.8, 0.3, 2.8, 0, 12, 0);
  c.add('green', new THREE.CylinderGeometry(0.9, 1.4, 2.2, 8), at(0, 13.2, 0));
  c.add('green', new THREE.ConeGeometry(0.9, 9, 8), at(0, 18.8, 0));
  c.add('snow', new THREE.ConeGeometry(0.42, 2.2, 8), at(0, 21.8, 0));
  for (let i = 0; i < 4; i++) windowAt(c, Math.sin((i * Math.PI) / 2) * 0, 8 + (i % 2) * 2, 1.32, 0.4, 1.2, i % 2 === 0);
  return c.build();
}

/**
 * Várias fileiras de casas numa malha só por material.
 * rows: [{ x, z, ry, repeat, shift }] (cada fileira centrada no seu ponto,
 * fachadas olhando para +z antes da rotação ry). winter: telhados nevados.
 */
export function createOldTown(rows, { winter = true } = {}) {
  const c = collector();
  c.winter = winter;
  for (const r of rows) {
    c.base = new THREE.Matrix4().compose(new THREE.Vector3(r.x, 0, r.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r.ry ?? 0, 0)), new THREE.Vector3(1, 1, 1));
    const seq = [];
    for (let k = 0; k < (r.repeat ?? 1); k++) for (let i = 0; i < ORDER.length; i++) seq.push((i + k * 2 + (r.shift ?? 0)) % ORDER.length);
    const total = seq.reduce((s, i) => s + WIDTHS[i] + 0.05, 0);
    let x = -total / 2;
    for (const i of seq) {
      ORDER[i](c, x + WIDTHS[i] / 2, 0);
      x += WIDTHS[i] + 0.05;
    }
  }
  c.base = null;
  return c.build();
}
