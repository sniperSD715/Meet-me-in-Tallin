import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Base técnica dos avatares: esqueleto, malhas contínuas presas aos ossos
// (skinning), cinemática inversa de 2 ossos e molas para movimento secundário.

// ---------- utilitários ----------

export const ss = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ---------- esqueleto ----------

// joints: { nome: { parent, pos: [x, y, z] } } em ordem (pais antes dos filhos),
// posições no espaço do personagem, pose de referência com rotações zeradas.
export function buildSkeleton(joints) {
  const bones = {};
  const names = Object.keys(joints);
  for (const name of names) {
    const j = joints[name];
    const b = new THREE.Bone();
    b.name = name;
    const pp = j.parent ? joints[j.parent].pos : [0, 0, 0];
    b.position.set(j.pos[0] - pp[0], j.pos[1] - pp[1], j.pos[2] - pp[2]);
    b.userData.rest = b.position.clone();
    if (j.parent) bones[j.parent].add(b);
    bones[name] = b;
  }
  const list = names.map((n) => bones[n]);
  const index = Object.fromEntries(names.map((n, i) => [n, i]));
  return { bones, list, index, root: bones[names[0]], joints };
}

// ---------- varredura (tubos com seção variável, com ou sem skinning) ----------

/**
 * Gera um tubo ao longo de uma polilinha.
 * opts.points: [[x,y,z], ...]   pontos (juntas) do caminho
 * opts.bones:  ['osso', ...]     um osso por segmento (skinning) — opcional
 * opts.index:  {osso: i}         índice dos ossos no esqueleto — com bones
 * opts.profile(u, theta) -> { rx, rz, p?, dx?, dy?, dz? }   u = 0..1 ao longo
 * opts.radial, opts.step, opts.arc [a0, a1], opts.capStart, opts.capEnd
 * opts.blend   distância de mistura de pesos/tangentes nas juntas
 * opts.weights(u, x, y, z) -> [[osso, peso], ...] opcional: substitui os pesos
 * opts.smooth  curva suave pelos pontos (só sem `bones`)
 */
export function sweep(opts) {
  // smooth: passa uma curva suave pelos pontos (sem quinas) antes de varrer.
  const pts = opts.smooth
    ? new THREE.CatmullRomCurve3(opts.points.map(V), false, 'centripetal').getPoints(opts.smooth === true ? 40 : opts.smooth)
    : opts.points.map(V);
  const radial = opts.radial ?? 20;
  const step = opts.step ?? 0.02;
  const blend = opts.blend ?? 0.05;
  const [a0, a1] = opts.arc ?? [0, Math.PI * 2];
  const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const zRef = V(opts.zRef ?? [0, 0, 1]);

  const segs = [];
  const cum = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = pts[i + 1].clone().sub(pts[i]);
    const len = d.length();
    segs.push({ dir: d.normalize(), len });
    cum.push(cum[i] + len);
  }
  const total = cum[cum.length - 1];
  const stations = Math.max(2, Math.ceil(total / step) + 1);

  const pos = [];
  const uv = [];
  const skinI = [];
  const skinW = [];
  const centers = [];
  const tangents = [];
  const skinned = !!opts.bones;

  const pushWeights = (list) => {
    const l = list.filter((w) => w[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = l.reduce((s, w) => s + w[1], 0) || 1;
    const idx = [0, 0, 0, 0];
    const wt = [0, 0, 0, 0];
    l.forEach((w, i) => {
      idx[i] = opts.index[w[0]];
      wt[i] = w[1] / sum;
    });
    skinI.push(...idx);
    skinW.push(...wt);
  };

  let prevX = null;
  for (let s = 0; s < stations; s++) {
    const d = (total * s) / (stations - 1);
    let k = 0;
    while (k < segs.length - 1 && d > cum[k + 1]) k++;
    const t = segs[k].len > 0 ? (d - cum[k]) / segs[k].len : 0;
    const c = pts[k].clone().lerp(pts[k + 1], Math.min(1, Math.max(0, t)));
    // Tangente suavizada perto das juntas.
    const T = segs[k].dir.clone();
    let wPrev = 0;
    let wNext = 0;
    if (k > 0 && d - cum[k] < blend) wPrev = 0.5 * (1 - ss(0, 1, (d - cum[k]) / blend));
    if (k < segs.length - 1 && cum[k + 1] - d < blend) wNext = 0.5 * (1 - ss(0, 1, (cum[k + 1] - d) / blend));
    if (wPrev) T.lerp(segs[k - 1].dir, wPrev).normalize();
    if (wNext) T.lerp(segs[k + 1].dir, wNext).normalize();
    const Z = zRef.clone().addScaledVector(T, -zRef.dot(T)).normalize();
    const X = new THREE.Vector3().crossVectors(Z, T).normalize();
    // Orientação contínua: decide o lado no primeiro anel e depois só segue
    // o anel anterior (sem torção quando a curva sobe ou desce).
    if (!prevX) {
      if (X.x < -0.2) X.negate();
    } else if (X.dot(prevX) < 0) X.negate();
    prevX = X.clone();
    centers.push(c);
    tangents.push(T);

    const u = d / total;
    for (let r = 0; r <= radial; r++) {
      const th = a0 + ((a1 - a0) * r) / radial;
      const pr = opts.profile(u, th);
      const p = pr.p ?? 2;
      const co = Math.cos(th);
      const si = Math.sin(th);
      const xr = pr.rx * Math.sign(co) * Math.abs(co) ** (2 / p);
      const zr = pr.rz * Math.sign(si) * Math.abs(si) ** (2 / p);
      const v = c.clone().addScaledVector(X, xr).addScaledVector(Z, zr);
      v.x += pr.dx ?? 0;
      v.y += pr.dy ?? 0;
      v.z += pr.dz ?? 0;
      pos.push(v.x, v.y, v.z);
      uv.push((th - a0) / (a1 - a0), d);
      if (skinned) {
        if (opts.weights) pushWeights(opts.weights(u, v.x, v.y, v.z));
        else {
          const list = [[opts.bones[k], 1 - wPrev - wNext]];
          if (wPrev) list.push([opts.bones[k - 1], wPrev]);
          if (wNext) list.push([opts.bones[k + 1], wNext]);
          pushWeights(list);
        }
      }
    }
  }

  const row = radial + 1;
  const idx = [];
  const tri = (a, b, c, out) => {
    // Garante a face voltada para fora.
    const pa = new THREE.Vector3(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
    const pb = new THREE.Vector3(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    const pc = new THREE.Vector3(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);
    const n = pb.clone().sub(pa).cross(pc.clone().sub(pa));
    if (n.dot(out(pa.add(pb).add(pc).divideScalar(3))) < 0) idx.push(a, c, b);
    else idx.push(a, b, c);
  };
  for (let s = 0; s < stations - 1; s++) {
    const c0 = centers[s];
    const c1 = centers[s + 1];
    const mid = c0.clone().add(c1).multiplyScalar(0.5);
    const out = (p) => p.clone().sub(mid);
    for (let r = 0; r < radial; r++) {
      const a = s * row + r;
      const b = (s + 1) * row + r;
      tri(a, b, a + 1, out);
      tri(a + 1, b, b + 1, out);
    }
  }
  const cap = (s, sign) => {
    const ci = pos.length / 3;
    const c = centers[s];
    pos.push(c.x, c.y, c.z);
    uv.push(0.5, 0);
    if (skinned) skinI.push(...skinI.slice(s * row * 4, s * row * 4 + 4)), skinW.push(...skinW.slice(s * row * 4, s * row * 4 + 4));
    const dir = tangents[s].clone().multiplyScalar(sign);
    for (let r = 0; r < radial; r++) tri(ci, s * row + r, s * row + r + 1, () => dir);
  };
  if (opts.capStart) cap(0, -1);
  if (opts.capEnd) cap(stations - 1, 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (skinned) {
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinI, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinW, 4));
  }
  g.setIndex(idx);
  g.computeVertexNormals();
  // Costura do tubo fechado: une as normais do primeiro e do último vértice do anel.
  if (full) {
    const n = g.attributes.normal;
    for (let s = 0; s < stations; s++) {
      const i0 = s * row;
      const i1 = s * row + radial;
      const nx = n.getX(i0) + n.getX(i1);
      const ny = n.getY(i0) + n.getY(i1);
      const nz = n.getZ(i0) + n.getZ(i1);
      const l = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(i0, nx / l, ny / l, nz / l);
      n.setXYZ(i1, nx / l, ny / l, nz / l);
    }
  }
  return g;
}

// Malha presa ao esqueleto.
export function skinnedMesh(geometry, material, skeleton) {
  const m = new THREE.SkinnedMesh(geometry, material);
  m.bind(skeleton);
  m.frustumCulled = false;
  return m;
}

// ---------- cinemática inversa de 2 ossos (braços) ----------

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _t = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _qw = new THREE.Quaternion();
const _qp = new THREE.Quaternion();

function rotateBoneToward(bone, from, to) {
  // Gira o osso (no espaço do mundo) para levar a direção `from` até `to`.
  _q.setFromUnitVectors(from, to);
  bone.getWorldQuaternion(_qw);
  _qw.premultiply(_q);
  bone.parent.getWorldQuaternion(_qp);
  bone.quaternion.copy(_qp.invert().multiply(_qw));
  bone.updateMatrixWorld(true);
}

/**
 * Leva a ponta (end) de upper -> lower -> end até target (mundo), com o
 * cotovelo dobrando para o lado de `pole` (mundo).
 */
export function solveTwoBone(upper, lower, end, target, pole, strength = 1) {
  upper.updateMatrixWorld(true);
  upper.getWorldPosition(_a);
  lower.getWorldPosition(_b);
  end.getWorldPosition(_c);
  const la = _a.distanceTo(_b);
  const lb = _b.distanceTo(_c);
  _t.copy(_c).lerp(target, strength);
  const dVec = _t.clone().sub(_a);
  const d = Math.min(dVec.length(), (la + lb) * 0.999);
  const dir = dVec.normalize();
  const cosA = (la * la + d * d - lb * lb) / (2 * la * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const bend = pole.clone().sub(_a);
  bend.addScaledVector(dir, -bend.dot(dir)).normalize();
  const elbow = _a.clone().addScaledVector(dir, la * cosA).addScaledVector(bend, la * sinA);
  // Osso de cima.
  rotateBoneToward(upper, _b.clone().sub(_a).normalize(), elbow.clone().sub(_a).normalize());
  // Osso de baixo.
  lower.getWorldPosition(_b);
  end.getWorldPosition(_c);
  const endTarget = _a.clone().addScaledVector(dir, d);
  rotateBoneToward(lower, _c.clone().sub(_b).normalize(), endTarget.sub(_b).normalize());
}

// ---------- mola amortecida (movimento secundário: cabelo, pompons) ----------

export function spring(stiffness = 60, damping = 9) {
  return {
    x: 0,
    v: 0,
    step(target, dt) {
      const a = stiffness * (target - this.x) - damping * this.v;
      this.v += a * dt;
      this.x += this.v * dt;
      return this.x;
    },
  };
}

// ---------- otimização: juntar malhas (menos chamadas de desenho) ----------


// Mantém só os atributos que todas as geometrias têm (requisito para juntar).
function compatible(geos) {
  const names = Object.keys(geos[0].attributes).filter((n) => geos.every((g) => g.attributes[n]));
  return geos.map((g) => {
    const out = g.index ? g.toNonIndexed() : g.clone();
    for (const n of Object.keys(out.attributes)) if (!names.includes(n)) out.deleteAttribute(n);
    out.morphAttributes = {};
    return out;
  });
}

// Junta várias geometrias de varredura (com skinning) numa só.
export function mergeSweeps(geos) {
  return mergeGeometries(geos, false);
}

/**
 * Junta os filhos rígidos de um grupo que usam o mesmo material numa malha só
 * (aplicando a posição/rotação/escala de cada um). Filhos com filhos ou com
 * morph targets ficam como estão.
 */
export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map();
  for (const child of [...group.children]) {
    if (!child.isMesh || child.isSkinnedMesh || child.children.length || child.morphTargetInfluences) continue;
    const list = byMat.get(child.material) ?? [];
    list.push(child);
    byMat.set(child.material, list);
  }
  for (const [material, meshes] of byMat) {
    if (meshes.length < 2) continue;
    const geos = compatible(
      meshes.map((m) => {
        const g = m.geometry.clone();
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
        return g;
      }),
    );
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    merged.computeBoundingSphere();
    meshes.forEach((m) => group.remove(m));
    group.add(new THREE.Mesh(merged, material));
  }
  return group;
}
