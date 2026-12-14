import * as THREE from 'three';
import { createHeartGeometry } from './props.js';
import danielFaceUrl from '../assets/faces/daniel.webp';
import martaFaceUrl from '../assets/faces/marta.webp';

// Daniel e Marta: avatares 3D no estilo de avatar de app (cartoon polido),
// feitos do zero em código. Traços em ref/avatars/REFERENCIA.md.
// Olham para +z, pés em y = 0. Daniel tem ~1,95 de altura; Marta ~1,75.
// Materiais PBR (MeshStandardMaterial) usam a luz ambiente do palco
// (scene.environment) para o brilho suave da pele, dos olhos e dos tecidos.

export const DANIEL = {
  name: 'daniel',
  style: 'daniel',
  scale: 1,
  skin: 0xedab8b, // tirada da bochecha do avatar
  faceTexture: danielFaceUrl, // rosto do avatar do Snapchat (pedido do Daniel)
  lips: 0xa65a50,
  hair: 0x2a1c15,
  beard: 0x2a1c15,
  brows: 0x271a13,
  iris: 0x6b4426, // castanho
  coat: 0x1f2f5c, // azul-marinho
  coatDetail: 0xe9dcc0,
  scarf: 0xf1e4c6, // creme
  gloves: 0x4a4f58,
  beanie: 0x8b9099, // cinza
  pants: 0xb4b8bf, // cinza-claro
  shoes: 0xf4f4f4, // tênis branco
  soles: 0xd9d9d9,
  // Rosto oval e mais comprido, mandíbula marcada.
  head: { size: [0.152, 0.2, 0.172], jaw: 0.27, chin: 0.07, cheek: 0.05, flatFace: true },
  eyeR: 0.031,
  body: {
    shoulderX: 0.215,
    shoulderY: 1.41,
    hipX: 0.088,
    hipY: 0.92,
    thigh: 0.42,
    shin: 0.42,
    upperArm: 0.29,
    forearm: 0.27,
    headY: 1.7,
    // Perfil do casaco (raio, altura), da barra até o pescoço.
    coat: [
      [0.245, 0.68], [0.24, 0.78], [0.222, 0.92], [0.205, 1.06], [0.212, 1.2],
      [0.222, 1.32], [0.205, 1.4], [0.14, 1.46], [0.07, 1.48], [0.0, 1.485],
    ],
    coatDepth: 0.7,
    buttons: [0.82, 0.95, 1.08, 1.21],
  },
};

export const MARTA = {
  name: 'marta',
  style: 'marta',
  scale: 0.9,
  skin: 0xfdcbb4, // tirada da bochecha do avatar
  faceTexture: martaFaceUrl, // rosto do avatar do Snapchat, de óculos escuros
  lips: 0xd8807c,
  hair: 0xd9b26a, // loiro mel
  hairLight: 0xe9cc8c,
  brows: 0xa9845c,
  iris: 0x6f93b3, // azul-acinzentado
  coat: 0xc8283c, // vermelho
  coatDetail: 0xf2c14e,
  scarf: 0xf2c14e, // amarelo
  gloves: 0xf2c14e,
  beanie: 0xf5ecd9, // creme, com pompom
  pants: 0x2f3a5e,
  shoes: 0x6b4630,
  soles: 0x3d281b,
  // Rosto mais redondo, bochechas cheias.
  head: { size: [0.153, 0.188, 0.17], jaw: 0.18, chin: 0.03, cheek: 0.09, flatFace: true },
  eyeR: 0.033,
  body: {
    shoulderX: 0.195,
    shoulderY: 1.41,
    hipX: 0.085,
    hipY: 0.93,
    thigh: 0.42,
    shin: 0.42,
    upperArm: 0.28,
    forearm: 0.26,
    headY: 1.69,
    coat: [
      [0.255, 0.7], [0.235, 0.82], [0.2, 0.96], [0.172, 1.07], [0.185, 1.18],
      [0.2, 1.29], [0.19, 1.38], [0.13, 1.45], [0.065, 1.47], [0.0, 1.475],
    ],
    coatDepth: 0.72,
    buttons: [1.17, 1.27],
    belt: 1.07,
  },
};

// ---------- utilitários ----------

const ss = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));

// Textura de tricô (nervuras verticais) usada como relevo no gorro e no cachecol.
let knitTexture = null;
function getKnitTexture() {
  if (knitTexture) return knitTexture;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 16;
  const g = c.getContext('2d');
  for (let x = 0; x < 64; x++) {
    const v = 128 + 110 * Math.sin((x / 64) * Math.PI * 2 * 4);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, 0, 1, 16);
  }
  knitTexture = new THREE.CanvasTexture(c);
  knitTexture.wrapS = knitTexture.wrapT = THREE.RepeatWrapping;
  knitTexture.repeat.set(9, 1);
  return knitTexture;
}

// ---------- materiais e geometrias compartilhados ----------

const ROUGH = { skin: 0.55, fabric: 0.85, hair: 0.45, glossy: 0.08, shoe: 0.5 };

const matCache = new Map();
function mat(color, opts = {}) {
  const rough = opts.rough ?? ROUGH.fabric;
  const key = `${color}-${rough}-${opts.side || 0}-${opts.glow ?? ''}-${opts.vc ? 1 : 0}-${opts.knit ? 1 : 0}`;
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({
      color: opts.vc ? 0xffffff : color,
      roughness: rough,
      metalness: 0,
      side: opts.side || THREE.FrontSide,
      vertexColors: !!opts.vc,
      // Pele sem brilho próprio: assim casa com a borda das cascas de cabelo e barba.
      emissive: new THREE.Color(opts.vc ? 0x000000 : color).multiplyScalar(opts.glow ?? (rough === ROUGH.skin ? 0 : 0.05)),
    });
    if (opts.knit) {
      m.bumpMap = getKnitTexture();
      m.bumpScale = 1.2;
    }
    m.userData.shared = true; // disposeGroup não libera
    matCache.set(key, m);
  }
  return matCache.get(key);
}
const shared = (g) => {
  g.userData.shared = true;
  return g;
};
const geoCache = new Map();
const geo = (key, make) => {
  if (!geoCache.has(key)) geoCache.set(key, shared(make()));
  return geoCache.get(key);
};

function mesh(g, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(g, mat(color, opts));
  m.position.set(x, y, z);
  return m;
}

function limb(radius, length, color, opts) {
  return mesh(geo(`cap-${radius}-${length}`, () => new THREE.CapsuleGeometry(radius, length, 8, 20)), color, 0, 0, 0, opts);
}

// Tubo suave passando por pontos (sobrancelhas, lábios, mechas, cílios).
function tube(points, radius, color, opts) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(shared(new THREE.TubeGeometry(curve, 28, radius, 10, false)), mat(color, opts));
}

// ---------- cabeça: esfera esculpida ----------

// Deforma um ponto da esfera unitária: mandíbula, queixo, maçãs do rosto,
// cavidade dos olhos, arco das sobrancelhas e rosto levemente achatado.
function deformUnit(v, h) {
  const ox = v.x;
  const oy = v.y;
  const oz = v.z;
  if (oy < 0) {
    const t = -oy;
    v.x *= 1 - h.jaw * t ** 1.6;
    v.z *= 1 - 0.12 * t;
    if (oz > 0) v.y -= h.chin * t * oz;
  }
  if (oz > 0) {
    const k = h.cheek * gauss(oy + 0.14, 0.16) * oz;
    v.x *= 1 + k;
    v.z *= 1 + k * 0.4;
    if (!h.flatFace) for (const ex of [-0.37, 0.37]) v.z -= 0.03 * gauss(Math.hypot(ox - ex, oy - 0.08), 0.11) * oz;
    v.z += 0.02 * gauss(oy - 0.27, 0.06) * gauss(Math.abs(ox) - 0.35, 0.22) * oz;
  }
  if (v.z > 0.55) v.z = 0.55 + (v.z - 0.55) * 0.72;
  if (v.z < 0 && v.y > -0.25) v.z *= 1.06; // nuca arredondada
  return v;
}

function headGeometry(spec, key, make, grow = 1) {
  return geo(`${spec.name}-${key}`, () => {
    const g = make();
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    const [sx, sy, sz] = spec.head.size;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      deformUnit(v, spec.head);
      p.setXYZ(i, v.x * sx * grow, v.y * sy * grow, v.z * sz * grow);
    }
    g.computeVertexNormals();
    return g;
  });
}

// Casca sobre a cabeça (cabelo, barba) com cor por vértice: a densidade vai de 0
// (cor da pele) a 1 (cor do pelo), então as bordas se fundem na pele.
// Triângulos sem pelo nenhum são descartados.
function shellGeometry(spec, key, make, grow, density, colorA, colorB, pickB) {
  return geo(`${spec.name}-${key}`, () => {
    const g = make();
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    const [sx, sy, sz] = spec.head.size;
    const a = new THREE.Color(colorA);
    const b = new THREE.Color(colorB);
    const c = new THREE.Color();
    const targets = pickB ? Object.fromEntries(Object.entries(pickB.colors).map(([k, v]) => [k, new THREE.Color(v)])) : null;
    const dens = new Float32Array(p.count);
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      dens[i] = density(v.x, v.y, v.z);
      c.copy(a).lerp(targets ? targets[pickB.pick(v.x, v.y, v.z)] : b, dens[i]);
      colors.set([c.r, c.g, c.b], i * 3);
      deformUnit(v, spec.head);
      p.setXYZ(i, v.x * sx * grow, v.y * sy * grow, v.z * sz * grow);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const idx = g.index.array;
    const keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      if (Math.max(dens[idx[i]], dens[idx[i + 1]], dens[idx[i + 2]]) > 0.02) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    g.setIndex(keep);
    g.computeVertexNormals();
    return g;
  });
}

// Ponto na superfície do rosto a partir de coordenadas normalizadas (-1..1).
function facePoint(spec, nx, ny, lift = 0) {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const v = deformUnit(new THREE.Vector3(nx, ny, nz), spec.head);
  const [sx, sy, sz] = spec.head.size;
  return [v.x * sx, v.y * sy, v.z * sz + lift];
}

// ---------- olhos ----------

function irisGeometry(r, color) {
  return geo(`iris-${r}-${color}`, () => {
    const len = 0.56;
    const g = new THREE.SphereGeometry(r * 1.004, 28, 8, 0, Math.PI * 2, 0, len);
    const p = g.attributes.position;
    const center = new THREE.Color(color).multiplyScalar(1.35);
    const edge = new THREE.Color(color).multiplyScalar(0.45);
    const c = new THREE.Color();
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const ang = Math.acos(Math.min(1, p.getY(i) / (r * 1.004)));
      c.copy(center).lerp(edge, ss(0.25, 1, ang / len));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.rotateX(Math.PI / 2);
    return g;
  });
}

function buildEyes(spec, head) {
  const eyes = [];
  const r = spec.eyeR;
  const marta = spec.style === 'marta';
  const lidR = r * 1.07;
  const lidCut = Math.PI * 0.42;
  for (const side of [-1, 1]) {
    const [x, y, z] = facePoint(spec, 0.37 * side, 0.08);
    const eye = new THREE.Group();
    eye.position.set(x, y, z - r * 0.5);
    // Globo branco brilhante (reflete a luz ambiente), íris em degradê e pupila.
    eye.add(mesh(geo(`eyeball-${r}`, () => new THREE.SphereGeometry(r, 28, 20)), 0xf7f5f0, 0, 0, 0, { rough: ROUGH.glossy, glow: 0.12 }));
    eye.add(new THREE.Mesh(irisGeometry(r, spec.iris), mat(spec.iris, { rough: ROUGH.glossy, vc: true })));
    const pupil = mesh(geo(`pupil-${r}`, () => new THREE.SphereGeometry(r * 1.008, 20, 6, 0, Math.PI * 2, 0, 0.22).rotateX(Math.PI / 2)), 0x0d0b0a, 0, 0, 0, { rough: ROUGH.glossy });
    eye.add(pupil);
    eye.add(mesh(geo(`shine-${r}`, () => new THREE.SphereGeometry(r * 0.13, 10, 8)), 0xffffff, r * 0.3, r * 0.3, r * 0.93, { glow: 1.5 }));
    eye.add(mesh(geo(`shine2-${r}`, () => new THREE.SphereGeometry(r * 0.07, 8, 6)), 0xffffff, -r * 0.22, -r * 0.24, r * 0.95, { glow: 1.5 }));

    // Pálpebra de baixo: dobrinha de pele.
    const low = [];
    for (let a = 0.2; a <= 0.80001; a += 0.1) {
      const phi = Math.PI * a;
      const beta = Math.PI * 0.66;
      low.push([r * 1.03 * Math.sin(beta) * Math.cos(phi), r * 1.03 * Math.cos(beta), r * 1.03 * Math.sin(beta) * Math.sin(phi)]);
    }
    eye.add(tube(low, r * 0.08, new THREE.Color(spec.skin).multiplyScalar(0.84).getHex(), { rough: ROUGH.skin }));

    // Pálpebra de cima (desce para piscar), com a linha dos cílios na borda.
    const lid = new THREE.Group();
    lid.add(mesh(geo(`lid-${r}`, () => new THREE.SphereGeometry(lidR, 28, 10, 0, Math.PI * 2, 0, lidCut)), spec.skin, 0, 0, 0, { rough: ROUGH.skin }));
    const lash = [];
    for (let a = 0; a <= 1.0001; a += 0.1) {
      const phi = Math.PI * a;
      lash.push([lidR * 1.01 * Math.sin(lidCut) * Math.cos(phi), lidR * Math.cos(lidCut), lidR * 1.01 * Math.sin(lidCut) * Math.sin(phi)]);
    }
    if (marta) {
      // Pontinha do delineado para fora e para cima.
      const outer = side > 0 ? lash[0] : lash[lash.length - 1];
      const flick = [outer[0] * 1.28, outer[1] + r * 0.32, outer[2] - r * 0.25];
      if (side > 0) lash.unshift(flick);
      else lash.push(flick);
    }
    lid.add(tube(lash, r * (marta ? 0.1 : 0.06), 0x2a1d16, { rough: 0.6 }));
    eye.add(lid);

    head.add(eye);
    const open = marta ? -0.45 : -0.45;
    lid.rotation.x = open;
    eyes.push({ lid, open });
  }
  return eyes;
}

// ---------- rosto ----------

// Cavanhaque pontudo no queixo, ligado aos cantos da boca por traços finos
// (como no avatar do Snapchat do Daniel). Sem barba nas bochechas.
function segDist(x, y, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
function beardDensity(x, y, z) {
  if (z < 0.2) return 0;
  const ax = Math.abs(x);
  // Queixo: gota apontando para baixo.
  const w = 0.2 * ss(-0.98, -0.6, y) + 0.04;
  let t = ss(1.15, 0.85, (x / w) ** 2 + ((y + 0.75) / 0.17) ** 2);
  // Tufinho logo abaixo do lábio.
  t = Math.max(t, ss(0.05, 0.03, ax) * ss(-0.57, -0.6, y));
  // Traços dos cantos da boca até o queixo.
  t = Math.max(t, ss(0.035, 0.018, segDist(ax, y, 0.3, -0.47, 0.17, -0.7)));
  return t * 0.97;
}

// Boca sorrindo com dentes: formas desenhadas em coordenadas do rosto e
// "assentadas" na superfície da cabeça.
function faceShape(spec, shape, lift, color, opts) {
  const g = new THREE.ShapeGeometry(shape, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = facePoint(spec, p.getX(i), p.getY(i), lift);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(shared(g), mat(color, opts));
}

function buildSmile(spec, head, k) {
  // k: largura relativa (a da Marta é um pouco menor).
  const top = -0.44;
  const mid = -0.475;
  const bottom = -0.66;
  const mouth = new THREE.Shape();
  mouth.moveTo(-0.3 * k, top);
  mouth.quadraticCurveTo(0, mid - 0.03, 0.3 * k, top);
  mouth.quadraticCurveTo(0, bottom, -0.3 * k, top);
  head.add(faceShape(spec, mouth, 0.0035, 0x5c1d1d, { rough: 0.7 }));
  const teeth = new THREE.Shape();
  teeth.moveTo(-0.27 * k, top - 0.008);
  teeth.quadraticCurveTo(0, mid - 0.035, 0.27 * k, top - 0.008);
  teeth.quadraticCurveTo(0, -0.56, -0.27 * k, top - 0.008);
  head.add(faceShape(spec, teeth, 0.0045, 0xf8f4ec, { rough: 0.3, glow: 0.12 }));
  // Lábios: fino em cima, mais cheio embaixo.
  const upper = [[-0.31, top + 0.004], [-0.15, -0.458], [0, -0.465], [0.15, -0.458], [0.31, top + 0.004]];
  head.add(tube(upper.map(([a, b]) => facePoint(spec, a * k, b, 0.005)), 0.0038, spec.lips, { rough: 0.4 }));
  const lower = [[-0.3, top - 0.01], [-0.16, -0.535], [0, -0.558], [0.16, -0.535], [0.3, top - 0.01]];
  head.add(tube(lower.map(([a, b]) => facePoint(spec, a * k, b, 0.005)), 0.0065, spec.lips, { rough: 0.4 }));
}

// Rosto do avatar do Snapchat: a imagem (olhos e boca já alinhados numa posição
// padrão por ref/avatars/align_faces.py) é projetada de frente sobre a cabeça,
// numa casca fininha que acompanha a curvatura. A borda esfumada se funde na pele.
const textureLoader = new THREE.TextureLoader();
// Escala da projeção: maior = rosto menor na cabeça (cabe o cavanhaque acima do cachecol).
const FACE_UV_X = 0.45;
const FACE_UV_Y = 0.47;
const faceTextures = new Map();
function faceTexture(url) {
  if (!faceTextures.has(url)) {
    const tex = textureLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    faceTextures.set(url, tex);
  }
  return faceTextures.get(url);
}

function buildImageFace(spec, head) {
  head.add(new THREE.Mesh(headGeometry(spec, 'head', () => new THREE.SphereGeometry(1, 56, 40)), mat(spec.skin, { rough: ROUGH.skin })));
  const g = headGeometry(
    spec,
    'faceShell',
    () => {
      const sg = new THREE.SphereGeometry(1, 64, 48, Math.PI / 2 - 1.25, 2.5, Math.PI * 0.22, Math.PI * 0.78);
      // UV por projeção frontal: olhos em (±0,37; 0,08) caem nos olhos da imagem.
      const p = sg.attributes.position;
      const uv = sg.attributes.uv;
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).normalize();
        uv.setXY(i, 0.5 + v.x * FACE_UV_X, 0.57 + (v.y - 0.08) * FACE_UV_Y);
      }
      return sg;
    },
    1.004,
  );
  const tex = faceTexture(spec.faceTexture);
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: ROUGH.skin, metalness: 0, depthWrite: false });
  m.userData.shared = true;
  const face = new THREE.Mesh(g, m);
  face.renderOrder = 1;
  head.add(face);
  // Orelhas (a Marta tem o cabelo por cima).
  if (spec.style === 'daniel') {
    const [sx] = spec.head.size;
    for (const side of [-1, 1]) {
      const ear = mesh(geo('ear', () => new THREE.SphereGeometry(1, 16, 12)), spec.skin, sx * 0.99 * side, -0.005, -0.005, { rough: ROUGH.skin });
      ear.scale.set(0.02, 0.038, 0.027);
      head.add(ear);
    }
  }
  return { eyes: [] };
}

function buildFace(spec, head) {
  if (spec.faceTexture) return buildImageFace(spec, head);
  const eyes = buildEyes(spec, head);
  const daniel = spec.style === 'daniel';
  const skin = { rough: ROUGH.skin };

  // Cabeça.
  head.add(new THREE.Mesh(headGeometry(spec, 'head', () => new THREE.SphereGeometry(1, 56, 40)), mat(spec.skin, skin)));

  // Sobrancelhas: grossas e retas (ele), finas e arqueadas (ela).
  for (const side of [-1, 1]) {
    const pts = (daniel
      ? [[0.13, 0.28], [0.3, 0.315], [0.48, 0.315], [0.64, 0.265]]
      : [[0.15, 0.29], [0.32, 0.35], [0.5, 0.355], [0.64, 0.29]]
    ).map(([bx, by]) => facePoint(spec, bx * side, by, 0.007));
    const brow = tube(pts, daniel ? 0.012 : 0.0065, spec.brows, { rough: 0.8 });
    brow.scale.z = 0.6;
    head.add(brow);
  }

  // Nariz: dorso e ponta arredondada.
  const tip = facePoint(spec, 0, -0.17, 0.016);
  const ridge = facePoint(spec, 0, -0.02, 0.0);
  const nose = mesh(geo(`${spec.name}-nose`, () => new THREE.SphereGeometry(1, 20, 16)), spec.skin, 0, ridge[1] - 0.004, ridge[2] - 0.004, skin);
  nose.scale.set(0.014, daniel ? 0.042 : 0.034, 0.02);
  nose.rotation.x = -0.25;
  head.add(nose);
  const nTip = mesh(geo('noseTip', () => new THREE.SphereGeometry(1, 20, 16)), spec.skin, 0, tip[1], tip[2] - 0.008, skin);
  nTip.scale.set(daniel ? 0.019 : 0.016, 0.014, 0.014);
  head.add(nTip);
  for (const side of [-1, 1]) {
    const wing = mesh(geo('noseWing', () => new THREE.SphereGeometry(1, 14, 10)), spec.skin, 0.013 * side, tip[1] - 0.002, tip[2] - 0.014, skin);
    wing.scale.set(0.009, 0.008, 0.009);
    head.add(wing);
  }

  // Orelhas (a Marta tem o cabelo por cima).
  const [sx] = spec.head.size;
  if (daniel) {
    for (const side of [-1, 1]) {
      const ear = mesh(geo('ear', () => new THREE.SphereGeometry(1, 16, 12)), spec.skin, sx * 0.99 * side, -0.005, -0.005, skin);
      ear.scale.set(0.02, 0.038, 0.027);
      head.add(ear);
    }
  }

  if (daniel) {
    // (barba e cabelo ficam numa casca só, em buildHair)
    // Bigode fino com as pontas curvadas para cima.
    head.add(
      tube(
        [[-0.4, -0.31], [-0.34, -0.375], [-0.18, -0.395], [0, -0.38], [0.18, -0.395], [0.34, -0.375], [0.4, -0.31]].map(([a, b]) => facePoint(spec, a, b, 0.007)),
        0.0075,
        spec.beard,
        { rough: 0.7 },
      ),
    );
    buildSmile(spec, head, 1);
  } else {
    buildSmile(spec, head, 0.86);
    // Sardinhas leves no nariz e nas bochechas.
    const freckle = geo('freckle', () => new THREE.SphereGeometry(0.0022, 6, 4));
    [[0.2, -0.08], [0.3, -0.13], [0.38, -0.07], [0.13, -0.03], [0.26, -0.02]].forEach(([fx, fy]) => {
      for (const side of [-1, 1]) head.add(mesh(freckle, 0xd6a184, ...facePoint(spec, fx * side, fy, 0.0012), skin));
    });
    // Bochechas rosadas bem suaves.
    for (const side of [-1, 1]) {
      const blush = mesh(geo('blush', () => new THREE.SphereGeometry(0.022, 14, 10)), 0xf5c5b6, ...facePoint(spec, 0.5 * side, -0.3, -0.006), skin);
      blush.scale.set(1, 0.6, 0.3);
      blush.rotation.y = 0.6 * side;
      head.add(blush);
    }
  }
  return { eyes };
}

// ---------- cabelo ----------

function danielHairDensity(x, y, z) {
  const ax = Math.abs(x);
  const front = ss(0.05, 0.5, z);
  const hairline = 0.62 - 0.6 * ss(0.55, 0.95, ax); // testa alta, costeleta curta
  const tFront = ss(hairline - 0.05, hairline + 0.05, y);
  const tBack = ss(-0.62, -0.45, y);
  let t = tBack + (tFront - tBack) * front;
  // Orelhas livres.
  if (ax > 0.8) t *= 1 - gauss(y + 0.02, 0.1) * gauss(z, 0.25);
  return t;
}

function martaHairDensity(x, y, z) {
  const ax = Math.abs(x);
  const front = ss(0.1, 0.5, z);
  // Abertura do rosto (mais larga com o rosto do avatar, que já traz o cabelo em volta).
  const face = MARTA.faceTexture ? ss(0.88, 0.76, ax) * ss(0.62, 0.55, y) : ss(0.74, 0.6, ax) * ss(0.62, 0.55, y);
  return 1 - face * front;
}

function buildHair(spec, head) {
  const marta = spec.style === 'marta';
  const shell = marta
    ? shellGeometry(spec, 'hair', () => new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.72), 1.06, martaHairDensity, spec.skin, spec.hair)
    : // Daniel: cabelo e barba na mesma casca, para a costeleta emendar na barba sem degrau.
      shellGeometry(
        spec,
        spec.faceTexture ? 'hairOnly' : 'hairBeard',
        () => new THREE.SphereGeometry(1, 112, 64),
        1.03,
        (x, y, z) => Math.max(danielHairDensity(x, y, z), spec.faceTexture ? 0 : beardDensity(x, y, z)),
        spec.skin,
        spec.hair,
        {
          colors: { hair: spec.hair, beard: spec.beard },
          pick: (x, y, z) => (danielHairDensity(x, y, z) >= beardDensity(x, y, z) ? 'hair' : 'beard'),
        },
      );
  head.add(new THREE.Mesh(shell, mat(spec.hair, { vc: true, rough: ROUGH.skin })));
  if (!marta) return;

  // Cabelo comprido e liso: mechas em volta da cabeça. As da frente caem sobre
  // o peito, as de trás descem pelas costas.
  const lining = mesh(
    geo('hairLining', () => new THREE.CylinderGeometry(0.15, 0.185, 0.5, 40, 4, true, Math.PI * 0.3, Math.PI * 1.4)),
    spec.hair,
    0,
    -0.22,
    -0.02,
    { rough: ROUGH.hair, side: THREE.DoubleSide },
  );
  lining.scale.z = 1.1;
  head.add(lining);
  const N = 26;
  for (let i = 0; i < N; i++) {
    const a = (-0.78 + (1.56 * i) / (N - 1)) * Math.PI; // 0 = frente
    if (Math.abs(a) < (spec.faceTexture ? 0.44 : 0.3) * Math.PI) continue; // rosto livre
    const s = Math.sin(a);
    const c = Math.cos(a);
    const frontish = Math.max(0, c); // 1 na frente, 0 dos lados e atrás
    const len = 0.46 + 0.06 * Math.sin(i * 2.3);
    const pts = [
      [s * 0.15, 0.06, c * 0.17],
      [s * 0.168, -0.06, c * 0.18],
      [s * (0.18 + frontish * 0.01), -0.22, c * 0.19 + frontish * 0.03],
      [s * (0.19 + frontish * 0.02), -len + 0.12, c * 0.18 + frontish * 0.07],
      [s * (0.19 + frontish * 0.02), -len, c * 0.15 + frontish * 0.1],
    ];
    const strand = tube(pts, 0.042, i % 4 === 0 ? spec.hairLight : spec.hair, { rough: ROUGH.hair });
    strand.scale.z = 0.8;
    head.add(strand);
  }
}

function buildBeanie(spec, head) {
  const [sx, sy, sz] = spec.head.size;
  const daniel = spec.style === 'daniel';
  const knit = { knit: true, rough: 0.95 };
  const base = sy * 0.58; // a barra fica acima das sobrancelhas
  const dome = mesh(geo(`${spec.name}-beanieDome`, () => new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2)), spec.beanie, 0, base, -0.01, knit);
  dome.scale.set(sx * 1.09, sy * 1.0, sz * 1.14);
  head.add(dome);
  const bandH = daniel ? 0.07 : 0.05;
  const band = mesh(geo('beanieBand', () => new THREE.CylinderGeometry(1, 1.02, 1, 48, 1, true)), spec.beanie, 0, base + 0.004, -0.01, { ...knit, side: THREE.DoubleSide });
  band.scale.set(sx * 1.1, bandH, sz * 1.15);
  head.add(band);
  for (const dy of [bandH / 2, -bandH / 2]) {
    const rim = mesh(geo('beanieRim', () => new THREE.TorusGeometry(1, 0.05, 10, 48)), spec.beanie, 0, base + 0.004 + dy, -0.01, knit);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(sx * 1.11, sz * 1.16, 0.3);
    head.add(rim);
  }
  if (!daniel) {
    head.add(mesh(geo('pompom', () => new THREE.IcosahedronGeometry(0.048, 3)), spec.beanie, 0, base + sy + 0.025, -0.01, { rough: 1 }));
  }
}

// ---------- corpo ----------

function radiusAt(profile, y) {
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i];
    const [r1, y1] = profile[i + 1];
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return profile[0][0];
}

function buildTorso(spec, body) {
  const b = spec.body;
  const coat = mesh(
    geo(`${spec.name}-coat`, () => new THREE.LatheGeometry(b.coat.map(([r, y]) => new THREE.Vector2(r, y)), 48)),
    spec.coat,
    0,
    0,
    0,
    { side: THREE.DoubleSide },
  );
  coat.scale.z = b.coatDepth;
  body.add(coat);

  // Barra arredondada e costura da frente.
  const [hemR, hemY] = b.coat[0];
  const hem = mesh(geo(`${spec.name}-hem`, () => new THREE.TorusGeometry(1, 0.05, 8, 48)), spec.coat, 0, hemY + 0.004, 0);
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(hemR, hemR * b.coatDepth, 0.25);
  body.add(hem);
  const seamTop = b.coat[b.coat.length - 3][1];
  const seam = [];
  for (let y = hemY + 0.01; y <= seamTop; y += 0.05) seam.push([0.012, y, radiusAt(b.coat, y) * b.coatDepth + 0.001]);
  body.add(tube(seam, 0.004, new THREE.Color(spec.coat).multiplyScalar(0.6).getHex()));

  // Ombros arredondados.
  for (const side of [-1, 1]) {
    body.add(mesh(geo('shoulder', () => new THREE.SphereGeometry(0.068, 20, 14)), spec.coat, b.shoulderX * side * 0.93, b.shoulderY - 0.015, 0));
  }
  // Botões e cinto.
  for (const y of b.buttons) {
    const z = radiusAt(b.coat, y) * b.coatDepth + 0.004;
    body.add(mesh(geo('button', () => new THREE.SphereGeometry(0.013, 14, 10)), spec.coatDetail, 0, y, z, { rough: 0.3 }));
  }
  if (b.belt) {
    const belt = mesh(geo(`${spec.name}-belt`, () => new THREE.TorusGeometry(1, 0.1, 8, 48)), 0x8e1527, 0, b.belt, 0);
    belt.rotation.x = Math.PI / 2;
    const r = radiusAt(b.coat, b.belt) + 0.006;
    belt.scale.set(r, r * b.coatDepth, 0.16);
    body.add(belt);
    body.add(mesh(geo('buckle', () => new THREE.BoxGeometry(0.04, 0.032, 0.012)), spec.coatDetail, 0, b.belt, r * b.coatDepth + 0.01, { rough: 0.3 }));
  }

  // Pescoço e cachecol de tricô (duas voltas e a ponta caindo na frente).
  body.add(mesh(geo('neck', () => new THREE.CylinderGeometry(0.05, 0.055, 0.14, 20)), spec.skin, 0, b.headY - 0.2, 0, { rough: ROUGH.skin }));
  const top = b.coat[b.coat.length - 2][1];
  const knit = { knit: true, rough: 0.95 };
  const loop1 = mesh(geo('scarfLoop', () => new THREE.TorusGeometry(0.085, 0.042, 16, 40)), spec.scarf, 0, top + 0.01, 0.005, knit);
  loop1.rotation.x = Math.PI / 2;
  loop1.scale.set(1, 0.88, 1);
  const loop2 = mesh(geo('scarfLoop2', () => new THREE.TorusGeometry(0.1, 0.04, 16, 40)), spec.scarf, 0, top - 0.035, 0.008, knit);
  loop2.rotation.set(Math.PI / 2 + 0.12, 0, 0);
  loop2.scale.set(1.05, 0.85, 1);
  body.add(loop1, loop2);
  const tail = tube([[0.05, top - 0.02, 0.1], [0.06, top - 0.12, 0.135], [0.055, top - 0.26, radiusAt(b.coat, top - 0.26) * b.coatDepth + 0.02]], 0.03, spec.scarf, knit);
  tail.scale.x = 1.4;
  body.add(tail);

  if (spec.style === 'marta') {
    // Colar com pingente de coração vermelho, por cima do casaco.
    const y = top - 0.13;
    body.add(mesh(geo('pendant', () => createHeartGeometry(0.018)), 0xd8233f, -0.03, y, radiusAt(b.coat, y) * b.coatDepth + 0.012, { rough: 0.2, glow: 0.2 }));
  }
}

function buildLeg(spec, side) {
  const b = spec.body;
  const hip = new THREE.Group();
  const thighLen = b.thigh - LEG_DROP / 2;
  const shinLen = b.shin - LEG_DROP / 2;
  hip.position.set(b.hipX * side, b.hipY - LEG_DROP, 0);
  const thigh = limb(0.084, thighLen - 0.1, spec.pants);
  thigh.position.y = -thighLen / 2;
  hip.add(thigh);
  const knee = new THREE.Group();
  knee.position.y = -thighLen;
  hip.add(knee);
  const shin = limb(0.072, shinLen - 0.08, spec.pants);
  shin.position.y = -shinLen / 2;
  knee.add(shin);

  // Pé: tênis branco (ele) ou bota marrom de cano curto (ela).
  const foot = new THREE.Group();
  foot.position.y = -shinLen;
  knee.add(foot);
  const shoe = limb(0.052, 0.13, spec.shoes, { rough: ROUGH.shoe });
  shoe.rotation.x = Math.PI / 2;
  shoe.position.set(0, -0.03, 0.04);
  shoe.scale.x = 1.15;
  foot.add(shoe);
  const sole = limb(0.03, 0.2, spec.soles, { rough: 0.7 });
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1.9, 1, 0.45);
  sole.position.set(0, -0.07, 0.04);
  foot.add(sole);
  if (spec.style === 'marta') {
    foot.add(mesh(geo('bootShaft', () => new THREE.CylinderGeometry(0.075, 0.064, 0.16, 24)), spec.shoes, 0, 0.05, 0, { rough: ROUGH.shoe }));
  }
  return { hip, knee };
}

function buildArm(spec, side) {
  const b = spec.body;
  const shoulder = new THREE.Group();
  shoulder.position.set(b.shoulderX * side, b.shoulderY, 0);
  const upper = limb(0.058, b.upperArm - 0.07, spec.coat);
  upper.position.y = -b.upperArm / 2;
  shoulder.add(upper);
  const elbow = new THREE.Group();
  elbow.position.y = -b.upperArm;
  shoulder.add(elbow);
  const fore = limb(0.051, b.forearm - 0.06, spec.coat);
  fore.position.y = -b.forearm / 2;
  elbow.add(fore);
  const cuff = mesh(geo('cuff', () => new THREE.TorusGeometry(0.047, 0.012, 10, 28)), spec.coat, 0, -b.forearm + 0.02, 0);
  cuff.rotation.x = Math.PI / 2;
  elbow.add(cuff);
  // Luva de lã (palma voltada para o corpo, polegar para a frente).
  const hand = new THREE.Group();
  hand.position.y = -b.forearm;
  elbow.add(hand);
  const knit = { knit: true, rough: 0.95 };
  const palm = mesh(geo('mitten', () => new THREE.SphereGeometry(1, 20, 16)), spec.gloves, 0, -0.055, 0, knit);
  palm.scale.set(0.032, 0.058, 0.045);
  hand.add(palm);
  const thumb = limb(0.015, 0.03, spec.gloves, knit);
  thumb.position.set(0, -0.035, 0.04);
  thumb.rotation.x = 0.6;
  hand.add(thumb);
  return { shoulder, elbow, side };
}

// ---------- personagem ----------

// Cabeça um pouco maior que a realista, no estilo de avatar.
const HEAD_SCALE = 1.14;
const HEAD_LIFT = 0.025;
// Pernas mais curtas que as de uma pessoa real (proporção de avatar):
// tronco, braços e cabeça descem LEG_DROP e as pernas encolhem o mesmo tanto.
const LEG_DROP = 0.1;

export function createCharacter(spec) {
  const group = new THREE.Group();
  group.scale.setScalar(spec.scale);
  group.name = spec.name;

  const body = new THREE.Group(); // tudo que sobe e desce ao andar
  group.add(body);

  const legs = [buildLeg(spec, -1), buildLeg(spec, 1)];
  legs.forEach((l) => body.add(l.hip));
  const upper = new THREE.Group();
  upper.position.y = -LEG_DROP;
  body.add(upper);
  buildTorso(spec, upper);
  const arms = { right: buildArm(spec, -1), left: buildArm(spec, 1) }; // direita do boneco = -x
  upper.add(arms.right.shoulder, arms.left.shoulder);

  const head = new THREE.Group();
  head.position.y = spec.body.headY;
  head.scale.setScalar(HEAD_SCALE);
  upper.add(head);
  const { eyes } = buildFace(spec, head);
  buildHair(spec, head);
  buildBeanie(spec, head);

  let pose = 'idle';
  let heldSide = null; // 'left' | 'right': mão dada com o par
  let walkPhase = 0;
  let walkAmount = 0; // 0..1, suaviza parar/começar
  let nextBlink = 1 + Math.random() * 2;
  let blinkT = -1;
  const seed = spec.scale * 10;

  return {
    group,
    spec,
    head,
    setPose(name) {
      pose = name;
    },
    holdHand(side) {
      heldSide = side;
    },
    update(dt, t, speed = 1) {
      // Piscar: as pálpebras descem e voltam.
      nextBlink -= dt;
      if (nextBlink <= 0) {
        blinkT = 0;
        nextBlink = 2 + Math.random() * 3;
      }
      let lidClose = 0;
      if (blinkT >= 0) {
        blinkT += dt;
        lidClose = Math.sin(Math.min(1, blinkT / 0.16) * Math.PI);
        if (blinkT > 0.16) blinkT = -1;
      }
      for (const e of eyes) e.lid.rotation.x = e.open + lidClose * 1.25;

      const walking = pose === 'walk';
      walkAmount += ((walking ? 1 : 0) - walkAmount) * Math.min(1, dt * 8);
      walkPhase += dt * 8 * speed * walkAmount;
      const swing = Math.sin(walkPhase) * walkAmount;

      // Pernas: coxa vai e volta, joelho dobra quando a perna passa para trás.
      legs.forEach((leg, i) => {
        const s = i === 0 ? swing : -swing;
        leg.hip.rotation.x = -s * 0.45;
        leg.knee.rotation.x = Math.max(0, s) * 0.7 * walkAmount;
      });
      body.position.y = (Math.abs(Math.cos(walkPhase)) - 0.5) * 0.035 * walkAmount;
      body.rotation.y = swing * 0.06;
      const breathe = Math.sin(t * 2 + seed) * 0.004;
      head.position.y = spec.body.headY + HEAD_LIFT + breathe;
      head.rotation.z = Math.sin(t * 1.1 + seed) * 0.03 * (1 - walkAmount);
      head.rotation.x = 0.03 + Math.sin(t * 0.7 + seed) * 0.02;

      for (const key of ['right', 'left']) {
        const arm = arms[key];
        const side = arm.side;
        if (heldSide === key) {
          // Braço descendo na direção do par, mão um pouco à frente.
          arm.shoulder.rotation.set(-0.18 + swing * 0.08, 0, 0.3 * side);
          arm.elbow.rotation.set(-0.15, 0, 0);
        } else if (pose === 'wave' && key === 'right') {
          arm.shoulder.rotation.set(-0.15, 0, -1.25);
          arm.elbow.rotation.set(0, 0, -1.35 + Math.sin(t * 9) * 0.35);
        } else {
          const s = key === 'right' ? swing : -swing;
          arm.shoulder.rotation.set(s * 0.5, 0, 0.1 * side);
          arm.elbow.rotation.set(-0.2 - Math.max(0, -s) * 0.3, 0, 0);
        }
      }
    },
  };
}

// Os dois lado a lado, de mãos dadas (Daniel à esquerda da tela, Marta à direita).
export const COUPLE_GAP = 0.3;

export function createCouple() {
  const group = new THREE.Group();
  const daniel = createCharacter(DANIEL);
  const marta = createCharacter(MARTA);
  daniel.group.position.x = -COUPLE_GAP;
  marta.group.position.x = COUPLE_GAP;
  group.add(daniel.group, marta.group);

  let holding = false;
  return {
    group,
    daniel,
    marta,
    setPose(name) {
      daniel.setPose(name);
      marta.setPose(name);
    },
    holdHands(on = true) {
      holding = on;
      daniel.holdHand(on ? 'left' : null);
      marta.holdHand(on ? 'right' : null);
    },
    get holding() {
      return holding;
    },
    update(dt, t, speed = 1) {
      daniel.update(dt, t, speed);
      marta.update(dt, t + 0.37, speed); // pequena defasagem para não parecerem robôs
    },
  };
}
