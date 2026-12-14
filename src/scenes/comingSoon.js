import { h } from '../ui/dom.js';

// Tela provisória para cenas ainda não construídas (só durante o desenvolvimento).
export function createComingSoon({ stage, ui, manager, content, requested }) {
  const c = content.dev;
  const screen = h(
    'div',
    { class: 'screen' },
    h('div', { class: 'top fade-in' }, h('h1', { class: 'title' }, c.comingSoon), h('p', { class: 'hint' }, requested)),
    h(
      'div',
      { class: 'bottom' },
      h('button', { class: 'btn', type: 'button', onclick: () => manager.restart() }, c.restart),
    ),
  );

  return {
    enter() {
      stage.setCamera();
      ui.append(screen);
    },
  };
}
