import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Jato da "Love Air": modelo low-poly enviado pelo Daniel (convertido de .blend
// para GLB por ref/jet_export.py). O nariz aponta para +x, as asas ficam no
// eixo z. As texturas originais não vieram com o arquivo, então a pintura da
// Love Air é desenhada no próprio material (faixa vermelha, janelinhas, cauda
// vermelha com coração), calculada pela posição de cada ponto da fuselagem.

const SCALE = 0.2; // ~2,6 unidades de comprimento, como o aviãozinho anterior

// O modelo vem num módulo JS (base64, gerado por ref/glb_to_js.mjs), carregado
// sob demanda num pedaço separado do bundle.
let jetPromise = null;
export function preloadPlane() {
  if (!jetPromise) {
    jetPromise = import('../assets/models/jet.js').then(({ default: b64 }) => {
      const bin = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
      return new GLTFLoader().parseAsync(bin.buffer, '');
    });
  }
  return jetPromise;
}

// Material da fuselagem com a pintura feita no shader.
function liveryMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.32, metalness: 0.05 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vLocal;
float dot2(vec2 v) { return dot(v, v); }
// Distância até um coração (0..1 de altura), de Inigo Quilez.
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float band(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec3 p = vLocal;
  vec3 red = vec3(0.78, 0.06, 0.12);
  vec3 navy = vec3(0.06, 0.09, 0.2);
  float aw = 0.02;
  float onFuselage = 1.0 - smoothstep(1.05, 1.25, abs(p.z));
  // Faixa vermelha lateral ao longo da fuselagem.
  float stripe = band(p.y, -0.36, -0.14, aw) * band(p.x, -6.6, 5.2, 0.05) * onFuselage;
  // Janelinhas redondas acima da faixa (só nas laterais).
  vec2 wq = vec2((fract((p.x + 0.3) / 0.62) - 0.5) * 0.62, p.y - 0.2);
  float win = (1.0 - smoothstep(0.09, 0.11, length(wq))) * band(p.x, -3.4, 3.0, 0.05) * smoothstep(0.35, 0.55, abs(p.z)) * onFuselage;
  // Para-brisa da cabine.
  float cockpit = band(p.x, 4.35, 5.35, 0.04) * band(p.y, 0.18, 0.5, 0.03) * smoothstep(0.15, 0.3, abs(p.z)) * onFuselage;
  // Cauda vermelha (deriva e estabilizador em T) com coração branco.
  float tail = smoothstep(0.85, 1.05, p.y) * (1.0 - smoothstep(-3.0, -2.6, p.x));
  float heart = 1.0 - smoothstep(-0.02, 0.02, sdHeart(vec2((p.x + 5.35) / 0.95, (p.y - 1.45) / 0.95)));
  heart *= (1.0 - smoothstep(0.35, 0.5, abs(p.z)));
  vec3 col = diffuseColor.rgb;
  col = mix(col, red, max(stripe, tail));
  col = mix(col, vec3(1.0), heart * tail);
  col = mix(col, navy, max(win, cockpit));
  diffuseColor.rgb = col;
}`,
      );
  };
  return m;
}

export function createPlane() {
  const group = new THREE.Group();
  const body = new THREE.Group(); // inclina com a subida/descida
  group.add(body);
  const gear = new THREE.Group(); // trem de pouso (aparece no pouso)
  gear.visible = false;

  preloadPlane().then((gltf) => {
    const jet = gltf.scene.clone(true);
    jet.scale.setScalar(SCALE);
    const livery = liveryMaterial();
    const gearParts = [];
    jet.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material?.name === 'Body') o.material = livery;
      let p = o;
      while (p && p !== jet) {
        if (/gear/i.test(p.name)) {
          gearParts.push(o);
          break;
        }
        p = p.parent;
      }
    });
    // Origem do grupo na base das rodas (para pousar em y = 0).
    jet.updateMatrixWorld(true);
    const box = new THREE.Box3();
    gearParts.forEach((o) => box.expandByObject(o));
    const lift = box.isEmpty() ? 0.3 : -box.min.y;
    jet.position.y = lift;
    body.add(jet);
    // Rodinhas viram um grupo próprio (mesmas posições), para ligar/desligar.
    gearParts.forEach((o) => (o.userData.gear = true));
    gear.userData.parts = gearParts;
    applyGear();
  });

  function applyGear() {
    for (const o of gear.userData.parts ?? []) o.visible = gear.visible;
  }

  return {
    group,
    body,
    gear: {
      get visible() {
        return gear.visible;
      },
      set visible(v) {
        if (gear.visible !== v) {
          gear.visible = v;
          applyGear();
        }
      },
    },
    update(dt, t, { pitch = 0 } = {}) {
      body.rotation.z += (pitch - body.rotation.z) * Math.min(1, dt * 6);
      body.rotation.x = Math.sin(t * 1.3) * 0.05; // balanço suave das asas
    },
  };
}
