import * as THREE from 'three';
import { spring } from './rig.js';

// Animação procedural com transições suaves entre gestos.
// Cada gesto devolve rotações por osso + expressão do rosto + mãos; o animador
// mistura os gestos ativos pelo peso (que sobe/desce em ~0,3 s).

const BODY = ['idle', 'walk', 'wave', 'cheer', 'signature', 'hold', 'sit', 'present'];

function relaxed(t, sway = 1) {
  const br = Math.sin(t * 1.7);
  return {
    hips: [0, 0.03 * Math.sin(t * 0.5) * sway, 0.015 * Math.sin(t * 0.6) * sway],
    spine: [0.01 * br, 0, -0.01 * Math.sin(t * 0.6) * sway],
    chest: [0.018 * br, 0, 0],
    neck: [0, 0, 0],
    head: [0.03 + 0.02 * Math.sin(t * 0.45), 0.12 * Math.sin(t * 0.33) * sway, 0.03 * Math.sin(t * 0.5) * sway],
    shoulder_L: [0, 0, -0.01 * br],
    shoulder_R: [0, 0, 0.01 * br],
    arm_L: [0.03 * Math.sin(t * 0.9), 0, -0.13],
    arm_R: [0.03 * Math.sin(t * 0.9 + 1), 0, 0.13],
    forearm_L: [-0.16, 0, 0],
    forearm_R: [-0.16, 0, 0],
    hand_L: [0, 0, 0],
    hand_R: [0, 0, 0],
    thigh_L: [0, 0, 0],
    thigh_R: [0, 0, 0],
    shin_L: [0, 0, 0],
    shin_R: [0, 0, 0],
    foot_L: [0, 0, 0],
    foot_R: [0, 0, 0],
  };
}

const CLIPS = {
  idle: (t) => ({ rot: relaxed(t), face: { open: 0.6, brow: 0.1 }, hands: { L: [0.35], R: [0.35] } }),

  walk: (t, s) => {
    const p = s.phase;
    const r = relaxed(t, 0.3);
    const sw = Math.sin(p);
    const cw = Math.cos(p);
    r.hips = [0.04, 0.09 * sw, 0.035 * cw];
    r.spine = [0.03, -0.07 * sw, 0];
    r.chest = [0.02, -0.06 * sw, -0.02 * cw];
    r.head = [0.04, 0.1 * sw, 0];
    r.thigh_L = [-0.5 * sw - 0.05, 0, 0];
    r.thigh_R = [0.5 * sw - 0.05, 0, 0];
    r.shin_L = [0.12 + 0.75 * Math.max(0, -cw) ** 1.2, 0, 0];
    r.shin_R = [0.12 + 0.75 * Math.max(0, cw) ** 1.2, 0, 0];
    r.foot_L = [0.25 * sw - 0.1 * Math.max(0, -cw), 0, 0];
    r.foot_R = [-0.25 * sw - 0.1 * Math.max(0, cw), 0, 0];
    r.arm_L = [0.45 * sw, 0, -0.12];
    r.arm_R = [-0.45 * sw, 0, 0.12];
    r.forearm_L = [-0.3 - 0.25 * Math.max(0, -sw), 0, 0];
    r.forearm_R = [-0.3 - 0.25 * Math.max(0, sw), 0, 0];
    return { rot: r, hipsY: -0.03 + 0.03 * Math.abs(cw), face: { open: 0.45, brow: 0.15 }, hands: { L: [0.45], R: [0.45] } };
  },

  wave: (t) => {
    const r = relaxed(t, 0.5);
    r.arm_R = [-0.35, 0.2, -1.2];
    r.forearm_R = [-0.1, 0, -1.45 + 0.38 * Math.sin(t * 8)];
    r.hand_R = [0, -1.35, 0.15 * Math.sin(t * 8)];
    r.head = [0.02, -0.12, -0.08];
    r.chest = [0, 0.05, -0.04];
    return { rot: r, face: { open: 0.95, brow: 0.55 }, hands: { L: [0.35], R: [0.05, 0.4] } };
  },

  cheer: (t) => {
    const r = relaxed(t, 0);
    const hop = Math.max(0, Math.sin(t * 7));
    r.arm_L = [-0.2, 0, 2.55 + 0.1 * Math.sin(t * 7)];
    r.arm_R = [-0.2, 0, -2.55 - 0.1 * Math.sin(t * 7)];
    r.forearm_L = [-0.25, 0, 0.2];
    r.forearm_R = [-0.25, 0, -0.2];
    r.head = [-0.12, 0, 0];
    r.thigh_L = [-0.25 * hop, 0, 0];
    r.thigh_R = [-0.25 * hop, 0, 0];
    r.shin_L = [0.45 * hop, 0, 0];
    r.shin_R = [0.45 * hop, 0, 0];
    return { rot: r, hipsY: 0.07 * hop, face: { open: 1, brow: 0.9 }, hands: { L: [1.1, 0, 1], R: [1.1, 0, 1] } };
  },

  // Sentado (banco do glögi, cavalinho do carrossel). s.seatDrop abaixa o
  // quadril até o assento; s.cup = 'L' | 'R' segura uma caneca/biscoito com
  // essa mão; s.toast (0..1) levanta a caneca para o brinde.
  sit: (t, s) => {
    const r = relaxed(t, 0.25);
    r.hips = [0, 0, 0];
    r.spine = [0.06 + 0.01 * Math.sin(t * 1.7), 0, 0];
    r.thigh_L = [-1.5, 0, -0.08];
    r.thigh_R = [-1.5, 0, 0.08];
    r.shin_L = [1.45 + 0.05 * Math.sin(t * 1.1), 0, 0];
    r.shin_R = [1.45 + 0.05 * Math.sin(t * 1.3 + 1), 0, 0];
    r.foot_L = [0.05, 0, 0];
    r.foot_R = [0.05, 0, 0];
    if (s.astride) {
      // Montado (cavalinho do carrossel): pernas abertas dos dois lados.
      r.thigh_L = [-0.95, 0, -0.42];
      r.thigh_R = [-0.95, 0, 0.42];
      r.shin_L = [1.05, 0, 0.1];
      r.shin_R = [1.05, 0, -0.1];
    }
    // Mãos no colo.
    r.arm_L = [-0.45, 0, -0.18];
    r.arm_R = [-0.45, 0, 0.18];
    r.forearm_L = [-0.75, 0, 0.15];
    r.forearm_R = [-0.75, 0, -0.15];
    const hands = { L: [0.45], R: [0.45] };
    if (s.cup) {
      const side = s.cup;
      const sg = side === 'L' ? 1 : -1;
      const k = s.toast ?? 0;
      r[`arm_${side}`] = [-0.55 - 0.6 * k, -0.15 * sg * k, sg * (-0.12 - 0.45 * k)];
      r[`forearm_${side}`] = [-1.45 + 0.45 * k, 0, sg * 0.35 * k];
      r[`hand_${side}`] = [0.2, 0, 0];
      hands[side] = [0.9, 0, 0.7];
      r.head = [0.05 - 0.1 * k, -sg * 0.25 * k, 0];
    }
    return { rot: r, hipsY: s.seatDrop ?? -0.45, face: { open: 0.6 + 0.4 * (s.toast ?? 0), brow: 0.25 }, hands };
  },

  // Em pé, mostrando o que tem na mão s.cup ('L' | 'R') na frente do peito.
  present: (t, s) => {
    const r = relaxed(t, 0.3);
    const side = s.cup ?? 'R';
    const sg = side === 'L' ? 1 : -1;
    r[`arm_${side}`] = [-0.75, 0, sg * -0.25];
    r[`forearm_${side}`] = [-1.35, 0, sg * 0.25];
    r[`hand_${side}`] = [0.1, 0, 0];
    r.head = [0.12, -sg * 0.12, sg * 0.06];
    return { rot: r, face: { open: 1, brow: 0.6, squint: 0.2 }, hands: { [side]: [0.9, 0, 0.7], [side === 'L' ? 'R' : 'L']: [0.35] } };
  },

  hold: (t, s) => {
    // O braço de dentro é resolvido por cinemática inversa no casal.
    const r = s.walking ? CLIPS.walk(t, s).rot : relaxed(t, 0.6);
    return { rot: r, hipsY: s.walking ? -0.03 + 0.03 * Math.abs(Math.cos(s.phase)) : 0, face: { open: 0.55, brow: 0.2 }, hands: { L: [0.4], R: [0.4] } };
  },
};

// Poses marcantes de cada um (tiradas dos prints do Snapchat).
const SIGNATURE = {
  // Daniel: braço esquerdo aberto para o lado, palma para cima ("tcharam").
  daniel: (t) => {
    const r = relaxed(t, 0.4);
    r.arm_L = [-0.35, 0, 0.95 + 0.04 * Math.sin(t * 2)];
    r.forearm_L = [-0.25, -0.2, 0.25];
    r.hand_L = [0, 1.2, 0.3];
    r.arm_R = [0.15, 0, 0.35];
    r.forearm_R = [-0.6, 0, 0];
    r.head = [0.02, 0.15, 0.08];
    r.hips = [0, 0.1, 0.03];
    return { rot: r, face: { open: 1, brow: 0.45 }, hands: { L: [0.12, 0.5], R: [0.5] } };
  },
  // Marta: braço direito lá no alto, cabeça inclinada, gargalhando.
  marta: (t) => {
    const r = relaxed(t, 0.4);
    r.arm_R = [-0.35, 0, -2.25 + 0.06 * Math.sin(t * 3)];
    r.forearm_R = [-0.3, 0, -0.55];
    r.hand_R = [0, 0, -0.3];
    r.head = [0.0, 0.1, -0.14 + 0.03 * Math.sin(t * 6)];
    r.chest = [0, 0.05, -0.05];
    r.hips = [0, -0.05, 0.05];
    r.thigh_R = [-0.1, 0, -0.06];
    return { rot: r, face: { open: 1, brow: 0.6, squint: 0.4 }, hands: { L: [0.4], R: [0.9, 0, 0.8] } };
  },
};

export function createAnimator(av) {
  const B = av.rig.bones;
  const hipsRest = B.hips.position.clone();
  const weights = Object.fromEntries(BODY.map((n) => [n, n === 'idle' ? 1 : 0]));
  let current = 'idle';
  const state = { phase: 0, walking: false, speed: 1 };
  const openS = spring(70, 12);
  const browS = spring(60, 10);
  const squintS = spring(60, 10);
  let blinkIn = 1 + Math.random() * 2;
  let blinkT = -1;
  let look = [0, 0];
  let lookTarget = [0, 0];
  let lookIn = 1;
  const acc = {};
  const sig = SIGNATURE[av.name];

  return {
    get current() {
      return current;
    },
    play(name) {
      current = BODY.includes(name) ? name : 'idle';
    },
    // Pose sentada: altura do assento (no espaço do esqueleto) e caneca.
    setSeat(seatY) {
      state.seatDrop = seatY - hipsRest.y;
    },
    setAstride(on) {
      state.astride = on;
    },
    setCup(side, toast = 0) {
      state.cup = side;
      state.toast = toast;
    },
    setWalking(on, speed = 1) {
      state.walking = on;
      state.speed = speed;
    },
    update(dt, t) {
      const walkingNow = current === 'walk' || (current === 'hold' && state.walking);
      state.phase += dt * 7.5 * state.speed * (walkingNow ? 1 : 0);
      for (const n of BODY) weights[n] += ((n === current ? 1 : 0) - weights[n]) * Math.min(1, dt * 6);

      // Mistura das poses.
      for (const k in acc) acc[k].set(0, 0, 0);
      let hipsY = 0;
      let open = 0;
      let brow = 0;
      let squint = 0;
      const handMix = { L: [0, 0, 0], R: [0, 0, 0] };
      let total = 0;
      for (const n of BODY) {
        const w = weights[n];
        if (w < 0.002) continue;
        const c = n === 'signature' ? sig(t, state) : CLIPS[n](t, state);
        total += w;
        for (const [bone, r] of Object.entries(c.rot)) {
          if (!acc[bone]) acc[bone] = new THREE.Vector3();
          acc[bone].x += r[0] * w;
          acc[bone].y += r[1] * w;
          acc[bone].z += r[2] * w;
        }
        hipsY += (c.hipsY ?? 0) * w;
        open += (c.face?.open ?? 0.3) * w;
        brow += (c.face?.brow ?? 0) * w;
        squint += (c.face?.squint ?? 0) * w;
        for (const s of ['L', 'R']) {
          const h = c.hands?.[s] ?? [0.35];
          handMix[s][0] += (h[0] ?? 0.35) * w;
          handMix[s][1] += (h[1] ?? 0) * w;
          handMix[s][2] += (h[2] ?? 0) * w;
        }
      }
      total = total || 1;
      for (const [bone, v] of Object.entries(acc)) {
        if (B[bone]) B[bone].rotation.set(v.x / total, v.y / total, v.z / total);
      }
      B.hips.position.set(hipsRest.x, hipsRest.y + hipsY / total, hipsRest.z);
      for (const s of ['L', 'R']) av.hands[s].set(...handMix[s].map((v) => v / total));

      // Rosto: boca (com fala leve), sobrancelhas, piscar e olhar.
      const talk = current === 'idle' ? 0.08 * Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 0.7) > 0.6 ? 1 : 0) : 0;
      av.face.mouth.set(Math.min(1, Math.max(0, openS.step(open / total + talk, dt))));
      av.face.brows.set(browS.step(brow / total, dt), 0);
      blinkIn -= dt;
      if (blinkIn <= 0) {
        blinkT = 0;
        blinkIn = 2 + Math.random() * 3.5;
      }
      let close = 0;
      if (blinkT >= 0) {
        blinkT += dt;
        close = Math.sin(Math.min(1, blinkT / 0.17) * Math.PI);
        if (blinkT > 0.17) blinkT = -1;
      }
      lookIn -= dt;
      if (lookIn <= 0) {
        lookTarget = [(Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.15];
        lookIn = 1 + Math.random() * 2.5;
      }
      look = look.map((v, i) => v + (lookTarget[i] - v) * Math.min(1, dt * 10));
      av.face.eyes.set(close, look, squintS.step(squint / total, dt));
    },
  };
}
