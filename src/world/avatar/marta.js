import * as THREE from 'three';
import { sweep, ss, spring, skinnedMesh, mergeSweeps, mergeStatic } from './rig.js';
import { makeRig, attach, jointPos, skinSweep, buildNeck, buildHand, folds, armDir } from './body.js';
import { createHeadKit, buildSkull, buildEyes, buildBrows, buildNose, buildEars, buildMouth, blush, geoCache } from './head.js';
import { clothMat, plainMat, goldMat, dotsTexture, hairTexture, mat } from './materials.js';

// Marta — reconstrução 3D do avatar do Snapchat dela:
// cabelo loiro claro, liso e bem comprido (com física), sobrancelhas grossas
// cinza-amarronzadas, óculos escuros retos, gargalhada com dentes e língua,
// pele clara com blush, macacão de palhaço (lado direito amarelo com bolinhas
// azuis, esquerdo vermelho), gola e punhos de babado, pompons azuis, sapatos
// de palhaço e chapéu de festa com pompom dourado.

export const MARTA_LOOK = {
  skin: 0xf7cdb8,
  hair: 0xd8b67e,
  hairLight: '#f0d7a4',
  hairDark: '#b48f58',
  brows: 0x6f635b,
  iris: 0x6f8fa8,
  lips: 0xb27270,
  yellow: 0xf3cd2c,
  blue: 0x2c5fd2,
  red: 0xd4262d,
  shoeRed: 0xd8212a,
  sole: 0x5a1a1a,
};

// Proporções de Sim (ver daniel.js): corpo ampliado, cabeça ~1/6,5 da altura.
export const BODY_SCALE = 1.1;
const HS = 0.58; // escala da cabeça
export const MARTA_DIMS = {
  ankleY: 0.08,
  kneeY: 0.43,
  hipY: 0.785,
  hipX: 0.085,
  pelvisY: 0.83,
  waistY: 0.955,
  chestY: 1.1,
  shoulderY: 1.265,
  shoulderX: 0.16,
  clavX: 0.065,
  neckY: 1.35,
  headY: 1.395,
  headUp: 0.098,
  upperArm: 0.27,
  forearm: 0.235,
  armAngle: 0.22,
};

const HEAD_SIZE = [0.148, 0.185, 0.17];

// Correntes de ossos do cabelo comprido (atrás e dos lados), presas à cabeça.
const CHAIN_Y = [-0.03, -0.17, -0.31, -0.45]; // altura dos ossos (relativa ao centro da cabeça)
const CHAINS = {
  B: { x: [0, 0, 0, 0], z: [-0.11, -0.15, -0.155, -0.155] },
  L: { x: [0.1, 0.2, 0.215, 0.215], z: [-0.04, -0.07, -0.08, -0.08] },
  R: { x: [-0.1, -0.2, -0.215, -0.215], z: [-0.04, -0.07, -0.08, -0.08] },
};
function hairJoints(d) {
  const cy = d.headY + d.headUp;
  const J = {};
  for (const [k, c] of Object.entries(CHAINS)) {
    let parent = 'head';
    for (let i = 0; i < 4; i++) {
      const name = `hair${k}${i}`;
      J[name] = { parent, pos: [c.x[i], cy + CHAIN_Y[i], c.z[i]] };
      parent = name;
    }
  }
  return J;
}

function table(rows, y) {
  if (y <= rows[0][0]) return rows[0].slice(1);
  for (let i = 0; i < rows.length - 1; i++) {
    const [y0, ...a] = rows[i];
    const [y1, ...b] = rows[i + 1];
    if (y <= y1) {
      const t = ss(0, 1, (y - y0) / (y1 - y0));
      return a.map((v, k) => v + (b[k] - v) * t);
    }
  }
  return rows[rows.length - 1].slice(1);
}

// Ajusta o U da textura pela volta da peça (bolinhas redondas, do mesmo tamanho).
function scaleU(g, meters) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * meters);
  return g;
}

// ---------- cabeça ----------

function buildHead(rig, L) {
  const d = rig.d;
  const kit = createHeadKit({ size: HEAD_SIZE, jaw: 0.27, chin: 0.06, cheek: 0.07, crown: 0.08, flat: 0.8 });
  const head = new THREE.Group();
  head.position.set(0, d.headUp, 0.01);
  head.scale.setScalar(HS);

  head.add(buildSkull(kit, L.skin));
  const eyes = buildEyes(kit, { x: 0.37, y: 0.03, r: 0.029, iris: L.iris, skin: L.skin, linerWidth: 0.14, flick: true, almond: 1.3, open: -0.36, crease: true, lashes: 0.75 });
  eyes.eyes.forEach((e) => head.add(e.eye));
  const brows = buildBrows(kit, {
    points: [[0.13, 0.29], [0.3, 0.37], [0.5, 0.385], [0.67, 0.3]],
    width: 0.012,
    depth: 0.005,
    color: L.brows,
    taper: true,
  });
  head.add(brows.group);
  head.add(buildNose(kit, { skin: L.skin, tipY: -0.2, tipW: 0.016, tipLift: 0.024, bridgeLen: 0.26 }));
  head.add(buildEars(kit, { skin: L.skin, y: -0.02, size: [0.018, 0.042, 0.03] }));
  const mouth = buildMouth(kit, {
    W: 0.38,
    yc: -0.42,
    closed: { u: -0.46, l: -0.468 },
    open: { u: -0.448, l: -0.69 },
    teeth: 0.085,
    tongue: 0.11,
    lipU: 0.016,
    lipL: 0.03,
    lips: L.lips,
  });
  head.add(mouth.group);
  head.add(blush(kit, 0.52, -0.25, 0xf08a8a, 0.32));

  // Óculos escuros retos (topo reto, entalhe no nariz) com hastes.
  const glasses = new THREE.Group();
  const front = [];
  for (let i = 0; i <= 16; i++) {
    const x = -0.84 + (1.68 * i) / 16;
    const p = kit.facePoint(x, 0.06, 0.03 + 0.012 * (1 - Math.abs(x)));
    front.push(p.toArray());
  }
  const shades = mat('shades', () => new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.15, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }));
  glasses.add(
    new THREE.Mesh(
      sweep({
        points: front,
        smooth: 60,
        radial: 24,
        step: 0.004,
        profile: (u) => {
          const notch = Math.exp(-((u - 0.5) ** 2) / (2 * 0.035 ** 2));
          const h = 0.043 * (1 - 0.5 * notch) * (0.8 + 0.2 * ss(0, 0.06, u) * ss(1, 0.94, u));
          return { rx: h, rz: 0.008, p: 8, dy: 0.043 - h };
        },
        capStart: true,
        capEnd: true,
      }),
      shades,
    ),
  );
  for (const side of [-1, 1]) {
    const a = kit.facePoint(0.84 * side, 0.06, 0.02);
    glasses.add(
      new THREE.Mesh(
        sweep({
          points: [a.toArray(), [side * HEAD_SIZE[0] * 1.04, 0.02, -0.02], [side * HEAD_SIZE[0] * 1.0, 0.0, -0.09]],
          smooth: 12,
          radial: 8,
          step: 0.006,
          profile: () => ({ rx: 0.005, rz: 0.003 }),
          zRef: [1, 0, 0],
        }),
        shades,
      ),
    );
  }
  head.add(glasses);

  // Chapéu de festa: cone amarelo com bolinhas vermelhas e azuis e pompom dourado.
  const hat = new THREE.Group();
  hat.position.set(-0.05, HEAD_SIZE[1] * 0.93, 0.02);
  hat.rotation.set(0.12, 0, 0.32);
  const dots = dotsTexture('#f4cf2e', ['#d6262d', '#2c5fd2'], 3);
  const cone = new THREE.Mesh(
    geoCache('hatCone', () => new THREE.ConeGeometry(0.068, 0.19, 40, 1, true)),
    mat('hatMat', () => new THREE.MeshStandardMaterial({ map: dots, roughness: 0.6, side: THREE.DoubleSide })),
  );
  cone.position.y = 0.095;
  hat.add(cone);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.006, 8, 40), plainMat(0xf4cf2e, 0.6));
  rim.rotation.x = Math.PI / 2;
  hat.add(rim);
  // Pompom de franjinhas douradas.
  const tinsel = new THREE.IcosahedronGeometry(1, 2);
  const tp = tinsel.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(tp, i);
    const k = 1 + 0.35 * Math.abs(Math.sin(v.x * 23) * Math.cos(v.y * 19 + v.z * 13));
    tp.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  tinsel.computeVertexNormals();
  const pom = new THREE.Mesh(tinsel, goldMat());
  pom.scale.setScalar(0.03);
  pom.position.y = 0.2;
  hat.add(pom);
  head.add(hat);

  attach(rig, 'head', head, jointPos(rig, 'head'));
  return { head, eyes, brows, mouth, kit, pom };
}

// ---------- cabelo ----------

function buildHair(rig, L, kit) {
  const d = rig.d;
  const center = new THREE.Vector3(0, d.headY + d.headUp, 0.01);
  const [sx, sy, sz] = HEAD_SIZE.map((v) => v * HS);
  const shoulderTop = d.shoulderY + 0.04 - center.y; // altura do ombro (relativa ao centro da cabeça)

  // Casca: cobre tudo menos o rosto (com risca no meio e volume no topo).
  const density = (x, y, z) => {
    const ax = Math.abs(x);
    const front = ss(0.15, 0.5, z);
    const face = ss(0.8, 0.68, ax) * ss(0.6, 0.5, y + 0.05 * (1 - ax));
    return 1 - face * front;
  };
  const shellGeo = kit.shell({ density, skin: L.skin, color: L.hair, grow: 1.06 });
  const shell = new THREE.Mesh(shellGeo, mat('marta-hairshell', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })));
  shell.scale.setScalar(HS);
  attach(rig, 'head', shell, center);

  // Mechas compridas presas à cabeça e às correntes (física), numa malha só.
  const hairMat = clothMat(0xffffff, { rough: 0.45, bump: 0.6, map: hairTexture('#d8b67e', L.hairLight, L.hairDark) });
  const weights = (a) => (u, x, y, z) => {
    const ly = y - center.y;
    const s = Math.sin(a);
    const c = Math.cos(a);
    let wl = Math.max(0, s) ** 2;
    let wr = Math.max(0, -s) ** 2;
    let wb = Math.max(0, -c) ** 2 + 0.05;
    const sum = wl + wr + wb;
    wl /= sum;
    wr /= sum;
    wb /= sum;
    if (ly > CHAIN_Y[0]) {
      const k = ss(0.04, CHAIN_Y[0], ly);
      return [['head', 1 - k], ['hairL0', k * wl], ['hairR0', k * wr], ['hairB0', k * wb]];
    }
    let i = 0;
    while (i < CHAIN_Y.length - 1 && ly < CHAIN_Y[i + 1]) i++;
    const t = i < CHAIN_Y.length - 1 ? Math.min(1, (CHAIN_Y[i] - ly) / (CHAIN_Y[i] - CHAIN_Y[i + 1])) : 0;
    const j = Math.min(i + 1, 3);
    const out = [];
    for (const [ch, w] of [['L', wl], ['R', wr], ['B', wb]]) {
      out.push([`hair${ch}${i}`, w * (1 - t)], [`hair${ch}${j}`, w * t]);
    }
    return out;
  };
  const geos = [];
  const P = (x, y, z) => [center.x + x, center.y + y, center.z + z];
  // Atrás e dos lados (caem por trás e por fora dos ombros, até o meio das costas).
  const N = 20;
  for (let i = 0; i < N; i++) {
    const a = Math.PI * (0.5 + i / (N - 1));
    const s0 = Math.sin(a);
    const c0 = Math.cos(a);
    const len = 0.52 + 0.04 * Math.sin(i * 2.7) - 0.05 * Math.abs(c0);
    const pts = [
      P(s0 * sx * 0.55, sy * 0.9, c0 * sz * 0.5),
      P(s0 * sx * 1.06, sy * 0.35, c0 * sz * 1.07),
      P(s0 * sx * 1.12, -sy * 0.45, c0 * sz * 1.1 - 0.005),
      P(s0 * 0.235, shoulderTop, c0 * 0.17 - 0.03),
      P(s0 * 0.228, shoulderTop - (len + shoulderTop) * 0.55, c0 * 0.16 - 0.045),
      P(s0 * 0.21, -len, c0 * 0.15 - 0.055),
    ];
    geos.push(
      sweep({
        index: rig.index,
        points: pts,
        bones: Array(pts.length - 1).fill('head'),
        weights: weights(a),
        radial: 8,
        step: 0.03,
        zRef: [s0, 0, c0],
        profile: (u) => ({ rx: 0.05 * (1 - 0.55 * ss(0.75, 1, u)) * (0.7 + 0.3 * ss(0, 0.15, u)), rz: 0.012 * (1 - 0.5 * u) + 0.004 }),
        capEnd: true,
      }),
    );
  }
  // Mechas que emolduram o rosto (da risca, passando pelas têmporas, até o ombro).
  for (const side of [-1, 1]) {
    for (const dy of [0, -0.03]) {
      const pts = [
        kit.facePoint(0.08 * side, 0.62, 0.012).multiplyScalar(HS),
        kit.facePoint(0.5 * side, 0.52 + dy, 0.018).multiplyScalar(HS),
        kit.facePoint(0.86 * side, 0.12 + dy, 0.024).multiplyScalar(HS),
        new THREE.Vector3(side * sx * 1.15, -0.07 + dy, 0.02),
        new THREE.Vector3(side * 0.2, shoulderTop, -0.01),
        new THREE.Vector3(side * 0.22, shoulderTop - 0.15 + dy, -0.03),
      ].map((p) => p.clone().add(center).toArray());
      geos.push(
        sweep({
          index: rig.index,
          points: pts,
          bones: Array(pts.length - 1).fill('head'),
          weights: weights((side > 0 ? 0.45 : -0.45) * Math.PI),
          radial: 8,
          step: 0.02,
          zRef: [side, 0, 0.6],
          profile: (u) => ({ rx: 0.032 * (0.6 + 0.4 * ss(0, 0.2, u)) * (1 - 0.5 * ss(0.8, 1, u)), rz: 0.01 }),
          capStart: true,
          capEnd: true,
        }),
      );
    }
  }
  rig.group.add(skinnedMesh(mergeSweeps(geos), hairMat, rig.skeleton));

  // Física: cada corrente balança com molas (gravidade + inércia do corpo).
  const chains = ['L', 'B', 'R'].map((k) => ({
    k,
    bones: [0, 1, 2, 3].map((i) => rig.bones[`hair${k}${i}`]),
    sx: [0, 1, 2, 3].map(() => spring(38, 6)),
    sz: [0, 1, 2, 3].map(() => spring(38, 6)),
  }));
  const qh = new THREE.Quaternion();
  const g = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const now = new THREE.Vector3();
  const vel = new THREE.Vector3();
  let first = true;
  return function secondary(dt) {
    if (dt <= 0) return;
    const head = rig.bones.head;
    head.getWorldQuaternion(qh);
    head.getWorldPosition(now);
    if (first) {
      prev.copy(now);
      first = false;
    }
    vel.copy(now).sub(prev).divideScalar(dt).applyQuaternion(qh.clone().invert());
    prev.copy(now);
    g.set(0, -1, 0).applyQuaternion(qh.clone().invert());
    const gx = Math.atan2(-g.z, -g.y); // inclinação frente/trás
    const gz = Math.atan2(g.x, -g.y); // inclinação para os lados
    for (const ch of chains) {
      let tx = gx * 0.85 + vel.z * 0.35;
      let tz = gz * 0.85 - vel.x * 0.35;
      // O cabelo não entra no corpo: atrás não vai para a frente; dos lados não vai para dentro.
      if (ch.k === 'B') tx = Math.max(tx, -0.05);
      if (ch.k === 'L') tz = Math.max(tz, -0.05);
      if (ch.k === 'R') tz = Math.min(tz, 0.05);
      let lagX = 0;
      let lagZ = 0;
      ch.bones.forEach((b, i) => {
        const targetX = i === 0 ? tx : lagX * 0.45;
        const targetZ = i === 0 ? tz : lagZ * 0.45;
        const x = ch.sx[i].step(targetX, dt);
        const z = ch.sz[i].step(targetZ, dt);
        b.rotation.set(x, 0, z);
        lagX = (i === 0 ? x - tx : x - targetX) * -1;
        lagZ = (i === 0 ? z - tz : z - targetZ) * -1;
      });
    }
  };
}

// ---------- corpo e roupa de palhaço ----------

function ruffle({ rIn, rOut, n, amp, droop, zScale = 1, color, trim }) {
  const segs = n * 8;
  const rings = 5;
  const pos = [];
  const idx = [];
  for (let j = 0; j <= rings; j++) {
    const r = rIn + ((rOut - rIn) * j) / rings;
    const k = j / rings;
    for (let i = 0; i <= segs; i++) {
      const f = (i / segs) * Math.PI * 2;
      const wave = Math.sin(n * f) * amp * k;
      const rr = r + wave * 0.4;
      pos.push(Math.sin(f) * rr, -(r - rIn) * droop + wave, Math.cos(f) * rr * zScale);
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * (segs + 1) + i;
      idx.push(a, a + 1, a + segs + 1, a + 1, a + segs + 2, a + segs + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(g, clothMat(color, { rough: 0.7, bump: 0.6 })));
  if (trim) {
    const edge = [];
    for (let i = 0; i <= segs; i++) {
      const f = (i / segs) * Math.PI * 2;
      const wave = Math.sin(n * f) * amp;
      const rr = rOut + wave * 0.4;
      edge.push([Math.sin(f) * rr, -(rOut - rIn) * droop + wave, Math.cos(f) * rr * zScale]);
    }
    group.add(new THREE.Mesh(sweep({ points: edge, radial: 5, step: 0.012, zRef: [0, 1, 0], profile: () => ({ rx: 0.0026, rz: 0.0026 }) }), plainMat(trim, 0.6)));
  }
  return group;
}

function fuzzyBall(r, color) {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const k = 1 + 0.12 * Math.sin(v.x * 31) * Math.sin(v.y * 27) * Math.sin(v.z * 29);
    p.setXYZ(i, v.x * k * r, v.y * k * r, v.z * k * r);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, plainMat(color, 0.95));
}

function buildBody(rig, L) {
  const d = rig.d;
  const g = rig.group;
  buildNeck(rig, L.skin, 0.045);

  const TILE = 0.3; // tamanho do padrão de bolinhas (m)
  const dots = dotsTexture('#f3cd2c', ['#2c5fd2'], 3);
  const yellowMat = mat('clownYellow', () => {
    const m = clothMat(0xffffff, { rough: 0.7, bump: 0.8, map: dots }).clone();
    m.map = dots;
    m.userData.shared = true;
    return m;
  });
  dots.repeat.set(1 / TILE, 1 / TILE);
  const redMat = clothMat(L.red, { rough: 0.7, bump: 0.8 });

  // Tronco em duas metades (dela: direita amarela com bolinhas, esquerda vermelha).
  const rows = [
    [0.735, 0.158, 0.118, 0],
    [0.83, 0.168, 0.124, 0],
    [0.95, 0.146, 0.104, 0],
    [1.08, 0.158, 0.112, 0.01],
    [1.2, 0.172, 0.104, 0.006],
    [1.27, 0.166, 0.094, 0],
    [1.31, 0.11, 0.078, 0],
    [1.345, 0.058, 0.052, 0],
  ];
  const torsoW = (y, x) => {
    const k = 0.55 * ss(0.84, 0.74, y) * ss(0.0, 0.07, Math.abs(x));
    const tS = ss(0.9, 1.0, y);
    const tC = ss(1.04, 1.14, y);
    const sh = 0.35 * ss(0.1, 0.17, Math.abs(x)) * ss(1.17, 1.27, y);
    const rest = 1 - k - sh;
    return [
      [x > 0 ? 'thigh_L' : 'thigh_R', k],
      [x > 0 ? 'shoulder_L' : 'shoulder_R', sh],
      ['hips', rest * (1 - tS)],
      ['spine', rest * tS * (1 - tC)],
      ['chest', rest * tS * tC],
    ];
  };
  const torso = (arc, material, dotsOn) => {
    const opts = {
      points: [[0, 0.735, 0], [0, 0.95, 0], [0, 1.1, 0], [0, 1.345, 0]],
      bones: ['hips', 'spine', 'chest'],
      radial: 18,
      step: 0.02,
      arc,
      profile: (u, th) => {
        const y = 0.735 + u * (1.345 - 0.735);
        const [rx, rz, dz] = table(rows, y);
        const f = folds(th, u, 0.02, 6, 10);
        return { rx: rx * f, rz: rz * f, p: 2.2, dz };
      },
      weights: (u, x, y) => torsoW(y, x),
      capStart: true,
    };
    const m = skinSweep(rig, material, opts);
    if (dotsOn) scaleU(m.geometry, Math.PI * 0.14);
    return m;
  };
  g.add(torso([-Math.PI / 2, Math.PI / 2], redMat, false));
  g.add(torso([Math.PI / 2, (Math.PI * 3) / 2], yellowMat, true));

  // Pernas largas e mangas (cada lado na sua cor).
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const material = side > 0 ? redMat : yellowMat;
    const hip = jointPos(rig, `thigh_${s}`).toArray();
    const knee = jointPos(rig, `shin_${s}`).toArray();
    const ankle = jointPos(rig, `foot_${s}`).toArray();
    const leg = skinSweep(rig, material, {
      points: [[side * 0.08, 0.88, 0], hip, knee, ankle, [ankle[0], 0.07, 0.01]],
      bones: ['hips', `thigh_${s}`, `shin_${s}`, `shin_${s}`],
      radial: 20,
      step: 0.022,
      blend: 0.07,
      profile: (u, th) => {
        const r = 0.1 - 0.012 * ss(0.1, 0.5, u) - 0.018 * ss(0.85, 1, u);
        const f = folds(th, u, 0.035, 5, 18);
        return { rx: r * f, rz: r * 0.96 * f };
      },
    });
    if (side < 0) scaleU(leg.geometry, 2 * Math.PI * 0.09);
    g.add(leg);

    const dir = armDir(d, side);
    const a = jointPos(rig, `arm_${s}`).toArray();
    const e = jointPos(rig, `forearm_${s}`).toArray();
    const w = jointPos(rig, `hand_${s}`).toArray();
    const sleeve = skinSweep(rig, material, {
      points: [[side * 0.09, 1.235, 0], a, e, w.map((v, i) => v - dir[i] * 0.01)],
      bones: [`shoulder_${s}`, `arm_${s}`, `forearm_${s}`],
      radial: 16,
      step: 0.022,
      blend: 0.06,
      profile: (u, th) => {
        const r = u < 0.2 ? 0.066 : 0.064 - 0.014 * ss(0.2, 0.95, u);
        const f = folds(th, u, 0.03, 4, 14);
        return { rx: r * f, rz: r * 0.94 * f };
      },
    });
    if (side < 0) scaleU(sleeve.geometry, 2 * Math.PI * 0.058);
    g.add(sleeve);

    // Babados azuis no punho e no tornozelo.
    const cuff = ruffle({ rIn: 0.045, rOut: 0.078, n: 11, amp: 0.012, droop: 0.5, color: L.blue });
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...dir));
    cuff.position.set(...w.map((v, i) => v - dir[i] * 0.035));
    attach(rig, `forearm_${s}`, cuff);
    const ankleRuffle = ruffle({ rIn: 0.07, rOut: 0.11, n: 13, amp: 0.016, droop: 0.65, color: L.blue });
    ankleRuffle.position.set(ankle[0], 0.135, 0.005);
    attach(rig, `shin_${s}`, ankleRuffle);
  }

  // Gola de babado amarela com borda azul.
  const collar = ruffle({ rIn: 0.043, rOut: 0.15, n: 18, amp: 0.02, droop: 0.16, zScale: 0.85, color: L.yellow, trim: L.blue });
  collar.position.set(0, 1.352, 0.005);
  attach(rig, 'chest', collar);

  // Pompons azuis no meio da frente.
  for (const y of [1.2, 1.08, 0.96, 0.84]) {
    const [, rz, dz] = table(rows, y);
    const pom = fuzzyBall(0.027, L.blue);
    pom.position.set(0, y, rz + dz + 0.012);
    attach(rig, y > 1.05 ? 'chest' : y > 0.92 ? 'spine' : 'hips', pom);
  }

  // Sapatos de palhaço: bico vermelho redondo, cano amarelo e cadarço azul.
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const x = side * d.hipX;
    const shoe = new THREE.Group();
    const toe = new THREE.Mesh(geoCache('clownToe', () => new THREE.SphereGeometry(1, 20, 14)), plainMat(L.shoeRed, 0.3));
    toe.scale.set(0.072, 0.055, 0.085);
    toe.position.set(x, 0.05, 0.13);
    shoe.add(toe);
    shoe.add(
      new THREE.Mesh(
        sweep({
          points: [[x, 0.07, -0.06], [x, 0.08, 0.02], [x, 0.065, 0.09]],
          radial: 16,
          step: 0.02,
          zRef: [0, 1, 0],
          profile: (u) => ({ rx: 0.052, rz: 0.05 - 0.01 * u, p: 2.4 }),
          capStart: true,
          capEnd: true,
        }),
        plainMat(L.yellow, 0.5),
      ),
    );
    shoe.add(
      new THREE.Mesh(
        sweep({
          points: [[x, 0.015, -0.07], [x, 0.012, 0.08], [x, 0.016, 0.21]],
          radial: 16,
          step: 0.02,
          zRef: [0, 1, 0],
          profile: (u) => ({ rx: 0.058 + 0.02 * ss(0.5, 0.85, u), rz: 0.014, p: 3 }),
          capStart: true,
          capEnd: true,
        }),
        plainMat(L.sole, 0.7),
      ),
    );
    const lace = [];
    for (let i = 0; i <= 6; i++) lace.push([x + (i % 2 ? 0.025 : -0.025), 0.105 - i * 0.004, -0.0 + i * 0.013]);
    shoe.add(new THREE.Mesh(sweep({ points: lace, radial: 6, step: 0.004, profile: () => ({ rx: 0.004, rz: 0.004 }) }), plainMat(L.blue, 0.6)));
    attach(rig, `foot_${s}`, shoe);
  }

  const handOpts = { skin: L.skin, palmLen: 0.076, palmW: 0.072, palmT: 0.027, fr: 0.0092, seg: [0.039, 0.025, 0.02] };
  return { L: buildHand(rig, 1, handOpts), R: buildHand(rig, -1, handOpts) };
}

export function createMarta() {
  const rig = makeRig(MARTA_DIMS, hairJoints(MARTA_DIMS));
  const L = MARTA_LOOK;
  const hands = buildBody(rig, L);
  const face = buildHead(rig, L);
  const secondary = buildHair(rig, L, face.kit);
  return { name: 'marta', rig, hands, face, look: L, secondary, bodyScale: BODY_SCALE };
}
