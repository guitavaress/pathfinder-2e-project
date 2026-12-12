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
| o que ainda **não foi decidido** | [`docs/QUESTOES-ABERTAS.md`](docs/QUESTOES-ABERTAS.md) — decidido em sessão de grill |
| o que já foi **entregue**, e quando | [`docs/HISTORICO.md`](docs/HISTORICO.md) |

**O que é "pronto"** ([ADR-015](docs/adr/0015-pronto-e-uma-campanha-sem-estado-mentindo.md)):
uma campanha do nível 1 ao 5, jogada pelo dono, **sem estado mentindo no
núcleo** — HP, dying, wounded, condições, slots, efeitos. Por isso o roadmap põe
o núcleo na frente e congela a cobertura nova de regra até ele ter invariantes
na `npm run sim`.

**Antes de qualquer mudança de arquitetura, ou ao pegar trabalho do roadmap, leia
os ADRs.** Se uma tarefa contradisser uma decisão registrada, **PARE e sinalize**
— inclusive quando a contradição for de uma recomendação sua. Um ADR superado
pelo código ganha uma seção "Emendado em <data>", não é reescrito.

**Número medido não se escreve em prosa** ([ADR-013](docs/adr/0013-documentacao-por-tempo-verbal.md)):
ele vive no bloco gerado do `ESTADO.md`, e `npm run status -- --write` o
atualiza. Um teste (`docs-lint`) fica vermelho se alguém repetir um número
volátil em documento de prosa — inclusive aqui.

**Uma ferramenta: o repositório.** Notion e Vibe Kanban foram largados em
2026-12-12 — com uma pessoa e uma tarefa por vez, eram cópia, e cópia deriva.
Fluxo: questão em `QUESTOES-ABERTAS.md` → decidida em sessão de grill → ADR no
repo → item `W-NN` no roadmap → worker no Orca → PR → `HISTORICO.md`.

**Workers são disparados pelo Orca** (`orca-ide`, skill `orchestration`), não
pelo sub-agente embutido: é no Orca que o dono acompanha worktrees, terminais e
heartbeats. Consulta curta só de leitura fica inline.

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
Cura, dano e itens sem fonte na ficha devem ser rejeitados pela engine — **e
hoje não são todos**: o `update_state` ainda deixa o modelo escolher HP (W-13).
A lista do que o código descumpre está em "Onde a tabela acima está errada
hoje", no `ESTADO.md`: leia antes de confiar numa doutrina como fato.

**Vale também para o que a engine NÃO faz**
([ADR-012](docs/adr/0012-o-teto-esta-na-fonte.md)): habilidade da ficha que ela
reconhece mas não executa é **DECLARADA** — linha própria no resumo e evento
`adjudicated` ao jogador (`rules/coverage.ts` → `adjudicationFor`), pelos
**quatro** caminhos que invocam habilidade de ficha: `spend_actions`,
`roll_check`, `cast_spell` e `use_item`. Fonte única em `declareAdjudicated` — a
declaração nasceu só no `spend_actions` e ficou lá um PR inteiro valendo para um
caminho de quatro — e o code-review de 2026-12-12 achou que ainda falha no Strike
do `roll_check` e na reação/free action do `spend_actions` (W-18).

**Saber o que sabe é restrição, não alvo** — o alvo é o do ADR-015. A linha
`[T9]` garante que a engine não fique mais silenciosa a cada `npm test`, com
**piso absoluto** (`MECHANIZED_FLOOR`/`KNOWN_FLOOR`, exportados de
`rules/coverage.ts`). Proporção não sobrevive a mudança de escopo; contagem
absoluta sobrevive. Cuidado ao ler o `[T9]`: ele é auditoria estática e **não**
mede o que o jogador vê — conta como DECLARADO o `skipped` que o runtime ainda
descarta (W-18), e como CEGO a prosa que o runtime declara quando citada.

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

Esta seção é a fonte (o [ADR-014](docs/adr/0014-nomenclatura-e-execucao.md) foi
fundido aqui e guarda só o porquê).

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
  no turno, a bateria e o `runRulesStage` **devem compartilhar** a sequência
  inteira: copiar faria a bateria medir uma ficção. **Hoje compartilham só
  `resolveRoundEnd`/`beginPlayerRound`** — a sim pula `dispatchToolCall`, as
  reações inimigas e o ramo de dying, que é cópia à mão. Isso é o W-12, e é o
  primeiro item do roadmap.
- **Ao mexer no JUIZ da bateria**, rode `replay-judge.ts` antes de gastar GPU —
  ele separa "o juiz mudou de opinião" de "o jogo mudou".
- **Proposta de trabalho novo nasce de censo ou de play-test**, não de
  cronograma. Censo: um número que mediu o buraco. Play-test: um achado do dono
  jogando, com transcript ou save que reproduza — ritmo, voz e memória nunca
  viram métrica de teste, e excluí-los por construção foi como o projeto passou
  meses medindo cobertura com bugs de estado no núcleo.
- **Nenhum aparelho de processo novo** (métrica, lint, ferramenta, sistema)
  até o núcleo do ADR-015 ter invariantes. O processo já pesa mais que o produto.

## Fluxos e restrições

- **Nunca** deixar `dev:server` rodando em background (colide com o `:3001` do
  usuário). Servidores temporários de teste usam a porta **3101** e são
  derrubados ao final.
- `.env`, `LORE.md`, `WORLD.md`, `data/pf2e/generated/`, `/brain/`,
  `/brain-archive-*/` e `/scene-images/` são **gitignorados** — nunca commitá-los.
- **Não mergear na `main` sem aprovação explícita** do usuário (ele play-testa
  antes).
- **Baterias longas de GPU só iniciam com OK explícito.**
- Idioma ([ADR-017](docs/adr/0017-idioma.md)): jogo, UI (inclusive o Grimório),
  prompts e brain em **inglês**; conversa, comentários, ADRs e commits em
  **português**. Comentário antigo em inglês só muda quando o trecho é tocado.
  String nova: pergunte quem é a audiência.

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
