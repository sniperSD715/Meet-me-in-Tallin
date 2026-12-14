import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sweep, ss, gauss, skinnedMesh, mergeSweeps, mergeStatic } from './rig.js';
import { makeRig, attach, jointPos, skinSweep, buildNeck, buildHand, folds, armDir } from './body.js';
import { createHeadKit, buildSkull, buildEyes, buildBrows, buildNose, buildEars, buildMouth, blush, geoCache } from './head.js';
import { skinMat, clothMat, plainMat, goldMat, gemMat, hairTexture, mat } from './materials.js';

// Daniel — reconstrução 3D do avatar do Snapchat dele:
// cabelo castanho-escuro curto penteado para cima, sobrancelhas grossas, olhos
// castanhos amendoados, nariz de ponta larga, orelhas aparentes, bigode fino
// com pontas curvadas, sorriso largo com dentes, cavanhaque com entalhe,
// camisa branca de botão, calça cargo cinza-clara, tênis branco e coroa dourada.

export const DANIEL_LOOK = {
  skin: 0xeaa886,
  hair: 0x3e2f28,
  hairLight: 0x5c463a,
  hairDark: 0x2a1f1a,
  beard: 0x2d221c,
  brows: 0x3a2a22,
  iris: 0x5b3622,
  lips: 0xb8685f,
  shirt: 0xf4f2ec,
  pants: 0xa9adb4,
  pocket: 0x9ea2a9,
  shoe: 0xf6f6f6,
  sole: 0xe2e2e2,
  stripe: 0x2a2e38,
};

// Medidas (metros, antes de BODY_SCALE). Proporções de Sim: o corpo é
// ampliado por BODY_SCALE e a cabeça fica em HEAD_SCALE (~1/6,5 da altura).
export const BODY_SCALE = 1.1;
const HEAD_SCALE = 0.6;
export const DANIEL_DIMS = {
  ankleY: 0.085,
  kneeY: 0.45,
  hipY: 0.82,
  hipX: 0.088,
  pelvisY: 0.87,
  waistY: 0.98,
  chestY: 1.15,
  shoulderY: 1.33,
  shoulderX: 0.18,
  clavX: 0.07,
  neckY: 1.415,
  headY: 1.465,
  headUp: 0.1, // centro da cabeça acima do osso
  upperArm: 0.29,
  forearm: 0.25,
  armAngle: 0.2,
  hemY: 0.8,
};

// Interpolação suave por tabela [[y, a, b, ...], ...] (y crescente).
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

// ---------- cabeça ----------

function buildHead(rig, L) {
  const d = rig.d;
  const kit = createHeadKit({ size: [0.152, 0.2, 0.176], jaw: 0.34, chin: 0.11, cheek: 0.035, crown: 0.08, flat: 0.8 });
  const head = new THREE.Group();
  head.position.set(0, d.headUp, 0.012);
  head.scale.setScalar(HEAD_SCALE);

  head.add(buildSkull(kit, L.skin));
  const eyes = buildEyes(kit, { x: 0.37, y: 0.02, r: 0.028, iris: L.iris, skin: L.skin, linerWidth: 0.12, almond: 1.32, open: -0.34, crease: true, lashes: 0.28 });
  eyes.eyes.forEach((e) => head.add(e.eye));
  const brows = buildBrows(kit, {
    points: [[0.13, 0.25], [0.3, 0.31], [0.48, 0.31], [0.64, 0.25]],
    width: 0.0115,
    depth: 0.005,
    color: L.brows,
    taper: true,
  });
  head.add(brows.group);
  head.add(buildNose(kit, { skin: L.skin, tipY: -0.21, tipW: 0.017, tipLift: 0.028, bridgeLen: 0.32 }));
  head.add(buildEars(kit, { skin: L.skin, y: -0.02, size: [0.022, 0.05, 0.034] }));
  const mouth = buildMouth(kit, {
    W: 0.35,
    yc: -0.43,
    closed: { u: -0.47, l: -0.475 },
    open: { u: -0.462, l: -0.63 },
    teeth: 0.09,
    lipU: 0.014,
    lipL: 0.026,
    lips: L.lips,
  });
  head.add(mouth.group);

  // Bochechas rosadas.
  head.add(blush(kit, 0.5, -0.24, 0xe98c7c, 0.22));

  // Cabelo curto: casca com entradas nas têmporas, costeleta curta e nuca;
  // cavanhaque na mesma técnica (borda que se funde na pele).
  const hairDensity = (x, y, z) => {
    const ax = Math.abs(x);
    const front = ss(0.0, 0.45, z);
    const hairline = 0.5 + 0.06 * Math.cos(ax * 6) - 0.55 * ss(0.62, 0.95, ax);
    const tFront = ss(hairline - 0.035, hairline + 0.035, y);
    const tBack = ss(-0.62, -0.5, y);
    let t = tBack + (tFront - tBack) * front;
    if (ax > 0.82) t *= 1 - gauss(y + 0.04, 0.12) * gauss(z, 0.3); // orelhas livres
    return t;
  };
  const shellHair = new THREE.Mesh(
    kit.shell({ density: hairDensity, skin: L.skin, color: L.hair, grow: 1.018 }),
    mat('dan-hairshell', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })),
  );
  head.add(shellHair);

  const goatee = (x, y, z) => {
    if (z < 0.15) return 0;
    const ax = Math.abs(x);
    const w = 0.1 + 0.24 * ss(-0.66, -0.86, y);
    let t = ss(w + 0.02, w - 0.02, ax) * ss(-0.63, -0.68, y);
    // Entalhe em V no meio de baixo.
    const notch = 0.07 * ss(-0.86, -0.97, y);
    if (notch > 0.003) t *= ss(notch - 0.012, notch + 0.012, ax);
    return t * 0.98;
  };
  head.add(
    new THREE.Mesh(
      kit.shell({ density: goatee, skin: L.skin, color: L.beard, grow: 1.012, res: [160, 96] }),
      mat('dan-goatee', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })),
    ),
  );

  // Bigode fino, largo, com as pontas curvadas para cima.
  const stache = [[-0.43, -0.3], [-0.39, -0.37], [-0.26, -0.405], [-0.09, -0.4], [0, -0.392], [0.09, -0.4], [0.26, -0.405], [0.39, -0.37], [0.43, -0.3]];
  head.add(
    new THREE.Mesh(
      sweep({
        points: stache.map(([x, y]) => kit.facePoint(x, y, 0.006).toArray()),
        smooth: 40,
        radial: 12,
        step: 0.004,
        profile: (u) => {
          const w = 0.0062 * (0.3 + 0.7 * Math.sin(Math.PI * u) ** 0.7);
          return { rx: w, rz: w * 0.6 };
        },
        capStart: true,
        capEnd: true,
      }),
      plainMat(L.beard, 0.7),
    ),
  );

  // Volume do topete: mechas penteadas para cima e para trás.
  const hairMat = mat('dan-hairclump', () => {
    const m = new THREE.MeshStandardMaterial({ map: hairTexture('#3e2f28', '#6a5242', '#241a15'), roughness: 0.5 });
    return m;
  });
  const [sx, sy, sz] = kit.p.size;
  for (let i = 0; i < 9; i++) {
    const x = -0.5 + i / 8;
    const start = kit.facePoint(x * 0.92, 0.6 + 0.05 * Math.cos(x * 6), 0.004);
    const pts = [
      start.toArray(),
      [x * sx * 0.95, sy * 1.02, sz * 0.55],
      [x * sx * 0.85, sy * 1.06, sz * 0.05],
      [x * sx * 0.75, sy * 0.86, -sz * 0.6],
    ];
    head.add(
      new THREE.Mesh(
        sweep({
          points: pts,
          smooth: 24,
          radial: 12,
          step: 0.01,
          zRef: [0, 1, 0],
          profile: (u) => {
            const w = 0.045 * (0.25 + 0.75 * ss(0, 0.25, u)) * (1 - 0.4 * ss(0.6, 1, u));
            return { rx: w, rz: 0.022 * ss(0, 0.2, u) * (1 - 0.6 * u) + 0.003 };
          },
          capStart: true,
          capEnd: true,
        }),
        hairMat,
      ),
    );
  }

  head.add(buildCrown(kit));
  mergeStatic(head);

  attach(rig, 'head', head, jointPos(rig, 'head'));
  return { head, eyes, brows, mouth, kit };
}

// Coroa dourada: aro, pontas com bolinhas e pedras (vermelha na frente).
function buildCrown(kit) {
  const [sx, sy, sz] = kit.p.size;
  const crown = new THREE.Group();
  crown.position.set(0, sy * 0.62, -0.01);
  crown.rotation.x = -0.16;
  const rx = sx * 0.98;
  const rz = sz * 1.0;
  const gold = goldMat();
  // Aro (anel oval com espessura).
  const band = new THREE.Mesh(
    sweep({
      points: Array.from({ length: 41 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2;
        return [Math.sin(a) * rx, 0, Math.cos(a) * rz];
      }),
      radial: 8,
      step: 0.01,
      zRef: [0, 1, 0],
      profile: () => ({ rx: 0.008, rz: 0.03, p: 6 }),
    }),
    gold,
  );
  crown.add(band);
  // Frisos em cima e embaixo do aro.
  for (const y of [-0.03, 0.03]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 48), gold);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(rx + 0.004, rz + 0.004, 1);
    rim.position.y = y;
    crown.add(rim);
  }
  // Pontas.
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = Math.sin(a) * rx;
    const z = Math.cos(a) * rz;
    // Ponta: pirâmide de 4 faces achatada no sentido do raio (lâmina do aro).
    const spikeGeo = new THREE.ConeGeometry(0.03, 0.075, 4, 1)
      .applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 4))
      .applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.3))
      .applyMatrix4(new THREE.Matrix4().makeRotationY(a))
      .applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0.065, z));
    crown.add(new THREE.Mesh(spikeGeo, gold));
    const ball = new THREE.Mesh(geoCache('crownBall', () => new THREE.SphereGeometry(0.011, 10, 8)), gold);
    ball.position.set(x * 1.0, 0.108, z * 1.0);
    crown.add(ball);
  }
  // Pedras: rubi grande na frente, safiras e esmeraldas em volta.
  const gems = [
    [0, 0xd0122e, 0.024, 0.03],
    [0.45, 0x1f5ad6, 0.012, 0.012],
    [-0.45, 0x1f5ad6, 0.012, 0.012],
    [0.9, 0x1d9a5b, 0.012, 0.012],
    [-0.9, 0x1d9a5b, 0.012, 0.012],
    [1.4, 0x1f5ad6, 0.011, 0.011],
    [-1.4, 0x1f5ad6, 0.011, 0.011],
    [2.0, 0x1d9a5b, 0.011, 0.011],
    [-2.0, 0x1d9a5b, 0.011, 0.011],
    [2.6, 0x1f5ad6, 0.011, 0.011],
    [-2.6, 0x1f5ad6, 0.011, 0.011],
  ];
  for (const [a, color, w, h] of gems) {
    const gem = new THREE.Mesh(geoCache('gem', () => new THREE.SphereGeometry(1, 14, 10)), gemMat(color));
    gem.scale.set(w, h, 0.008);
    gem.position.set(Math.sin(a) * (rx + 0.008), 0, Math.cos(a) * (rz + 0.008));
    gem.rotation.y = a;
    crown.add(gem);
    if (a === 0) {
      const setting = new THREE.Mesh(geoCache('gemSet', () => new THREE.TorusGeometry(1, 0.18, 8, 24)), gold);
      setting.scale.set(w * 1.05, h * 1.05, 0.01);
      setting.position.copy(gem.position);
      crown.add(setting);
    }
  }
  return mergeStatic(crown);
}

// ---------- corpo e roupas ----------

function buildBody(rig, L) {
  const d = rig.d;
  const g = rig.group;
  // Peças do mesmo material viram uma malha só (menos chamadas de desenho).
  const pieces = new Map();
  const collect = (material, opts) => {
    if (!pieces.has(material)) pieces.set(material, []);
    pieces.get(material).push(sweep({ index: rig.index, ...opts }));
  };

  buildNeck(rig, L.skin, 0.052);

  // Camisa branca (tronco). Na barra, cada lado acompanha um pouco a coxa.
  const shirtRows = [
    // y, rx, rz, dz
    [0.79, 0.178, 0.128, 0.0],
    [0.9, 0.172, 0.122, 0.0],
    [0.98, 0.166, 0.116, 0.0],
    [1.1, 0.178, 0.122, 0.008],
    [1.2, 0.19, 0.124, 0.01],
    [1.29, 0.2, 0.112, 0.0],
    [1.35, 0.165, 0.1, 0.0],
    [1.4, 0.08, 0.072, 0.0],
  ];
  const torsoW = (y, x) => {
    const k = 0.45 * ss(0.92, 0.79, y) * ss(0.01, 0.08, Math.abs(x));
    const tS = ss(0.93, 1.03, y);
    const tC = ss(1.08, 1.18, y);
    const sh = 0.35 * ss(0.12, 0.2, Math.abs(x)) * ss(1.22, 1.32, y);
    const rest = 1 - k - sh;
    return [
      [x > 0 ? 'thigh_L' : 'thigh_R', k],
      [x > 0 ? 'shoulder_L' : 'shoulder_R', sh],
      ['hips', rest * (1 - tS)],
      ['spine', rest * tS * (1 - tC)],
      ['chest', rest * tS * tC],
    ];
  };
  const shirt = clothMat(L.shirt, { rough: 0.75, bump: 1.4 });
  collect(shirt, {
      points: [[0, d.hemY, 0], [0, 1.0, 0], [0, 1.2, 0], [0, 1.41, 0]],
      bones: ['hips', 'spine', 'chest'],
      radial: 32,
      step: 0.02,
      profile: (u, th) => {
        const y = d.hemY + u * (1.41 - d.hemY);
        const [rx, rz, dz] = table(shirtRows, y);
        const f = folds(th, u, 0.018, 6, 11);
        return { rx: rx * f, rz: rz * f, p: 2.3, dz };
      },
      weights: (u, x, y) => torsoW(y, x),
    });
  // Carcela com botões.
  const frontZ = (y) => {
    const [, rz, dz] = table(shirtRows, y);
    return rz + dz;
  };
  const placket = [];
  for (let y = d.hemY + 0.01; y <= 1.34; y += 0.03) placket.push([0.006, y, frontZ(y) + 0.002]);
  g.add(
    skinSweep(rig, clothMat(0xebe8df, { rough: 0.7 }), {
      points: placket,
      bones: Array(placket.length - 1).fill('chest'),
      radial: 6,
      profile: () => ({ rx: 0.013, rz: 0.003 }),
      weights: (u, x, y) => torsoW(y, x),
    }),
  );
  for (const y of [0.86, 0.97, 1.08, 1.19, 1.29]) {
    const b = new THREE.Mesh(geoCache('shirtBtn', () => new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 16)), plainMat(0xe6e2d8, 0.3));
    b.rotation.x = Math.PI / 2;
    b.position.set(0.006, y, frontZ(y) + 0.006);
    attach(rig, y > 1.08 ? 'chest' : y > 0.95 ? 'spine' : 'hips', b);
  }

  // Gola: pé da gola em volta do pescoço e as duas pontas abertas.
  const collar = new THREE.Group();
  const collarPts = Array.from({ length: 23 }, (_, i) => {
    const a = 0.75 + (i / 22) * (Math.PI * 2 - 1.5);
    return [Math.sin(a) * 0.076, 1.405 + 0.008 * Math.cos(a), Math.cos(a) * 0.068 - 0.006];
  });
  collar.add(
    new THREE.Mesh(
      sweep({ points: collarPts, radial: 8, step: 0.01, zRef: [0, 1, 0], profile: () => ({ rx: 0.004, rz: 0.011, p: 4 }), capStart: true, capEnd: true }),
      shirt,
    ),
  );
  for (const side of [-1, 1]) {
    collar.add(
      new THREE.Mesh(
        sweep({
          points: [[side * 0.068, 1.41, 0.05], [side * 0.088, 1.385, 0.098], [side * 0.075, 1.345, 0.122]],
          radial: 8,
          step: 0.008,
          profile: (u) => ({ rx: 0.034 * (1 - 0.85 * u) + 0.004, rz: 0.004, p: 4 }),
          capStart: true,
          capEnd: true,
        }),
        shirt,
      ),
    );
  }
  attach(rig, 'chest', collar);

  // Mangas compridas (de dentro do tronco até o punho).
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const dir = armDir(d, side);
    const a = jointPos(rig, `arm_${s}`).toArray();
    const e = jointPos(rig, `forearm_${s}`).toArray();
    const w = jointPos(rig, `hand_${s}`).toArray();
    const cuff = w.map((v, i) => v - dir[i] * 0.005);
    collect(shirt, {
        points: [[side * 0.1, 1.3, 0], a, e, cuff],
        bones: [`shoulder_${s}`, `arm_${s}`, `forearm_${s}`],
        radial: 18,
        step: 0.022,
        blend: 0.06,
        profile: (u, th) => {
          const r = u < 0.2 ? 0.07 : 0.068 - 0.02 * ss(0.2, 0.95, u) + 0.006 * ss(0.9, 0.97, u);
          const f = folds(th, u, 0.03, 4, 14);
          return { rx: r * f, rz: r * 0.92 * f };
        },
      });
  }

  // Calça cargo cinza-clara, larga e acetinada.
  const pants = clothMat(L.pants, { rough: 0.42, bump: 2.2 });
  const pelvisW = (u, x, y) => {
    const k = 0.5 * ss(0.84, 0.74, y) * ss(0.0, 0.06, Math.abs(x));
    return [[x > 0 ? 'thigh_L' : 'thigh_R', k], ['hips', (1 - k) * (1 - ss(0.95, 1.0, y))], ['spine', (1 - k) * ss(0.95, 1.0, y)]];
  };
  collect(pants, {
      points: [[0, 0.8, 0], [0, 0.9, 0], [0, 0.99, 0]],
      bones: ['hips', 'hips'],
      radial: 24,
      profile: (u) => ({ rx: (0.155 - 0.012 * u) * (0.85 + 0.15 * ss(0, 0.3, u)), rz: 0.11 * (0.9 + 0.1 * ss(0, 0.3, u)), p: 2.4 }),
      weights: pelvisW,
    });
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const hip = jointPos(rig, `thigh_${s}`).toArray();
    const knee = jointPos(rig, `shin_${s}`).toArray();
    const ankle = jointPos(rig, `foot_${s}`).toArray();
    collect(pants, {
        points: [[side * 0.075, 0.9, 0], hip, knee, ankle, [ankle[0], 0.035, 0.012]],
        bones: ['hips', `thigh_${s}`, `shin_${s}`, `shin_${s}`],
        radial: 22,
        step: 0.022,
        blend: 0.07,
        profile: (u, th) => {
          // Nasce estreita dentro da pélvis (não sai pela camisa) e abre na coxa.
          const r = (0.07 + 0.034 * ss(0, 0.1, u)) - 0.02 * ss(0.1, 0.5, u) + 0.006 * ss(0.85, 1, u);
          // Tecido amontoando perto do tornozelo.
          const f = folds(th, u, 0.025 + 0.04 * ss(0.75, 1, u), 5, 22);
          return { rx: r * f, rz: r * 0.95 * f };
        },
      });
    // Bolsos laterais com lapela (acima do joelho).
    const pocket = new THREE.Group();
    const body = new THREE.Mesh(geoCache('cargoPocket', () => new RoundedBoxGeometry(0.022, 0.14, 0.11, 3, 0.008)), clothMat(L.pocket, { rough: 0.45, bump: 1.5 }));
    const flap = new THREE.Mesh(geoCache('cargoFlap', () => new RoundedBoxGeometry(0.026, 0.035, 0.115, 3, 0.008)), clothMat(L.pocket, { rough: 0.45, bump: 1.5 }));
    flap.position.y = 0.07;
    pocket.add(body, flap);
    pocket.position.set(side * (d.hipX + 0.088), 0.6, 0.0);
    pocket.rotation.z = side * 0.03;
    attach(rig, `thigh_${s}`, mergeStatic(pocket));
  }

  // Tênis brancos com faixa lateral escura (genérica) e cadarço.
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const x = side * d.hipX;
    const shoe = new THREE.Group();
    const upper = sweep({
      points: [[x, 0.075, -0.06], [x, 0.088, 0.02], [x, 0.07, 0.12], [x, 0.045, 0.19]],
      radial: 16,
      step: 0.02,
      zRef: [0, 1, 0],
      profile: (u) => ({ rx: 0.05 - 0.008 * u + 0.004 * Math.sin(Math.PI * u), rz: 0.048 - 0.02 * u, p: 2.6 }),
      capStart: true,
      capEnd: true,
    });
    shoe.add(new THREE.Mesh(upper, plainMat(L.shoe, 0.45)));
    const sole = sweep({
      points: [[x, 0.018, -0.07], [x, 0.016, 0.06], [x, 0.018, 0.2]],
      radial: 16,
      step: 0.02,
      zRef: [0, 1, 0],
      profile: (u) => ({ rx: 0.056 - 0.006 * u, rz: 0.017, p: 3 }),
      capStart: true,
      capEnd: true,
    });
    shoe.add(new THREE.Mesh(sole, plainMat(L.sole, 0.6)));
    // Faixa lateral (arco simples), dos dois lados do pé.
    for (const out of [1, -1]) {
      const ox = x + out * 0.052;
      shoe.add(
        new THREE.Mesh(
          sweep({
            points: [[ox, 0.045, -0.04], [ox + out * 0.002, 0.07, 0.04], [ox - out * 0.004, 0.058, 0.11]],
            radial: 6,
            step: 0.015,
            profile: (u) => ({ rx: 0.006 * (1 - 0.7 * u) + 0.002, rz: 0.003 }),
            zRef: [1, 0, 0],
            capStart: true,
            capEnd: true,
          }),
          plainMat(L.stripe, 0.5),
        ),
      );
    }
    for (let i = 0; i < 3; i++) {
      const lace = new THREE.Mesh(geoCache('lace', () => new THREE.CapsuleGeometry(0.004, 0.05, 4, 8)), plainMat(0xffffff, 0.6));
      lace.rotation.z = Math.PI / 2;
      lace.position.set(x, 0.09 - i * 0.006, 0.03 + i * 0.03);
      shoe.add(lace);
    }
    attach(rig, `foot_${s}`, mergeStatic(shoe));
  }

  for (const [material, geos] of pieces) g.add(skinnedMesh(mergeSweeps(geos), material, rig.skeleton));

  // Mãos.
  const handOpts = { skin: L.skin, palmLen: 0.086, palmW: 0.084, palmT: 0.032, fr: 0.0105, seg: [0.042, 0.048] };
  return { L: buildHand(rig, 1, handOpts), R: buildHand(rig, -1, handOpts) };
}

export function createDaniel() {
  const rig = makeRig(DANIEL_DIMS);
  const L = DANIEL_LOOK;
  const hands = buildBody(rig, L);
  const face = buildHead(rig, L);
  return { name: 'daniel', rig, hands, face, look: L, bodyScale: BODY_SCALE };
}
