import { loadTone } from './audio.js';

// Efeitos curtos de caixinha de música, compostos em código.
let bell = null;

async function getBell() {
  const Tone = await loadTone();
  if (!bell) {
    bell = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.003, decay: 0.7, sustain: 0, release: 0.5 },
    }).toDestination();
    bell.volume.value = -12;
  }
  return { Tone, bell };
}

function play(notes, gap = 0.11) {
  getBell()
    .then(({ Tone, bell: b }) => {
      const now = Tone.now() + 0.02;
      notes.forEach((n, i) => b.triggerAttackRelease(n, '8n', now + i * gap));
    })
    .catch(() => {});
}

export const sfx = {
  open: () => play(['G5', 'C6', 'E6', 'G6'], 0.09),
  tap: () => play(['E6'], 0),
  dodge: () => play(['A5', 'E5'], 0.07),
  yes: () => play(['C6', 'E6', 'G6', 'C7'], 0.12),
  stamp: () => play(['C5', 'G4'], 0.03),
  beep: () => play(['A6'], 0),
  // Argola do voo: a nota sobe a cada argola (escala de dó maior).
  ring: (n) => {
    const scale = ['C6', 'D6', 'E6', 'F6', 'G6', 'A6', 'B6', 'C7', 'D7', 'E7', 'F7', 'G7'];
    play([scale[Math.min(n, scale.length - 1)]], 0);
  },
  full: () => play(['G6', 'C7', 'E7', 'G7'], 0.08),
  land: () => play(['E6', 'G6', 'C7'], 0.14),
  // Sininho de guardar o bilhete.
  keep: () => play(['G6', 'C7', 'E7', 'G7', 'C8'], 0.06),
  clink: () => play(['E7', 'B7', 'E7'], 0.05),
  light: () => play(['C6', 'E6', 'G6', 'C7', 'E7', 'G7', 'C8'], 0.16),
};

// Vibração curta (Android; o iPhone ignora).
export function buzz(pattern = 20) {
  try {
    // O navegador só deixa vibrar depois de um toque na página.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate?.(pattern);
  } catch {
    /* sem vibração */
  }
}
