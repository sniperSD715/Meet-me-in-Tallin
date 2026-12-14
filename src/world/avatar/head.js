import * as THREE from 'three';
import { ss, gauss, sweep } from './rig.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skinMat, plainMat, mat } from './materials.js';

// Kit do rosto: cada personagem chama com os próprios parâmetros e monta o seu.
// A cabeça é uma esfera esculpida; o rosto olha para +z. Coordenadas "do rosto"
// (nx, ny) vão de -1 a 1 na esfera antes da escultura.

export function createHeadKit(p) {
  // p: { size: [sx, sy, sz], jaw, chin, cheek, crown, flat }
  const [sx, sy, sz] = p.size;

  function deform(v) {
    const ox = v.x;
    const oy = v.y;
    const oz = v.z;
    if (oy < 0) {
      const t = -oy;
      v.x *= 1 - p.jaw * t ** 1.7;
      v.z *= 1 - 0.1 * t;
      if (oz > 0) v.y -= p.chin * t * oz ** 2;
    } else {
      v.y *= 1 + (p.crown ?? 0) * oy;
    }
    if (oz > 0) {
      // Maçãs do rosto cheias (bem de avatar) e arco das sobrancelhas.
      const k = (p.cheek ?? 0.06) * gauss(oy + 0.2, 0.18) * oz;
      v.x *= 1 + k;
      v.z *= 1 + k * 0.6;
      v.z += 0.02 * gauss(oy - 0.3, 0.07) * gauss(Math.abs(ox) - 0.35, 0.2) * oz;
      // Leve cavidade dos olhos.
      for (const ex of [-0.36, 0.36]) v.z -= 0.022 * gauss(Math.hypot(ox - ex, oy - 0.02), 0.12) * oz;
    }
    const f = p.flat ?? 0.7;
    if (v.z > 0.55) v.z = 0.55 + (v.z - 0.55) * f;
    if (v.z < 0 && v.y > -0.3) v.z *= 1.07; // nuca
    return v;
  }

  function facePoint(nx, ny, lift = 0) {
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const v = deform(new THREE.Vector3(nx, ny, nz));
    // Normal aproximada para "levantar" o ponto da pele.
    const n = new THREE.Vector3(v.x / sx, v.y / sy, v.z / sz).normalize();
    return new THREE.Vector3(v.x * sx, v.y * sy, v.z * sz).addScaledVector(n, lift);
  }

  // Geometria da cabeça (ou cascas de cabelo/barba sobre ela).
  function sphereGeometry(make, grow = 1) {
    const g = make();
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      deform(v);
      pos.setXYZ(i, v.x * sx * grow, v.y * sy * grow, v.z * sz * grow);
    }
    g.computeVertexNormals();
    return g;
  }

  // Casca com cor por densidade (0 = pele, 1 = pelo): bordas se fundem na pele.
  function shell({ density, skin, color, grow = 1.02, res = [80, 48], pick, colors }) {
    const g = new THREE.SphereGeometry(1, res[0], res[1]);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    const a = new THREE.Color(skin);
    const targets = colors ? Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, new THREE.Color(c)])) : null;
    const b = new THREE.Color(color);
    const c = new THREE.Color();
    const dens = new Float32Array(pos.count);
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      dens[i] = density(v.x, v.y, v.z);
      c.copy(a).lerp(targets ? targets[pick(v.x, v.y, v.z)] : b, dens[i]);
      col.set([c.r, c.g, c.b], i * 3);
      deform(v);
      // Onde o pelo acaba a casca encosta na pele (sem degrau); onde é denso, tem volume.
      const gr = 1.0015 + (grow - 1.0015) * ss(0, 0.6, dens[i]);
      pos.setXYZ(i, v.x * sx * gr, v.y * sy * gr, v.z * sz * gr);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const idx = g.index.array;
    const keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      if (Math.max(dens[idx[i]], dens[idx[i + 1]], dens[idx[i + 2]]) > 0.004) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    g.setIndex(keep);
    g.computeVertexNormals();
    return g;
  }

  return { p, deform, facePoint, sphereGeometry, shell };
}

// ---------- cabeça ----------

export function buildSkull(kit, skin) {
  return new THREE.Mesh(kit.sphereGeometry(() => new THREE.SphereGeometry(1, 48, 36)), skinMat(skin));
}

// ---------- olhos ----------

/**
 * Olhos amendoados de avatar: globo brilhante, íris em degradê, pupila, dois
 * brilhos, pálpebra de cima (pisca) com delineado e pálpebra de baixo.
 */
export function buildEyes(kit, o) {
  // o: { x, y, r, iris, skin, liner, linerWidth, flick, almond, open }
  const eyes = [];
  for (const side of [-1, 1]) {
    const r = o.r;
    const surf = kit.facePoint(o.x * side, o.y);
    const eye = new THREE.Group();
    eye.position.copy(surf).add(new THREE.Vector3(0, 0, -r * 0.55));
    eye.scale.set(o.almond ?? 1.15, 1, 1);
    eye.rotation.y = 0.18 * side; // acompanha a curva do rosto

    const ball = new THREE.Group(); // gira para olhar
    eye.add(ball);
    ball.add(new THREE.Mesh(geoCache(`eyeball-${r}`, () => new THREE.SphereGeometry(r, 20, 14)), plainMat(0xfbf9f4, 0.08, 0, { emissive: 0x4a4a4a })));
    // Íris: calota com degradê radial (centro claro, borda escura).
    const irisGeo = geoCache(`iris-${r}-${o.iris}`, () => {
      const len = 0.62;
      const g = new THREE.SphereGeometry(r * 1.006, 24, 8, 0, Math.PI * 2, 0, len);
      const pos = g.attributes.position;
      const center = new THREE.Color(o.iris).multiplyScalar(1.5);
      const edge = new THREE.Color(o.iris).multiplyScalar(0.35);
      const c = new THREE.Color();
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const ang = Math.acos(Math.min(1, pos.getY(i) / (r * 1.006)));
        c.copy(center).lerp(edge, ss(0.2, 1, ang / len));
        cols.set([c.r, c.g, c.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.rotateX(Math.PI / 2);
      return g;
    });
    ball.add(new THREE.Mesh(irisGeo, mat('irisMat', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05 }))));
    ball.add(
      new THREE.Mesh(
        geoCache(`pupil-${r}`, () => new THREE.SphereGeometry(r * 1.012, 16, 4, 0, Math.PI * 2, 0, 0.26).rotateX(Math.PI / 2)),
        plainMat(0x0a0807, 0.05),
      ),
    );
    const shine = plainMat(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 1 });
    ball.add(
      new THREE.Mesh(
        geoCache(`shines-${r}`, () =>
          mergeGeometries([
            new THREE.SphereGeometry(r * 0.16, 10, 6).translate(r * 0.28, r * 0.3, r * 0.9),
            new THREE.SphereGeometry(r * 0.08, 8, 5).translate(-r * 0.25, -r * 0.22, r * 0.95),
          ]),
        ),
        shine,
      ),
    );

    // Pálpebra de cima: calota de pele + delineado na borda.
    const lidR = r * 1.08;
    const cut = Math.PI * 0.44;
    const upper = new THREE.Group();
    upper.add(new THREE.Mesh(geoCache(`lidU-${r}`, () => new THREE.SphereGeometry(lidR, 24, 9, 0, Math.PI * 2, 0, cut)), skinMat(o.skin)));
    const liner = [];
    for (let a = -0.08; a <= 1.08001; a += 0.06) {
      const phi = Math.PI * a;
      liner.push([lidR * Math.sin(cut) * Math.cos(phi), lidR * Math.cos(cut), lidR * Math.sin(cut) * Math.sin(phi)]);
    }
    if (o.flick) {
      const outer = side > 0 ? liner[0] : liner[liner.length - 1];
      const fl = [outer[0] * 1.25, outer[1] + r * 0.28, outer[2] - r * 0.3];
      if (side > 0) liner.unshift(fl);
      else liner.push(fl);
    }
    const lw = o.linerWidth ?? 0.11;
    upper.add(
      new THREE.Mesh(
        sweep({
          points: liner,
          smooth: 30,
          radial: 8,
          step: r * 0.12,
          zRef: [0, 1, 0],
          profile: (u) => {
            const w = r * lw * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15)));
            return { rx: w, rz: w * 0.7 };
          },
        }),
        plainMat(0x1c1410, 0.5),
      ),
    );
    // Cílios curtos saindo da borda da pálpebra (piscam junto).
    if (o.lashes) {
      const geos = [];
      const n = 14;
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const phi = Math.PI * t;
        const base = new THREE.Vector3(lidR * Math.sin(cut) * Math.cos(phi), lidR * Math.cos(cut), lidR * Math.sin(cut) * Math.sin(phi));
        const outward = new THREE.Vector3(base.x, 0, base.z).normalize();
        const len = r * (0.32 + 0.25 * Math.sin(Math.PI * t) + (o.flick ? 0.25 * ss(0.6, 1, side > 0 ? 1 - t : t) : 0)) * o.lashes;
        const mid = base.clone().addScaledVector(outward, len * 0.6).add(new THREE.Vector3(0, len * 0.35, 0));
        const tip = base.clone().addScaledVector(outward, len * 0.85).add(new THREE.Vector3(0, len * 0.75, 0));
        geos.push(
          sweep({
            points: [base.toArray(), mid.toArray(), tip.toArray()],
            smooth: 6,
            radial: 4,
            step: len / 4,
            zRef: [0, 1, 0],
            profile: (u) => ({ rx: r * 0.03 * (1 - 0.8 * u) + 0.0002, rz: r * 0.03 * (1 - 0.8 * u) + 0.0002 }),
          }),
        );
      }
      upper.add(new THREE.Mesh(mergeGeometries(geos), plainMat(0x1c1410, 0.6)));
    }
    eye.add(upper);

    // Prega da pálpebra (sulco suave acima do olho).
    if (o.crease) {
      const crease = [];
      for (let a = 0.12; a <= 0.88001; a += 0.08) {
        const phi = Math.PI * a;
        const b = Math.PI * 0.3;
        crease.push([r * 1.22 * Math.sin(b) * Math.cos(phi), r * 1.22 * Math.cos(b) - r * 0.05, r * 1.22 * Math.sin(b) * Math.sin(phi) - r * 0.12]);
      }
      eye.add(
        new THREE.Mesh(
          sweep({ points: crease, smooth: 20, radial: 6, step: r * 0.15, zRef: [0, 1, 0], profile: (u) => ({ rx: r * 0.07 * Math.sin(Math.PI * u) + 0.0003, rz: r * 0.05 }) }),
          skinMat(new THREE.Color(o.skin).multiplyScalar(0.8).getHex()),
        ),
      );
    }

    // Pálpebra de baixo.
    const lower = new THREE.Mesh(
      geoCache(`lidL-${r}`, () => new THREE.SphereGeometry(r * 1.05, 24, 5, 0, Math.PI * 2, Math.PI * 0.76, Math.PI * 0.24)),
      skinMat(o.skin),
    );
    lower.rotation.x = -0.15;
    eye.add(lower);

    eyes.push({ eye, ball, upper, lower, open: o.open ?? -0.38 });
    upper.rotation.x = o.open ?? -0.38;
  }
  return {
    eyes,
    // close: 0 aberto .. 1 fechado; look: [x, y] em radianos.
    set(close, look = [0, 0], squint = 0) {
      for (const e of eyes) {
        e.upper.rotation.x = e.open + close * 1.3 + squint * 0.25;
        e.lower.rotation.x = -0.15 - squint * 0.35;
        e.ball.rotation.set(-look[1], look[0], 0);
      }
    },
  };
}

// ---------- sobrancelhas ----------

export function buildBrows(kit, o) {
  // o: { points: [[nx, ny], ...] (de dentro para fora), width, depth, color, taper }
  const group = new THREE.Group();
  const brows = [];
  for (const side of [-1, 1]) {
    const pts = o.points.map(([x, y]) => kit.facePoint(x * side, y, o.lift ?? 0.004).toArray());
    const m = new THREE.Mesh(
      sweep({
        points: pts,
        smooth: 30,
        radial: 16,
        step: 0.003,
        profile: (u) => {
          const w = o.width * (o.taper ? (0.8 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 1.5))) * (1 - 0.7 * ss(0.5, 1, u)) * (0.85 + 0.15 * ss(0, 0.15, u)) : 1);
          return { rx: w, rz: o.depth };
        },
        capStart: true,
        capEnd: true,
      }),
      plainMat(o.color, 0.8),
    );
    group.add(m);
    brows.push(m);
  }
  return {
    group,
    // up: levanta (surpresa/alegria); tilt: inclina (bravo/triste).
    set(up = 0, tilt = 0) {
      brows.forEach((b, i) => {
        b.position.y = up * 0.012;
        b.rotation.z = tilt * (i === 0 ? -1 : 1) * 0.15;
      });
    },
  };
}

// ---------- nariz e orelhas ----------

export function buildNose(kit, o) {
  // o: { skin, tipY, tipW, tipLift, bridgeLen, wing }
  const g = new THREE.Group();
  const m = skinMat(o.skin);
  const tip = kit.facePoint(0, o.tipY, o.tipLift);
  const ball = (r, sx, sy, sz) => {
    const mesh = new THREE.Mesh(geoCache('noseBall', () => new THREE.SphereGeometry(1, 16, 12)), m);
    mesh.scale.set(r * sx, r * sy, r * sz);
    return mesh;
  };
  const t = ball(o.tipW, 1, 0.85, 0.85);
  t.position.copy(tip).add(new THREE.Vector3(0, 0, -o.tipW * 0.5));
  g.add(t);
  for (const side of [-1, 1]) {
    const w = ball(o.tipW * 0.62, 1, 0.8, 0.8);
    w.position.copy(tip).add(new THREE.Vector3(o.tipW * 0.85 * side, -o.tipW * 0.18, -o.tipW * 0.95));
    g.add(w);
  }
  const bridgeTop = kit.facePoint(0, o.tipY + o.bridgeLen, 0.002);
  const b = ball(o.tipW * 0.62, 1, 1, 1);
  const mid = bridgeTop.clone().lerp(tip, 0.5);
  b.position.copy(mid).add(new THREE.Vector3(0, 0, -o.tipW * 0.45));
  b.scale.y = bridgeTop.distanceTo(tip) * 0.62;
  b.lookAt(b.position.clone().add(new THREE.Vector3(0, 0, 1)));
  b.rotation.x = -0.35;
  g.add(b);
  return g;
}

export function buildEars(kit, o) {
  // o: { skin, y, size: [w, h, d] }
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    const p = kit.facePoint(0.985 * side, o.y, -0.004);
    ear.position.set(p.x, p.y, -0.01);
    ear.rotation.y = side * 0.35;
    const outer = new THREE.Mesh(geoCache('earOuter', () => new THREE.SphereGeometry(1, 16, 12)), skinMat(o.skin));
    outer.scale.set(o.size[0], o.size[1], o.size[2]);
    const inner = new THREE.Mesh(geoCache('earOuter', () => new THREE.SphereGeometry(1, 16, 12)), skinMat(new THREE.Color(o.skin).multiplyScalar(0.86).getHex()));
    inner.scale.set(o.size[0] * 0.6, o.size[1] * 0.68, o.size[2] * 0.5);
    inner.position.set(o.size[0] * 0.55 * side, 0, o.size[2] * 0.25);
    ear.add(outer, inner);
    g.add(ear);
  }
  return g;
}

// ---------- boca (formas animáveis) ----------

/**
 * Boca de avatar como faixas desenhadas sobre o rosto, com "morph target":
 * 0 = sorriso fechado, 1 = sorriso aberto (dentes, e língua se houver).
 * o: { W, yc, closed: {u, l}, open: {u, l}, teeth, tongue, lipU, lipL, lips, lift }
 */
export function buildMouth(kit, o) {
  const cols = 20;
  const rows = 5;
  const edges = (st) => ({
    upper: (x) => o.yc + (st.u - o.yc) * (1 - (x / o.W) ** 2),
    lower: (x) => o.yc + (st.l - o.yc) * Math.max(0, 1 - (x / o.W) ** 2) ** 0.85,
  });
  const E0 = edges(o.closed);
  const E1 = edges(o.open);
  // Faixa entre duas curvas (top/bottom dependem do estado), "levantada" lift(v).
  function band(top, bottom, lift, xs = 1) {
    const build = (E) => {
      const arr = [];
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++) {
          const x = -o.W * xs + (2 * o.W * xs * i) / cols;
          const yT = top(E, x);
          const yB = bottom(E, x);
          const v = j / rows;
          arr.push(...kit.facePoint(x, yT + (yB - yT) * v, lift(v)).toArray());
        }
      }
      return arr;
    };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(build(E0), 3));
    g.morphAttributes.position = [new THREE.Float32BufferAttribute(build(E1), 3)];
    const idx = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
      }
    }
    g.setIndex(idx);
    g.computeVertexNormals();
    g.morphTargetsRelative = false;
    return g;
  }
  const lift = o.lift ?? 0.0025;
  const parts = [];
  const add = (geo, material) => {
    const m = new THREE.Mesh(geo, material);
    m.morphTargetInfluences = [0];
    parts.push(m);
    return m;
  };
  const group = new THREE.Group();
  // Interior escuro.
  group.add(add(band((E, x) => E.upper(x), (E, x) => E.lower(x), () => lift), plainMat(0x4a1717, 0.6)));
  // Dentes de cima.
  group.add(
    add(
      band(
        (E, x) => E.upper(x),
        (E, x) => Math.max(E.lower(x), E.upper(x) - o.teeth * Math.max(0, 1 - (x / o.W) ** 2) ** 0.4),
        () => lift + 0.0006,
      ),
      plainMat(0xfbf8f1, 0.25, 0, { emissive: 0x2a2a2a }),
    ),
  );
  if (o.tongue) {
    group.add(
      add(
        band(
          (E, x) => Math.min(E.upper(x), E.lower(x) + o.tongue * Math.max(0, 1 - (x / (o.W * 0.7)) ** 2)),
          (E, x) => E.lower(x),
          () => lift + 0.0004,
          0.7,
        ),
        plainMat(0xd9707a, 0.4),
      ),
    );
  }
  // Lábios: fino em cima, mais cheio embaixo (com volume no meio da faixa).
  group.add(
    add(
      band((E, x) => E.upper(x) + o.lipU * Math.max(0, 1 - (x / o.W) ** 2) ** 0.5, (E, x) => E.upper(x), (v) => lift + 0.004 * Math.sin(Math.PI * v), 1.02),
      plainMat(o.lips, 0.4),
    ),
  );
  group.add(
    add(
      band((E, x) => E.lower(x), (E, x) => E.lower(x) - o.lipL * Math.max(0, 1 - (x / o.W) ** 2) ** 0.6, (v) => lift + 0.006 * Math.sin(Math.PI * v), 1.02),
      plainMat(o.lips, 0.35),
    ),
  );
  return {
    group,
    set(open) {
      for (const m of parts) m.morphTargetInfluences[0] = open;
    },
  };
}

// Blush: disco translúcido com borda esfumada, assentado no rosto.
export function blush(kit, x, y, color, opacity) {
  const tex = mat(`blushTex`, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    return t;
  });
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const n = 10;
    const pos = [];
    const uv = [];
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const v = j / n;
        pos.push(...kit.facePoint(x * side + (u - 0.5) * 0.3, y + (v - 0.5) * 0.22, 0.0015).toArray());
        uv.push(u, v);
      }
    }
    const idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    group.add(
      new THREE.Mesh(g, mat(`blush-${color}-${opacity}`, () => new THREE.MeshStandardMaterial({ color, alphaMap: tex, transparent: true, opacity, depthWrite: false, roughness: 0.6 }))),
    );
  }
  return group;
}

// ---------- cache de geometrias ----------

const geos = new Map();
export function geoCache(key, make) {
  if (!geos.has(key)) {
    const g = make();
    g.userData.shared = true;
    geos.set(key, g);
  }
  return geos.get(key);
}
