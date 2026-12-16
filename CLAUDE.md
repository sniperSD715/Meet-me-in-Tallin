# Meet Me in Tallinn — guia para as sessões

## Objetivo
Presente de Natal do Daniel (Belo Horizonte) para a Marta (Tallinn, Estônia):
um minijogo web para celular, um "date" interativo no mercado de Natal da
Raekoja plats. O link será enviado em 24/12/2026 às 15h de Brasília.
O plano completo, cena a cena, está em `PLANO.md`.

## Pilha
- Vite + JavaScript (sem TypeScript, sem framework de UI)
- Three.js (3D low-poly de brinquedo, câmera de cima a ~45°, neve)
- nipplejs (joystick)
- Tone.js (música e efeitos compostos em código)
- Progresso salvo em `localStorage` (`src/sceneManager.js`)
- Site estático publicado no Netlify (`npm run build` gera `dist/`)

## Comandos
- `npm run dev -- --host` servidor de desenvolvimento acessível na rede
  (para testar: `?reset` apaga o progresso, `?scene=invite` ou `#invite` pula para uma cena,
  `?scene=avatars` (ou `#avatars`, `#marta`, `#both`) abre a vitrine dos avatares)
- `npm run build` build de produção em `dist/`
- `npm run preview -- --host` testar o build

## Regras
- Celular em pé primeiro, botões grandes (alvo mínimo de 48 px).
- Carregar em menos de 5 s no 4G: bundle enxuto, sem assets pesados,
  geometria e texturas geradas em código sempre que possível.
- Resolução de renderização limitada (pixel ratio até 2 e no máximo ~2,4 milhões
  de pixels, com antialias), sem sombras caras, rodar liso num celular de 3 anos.
- Visual polido e claro (pedido do Daniel): nada facetado/pixelado; materiais
  PBR com luz ambiente gerada em código (RoomEnvironment), tone mapping neutro,
  céu em degradê azul. Nada de cena escura.
- Todo texto da tela vem de `src/content.js`. Nada de texto fixo nas cenas.
- Texto na tela em inglês, com toques de estoniano ("Tere",
  "Tere tulemast Tallinna", "Häid jõule").
- Os bilhetes (1 a 5), a frase do código de barras e a pergunta final são do
  Daniel: NUNCA inventar esses textos. Deixar placeholder começando com
  `TODO:` em `content.js` (a função `isTodo` detecta).
- Arte e nomes originais (exceto os rostos dos avatares, ver abaixo). Nada de
  asset pago ou de licença incerta.
- Personagens (decisão do Daniel, 14/12): modelos 3D de verdade no ESTILO de
  modelagem do The Sims 4 (proporções de Sim, rosto bem definido, acabamento
  de boneco digital), com a APARÊNCIA tirada fielmente dos avatares do
  Snapchat deles: pele, cabelo, rosto, roupas e acessórios. Não inventar
  traços. Daniel: cabelo castanho-escuro curto penteado para cima, sobrancelhas
  grossas, olhos castanhos, bigode fino de pontas curvadas, cavanhaque com
  entalhe, sorriso com dentes, camisa branca, calça cargo cinza, tênis branco,
  coroa dourada com rubi. Marta: cabelo loiro longo, sobrancelhas grossas
  cinza-amarronzadas, óculos escuros retos, gargalhada, macacão de palhaço
  (direita amarela com bolinhas azuis, esquerda vermelha), babados e pompons
  azuis, sapatos de palhaço, chapéu de festa. Nada de imagem do Bitmoji no
  build, nada de asset/símbolo do The Sims (é só referência de estilo).
  Os prints e as fotos reais ficam fora do git e do build.
- Música: caixinha de música de "O Tannenbaum" (domínio público) composta em
  código com Tone.js. Nenhuma música gravada de terceiros.
- Página com noindex (`<meta name="robots">`, `public/robots.txt`,
  `public/_headers`). Nenhum dado pessoal (telefone, e-mail) no código.
- Personalização fica para o FIM (decisão do Daniel, 14/12): fotos, bilhetes,
  mensagens, memórias e avatares finais ele faz de uma vez só na etapa 9.
  Até lá, seguir o desenvolvimento do jogo com placeholders TODO e sem
  pedir esse conteúdo.
- Uma etapa por vez. No fim de cada etapa: rodar o build, dizer como testar
  no celular e propor um commit.
- Falar com o Daniel em português.

## Arquitetura
- `world/stage.js`: palco único (renderer, câmera, chão, luzes, neve). Cada cena
  põe seus objetos num `THREE.Group` próprio e chama `disposeGroup` ao sair.
- `sceneManager.js`: cada cena é uma fábrica `(ctx) => { enter, update, exit }`,
  registrada em `main.js`. `manager.go(nome)` faz fade e troca; `manager.next()`
  segue a ordem de `SCENES`. Cena ainda não construída cai em `comingSoon`.
  O progresso (cena atual, bilhetes, fotos) fica no localStorage.
- `audio/audio.js`: `unlockAudio()` roda dentro do toque da abertura (iOS);
  o Tone.js é carregado sob demanda (chunk separado) com esse contexto.
- `world/avatar/`: avatares 3D com esqueleto e skinning.
  - `rig.js`: esqueleto, `sweep` (tubos de seção variável, com pesos de osso),
    cinemática inversa de 2 ossos, molas, `mergeStatic`/`mergeSweeps`.
  - `body.js`: juntas a partir das medidas, mãos com dedos, pescoço, pesos.
  - `head.js`: kit do rosto (crânio esculpido, olhos com pálpebra/prega/cílios,
    sobrancelhas, nariz, orelhas, boca com morph fechada/aberta, cascas de
    cabelo/barba com borda que se funde na pele, blush).
  - `daniel.js` e `marta.js`: cada um construído separadamente (medidas,
    rosto, cabelo, roupas, acessórios). Corpo ampliado por `BODY_SCALE` e
    cabeça em escala de Sim (~1/6,5 da altura).
  - `animator.js`: gestos (idle, walk, wave, cheer, signature, hold) com
    transição suave + piscar, olhar, boca e sobrancelhas.
  - `index.js`: `createAvatar(nome)` e `createCouple()` (Marta à esquerda,
    mãos dadas por cinemática inversa). Cabelo da Marta com física (3 correntes
    de ossos com molas).
  - Desempenho: os dois juntos ~120 mil triângulos e ~190 chamadas de desenho.
    TODO na praça: nível de detalhe por distância (esconder cílios, prega,
    brilhos, cadarços de longe) e conferir FPS num celular real.
- `world/plane.js`: jato low-poly enviado pelo Daniel (fonte `ref/models/jet.glb`,
  embutido em `src/assets/models/jet.js` por `ref/glb_to_js.mjs`, carregado sob demanda,
  ~3,8 mil triângulos), convertido do .blend pelo Blender com
  `ref/jet_export.py` (`blender -b --disable-autoexec arquivo.blend --python
  ref/jet_export.py`). As texturas originais não vieram (e eram de uma marca
  real), então a pintura da Love Air é feita no shader da fuselagem. O trem de
  pouso só aparece no pouso. Modelos novos: mesmo caminho (GLB -> módulo JS).
- `world/oldtown.js`: casas da praça da Prefeitura recriadas da foto de
  referência (rosa, amarela clássica, laranja com empena curva, verde-menta
  pontuda, creme com mansarda) e a torre de Santo Olavo; tudo juntado por
  material (poucas chamadas de desenho). Reusar na praça (etapa 4).
- `world/scenery.js` (floresta
  nevada em camadas com paralaxe via InstancedMesh, morros, estrelas, aurora). Cenas `boarding`, `flight`, `landing`.
  Voo XO 2412 (XO = beijos e abraços; 24/12). Para testar o voo com toque
  emulado, usar eventos de toque (CDP), não mouse.
- `world/market.js` e cena `square`: praça recriada das fotos de referência do
  mercado de Natal de Tallinn — barracas de madeira com telhado nevado em
  fileiras (`createStalls`, uma malha só), árvore alta de luzes douradas,
  varais de luz do topo da árvore até as barracas, palco iluminado, Prefeitura
  gótica, casas com telhados nevados nos quatro lados (`createOldTown`), torre de
  Santo Olavo, carrossel, casinha do Papai Noel, público passeando (instanciado).
  Joystick no lado esquerdo; arrastar no lado direito gira a câmera (Q/E no
  computador); o movimento é relativo à câmera; a câmera não entra nas casas.
  Clima 'evening' (`stage.setMood`). Objetivos: glogi, gingerbread, tree,
  carousel (opcional), rink, viewpoint; `progress.squareStep` guarda o próximo.
  Avatares com `setFar(true)`.
- Barracas (PLANO.md, seção 12): 19 fichas. Textos em `content.square.stalls`
  (sign, signSub, vendorLine; c1 é a barraca secreta, sem vendedor, com bilhete
  TODO); visual em `world/stallsConfig.js` (`STALLS` + `STALL_LAYOUT`, as
  posições não mudam). `market.js#createStalls` monta todas numa malha por
  material (tom tallinnRed: madeira mel + testeira/faixa/balcão vermelhos com
  ornamento de losangos em canvas) e as placas num atlas. `world/stallProps.js`:
  kit de produtos em InstancedMesh por tipo, fundos num atlas, vapor, chamas,
  móbile, âncoras das fotos. `world/vendors.js`: atendentes por peça
  instanciada, animação só perto da câmera. Balão a < 2,5 m (um por vez); fotos
  escondidas (a3, b2, b6, c2, c1) só aparecem se o arquivo existir em
  `public/photos` (`content.square.hiddenPhotos`) e vão para `progress.photos`.
  Interior: ~24k triângulos de produtos + ~12k de atendentes (< 40k).
  Árvore (`createTree`, o espetáculo da praça): galhos recortados com neve,
  ~250 bolas de vidro instanciadas, festão dourado e pérolas em espiral, laços,
  420 luzes que cintilam (Points com shader), estrela com halo, presentes;
  precisa de `tree.userData.update(t, renderer)`.
  Praça inteira ~245 chamadas de desenho e ~320k triângulos.
  `?fps` mostra FPS, chamadas e triângulos; em DEV `__squareDebug.go(x, z, yaw, pitch)`
  teleporta o casal e `__squareStats` dá os triângulos por camada.
- `world/marketSet.js`: o cenário inteiro do mercado (`createMarketSet`), usado
  pela praça e pelas paradas. `scenes/stopKit.js`: base das paradas (cenário
  sem público, casal, câmera com `shot(pos, alvo)`, `waitTap`, `say` balão,
  `pop` texto grande, botão do álbum; `window.__stopKit` em DEV).
- Paradas (etapa 5): `glogi` (sentam no banco, canecas com vapor, brinde
  "Terviseks!", bilhete 1), `gingerbread` (Daniel entrega o coração, ela decora
  com o dedo num canvas que vira a textura do biscoito 3D, bilhete 2), `tree`
  (árvore apagada, "Tap to light the tree" acende de baixo para cima com
  `tree.userData.setLit/setSparkle`, volta da câmera, cartão 1441, bilhete 3) e
  `carousel` (opcional, Ride / Maybe later, montados nos cavalinhos). Todas
  voltam para a praça. Na praça a árvore só fica completa depois da parada 9.
  Paradas feitas podem ser repetidas: perto delas na praça aparece um botão
  (`content.square.replay`); `progress.returnTo` devolve o casal ao lugar.
- Carrossel no fim do corredor central (0, 14.2), longe das barracas; cavalinhos
  de lado, olhando para a frente do giro.
- Câmera da praça com zoom: botões +/−, pinça com dois dedos no lado direito,
  roda do mouse e teclas +/− (`progress.camDist`).
- Modelos prontos para trocar os feitos em código: lista em `ref/MODELOS_3D.md`.
  Geração com IA (Tripo Studio MCP): regras do agente de modelos em `AGENTS.md`.
- Glögi: os dois seguram a caneca com a mão DIREITA; o brinde é por
  cinemática inversa (`armsIK` em glogi.js) e as canecas ficam sempre em pé.
- Parada da árvore: os dois chegam pelo corredor leste (o carrossel fica ao sul),
  a câmera acompanha as luzes subindo, dá a volta e termina num take de cima (grua).
- `world/snowDecor.js`: montinhos de neve (instanciados) e manchas de neve no chão.
  Praça ~255 chamadas de desenho e ~350k triângulos.
- Bilhetes e álbum: `ui/notes.js` (`showNote` com Keep e sininho, `openAlbum`,
  `createAlbumButton`). Ids guardados em `progress.notes`; bilhete vazio é pulado.
- Avatares: gestos `sit` (banco/cavalinho; `setSeat`, `setCup`, `setAstride`) e
  `present` (mostra o que tem na mão); `avatar.holdItem(lado, objeto)`.
- Botões que fogem (`.runaway`) vão para a raiz `#ui`: um ancestral com
  animação de transform quebra o `position: fixed`.

## Estrutura
```
index.html, CLAUDE.md, PLANO.md
src/
  main.js         ponto de entrada
  content.js      todos os textos e datas
  sceneManager.js ordem das cenas e progresso
  ui/             botões, cartões, HUD
  scenes/         uma cena por arquivo
  world/          praça, construções, personagens, neve
  audio/          música e efeitos (Tone.js)
public/photos/    fotos achadas pelo mapa
public/notes/     imagens dos bilhetes, se houver
ref/avatars/      referências (fora do build)
```

## Etapas
- [x] 0 Projeto Vite, content.js, CLAUDE.md, tela azul-noite com neve
- [x] 1 Máquina de cenas, abertura e convite
- [x] 2 Avatares
- [x] 3 Embarque, voo e pouso
- [x] 4 Praça e caminhada
- [x] 5 Paradas e bilhetes
- [ ] 6 Pista de gelo e mirante
- [ ] 7 Pergunta final e tela final
- [ ] 8 Música e sons
- [ ] 9 Personalização, extras e acabamento
- [ ] 10 Publicar no Netlify
