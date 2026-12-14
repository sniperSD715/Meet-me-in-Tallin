// Áudio: o navegador só libera som depois de um toque.
// unlockAudio() precisa rodar DENTRO do evento de toque (exigência do iOS):
// cria o AudioContext na hora. O Tone.js é carregado depois, sob demanda,
// e passa a usar esse mesmo contexto já liberado.

let rawCtx = null;
let tonePromise = null;

export function unlockAudio() {
  try {
    if (!rawCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      rawCtx = new AC();
    }
    rawCtx.resume();
    // Buffer silencioso: destrava o áudio em iPhones mais antigos.
    const buffer = rawCtx.createBuffer(1, 1, 22050);
    const source = rawCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(rawCtx.destination);
    source.start(0);
  } catch {
    /* sem áudio: o jogo segue mudo */
  }
}

export function isAudioUnlocked() {
  return !!rawCtx;
}

// Carrega o Tone.js (chunk separado) já ligado ao contexto liberado.
export function loadTone() {
  if (!rawCtx) return Promise.reject(new Error('audio locked'));
  if (!tonePromise) {
    tonePromise = import('tone').then((Tone) => {
      Tone.setContext(rawCtx, true);
      return Tone;
    });
  }
  return tonePromise;
}

// Volta o som quando a aba volta a ficar visível (o celular suspende o áudio).
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && rawCtx && rawCtx.state !== 'running') rawCtx.resume().catch(() => {});
});
