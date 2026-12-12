# Histórico — o que já foi entregue

> **Este arquivo é congelado.** Registra o passado: o que foi construído, quando,
> sob qual decisão. Não se reescreve para "ficar bonito" e não se atualiza com
> número novo — os números aqui são **snapshot da data da entrega**, e é isso que
> os torna úteis ([ADR-013](adr/0013-documentacao-por-tempo-verbal.md)).
>
> O presente medido está em [`ESTADO.md`](ESTADO.md). O que falta está em
> [`ROADMAP.md`](ROADMAP.md). O porquê está em [`adr/`](adr/README.md).

**Sobre o vocabulário:** até 2026-08-22 o trabalho era organizado em "Fases". A
unidade foi aposentada pelo [ADR-014](adr/0014-nomenclatura-e-execucao.md) —
porque as entregas que deram certo **não vieram do plano**, e por isso ganharam
número decimal depois do fato (a 2.75 e a 2.76 nasceram depois de a 2.8 e a 2.9
já existirem no papel). "Fase" só existe aqui, no passado.

| entrega | data | decisão | PR |
|---|---|---|---|
| Engine de combate determinística | 2026-07 | — | #5, #6 |
| Dataset PF2e como índice local | 2026-07-12 | — | #7 |
| Statblocks oficiais do bestiary | 2026-07 | — | #8 |
| Brain: grafo de memória em markdown + UI | 2026-07-13 | — | #9 |
| Continuidade de campanha (save + recap) | 2026-07-15 | — | #11 |
| Migração para llama.cpp | 2026-07-16 | — | #12 |
| **Fase 1** — Confiabilidade | 2026-07-25 | [ADR-006](adr/0006-enforcement-client-side-nao-gbnf.md) | #13 |
| **Fase 2** — Companheiros | 2026-07-25 | [ADR-004](adr/0004-companheiros-uma-voz-por-vez.md) | #14 |
| **Fase 1.5** — Import TOTAL do dataset | 2026-07-26 | [ADR-007](adr/0007-import-total-consumo-incremental.md) | — |
| **Fase 2.5** — Regras como DADOS | 2026-08-03 | [ADR-008](adr/0008-rule-element-decidivel.md) | #15 |
| **Fase 2.6** — Efeitos ativos | 2026-08-12 | [ADR-009](adr/0009-efeito-ativo-com-prazo.md) | #15 |
| **Fase 2.7** — Desambiguação de nome (paleta `@`) | 2026-08-15 | [ADR-010](adr/0010-desambiguacao-de-nome.md) | #16 |
| **Fase 2.75** — O contrato desligado e a fronteira medida | 2026-08-15/16 | [ADR-012](adr/0012-o-teto-esta-na-fonte.md) | #18, #19 |
| **Fase 2.76** — `GrantItem` + ações de perícia | 2026-08-16/22 | — | #20, #22, #24 |

---

## Fase 1 — Confiabilidade · 2026-07-25 · PR #13

Contrato de argumentos de tool em zod (`gm/tool-schemas.ts`) com o JSON Schema
derivado dele; economia de ação real (reação do jogador debitada e recarregada,
free action, custo lido da taxonomia do dataset); camada determinística de
conformidade do dataset; e dois bugs de bloqueio corrigidos — arquivamento de
campanha colidindo por resolução de minuto, e a bateria rodando contra o brain
real do jogador.

**O plano previa GBNF** (gramática do llama.cpp restringindo a saída do modelo).
Não foi possível: o caminho Gemma-4 do llama.cpp ignora o schema de argumentos.
O enforcement virou client-side — é o [ADR-006](adr/0006-enforcement-client-side-nao-gbnf.md).

### A ilusão do 75/75 — por que os gates antigos não são comparáveis

Gate registrado ao fim da fase (26/07, pós-conserto do juiz): **362 testes** e
**70 PASS · 2 FLAKY · 2 FAIL · 1 SUSPECT** em 75 cenários, cada um rodado 3×,
com cobertura de asserção de **40/75**.

**Este número NÃO é comparável com os anteriores.** Todos os gates até 25/07
(71/75 → 73/75 → 75/75) foram medidos por um juiz que **aprovava 40 dos 75
cenários sem verificar nada**: bastava não explodir. O 75/75 de 25/07 era o auge
dessa ilusão. A partir dali a régua afere de verdade, e o que interessa não é só
o veredito — é a **cobertura**: quantos cenários o harness sabe verificar.

Os cenários "sem asserção" são ponto cego **declarado** — nem falha nem
aprovação. Esse número só cai implementando mecânica; é o mapa honesto da
dívida, não ruído a esconder.

> Qualquer comparação com "75/75" em texto antigo deve parar aqui.

---

## Fase 2 — Companheiros de grupo · 2026-07-25 · PR #14 · [ADR-004](adr/0004-companheiros-uma-voz-por-vez.md)

Companheiro é **engine**: o modelo só recruta/dispensa (`manage_companion`) e
dubla a fala. Cinco tarefas:

1. **Entidade** — stats resolvidos e CONGELADOS no recrutamento (statblock
   oficial ou benchmark de nível); roster em `GameState.companions`, persistido
   no save como campo opcional (saves antigos seguem carregando). O ally usa o
   MESMO id do roster — é o elo que `syncCompanions` percorre para levar ferida
   de combate de volta: companheira sai da luta com 5 HP, entra na próxima com 5.
2. **Tool `manage_companion`** — enforcement na engine: nível oficial vence o
   palpite do modelo, dedupe fuzzy contra re-recrutar, teto de party 4, saída
   bloqueada em combate ativo. O orçamento de XP escala com a party real sem uma
   linha nova no `planEncounter`.
3. **Turno do aliado** — `strikeAtPlayer` generalizado para `strikeAt`,
   preservando a fronteira que importa: dying e estado de sessão seguem
   EXCLUSIVOS do jogador; ally/enemy a 0 HP fica `defeated`. O revide inimigo
   distribui golpes por round-robin determinístico entre defensores vivos —
   **sem aliados o baseline é intacto**, testado explicitamente.
4. **Gate "uma voz por vez"** (`gm/voice-gate.ts`) — decisão determinística e
   auditável: evento mecânico > menção do jogador > banter > silêncio.
5. **Bateria de aliados** (`scripts/feat-audit/run-ally-scenarios.ts`).

**O achado que justifica o gate**, medido com n=64 no `voice-bench`: sem gate as
personas não se **borram** — elas **somem**. Despejar todas no prompt de uma vez
faz o narrador colapsar em prosa genérica. O gate é o que as mantém vivas, e não
houve degradação até 4 companheiros.

---

## Fase 1.5 — Import TOTAL do dataset · 2026-07-26 · [ADR-007](adr/0007-import-total-consumo-incremental.md)

O censo do `foundryvtt/pf2e` @ 7.8.0 mostrou a doutrina "regras como dados"
violada **na fonte**: de 27.940 documentos, o importador descartava ~1.650 (oito
tipos inteiros, incluindo os 1.106 hazards), jogava fora os rule elements de
7.653 documentos, enterrava 4.290 num `misc.json` morto e recriava à mão a
taxonomia nativa dos feats.

Entregue: importador v2 com mapeamento TOTAL (tipo desconhecido **falha** o
import), `rules` verbatim em todo registro, campos estruturados por tipo,
`manifest.json` como prova de zero perda (27.940/27.940) e `uuid-index.json`;
carga por manifesto com política de índice em código; filtros do harness na
taxonomia nativa; e o consumidor piloto `condition-modifiers.ts`.

**A regra que ficou:** o import é total, o consumo é incremental — cada rule
element key nova nasce como tarefa própria, com teste.

---

## Fase 2.5 — Regras como DADOS · 2026-08-03 · PR #15 · [ADR-008](adr/0008-rule-element-decidivel.md)

Fase **não planejada**: nasceu de uma auditoria que mediu quanto de PF2e a
engine realmente implementava. O achado que a justificou: o import era total
desde a 1.5, mas a engine consumia **1 key de 38** — `FlatModifier`, e só de
`conditions.json` (16 rule elements). O resto era prosa. Os passivos de feat
viviam numa tabela escrita à mão com **uma** entrada.

- **T0** — `@Localize` expandido no importador: 81% do texto descartado volta.
- **T1** — dano tipado com parcelas (`rules/damage.ts`) e o ponto cego DECLARADO.
- **T2** — `rules/roll-options.ts`: o estado do turno no vocabulário do dado,
  com `covered` separando "falso" de "não sei".
- **T3** — `rules/predicate.ts`: avaliador de três valores, TOTAL sobre a
  gramática real dos predicados do dataset.
- **T4** — pilha de modificadores do PF2e e as condições lidas do dado.
- **T5** — **ligar T2·T3 ao turno.** Até aqui os dois estavam DESLIGADOS:
  nenhum módulo fora de `rules/` os importava. Entrou `rules/roll-context.ts`
  (a ponte que faltava), `rules/actor-modifiers.ts` com a regra de
  não-duplo-cômputo, e `Resistance`/`Weakness`/`Immunity` da ficha — imunidade e
  fraqueza, que o Pathbuilder nem exporta, passam a existir.

A tabela `PASSIVE_FEAT_EFFECTS` foi **removida**: o bônus agora vem do dado.

---

## Fase 2.6 — Registro de efeitos ativos · 2026-08-12 · PR #15 · [ADR-009](adr/0009-efeito-ativo-com-prazo.md)

`rules/active-effects.ts` + `GameState.effects`: o efeito temporário passa a ser
estado da engine, com **prazo lido do dado**. Efeito só existe se o dado o
conhece **e** a ficha o autoriza, e **expira em código** — a frase que resume a
fase é *"efeito que não expira é pior que efeito que não existe"*, porque vira
bônus permanente inventado.

Expiração em três limites: fim de rodada, fim de combate, descanso. Prazos em
horas e dias **não têm relógio** e expiram no descanso — dívida declarada, não
silêncio.

---

## Fase 2.7 — Desambiguação de nome (a paleta `@`) · 2026-08-15 · PR #16 · [ADR-010](adr/0010-desambiguacao-de-nome.md)

Nomes colidem no índice do dataset (o mesmo nome existe em `actions` e em
`feats`, e a precedência de categoria fazia um deles ficar invisível). A solução
tem três forças, nesta ordem: **referência que o jogador fixou na paleta `@`** →
**portão da ficha** (decide a maioria das colisões, em código) → **índice**, com
homônimos sempre listados.

A peça que fechou a decisão foi de produto, não de engine: se a UI deixa o
jogador **apontar** a habilidade, a ambiguidade morre na origem, antes do
modelo. A referência vive **um turno só** e nunca vai para o save.

---

## Fase 2.75 — O contrato desligado e a fronteira medida · 2026-08-15/16 · PRs #18, #19 · [ADR-012](adr/0012-o-teto-esta-na-fonte.md)

Fase que **também não estava no plano**. Nasceu de uma pergunta do usuário —
*"por que cada personagem novo revela bugs?"* — e achou algo pior que a hipótese.

**O achado central:** `validateToolArgs` existia, era testada, e **nunca era
chamada em produção**. Por três semanas nada validou argumento de tool: nem a
gramática (impossível, [ADR-006](adr/0006-enforcement-client-side-nao-gbnf.md))
nem a engine. E ligá-la não quebrou teste nenhum — porque o laço de tool calls
só roda com o llama-server no ar, e a suíte era, **por construção**, incapaz de
alcançar aquele caminho.

> **A lição que ficou, e que vale muito além de PF2e:** comportamento atrás de
> dependência externa precisa de uma unidade testável sem ela. Foi por isso que
> nasceu `dispatchToolCall`.

Junto vieram quatro fabricadores mortos (código que inventava número a partir de
dado ausente — bônus de ataque vindo da Percepção, spell attack em +0, CA 0
entrando em silêncio no import), o piso numérico na ficha, e
`rules/coverage.ts` + `rules/corpus.ts`: a auditoria que mede a fronteira do
implementado sobre fichas **geradas do dataset real**, e não sobre as três
fichas feitas à mão.

**A resposta honesta sobre fontes**, medida e registrada no ADR-012: **não há
fonte melhor para importar.** Metade dos feats do PF2e é prosa pura em
*qualquer* fonte — o Foundry também não os automatiza, porque na mesa quem os
resolve é um GM humano. O alvo do projeto deixou de ser "automatizar tudo" e
passou a ser **ser impecável em saber o que sabe**.

---

## Fase 2.76 — `GrantItem` + ações de perícia com consequência · 2026-08-16/22 · PRs #20, #22, #24

**`GrantItem`** (PR #20): um feat concede outro documento, e a engine passou a
seguir a cadeia (com guarda de ciclo e teto de profundidade). Isso fez a
auditoria enxergar documentos que a ficha sempre teve e nunca contava —
e revelou que **teto proporcional não sobrevive a mudança de escopo**: o
MECANIZADO subiu, e mesmo assim a *proporção* de cego subiu junto, porque o
denominador cresceu. O invariante virou **piso absoluto**.

**Ações de perícia** (PRs #22 e #24): até aqui `roll_check` de perícia rolava o
d20 e **parava** — o resumo de um Demoralize bem-sucedido era idêntico ao de
"olhar feio para o inimigo", e a única ação de perícia com efeito real no
sistema inteiro era Treat Wounds. Passaram a aplicar condição: Demoralize,
Trip, Grapple, Feint, Shove, Escape (por Athletics e por Acrobatics), Create a
Diversion e Hide.

É uma **exceção declarada** à doutrina "regras como dados": as ações de perícia
mais usadas do jogo têm **zero rule elements** no dataset. O que torna a tabela
aceitável é o teste de conformidade — cada entrada só passa se a condição que
ela aplica **aparecer no texto oficial** daquela ação, naquele grau. A amarra
provou o valor logo de saída: a primeira versão dizia que Shove derruba no
crítico de sucesso, escrito de memória; o RAW diz que ele *empurra*, e o teste
pegou.

---

## Congelado em 2026-12-12 — "Ilustrar cena" (PR #10, branch `feat/scene-image`)

> Decidido na questão Q-J. **Não é fila de tarefas.**

**O que a branch contém:** um botão on-demand que pede ao modelo uma descrição
destilada da cena e gera a imagem localmente com ComfyUI + Z-Image Turbo (que
venceu a bateria A/B de geradores), exibindo-a no chat. A aparência do
protagonista vem do `Protagonist.md` do brain.

**Por que parou:** em 2026-07-13 o dono priorizou continuidade de campanha. Na
data do congelamento, a branch estava 90 commits atrás da `main`.

**O que custaria trazer de volta:** além do rebase, **reescrever o swap de
VRAM**. A branch descarrega o modelo do GM chamando o `lms.exe` do LM Studio
(`packages/server/src/image/lms.ts`), que saiu de cena quando o GM migrou para o
`llama-server` no WSL (PR #12, 2026-07-16). O equivalente hoje seria
`gemma-down` → gerar → `gemma-up`, com o jogo fora do ar durante a geração
(não há JIT load).

O PR #10 foi fechado com esta nota; a branch continua no remoto como ponto de
partida.

---

## Planos retirados em 2026-08-15 — consultar, não obedecer

> O que segue é o plano que existia da **Fase 3 em diante**, congelado no dia em
> que o usuário decidiu que a direção não era a que ele imagina para o jogo. Foi
> preservado por dois motivos: as **medições** dentro dele são caras de refazer,
> e o desenho relacional é referência de *como* fazer, caso posição volte à mesa.
>
> **Não é fila de tarefas aprovada.** Antes de reabrir qualquer coisa daqui, leia
> [ADR-001](adr/0001-nao-migrar-para-foundry-vtt.md) e
> [ADR-011](adr/0011-posicao-e-relacao.md) — eles já responderam.

## Fase 3 — Posição RELACIONAL (sem grid) — **reescrita, ver ADR-011**

> A versão anterior desta fase (grid/coordenadas + gerador procedural + tokens no
> HUD) **contradizia o ADR-001**, que só reabre a questão da VTT quando o objetivo
> virar "mapa/token/grid tático maduro" — e aí como *mudança de produto*. O ADR-011
> mediu o que a geometria compraria e reescreveu a fase. O histórico está ao final.

- **Objetivo:** fazer a posição EXISTIR como estado determinístico, sem importar o
  modelo espacial de uma VTT. O estado é a **relação**, não a coordenada.
- **Por quê:** das 582 reações do dataset, **166 (29%) têm gatilho posicional** — o
  maior buraco estrutural depois da Fase 2.6. E nenhuma delas pede coordenada:
  pedem uma relação binária ("within your reach", "adjacent") e um evento de
  movimento ("leaves a square"). Já a geometria pura vale **~113 rule elements de
  16.671 (<1%)** — o pior investimento disponível em "regras como dados".
- **Pré-leitura:** `gm/combat.ts` (o `triggerEnemyReactions` é o molde),
  `CombatantSchema` em `packages/shared/src/types.ts` (hoje **não tem campo algum
  de posição**), `rules/roll-context.ts` (onde o vocabulário novo entra).
- **Tarefas:**
  1. **Faixas e engajamento.** `engaged`/`near`/`far` no `Combatant`; `Stride`
     vira ação discreta que muda faixa **emitindo um evento de movimento** — é o
     gancho que hoje não existe e sem o qual nenhuma reação de movimento dispara.
  2. **Relações derivadas.** `adjacent`/`within-reach` a partir da faixa;
     flanqueamento como par declarado (com aliado — a Fase 2 já entregou o
     roster) concedendo off-guard; cobertura como flag da cena, fixada no
     `start_combat`.
  3. **Reações posicionais em código.** As quatro que a bateria acusa (`Stand
     Still`, `Reactive Strike`, `Disrupt Prey`, `Goblin Scuttle`) + as demais de
     "within your reach", disparando pelo evento da tarefa 1.
  4. **Vocabulário ao dado.** `target:distance` (faixa→pés), `range-increment`,
     `self:flanking` e `cover` entram no `roll-context.ts`, com a linha **`[T8]`**
     de métrica em `rules/dataset-conformance.test.ts`.
- **Critérios de aceite:** regra que depende de posição roda em CÓDIGO, não na
  inferência do modelo; as quatro reações saem de "sem asserção" na bateria; a
  linha `[T8]` mostra a família posicional decidível.
- **Testes:** unit por relação (flanqueamento concede off-guard; reação dispara no
  evento de movimento e só com a reação disponível; range increment penaliza);
  a bateria ganha cenários posicionais.
- **HUD:** as relações aparecem como **texto/badge** no combate ("engajado com
  Goblin 1", "flanqueando", "com cobertura"). **Zero render espacial** — decisão do
  usuário em 2026-08-15, junto do ADR-011.
- **Fora de escopo, DECLARADO** (ADR-011): contagem exata de alvos de área (vira
  função da faixa/grupo), economia de movimento em pés, elevação, terreno difícil
  e as 68 REs de `terrain:*`. Se isso passar a importar, é o gatilho honesto para
  reabrir o ADR-001 — como mudança de produto.
- **Feito quando:** um combate roda com engajamento, flanqueamento e reações de
  movimento enforced em código, e o jogador nunca vê um grid.

<details>
<summary>Plano original da fase (histórico — contradizia o ADR-001)</summary>

- **Objetivo:** sair do combate abstrato para o tático (posição importa) e gerar
  mapas/dungeons proceduralmente.
- **Tarefas:** (1) estado posicional na engine com grid/coordenadas; (2) gerador
  procedural seeded; (3) camada tática no HUD com render de grid + tokens.
- **Por que saiu:** a tarefa 3 é literalmente a cláusula de revisitar do ADR-001; a
  tarefa 1 fundia relação (barata, alto retorno) com geometria (cara, <1% dos rule
  elements); a tarefa 2 não dependia de nenhuma das duas e virou fase própria.

</details>

---

## Fase 3.5 — Gerador de local *seeded* (algorítmico, NÃO IA)

- **Status:** registrada, **não iniciar sem medir primeiro**. Saiu da Fase 3 pelo
  ADR-011: não depende de grid nem de posição relacional, e portanto deve ser
  avaliada pelo próprio mérito.
- **Objetivo:** locais reprodutíveis por seed (salas, ocupantes, conexões)
  alimentando a cena, o `start_combat` e o Brain — sem geometria tática.
- **Critério de aceite:** mesma seed → mesmo local; o modelo DESCREVE o que o
  algoritmo montou, nunca inventa a planta.
- **Antes de começar:** medir se a falta disso é dor real. O mundo hoje vem do
  `LORE.md`/`WORLD.md` e do Brain, e pode ser que baste.

---

## Fase 4 — RAG sobre o Brain (escala de campanha)

- **Objetivo:** manter o contexto limitado conforme a campanha cresce.
- **Por quê:** ADR-005. Fazer **só quando** a janela de contexto virar gargalo real
  (antes disso é otimização prematura).
- **Pré-leitura:** como o Brain (`packages/brain`) é lido de volta hoje e injetado
  no estágio narrativo; o formato dos nós markdown.
- **Tarefas:**
  1. Embeddings locais dos nós do Brain.
  2. Recuperação top-k por turno, substituindo o despejo integral de memória.
  3. Bench de qualidade de recuperação (o nó certo entra quando deveria?).
- **Critérios de aceite:** com Brain grande, o tamanho do contexto injetado
  permanece limitado; a recuperação traz os nós relevantes ao turno.
- **Testes:** bench de recuperação reprodutível; teste de que o contexto não cresce
  linearmente com o tamanho do Brain.
- **Riscos:** recuperar de menos quebra continuidade; calibre o k e cubra com o
  bench.
- **Feito quando:** campanha longa roda sem estourar contexto e o ADR-005 vira
  Aceito.

---

