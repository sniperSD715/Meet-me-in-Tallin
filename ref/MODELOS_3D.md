# Modelos 3D para baixar ou gerar

Lista do que vale a pena trocar por modelos prontos, em ordem de impacto no
jogo. Para cada um: onde aparece, o que precisa ter, o limite de peso e um
prompt em inglês para gerador de IA (Meshy e parecidos).

## Regras para todos os modelos

- **Formato:** `.glb` (glTF binário). Se o site só der `.fbx`, `.obj` ou `.blend`,
  manda assim mesmo que eu converto no Blender.
- **Licença:** de preferência **CC0** (domínio público). **CC-BY** também serve
  (a gente põe os créditos numa tela de créditos). Evite "Editorial", "NoAI",
  modelos pagos e qualquer coisa com marca/logo (Coca-Cola, Disney, Sims...).
  Gerado por IA: confira nos termos do seu plano se você pode usar e publicar
  (no Meshy, por exemplo, o plano grátis e o pago têm regras diferentes).
- **Estilo:** todos parecidos entre si: **low-poly estilizado, cantos
  arredondados, cores chapadas ou texturas simples, aparência de brinquedo**
  (como um jogo mobile fofo). Nada fotorealista misturado com cartoon.
- **Peso (muito importante para rodar no celular):** respeite o limite de
  triângulos de cada item. Texturas de no máximo **1024 px** (512 px nos
  objetos pequenos). Um arquivo de até ~2 MB para os grandes e ~300 KB para os
  pequenos.
- **Escala e orientação:** em metros (uma pessoa ~1,7 m), Y para cima, frente
  para +Z, origem (ponto 0) no **centro da base**, no chão.
- **Peças separadas quando o item se mexe ou muda de cor** (ver cada item).
- Onde guardar: `ref/models/` (fora do build). Eu converto, otimizo e embuto.

Sites bons para procurar (filtre por licença CC0 ou CC-BY e formato glTF):
Poly Pizza, Kenney, Quaternius, Sketchfab (marque "Downloadable"), OpenGameArt.

---

## Prioridade 1 (mudam a cara do jogo)

### 1. Avatares do Daniel e da Marta (você já está fazendo)
- **Onde:** o jogo inteiro.
- **Precisa:** corpo inteiro com **esqueleto humanoide** (padrão Mixamo serve),
  rosto bem definido, roupa e acessórios do jeito do CLAUDE.md. Cabelo da
  Marta em peça separada (para eu pôr balanço).
- **Animações** (Mixamo tem todas de graça e aplica no seu modelo): idle, walk,
  sitting idle (sentado no banco), wave, cheer/jump, holding hands (opcional),
  ice skating (para a pista), hug (para o final). Pode mandar cada animação
  como um `.fbx` separado.
- **Peso:** até 30 mil triângulos cada, textura 1024 px.
- **Prompt:** "stylized 3D character in the style of a life simulation game,
  full body, T-pose, [descrição], clean topology, game ready, low poly"

### 2. Barraca de madeira do mercado de Natal (modelo base)
- **Onde:** as 19 barracas da praça (a mesma barraca, mudando cor e enfeites).
- **Precisa:** casinha de madeira de tábuas verticais, telhado de duas águas
  **coberto de neve grossa**, vão de venda na frente com **balcão**, 2
  prateleiras por dentro, beiral/testeira na frente, toldo de madeira que abre
  para cima. Por dentro vazia (eu ponho os produtos).
  Peças separadas: `walls`, `trim` (testeira e cantos), `roof_snow`, `counter`,
  `shelves`, `shutter`. Assim eu pinto cada uma no tom da ficha (madeira escura,
  média, avermelhada, mel com vermelho de Tallinn).
- **Medida:** 3 m de largura, 2,4 m de fundo, 2,3 m até o beiral.
- **Peso:** até 3 mil triângulos.
- **Prompt:** "low poly wooden christmas market stall, vertical wooden planks,
  gable roof covered with thick snow, open front window with wooden counter,
  two shelves inside, hinged wooden shutter open upwards, cozy, stylized, game
  asset, empty inside"

### 3. Carrossel
- **Onde:** praça e parada do carrossel (os dois montam nos cavalinhos).
- **Precisa:** base redonda, poste central, toldo listrado (vermelho e creme)
  com franja, luzinhas, **6 a 8 cavalinhos em peças separadas** (cada um com o
  seu poste), de lado, olhando para a frente do giro. Sela onde caiba uma
  pessoa sentada.
- **Medida:** ~6 m de diâmetro, ~5,5 m de altura.
- **Peso:** até 15 mil triângulos (com os cavalos).
- **Prompt:** "low poly vintage christmas carousel merry-go-round, red and cream
  striped canopy with scalloped trim and light bulbs, golden poles, white
  carousel horses with golden manes and red saddles, stylized, game asset"

### 4. Casas da cidade velha de Tallinn (4 a 6 fachadas diferentes)
- **Onde:** os quatro lados da praça, o pouso e o mirante.
- **Precisa:** casas de comerciantes hanseáticos, estreitas e altas, empenas
  pontudas ou em degraus, telhados vermelhos **com neve**, janelas com luz
  amarela, portas de madeira. Cores: rosa, amarelo, laranja, verde-menta,
  creme, azul claro. Uma casa por arquivo (ou um quarteirão de 4–5 coladas).
- **Peso:** até 3 mil triângulos por casa.
- **Prompt:** "low poly medieval hanseatic townhouse, Tallinn old town style,
  narrow tall facade with stepped gable, pastel [color] walls, red tile roof
  with snow, warm lit windows, wooden door, stylized, game asset"

### 5. Prefeitura de Tallinn (Raekoda)
- **Onde:** fundo da praça (lado sul na vida real).
- **Precisa:** prédio gótico de pedra cinza, arcadas no térreo, ameias no
  telhado, torre fina octogonal com cúpula verde em camadas e cata-vento.
- **Peso:** até 15 mil triângulos.
- **Prompt:** "low poly gothic medieval town hall, grey limestone, arcade at
  ground floor, crenellated roofline, slender octagonal tower with green
  layered baroque spire and weather vane, snowy roof, stylized, game asset"

### 6. Pessoas da multidão e atendentes (pacote de 4 a 8)
- **Onde:** público passeando na praça e atendentes das barracas.
- **Precisa:** pessoas estilizadas com **roupa de inverno** (casaco, gorro,
  cachecol), com animação de **andar** e **parado**. Um pacote com o mesmo
  esqueleto é o ideal (eu reaproveito as animações).
- **Peso:** até 3 mil triângulos cada.
- **Prompt:** "low poly stylized person in winter clothes, puffy coat, knitted
  hat and scarf, simple face, rigged, game asset" (Quaternius e Kenney têm
  pacotes CC0 prontos.)

---

## Prioridade 2 (etapas 6 e 7: pista de gelo, mirante e final)

### 7. Igreja de São Nicolau (Niguliste)
- **Onde:** fundo da pista de gelo da rua Harju.
- **Precisa:** igreja gótica de pedra, nave comprida, **torre alta com
  pináculo verde em camadas** (estilo barroco), iluminada.
- **Peso:** até 12 mil triângulos.
- **Prompt:** "low poly gothic stone church, tall tower with green copper
  baroque spire, long nave, snowy roof, stylized, game asset"

### 8. Pista de gelo
- **Onde:** cena da pista.
- **Precisa:** pista retangular com muretas de madeira/branca, chão de gelo
  (textura), postes de luz, cordão de luzinhas, um banco, cabaninha de aluguel
  de patins (opcional).
- **Peso:** até 6 mil triângulos.
- **Prompt:** "low poly outdoor ice skating rink, white wooden boards around,
  glossy ice surface, string lights on poles, wooden bench, winter, stylized"

### 9. Mirante de Toompea (Kohtuotsa) e a vista
- **Onde:** cena do mirante (bilhete 5).
- **Precisa:** plataforma de pedra com mureta, poste de luz antigo; ao fundo:
  **telhados vermelhos nevados**, torres (Santo Olavo, Prefeitura,
  Niguliste), muralha medieval com **torres redondas de telhado cônico
  vermelho**, e o mar ao longe. Pode ser um "diorama" da cidade em um arquivo.
- **Peso:** até 25 mil triângulos (é a cena principal do fim).
- **Prompt:** "low poly diorama of a medieval old town seen from a hill,
  red roofs with snow, church spires, city wall with round towers and red
  conical roofs, sea in the distance, winter night, stylized"

### 10. Catedral Alexandre Nevsky (opcional)
- **Onde:** perto do mirante, em Toompea.
- **Precisa:** igreja ortodoxa rosa com **cúpulas em bulbo pretas**.
- **Peso:** até 8 mil triângulos.

### 11. Fogos de artifício e aurora
- Já faço em código (partículas). Não precisa baixar.

---

## Prioridade 3 (detalhes que dão capricho)

Objetos pequenos (até 1,5 mil triângulos cada, textura 512 px). Se achar um
**pacote de Natal low-poly** (Kenney e Quaternius têm), já resolve vários:

| Item | Onde | Observação |
|---|---|---|
| Caneca de cerâmica | glögi (na mão) | com alça, ~10 cm |
| Caldeirão de cobre | barraca do glögi | com concha |
| Barril de madeira | frente das barracas | |
| Caixote de madeira | frente das barracas | |
| Banco de madeira | glögi, pista | cabe duas pessoas |
| Poste de luz antigo | praça, mirante | estilo lampião de ferro |
| Lanternas de chão | barraca das velas | |
| Boneco de neve | praça (extra) | com cachecol |
| Trenó de madeira | praça (decoração) | |
| Caixas de presente | base da árvore | 3–4 tamanhos |
| Biscoito de gengibre (coração) | piparkoogid | eu pinto o glacê por cima |
| Casinha do Papai Noel | canto da praça | de madeira, com neve |
| Papai Noel | casinha | genérico, sem marca |
| Palco com tenda branca | praça | |
| Tenda/quiosque redondo | praça | opcional |
| Árvore de Natal | praça | **só se ficar mais bonita** que a atual (galhos fartos, aberta por dentro, até 20 mil triângulos, sem enfeites: eu ponho as bolas e luzes) |

---

## Como me mandar
1. Coloque os arquivos em `ref/models/` (ou mande aqui no chat).
2. Diga o nome de cada um e a licença (CC0, CC-BY com o nome do autor, ou
   gerado por IA no plano X).
3. Eu converto, reduzo o peso se precisar, ajusto escala e cores e troco no jogo
   um por vez, conferindo o FPS.
