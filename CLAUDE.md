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
  `?scene=avatars` abre a vitrine dos bonecos)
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
- Personagens: Daniel e Marta, cabeça grande, casaco, cachecol e gorro.
  Corpo, roupa e cabelo são 3D feitos em código. ROSTOS: por decisão do Daniel
  (14/12), usam a imagem do rosto dos avatares do Snapchat (Bitmoji) deles,
  projetada na cabeça 3D (a Marta de óculos escuros, como no avatar dela).
  Arquivos em `src/assets/faces/`, gerados por `ref/avatars/align_faces.py`
  a partir dos prints. É arte da Snap, usada só neste presente particular e
  sem fins comerciais (por isso o noindex). Os prints e as fotos reais ficam
  fora do git e do build; os traços estão em `ref/avatars/REFERENCIA.md`.
- Música: caixinha de música de "O Tannenbaum" (domínio público) composta em
  código com Tone.js. Nenhuma música gravada de terceiros.
- Página com noindex (`<meta name="robots">`, `public/robots.txt`,
  `public/_headers`). Nenhum dado pessoal (telefone, e-mail) no código.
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
- `world/characters.js`: `createCharacter(DANIEL|MARTA)` e `createCouple()`
  (poses idle/walk/wave, `holdHands()`). Estilo avatar 3D cartoon suave (pedido
  do Daniel: nada de bloco quadrado): cabeça = esfera deformada (mandíbula,
  queixo), olhos com íris e pálpebra que pisca, joelhos e cotovelos, casaco por
  `LatheGeometry`. Traços em `ref/avatars/REFERENCIA.md`. Daniel: casaco
  azul-marinho, cachecol creme, gorro cinza, barba curta e bigode. Marta: casaco
  vermelho com cinto, cachecol amarelo, gorro creme com pompom, cabelo loiro
  comprido, sardas, colar de coração. Geometrias e materiais compartilhados
  (`userData.shared`). Câmera da praça: ~45°, uns 8 unidades dos bonecos
  (ex.: [0, 5.5, 5.5]) para os rostos ficarem legíveis.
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
- [ ] 3 Embarque, voo e pouso
- [ ] 4 Praça e caminhada
- [ ] 5 Paradas e bilhetes
- [ ] 6 Pista de gelo e mirante
- [ ] 7 Pergunta final e tela final
- [ ] 8 Música e sons
- [ ] 9 Personalização, extras e acabamento
- [ ] 10 Publicar no Netlify
