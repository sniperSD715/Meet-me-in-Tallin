import { h, wait } from './dom.js';
import { saveProgress } from '../sceneManager.js';
import { sfx, buzz } from '../audio/sfx.js';

// Bilhetes (1 a 5) e o álbum "Our notes".
// Os textos dos bilhetes são do Daniel e ficam em content.js (content[id].note).
// O progresso guarda os ids dos bilhetes já guardados em progress.notes.

export const NOTE_IDS = ['glogi', 'gingerbread', 'tree', 'rink', 'viewpoint'];

/**
 * Mostra o bilhete da parada `id` e espera o toque em "Keep".
 * Bilhete vazio (o Daniel pode deixar o 3 sem texto) é pulado.
 * Resolve quando o bilhete já foi guardado e saiu da tela.
 */
export async function showNote({ ui, content, progress, id }) {
  const text = content[id]?.note;
  if (!text) return;
  const n = NOTE_IDS.indexOf(id) + 1;
  const c = content.notes;
  let resolve;
  const done = new Promise((r) => (resolve = r));
  const keep = h('button', { class: 'btn', type: 'button' }, c.keep);
  const card = h(
    'div',
    { class: 'note-card' },
    h('p', { class: 'note-label' }, `${c.label} ${n}`),
    h('p', { class: 'note-text' }, text),
    keep,
  );
  const overlay = h('div', { class: 'note-overlay' }, card);
  ui.append(overlay);
  requestAnimationFrame(() => overlay.classList.add('show'));
  sfx.open();
  keep.addEventListener(
    'click',
    async () => {
      keep.disabled = true;
      if (!progress.notes.includes(id)) progress.notes.push(id);
      saveProgress(progress);
      sfx.keep();
      buzz([15, 40, 15]);
      card.classList.add('kept');
      overlay.classList.remove('show');
      const toast = h('div', { class: 'note-toast' }, `${c.albumIcon}  ${c.saved}`);
      ui.append(toast);
      await wait(900);
      overlay.remove();
      await wait(500);
      toast.remove();
      resolve();
    },
    { once: true },
  );
  return done;
}

/** Abre o álbum: os cinco bilhetes (guardados ou ainda não) e as fotos achadas. */
export function openAlbum({ ui, content, progress, onClose }) {
  const c = content.notes;
  const f = content.final;
  const items = NOTE_IDS.map((id, i) => {
    const kept = progress.notes.includes(id) && content[id]?.note;
    return h(
      'li',
      { class: `album-note${kept ? '' : ' locked'}` },
      h('p', { class: 'note-label' }, `${c.label} ${i + 1} · ${c.stops[i]}`),
      h('p', { class: 'note-text' }, kept ? content[id].note : f.noteLocked),
    );
  });
  const photos = (progress.photos ?? []).map((src) => h('img', { class: 'album-photo', src, alt: '' }));
  const close = h('button', { class: 'btn small', type: 'button' }, c.close);
  const panel = h(
    'div',
    { class: 'album-panel' },
    h('h2', { class: 'album-title' }, f.title),
    h('p', { class: 'album-section' }, f.notesTitle),
    h('ul', { class: 'album-list' }, items),
    photos.length ? h('p', { class: 'album-section' }, f.photosTitle) : null,
    photos.length ? h('div', { class: 'album-photos' }, photos) : null,
    close,
  );
  const overlay = h('div', { class: 'album-overlay' }, panel);
  ui.append(overlay);
  requestAnimationFrame(() => overlay.classList.add('show'));
  sfx.tap();
  close.addEventListener('click', () => {
    overlay.classList.remove('show');
    setTimeout(() => overlay.remove(), 300);
    onClose?.();
  });
}

/** Botão do álbum (canto de cima, à direita), com o número de bilhetes guardados. */
export function createAlbumButton({ ui, content, progress, onOpen, onClose }) {
  const c = content.notes;
  const badge = h('span', { class: 'album-badge' });
  const btn = h('button', { class: 'album-btn', type: 'button', 'aria-label': c.albumButton }, h('span', { class: 'album-icon' }, c.albumIcon), badge);
  const refresh = () => {
    const n = progress.notes.length;
    badge.textContent = n;
    badge.style.display = n ? '' : 'none';
  };
  refresh();
  btn.addEventListener('click', () => {
    onOpen?.();
    openAlbum({ ui, content, progress, onClose });
  });
  return { el: btn, refresh };
}
