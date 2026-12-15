import * as THREE from 'three';

// Neve espalhada pela praça: montinhos (um desenho só, instanciado) nos cantos
// de trás das barracas, ao pé das casas e em volta do carrossel, e manchas de
// neve no chão (outro desenho só). Nada disso bloqueia a caminhada.

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// Domo baixo e irregular (montinho de neve), base em y = 0.
function driftGeometry() {
  const g = new THREE.SphereGeometry(1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7);
    p.setXYZ(i, x * k, p.getY(i) * (0.9 + 0.1 * Math.sin(a * 5)), z * k);
  }
  g.computeVertexNormals();
  return g;
}

// Mancha de neve com borda macia e irregular (textura de canvas).
function patchTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const r = rnd(7);
  for (let i = 0; i < 9; i++) {
    const x = 64 + (r() - 0.5) * 50;
    const y = 64 + (r() - 0.5) * 50;
    const rad = 22 + r() * 26;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.7)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * stalls: STALL_LAYOUT; matrices: { id: Matrix4 } das barracas;
 * carousel: posição do carrossel (Vector3).
 */
export function createSnowDecor(stalls, matrices, carousel) {
  const r = rnd(1234);
  const drifts = []; // [x, z, raio x, altura, raio z, giro]
  const add = (x, z, s = 1) => drifts.push([x, z, (0.45 + r() * 0.45) * s, (0.18 + r() * 0.2) * s, (0.4 + r() * 0.4) * s, r() * Math.PI]);
  const v = new THREE.Vector3();

  // Cantos de trás e lados das barracas (onde a neve se acumula).
  for (const st of stalls) {
    const m = matrices[st.id];
    for (const [lx, lz] of [[-1.6, -2.5], [1.6, -2.5], [r() > 0.5 ? 1.65 : -1.65, -1.2]]) {
      v.set(lx, 0, lz).applyMatrix4(m);
      add(v.x, v.z, 1.1);
    }
  }
  // Ao pé das casas (lados leste, oeste e sul) e na frente da Prefeitura.
  for (let z = -11.5; z <= 16.5; z += 1.7 + r() * 1.2) {
    add(-20.4 + r() * 0.4, z, 1.3);
    add(20.4 - r() * 0.4, z + 0.6, 1.3);
  }
  for (let x = -18; x <= 18; x += 1.6 + r() * 1.3) if (Math.abs(x - carousel.x) > 3.5) add(x, 17.4 - r() * 0.3, 1.3);
  for (let x = -11; x <= 3; x += 2.2 + r()) add(x, -12.9, 1);
  for (let x = 8; x <= 19; x += 2 + r()) add(x, -13.6, 1.1);
  // Em volta do carrossel, menos do lado de onde se chega (norte).
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.6 + (i / 8) * Math.PI * 1.2; // de oeste a leste, passando pelo sul
    add(carousel.x + Math.sin(a) * 3.4, carousel.z + Math.cos(a) * 3.4, 0.9);
  }

  const geo = driftGeometry();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.92 });
  const mesh = new THREE.InstancedMesh(geo, mat, drifts.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  drifts.forEach(([x, z, sx, sy, sz, ry], i) => {
    m4.compose(new THREE.Vector3(x, 0.01, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
    mesh.setMatrixAt(i, m4);
  });
  mesh.computeBoundingSphere();

  // Manchas de neve no chão, espalhadas (fora do centro da árvore).
  const patches = [];
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 38;
    const z = -12 + r() * 29;
    if (Math.hypot(x, z) < 3.8) continue;
    patches.push([x, z, 0.8 + r() * 1.6, r() * Math.PI]);
  }
  const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pm = new THREE.MeshStandardMaterial({ map: patchTexture(), transparent: true, depthWrite: false, roughness: 0.95, color: 0xf6f9ff, polygonOffset: true, polygonOffsetFactor: -2 });
  const pmesh = new THREE.InstancedMesh(pg, pm, patches.length);
  patches.forEach(([x, z, s, ry], i) => {
    m4.compose(new THREE.Vector3(x, 0.02, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, 1, s * (0.6 + 0.4 * Math.abs(Math.sin(ry * 3)))));
    pmesh.setMatrixAt(i, m4);
  });
  pmesh.computeBoundingSphere();
  pmesh.renderOrder = -1;

  const group = new THREE.Group();
  group.add(pmesh, mesh);
  return group;
}
