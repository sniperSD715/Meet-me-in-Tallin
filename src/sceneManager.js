// Máquina de cenas.
// Cada cena é uma fábrica: (ctx) => { enter(), update(dt, t), exit() }.
// ctx traz: stage (palco 3D), ui (elemento da interface), manager, content.
// A troca de cena faz um fade azul-noite, chama exit() da atual e enter() da nova.

export const SCENES = [
  'opening', 'invite', 'boarding', 'flight', 'landing', 'square',
  'glogi', 'gingerbread', 'tree', 'carousel', 'rink', 'viewpoint',
  'question', 'final',
];

// Cena usada quando a próxima ainda não foi construída (desenvolvimento).
export const FALLBACK = 'comingSoon';

const STORAGE_KEY = 'mmit-progress-v1';
const FADE_MS = 450;

const emptyProgress = () => ({ scene: SCENES[0], notes: [], photos: [] });

export function loadProgress() {
  try {
    return { ...emptyProgress(), ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* modo privado ou armazenamento cheio: o jogo segue sem salvar */
  }
}

export function clearProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nada a limpar */
  }
}

export class SceneManager {
  constructor(ctx) {
    this.ctx = { ...ctx, manager: this };
    this.factories = new Map();
    this.current = null;
    this.currentName = null;
    this.busy = false;
    this.fadeEl = document.getElementById('fade');
    this.progress = loadProgress();
    ctx.stage.onUpdate((dt, t) => this.current?.update?.(dt, t));
  }

  register(name, factory) {
    this.factories.set(name, factory);
    return this;
  }

  has(name) {
    return this.factories.has(name);
  }

  async go(name) {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.fade(1);
      try {
        this.current?.exit?.();
      } catch (err) {
        console.error(err);
      }
      this.ctx.ui.replaceChildren();

      const built = this.factories.has(name);
      if (built && name !== 'opening' && SCENES.includes(name)) {
        this.progress.scene = name;
        saveProgress(this.progress);
      }
      this.currentName = name;
      const factory = this.factories.get(built ? name : FALLBACK);
      this.current = factory({ ...this.ctx, requested: name });
      this.current.enter?.();
      await this.fade(0);
    } finally {
      this.busy = false;
    }
  }

  // Próxima cena na ordem do jogo.
  next() {
    const i = SCENES.indexOf(this.currentName);
    return this.go(SCENES[Math.min(i + 1, SCENES.length - 1)]);
  }

  // Para onde ir depois da abertura: a última cena salva, ou o convite.
  resumeTarget() {
    const saved = this.progress.scene;
    return saved && saved !== 'opening' && this.factories.has(saved) ? saved : 'invite';
  }

  restart() {
    clearProgress();
    this.progress = loadProgress();
    return this.go('opening');
  }

  fade(opacity) {
    const el = this.fadeEl;
    if (!el) return Promise.resolve();
    if (Number(getComputedStyle(el).opacity) === opacity) return Promise.resolve();
    el.classList.toggle('blocking', opacity > 0);
    el.style.opacity = String(opacity);
    return new Promise((resolve) => setTimeout(resolve, FADE_MS));
  }
}
