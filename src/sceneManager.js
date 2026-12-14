// Máquina de cenas: implementada na etapa 1.
// Por ora guarda só a ordem das cenas e o progresso salvo em localStorage.

export const SCENES = [
  'opening', 'invite', 'boarding', 'flight', 'landing', 'square',
  'glogi', 'gingerbread', 'tree', 'carousel', 'rink', 'viewpoint',
  'question', 'final',
];

const STORAGE_KEY = 'mmit-progress-v1';

export function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { scene: SCENES[0], notes: [], photos: [] };
  } catch {
    return { scene: SCENES[0], notes: [], photos: [] };
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* modo privado ou armazenamento cheio: o jogo segue sem salvar */
  }
}
