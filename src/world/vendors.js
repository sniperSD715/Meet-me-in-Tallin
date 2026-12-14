import * as THREE from 'three';
import { STALL } from './market.js';

// Atendentes das barracas, no estilo simples da multidão (cápsula + esfera),
// com idade, cabelo, barba, roupa e chapéu da ficha (stallsConfig.js).
// Cada peça é um InstancedMesh (um desenho por tipo de peça para todos).
// A animação parada só roda quando a barraca está perto da câmera.

const ANIM_RADIUS = 14;
const VENDOR_Z = -1.2;

// ---------- peças (coordenadas do atendente: pés em y = 0, frente +z) ----------
// bone: 'root' (corpo), 'head', 'armL', 'armR'. Pivôs: cabeça (0, 1.36, 0),
// ombros (±0.3, 1.18, 0).
const HEAD_P = new THREE.Vector3(0, 1.36, 0);
const SHOULDER = 0.3;
const SHOULDER_Y = 1.18;

const g = {
  sphere: (r, w = 10, h = 8, tS = 0, tL = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, tS, tL),
};

// Cada geometria é criada uma vez e reaproveitada (instâncias).
const PARTS = {
  body: { bone: 'root', make: () => new THREE.CapsuleGeometry(0.26, 0.72, 2, 8).translate(0, 0.74, 0) },
  vest: { bone: 'root', make: () => new THREE.CylinderGeometry(0.27, 0.29, 0.42, 9, 1, true).translate(0, 1.0, 0) },
  apron: { bone: 'root', make: () => new THREE.BoxGeometry(0.4, 0.62, 0.03).translate(0, 0.78, 0.26) },
  band: { bone: 'root', make: () => new THREE.CylinderGeometry(0.275, 0.275, 0.08, 9, 1, true).translate(0, 1.05, 0) },
  buttons: { bone: 'root', make: () => mergeAll([0.95, 0.8, 0.65].map((y) => g.sphere(0.022, 5, 4).translate(0, y, 0.265))) },
  scarf: { bone: 'root', make: () => mergeAll([new THREE.TorusGeometry(0.17, 0.06, 5, 10).rotateX(Math.PI / 2).translate(0, 1.22, 0), new THREE.BoxGeometry(0.09, 0.3, 0.04).translate(0.08, 1.05, 0.22)]) },
  shawl: { bone: 'root', make: () => new THREE.ConeGeometry(0.4, 0.38, 9, 1, true).translate(0, 1.08, 0) },
  collar: { bone: 'root', make: () => new THREE.TorusGeometry(0.2, 0.08, 5, 10).rotateX(Math.PI / 2).translate(0, 1.2, 0) },
  stool: { bone: 'root', make: () => new THREE.CylinderGeometry(0.2, 0.2, 0.06, 8).translate(0, 0.42, -0.05) },
  arm: { bone: 'arm', make: () => new THREE.CapsuleGeometry(0.065, 0.36, 1, 5).translate(0, -0.22, 0) },
  hand: { bone: 'arm', make: () => g.sphere(0.06, 6, 4).translate(0, -0.46, 0) },
  head: { bone: 'head', make: () => g.sphere(0.17, 10, 7).translate(0, 0.13, 0) },
  eyes: { bone: 'head', make: () => mergeAll([-0.06, 0.06].map((x) => g.sphere(0.022, 5, 4).translate(x, 0.16, 0.152))) },
  cheeks: { bone: 'head', make: () => mergeAll([-0.09, 0.09].map((x) => g.sphere(0.035, 6, 4).scale(1, 0.7, 0.4).translate(x, 0.09, 0.14))) },
  nose: { bone: 'head', make: () => g.sphere(0.03, 6, 4).translate(0, 0.11, 0.17) },
  earrings: { bone: 'head', make: () => mergeAll([-0.17, 0.17].map((x) => g.sphere(0.018, 5, 4).translate(x, 0.06, 0))) },
  glasses: { bone: 'head', make: () => mergeAll([...[-0.065, 0.065].map((x) => new THREE.TorusGeometry(0.042, 0.008, 3, 10).translate(x, 0.16, 0.168)), new THREE.BoxGeometry(0.05, 0.01, 0.01).translate(0, 0.165, 0.17)]) },
  // Cabelo.
  hairCap: { bone: 'head', make: () => g.sphere(0.182, 10, 4, 0, Math.PI * 0.55).rotateX(-0.25).translate(0, 0.15, -0.01) },
  hairBun: { bone: 'head', make: () => g.sphere(0.08, 8, 6).translate(0, 0.3, -0.1) },
  hairBraid: { bone: 'head', make: () => mergeAll([0, 1, 2].map((i) => g.sphere(0.05, 6, 4).translate(0, 0.02 - i * 0.09, -0.17 - i * 0.015))) },
  hairPony: { bone: 'head', make: () => new THREE.CapsuleGeometry(0.05, 0.2, 2, 6).rotateX(0.3).translate(0, 0.08, -0.2) },
  hairBob: { bone: 'head', make: () => new THREE.CylinderGeometry(0.19, 0.2, 0.2, 12, 1, true, Math.PI * 0.28, Math.PI * 1.44).translate(0, 0.1, -0.01) },
  hairLong: { bone: 'head', make: () => new THREE.BoxGeometry(0.34, 0.42, 0.08).translate(0, -0.04, -0.14) },
  hairCurly: { bone: 'head', make: () => new THREE.IcosahedronGeometry(0.21, 1).scale(1, 0.85, 1).translate(0, 0.2, -0.04) },
  hairMessy: { bone: 'head', make: () => new THREE.IcosahedronGeometry(0.195, 0).translate(0, 0.22, -0.02) },
  hairSpiky: { bone: 'head', make: () => mergeAll([-0.08, 0, 0.08].map((x, i) => new THREE.ConeGeometry(0.06, 0.14, 5).rotateZ(-x * 3).translate(x, 0.3 + (i === 1 ? 0.02 : 0), 0))) },
  hairFringe: { bone: 'head', make: () => new THREE.TorusGeometry(0.17, 0.035, 4, 12, Math.PI * 1.2).rotateX(Math.PI / 2).rotateY(Math.PI * 0.4 + Math.PI).translate(0, 0.1, 0) },
  // Barba.
  beardFull: { bone: 'head', make: () => g.sphere(0.175, 8, 3, Math.PI * 0.52, Math.PI * 0.4).rotateX(0.35).translate(0, 0.12, 0.015) },
  beardLong: { bone: 'head', make: () => new THREE.ConeGeometry(0.12, 0.3, 8).rotateX(Math.PI).translate(0, -0.08, 0.1) },
  mustache: { bone: 'head', make: () => new THREE.CapsuleGeometry(0.018, 0.08, 2, 5).rotateZ(Math.PI / 2).translate(0, 0.075, 0.165) },
  stubble: { bone: 'head', make: () => g.sphere(0.173, 8, 2, Math.PI * 0.55, Math.PI * 0.3).rotateX(0.35).translate(0, 0.13, 0.01) },
  // Chapéus.
  beanie: { bone: 'head', make: () => mergeAll([g.sphere(0.19, 10, 3, 0, Math.PI / 2).translate(0, 0.2, 0), new THREE.CylinderGeometry(0.195, 0.195, 0.07, 10, 1, true).translate(0, 0.22, 0)]) },
  pompom: { bone: 'head', make: () => new THREE.IcosahedronGeometry(0.06, 1).translate(0, 0.42, 0) },
  earflaps: { bone: 'head', make: () => mergeAll([-1, 1].map((s) => new THREE.BoxGeometry(0.04, 0.15, 0.1).translate(s * 0.18, 0.12, 0))) },
  fur: { bone: 'head', make: () => new THREE.CylinderGeometry(0.2, 0.2, 0.2, 12).translate(0, 0.32, 0) },
  headband: { bone: 'head', make: () => new THREE.TorusGeometry(0.18, 0.03, 4, 14).rotateX(Math.PI / 2 - 0.2).translate(0, 0.24, -0.01) },
  earmuffs: { bone: 'head', make: () => mergeAll([new THREE.TorusGeometry(0.19, 0.015, 3, 10, Math.PI).translate(0, 0.14, 0), ...[-1, 1].map((s) => g.sphere(0.06, 8, 6).translate(s * 0.185, 0.12, 0))]) },
  beret: { bone: 'head', make: () => g.sphere(0.21, 12, 6).scale(1, 0.35, 1).rotateZ(0.2).translate(0.02, 0.29, 0) },
  headscarf: { bone: 'head', make: () => mergeAll([g.sphere(0.195, 12, 7, 0, Math.PI * 0.62).translate(0, 0.14, -0.01), new THREE.ConeGeometry(0.06, 0.12, 5).translate(0, 0.0, -0.18)]) },
};

function mergeAll(list) {
  const geos = list.map((x) => (x.index ? x.toNonIndexed() : x));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const total = geos.reduce((n, x) => n + x.attributes[name].array.length, 0);
    const arr = new Float32Array(total);
    let o = 0;
    for (const x of geos) {
      arr.set(x.attributes[name].array, o);
      o += x.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  return out;
}

// Pose de cada animação parada: ângulo do braço para a frente e para o lado.
// f(t) devolve [rArmFwd, rArmSide, lArmFwd, lArmSide, headYaw, headPitch, bob].
const ANIMS = {
  stir: (t) => [1.1 + 0.15 * Math.sin(t * 3), 0.25 + 0.25 * Math.cos(t * 3), 0.2, -0.1, 0.15 * Math.sin(t * 0.7), 0.25, 0],
  decorate: (t) => [1.15 + 0.08 * Math.sin(t * 6), 0.3, 1.0, -0.35, 0.1 * Math.sin(t * 0.5), 0.35, 0],
  flip: (t) => [0.9 + 0.35 * Math.max(0, Math.sin(t * 2.2)) ** 4, 0.2, 0.7, -0.2, 0, 0.3, 0],
  wrap: (t) => [1.0 + 0.2 * Math.sin(t * 2.5), 0.35, 1.0 + 0.2 * Math.sin(t * 2.5 + 1.5), -0.35, 0.1 * Math.sin(t * 0.6), 0.3, 0],
  hold: (t) => [1.35 + 0.05 * Math.sin(t * 1.5), 0.15 + 0.1 * Math.sin(t * 0.8), 0.1, -0.1, 0.25 * Math.sin(t * 0.8), 0.05, 0],
  light: (t) => [1.2 + 0.06 * Math.sin(t * 1.2), 0.1, 0.5, -0.15, 0.2 * Math.sin(t * 0.4), 0.2, 0],
  paint: (t) => [1.15 + 0.05 * Math.sin(t * 7), 0.2 + 0.1 * Math.sin(t * 3.5), 0.9, -0.3, 0, 0.35, 0],
  cream: (t) => [1.0 + 0.35 * Math.abs(Math.sin(t * 2)), 0.1, 0.9, -0.2, 0, 0.25, 0],
  knit: (t) => [1.05 + 0.08 * Math.sin(t * 9), 0.35, 1.05 + 0.08 * Math.sin(t * 9 + 2), -0.35, 0, 0.4, 0],
  tryhat: (t) => {
    const k = Math.max(0, Math.sin(t * 0.6)) ** 3;
    return [0.3 + 2.4 * k, 0.4 + 0.2 * k, 0.3 + 2.4 * k, -0.4 - 0.2 * k, 0, -0.1 * k, 0];
  },
  stamp: (t) => {
    const k = Math.max(0, Math.sin(t * 2.4));
    return [0.8 + 0.6 * k, 0.15, 0.7, -0.2, 0, 0.3, -0.01 * k];
  },
  sand: (t) => [1.0 + 0.12 * Math.sin(t * 6), 0.15 + 0.12 * Math.sin(t * 6), 0.8, -0.2, 0, 0.3, 0],
  carve: (t) => [1.0 + 0.06 * Math.sin(t * 5), 0.2 + 0.06 * Math.cos(t * 5), 1.0, -0.3, 0, 0.35, 0],
  fold: (t) => [0.9 + 0.3 * Math.sin(t * 1.8), 0.35 + 0.2 * Math.sin(t * 1.8), 0.9 + 0.3 * Math.sin(t * 1.8), -0.35 - 0.2 * Math.sin(t * 1.8), 0, 0.25, 0],
  arrange: (t) => [1.1 + 0.1 * Math.sin(t * 1.3), 0.3 * Math.sin(t * 0.7), 0.4, -0.1, 0.35 * Math.sin(t * 0.7), 0.1, 0],
};

const HAIR_PARTS = {
  short: ['hairCap'],
  bun: ['hairCap', 'hairBun'],
  braid: ['hairCap', 'hairBraid'],
  ponytail: ['hairCap', 'hairPony'],
  bob: ['hairCap', 'hairBob'],
  long: ['hairCap', 'hairLong'],
  curly: ['hairCurly'],
  messy: ['hairMessy'],
  spiky: ['hairCap', 'hairSpiky'],
  bald: ['hairFringe'],
};
const BEARD_PARTS = { full: ['beardFull', 'mustache'], long: ['beardLong', 'mustache'], mustache: ['mustache'], stubble: ['stubble'] };
const HAT_PARTS = {
  beanie: ['beanie'],
  pompom: ['beanie', 'pompom'],
  earflap: ['beanie', 'earflaps'],
  fur: ['fur'],
  headband: ['headband'],
  earmuff: ['earmuffs'],
  beret: ['beret'],
  scarf: ['headscarf'],
  none: [],
};
// Chapéu que cobre a cabeça: o cabelo de cima não precisa aparecer.
const HAT_COVERS = new Set(['beanie', 'pompom', 'earflap', 'fur', 'scarf']);

/**
 * matrices: { id: Matrix4 } das barracas; configs: STALLS.
 * Retorna { group, update(dt, t, camPos), heads: { id: Vector3 }, triangles }.
 */
export function createVendors(matrices, configs) {
  const vendors = [];
  const uses = {}; // part -> [{ v, color, side }]
  const use = (part, v, color, side = 0) => (uses[part] ??= []).push({ v, color, side });
  for (const [id, sm] of Object.entries(matrices)) {
    const spec = configs[id].vendor;
    if (!spec) continue;
    const tall = (spec.tall ?? 1) * (spec.age > 60 ? 0.97 : 1);
    const build = spec.build ?? 1;
    const seated = !!spec.seated;
    // Atrás do balcão: a altura sobe um pouco para a cabeça aparecer.
    const base = new THREE.Matrix4().multiplyMatrices(sm, new THREE.Matrix4().compose(
      new THREE.Vector3(0, seated ? -0.18 : 0.08, VENDOR_Z),
      new THREE.Quaternion(),
      new THREE.Vector3(build * 1.05, tall * 1.05, build * 1.05),
    ));
    const v = { id, spec, base, anim: ANIMS[spec.anim] ?? ANIMS.hold, phase: Math.random() * 10, pos: new THREE.Vector3(0, 1.4, VENDOR_Z).applyMatrix4(sm), matrices: {} };
    vendors.push(v);
    const skin = spec.skin;
    use('body', v, spec.coat);
    if (spec.vest) use('vest', v, spec.vest);
    if (spec.apron) use('apron', v, spec.apron);
    if (spec.sweaterPattern) use('band', v, spec.sweaterPattern);
    if (spec.buttons) use('buttons', v, spec.buttons);
    if (spec.scarf) use('scarf', v, spec.scarf);
    if (spec.shawl) use('shawl', v, spec.shawl);
    if (spec.collar) use('collar', v, spec.collar);
    if (seated) use('stool', v, 0x6a4630);
    for (const side of [-1, 1]) {
      use('arm', v, spec.coat, side);
      use('hand', v, spec.gloves ?? skin, side);
    }
    use('head', v, skin);
    use('eyes', v, 0x2a1e18);
    use('nose', v, new THREE.Color(skin).multiplyScalar(0.93).getHex());
    if (spec.cheeks || spec.freckles) use('cheeks', v, 0xf08a8a);
    if (spec.earrings) use('earrings', v, 0xe8c060);
    if (spec.glasses) use('glasses', v, 0x2a2a2c);
    const hatStyle = spec.hat?.style ?? 'none';
    for (const p of HAIR_PARTS[spec.hair?.style] ?? []) {
      if (p === 'hairCap' && HAT_COVERS.has(hatStyle)) continue;
      use(p, v, spec.hair.color);
    }
    if (spec.beard) for (const p of BEARD_PARTS[spec.beard.style] ?? []) use(p, v, spec.beard.color);
    for (const p of HAT_PARTS[hatStyle] ?? []) use(p, v, p === 'pompom' ? 0xffffff : spec.hat.color);
  }

  const group = new THREE.Group();
  const meshes = [];
  let triangles = 0;
  const col = new THREE.Color();
  for (const [part, list] of Object.entries(uses)) {
    const def = PARTS[part];
    const geo = def.make();
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: part === 'glasses' ? 0.3 : 0.8 }), list.length);
    list.forEach((u, i) => mesh.setColorAt(i, col.setHex(u.color)));
    mesh.frustumCulled = false;
    group.add(mesh);
    meshes.push({ mesh, bone: def.bone, list });
    triangles += ((geo.index ? geo.index.count : geo.attributes.position.count) / 3) * list.length;
  }

  // Matrizes dos ossos de cada atendente para um instante t.
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const tmp = new THREE.Matrix4();
  function pose(v, t) {
    const [rf, rs, lf, ls, yaw, pitch, bob] = v.anim(t + v.phase);
    const breathe = 1 + 0.012 * Math.sin((t + v.phase) * 1.6);
    const root = (v.matrices.root ??= new THREE.Matrix4());
    root.copy(v.base).multiply(tmp.makeTranslation(0, bob, 0)).multiply(new THREE.Matrix4().makeScale(1, breathe, 1));
    const head = (v.matrices.head ??= new THREE.Matrix4());
    head.copy(root).multiply(tmp.compose(HEAD_P, q.setFromEuler(e.set(pitch * 0.5, yaw, 0)), one));
    for (const side of [-1, 1]) {
      const [fwd, out] = side > 0 ? [rf, rs] : [lf, ls];
      const key = side > 0 ? 'armR' : 'armL';
      const m = (v.matrices[key] ??= new THREE.Matrix4());
      m.copy(root).multiply(tmp.compose(new THREE.Vector3(side * SHOULDER, SHOULDER_Y, 0), q.setFromEuler(e.set(-fwd, 0, side * Math.abs(out) * 0.6 + side * 0.08, 'XZY')), one));
    }
  }
  function write(onlyNear, camPos) {
    for (const { mesh, bone, list } of meshes) {
      let changed = false;
      list.forEach((u, i) => {
        if (onlyNear && !u.v.near) return;
        const key = bone === 'arm' ? (u.side > 0 ? 'armR' : 'armL') : bone;
        mesh.setMatrixAt(i, u.v.matrices[key]);
        changed = true;
      });
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    }
  }
  vendors.forEach((v) => pose(v, 0));
  write(false);

  const heads = {};
  for (const v of vendors) heads[v.id] = new THREE.Vector3(0, 1.9, 0).applyMatrix4(v.base);

  return {
    group,
    heads,
    triangles: Math.round(triangles),
    update(dt, t, camPos) {
      let any = false;
      for (const v of vendors) {
        v.near = v.pos.distanceToSquared(camPos) < ANIM_RADIUS * ANIM_RADIUS;
        if (v.near) {
          pose(v, t);
          any = true;
        }
      }
      if (any) write(true);
    },
  };
}
