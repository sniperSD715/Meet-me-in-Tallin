import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createHeartGeometry } from './props.js';

// Aviãozinho de brinquedo da "Love Air", apontando para +x (visto de lado).

const mat = (color, rough = 0.4, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

export function createPlane() {
  const group = new THREE.Group();
  const body = new THREE.Group(); // inclina com a subida/descida
  group.add(body);

  const red = mat(0xd7263d, 0.35);
  const white = mat(0xf7f3ea, 0.45);
  const dark = mat(0x23304f, 0.2);
  const gold = mat(0xf2c14e, 0.3, 0.6);

  // Fuselagem: cápsula deitada, mais gordinha na frente.
  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.6, 10, 24), red);
  fuselage.rotation.z = Math.PI / 2;
  fuselage.scale.set(1, 1, 0.92);
  body.add(fuselage);
  // Faixa branca e janelinhas.
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 1.5, 32, 1, true), white);
  stripe.rotation.z = Math.PI / 2;
  stripe.scale.set(1, 1, 0.92);
  stripe.scale.y = 0.18;
  body.add(stripe);
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), dark);
    w.scale.z = 0.4;
    w.position.set(-0.45 + i * 0.32, 0.12, 0.38);
    body.add(w);
  }
  // Cabine (para-brisa).
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), dark);
  cockpit.position.set(0.55, 0.28, 0);
  cockpit.scale.set(1.3, 0.8, 0.9);
  body.add(cockpit);

  // Asas e cauda.
  const wing = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.08, 2.6, 3, 0.04), white);
  wing.position.set(0.05, -0.12, 0);
  body.add(wing);
  const tailWing = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.06, 1.1, 3, 0.03), white);
  tailWing.position.set(-1.05, 0.12, 0);
  body.add(tailWing);
  const fin = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.65, 0.07, 3, 0.03), red);
  fin.position.set(-1.05, 0.48, 0);
  fin.rotation.z = -0.25;
  body.add(fin);
  const heart = new THREE.Mesh(createHeartGeometry(0.11), white);
  heart.position.set(-1.07, 0.52, 0.05);
  body.add(heart);
  const heart2 = heart.clone();
  heart2.position.z = -0.05;
  body.add(heart2);

  // Nariz e hélice.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), gold);
  nose.position.set(1.22, 0, 0);
  body.add(nose);
  const prop = new THREE.Group();
  prop.position.set(1.32, 0, 0);
  for (let i = 0; i < 2; i++) {
    const blade = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.9, 0.1, 2, 0.02), dark);
    blade.rotation.x = (i * Math.PI) / 2;
    prop.add(blade);
  }
  body.add(prop);

  // Rodinhas (aparecem no pouso).
  const gear = new THREE.Group();
  for (const z of [-0.35, 0.35]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.05, 10, 20), dark);
    wheel.position.set(0.2, -0.55, z);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 8), white);
    strut.position.set(0.2, -0.42, z);
    gear.add(wheel, strut);
  }
  gear.visible = false;
  body.add(gear);

  return {
    group,
    body,
    gear,
    update(dt, t, { pitch = 0, spin = 1 } = {}) {
      prop.rotation.x += dt * 40 * spin;
      body.rotation.z += (pitch - body.rotation.z) * Math.min(1, dt * 6);
      body.rotation.x = Math.sin(t * 1.3) * 0.05; // balanço suave das asas
    },
  };
}
