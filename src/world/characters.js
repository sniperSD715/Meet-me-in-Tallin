import * as THREE from 'three';

// Daniel e Marta: bonecos low-poly de brinquedo, cabeça grande, feitos só com
// primitivas em código (referência de traços em ref/avatars/REFERENCIA.md).
// Olham para +z. Altura total ~2 unidades.

export const DANIEL = {
  name: 'daniel',
  scale: 1,
  skin: 0xe8b08a,
  hair: 0x2b1d16,
  brows: 0x2b1d16,
  coat: 0x1f2f5c, // azul-marinho
  coatButtons: 0xf3e6c8,
  scarf: 0xf3e6c8, // creme
  beanie: 0x8a8f98, // cinza
  pants: 0xb9bcc2, // cinza-claro
  shoes: 0xf4f4f4, // tênis branco
  style: 'daniel',
};

export const MARTA = {
  name: 'marta',
  scale: 0.94,
  skin: 0xf6d2bd,
  hair: 0xe2b864, // loiro mel
  brows: 0xa77b4f,
  coat: 0xc8283c, // vermelho
  coatButtons: 0xf2c14e,
  scarf: 0xf2c14e, // amarelo
  beanie: 0xf5ecd9, // creme, com pompom
  pants: 0x34406b,
  shoes: 0x6b4630,
  style: 'marta',
};

// Geometrias e materiais compartilhados entre os dois bonecos.
const geoCache = new Map();
const geo = (key, make) => {
  if (!geoCache.has(key)) {
    const g = make();
    g.userData.shared = true; // disposeGroup não libera
    geoCache.set(key, g);
  }
  return geoCache.get(key);
};
const matCache = new Map();
const mat = (color) => {
  if (!matCache.has(color)) {
    // Brilho próprio leve: os bonecos continuam legíveis na luz noturna.
    const emissive = new THREE.Color(color).multiplyScalar(0.28);
    const m = new THREE.MeshLambertMaterial({ color, emissive, flatShading: true });
    m.userData.shared = true;
    matCache.set(color, m);
  }
  return matCache.get(color);
};
const BLACK = 0x1b1410;
const WHITE = 0xffffff;
const BLUSH = 0xf28b8b;

function mesh(g, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(g, mat(color));
  m.position.set(x, y, z);
  return m;
}

// ---------- partes ----------

function buildLeg(spec, side) {
  const leg = new THREE.Group();
  leg.position.set(0.14 * side, 0.45, 0);
  leg.add(mesh(geo('leg', () => new THREE.CylinderGeometry(0.11, 0.1, 0.4, 7)), spec.pants, 0, -0.2, 0));
  const shoe = mesh(geo('shoe', () => new THREE.BoxGeometry(0.2, 0.13, 0.3)), spec.shoes, 0, -0.41, 0.04);
  leg.add(shoe);
  return leg;
}

function buildArm(spec, side) {
  const arm = new THREE.Group();
  arm.position.set(0.31 * side, 1.0, 0);
  arm.add(mesh(geo('arm', () => new THREE.CapsuleGeometry(0.09, 0.3, 3, 7)), spec.coat, 0, -0.2, 0));
  arm.add(mesh(geo('hand', () => new THREE.IcosahedronGeometry(0.095, 1)), spec.skin, 0, -0.43, 0));
  arm.userData.side = side;
  return arm;
}

function buildTorso(spec, body) {
  body.add(mesh(geo('torso', () => new THREE.CylinderGeometry(0.29, 0.4, 0.64, 9)), spec.coat, 0, 0.75, 0));
  const btn = geo('button', () => new THREE.IcosahedronGeometry(0.03, 0));
  body.add(mesh(btn, spec.coatButtons, 0, 0.84, 0.31));
  body.add(mesh(btn, spec.coatButtons, 0, 0.68, 0.345));
  // Cachecol: anel no pescoço e uma ponta caindo na frente.
  const ring = mesh(geo('scarf', () => new THREE.TorusGeometry(0.25, 0.09, 6, 12)), spec.scarf, 0, 1.06, 0);
  ring.rotation.x = Math.PI / 2;
  body.add(ring);
  const tail = mesh(geo('scarfTail', () => new THREE.BoxGeometry(0.14, 0.34, 0.07)), spec.scarf, 0.12, 0.9, 0.3);
  tail.rotation.set(-0.25, 0, 0.12);
  body.add(tail);
}

function buildFace(spec, head) {
  const face = new THREE.Group();
  head.add(face);

  // Olhos (grupo próprio para piscar), com brilho branco.
  const eyes = new THREE.Group();
  eyes.position.set(0, 0.42, 0);
  const eyeGeo = geo('eye', () => new THREE.SphereGeometry(0.072, 8, 6));
  const shineGeo = geo('shine', () => new THREE.SphereGeometry(0.024, 5, 4));
  for (const side of [-1, 1]) {
    const eye = mesh(eyeGeo, BLACK, 0.17 * side, 0, 0.43);
    eye.scale.set(0.9, 1.1, 0.5);
    eyes.add(eye);
    eyes.add(mesh(shineGeo, WHITE, 0.17 * side + 0.025, 0.035, 0.47));
    if (spec.style === 'marta') {
      // Cílios: tracinho no canto de fora.
      const lash = mesh(geo('lash', () => new THREE.BoxGeometry(0.07, 0.022, 0.02)), BLACK, 0.235 * side, 0.06, 0.41);
      lash.rotation.z = 0.5 * side;
      eyes.add(lash);
    }
  }
  face.add(eyes);

  // Sobrancelhas: grossas para ele, finas para ela.
  const browGeo =
    spec.style === 'daniel'
      ? geo('browThick', () => new THREE.BoxGeometry(0.16, 0.045, 0.035))
      : geo('browThin', () => new THREE.BoxGeometry(0.14, 0.026, 0.03));
  for (const side of [-1, 1]) {
    const brow = mesh(browGeo, spec.brows, 0.17 * side, 0.56, 0.43);
    brow.rotation.z = -0.12 * side;
    face.add(brow);
  }

  // Nariz, sorriso e bochechas.
  face.add(mesh(geo('nose', () => new THREE.IcosahedronGeometry(0.045, 0)), spec.skin, 0, 0.34, 0.5));
  const smile = mesh(geo('smile', () => new THREE.TorusGeometry(0.085, 0.022, 4, 10, Math.PI)), 0x8a2b2b, 0, 0.26, 0.455);
  smile.rotation.z = Math.PI;
  face.add(smile);
  const cheekGeo = geo('cheek', () => new THREE.SphereGeometry(0.065, 7, 5));
  for (const side of [-1, 1]) {
    const cheek = mesh(cheekGeo, BLUSH, 0.28 * side, 0.3, 0.37);
    cheek.scale.set(1, 0.7, 0.35);
    cheek.rotation.y = 0.55 * side;
    face.add(cheek);
  }

  if (spec.style === 'daniel') {
    // Bigode fino com pontas levemente curvadas + cavanhaque.
    const stache = geo('stache', () => new THREE.CapsuleGeometry(0.02, 0.1, 2, 5));
    for (const side of [-1, 1]) {
      const s = mesh(stache, spec.hair, 0.065 * side, 0.305, 0.475);
      s.rotation.z = (Math.PI / 2 - 0.25) * side;
      face.add(s);
      const tip = mesh(geo('stacheTip', () => new THREE.CapsuleGeometry(0.016, 0.04, 2, 4)), spec.hair, 0.135 * side, 0.325, 0.45);
      tip.rotation.z = 0.5 * side;
      face.add(tip);
    }
    const goatee = mesh(geo('goatee', () => new THREE.IcosahedronGeometry(0.1, 1)), spec.hair, 0, 0.13, 0.41);
    goatee.scale.set(1.15, 0.95, 0.65);
    face.add(goatee);
    for (const side of [-1, 1]) {
      const line = mesh(geo('beardLine', () => new THREE.CapsuleGeometry(0.018, 0.08, 2, 4)), spec.hair, 0.1 * side, 0.2, 0.43);
      line.rotation.z = 0.35 * side;
      face.add(line);
    }
  }

  return { eyes };
}

function buildHair(spec, head) {
  const hairMat = spec.hair;
  // Calota de cabelo atrás e dos lados (o rosto fica à frente dela).
  const cap = mesh(geo('hairCap', () => new THREE.SphereGeometry(0.515, 12, 9)), hairMat, 0, 0.48, -0.1);
  cap.scale.z = 0.92; // não vaza pela parte de trás do gorro
  head.add(cap);

  if (spec.style === 'daniel') {
    // Costeletas e topete saindo para cima por baixo do gorro.
    const burn = geo('sideburn', () => new THREE.BoxGeometry(0.06, 0.16, 0.1));
    head.add(mesh(burn, hairMat, -0.46, 0.44, 0.12), mesh(burn, hairMat, 0.46, 0.44, 0.12));
    const tuft = geo('tuft', () => new THREE.ConeGeometry(0.07, 0.16, 5));
    [-0.16, -0.04, 0.09].forEach((x, i) => {
      const t = mesh(tuft, hairMat, x, 0.66, 0.4);
      t.rotation.set(-0.5, 0, 0.3 - i * 0.15);
      head.add(t);
    });
  } else {
    // Cabelo comprido e liso, repartido no meio, caindo abaixo dos ombros.
    const back = mesh(geo('hairBack', () => new THREE.CapsuleGeometry(0.4, 0.45, 3, 10)), hairMat, 0, 0.12, -0.2);
    back.scale.set(1.05, 1, 0.5);
    head.add(back);
    const strand = geo('strand', () => new THREE.CapsuleGeometry(0.1, 0.55, 3, 6));
    for (const side of [-1, 1]) {
      const s = mesh(strand, hairMat, 0.42 * side, 0.18, 0.1);
      s.rotation.z = -0.08 * side;
      head.add(s);
      // Franja dividida ao meio, saindo do gorro.
      const part = mesh(geo('part', () => new THREE.BoxGeometry(0.26, 0.09, 0.08)), hairMat, 0.15 * side, 0.64, 0.4);
      part.rotation.set(-0.35, 0.25 * side, -0.35 * side);
      head.add(part);
    }
  }
}

function buildBeanie(spec, head) {
  const top = mesh(
    geo('beanieTop', () => new THREE.SphereGeometry(0.535, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
    spec.beanie,
    0,
    0.6,
    -0.02,
  );
  top.scale.y = 1.05;
  head.add(top);
  const brim = mesh(geo('beanieBrim', () => new THREE.TorusGeometry(0.5, 0.085, 6, 16)), spec.beanie, 0, 0.64, -0.02);
  brim.rotation.x = Math.PI / 2;
  head.add(brim);
  if (spec.style === 'marta') {
    head.add(mesh(geo('pompom', () => new THREE.IcosahedronGeometry(0.15, 1)), spec.beanie, 0, 1.2, -0.04));
  } else {
    // Dobra do gorro dele: uma faixa mais grossa.
    const fold = mesh(geo('beanieFold', () => new THREE.CylinderGeometry(0.53, 0.53, 0.14, 14, 1, true)), spec.beanie, 0, 0.66, -0.02);
    head.add(fold);
  }
}

// ---------- personagem ----------

export function createCharacter(spec) {
  const group = new THREE.Group();
  group.scale.setScalar(spec.scale);
  group.name = spec.name;

  const body = new THREE.Group(); // tudo que sobe e desce ao andar
  group.add(body);

  const legs = [buildLeg(spec, -1), buildLeg(spec, 1)];
  body.add(...legs);
  buildTorso(spec, body);
  const arms = { right: buildArm(spec, -1), left: buildArm(spec, 1) }; // direita do boneco = -x
  body.add(arms.right, arms.left);

  const head = new THREE.Group();
  head.position.y = 1.1;
  body.add(head);
  const skull = mesh(geo('head', () => new THREE.SphereGeometry(0.5, 14, 10)), spec.skin, 0, 0.45, 0);
  skull.scale.set(1, 0.95, 0.95);
  head.add(skull);
  const ears = geo('ear', () => new THREE.SphereGeometry(0.08, 6, 5));
  head.add(mesh(ears, spec.skin, -0.49, 0.4, 0), mesh(ears, spec.skin, 0.49, 0.4, 0));
  const { eyes } = buildFace(spec, head);
  buildHair(spec, head);
  buildBeanie(spec, head);

  let pose = 'idle';
  let heldSide = null; // 'left' | 'right': mão dada com o par
  let walkPhase = 0;
  let walkAmount = 0; // 0..1, suaviza parar/começar
  let nextBlink = 1 + Math.random() * 2;
  let blinkT = -1;

  return {
    group,
    spec,
    head,
    setPose(name) {
      pose = name;
    },
    holdHand(side) {
      heldSide = side;
    },
    update(dt, t, speed = 1) {
      // Piscar.
      nextBlink -= dt;
      if (nextBlink <= 0) {
        blinkT = 0;
        nextBlink = 2 + Math.random() * 3;
      }
      if (blinkT >= 0) {
        blinkT += dt;
        eyes.scale.y = blinkT < 0.12 ? 0.15 : 1;
        if (blinkT > 0.14) blinkT = -1;
      }

      const walking = pose === 'walk';
      walkAmount += ((walking ? 1 : 0) - walkAmount) * Math.min(1, dt * 8);
      walkPhase += dt * 9 * speed * walkAmount;
      const swing = Math.sin(walkPhase) * walkAmount;

      legs[0].rotation.x = swing * 0.6;
      legs[1].rotation.x = -swing * 0.6;
      body.position.y = Math.abs(Math.cos(walkPhase)) * 0.06 * walkAmount + Math.sin(t * 2) * 0.008;
      body.rotation.z = swing * 0.04;
      head.rotation.z = Math.sin(t * 1.3 + spec.scale * 10) * 0.04 * (1 - walkAmount);

      for (const key of ['right', 'left']) {
        const arm = arms[key];
        const side = arm.userData.side;
        if (heldSide === key) {
          // Braço estendido para o lado do par, balançando pouco.
          arm.rotation.z = 0.5 * side;
          arm.rotation.x = -0.25 + swing * 0.1;
        } else if (pose === 'wave' && key === 'right') {
          arm.rotation.z = -2.15 + Math.sin(t * 9) * 0.3; // aberto para fora da cabeça
          arm.rotation.x = -0.2;
        } else {
          arm.rotation.z = 0.15 * side;
          arm.rotation.x = (key === 'right' ? swing : -swing) * 0.7;
        }
      }
    },
  };
}

// Os dois lado a lado, de mãos dadas (Daniel à esquerda da tela, Marta à direita).
export const COUPLE_GAP = 0.42;

export function createCouple() {
  const group = new THREE.Group();
  const daniel = createCharacter(DANIEL);
  const marta = createCharacter(MARTA);
  daniel.group.position.x = -COUPLE_GAP;
  marta.group.position.x = COUPLE_GAP;
  group.add(daniel.group, marta.group);

  let holding = false;
  return {
    group,
    daniel,
    marta,
    setPose(name) {
      daniel.setPose(name);
      marta.setPose(name);
    },
    holdHands(on = true) {
      holding = on;
      daniel.holdHand(on ? 'left' : null);
      marta.holdHand(on ? 'right' : null);
    },
    get holding() {
      return holding;
    },
    update(dt, t, speed = 1) {
      daniel.update(dt, t, speed);
      marta.update(dt, t + 0.37, speed); // pequena defasagem para não parecerem robôs
    },
  };
}
