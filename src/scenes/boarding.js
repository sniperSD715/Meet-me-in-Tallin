import { h } from '../ui/dom.js';
import { sfx, buzz } from '../audio/sfx.js';
import { preloadPlane } from '../world/plane.js';

// Cena 3: cartão de embarque CNF -> TLL. O carimbo BOARDING bate sozinho;
// o código de barras, ao toque, vira e mostra a frase do Daniel.

const SVG = 'http://www.w3.org/2000/svg';

// Avião pequeno (ícone decorativo desenhado em SVG).
function planeIcon() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'pass-plane');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', 'M2 13.5 9 12 13 4h2l-1.5 8H20l2-2.5h1.5L22 13l1.5 3.5H22L20 14h-6.5L15 22h-2l-4-8-7-1.5z');
  svg.append(p);
  return svg;
}

// Código de barras com larguras pseudoaleatórias (sempre o mesmo desenho).
function barcode() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 200 50');
  svg.setAttribute('preserveAspectRatio', 'none');
  let x = 0;
  let seed = 2412;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  while (x < 200) {
    const w = 1 + Math.floor(rnd() * 4);
    const r = document.createElementNS(SVG, 'rect');
    r.setAttribute('x', x);
    r.setAttribute('y', 0);
    r.setAttribute('width', w);
    r.setAttribute('height', 50);
    svg.append(r);
    x += w + 1 + Math.floor(rnd() * 3);
  }
  return svg;
}

export function createBoarding({ stage, ui, manager, content }) {
  const c = content.boarding;
  let timers = [];
  let flipped = false;

  const field = (label, value, cls = '') => h('div', { class: `pass-field ${cls}` }, h('small', {}, label), h('b', {}, value));

  const message = h('p', { class: 'pass-message' }, c.barcodeMessage);
  const codeBtn = h('button', { class: 'pass-barcode', type: 'button', 'aria-label': c.barcodeHint }, barcode());
  const hint = h('p', { class: 'pass-hint' }, c.barcodeHint);
  const stamp = h('div', { class: 'pass-stamp' }, c.stamp);
  const board = h('button', { class: 'btn red hidden-soft', type: 'button' }, c.board);

  const card = h(
    'div',
    { class: 'pass fade-in' },
    h('div', { class: 'pass-head' }, h('span', { class: 'pass-airline' }, c.airline), h('span', {}, c.header)),
    h(
      'div',
      { class: 'pass-route' },
      h('div', { class: 'pass-city' }, h('small', {}, c.fromLabel), h('strong', {}, c.from), h('span', {}, c.fromCity)),
      planeIcon(),
      h('div', { class: 'pass-city right' }, h('small', {}, c.toLabel), h('strong', {}, c.to), h('span', {}, c.toCity)),
    ),
    h(
      'div',
      { class: 'pass-grid' },
      field(c.passengerLabel, c.passengers.join(' & '), 'wide'),
      field(c.dateLabel, c.date),
      field(c.flightLabel, c.flightNo),
      field(c.seatLabel, c.seats.join(' · ')),
      field(c.classLabel, c.travelClass, 'love'),
      field(c.gateLabel, c.gate),
    ),
    h('div', { class: 'pass-tear' }),
    h('div', { class: 'pass-code' }, codeBtn, message, hint),
    stamp,
  );

  const screen = h('div', { class: 'screen boarding' }, h('div', { class: 'top' }), card, h('div', { class: 'bottom' }, board));

  function flip() {
    flipped = !flipped;
    sfx.beep();
    buzz(10);
    card.classList.toggle('show-message', flipped);
  }

  return {
    enter() {
      preloadPlane(); // o jato já começa a carregar para o voo
      stage.setCamera([0, 9, 12], [0, 2, 0]);
      ui.append(screen);
      codeBtn.addEventListener('click', flip);
      message.addEventListener('click', flip);
      board.addEventListener('click', () => {
        sfx.tap();
        manager.next();
      });
      // Carimbo bate depois que o cartão aparece; então libera o embarque.
      timers.push(
        setTimeout(() => {
          stamp.classList.add('in');
          sfx.stamp();
          buzz([15, 30, 25]);
        }, 1100),
      );
      timers.push(setTimeout(() => board.classList.remove('hidden-soft'), 1700));
    },
    exit() {
      timers.forEach(clearTimeout);
      timers = [];
    },
  };
}
