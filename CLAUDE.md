# CLAUDE.md — guia do projeto para agentes

RPG solo de Pathfinder 2e, web, 100% local (llama.cpp, custo zero de API).
Monorepo npm workspaces: `packages/shared` (tipos zod), `packages/brain` (grafo
de memória em markdown), `packages/server` (Express + agente GM),
`packages/web` (React/Vite, SSE).

## Onde está o quê

| pergunta | arquivo |
|---|---|
| o que o sistema **faz hoje**, e os números medidos | [`docs/ESTADO.md`](docs/ESTADO.md) |
| **por que** foi decidido assim | [`docs/adr/`](docs/adr/README.md) |
| o que **falta** | [`docs/ROADMAP.md`](docs/ROADMAP.md) |
| o que ainda **não foi decidido** | [`docs/QUESTOES-ABERTAS.md`](docs/QUESTOES-ABERTAS.md) — decidido no [Notion](https://app.notion.com/p/3caca21f3d82814ab24bfac64550bc19) |
| o que já foi **entregue**, e quando | [`docs/HISTORICO.md`](docs/HISTORICO.md) |

**Antes de qualquer mudança de arquitetura, ou ao pegar trabalho do roadmap, leia
os ADRs.** Se uma tarefa contradisser uma decisão registrada, **PARE e sinalize**.

**Número medido não se escreve em prosa** ([ADR-013](docs/adr/0013-documentacao-por-tempo-verbal.md)):
ele vive no bloco gerado do `ESTADO.md`, e `npm run status -- --write` o
atualiza. Um teste (`docs-lint`) fica vermelho se alguém repetir um número
volátil em documento de prosa — inclusive aqui.

**Três ferramentas, uma verdade.** O repositório é a fonte; Notion e Vibe Kanban
são pontas, nunca cópias — cada coisa vive num sistema por vez, e mudar de
sistema é transição de estado, não duplicação:

| onde | o quê |
|---|---|
| **Notion** | as questões em aberto, enquanto não são decididas |
| **git** (`docs/`) | ADRs, ESTADO, ROADMAP, HISTORICO — a verdade |
| **Vibe Kanban** | execução dos itens `W-NN` por agente |

Fluxo: questão decidida no Notion → ADR no repo → item `W-NN` no roadmap →
card no Kanban → PR → `HISTORICO.md`.

## Doutrinas do projeto (não negociáveis)

### 1. Engine garante, prompt reforça

Com modelo local 12B, toda regra que importa ganha enforcement em código
(`gm/combat.ts` + guards em `gm/agent.ts`). Prompt é mitigação, nunca garantia.
Tools validam entrada — **jamais aceitar default silencioso** (o bug clássico:
`dc ?? 0` fabricava crits).

O contrato de argumentos tem **fonte única** em `gm/tool-schemas.ts` (zod manda;
o JSON Schema mandado ao modelo é derivado dele) — ver
[ADR-006](docs/adr/0006-enforcement-client-side-nao-gbnf.md) para por que o
enforcement é client-side e não GBNF. Vale também para o backend: samplers vão
fixados em código (`SAMPLERS`), não herdados dos defaults de quem serve o modelo.

**`validateToolArgs` roda no dispatch, dentro de `dispatchToolCall`.** Por três
semanas ela existia, era testada e **nunca era chamada** — e nenhum teste podia
pegar isso, porque o laço de tool calls só roda com o llama-server no ar
([ADR-012](docs/adr/0012-o-teto-esta-na-fonte.md)). Regra que ficou:
**comportamento atrás de dependência externa precisa de unidade testável sem ela.**

### 2. Classificar antes de corrigir

Toda falha do GM é diagnosticada como **[MODELO] × [CÓDIGO] × [FALTA DE
DEFINIÇÃO]** antes do fix. Fix de prompt que reincide é promovido a código
(escada de escalação).

### 3. Regras como DADOS

O dataset Foundry (`data/pf2e/generated/`, gerado por `npm run data:pf2e`) é o
import TOTAL do core ([ADR-007](docs/adr/0007-import-total-consumo-incremental.md)),
com `system.rules` **verbatim**, taxonomia nativa de feats, grafo de uuids e
`manifest.json` como prova de zero perda. A engine lê o dado, não confia no
modelo interpretar prosa — e **cada consumo novo de rule element nasce como
tarefa própria com teste**.

**A ponte é `rules/roll-context.ts`** (estado do turno → vocabulário do dado);
`rules/predicate.ts` avalia; `rules/actor-modifiers.ts` e `condition-modifiers.ts`
aplicam. Duas invariantes do
[ADR-008](docs/adr/0008-rule-element-decidivel.md) mandam aqui:

- **Indecidível não aplica** — predicado que o contexto não decide não vira
  bônus, e sai declarado em `skipped`.
- **Não-duplo-cômputo** — o Pathbuilder já exporta CA/saves/perícias finais; em
  seletor da ficha só entra `FlatModifier` COM predicado.

A exceção é o **efeito ativo**
([ADR-009](docs/adr/0009-efeito-ativo-com-prazo.md)): temporário, logo nunca
embutido no export, logo o incondicional dele entra. Efeito só existe se o dado
o conhece E a ficha o autoriza, e **expira em código** — efeito que não expira é
bônus permanente inventado.

**Exceção declarada:** `rules/skill-actions.ts`. As ações de perícia mais usadas
do jogo têm **zero** rule elements; onde a fonte não tem mecânica, código
honesto vale mais que prosa ignorada. O que torna a tabela aceitável é o teste
de conformidade — cada entrada só passa se a condição aparecer no texto oficial
daquele grau.

### 4. Estado nunca mente

O narrador recebe os resultados mecânicos numerados como última mensagem e é
proibido de inventar ou inverter; **o que não está nas linhas não aconteceu**.
Cura, dano e itens sem fonte na ficha são rejeitados pela engine.

**Vale também para o que a engine NÃO faz**
([ADR-012](docs/adr/0012-o-teto-esta-na-fonte.md)): habilidade da ficha que ela
reconhece mas não executa é **DECLARADA** — linha própria no resumo e evento
`adjudicated` ao jogador (`rules/coverage.ts` → `adjudicationFor`), pelos
**quatro** caminhos que invocam habilidade de ficha: `spend_actions`,
`roll_check`, `cast_spell` e `use_item`. Fonte única em `declareAdjudicated` — a
declaração nasceu só no `spend_actions` e ficou lá um PR inteiro valendo para um
caminho de quatro.

**O alvo do projeto não é automatizar tudo — é ser impecável em saber o que
sabe.** A linha `[T9]` mede isso a cada `npm test`, com **piso absoluto**
(`MECHANIZED_FLOOR`/`KNOWN_FLOOR`, exportados de `rules/coverage.ts`). Proporção
não sobrevive a mudança de escopo; contagem absoluta sobrevive.

## Como trabalhamos

### Modelo e Effort por tipo de trabalho

Aplique com `claude --model <m> --effort <e>` ao abrir a sessão, ou `/model` em
sessão. Item de roadmap que foge do default declara o seu no cabeçalho
([ADR-014](docs/adr/0014-nomenclatura-e-execucao.md)).

| tipo de trabalho | Modelo | Effort | GPU |
|---|---|---|---|
| Censo/medição que **propõe** trabalho novo | opus | xhigh | não |
| Decisão de arquitetura / redigir ADR | opus | xhigh | não |
| Regra de PF2e nova (`rules/`, `combat.ts`, `agent.ts`) | opus | high | não |
| Investigação de bug com causa desconhecida | opus | high | não |
| Bateria feat-audit / voice-bench / bestiary | opus | high | **sim — só com OK explícito** |
| Conserto localizado com teste que já falha | sonnet | medium | não |
| UI/UX, texto, formatação | sonnet | medium | não |
| Atualizar `ESTADO.md` / `ROADMAP.md` | sonnet | medium | não |

### Nomenclatura

- **`ADR-NNN`** — decisões, um arquivo por decisão em `docs/adr/`. Número nunca
  reutilizado.
- **`W-NN`** — item de trabalho futuro. **Um item = uma branch = um PR.**
  Concluído sai do roadmap e entra no histórico.
- **`[T*]`** — linhas de métrica do `npm test`, exclusivo disso. Registro em
  `ESTADO.md`; `[T4]` e `[T8]` estão retirados.
- **"Fase"** — aposentada. Só existe no passado, no `HISTORICO.md`.

### Regras de trabalho

- **Uma tarefa por vez.** Nada de frentes paralelas.
- **A cada PR:** `npm test`, `npm run sim`, e `npm run status -- --write` se
  algum número medido mudou.
- Todo comportamento mecânico novo **nasce com teste** e, quando couber, estende
  a bateria feat-audit.
- **`npm run sim` responde UMA pergunta** — *a engine se contradiz?* — e **não
  substitui play-test**: cena, ritmo e voz continuam exigindo o jogador. Ao mexer
  no turno, a bateria e o `runRulesStage` **compartilham**
  `resolveRoundEnd`/`beginPlayerRound` de propósito: copiar a sequência faria a
  bateria medir uma ficção.
- **Ao mexer no JUIZ da bateria**, rode `replay-judge.ts` antes de gastar GPU —
  ele separa "o juiz mudou de opinião" de "o jogo mudou".
- **Proposta de trabalho novo nasce de censo com métrica no `npm test`**, não de
  cronograma. Foi assim que as entregas que deram certo nasceram, e é por não ser
  assim que os planos escritos no abstrato precisaram ser reescritos.

## Fluxos e restrições

- **Nunca** deixar `dev:server` rodando em background (colide com o `:3001` do
  usuário). Servidores temporários de teste usam a porta **3101** e são
  derrubados ao final.
- `.env`, `LORE.md`, `WORLD.md`, `data/pf2e/generated/`, `/brain/`,
  `/brain-archive-*/` e `/scene-images/` são **gitignorados** — nunca commitá-los.
- **Não mergear na `main` sem aprovação explícita** do usuário (ele play-testa
  antes).
- **Baterias longas de GPU só iniciam com OK explícito.**
- Idioma: jogo, UI, prompts e brain em **inglês**; conversa, comentários, ADRs e
  commits em **português**. String nova: pergunte quem é a audiência.

## Modelo (llama.cpp)

`llama-server` no WSL com `gemma-4-12b-it` Q4 + draft MTP, `-c 65536`, KV `q8_0`,
`--jinja` (**sem isso não há tool calling — o rules stage inteiro morre**),
`--reasoning off`, bind `127.0.0.1:1234`. Sobe/desce com `gemma-up`/`gemma-down`.

`LLM_BASE_URL` usa **`127.0.0.1`, nunca `localhost`** (bind IPv4-only; no WSL2
`localhost` cai em `::1`). llama.cpp **ignora** o campo `model` do request;
`GM_MODEL` só alimenta o `/health`. **Não tem JIT load:** servidor fora do ar =
jogo fora do ar, sem fallback.

## Comandos

```bash
gemma-up / gemma-down    # sobe/derruba o llama-server (porta 1234)
npm test                 # unit tests (vitest, packages/server + packages/brain)
npm run sim              # BATERIA DE SIMULAÇÃO — rodar a cada PR (sem GPU, ~1s)
npm run status           # imprime os números medidos
npm run status -- --write # …e os grava no bloco do docs/ESTADO.md
npm run build            # tsc + vite em todos os workspaces
npm run data:pf2e        # (re)gera o dataset de regras do foundryvtt/pf2e
# Auditoria de feats (suite de regressão do GM — usa GPU/llama.cpp):
cd packages/server
npx tsx scripts/feat-audit/classify-feats.ts     # classifica os feats
npx tsx scripts/feat-audit/select-battery.ts     # regenera battery.json (sobrescreve!)
npx tsx scripts/feat-audit/run-feat-tests.ts     # roda a bateria (--side/--archetype/--feat/--fresh)
npx tsx scripts/feat-audit/replay-judge.ts       # re-julga transcripts (zero GPU)
```

## Arquitetura do turno, em uma tela

`runTurn` = **dois estágios com o MESMO modelo residente**, em contextos
separados:

1. **Rules** (`runRulesStage`) — tool loop (12 tools: `roll_check`, `cast_spell`,
   `rest`, `start_combat`, `end_combat`, `end_turn`, `spend_actions`, `use_item`,
   `update_state`, `manage_companion`, `lookup_rule`, `get_character`) → resumo
   mecânico determinístico.
2. **Narrative** (`runNarrativeStage`) — narra o resumo (streaming), temperatura
   menor em combate, **sem tools**.

A fronteira entre os dois é sagrada
([ADR-000](docs/adr/0000-restricoes-inegociaveis.md)).

**Em combate: 1 mensagem do jogador = 1 turno completo** (3 ações; a engine
cobra custos, aplica dano, resolve o revide inimigo em código, roda
dying/recovery).

SSE: `delta` · `check` · `state` · `phase` · `adjudicated` · `done` · `error`.

**Companheiro é engine** ([ADR-004](docs/adr/0004-companheiros-uma-voz-por-vez.md)):
o modelo só recruta e dubla a fala, que passa pelo gate `gm/voice-gate.ts` —
**no máximo uma persona por turno**. Sem o gate as vozes não borram, elas
**somem**.

**Brain:** pós-`done`, um write pass coalescido deixa o modelo gravar o turno
como grafo markdown em `brain/`. Gates em `packages/brain/src/commands.ts`
rejeitam lixo, e **rejeição é auditável** no feed de atividade, nunca silenciosa.
Tecla `B` abre o Grimório.

> O detalhe de cada mecânica — e a **fronteira declarada** de cada uma, que é o
> que mais importa saber antes de mexer — está em
> [`docs/ESTADO.md`](docs/ESTADO.md).
