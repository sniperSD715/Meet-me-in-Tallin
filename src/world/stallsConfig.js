// Ficha visual de cada barraca do mercado (PLANO.md, seção 12).
// Os textos (placa, fala) ficam em content.js (square.stalls); aqui só o visual.
//
// wood: 'dark' | 'medium' | 'reddish' | 'tallinnRed'
// garland: 'green' | 'baubles' | 'brazil'      top: 'star' | 'pine' | 'none'
// front: objeto na frente (ver stallFront em market.js)
// glow: cor da luz interior (só material emissivo)
// bg: tipo do fundo pintado (ver stallProps.js)
// shelf / counter / hang: produtos do kit [tipo, cor] (ver stallProps.js)
// big: item grande no balcão; steam/flicker: vapor e chamas
// vendor: atendente (ver vendors.js); photo: onde fica a foto escondida

const RED = 0xc8283c;
const WHITE = 0xf5f1e8;
const GOLD = 0xe8b84a;

export const STALLS = {
  glogi: {
    wood: 'tallinnRed', shutter: true, garland: 'baubles', top: 'star', front: 'barrels',
    glow: 0xffaa55, bg: 'bottles', steam: true,
    big: 'cauldron',
    shelf: [['bottle', 0x3a1a14], ['bottle', 0x3a1a14], ['jar', 0xd98a3a], ['bottle', 0x3a1a14], ['mug', RED], ['mug', WHITE], ['bottle', 0x3a1a14]],
    counter: [['mug', RED], ['mug', WHITE], ['mug', RED], ['mug', WHITE], ['plate', 0xe8a040]],
    hang: [['bread', 0xf08a2a], ['bread', 0xf08a2a], ['bread', 0xf08a2a]],
    vendor: { age: 50, skin: 0xe8b096, hair: { style: 'short', color: 0x8a8a88 }, beard: { style: 'full', color: 0x9a9894 }, coat: 0x777a80, apron: 0x5a3a22, hat: { style: 'beanie', color: 0xc0262e }, cheeks: true, build: 1.12, anim: 'stir' },
  },
  gingerbread: {
    wood: 'medium', shutter: true, garland: 'green', top: 'pine', front: 'crates',
    glow: 0xffc266, bg: 'cookieJars',
    shelf: [['jar', 0xc98a4a], ['jar', 0xc98a4a], ['box', 0xb7814f], ['jar', 0xc98a4a], ['box', 0xc8a070], ['jar', 0xc98a4a]],
    counter: [['plate', 0xb06a33], ['cookie', 0xb06a33], ['plate', 0xb06a33], ['cookie', 0xb06a33], ['box', 0xc8a070]],
    hang: [['cookie', 0xb06a33], ['cookie', 0xb06a33], ['cookie', 0xb06a33], ['cookie', 0xb06a33], ['cookie', 0xb06a33]],
    vendor: { age: 30, skin: 0xf6d2bd, hair: { style: 'braid', color: 0xb5512a }, freckles: true, coat: WHITE, sweaterPattern: 0x2c4f9a, apron: RED, hat: { style: 'headband', color: 0x2c4f9a }, build: 0.95, anim: 'decorate' },
  },
  a1: {
    wood: 'dark', shutter: false, garland: 'green', top: 'none', front: 'barrel',
    glow: 0xffb35c, bg: 'pans', steam: true,
    big: 'griddle',
    shelf: [['jar', 0xa8202a], ['jar', 0xa8202a], ['plate', WHITE], ['jar', 0xa8202a], ['box', 0xc8b090]],
    counter: [['plate', WHITE], ['plate', WHITE], ['jar', 0xa8202a]],
    hang: [],
    vendor: { age: 35, skin: 0xf0c8a8, hair: { style: 'short', color: 0xd8b878 }, beard: { style: 'mustache', color: 0xd8b878 }, coat: 0x4f5e3a, apron: 0xd8d8d0, hat: { style: 'earflap', color: 0x6a6a6a }, build: 1.05, tall: 1.08, anim: 'flip' },
  },
  a2: {
    wood: 'tallinnRed', shutter: true, garland: 'baubles', top: 'none', front: 'basket',
    glow: 0xffcc80, bg: 'flour',
    shelf: [['bread', 0x5a3420], ['bread', 0x5a3420], ['bread', 0xc8803a], ['bread', 0x5a3420], ['bread', 0xc8803a], ['bread', 0x5a3420]],
    counter: [['bread', 0xc8803a], ['bread', 0x5a3420], ['bread', 0xd89a50], ['bread', 0xc8803a]],
    hang: [],
    vendor: { age: 65, skin: 0xf2d0bc, hair: { style: 'bun', color: 0xf0f0ec }, glasses: true, coat: 0x1e1e22, shawl: 0x6a1e2a, hat: { style: 'none' }, build: 0.85, tall: 0.9, anim: 'wrap' },
  },
  a3: {
    wood: 'medium', shutter: true, garland: 'baubles', top: 'star', front: 'none',
    glow: 0xffe6b3, bg: 'baubles', shiny: true,
    shelf: [['box', 0xc8283c], ['bauble', GOLD], ['box', 0x2c5fd2], ['bauble', 0x9fd8ff], ['box', 0x2f7a62], ['bauble', RED]],
    counter: [['box', 0xf0e6d0], ['bauble', RED], ['bauble', GOLD], ['box', 0xf0e6d0]],
    hang: [['bauble', RED], ['bauble', GOLD], ['bauble', 0x9fd8ff], ['bauble', 0x2f9a62], ['bauble', RED], ['bauble', GOLD], ['bauble', 0x9fd8ff]],
    photo: 'hang',
    vendor: { age: 40, skin: 0xeed2c0, hair: { style: 'bob', color: 0x141414 }, coat: 0x1f2f5c, scarf: 0xd4a020, hat: { style: 'none' }, earrings: true, build: 0.95, anim: 'hold' },
  },
  a4: {
    wood: 'dark', shutter: false, garland: 'green', top: 'pine', front: 'lanterns',
    glow: 0xffb04d, bg: 'candles', flicker: true,
    shelf: [['candle', 0xe8c060], ['candle', WHITE], ['candle', RED], ['candle', 0xe8c060], ['candle', WHITE], ['candle', RED], ['candle', 0xe8c060]],
    counter: [['candle', WHITE], ['candle', RED], ['candle', 0xe8c060], ['candle', WHITE], ['candle', RED]],
    hang: [],
    vendor: { age: 25, skin: 0xf0c8a8, hair: { style: 'ponytail', color: 0x6a4026 }, beard: { style: 'stubble', color: 0x6a4026 }, coat: 0xd8c8a8, hat: { style: 'beanie', color: 0xd4a020 }, build: 1.0, anim: 'light' },
  },
  a5: {
    wood: 'tallinnRed', shutter: true, garland: 'baubles', top: 'none', front: 'crates',
    glow: 0xffc2a0, bg: 'redFabric',
    shelf: [['box', RED], ['box', GOLD], ['toy', 0xf4a8b8], ['box', RED], ['toy', 0xf4a8b8], ['box', GOLD]],
    counter: [['plate', WHITE], ['toy', 0xf4a8b8], ['toy', 0xf0d070], ['toy', 0xf4a8b8], ['plate', WHITE]],
    hang: [],
    vendor: { age: 55, skin: 0xf6d0c0, hair: { style: 'curly', color: 0xd8c8a0 }, cheeks: true, coat: RED, buttons: GOLD, hat: { style: 'fur', color: 0xf5f3ee }, build: 1.0, anim: 'paint' },
  },
  a6: {
    wood: 'reddish', shutter: false, garland: 'green', top: 'none', front: 'sack',
    glow: 0xffb866, bg: 'nuts', steam: true,
    big: 'pan',
    shelf: [['jar', 0x8a5a30], ['jar', 0xa87040], ['cone', RED], ['jar', 0x8a5a30], ['cone', RED], ['jar', 0xa87040]],
    counter: [['cone', RED], ['cone', RED], ['cone', RED], ['cone', RED]],
    hang: [],
    vendor: { age: 20, skin: 0xf6d6c4, hair: { style: 'messy', color: 0xe8d088 }, coat: 0xc8283c, scarf: 0x2c5fd2, hat: { style: 'pompom', color: 0x2c5fd2 }, build: 0.95, anim: 'stir' },
  },
  b1: {
    wood: 'tallinnRed', shutter: true, garland: 'baubles', top: 'star', front: 'snowkid',
    glow: 0xffb870, bg: 'chalkboard', steam: true,
    big: 'jugs',
    shelf: [['mug', WHITE], ['mug', WHITE], ['jar', 0xf0f0f0], ['box', GOLD], ['mug', WHITE], ['box', GOLD]],
    counter: [['mug', WHITE], ['mug', WHITE], ['mug', WHITE], ['jar', 0xf0f0f0]],
    hang: [],
    vendor: { age: 28, skin: 0xe8b898, hair: { style: 'curly', color: 0x6a3a20 }, coat: 0xf5f3ee, gloves: RED, hat: { style: 'earmuff', color: 0xf4a0c0 }, build: 1.0, anim: 'cream' },
  },
  b2: {
    wood: 'medium', shutter: false, garland: 'green', top: 'none', front: 'yarn',
    glow: 0xffc680, bg: 'socks',
    shelf: [['sock', RED], ['mitten', WHITE], ['sock', 0x8a8a8a], ['mitten', 0x2c5fd2], ['sock', RED], ['mitten', RED]],
    counter: [['box', RED], ['box', WHITE], ['box', 0x8a8a8a], ['box', 0x2c5fd2]],
    hang: [['sock', RED], ['mitten', WHITE], ['sock', 0x2c5fd2], ['mitten', RED], ['sock', 0x8a8a8a], ['mitten', 0x2c5fd2]],
    photo: 'hang',
    vendor: { age: 70, skin: 0xf2d0bc, hair: { style: 'short', color: 0xb8b8b4 }, coat: 0x6a4630, vest: 0xc8283c, hat: { style: 'scarf', color: 0xe8a040 }, build: 1.05, tall: 0.88, anim: 'knit', seated: true },
  },
  b3: {
    wood: 'dark', shutter: true, garland: 'baubles', top: 'pine', front: 'crates',
    glow: 0xffd199, bg: 'sheepskin',
    shelf: [['hat', RED], ['hat', 0x2c5fd2], ['hat', 0xd4a020], ['hat', 0x2f7a62], ['hat', WHITE], ['hat', 0x8a8a8a]],
    counter: [['box', 0x8a6a50], ['box', 0x6a4a30], ['box', 0x8a6a50]],
    hang: [],
    vendor: { age: 60, skin: 0xeebca0, hair: { style: 'short', color: 0xf0f0ec }, beard: { style: 'full', color: 0xf0f0ec }, coat: 0x8a6a48, collar: 0xf0e6d6, hat: { style: 'earflap', color: 0x6a4630 }, build: 1.05, tall: 1.08, anim: 'tryhat' },
  },
  b4: {
    wood: 'tallinnRed', shutter: false, garland: 'green', top: 'star', front: 'mailbox',
    glow: 0xffe0a8, bg: 'cards',
    shelf: [['box', RED], ['box', 0xf0e6d0], ['box', 0x2f7a62], ['box', RED], ['box', 0xf0e6d0]],
    counter: [['box', RED], ['box', 0xf0e6d0], ['box', RED]],
    hang: [['box', 0xf0e6d0], ['box', RED], ['box', 0xf0e6d0], ['box', 0x2f7a62], ['box', 0xf0e6d0]],
    vendor: { age: 30, skin: 0xf0d0b8, hair: { style: 'short', color: 0x141414 }, glasses: true, coat: 0x1f2f5c, hat: { style: 'beret', color: 0x7a7a7a }, build: 0.95, anim: 'stamp' },
  },
  b5: {
    wood: 'reddish', shutter: true, garland: 'baubles', top: 'none', front: 'beehive',
    glow: 0xffc84d, bg: 'honey',
    shelf: [['jar', 0xf2c040], ['jar', 0xd8901c], ['jar', 0xa85a10], ['jar', 0xf2c040], ['jar', 0xd8901c], ['jar', 0xa85a10], ['jar', 0xf2c040]],
    counter: [['jar', 0xd8901c], ['jar', 0xf2c040], ['jar', 0xa85a10], ['jar', 0xd8901c]],
    hang: [],
    vendor: { age: 45, skin: 0xf2cdb4, hair: { style: 'braid', color: 0xa07a40 }, coat: 0x6a6a30, hat: { style: 'beanie', color: 0xe8c040 }, build: 1.0, anim: 'hold' },
  },
  b6: {
    wood: 'medium', shutter: true, garland: 'baubles', top: 'pine', front: 'rockinghorse',
    glow: 0xffcf7a, bg: 'toys', mobile: true,
    shelf: [['toy', RED], ['toy', 0x2c5fd2], ['toy', 0x2f7a62], ['toy', GOLD], ['toy', RED], ['toy', 0x2c5fd2]],
    counter: [['toy', GOLD], ['toy', RED], ['toy', 0x2f7a62], ['toy', 0x2c5fd2]],
    hang: [],
    photo: 'lean',
    vendor: { age: 40, skin: 0xf0c8a8, hair: { style: 'short', color: 0xb5512a }, beard: { style: 'full', color: 0xb5512a }, coat: 0xa8222c, apron: 0x8a6a48, hat: { style: 'beanie', color: 0x2f7a62 }, build: 1.08, anim: 'sand' },
  },
  c1: {
    wood: 'reddish', shutter: true, garland: 'brazil', top: 'pine', front: 'crate',
    glow: 0xffd966, bg: 'brazil',
    shelf: [['plate', 0x5a2a14], ['bread', 0xf0d080], ['mug', 0x2a9a3a], ['box', 0x6a3a1a], ['plate', 0x5a2a14], ['mug', 0x2a9a3a]],
    counter: [['plate', 0x5a2a14], ['bread', 0xf0d080], ['box', 0xf2e8d0]],
    hang: [['box', 0xf2d23a]],
    photo: 'lean',
    note: true,
    vendor: null,
  },
  c2: {
    wood: 'dark', shutter: false, garland: 'green', top: 'none', front: 'log',
    glow: 0xf5d3a0, bg: 'planks',
    shelf: [['plate', 0xe0c090], ['box', 0xd8b480], ['plate', 0xe0c090], ['box', 0xd8b480], ['plate', 0xe0c090]],
    counter: [['plate', 0xe0c090], ['box', 0xd8b480], ['plate', 0xe0c090]],
    hang: [],
    photo: 'lean',
    vendor: { age: 75, skin: 0xe8b8a0, hair: { style: 'short', color: 0xe8e8e4 }, beard: { style: 'long', color: 0xf0f0ec }, coat: 0x7a5a38, hat: { style: 'beret', color: 0x8a8a8a }, build: 0.85, anim: 'carve' },
  },
  c3: {
    wood: 'tallinnRed', shutter: true, garland: 'green', top: 'star', front: 'none',
    glow: 0xffe4b8, bg: 'belts',
    shelf: [['box', 0xe8dcc0], ['box', 0xd8c8a8], ['box', 0xe8dcc0], ['box', 0xb8a0d8], ['box', 0xe8dcc0]],
    counter: [['box', 0xe8dcc0], ['box', 0xb8a0d8], ['box', 0xe8dcc0]],
    hang: [],
    vendor: { age: 35, skin: 0xf2d0bc, hair: { style: 'long', color: 0x6a4026 }, coat: 0x6a6a70, shawl: 0xb8202a, hat: { style: 'headband', color: 0xd04040 }, build: 0.95, anim: 'fold' },
  },
  c4: {
    wood: 'reddish', shutter: false, garland: 'baubles', top: 'pine', front: 'strawCrates',
    glow: 0xffc98a, bg: 'ceramics',
    shelf: [['mug', 0x1f4fa8], ['plate', 0x2f6a4a], ['mug', WHITE], ['box', 0xf0e6d0], ['mug', 0x2f6a4a], ['plate', 0x1f4fa8]],
    counter: [['mug', 0x1f4fa8], ['box', 0xf0e6d0], ['mug', WHITE], ['box', 0xf0e6d0]],
    hang: [],
    vendor: { age: 50, skin: 0xeec4a8, hair: { style: 'spiky', color: 0xa8a8a4 }, coat: 0x3a6a3a, apron: 0x9a8070, scarf: 0xe87a2a, earrings: true, hat: { style: 'none' }, build: 1.0, anim: 'wrap' },
  },
  c5: {
    wood: 'dark', shutter: true, garland: 'baubles', top: 'none', front: 'barrelJars',
    glow: 0xffbe70, bg: 'jam',
    shelf: [['jar', 0xe8c020], ['jar', 0xa8202a], ['jar', 0x3a2a6a], ['jar', 0xe87a1a], ['jar', 0xd84060], ['jar', 0xe8c020]],
    counter: [['jar', 0xe8c020], ['jar', 0xa8202a], ['jar', 0xe87a1a], ['jar', 0x3a2a6a], ['jar', 0xd84060]],
    hang: [],
    vendor: { age: 45, skin: 0xeec0a0, hair: { style: 'bald', color: 0x6a4026 }, beard: { style: 'mustache', color: 0x6a4026 }, glasses: true, coat: 0xf0e6d0, vest: 0xc8283c, hat: { style: 'beanie', color: 0x1e1e22 }, build: 1.05, anim: 'arrange' },
  },
};

// Ordem das barracas na praça (posições do square.js, que não mudam):
// fileira A (z = -6,4) e B (z = 7,4) de oeste para leste, C (z = -10,6), e as paradas.
export const STALL_LAYOUT = [
  ...['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map((id, i) => ({ id, x: [-12.5, -8.5, -4.5, 4.5, 8.5, 12.5][i], z: -6.4, ry: 0 })),
  ...['b1', 'b2', 'b3', 'b4', 'b5', 'b6'].map((id, i) => ({ id, x: [-12.5, -8.5, -4.5, 4.5, 8.5, 12.5][i], z: 7.4, ry: Math.PI })),
  { id: 'glogi', x: -13.5, z: 0.5, ry: Math.PI / 2 },
  { id: 'gingerbread', x: 13.5, z: 0.5, ry: -Math.PI / 2 },
  ...['c1', 'c2', 'c3', 'c4', 'c5'].map((id, i) => ({ id, x: [-15, -11, -7, 9.5, 13.5][i], z: -10.6, ry: 0 })),
];
