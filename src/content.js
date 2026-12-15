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
    // Barracas do mercado (PLANO.md, seção 12). Placa em estoniano, inglês menor embaixo.
    stalls: {
      glogi: { sign: 'Glögi', signSub: 'Hot mulled wine', vendorLine: 'Tere! Two glögi? With almonds, of course.' },
      gingerbread: { sign: 'Piparkoogid', signSub: 'Gingerbread', vendorLine: "Want to decorate one? It's a tradition here." },
      a1: { sign: 'Verivorst', signSub: 'Hot Estonian food', vendorLine: "Verivorst! Christmas isn't Christmas without it." },
      a2: { sign: 'Leib ja kringel', signSub: 'Rye bread and kringle', vendorLine: 'Fresh leib, still warm. Aitäh for stopping by!' },
      a3: { sign: 'Jõuluehted', signSub: 'Glass ornaments', vendorLine: "Each one is blown by hand. Careful, they're fragile!" },
      a4: { sign: 'Küünlad', signSub: 'Candles', vendorLine: 'Beeswax from Saaremaa. Smells like summer.' },
      a5: { sign: 'Martsipan', signSub: 'Tallinn marzipan', vendorLine: 'Marzipan pigs bring luck for the new year!' },
      a6: { sign: 'Röstitud mandlid', signSub: 'Roasted almonds', vendorLine: 'Cinnamon almonds! Smell that? Here, try one.' },
      b1: { sign: 'Kuum šokolaad', signSub: 'Hot chocolate', vendorLine: 'Extra marshmallows for the cold ones!' },
      b2: { sign: 'Villased sokid', signSub: 'Wool socks and mittens', vendorLine: 'Knitted by my own hands. Your feet will thank you.' },
      b3: { sign: 'Mütsid', signSub: 'Warm hats', vendorLine: 'Minus ten tonight! You need a proper hat.' },
      b4: { sign: 'Jõulukaardid', signSub: 'Christmas cards', vendorLine: 'Sending love far away? Cards reach anywhere.' },
      b5: { sign: 'Mesi', signSub: 'Honey', vendorLine: 'Linden honey, from the countryside. Taste?' },
      b6: { sign: 'Puidust mänguasjad', signSub: 'Wooden toys', vendorLine: 'Every toy made in my workshop. Spin the top!' },
      c1: {
        sign: 'Brasiilia nurk',
        signSub: 'A taste of Brazil',
        vendorLine: null, // sem atendente, de propósito
        foundLine: 'Found it! A little piece of my home.',
        takeOne: 'Take one',
        note: 'TODO: bilhete da barraca secreta (Daniel escreve)',
      },
      c2: { sign: 'Kadakas', signSub: 'Juniper wood crafts', vendorLine: 'Juniper from Saaremaa. It smells like the island.' },
      c3: { sign: 'Lina ja tikandid', signSub: 'Linen and embroidery', vendorLine: 'Every pattern tells a story from a different village.' },
      c4: { sign: 'Keraamika', signSub: 'Handmade ceramics', vendorLine: 'Little Old Town houses. Put a candle inside!' },
      c5: { sign: 'Sinep ja moos', signSub: 'Mustard and jam', vendorLine: 'Estonian mustard, very strong. Be brave!' },
    },
    // Fotos escondidas: arquivo em public/photos por barraca. Foto que não
    // existir simplesmente não aparece (pode apagar a linha também).
    hiddenPhotos: {
      a3: 'photos/1.jpg',
      b2: 'photos/2.jpg',
      b6: 'photos/3.jpg',
      c2: 'photos/4.jpg',
      c1: 'photos/5.jpg',
    },
    photoClose: 'Close',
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
    // Repetir uma parada já feita (aparece ao chegar perto dela de novo).
    replay: {
      glogi: 'Another glögi?',
      gingerbread: 'Decorate another cookie?',
      tree: 'Light the tree again?',
      carousel: 'Ride the carousel',
    },
    zoomIn: '+',
    zoomOut: '−',
  },

  // Bilhetes e álbum "Our notes" (os textos dos bilhetes ficam em cada parada).
  notes: {
    label: 'Note',
    keep: 'Keep',
    saved: 'Saved in Our notes',
    albumButton: 'Our notes',
    albumIcon: '✉',
    close: 'Close',
    stops: ['Glögi', 'Piparkoogid', 'The tree', 'Harju ice rink', 'Toompea'],
  },

  // 7. Barraca de glögi
  glogi: {
    title: 'Glögi',
    hint: 'Tap to sit down',
    toastHint: 'Tap to clink your mugs',
    cheers: 'Terviseks!',
    note: 'TODO: bilhete 1 (Daniel escreve)',
  },

  // 8. Barraca de piparkoogid
  gingerbread: {
    title: 'Piparkoogid',
    give: 'A gingerbread heart, just for you',
    hint: 'Draw on the cookie with your finger',
    clear: 'Start over',
    done: 'Done',
    after: 'Too pretty to eat',
    note: 'TODO: bilhete 2 (Daniel escreve)',
  },

  // 9. Árvore
  tree: {
    hint: 'Tap to light the tree',
    continue: 'Continue',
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
    whee: 'Wheee!',
    back: 'Back to the market',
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
