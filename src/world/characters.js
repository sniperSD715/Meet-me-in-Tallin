import * as THREE from 'three';
import { createHeartGeometry } from './props.js';

// Daniel e Marta: avatares 3D estilizados (cartoon suave, proporções de avatar),
// feitos do zero em código. Traços em ref/avatars/REFERENCIA.md.
// Olham para +z, pés em y = 0. Daniel tem ~1,95 de altura; Marta ~1,75.

export const DANIEL = {
  name: 'daniel',
  style: 'daniel',
  scale: 1,
  skin: 0xf0c3a2,
  lips: 0xb0675c,
  hair: 0x2a1c15,
  beard: 0x3a281d, // barba curta: um tom acima do cabelo
  brows: 0x2a1c15,
  iris: 0x5a3a22,
  coat: 0x1f2f5c, // azul-marinho
  coatDetail: 0xe9dcc0,
  scarf: 0xf1e4c6, // creme
  beanie: 0x8b9099, // cinza
  pants: 0xb4b8bf, // cinza-claro
  shoes: 0xf4f4f4, // tênis branco
  soles: 0xd9d9d9,
  head: { size: [0.155, 0.2, 0.175], jaw: 0.3, chin: 0.08 },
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
  skin: 0xf7d6c3,
  lips: 0xd9837f,
  hair: 0xdcb46a, // loiro mel
  brows: 0xa8825a,
  iris: 0x6f8fa8, // azul-acinzentado
  coat: 0xc8283c, // vermelho
  coatDetail: 0xf2c14e,
  scarf: 0xf2c14e, // amarelo
  beanie: 0xf5ecd9, // creme, com pompom
  pants: 0x2f3a5e,
  shoes: 0x6b4630,
  soles: 0x3d281b,
  head: { size: [0.152, 0.19, 0.172], jaw: 0.2, chin: 0.04 },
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

// ---------- materiais e geometrias compartilhados ----------

const matCache = new Map();
function mat(color, opts = {}) {
  const key = `${color}-${opts.side || 0}-${opts.glow ?? ''}`;
  if (!matCache.has(key)) {
    // Brilho próprio leve: legíveis na luz noturna, sem ficar chapados.
    const emissive = new THREE.Color(color).multiplyScalar(opts.glow ?? 0.22);
    const m = new THREE.MeshLambertMaterial({ color, emissive, side: opts.side || THREE.FrontSide });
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

function limb(radius, length, color) {
  return mesh(geo(`cap-${radius}-${length}`, () => new THREE.CapsuleGeometry(radius, length, 4, 10)), color);
}

// Tubo suave passando por pontos (sobrancelhas, boca, mechas, bigode).
function tube(points, radius, color) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(shared(new THREE.TubeGeometry(curve, 16, radius, 6, false)), mat(color));
}

// ---------- cabeça: esfera deformada (mandíbula, queixo, rosto achatado) ----------

function deformUnit(v, { jaw, chin }) {
  if (v.y < 0) {
    const t = -v.y;
    v.x *= 1 - jaw * t ** 1.6;
    v.z *= 1 - 0.12 * t;
    if (v.z > 0) v.y -= chin * t * v.z;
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

// Ponto na superfície do rosto a partir de coordenadas normalizadas (-1..1).
function facePoint(spec, nx, ny, lift = 0) {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const v = deformUnit(new THREE.Vector3(nx, ny, nz), spec.head);
  const [sx, sy, sz] = spec.head.size;
  return [v.x * sx, v.y * sy, v.z * sz + lift];
}

function buildEyes(spec, head) {
  const eyes = [];
  const r = spec.style === 'marta' ? 0.031 : 0.029;
  for (const side of [-1, 1]) {
    const [x, y, z] = facePoint(spec, 0.37 * side, 0.08);
    const eye = new THREE.Group();
    eye.position.set(x, y, z - r * 0.4);
    eye.add(mesh(geo(`eyeball-${r}`, () => new THREE.SphereGeometry(r, 16, 12)), 0xfbfbf8, 0, 0, 0, { glow: 0.3 }));
    const iris = mesh(geo(`iris-${r}`, () => new THREE.SphereGeometry(r * 0.6, 14, 10)), spec.iris, 0, 0, r * 0.8);
    iris.scale.z = 0.45;
    eye.add(iris);
    const pupil = mesh(geo(`pupil-${r}`, () => new THREE.SphereGeometry(r * 0.3, 10, 8)), 0x111111, 0, 0, r * 0.97);
    pupil.scale.z = 0.4;
    eye.add(pupil);
    eye.add(mesh(geo(`shine-${r}`, () => new THREE.SphereGeometry(r * 0.15, 6, 5)), 0xffffff, r * 0.22, r * 0.25, r * 0.98, { glow: 1 }));
    // Pálpebra de cima: calota de pele que desce para piscar.
    const lid = mesh(
      geo(`lid-${r}`, () => new THREE.SphereGeometry(r * 1.15, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.4)),
      spec.skin,
    );
    lid.rotation.x = -0.25;
    eye.add(lid);
    const open = spec.style === 'marta' ? -0.45 : -0.25;
    lid.rotation.x = open;
    if (spec.style === 'marta') {
      // Delineado fino acompanhando o olho, com a pontinha de fora para cima.
      const pts = [];
      for (let a = -1.25; a <= 1.25001; a += 0.25) {
        pts.push([r * 1.04 * Math.sin(a), r * (0.2 + 0.5 * Math.cos(a)), r * 0.9]);
      }
      pts.push([r * 1.3 * side, r * 0.5, r * 0.7]);
      if (side < 0) pts.reverse();
      eye.add(tube(side < 0 ? pts : pts, r * 0.09, 0x3a2a20));
    }
    head.add(eye);
    eyes.push({ lid, open });
  }
  return eyes;
}

function buildFace(spec, head) {
  const eyes = buildEyes(spec, head);
  const daniel = spec.style === 'daniel';

  // Sobrancelhas: grossas e retas para ele, finas e arqueadas para ela.
  for (const side of [-1, 1]) {
    const pts = [
      facePoint(spec, 0.16 * side, daniel ? 0.3 : 0.31, 0.006),
      facePoint(spec, 0.38 * side, daniel ? 0.33 : 0.37, 0.006),
      facePoint(spec, 0.6 * side, daniel ? 0.29 : 0.3, 0.004),
    ];
    head.add(tube(pts, daniel ? 0.011 : 0.006, spec.brows));
  }

  // Nariz: elipsoide ao longo do nariz e ponta arredondada.
  const tip = facePoint(spec, 0, -0.17, 0.016);
  const ridge = facePoint(spec, 0, -0.02, 0.0);
  const nose = mesh(geo('nose', () => new THREE.SphereGeometry(1, 14, 12)), spec.skin, 0, ridge[1] - 0.004, ridge[2] - 0.004);
  nose.scale.set(0.014, spec.style === 'marta' ? 0.034 : 0.04, 0.02);
  nose.rotation.x = -0.25;
  head.add(nose);
  const nTip = mesh(geo('noseTip', () => new THREE.SphereGeometry(1, 14, 12)), spec.skin, 0, tip[1], tip[2] - 0.008);
  nTip.scale.set(spec.style === 'marta' ? 0.016 : 0.019, 0.014, 0.014);
  head.add(nTip);

  // Orelhas.
  const [sx] = spec.head.size;
  for (const side of spec.style === 'marta' ? [] : [-1, 1]) {
    const ear = mesh(geo('ear', () => new THREE.SphereGeometry(1, 10, 8)), spec.skin, sx * 0.97 * side, -0.01, -0.005);
    ear.scale.set(0.018, 0.036, 0.026);
    head.add(ear);
  }

  if (daniel) {
    // Barba curta acompanhando mandíbula e queixo (casca sobre a parte de baixo da cabeça).
    const beard = new THREE.Mesh(
      headGeometry(spec, 'beard', () => new THREE.SphereGeometry(1, 32, 16, Math.PI / 2 - 1.15, 2.3, Math.PI * 0.64, Math.PI * 0.36), 1.022),
      mat(spec.beard),
    );
    head.add(beard);
    // Bigode cheio.
    head.add(tube([facePoint(spec, -0.36, -0.47, 0.006), facePoint(spec, -0.2, -0.37, 0.011), facePoint(spec, 0, -0.355, 0.013), facePoint(spec, 0.2, -0.37, 0.011), facePoint(spec, 0.36, -0.47, 0.006)], 0.012, spec.beard));
    // Boca: sorriso fechado aparecendo entre bigode e barba.
    head.add(tube([facePoint(spec, -0.26, -0.46, 0.012), facePoint(spec, 0, -0.5, 0.013), facePoint(spec, 0.26, -0.46, 0.012)], 0.005, spec.lips));
  } else {
    // Lábios: sorriso suave.
    head.add(tube([facePoint(spec, -0.25, -0.45, 0.004), facePoint(spec, 0, -0.47, 0.009), facePoint(spec, 0.25, -0.45, 0.004)], 0.007, spec.lips));
    head.add(tube([facePoint(spec, -0.17, -0.5, 0.004), facePoint(spec, 0, -0.55, 0.008), facePoint(spec, 0.17, -0.5, 0.004)], 0.01, spec.lips));
    // Sardinhas no nariz e nas bochechas.
    const freckle = geo('freckle', () => new THREE.SphereGeometry(0.0024, 5, 4));
    [[0.2, -0.08], [0.3, -0.13], [0.38, -0.07], [0.13, -0.03]].forEach(([fx, fy]) => {
      for (const side of [-1, 1]) {
        const p = facePoint(spec, fx * side, fy, 0.001);
        head.add(mesh(freckle, 0xd9a587, ...p));
      }
    });
    // Bochechas rosadas bem leves.
    for (const side of [-1, 1]) {
      const p = facePoint(spec, 0.5 * side, -0.3, -0.006);
      const blush = mesh(geo('blush', () => new THREE.SphereGeometry(0.022, 10, 8)), 0xf6cbbd, ...p);
      blush.scale.set(1, 0.6, 0.3);
      blush.rotation.y = 0.6 * side;
      head.add(blush);
    }
  }
  return { eyes };
}

function buildHair(spec, head) {
  const front = spec.style === 'marta' ? 0.95 : 0.8; // quanto do rosto fica livre
  const shell = new THREE.Mesh(
    headGeometry(
      spec,
      'hairShell',
      () => new THREE.SphereGeometry(1, 32, 16, Math.PI / 2 + front, Math.PI * 2 - front * 2, 0, Math.PI * (spec.style === 'marta' ? 0.7 : 0.56)),
      spec.style === 'marta' ? 1.05 : 1.03,
    ),
    mat(spec.hair, { side: THREE.DoubleSide }),
  );
  head.add(shell);

  if (spec.style === 'marta') {
    // Cabelo comprido e liso: cortina atrás caindo nas costas...
    const back = mesh(
      geo('hairBack', () => new THREE.CylinderGeometry(0.15, 0.2, 0.52, 22, 4, true, Math.PI * 0.32, Math.PI * 1.36)),
      spec.hair,
      0,
      -0.24,
      -0.035,
      { side: THREE.DoubleSide },
    );
    back.scale.z = 1.12;
    head.add(back);
    // ...e mechas na frente dos ombros, até o peito.
    for (const side of [-1, 1]) {
      head.add(
        tube(
          [[0.135 * side, 0.08, 0.06], [0.148 * side, -0.04, 0.06], [0.15 * side, -0.16, 0.05], [0.17 * side, -0.3, 0.08], [0.17 * side, -0.44, 0.11]],
          0.03,
          spec.hair,
        ),
      );
      head.add(tube([[0.14 * side, 0.06, 0.0], [0.16 * side, -0.1, -0.005], [0.18 * side, -0.28, 0.02], [0.18 * side, -0.4, 0.05]], 0.034, spec.hair));
    }
  } else {
    // Costeletas descendo até a barba.
    for (const side of [-1, 1]) {
      head.add(tube([facePoint(spec, 0.9 * side, 0.15, -0.004), facePoint(spec, 0.92 * side, -0.15, 0.0), facePoint(spec, 0.86 * side, -0.35, 0.003)], 0.012, spec.hair));
    }
  }
}

function buildBeanie(spec, head) {
  const [sx, sy, sz] = spec.head.size;
  const daniel = spec.style === 'daniel';
  const base = sy * 0.58; // a barra fica acima das sobrancelhas
  const dome = mesh(geo(`${spec.name}-beanieDome`, () => new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2)), spec.beanie, 0, base, -0.01);
  dome.scale.set(sx * 1.09, sy * 1.0, sz * 1.14);
  head.add(dome);
  const bandH = daniel ? 0.07 : 0.05;
  const band = mesh(geo('beanieBand', () => new THREE.CylinderGeometry(1, 1.02, 1, 28, 1, true)), spec.beanie, 0, base + 0.004, -0.01, { side: THREE.DoubleSide });
  band.scale.set(sx * 1.1, bandH, sz * 1.15);
  head.add(band);
  for (const dy of [bandH / 2, -bandH / 2]) {
    const rim = mesh(geo('beanieRim', () => new THREE.TorusGeometry(1, 0.05, 6, 28)), spec.beanie, 0, base + 0.004 + dy, -0.01);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(sx * 1.11, sz * 1.16, 0.3);
    head.add(rim);
  }
  if (!daniel) {
    head.add(mesh(geo('pompom', () => new THREE.IcosahedronGeometry(0.048, 2)), spec.beanie, 0, base + sy * 1.0 + 0.025, -0.01));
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
    geo(`${spec.name}-coat`, () => new THREE.LatheGeometry(b.coat.map(([r, y]) => new THREE.Vector2(r, y)), 28)),
    spec.coat,
    0,
    0,
    0,
    { side: THREE.DoubleSide },
  );
  coat.scale.z = b.coatDepth;
  body.add(coat);

  // Ombros arredondados.
  for (const side of [-1, 1]) {
    body.add(mesh(geo('shoulder', () => new THREE.SphereGeometry(0.068, 12, 10)), spec.coat, b.shoulderX * side * 0.93, b.shoulderY - 0.015, 0));
  }
  // Botões e cinto.
  for (const y of b.buttons) {
    const z = radiusAt(b.coat, y) * b.coatDepth + 0.004;
    body.add(mesh(geo('button', () => new THREE.SphereGeometry(0.013, 8, 6)), spec.coatDetail, 0, y, z));
  }
  if (b.belt) {
    const belt = mesh(geo(`${spec.name}-belt`, () => new THREE.TorusGeometry(1, 0.1, 6, 28)), 0x8e1527, 0, b.belt, 0);
    belt.rotation.x = Math.PI / 2;
    const r = radiusAt(b.coat, b.belt) + 0.006;
    belt.scale.set(r, r * b.coatDepth, 0.16);
    body.add(belt);
    body.add(mesh(geo('buckle', () => new THREE.BoxGeometry(0.04, 0.032, 0.012)), spec.coatDetail, 0, b.belt, r * b.coatDepth + 0.01));
  }

  // Pescoço e cachecol (duas voltas e a ponta caindo na frente).
  body.add(mesh(geo('neck', () => new THREE.CylinderGeometry(0.05, 0.055, 0.14, 12)), spec.skin, 0, b.headY - 0.2, 0));
  const top = b.coat[b.coat.length - 2][1];
  const loop1 = mesh(geo('scarfLoop', () => new THREE.TorusGeometry(0.085, 0.042, 10, 22)), spec.scarf, 0, top + 0.01, 0.005);
  loop1.rotation.x = Math.PI / 2;
  loop1.scale.set(1, 0.88, 1);
  const loop2 = mesh(geo('scarfLoop2', () => new THREE.TorusGeometry(0.1, 0.04, 10, 22)), spec.scarf, 0, top - 0.035, 0.008);
  loop2.rotation.set(Math.PI / 2 + 0.12, 0, 0);
  loop2.scale.set(1.05, 0.85, 1);
  body.add(loop1, loop2);
  const tail = tube([[0.05, top - 0.02, 0.1], [0.06, top - 0.12, 0.135], [0.055, top - 0.26, radiusAt(b.coat, top - 0.26) * b.coatDepth + 0.02]], 0.03, spec.scarf);
  tail.scale.x = 1.4;
  body.add(tail);

  if (spec.style === 'marta') {
    // Colar com pingente de coração vermelho, por cima do casaco.
    const y = top - 0.13;
    const heart = mesh(geo('pendant', () => createHeartGeometry(0.018)), 0xd8233f, -0.03, y, radiusAt(b.coat, y) * b.coatDepth + 0.012, { glow: 0.35 });
    body.add(heart);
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
  const shoe = limb(0.05, 0.13, spec.shoes);
  shoe.rotation.x = Math.PI / 2;
  shoe.position.set(0, -0.03, 0.04);
  shoe.scale.x = 1.15;
  foot.add(shoe);
  foot.add(mesh(geo('sole', () => new THREE.BoxGeometry(0.11, 0.022, 0.24)), spec.soles, 0, -0.07, 0.04));
  if (spec.style === 'marta') {
    foot.add(mesh(geo('bootShaft', () => new THREE.CylinderGeometry(0.068, 0.062, 0.16, 14)), spec.shoes, 0, 0.05, 0));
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
  // Punho do casaco e mão (palma voltada para o corpo, polegar para a frente).
  const cuff = mesh(geo('cuff', () => new THREE.TorusGeometry(0.047, 0.012, 6, 14)), spec.coat, 0, -b.forearm + 0.02, 0);
  cuff.rotation.x = Math.PI / 2;
  elbow.add(cuff);
  const hand = new THREE.Group();
  hand.position.y = -b.forearm;
  elbow.add(hand);
  const palm = mesh(geo('palm', () => new THREE.SphereGeometry(1, 12, 10)), spec.skin, 0, -0.05, 0);
  palm.scale.set(0.028, 0.05, 0.04);
  hand.add(palm);
  const thumb = limb(0.013, 0.03, spec.skin);
  thumb.position.set(0, -0.035, 0.035);
  thumb.rotation.x = 0.6;
  hand.add(thumb);
  return { shoulder, elbow, side };
}

// ---------- personagem ----------

// Cabeça um pouco maior que a realista, no estilo de avatar.
const HEAD_SCALE = 1.14;
const HEAD_LIFT = 0.025;
const LEG_DROP = 0.1;

export function createCharacter(spec) {
  const group = new THREE.Group();
  group.scale.setScalar(spec.scale);
  group.name = spec.name;

  const body = new THREE.Group(); // tudo que sobe e desce ao andar
  group.add(body);

  // Pernas mais curtas que as de uma pessoa real (proporção de avatar):
  // tronco, braços e cabeça descem LEG_DROP e as pernas encolhem o mesmo tanto.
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
  head.add(new THREE.Mesh(headGeometry(spec, 'head', () => new THREE.SphereGeometry(1, 36, 26)), mat(spec.skin)));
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
      for (const e of eyes) e.lid.rotation.x = e.open + lidClose * 1.55;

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
