import * as THREE from 'three';

// Materiais PBR dos avatares e texturas geradas em código (sem arquivos externos).
// Todos são compartilhados (userData.shared) para o disposeGroup não liberar.

const cache = new Map();
const mark = (x) => {
  x.userData.shared = true;
  return x;
};

export function mat(key, make) {
  if (!cache.has(key)) cache.set(key, mark(make()));
  return cache.get(key);
}

export const skinMat = (color) =>
  mat(`skin-${color}`, () => {
    // Mesmo acabamento das cascas de cabelo/barba (cor por vértice), para as
    // bordas se fundirem sem degrau.
    return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0 });
  });

export const clothMat = (color, opts = {}) =>
  mat(`cloth-${color}-${opts.rough ?? 0.8}-${opts.map ? opts.map.uuid : ''}-${opts.bump ?? 1}`, () => {
    const m = new THREE.MeshStandardMaterial({
      color: opts.map ? 0xffffff : color,
      map: opts.map ?? null,
      roughness: opts.rough ?? 0.8,
      metalness: 0,
      side: THREE.DoubleSide,
      bumpMap: foldTexture(),
      bumpScale: opts.bump ?? 1,
    });
    m.emissive = new THREE.Color(opts.map ? 0x000000 : color).multiplyScalar(0.03);
    return m;
  });

export const plainMat = (color, rough = 0.5, metal = 0, extra = {}) =>
  mat(`plain-${color}-${rough}-${metal}-${JSON.stringify(extra)}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));

export const goldMat = () => plainMat(0xf1c24a, 0.22, 1);
export const gemMat = (color) =>
  mat(`gem-${color}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.05, metalness: 0.1, clearcoat: 1, emissive: new THREE.Color(color).multiplyScalar(0.25) }));

// ---------- texturas ----------

function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opts.color !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return mark(t);
}

// Dobras suaves de tecido (relevo): faixas onduladas e desfocadas.
let folds = null;
export function foldTexture() {
  if (folds) return folds;
  folds = canvasTex(
    128,
    256,
    (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      g.filter = 'blur(6px)';
      // Cada traço é desenhado também deslocado de uma largura/altura, para a
      // textura emendar sem linha na repetição.
      for (let i = 0; i < 26; i++) {
        const x = (i * 53) % w;
        const y = (i * 97) % h;
        g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)';
        g.lineWidth = 6 + (i % 4) * 3;
        for (const ox of [-w, 0, w]) {
          for (const oy of [-h, 0, h]) {
            g.beginPath();
            g.moveTo(x - 30 + ox, y + oy);
            g.bezierCurveTo(x + ox, y + 30 + oy, x + 20 + ox, y + 60 + oy, x + 50 + ox, y + 90 + oy);
            g.stroke();
          }
        }
      }
    },
    { color: false },
  );
  folds.repeat.set(3, 3);
  return folds;
}

// Bolinhas: fundo `bg` com bolinhas `dots` (lista de cores), em grade alternada.
export function dotsTexture(bg, dots, perRow = 3) {
  return mat(`dots-${bg}-${dots.join()}-${perRow}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      const step = w / perRow;
      let k = 0;
      for (let row = 0; row < perRow * 2; row++) {
        for (let col = 0; col < perRow + 1; col++) {
          const x = col * step + (row % 2 ? step / 2 : 0);
          const y = row * (step / 2) + step / 4;
          g.fillStyle = dots[k++ % dots.length];
          g.beginPath();
          g.ellipse(x % w, y % h, step * 0.2, step * 0.2, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
    }),
  );
}

// Fios das sobrancelhas da Marta (textura com traços finos).
export function browTexture(color) {
  return mat(`brow-${color}`, () =>
    canvasTex(256, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = color;
      g.lineCap = 'round';
      for (let i = 0; i < 140; i++) {
        const x = (i / 140) * w;
        const y = h * (0.35 + 0.3 * Math.sin(i * 1.7));
        g.lineWidth = 2 + (i % 3);
        g.globalAlpha = 0.6 + 0.4 * ((i * 7) % 5) / 5;
        g.beginPath();
        g.moveTo(x, y + 14);
        g.lineTo(x + 14, y - 10);
        g.stroke();
      }
    }),
  );
}

// Cabelo: mechas finas em tons próximos (dá brilho e direção de fios).
export function hairTexture(base, light, dark) {
  return mat(`hair-${base}-${light}-${dark}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 220; i++) {
        const x = (i * 37) % w;
        g.strokeStyle = i % 3 === 0 ? light : dark;
        g.globalAlpha = 0.18 + ((i * 13) % 10) / 40;
        g.lineWidth = 1 + (i % 3);
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h);
        g.stroke();
      }
    }),
  );
}
