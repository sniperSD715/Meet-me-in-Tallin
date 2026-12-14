import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getFlakeTexture } from './snow.js';

// Objetos low-poly de brinquedo, feitos só com geometria em código.

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0, ...extra });

// Cartão de embarque em miniatura (textura desenhada em canvas com os textos do content.js).
function ticketTexture(t) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const r = 26;
  g.fillStyle = '#fff6e6';
  g.beginPath();
  g.roundRect(0, 0, 512, 256, r);
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#c8283c';
  g.fillRect(0, 0, 512, 58);
  g.restore();
  g.fillStyle = '#fff';
  g.font = '800 30px system-ui, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(t.airline, 24, 30);
  g.textAlign = 'right';
  g.font = '700 22px system-ui, sans-serif';
  g.fillText(t.header, 488, 30);
  g.fillStyle = '#2a1d16';
  g.font = '900 72px system-ui, sans-serif';
  g.textAlign = 'left';
  g.fillText(t.from, 24, 118);
  g.textAlign = 'right';
  g.fillText(t.to, 488, 118);
  // Aviãozinho entre as cidades.
  g.save();
  g.translate(256, 118);
  g.fillStyle = '#c8283c';
  g.scale(2.2, 2.2);
  g.translate(-12, -12);
  g.fill(new Path2D('M2 13.5 9 12 13 4h2l-1.5 8H20l2-2.5h1.5L22 13l1.5 3.5H22L20 14h-6.5L15 22h-2l-4-8-7-1.5z'));
  g.restore();
  // Código de barras.
  g.fillStyle = '#2a1d16';
  let x = 24;
  let seed = 2412;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  while (x < 488) {
    const w = 2 + Math.floor(rnd() * 6);
    g.fillRect(x, 176, w, 56);
    x += w + 2 + Math.floor(rnd() * 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Caixa de presente oca (4 paredes + fundo, forro creme por dentro), tampa
 * separada (voa ao abrir) e um cartão de embarque em miniatura lá dentro.
 * ticket: textos do cartão { airline, header, from, to }.
 */
export function createGiftBox(ticketTexts) {
  const group = new THREE.Group();
  const red = mat(0xc8283c);
  const gold = mat(0xf2c14e, { roughness: 0.3, metalness: 0.35 });
  const lining = mat(0xf3e2c4, { roughness: 0.85 });

  const W = 2;
  const H = 1.6;
  const T = 0.1; // espessura das paredes
  // Fundo e paredes (vermelho por fora, forro creme por dentro).
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, T, W), red);
  bottom.position.y = T / 2;
  group.add(bottom);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 2 * T, 0.01, W - 2 * T), lining);
  floor.position.y = T + 0.005;
  group.add(floor);
  for (let i = 0; i < 4; i++) {
    const wall = new THREE.Group();
    wall.rotation.y = (i * Math.PI) / 2;
    const outer = new THREE.Mesh(new THREE.BoxGeometry(W, H, T * 0.6), red);
    outer.position.set(0, H / 2, W / 2 - T * 0.3);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(W - 2 * T, H - T, T * 0.4), lining);
    inner.position.set(0, (H + T) / 2, W / 2 - T * 0.8);
    // Fita dourada só do lado de fora, subindo pelo meio de cada parede.
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.32, H + 0.01, 0.02), gold);
    ribbon.position.set(0, H / 2, W / 2 + 0.005);
    // Borda de cima da parede (vista quando a tampa sai).
    const rim = new THREE.Mesh(new THREE.BoxGeometry(W, 0.02, T), red);
    rim.position.set(0, H, W / 2 - T / 2);
    wall.add(outer, inner, ribbon, rim);
    group.add(wall);
  }

  const lid = new THREE.Group();
  lid.position.y = H;
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 2.2), red);
  lidMesh.position.y = 0.21;
  const lidRibbonA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 2.22), gold);
  lidRibbonA.position.y = 0.21;
  const lidRibbonB = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.44, 0.34), gold);
  lidRibbonB.position.y = 0.21;
  lid.add(lidMesh, lidRibbonA, lidRibbonB);

  // Laço pompom: várias pétalas de fita em três camadas, presas no meio.
  const bow = new THREE.Mesh(pomBowGeometry(), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.32, metalness: 0.35, side: THREE.DoubleSide }));
  bow.position.y = 0.43;
  lid.add(bow);
  group.add(lid);

  // Cartão de embarque guardado dentro (sobe ao abrir).
  let ticket = null;
  if (ticketTexts) {
    ticket = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.75),
      new THREE.MeshStandardMaterial({ map: ticketTexture(ticketTexts), roughness: 0.6, side: THREE.DoubleSide, transparent: true }),
    );
    ticket.position.set(0, 0.8, 0);
    ticket.rotation.x = -0.15;
    group.add(ticket);
  }

  return { group, lid, ticket };
}

// Uma pétala do laço: fita (cilindro aberto) em gota, presa no centro,
// apontando para +z antes de girar.
function bowLoop(len, width) {
  // Curva em gota: ponta no nó (origem), redonda na outra ponta (z = len).
  const N = 36;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    const s2 = Math.sin(t / 2) ** 2;
    const z = len * s2;
    const y = len * 0.5 * Math.sin(t) * s2;
    const w = (width / 2) * (0.45 + 0.55 * s2);
    pos.push(-w, y, z, w, y, z);
    if (i < N) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function pomBowGeometry() {
  const parts = [];
  const layers = [
    { n: 10, len: 0.8, elev: 0.08, w: 0.36 },
    { n: 9, len: 0.7, elev: 0.5, w: 0.34, off: 0.33 },
    { n: 7, len: 0.58, elev: 0.9, w: 0.3, off: 0.1 },
    { n: 5, len: 0.44, elev: 1.25, w: 0.26, off: 0.7 },
    { n: 3, len: 0.3, elev: 1.5, w: 0.22, off: 0.2 },
  ];
  for (const L of layers) {
    for (let i = 0; i < L.n; i++) {
      const g = bowLoop(L.len, L.w);
      g.rotateZ((i % 2 ? 1 : -1) * 0.12); // fita levemente torcida
      g.rotateX(-L.elev);
      g.rotateY((i / L.n) * Math.PI * 2 + (L.off ?? 0));
      g.translate(0, 0.05 + L.elev * 0.06, 0);
      parts.push(g.toNonIndexed());
    }
  }
  const knot = new THREE.SphereGeometry(0.14, 14, 10).toNonIndexed();
  knot.deleteAttribute('uv');
  knot.translate(0, 0.2, 0);
  parts.push(knot);
  return mergeGeometries(parts);
}

// Coração estufado (forma extrudada com chanfro).
export function createHeartGeometry(size = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(-0.35, -0.65, -1.25, -0.15, -1.15, 0.45);
  s.bezierCurveTo(-1.05, 1.05, -0.3, 1.2, 0, 0.62);
  s.bezierCurveTo(0.3, 1.2, 1.05, 1.05, 1.15, 0.45);
  s.bezierCurveTo(1.25, -0.15, 0.35, -0.65, 0, -1);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.35,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.16,
    bevelSegments: 5,
    curveSegments: 28,
  });
  geo.center();
  geo.scale(size, size, size);
  return geo;
}

export function createHeart(size = 1, color = 0xe0384f) {
  return new THREE.Mesh(createHeartGeometry(size), mat(color));
}

// Estouro de faíscas douradas (pontos), que somem sozinhas.
export function createSparkles(count = 60, color = 0xffd76a) {
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i++) {
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.3, Math.random() - 0.5)
      .normalize()
      .multiplyScalar(3 + Math.random() * 4);
    velocities.push(dir);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color,
    size: 0.35,
    map: getFlakeTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.visible = false;
  let age = -1;

  return {
    points,
    burst(origin) {
      for (let i = 0; i < count; i++) {
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = origin.y;
        positions[i * 3 + 2] = origin.z;
      }
      age = 0;
      points.visible = true;
    },
    update(dt) {
      if (age < 0) return;
      age += dt;
      for (let i = 0; i < count; i++) {
        const v = velocities[i];
        v.y -= 6 * dt;
        positions[i * 3] += v.x * dt;
        positions[i * 3 + 1] += v.y * dt;
        positions[i * 3 + 2] += v.z * dt;
      }
      geometry.attributes.position.needsUpdate = true;
      material.opacity = Math.max(0, 1 - age / 1.4);
      if (age > 1.4) {
        age = -1;
        points.visible = false;
      }
    },
  };
}
