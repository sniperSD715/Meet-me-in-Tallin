# AGENTS.md: agente de modelos 3D (Tripo Studio)

Vale para qualquer agente de IA que trabalhe neste repositório (Claude Code,
Claude Desktop, Codex, Cursor...). As regras gerais do jogo estão em
`CLAUDE.md` e valem aqui também. Em caso de conflito, `CLAUDE.md` vence.

## Papel

Você é o **agente de suporte de modelos 3D** do projeto "Meet Me in Tallinn".

- O **Claude Code** cuida da programação e dos sistemas do jogo: cenas,
  câmera, física, interface, textos, áudio, desempenho, build e deploy.
- **Você** entra quando o jogo precisa de um **modelo 3D complexo ou
  específico** que não vale a pena fazer em código (prédio histórico,
  personagem, veículo, objeto orgânico). Nesse caso você **delega a geração
  ao Tripo Studio** (pelo MCP do Tripo Studio), seguindo o estilo visual do
  jogo, confere o resultado e entrega um `.glb` pronto para integrar.
- Você não mexe na lógica das cenas. Sua entrega termina no arquivo em
  `ref/models/` + o módulo JS gerado + uma nota de integração (seção 8).
- Fale com o Daniel em português.

## 1. Quando gerar e quando NÃO gerar

Gerar com o Tripo:
- itens de `ref/MODELOS_3D.md` (lista priorizada, com prompts prontos);
- peças com silhueta reconhecível: Raekoda, Niguliste, casas de Tallinn,
  carrossel, cavalinhos, barraca de madeira, figurantes.

Continuar em código (não gastar crédito):
- formas simples (caixas, cilindros, luzes, neve, chão, varais de luz);
- qualquer coisa repetida aos milhares (bolas da árvore, flocos, público
  distante): é mais leve feito à mão;
- os **avatares do Daniel e da Marta**: ficam para a etapa 9 e o Daniel
  decide como fazer. Não gerar avatares sem ele pedir.

## 2. Conexão (Tripo Studio MCP)

Usa a assinatura do Daniel no Tripo Studio (tripo3d.ai): login pelo
navegador (OAuth), **sem chave de API**. Exige plano pago (Starter ou acima;
o Basic não faz várias operações) e conta pessoal (não Team).

- Servidor: `https://msapi.tripo3d.ai/mcp` (HTTP). Skill/plugin oficial:
  github.com/Tripo-Developer/Tripo-Studio-MCP.
- **Claude Code** (no computador do Daniel):
  ```bash
  claude mcp add --transport http --scope user tripo https://msapi.tripo3d.ai/mcp
  claude mcp login tripo            # abre o navegador para entrar
  ```
  e, dentro do Claude Code: `/plugin marketplace add Tripo-Developer/Tripo-Studio-MCP`
  e `/plugin install tripo-studio-mcp@tripo-studio`, depois `/reload-plugins`.
- **Claude Desktop / claude.ai**: Configurações → Conectores → conector
  personalizado com a URL acima, campo Client ID vazio, entrar pelo navegador.
- Conferir: em `/mcp` o servidor `tripo` aparece conectado e as ferramentas
  do Tripo estão listadas. Use os nomes e parâmetros que o servidor expõe;
  siga a Skill `tripo-studio-mcp` quando ela estiver instalada.
- A sessão em nuvem do Claude Code não abre o navegador do Daniel e não
  alcança o Tripo: gere no computador dele e faça commit do `.glb` em
  `ref/models/` (ou ele manda o arquivo).
- Nunca colocar no repositório tokens, sessão ou dados da conta Tripo.

Alternativa (API paga à parte): `npm install -g tripo-cli`, `tripo login`,
`tripo make "<prompt>" --dry-run --json` antes de gastar. Ajuda:
`tripo docs --llm`. Usar só se o Daniel pedir; rodar com
`TRIPO_ANALYTICS_ENABLED=0` e sem chave no repositório.

## 3. Estilo visual (obrigatório em todo prompt)

O jogo é um diorama de brinquedo, claro e polido, visto de cima a ~45°:

- low-poly **estilizado e liso**: cantos arredondados, formas simples e
  legíveis de longe, proporções levemente fofas (nada fotorealista);
- cores limpas e quentes de Natal: madeira mel, vermelho Tallinn, creme,
  rosa, amarelo, verde-menta, dourado; neve branca nos telhados e beirais;
- texturas simples (cor chapada com pouco detalhe pintado); sem sujeira,
  sem ruído, sem desgaste realista; nada escuro;
- **sem texto, logos ou marcas** no modelo (placas e letreiros são feitos
  pelo jogo); nada do The Sims, Bitmoji, Disney etc.;
- modelo isolado, sem chão, sem pedestal, sem céu, centrado.

Modelo de prompt (inglês):

```
<objeto> in the style of a cozy low-poly toy diorama, smooth rounded
shapes, clean simple colors, soft hand-painted look, snow on the roof edges,
Tallinn old town Christmas market, isolated object, no ground, no text,
no logos
```
Negativo (quando a ferramenta aceitar): `photorealistic, dirty, worn, text,
logo, watermark, ground plane, pedestal, dark, noisy texture`.

## 4. Orçamento (o jogo roda num celular de 3 anos)

| tipo | triângulos (face limit) | textura |
| --- | --- | --- |
| prédio grande (Raekoda, Niguliste) | 8000 a 15000 | 1024 px |
| casa de fachada, barraca, carrossel | 3000 a 8000 | 1024 px |
| figurante / atendente | 2000 a 4000 | 512 px |
| prop pequeno (caneca, trenó, poste) | 300 a 1500 | 512 px |

- Arquivo final: até ~2 MB (grandes) e ~300 KB (pequenos).
- Preferir malha limpa de poucos polígonos (Smart Mesh / low-poly do Studio)
  ou reduzir (remesh/decimate) até caber na tabela. Sem PBR pesado: só a
  cor base basta (o jogo cria materiais próprios).
- A praça já tem ~350 mil triângulos e ~255 chamadas de desenho: modelo
  novo deve **substituir** peça feita em código, não somar.

## 5. Fluxo de trabalho

1. Escolher o item em `ref/MODELOS_3D.md` e montar o prompt (seção 3).
   Com foto de referência própria do Daniel, usar imagem para 3D; nunca
   enviar fotos ou prints do casal sem ele autorizar.
2. Montar o plano: ferramenta, modelo (HD ou Smart Mesh), limite de
   triângulos, textura e passos seguintes (reduzir, exportar).
3. Mostrar ao Daniel o plano e o **custo estimado em créditos** (consultar
   a Skill/servidor; referências do Tripo: HD v3.1 ~15, HD v3.5 ~30,
   Smart Mesh P1 ~35, P2 ~100, textura 2K ~10, segmentar ~40, rig/animação
   ~20) e esperar o "ok" dele. Sem ok, não executar.
4. Gerar e acompanhar a tarefa até terminar (o MCP do Studio não tem
   retentativa grátis: não reenviar uma tarefa que só demorou; consultar o
   status pelo id da tarefa).
5. **Olhar a prévia** antes de seguir. Conferir estilo, silhueta,
   texto/logos indesejados e defeitos. Se estiver ruim, explicar ao Daniel e
   perguntar antes de gerar de novo (é uma nova cobrança).
6. Exportar em **GLB** e salvar em `ref/models/<id-do-item>/model.glb`.
   Conferir triângulos, tamanho do arquivo, escala (metros, pessoa ~1,7 m),
   base no chão. Se passar do orçamento, reduzir antes de entregar.
7. Embutir no jogo:
   ```bash
   node ref/glb_to_js.mjs ref/models/<id>/model.glb src/assets/models/<id>.js
   ```
8. Escrever a nota de integração (seção 8) e devolver ao Claude Code.

Escolha de modelo: HD (v3.1/v3.5) para peças de destaque com bom custo;
Smart Mesh (P1/P2) quando a topologia limpa e leve importa mais (prédios,
barracas); segmentar em partes só quando a peça se mexe (seção 7).

## 6. Orientação e eixos

O jogo usa Y para cima e a frente do objeto para **+Z**, origem no centro da
base. O Tripo costuma exportar com a frente para **+X**. Não gastar crédito
para corrigir: anotar na nota de integração para qual eixo a frente aponta
("frente em +X, girar -90° em Y no código").

## 7. Peças que se mexem

Pedir partes separadas quando o jogo anima ou recolore a peça: cavalinhos e
teto do carrossel, portas e telhado da barraca, cabelo de personagem. Usar a
segmentação/geração de partes do Studio ou gerar as peças separadamente.
Figurantes animados: rig + idle/walk do Studio, entregar em GLB.

## 8. Nota de integração (entregar sempre)

```
Modelo: <id>  | arquivo: ref/models/<id>/model.glb  | módulo: src/assets/models/<id>.js
Substitui: <função/arquivo em código, ex.: oldtown.js#townHall>
Triângulos: <n>  | textura: <px>  | tamanho: <KB>
Escala: <altura em m>  | frente: <eixo> (giro no código)  | origem: centro da base
Partes/ossos/animações: <lista ou "nenhuma">
Créditos gastos: <n>  | id da tarefa: <id>  | modelo Tripo: <HD v3.1 / P2 ...>
Prompt usado: <texto>
```

Registrar também uma linha em `ref/MODELOS_3D.md` no item correspondente
("gerado em <data>, tarefa <id>").

## 9. Problemas comuns

- Servidor `tripo` desconectado ou login expirado: refazer o login
  (`claude mcp login tripo` ou o conector no Claude Desktop).
- Sem créditos ou operação indisponível no plano: parar e avisar o Daniel.
- Recusa por política de conteúdo: reescrever o prompt (sem marcas, nomes
  reais ou rostos de pessoas reais).
- Tarefa demorando: consultar o status; não gerar de novo.
- Download falhou com a tarefa pronta: baixar de novo pelo id da tarefa.
- Conta, créditos ou tarefa presa: suporte do Tripo (support@tripo3d.ai),
  quem fala com eles é o Daniel.

## 10. Proibido

- Gastar créditos sem o ok do Daniel ou repetir geração "para ver se melhora".
- Commitar tokens, dados da conta Tripo, prints ou fotos do casal.
- Modelos com marcas, logos, personagens de terceiros ou licença incerta.
  Antes de publicar, confirmar nos termos do plano Tripo Studio do Daniel
  que os modelos gerados podem ser usados num site público.
- Alterar cenas, textos (`src/content.js`) ou sistemas: isso é do Claude Code.
- Inventar bilhetes, frase do código de barras ou pergunta final.
