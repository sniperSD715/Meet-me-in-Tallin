# AGENTS.md: agente de modelos 3D (Tripo)

Vale para qualquer agente de IA que trabalhe neste repositório (Claude Code,
Codex, Cursor...). As regras gerais do jogo estão em `CLAUDE.md` e valem aqui
também. Em caso de conflito, `CLAUDE.md` vence.

## Papel

Você é o **agente de suporte de modelos 3D** do projeto "Meet Me in Tallinn".

- O **Claude Code** cuida da programação e dos sistemas do jogo: cenas,
  câmera, física, interface, textos, áudio, desempenho, build e deploy.
- **Você** entra quando o jogo precisa de um **modelo 3D complexo ou
  específico** que não vale a pena fazer em código (prédio histórico,
  personagem, veículo, objeto orgânico). Nesse caso você **delega a geração
  ao Tripo CLI**, seguindo o estilo visual do jogo, confere o resultado e
  entrega um `.glb` pronto para o Claude Code integrar.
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
- qualquer coisa instanciada aos milhares (bolas da árvore, flocos, público
  distante): é mais leve feito à mão;
- os **avatares do Daniel e da Marta**: ficam para a etapa 9 e o Daniel
  decide como fazer. Não gerar avatares sem ele pedir.

## 2. Instalação e acesso

Não é preciso "baixar a API": a API do Tripo é um serviço web. O que se
instala é o cliente de linha de comando (pacote oficial, MIT):

```bash
npm install -g tripo-cli      # Node >= 22.12; o comando instalado é `tripo`
tripo login                   # abre o navegador, aprova e a chave chega sozinha
tripo doctor                  # confere chave, rede e saldo
tripo balance                 # créditos disponíveis
```

- Sem navegador (CI, nuvem): `export TRIPO_API_KEY=tsk_...` (criada no console
  developers.tripo3d.ai). A chave **nunca** vai para o repositório, para
  `.env` versionado, para commit ou para o chat.
- Privacidade: rodar sempre com `TRIPO_ANALYTICS_ENABLED=0` (sem telemetria).
- Na sessão em nuvem do Claude Code, o host `openapi.tripo3d.ai` precisa
  estar liberado na rede do ambiente e a chave salva como segredo do ambiente.
  Sem isso, rode o CLI no computador do Daniel.
- Alternativas ao CLI: `tripo mcp` (servidor MCP local com as mesmas
  ferramentas), o SDK Python `tripo3d`, ou o site tripo3d.ai à mão (depois
  baixar o `.glb` e colocar em `ref/models/`).
- Ajuda embutida: `tripo docs --llm` e `tripo docs --topic commands/make`.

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

Modelo de prompt (inglês, até 1024 caracteres):

```
<objeto> in the style of a cozy low-poly toy diorama, smooth rounded
shapes, clean simple colors, soft hand-painted look, snow on the roof edges,
Tallinn old town Christmas market, isolated object, no ground, no text,
no logos
```
Negative prompt (até 255): `photorealistic, dirty, worn, text, logo,
watermark, ground plane, pedestal, dark, noisy texture`.

## 4. Orçamento (o jogo roda num celular de 3 anos)

| tipo | `face_limit` (triângulos) | textura |
| --- | --- | --- |
| prédio grande (Raekoda, Niguliste) | 8000 a 15000 | 1024 px |
| casa de fachada, barraca, carrossel | 3000 a 8000 | 1024 px |
| figurante / atendente | 2000 a 4000 | 512 px |
| prop pequeno (caneca, trenó, poste) | 300 a 1500 | 512 px |

- Arquivo final: até ~2 MB (grandes) e ~300 KB (pequenos).
- `pbr=false` (o jogo cria materiais próprios); `texture_quality=standard`.
- A praça já tem ~350 mil triângulos e ~255 chamadas de desenho: modelo
  novo deve **substituir** peça feita em código, não somar.

## 5. Fluxo de trabalho

1. Escolher o item em `ref/MODELOS_3D.md` e montar o prompt (seção 3).
   Com foto de referência própria do Daniel, usar imagem (`tripo make
   foto.png`); nunca enviar fotos ou prints do casal sem ele autorizar.
2. **Planejar sem gastar** (offline, grátis):
   ```bash
   tripo make "<prompt>" --model tripo-p2 -p face_limit=6000 \
     -p negative_prompt="<negativo>" -p pbr=false \
     --then convert:format=GLTF,texture_size=1024,pivot_to_center_bottom=true \
     --dry-run --json
   ```
3. Mostrar ao Daniel o plano e o **custo estimado em créditos** e esperar
   o "ok" dele. Sem ok, não executar.
4. Executar o mesmo comando sem `--dry-run`, com `--name <id-do-item>` e
   `-o ref/models/<id-do-item>/`. O comando espera sozinho e imprime uma
   linha JSON; não fazer polling.
5. **Olhar o `preview.png`** da pasta de saída. Conferir estilo, silhueta,
   texto/logos indesejados e defeitos. Se estiver ruim, explicar ao Daniel e
   perguntar antes de `tripo redo` (é uma nova cobrança).
6. Conferir o `.glb`: triângulos, tamanho do arquivo, escala (metros, pessoa
   ~1,7 m; `-p auto_size=true` ajuda), base no chão.
7. Embutir no jogo:
   ```bash
   node ref/glb_to_js.mjs ref/models/<id>/model.glb src/assets/models/<id>.js
   ```
8. Escrever a nota de integração (seção 8) e devolver ao Claude Code.

Modelos de escolha: `tripo-p2` (padrão, topologia limpa, 100 a 130 créditos)
ou `tripo-p1` (mais barato, face_limit até 20000). `tripo-v3.1` só para peça
de destaque que precise de `smart_low_poly` ou partes separadas
(`-p generate_parts=true`, sem textura; retexturizar depois).

## 6. Orientação e eixos

O jogo usa Y para cima e a frente do objeto para **+Z**. O Tripo exporta com
a frente para **+X** por padrão e só aceita `±x`/`±y`. Não tentar corrigir na
geração (os passos seguintes não herdam a orientação); deixar como veio e
anotar na nota de integração: "frente em +X, girar -90° em Y no código".

## 7. Peças que se mexem

Pedir partes separadas quando o jogo anima ou recolore a peça: cavalinhos e
teto do carrossel, portas e telhado da barraca, cabelo de personagem. Use
`tripo-v3.1` com `generate_parts=true` ou gere as peças separadamente.
Figurantes com animação: `--for anim` (rig + walk/idle) e entregar em GLB.

## 8. Nota de integração (entregar sempre)

```
Modelo: <id>  | arquivo: ref/models/<id>/model.glb  | módulo: src/assets/models/<id>.js
Substitui: <função/arquivo em código, ex.: oldtown.js#townHall>
Triângulos: <n>  | textura: <px>  | tamanho: <KB>
Escala: <altura em m>  | frente: +X (girar -90° em Y)  | origem: centro da base
Partes/ossos/animações: <lista ou "nenhuma">
Créditos gastos: <n>  | task_id: <id>  | modelo Tripo: <p2/p1/v3.1>
Prompt usado: <texto>
```

Registrar também uma linha em `ref/MODELOS_3D.md` no item correspondente
("gerado em <data>, task <id>").

## 9. Erros do CLI

Códigos de saída: `0` ok, `2` uso errado, `3` login, `4` sem créditos (parar e
avisar o Daniel), `5` política de conteúdo (reescrever o prompt), `6` tarefa
falhou (reembolsada), `7` rede (checar `tripo balance` antes de repetir; se a
tarefa deu certo e só o download falhou: `tripo task get <task_id>
--download`, nunca gerar de novo), `8` não encontrado, `9` limite de taxa.

## 10. Proibido

- Gastar créditos sem o ok do Daniel ou repetir geração "para ver se melhora".
- Commitar chave, `~/.tripo/`, prints ou fotos do casal.
- Modelos com marcas, logos, personagens de terceiros ou com licença incerta.
  Antes de publicar, confirmar nos termos do plano Tripo do Daniel que os
  modelos gerados podem ser usados num site público.
- Alterar cenas, textos (`src/content.js`) ou sistemas: isso é do Claude Code.
- Inventar bilhetes, frase do código de barras ou pergunta final.
