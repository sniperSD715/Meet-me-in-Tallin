// Todo texto que aparece na tela vem deste arquivo.
// Textos marcados com TODO são do Daniel: não inventar, só ele escreve.
// Convenção: um placeholder começa com "TODO:" (veja isTodo abaixo).

export const isTodo = (text) => typeof text === 'string' && text.startsWith('TODO:');

export const config = {
  // Jaanipäev (verão estoniano): 23/06/2027, meia-noite em Tallinn (EEST, UTC+3).
  summerDate: '2027-06-23T00:00:00+03:00',
  timeZones: {
    bh: 'America/Sao_Paulo',
    tallinn: 'Europe/Tallinn',
  },
  // Embarque liberado: 24/12/2026 às 15h de Brasília.
  giftDate: '2026-12-24T15:00:00-03:00',
};

export const content = {
  // 1. Abertura
  opening: {
    title: 'Meet Me in Tallinn',
    loading: 'Your date is getting ready...',
    tap: 'Tap to open',
    sound: 'Turn your sound on 🔊',
  },

  // 2. Convite
  invite: {
    greeting: 'Tere, Marta!',
    // Exemplo: o Daniel pode reescrever.
    question: 'Will you go on a Christmas date with me in Tallinn?',
    yes: 'Yes',
    thinkAgain: 'Think again',
    niceTry: 'Nice try',
  },

  // 3. Cartão de embarque
  boarding: {
    header: 'Boarding pass',
    airline: 'Love Air',
    flightLabel: 'Flight',
    flightNo: 'XO 2412', // XO = beijos e abraços; 24/12
    fromLabel: 'From',
    toLabel: 'To',
    dateLabel: 'Date',
    gateLabel: 'Gate',
    gate: 'Snow 1',
    from: 'CNF',
    fromCity: 'Belo Horizonte',
    to: 'TLL',
    toCity: 'Tallinn',
    date: 'Tonight',
    seats: ['1A', '1B'],
    seatLabel: 'Seats',
    classLabel: 'Class',
    travelClass: 'Love',
    passengerLabel: 'Passengers',
    passengers: ['Daniel', 'Marta'],
    stamp: 'BOARDING',
    barcodeHint: 'Tap the barcode',
    barcodeMessage: 'TODO: frase do código de barras (Daniel escreve)',
    board: 'Board the plane',
  },

  // 4. Voo
  flight: {
    hint: 'Hold to fly up, release to glide down',
    ringsLabel: 'Golden rings',
    ringsTotal: 12,
    heartFull: 'Heart full!',
    skip: 'Skip',
    almostThere: 'Almost there...',
  },

  // 5. Pouso
  landing: {
    estonian: 'Tere tulemast Tallinna!',
    english: 'Welcome to Tallinn',
    continue: "Let's go",
  },

  // 6. Praça (Raekoja plats)
  square: {
    placeName: 'Raekoja plats',
    joystickHint: 'Drag to walk together',
    goalIcon: '★',
    rotateHint: 'Drag on the right side to look around',
    goals: {
      glogi: 'Find the glögi stall',
      gingerbread: 'Visit the piparkoogid stall',
      tree: 'Go to the Christmas tree',
      carousel: 'Ride the carousel (optional)',
      rink: 'Walk to the ice rink on Harju street',
      viewpoint: 'Climb up to Toompea',
    },
    landmarks: {
      townHall: 'Town Hall',
      tree: 'Christmas tree',
      stalls: 'Christmas market',
      carousel: 'Carousel',
      santa: "Santa's cottage",
    },
    photoFound: 'You found a photo!',
  },

  // 7. Barraca de glögi
  glogi: {
    title: 'Glögi',
    hint: 'Tap to sit down',
    cheers: 'Terviseks!',
    note: 'TODO: bilhete 1 (Daniel escreve)',
  },

  // 8. Barraca de piparkoogid
  gingerbread: {
    title: 'Piparkoogid',
    hint: 'Draw on the cookie with your finger',
    done: 'Done',
    note: 'TODO: bilhete 2 (Daniel escreve)',
  },

  // 9. Árvore
  tree: {
    hint: 'Tap to light the tree',
    cardTitle: 'Since 1441',
    cardText:
      'A Christmas tree has stood in Tallinn Town Hall Square since 1441, ' +
      'one of the oldest traditions of its kind in Europe.',
    note: 'TODO: bilhete 3 (Daniel escreve)',
  },

  // 10. Carrossel
  carousel: {
    hint: 'Hop on for a ride?',
    ride: 'Ride',
    skip: 'Maybe later',
  },

  // 11. Pista de gelo da rua Harju
  rink: {
    title: 'Harju street ice rink',
    holdHint: 'Hold to glide',
    tapHint: 'Tap to spin',
    note: 'TODO: bilhete 4 (Daniel escreve)',
  },

  // 12. Mirante Kohtuotsa (Toompea)
  viewpoint: {
    title: 'Kohtuotsa viewpoint',
    subtitle: 'Toompea',
    letterOpen: 'Open the letter',
    note: 'TODO: bilhete 5, em formato de carta (Daniel escreve)',
  },

  // 13. Pergunta final
  question: {
    text: 'TODO: pergunta final (Daniel escreve)',
    yes: 'Yes',
    no: 'No',
    afterYes: 'Häid jõule!',
  },

  // 14. Final "Our notes"
  final: {
    title: 'Our notes',
    countdownLabel: 'Until Jaanipäev, the Estonian summer',
    days: 'days',
    hours: 'hours',
    minutes: 'min',
    seconds: 'sec',
    clockBh: 'Belo Horizonte',
    clockTallinn: 'Tallinn',
    playAgain: 'Play again',
    seeNotes: 'See our notes',
    photosTitle: 'Photos we found',
    notesTitle: 'Notes',
    noteLocked: 'Not found yet',
  },
};

// Textos de desenvolvimento (cenas ainda não construídas). Some no jogo final.
content.dev = {
  comingSoon: 'To be continued...',
  restart: 'Start over',
  dragToTurn: 'Drag to turn around',
  daniel: 'Daniel',
  marta: 'Marta',
  both: 'Both',
  idle: 'Idle',
  walk: 'Walk',
  wave: 'Wave',
  signature: 'Pose',
  cheer: 'Cheer',
  hold: 'Hold hands',
  holdWalk: 'Walk together',
  view_body: 'Body',
  view_face: 'Face',
  view_game: 'Game view',
};

export default content;
