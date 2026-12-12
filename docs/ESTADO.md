# Estado — o que existe hoje

> **Este arquivo responde a uma pergunta só: o que o sistema faz hoje?**
> Não registra por que (isso é [`adr/`](adr/README.md)), nem o que falta (isso é
> [`ROADMAP.md`](ROADMAP.md)), nem o que já foi entregue e quando (isso é
> [`HISTORICO.md`](HISTORICO.md)).
>
> **Todo número medido vive no bloco final**, gerado por `npm run status`. Prosa
> aqui cita o bloco, não o repete — é o [ADR-013](adr/0013-documentacao-por-tempo-verbal.md),
> e existe porque a documentação anterior chegou a afirmar quatro contagens de
> teste diferentes para o mesmo valor.

## O jogo, numa tela

RPG solo de Pathfinder 2e, web, **100% local** (llama.cpp, custo de inferência
zero). O jogador importa uma ficha do Pathbuilder 2e e joga; um GM dirigido por
modelo local narra, enquanto **toda mecânica roda em código determinístico**.

Monorepo npm workspaces:

| pacote | o que é |
|---|---|
| `packages/shared` | tipos zod compartilhados (`Character`, `GameState`, `Combat`, `CheckResult`, `ActiveEffect`, `Adjudicated`) |
| `packages/brain` | grafo de memória em markdown: nós, gates de escrita, leitura por turno |
| `packages/server` | Express + agente GM + engine de combate + dataset de regras PF2e |
| `packages/web` | React/Vite: import, ficha, cena narrativa + HUD de combate (SSE) |

## Arquitetura do turno

`runTurn` são **dois estágios com o MESMO modelo residente**, em contextos
separados (cada um com seu system prompt e seu fio de mensagens — um único set
de pesos em VRAM, nada é trocado no meio do turno):

1. **Regras** (`runRulesStage`) — resolve a mecânica por *tool use* e produz um
   **resumo mecânico determinístico**, numerado. Laço de até 8 iterações, com
   duas escadas de "segunda chance" (`escalate`) para quando o modelo termina o
   turno sem tocar em mecânica nenhuma.
2. **Narrativa** (`runNarrativeStage`) — recebe o resumo e escreve a cena, em
   streaming, com temperatura menor em combate. **Não chama tool alguma.** O que
   não está no resumo, não aconteceu.

A fronteira entre os dois é sagrada ([ADR-000](adr/0000-restricoes-inegociaveis.md)).

**Em combate: uma mensagem do jogador = um turno completo** (3 ações). A engine
cobra os custos, aplica o dano, resolve o revide inimigo em código e roda os
testes de dying/recovery quando o jogador cai.

**Janelas de contexto** (dimensionadas para os 64k): `RULES_CONTEXT_TURNS=16`,
`NARRATIVE_CONTEXT_MESSAGES=80`, `SAVE_MESSAGE_TAIL=80` (o save acompanha o
narrador, para o recap nunca ver menos do que ele viu).

**Samplers vão fixados em código** (`SAMPLERS` em `gm/agent.ts`), não herdados
dos defaults de quem serve o modelo — medir ou jogar com sampling diferente do
de produção mede outra coisa.

## As 12 tools

Contrato em **fonte única**: `gm/tool-schemas.ts` (zod manda; o JSON Schema
mandado ao modelo é *derivado* dele). Todos os 12 schemas são `z.strictObject` —
chave não declarada é rejeitada antes de tocar o estado. A validação roda no
despacho, dentro de `dispatchToolCall` (`gm/agent.ts`), e a rejeição volta ao
modelo como prosa corretiva prefixada por `REJECTED — NOTHING was applied.`

| tool | o que a engine faz | rejeita? |
|---|---|---|
| `roll_check` | **Ataque** (combate + alvo): resolve atacante, cobra ação, aplica MAP, CA efetiva com condições, rola e — no acerto — **rola e aplica o dano** (crit ×2, Sneak Attack vs off-guard, parcela `precision` própria). **Não-ataque**: exige DC válido, resolve o modificador da ficha, aplica modificadores de condição e de ficha, e dispara a ação de perícia | sim |
| `spend_actions` | Lê o custo real no dataset; cobra reação/free quando o feat da ficha é reação; concede efeito auto-dirigido; **declara** quando nada foi aplicado | sim |
| `use_item` | Exige o item no inventário com `qty > 0`. Bomba (Strike com statblock real, splash como parcela própria, persistente vira condição), cura, ou declaração de que não há mecânica | sim |
| `cast_spell` | Exige a magia na ficha; gasta slot/foco **de verdade**, com refund em rejeição; cantrip auto-heightened; resolve ataque vs CA, save REAL do alvo vs DC, ou cura | sim |
| `rest` | `overnight` (cura CON×nível, repõe slots/foco, limpa condições de descanso, expira efeitos) e `treat_wounds` (Medicine treinado + toolkit, DC 15) | sim |
| `start_combat` | Resolve a criatura no bestiary (**nível oficial vence o palpite do modelo**), impõe o orçamento de XP, instancia jogador + aliados + inimigos, trata reforços | sim |
| `end_turn` / `end_combat` | Sinalizam fim de turno / desligam o combate | não |
| `manage_companion` | `join`/`leave` no roster, com teto de party e statblock congelado | sim |
| `lookup_rule` | Desambiguação em três forças (ver abaixo); devolve custo e **lista homônimos**; fallback web no AoN | nunca |
| `get_character` | Devolve o bloco da ficha | nunca |
| `update_state` | Whitelist de parâmetros e das condições oficiais; **proíbe cura sem fonte real na ficha**; bloqueia dupla contagem de dano de Strike; alvo não resolvido nunca cai no jogador | sim |

**Desambiguação de nome** (`rules/sheet-lookup.ts`, [ADR-010](adr/0010-desambiguacao-de-nome.md)):
referência que o jogador fixou na paleta `@` (vive **um turno só**) → portão da
ficha → índice. Homônimos sempre listados.

## Mecânica em código — e a fronteira declarada de cada uma

Esta é a tabela mais importante do arquivo. A coluna da direita não é lista de
bugs: é o que a engine **sabe que não faz**, declarado no próprio código. Os
bugs — onde a coluna do meio promete algo que o código não cumpre — estão na
seção logo abaixo da tabela, e consertá-los é o que define "pronto"
([ADR-015](adr/0015-pronto-e-uma-campanha-sem-estado-mentindo.md)).

| área | existe | a fronteira DECLARADA |
|---|---|---|
| **Iniciativa e economia de 3 ações** | `combat.ts` — iniciativa com modificadores da ficha; 3 ações e MAP zerados a cada mensagem do jogador | "1 mensagem = 1 turno" é a decisão. `advanceTurn` existe e **nunca é chamado**: a ordem real dos inimigos é reimplementada em `resolveEnemyTurns` |
| **MAP** | 0 / −5 / −10, com a variante agile lida do **traço no dado** quando a arma está na ficha | MAP só reseta no turno do atacante — reação fora do turno herda o acumulado |
| **Dano e crítico** | `rules/damage.ts` com parcelas tipadas; imunidade → fraqueza → resistência na ordem RAW; crítico ×2 | 29 defesas **não aplicadas** por exigirem contexto que não existe (material da arma, área, fonte mágica). Ficam declaradas, nunca aplicadas em silêncio |
| **Condições** | whitelist das oficiais; os modificadores vêm **do dado**, não de constantes; empilhamento RAW por tipo | predicado que o contexto não decide **não aplica** — e sai declarado, não some |
| **Dying / recovery** | 0 HP → dying (2 se crítico), wounded acumulado, flat check DC 10+dying, morte em dying 4 | **desvio deliberado para jogo solo:** estabilizar acorda com 1 HP + wounded, em vez dos 0 HP inconsciente do RAW (que seria um limbo injogável sem aliados). Só o **jogador** tem dying; ally/enemy a 0 HP fica `defeated` |
| **Dano persistente** | tick com dano tipado + flat check DC 15 | RAW é no fim do turno do afetado; aqui roda **uma vez por rodada** |
| **Reações** | inimigo: Reactive Strike/AoO do statblock, disparado por item/conjuração/movimento. Jogador: Nimble Dodge, Flashy Dodge, Reactive Shield | só entram reações cujo gatilho a engine **sabe produzir**. As de movimento dependem de posição e estão bloqueadas. `Shield Block` está fora até haver hardness estruturado. **Desvio deliberado:** a reação do jogador só é gasta quando **muda o desfecho** — no RAW ele declara antes de saber |
| **Orçamento de XP do encontro** | GM Core, para a party **real**; corta excedente criatura a criatura; nunca começa vazio; PL+5 nunca entra; derrotados seguem contando (anti-onda) | criatura rebaixada pelo orçamento **perde o statblock** — stats não mentem |
| **Descanso** | overnight e Treat Wounds com as regras reais; cura inventada é rejeitada dentro e fora de combate | sem relógio de jogo, o custo de tempo (10 min + 1 h de imunidade) vai para a narração |
| **Magias** | slot/foco reais; heightening estruturado; ataque vs CA, save real do alvo vs DC | ~metade das magias não tem dano/save/ataque: gasta o slot, narra, e **declara** que não automatizou. Save não-basic usa os multiplicadores do basic (aproximação honesta). Caster inimigo: 1 magia por combate, determinístico |
| **Itens** | grounding pelo inventário real, com quantidade; bomba com statblock do item | item sem dano/cura/efeito estruturado é **declarado**, não fingido. Só consumível gasta quantidade |
| **Companheiros** | roster persistido, stats congelados no recrutamento, turno em código, revide inimigo em round-robin | teto de party 4. **Aliado caster luta como marcial** — política de alvo própria é trabalho futuro. Efeitos ativos não cobrem aliado |
| **Ações de perícia** | Demoralize, Trip, Grapple, Feint, Shove, Escape (Athletics e Acrobatics), Create a Diversion, Hide | **exceção declarada** à doutrina "regras como dados" (essas ações têm zero rule elements). Não modela duração, nem imunidade temporária, nem requisito de posição, nem o dano do crítico de Trip |
| **Efeitos ativos** | `rules/active-effects.ts` + `GameState.effects`, com prazo lido do dado; reaplicar **repõe** a duração | expira em três limites (rodada, fim de combate, descanso). `hours`/`days` **não têm relógio** e caem no descanso. O registro cobre **só o jogador** |
| **Declaração do que NÃO é executado** | `rules/coverage.ts` → `adjudicationFor`; fonte única em `declareAdjudicated`; evento SSE `adjudicated` + linha no resumo | pelos **quatro** caminhos que invocam habilidade de ficha: `spend_actions`, `roll_check`, `cast_spell` e `use_item` |

### Onde a tabela acima está errada hoje

Achados do code-review do projeto inteiro de **2026-12-12**, todos verificados no
código. Cada um tem item no [ROADMAP](ROADMAP.md); enquanto o item não fecha, a
linha correspondente da tabela promete mais do que entrega.

| área | o que a tabela promete | o que o código faz | item |
|---|---|---|---|
| A rede | a `npm run sim` usa a sequência real do turno | chama `executeTool` direto, sem `dispatchToolCall`, sem reações inimigas nem o ramo de dying (que é cópia à mão de `resolveRoundEnd`) | W-12 |
| Dying | 0 HP → dying | `update_state` e Treat Wounds com falha crítica levam a 0 HP sem dying; cura não limpa dying/unconscious; **wounded nunca é removido** | W-13 |
| Descanso | cura inventada é rejeitada | com healer's toolkit, qualquer `hpDelta` positivo passa em combate, até em inimigo; **cura em aliado cura o jogador** | W-13 |
| Condições | modificadores do dado, empilhamento RAW | duas listas do jogador (estado e combatente): frightened aplicado fora do combatente **não pesa na rolagem**; toda condição com valor decrementa por rodada; remover `frightened` não remove `frightened 2`; indecidível some sem `skipped` | W-14 |
| Efeitos ativos | expira em três limites | `unlimited` nunca expira; unidade desconhecida vira `unlimited`; posturas coexistem | W-15 |
| Magias | slot real, heightening | heighten sem slot daquele nível passa; efeito benigno em aliado cai no conjurador | W-17 |
| Declaração | pelos quatro caminhos | o Strike do `roll_check` e a reação/free action do `spend_actions` não declaram; o `skipped` dos modificadores é descartado | W-18 |
| Contrato | o schema zod manda | `actions: 0` vira 1 calado; JSON quebrado vira `{}`; nível acima da tabela de benchmarks fica preso nela | W-19 |
| Brain | rejeição auditável | truncamento de corpo, de linhas e do bloco injetado acontece sem registro | W-21 |

## Regras como dados — o que a engine lê

O dataset (`data/pf2e/generated/`, gerado por `npm run data:pf2e`) é o import
**total** do core do `foundryvtt/pf2e`, com os rule elements verbatim e um
`manifest.json` que serve de prova de zero perda ([ADR-007](adr/0007-import-total-consumo-incremental.md)).

**Keys com leitor de verdade** — a constante é `CONSUMED_KEYS` em
`rules/coverage.ts`:

| key | leitor |
|---|---|
| `FlatModifier` (ficha) | `rules/actor-modifiers.ts` |
| `FlatModifier` (condições) | `rules/condition-modifiers.ts` |
| `Resistance` / `Weakness` / `Immunity` | `rules/actor-modifiers.ts` |
| `GrantItem` | `rules/granted.ts` — leitor à parte, fora de `CONSUMED_KEYS` |

**A ponte é `rules/roll-context.ts`** (estado do turno → vocabulário do dado);
`rules/predicate.ts` avalia com lógica de três valores; `rules/actor-modifiers.ts`
e `condition-modifiers.ts` aplicam. Duas invariantes mandam aqui
([ADR-008](adr/0008-rule-element-decidivel.md)):

- **Indecidível não aplica.** Predicado que o contexto não decide não vira bônus,
  e sai declarado em `skipped`.
- **Não-duplo-cômputo.** O Pathbuilder já exporta CA/saves/perícias *finais*; em
  seletor da ficha só entra `FlatModifier` **com** predicado.

A exceção é o **efeito ativo** ([ADR-009](adr/0009-efeito-ativo-com-prazo.md)):
por ser temporário, nunca está embutido no export, logo o incondicional dele
entra.

`rules/roll-options.ts` guarda a fronteira formal do vocabulário: o que a engine
sabe enumerar, o que ela **declara não modelar**, e o que ela cobre só até certa
profundidade.

## A ficha — o que o parser lê e o que descarta

`pathbuilder/parse.ts`. Campo mecânico ausente vira **erro de import**, não zero:
um export truncado já entrou com CA 0, e CA 0 faz todo ataque inimigo virar
crítico automático.

**Lê:** identidade, atributos, HP/CA/saves/percepção/Class DC, proficiências
simple e martial, as 16 perícias e os lores, feats (só o nome), specials
divididos em sentidos e features de classe, armas (ataque obrigatório, dado
validado), armadura, equipamento com quantidade, dinheiro, conjuração (slots por
rank, DC, ataque), pontos de foco, resistências (texto livre), idiomas.

**Descarta:** runas de arma e de armadura, material, `grade`, o flag
`Invested` do equipamento, `shieldBonus`, as proficiências unarmed/advanced/
unarmored/heavy/medium/light, o nível em que cada feat entrou, `pets`,
`familiars`, os pools de focus por tradição, fórmulas de crafting,
`specificProficiencies`.

**Assimetria a saber:** o Pathbuilder exporta resistência como texto livre e
**não exporta imunidade nem fraqueza** — essas só existem porque a engine as lê
do dataset.

## Superfície — API, SSE e UI

**Rotas** (`http/server.ts`, porta `PORT ?? 3001`):

| método | rota | o que faz |
|---|---|---|
| GET | `/health` | confere se o servidor de LLM está no ar e servindo o modelo esperado |
| POST | `/character/import` | parseia o Pathbuilder, **arquiva a campanha atual**, cria sessão |
| GET | `/campaign` | alimenta o card "Continue campaign" (personagem, meta, cauda da Timeline) |
| POST | `/campaign/continue` | restaura a sessão salva e marca `resumed` |
| POST | `/scene/turn` | **SSE** — o turno. Body `{ sessionId, text, refs }` |
| GET | `/palette/:sessionId` | o que a ficha nomeia, resolvido contra o dataset (a paleta `@`) |
| GET | `/brain/graph` · `/brain/journal` · `/brain/activity` | o Grimório |
| GET | `/brain/map` · `/brain/node/:stem` | funcionam, **nenhum cliente consome** |

**Eventos SSE:** `phase` (rules/narrative) · `state` · `check` · `adjudicated` ·
`delta` · `done` · `error`. O combate viaja dentro de `state`. O `adjudicated` é
a habilidade que a engine reconhece e não executa — some do log quando o que foi
citado é mecanizado.

**Rota nova precisa entrar no proxy do Vite** (`packages/web/vite.config.ts`) —
fora dele o dev server devolve `index.html` com 200 e o cliente lê lista vazia,
sem sintoma.

**Telas:** import (com dropzone, colar JSON e o card de continuar campanha) ·
cena com HUD de combate, medalhões de rolagem e trilho lateral · ficha completa ·
**Grimório da Memória** (tecla `B`, rota por hash, quatro abas: grafo em canvas
force-directed sem biblioteca, diário, cronologia, atividade do escriba) ·
**paleta `@`** no composer, que fixa a referência da habilidade para o turno.

## Persistência

Tudo em markdown e JSON, editável à mão, sem banco e sem embeddings. O
diretório da campanha é `BRAIN_PATH ?? <repo>/brain`.

| arquivo | quando é escrito |
|---|---|
| `nodes/<Nome>.md` | a cada write pass aprovado — front-matter, `## Log` carimbado `S.T`, `## Connections` com wikilinks |
| `Journal.md` | **todo turno**, determinístico pela engine; o modelo pode acrescentar |
| `Timeline.md` | só via write pass, depois do gate de quase-duplicata |
| `Protagonist.md` | uma vez, no início da campanha; nunca sobrescrito |
| `map.json` · `meta.json` | índice e `{session, turn}`; `meta` bumpa todo turno |
| `save.json` | **após cada turno**, com personagem, estado e a cauda de mensagens |

**Import com campanha existente arquiva** em `brain-archive-<data>/` — nunca
apaga. Toda escrita é fail-safe: memória é acessório do jogo, não dependência.

**Gates do brain** (`packages/brain/src/commands.ts`) — o modelo propõe, a engine
decide: cap de comandos e de tamanho, nome válido e não off-grid, dedup fuzzy de
nó, **mention gate** (o nome tem de aparecer no texto do turno), tipo dentro da
lista, front-matter normalizado pela engine, e o gate de quase-duplicata da
Timeline por similaridade de Jaccard. **Rejeição é auditável** no feed de
atividade (âmbar na UI), nunca silenciosa — mas o feed é só em memória: reiniciar
o servidor apaga o histórico.

O **read pass não usa modelo**: casa nomes do turno contra o índice, com caps de
tamanho. Latência zero por turno.

`LORE.md` nunca entra no pacote do brain — o escriba só vê o que o jogador viu.

## Aferição

| ferramenta | o que responde | GPU |
|---|---|---|
| `npm test` | a unidade se comporta? Inclui as linhas `[T*]` de métrica | não |
| `npm run sim` | **a engine se contradiz?** Personagens de nível 20 gerados do dataset jogam um dia de aventura completo contra criaturas oficiais, com milhares de invariantes verificadas passo a passo. Sai com código 1 em qualquer violação | não |
| `scripts/smoke-bestiary.ts` | statblocks oficiais e nome do ataque no revide | não |
| `scripts/feat-audit/run-feat-tests.ts` | o GM (modelo + engine) resolve feats reais? 75 cenários, vereditos PASS/FAIL/SUSPECT/FLAKY | **sim** |
| `scripts/feat-audit/replay-judge.ts` | o **juiz** mudou de opinião, ou o jogo mudou? Re-julga transcripts gravados | não |
| `scripts/feat-audit/run-ally-scenarios.ts` | companheiros de ponta a ponta | **sim** |
| `scripts/run-bestiary-battery.ts` | bestiary, persistente, reações e casters | **sim** |
| `scripts/voice-bench/run-voice-bench.ts` | o teto de vozes, com braço de controle sem gate | **sim** |

**Regras de operação:**

- **A cada PR, rodar `npm run sim`.** Ela responde uma pergunta só — *a engine se
  contradiz?* — e **não substitui play-test**: cena, ritmo e voz continuam
  exigindo o jogador. Ao mexer no turno, a bateria e o `runRulesStage`
  **compartilham** `resolveRoundEnd`/`beginPlayerRound` de propósito: copiar a
  sequência faria a bateria medir uma ficção.
- **A `npm run sim` NÃO é reproduzível.** A seed escolhe personagens e
  inimigos; os dados são rolados com o `Math.random` da engine real, porque
  `combat.ts` não recebe RNG injetável. Consequência: uma violação encontrada
  por ela **não pode ser reproduzida** rodando de novo com a mesma seed. É a
  dívida mais cara da aferição hoje, e é o item
  [W-11](ROADMAP.md#w-11--a-bateria-de-simulação-não-é-reproduzível).
- **Ao mexer no JUIZ, rodar `replay-judge` antes de gastar GPU.**
- Baterias de GPU só começam com **OK explícito** do usuário.
- Servidor temporário de teste usa a porta **3101** e é derrubado ao final.
  Nunca deixar `dev:server` em background — colide com o `:3001` do usuário.
- A bateria feat-audit roda em **sandbox de brain**. Sem isso ela arquiva a
  campanha real do jogador a cada cenário — já aconteceu.

### As linhas `[T*]` — o registro

São as métricas que o `npm test` imprime. O prefixo `[T*]` é **exclusivo de
métrica** ([ADR-014](adr/0014-nomenclatura-e-execucao.md)); os valores de hoje
estão no bloco final.

| linha | mede | arquivo |
|---|---|---|
| `[T1]` | defesas de criatura que a engine não suporta | `rules/dataset-conformance.test.ts` |
| `[T2]` | statements do dataset decidíveis pelo vocabulário | idem |
| `[T3]` | predicados decididos × indecidíveis, com os maiores domínios cegos | idem |
| `[T5]` | rule elements alcançáveis; `FlatModifier` e defesas de ficha | idem |
| `[T6]` | effects com leitor e com prazo estruturado; efeitos concedíveis | idem |
| `[T7]` | colisões de nome e quanto a ficha resolve | `rules/sheet-lookup.test.ts` |
| `[T9]` | cobertura de ficha: MECANIZADO / DECLARADO / CEGO | `rules/coverage.test.ts` |

**`[T4]` e `[T8]` estão retirados** — a sequência tem buracos históricos, e
reaproveitar um número faria um relatório antigo mentir.

**O invariante do `[T9]` é piso absoluto, não teto proporcional**
(`MECHANIZED_FLOOR` e `KNOWN_FLOOR`, exportados de `rules/coverage.ts`). A razão
está no [HISTORICO](HISTORICO.md#fase-276--grantitem--ações-de-perícia-com-consequência--2026-08-1622--prs-20-22-24): proporção não sobrevive a mudança de escopo — quando o
leitor de `GrantItem` fez a auditoria enxergar documentos que a ficha sempre
teve, o mecanizado subiu e a *proporção* de cego subiu junto, porque o
denominador cresceu. O teto proporcional acusou uma regressão que não existia.

Os pisos só podem **subir**, e no mesmo commit que causou a melhora: piso frouxo
não mede nada.

## Modelo e ambiente

`llama-server` no WSL com **`gemma-4-12b-it` Q4** + draft MTP, `-c 65536`, KV
`q8_0`, `--jinja`, `--reasoning off`, bind `127.0.0.1:1234`. Sobe e desce com
`gemma-up` / `gemma-down`.

- **`--jinja` é obrigatório.** Sem ele não há tool calling, e o estágio de regras
  inteiro morre.
- **`127.0.0.1`, nunca `localhost`** — o bind é IPv4-only e no WSL2 `localhost`
  resolve `::1` primeiro.
- llama.cpp **ignora** o campo `model` do request: serve o GGUF carregado.
  `GM_MODEL` só alimenta o `/health`.
- **Não há JIT load.** Servidor fora do ar = jogo fora do ar, sem fallback.

### Variáveis de ambiente

`packages/server/src/env.ts` só carrega o `.env` da raiz; não lê variável alguma.

| variável | default | efeito |
|---|---|---|
| `PORT` | `3001` | porta do backend |
| `LLM_BASE_URL` | `http://127.0.0.1:1234/v1` | servidor de LLM |
| `LMSTUDIO_BASE_URL` | — | alias legado, só se `LLM_BASE_URL` faltar |
| `GM_MODEL` | `gemma-4-12b-it` | modelo dos dois estágios; alimenta o `/health` |
| `RULES_MODEL` · `NARRATIVE_MODEL` | `GM_MODEL` | modo dois-modelos (exige 2º servidor) |
| `BRAIN_PATH` | `<repo>/brain` | diretório da campanha; é o sandbox das baterias |
| `BRAIN_DISABLED` | — | `=1` desliga o brain inteiro |
| `WORLD_PATH` · `LORE_PATH` | `<repo>/WORLD.md`, `LORE.md` | cenário visível e segredos só-GM |
| `BACKEND_URL` | `http://127.0.0.1:3001` | alvo do proxy do Vite |
| `PF2E_GIT_REPO` · `PF2E_GIT_REF` | `foundryvtt/pf2e`, `7.8.0` | fonte do dataset |
| `PF2E_SYSTEM_PATH` | instalação do Foundry | para `data:pf2e -- --from-local` |

> **Vão conhecido:** o `.env.example` documenta 4 destas 13. É a questão **Q-K**
> em [`QUESTOES-ABERTAS.md`](QUESTOES-ABERTAS.md).

**Gitignorados** (nunca commitar): `.env`, `LORE.md`, `WORLD.md`,
`data/pf2e/generated/`, `/brain/`, `/brain-archive-*/`, `/scene-images/`, e os
relatórios/transcripts das baterias.

## Tetos conhecidos

As paredes do modelo local. Construir *na direção* delas, não esbarrar sem
querer:

- **Muitas vozes simultâneas** — mitigado pelo gate "uma voz por vez"
  ([ADR-004](adr/0004-companheiros-uma-voz-por-vez.md)), não eliminado.
- **Coerência narrativa de altíssimo alcance** — mitigada pelo Brain; o RAG
  ([ADR-005](adr/0005-rag-sobre-o-brain.md)) segue **proposto**, nunca
  implementado.
- **Esquemas improvisados de muitos passos** — o modelo se perde; ancore em
  estruturas de código sempre que possível.
- **O teto de cobertura de regra está na FONTE, não no código**
  ([ADR-012](adr/0012-o-teto-esta-na-fonte.md)): metade dos feats do PF2e é
  prosa pura em qualquer fonte. Não existe dataset melhor para importar — a
  pergunta já foi medida e respondida.

---

## Medições

<!-- STATUS:BEGIN — gerado por `npm run status --write`; não editar à mão -->

**Medido em 2026-08-22, no commit `373bf5c`.**

### Suíte

| suíte | testes |
|---|---|
| `packages/server` | 757 |
| `packages/brain` | 31 |
| **total** | **788** |

É **piso, não meta**: todo comportamento mecânico novo nasce com teste.

### Pisos do `[T9]` (o invariante de cobertura de ficha)

| piso | valor | significa |
|---|---|---|
| `MECHANIZED_FLOOR` | 350 | entradas que a engine APLICA — se cair, houve regressão de mecânica |
| `KNOWN_FLOOR` | 535 | aplicadas + declaradas — se cair, a engine passou a IGNORAR em silêncio |

São absolutos, não proporcionais, e só podem subir. Vêm de
`rules/coverage.ts`; o `docs-lint` fica vermelho se esta tabela divergir do código.

### Linhas de métrica do `npm test`

```
[T1] defesas não suportadas — 1191 criaturas afetadas; top: cold-iron:490 area-damage:282 critical-hits:122 silver:68 axe-vulnerability:59 orichalcum:45 mythic:37 protean-anatomy:25
[T2] statements: 14312 | decidíveis 8977 (63%) | declarados 3170 | cauda não enumerada 2165 em 1326 prefixos
[T3] predicados: 7948 | decididos 5379 (68%) | indecidíveis 2569 → spellcasting(544) parent(275) item:tag(218) origin(162) target:mark(141) inflicts(125)
[T5] defesas de ficha: 260 | resolvíveis 44 | declaradas 216
[T5] FlatModifier de ficha: 781 | aplicável nesta cena 18 | não se aplica (predicado falso) 610 | INDECIDÍVEL 90 | presumido na ficha 60 | valor não resolvido 3
[T5] rule elements: 16671 em 38 keys | keys com leitor 4/38 | REs ALCANÇÁVEIS 3548 (21%) | maiores sem leitor: ItemAlteration(1714) GrantItem(1510) ActiveEffectLike(1461) RollOption(1334) ChoiceSet(1245) Note(677)
[T6] efeitos CONCEDÍVEIS: 567 | selfEffect 242 | stance 7 | magia benigna 318 | magia hostil barrada 63
[T6] effects: 2815 docs | com rule element 2674 | REs 5924, com leitor 2491 (42%) | com PRAZO estruturado 2034
[T7] colisões de nome: 309 | a FICHA decide 172 (56%) | ambíguas mesmo com ficha 131 | fora da ficha 6
[T9] cobertura de ficha: 60 fichas geradas, 1488 entradas | MECANIZADO 350 (23.5%) | DECLARADO 185 (12.4%) | CEGO 953 (64.0%)
[T9] docs de ficha com leitor: feats 929/7039 | classes 0/27 | heritages 113/321 | ancestries 0/50 | backgrounds 21/484
[T9] motivos do CEGO: 475× plain prose: the engine charges the cost (…) but nothing a | 386× has mechanics in the data that no reader opens (…) | 92× plain prose: no machine-readable mechanics, here or in any
```

### Bateria de simulação (`npm run sim`, sem GPU)

- **violações de invariante: 0**
- `COBERTURA das fichas: MECANIZADO 22.6% · DECLARADO 14.5% · CEGO 62.9%`

> O VOLUME de uma rodada (turnos, rolagens, verificações) **varia**: a seed
> escolhe personagens e inimigos, mas os dados são rolados com o `Math.random`
> da engine real. Rode `npm run sim` para ver os números da sua rodada.

### Gate da bateria feat-audit (GPU — lido do relatório, não rodado)

Rodada de **2026-08-17** · `scripts/feat-audit/report-2026-08-17.md`

- 75 cenários | PASS 69 · FAIL 1 · SUSPECT 1 · FLAKY 4
- Cobertura de asserção de uso: 39/75

> Cenário **sem asserção** é ponto cego declarado: passar ali significa
> apenas que nada quebrou. E nenhum destes números é comparável com os
> gates anteriores a 2026-07-26 — ver [HISTORICO.md](HISTORICO.md).

<!-- STATUS:END -->
