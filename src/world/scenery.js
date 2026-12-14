import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Cenário noturno do voo e do pouso: floresta nevada (camadas com paralaxe),
// morros, estrelas, aurora boreal e a silhueta da cidade velha de Tallinn.

// ---------- pinheiros ----------

function treeGeometry() {
  const green = new THREE.Color(0x1f5a46);
  const dark = new THREE.Color(0x173f33);
  const snow = new THREE.Color(0xf4f8ff);
  const parts = [];
  const color = (g, c) => {
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };
  // Três "saias" de cone, cada uma com a pontinha de neve.
  [[1.0, 1.1, 0.7], [0.78, 0.95, 1.35], [0.52, 0.8, 1.95]].forEach(([r, hgt, y], i) => {
    parts.push(color(new THREE.ConeGeometry(r, hgt, 9).translate(0, y, 0), i % 2 ? dark : green));
    parts.push(color(new THREE.ConeGeometry(r * 0.55, hgt * 0.42, 9).translate(0, y + hgt * 0.3, 0), snow));
  });
  parts.push(color(new THREE.CylinderGeometry(0.12, 0.15, 0.5, 6).translate(0, 0.2, 0), new THREE.Color(0x4a3426)));
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  g.computeVertexNormals();
  return g;
}

/**
 * Camadas de floresta que rolam para a esquerda (wrap infinito).
 * layers: [{ z, count, scale, speed }]
 */
export function createForest(layers, width = 60) {
  const group = new THREE.Group();
  const geo = treeGeometry();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: false });
  const dummy = new THREE.Object3D();
  const data = layers.map((L, li) => {
    const mesh = new THREE.InstancedMesh(geo, material, L.count);
    const items = [];
    for (let i = 0; i < L.count; i++) {
      const x = -width / 2 + (width * (i + Math.random() * 0.6)) / L.count;
      const s = L.scale * (0.75 + Math.random() * 0.5);
      items.push({ x, z: L.z + (Math.random() - 0.5) * 3, s, r: Math.random() * Math.PI });
    }
    group.add(mesh);
    return { mesh, items, speed: L.speed, li };
  });
  const place = () => {
    for (const d of data) {
      d.items.forEach((it, i) => {
        dummy.position.set(it.x, 0, it.z);
        dummy.scale.setScalar(it.s);
        dummy.rotation.y = it.r;
        dummy.updateMatrix();
        d.mesh.setMatrixAt(i, dummy.matrix);
      });
      d.mesh.instanceMatrix.needsUpdate = true;
    }
  };
  place();
  return {
    group,
    // speed: unidades por segundo da camada mais próxima (as outras são frações).
    update(dt, speed) {
      if (!speed) return;
      for (const d of data) {
        for (const it of d.items) {
          it.x -= speed * d.speed * dt;
          if (it.x < -width / 2) it.x += width;
        }
      }
      place();
    },
  };
}

// ---------- morros nevados ao fundo ----------

export function createHills() {
  const group = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xc9d7f0, roughness: 1 });
  [[-22, -38, 14, 6], [-6, -42, 18, 8], [12, -40, 16, 6.5], [28, -44, 20, 9]].forEach(([x, z, r, hgt]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
    hill.scale.set(r, hgt, r * 0.5);
    hill.position.set(x, 0, z);
    group.add(hill);
  });
  return group;
}

// ---------- estrelas ----------

export function createStars(count = 220) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 120;
    pos[i * 3 + 1] = 12 + Math.random() * 30;
    pos[i * 3 + 2] = -50 - Math.random() * 10;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, fog: false, transparent: true, opacity: 0.9 }));
}

// ---------- aurora boreal ----------

export function createAurora() {
  const group = new THREE.Group();
  const bands = [
    { y: 14, z: -46, w: 90, h: 10, c0: 0x6dffb0, c1: 0x2bd8a0, phase: 0, amp: 1.6 },
    { y: 17, z: -48, w: 80, h: 8, c0: 0x8fe6ff, c1: 0xb388ff, phase: 2, amp: 2.2 },
    { y: 12, z: -44, w: 70, h: 6, c0: 0x9dff7a, c1: 0x46e2b0, phase: 4, amp: 1.2 },
  ];
  const meshes = bands.map((b) => {
    const seg = 80;
    const g = new THREE.PlaneGeometry(b.w, b.h, seg, 1);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 4);
    const c0 = new THREE.Color(b.c0);
    const c1 = new THREE.Color(b.c1);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const top = g.attributes.position.getY(i) > 0;
      const u = i % (seg + 1) / seg;
      c.copy(c0).lerp(c1, 0.5 + 0.5 * Math.sin(u * 9 + b.phase));
      // Base brilhante, topo some no céu; as pontas somem também.
      const edge = Math.sin(Math.PI * u);
      col.set([c.r, c.g, c.b, (top ? 0 : 0.55) * edge], i * 4);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
    );
    m.position.set(0, b.y, b.z);
    m.userData = { b, base: Float32Array.from(g.attributes.position.array) };
    group.add(m);
    return m;
  });
  return {
    group,
    update(t) {
      for (const m of meshes) {
        const { b, base } = m.userData;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = base[i * 3];
          const top = base[i * 3 + 1] > 0;
          const wave = Math.sin(x * 0.12 + t * 0.6 + b.phase) * b.amp + Math.sin(x * 0.31 - t * 0.9) * b.amp * 0.4;
          p.setY(i, base[i * 3 + 1] + wave * (top ? 1.3 : 1));
          p.setZ(i, Math.sin(x * 0.08 + t * 0.4 + b.phase) * 3);
        }
        p.needsUpdate = true;
      }
    },
  };
}
