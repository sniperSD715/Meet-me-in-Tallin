import * as THREE from 'three';
import { getFlakeTexture } from './snow.js';

// Objetos low-poly de brinquedo, feitos só com geometria em código.

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0, ...extra });

// Caixa de presente com tampa separada (a tampa voa ao abrir).
export function createGiftBox() {
  const group = new THREE.Group();
  const red = mat(0xc8283c);
  const gold = mat(0xf2c14e, { roughness: 0.3, metalness: 0.35 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2), red);
  body.position.y = 0.8;
  group.add(body);

  const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.62, 2.02), gold);
  ribbonA.position.y = 0.8;
  const ribbonB = new THREE.Mesh(new THREE.BoxGeometry(2.02, 1.62, 0.32), gold);
  ribbonB.position.y = 0.8;
  group.add(ribbonA, ribbonB);

  const lid = new THREE.Group();
  lid.position.y = 1.6;
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 2.2), red);
  lidMesh.position.y = 0.21;
  const lidRibbonA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 2.22), gold);
  lidRibbonA.position.y = 0.21;
  const lidRibbonB = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.44, 0.34), gold);
  lidRibbonB.position.y = 0.21;
  lid.add(lidMesh, lidRibbonA, lidRibbonB);

  // Laço: dois aros inclinados e um nó no meio.
  const loopGeo = new THREE.TorusGeometry(0.36, 0.11, 12, 32);
  const loopL = new THREE.Mesh(loopGeo, gold);
  loopL.position.set(-0.32, 0.72, 0);
  loopL.rotation.set(0, Math.PI / 2, 0.6);
  const loopR = new THREE.Mesh(loopGeo, gold);
  loopR.position.set(0.32, 0.72, 0);
  loopR.rotation.set(0, Math.PI / 2, -0.6);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), gold);
  knot.position.y = 0.5;
  lid.add(loopL, loopR, knot);
  group.add(lid);

  return { group, lid };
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
