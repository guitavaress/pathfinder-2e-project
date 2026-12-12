# Roadmap — o que falta

> **Este arquivo só tem futuro.** O que já foi entregue está em
> [`HISTORICO.md`](HISTORICO.md); o que existe hoje está em
> [`ESTADO.md`](ESTADO.md); o porquê de cada decisão está em
> [`adr/`](adr/README.md).
>
> **Leia os ADRs antes de executar qualquer item.** Se uma tarefa daqui parecer
> contradizer uma decisão registrada, **pare e sinalize** em vez de seguir.

## Como este arquivo funciona

- A unidade é o **item `W-NN`** (seção "Nomenclatura" do `CLAUDE.md`): plano,
  sequencial, sem decimais. **Um item = uma branch = um PR.**
- **A ordem vem do [ADR-015](adr/0015-pronto-e-uma-campanha-sem-estado-mentindo.md):**
  "pronto" é uma campanha do nível 1 ao 5 sem estado mentindo. Por isso o
  **núcleo** (HP, dying, wounded, condições, slots, efeitos) vem primeiro, **na
  ordem da tabela**, e a cobertura nova de regra fica **congelada** até ele ter
  invariantes.
- Item concluído **sai daqui** e vira uma seção do `HISTORICO.md`. O número não
  é reutilizado.
- Cada item declara **Modelo · Effort · GPU · tamanho** no cabeçalho. A tabela de
  defaults está no `CLAUDE.md`.

**Regras que valem para todos:**

1. **A Régua é lei** ([ADR-002](adr/0002-mecanica-em-codigo-voz-no-llm.md)):
   mecânica em código, voz no LLM. PR que mova estado para o modelo é rejeitado
   por princípio.
2. **Leia o código real primeiro.** Os caminhos dos itens W-12 a W-26 foram
   conferidos contra o código em 2026-12-12 (code-review do projeto inteiro); os
   congelados, em 2026-08-22. Confirme assinaturas antes de mexer.
3. **Todo conserto do núcleo nasce com uma invariante na `npm run sim`**, além
   do teste unitário. A invariante entra no W-12 marcada como **violação
   conhecida** (com o item que a conserta); o item que a conserta tira a marca.
4. **A cada PR:** `npm test`, `npm run sim` e `npm run status -- --write`.
5. Uma coisa por vez. Nada de frentes paralelas.

## A fila — o núcleo, nesta ordem

| item | o quê | tamanho | modelo · effort | GPU |
|---|---|---|---|---|
| [W-12](#w-12--a-sim-mede-o-turno-de-verdade) | A sim mede o turno de verdade | médio | opus · high | não |
| [W-13](#w-13--o-hp-do-jogador-tem-dono) | O HP do jogador tem dono (e o modelo não escolhe o número) | médio | opus · high | não |
| [W-14](#w-14--as-condições-têm-dono) | As condições têm dono | médio | opus · high | não |
| [W-15](#w-15--efeito-ativo-tem-fim) | Efeito ativo tem fim | pequeno | opus · high | não |
| [W-16](#w-16--o-relógio-de-jogo) | O relógio de jogo | médio | opus · high | não |
| [W-17](#w-17--magia-slot-real-e-alvo-certo) | Magia: slot real e alvo certo | pequeno | opus · high | não |
| [W-18](#w-18--declaração-pelos-quatro-caminhos-e-o-skipped-ao-jogador) | Declaração pelos quatro caminhos, e o `skipped` ao jogador | médio | opus · high | não |
| [W-19](#w-19--o-contrato-tem-um-dono-só) | O contrato tem um dono só | pequeno | sonnet · medium | não |
| [W-20](#w-20--uma-fórmula-de-dado-só) | Uma fórmula de dado só | pequeno | sonnet · medium | não |
| [W-21](#w-21--o-corte-do-brain-é-auditável) | O corte do brain é auditável | pequeno | sonnet · medium | não |
| [W-22](#w-22--duplicações) | Duplicações | pequeno | sonnet · medium | não |

## Depois do núcleo — decididos, em qualquer ordem

| item | o quê | tamanho | modelo · effort | GPU |
|---|---|---|---|---|
| [W-23](#w-23--o-grimório-em-inglês) | O Grimório em inglês | pequeno | sonnet · medium | não |
| [W-24](#w-24--o-envexample-completo) | O `.env.example` completo | trivial | sonnet · medium | não |
| [W-25](#w-25--as-reações-do-jogador-viram-exceção-declarada) | As reações do jogador viram exceção declarada | pequeno | opus · high | não |
| [W-26](#w-26--reações-posicionais-declaradas-e-o-fim-do-fase-3) | Reações posicionais declaradas, e o fim do "(Fase 3)" | pequeno | sonnet · medium | não |

## Congelados até o núcleo ter invariantes

Cobertura nova de regra e aparelho de medição. Não começam antes do W-22
([ADR-015](adr/0015-pronto-e-uma-campanha-sem-estado-mentindo.md)).

| item | o quê | tamanho | modelo · effort | GPU |
|---|---|---|---|---|
| [W-01](#w-01--runas-de-propriedade-e-o-flag-invested-no-parser) | Runas de propriedade + flag `Invested` no parser | médio | opus · high | não |
| [W-27](#w-27--o-item-investido-faz-o-que-diz) | O item investido faz o que diz (depende do W-01) | pequeno | opus · high | não |
| [W-11](#w-11--a-bateria-de-simulação-não-é-reproduzível) | A bateria de simulação não é reproduzível | pequeno | opus · high | não |
| [W-02](#w-02--shield-block-hardness-no-importador) | `Shield Block`: hardness no importador | médio | opus · high | sim (verificação) |
| [W-03](#w-03--os-140-iconics-vazios) | Os 140 iconics vazios | pequeno | sonnet · medium | não |
| [W-04](#w-04--purging-toxins) | `Purging Toxins` — dano zero em silêncio | trivial | sonnet · medium | não |
| [W-05](#w-05--terceira-leva-de-ações-de-perícia) | Terceira leva de ações de perícia | pequeno | sonnet · medium | não |
| [W-06](#w-06--dano-correto-na-arma-deadly-e-fatal) | Dano correto na arma: `deadly` e `fatal` | médio | opus · high | não |
| [W-07](#w-07--a-bateria-volta-a-medir) | A bateria volta a medir efeitos ativos e a paleta `@` | grande | opus · high | **sim** |
| [W-08](#w-08--clever-gambit) | `Clever Gambit` | pequeno | opus · high | sim (verificação) |
| [W-09](#w-09--sandbox-de-brain-na-bateria-de-bestiary) | Sandbox de brain na bateria de bestiary | pequeno | opus · high | não |
| [W-10](#w-10--baterias-seccionadas-por-área-de-regra) | Baterias seccionadas por área de regra | grande | opus · high | **sim** |

---

### W-12 — A sim mede o turno de verdade

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio

**Medido (code-review de 2026-12-12):** a `npm run sim` é a rede de todos os
consertos abaixo, e hoje ela mede uma ficção:
- chama `executeTool` direto (`scripts/sim-battery.ts`), sem passar por
  `dispatchToolCall` — logo sem `validateToolArgs`;
- não roda as reações inimigas, o reset por turno, a expiração de fim de combate
  nem o ramo de dying de `runRulesStage`;
- esse ramo de dying (`gm/agent.ts`) é uma **cópia à mão** de `resolveRoundEnd`,
  exatamente o que o `CLAUDE.md` proíbe;
- aplica `frightened 2` e só confere se o nome da condição é oficial, não se ela
  pesou na rolagem; e o invariante de 0 HP exclui o jogador.

**Passos:**
1. Extrair de `runRulesStage` a sequência pós-tool (reações, reset, fim de
   combate, dying) para uma função compartilhada; o ramo de dying passa a usar
   `resolveRoundEnd`, sem cópia ([ADR-019](adr/0019-estado-com-dono.md)).
2. A sim chama `dispatchToolCall` e essa função compartilhada.
3. Invariantes novas: **jogador a 0 HP ⇒ dying > 0 ou morto**; **condição com
   valor aplicada pesa na próxima rolagem**; **slot existe para o nível
   conjurado**; **efeito ativo tem prazo finito**. As que falham hoje entram como
   violação conhecida, apontando o item que as conserta (W-13, W-14, W-15, W-17).

**Verificar:** a sim fica verde **com** a lista de violações conhecidas, e
vermelha se aparecer uma violação nova. Se uma violação não puder ser
reproduzida, puxe o W-11 para junto.

---

### W-13 — O HP do jogador tem dono

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio

**Medido:**
- `update_state` e Treat Wounds com falha crítica levam o jogador a 0 HP **sem**
  `enterDying`; o recovery check nunca roda. Nenhum caminho de cura limpa
  dying/unconscious. O HP é escrito em cerca de 12 lugares.
- **Wounded nunca é removido**: depois de 3 estabilizações, a próxima queda mata
  na hora.
- Com healer's toolkit, qualquer `hpDelta` positivo passa em combate (inclusive
  em inimigo); dano em inimigo sem Strike passa livre.
- **Cura em aliado cura o jogador** (`cast_spell`: alvo que não é inimigo cura o
  personagem).
- O prompt de regras manda curar o descanso e calcular dano de armadilha com
  `hpDelta`, e as mensagens `[ENGINE CHECK]` mandam "apply its effect with
  update_state" — a engine rejeita parte disso (questão Q-G).

**Passos:**
1. Um módulo dono do HP do jogador: dano, cura, entrada em dying, limpeza de
   dying/unconscious, remoção de wounded pela regra RAW. Todo caminho passa por
   ele ([ADR-019](adr/0019-estado-com-dono.md)).
2. `hpDelta` numérico sai do `update_state`; dano de hazard vira fórmula rolada
   pela engine; cura só com fonte e rolagem ([emenda do ADR-002](adr/0002-mecanica-em-codigo-voz-no-llm.md)).
3. Cura em aliado vai para o HP do aliado.
4. Prompt de regras e mensagens `[ENGINE CHECK]` corrigidos, com um teste que
   falha quando o texto que o modelo lê manda algo que um guard nomeado rejeita.

**Verificar:** a invariante "0 HP ⇒ dying" sai da lista de violações conhecidas.

---

### W-14 — As condições têm dono

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio

**Medido:**
- As condições do jogador moram em dois lugares: `state.conditions` e o
  combatente. `start_combat` cria o combatente com a lista vazia; em combate,
  `update_state` sem alvo grava só no estado — e a rolagem lê do combatente.
  Resultado: frightened 2 não penaliza a rolagem em combate.
- `tickEndOfRound` (`gm/combat.ts`) decrementa **toda** condição com valor
  (drained, doomed, clumsy, enfeebled); no RAW, só frightened diminui sozinho.
- `removeConditions: ["frightened"]` não remove `"frightened 2"` e responde
  sucesso; `update_state` empurra `frightened 2` ao lado de `frightened 1`.
- Indecidível em `rules/condition-modifiers.ts` é descartado sem `skipped`.

**Passos:**
1. Um dono das condições, com tipo estruturado (`{ name, value }`) em vez de
   string, e um só armazenamento ([ADR-019](adr/0019-estado-com-dono.md)).
2. Tick RAW: só o que a regra manda decrementar.
3. Remoção por nome, independente do valor; aplicar o mesmo nome substitui.
4. `condition-modifiers` ganha o canal `skipped`.

**Verificar:** a invariante "condição aplicada pesa na próxima rolagem" sai da
lista de violações conhecidas.

---

### W-15 — Efeito ativo tem fim

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** pequeno

**Medido:** `isExpired` nunca expira `unlimited`; unidade desconhecida vira
`unlimited`; duas posturas coexistem e sobrevivem ao combate e ao descanso.

**Passos ([emenda do ADR-009](adr/0009-efeito-ativo-com-prazo.md)):**
1. Postura: uma por vez (entrar em outra chama `removeEffect` na anterior) e fim
   no fim do combate.
2. Demais `unlimited`: saem no descanso, declarado.
3. Unidade desconhecida: não concede.
4. Apagar `advanceTurn` ([ADR-016](adr/0016-o-ritmo-do-turno.md)).

**Verificar:** a invariante "efeito ativo tem prazo finito" sai da lista.

---

### W-16 — O relógio de jogo

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio

**Passos ([ADR-018](adr/0018-relogio-de-jogo.md)):**
1. Relógio em minutos no `GameState`, opcional para o save antigo carregar.
2. Avança só por evento da engine: descanso, Treat Wounds, rodada de combate.
3. Imunidade do Treat Wounds e do Demoralize viram "até o relógio chegar em X";
   a do Demoralize em combate é "pelo resto do combate".
4. Efeitos em `hours`/`days` expiram pelo relógio.

**Verificar:** um segundo Treat Wounds antes de uma hora é **rejeitado pela
engine**, não só desaconselhado pelo prompt.

---

### W-17 — Magia: slot real e alvo certo

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** pequeno

**Medido:** o slot só é cobrado se a ficha tiver dado para aquele nível — um
clérigo de nível 1 conjurou Heal no nível 10 e curou como tal. E uma magia
benigna mirando um aliado põe o efeito no conjurador.

**Passos:**
1. Heighten exige slot daquele nível quando a ficha tem dado de slots (ficha
   antiga sem slots segue cobrando às cegas, declarado).
2. Efeito benigno em aliado é declarado, nunca aplicado ao conjurador
   ([emenda do ADR-009](adr/0009-efeito-ativo-com-prazo.md)).

**Verificar:** a invariante "slot existe para o nível conjurado" sai da lista.

---

### W-18 — Declaração pelos quatro caminhos, e o `skipped` ao jogador

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio

**Medido:** o ramo de Strike do `roll_check` e o de reação/free action do
`spend_actions` não chamam `declareAdjudicated` (Power Attack, Exacting Strike,
Shield Block saem sem evento). O teste dos "quatro caminhos"
(`gm/adjudication.test.ts`) conta ocorrências do nome no arquivo, não caminhos.
E o `skipped` dos modificadores é calculado e jogado fora em produção.

**Passos:**
1. Declarar nos dois caminhos que faltam.
2. Trocar o teste por um que **executa** cada caminho e conta eventos.
3. O `skipped` vira uma linha agregada no resultado da rolagem, pelo canal
   `adjudicated` ([emenda do ADR-008](adr/0008-rule-element-decidivel.md)).

---

### W-19 — O contrato tem um dono só

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno

**Medido:** o zod aceita `actions: 0` e `clampActionCost` o transforma em 1
calado; `input.damageType` não existe no schema (ramos mortos em `rollDamage`);
`KNOWN_PARAMS` duplica o `updateStateSchema` à mão; o schema aceita nível até 25
e `BENCHMARKS` acaba no 12; JSON quebrado vira `{}` em `parseToolArgs`;
`update_state {}` conta como "resolveu mecanicamente"; `manage_companion join`
não tem teto de nível.

**Passos:** o schema em `gm/tool-schemas.ts` manda em tudo isso — `actions` ≥ 1,
nível até onde a tabela vai, JSON quebrado é erro devolvido ao modelo,
`update_state` vazio não resolve nada, e **companheiro tem nível no máximo igual
ao do jogador** (questão Q16), com a mensagem dizendo por quê.

---

### W-20 — Uma fórmula de dado só

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno

**Medido:** `rollFormula` (`gm/agent.ts`) devolve 0 para `"5"` e lê
`"1d6+1d4"` como 1d6+1; `rollPersistentAmount` (`gm/combat.ts`) é um segundo
parser que discorda; o teste de conformidade aceita fórmula só-número como
válida.

**Passos:** um parser só, com teste de tabela cobrindo constante, soma de dados e
modificador negativo.

---

### W-21 — O corte do brain é auditável

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno

**Medido:** os gates do brain truncam o corpo e as linhas de Timeline/Journal
(`packages/brain/src/commands.ts`) sem registrar em `rejected`; o bloco injetado
no contexto é cortado em silêncio (`routing.ts`).

**Passos:** todo corte vira entrada auditável no feed de atividade. É o novo
gatilho do [ADR-005](adr/0005-rag-sobre-o-brain.md).

---

### W-22 — Duplicações

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno

Os smells do code-review, todos de julgamento: tipos de transporte espelhados à
mão em `packages/web` (o `@pf2e/shared` existe para isso) e `NODE_TYPES`
duplicado; quatro índices lazy quase iguais em `rules/dataset.ts`, com desempate
inconsistente e o limiar de nome curto repetido; o parse de `FlatModifier` em
dois arquivos; `hasShield` sombreado em `agent.ts`; `SAMPLERS` copiado no
voice-bench.

---

### W-23 — O Grimório em inglês

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno

Diário, cronologia, feed do escriba e estados vazios do grafo migram para
inglês ([ADR-017](adr/0017-idioma.md)).

---

### W-24 — O `.env.example` completo

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** trivial

Documentar todas as variáveis da tabela do [`ESTADO.md`](ESTADO.md), com
`BRAIN_PATH` e `BRAIN_DISABLED` explicadas (são o que impede uma bateria de
escrever na campanha). Sem teste de guarda: nenhum aparelho de processo novo até
o núcleo estar limpo.

---

### W-25 — As reações do jogador viram exceção declarada

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** pequeno

`PLAYER_STRIKE_REACTIONS` (`gm/combat.ts`) dá CA à mão, sem teste de
conformidade. **Primeiro** o `censor-de-regras` mede se o dado já tem essa
mecânica; se tiver, lê-se do dado. Se não, vira a segunda exceção declarada
([emenda do ADR-008](adr/0008-rule-element-decidivel.md)), com o mesmo tipo de
teste de `rules/skill-actions.ts`.

---

### W-26 — Reações posicionais declaradas, e o fim do "(Fase 3)"

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno

As reações com gatilho posicional ficam fora de escopo
([emenda do ADR-001](adr/0001-nao-migrar-para-foundry-vtt.md)). As citações a
"(Fase 3)" no código e nos relatórios viram essa declaração.

---

## Itens congelados

### W-01 — Runas de propriedade e o flag `Invested` no parser

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio

**Medido:** `pathbuilder/parse.ts` lê de `build.weapons` apenas
`display/name`, `attack`, `die`, `str`, `damageBonus`, `damageType` — e
**descarta `runes`, `pot`, `mat`, `grade`**. Em armadura, descarta `runes`,
`pot`, `res`. No equipamento, o índice 3 do array (`"Invested"`) é ignorado.
Resultado: flaming/corrosive são invisíveis, os Doubling Rings são no-op, e
nenhum item investido existe para a engine.

**Passos:**
1. `parse.ts`: ler `runes` (array de nomes) em arma e armadura; ler o índice 3
   do equipment como `invested: boolean`.
2. `shared/types.ts`: `WeaponSchema.runes: string[]`, `ArmorSchema.runes`,
   `EquipmentItemSchema.invested?: boolean` — **opcionais**, para save antigo
   seguir carregando (mesma regra do `focusPoints`).
3. Dano da runa entra como **parcela tipada própria** (`rules/damage.ts` já
   suporta), nunca somada ao dano base — senão fraqueza/resistência do alvo
   não pega a parcela certa.
4. Teste: export real com `+1 Striking Flaming Rapier` produz parcela de fogo
   separada; export sem runa não muda nada.

**Cuidado:** NÃO some bônus de potência ao `attack` — o Pathbuilder já o embute
(é a premissa do [ADR-008](adr/0008-rule-element-decidivel.md), e aqui ela vale).

**Destrava:** o W-27 — o `invested` que o item investido precisa para existir
como dado.

---

### W-02 — `Shield Block`: hardness no importador

**Modelo:** opus · **Effort:** high · **GPU:** sim, só para verificar · **Tamanho:** médio

**Medido:** é um dos vereditos FAIL da feat-audit. O gatilho a engine detecta; o
efeito não existe porque o importador **não guarda hardness/HP/BT dos 115
escudos** — `agent.ts` diz textualmente *"Shield Block fica de fora até termos
hardness estruturado"*. O `acTotal.shieldBonus` do Pathbuilder também é
descartado.

**Passos:**
1. `scripts/import-pf2e.ts`: extrair `system.hardness`, `system.hp.max`,
   `system.hp.brokenThreshold` para `itemType === "shield"`; regenerar dataset.
2. `parse.ts`: ler `acTotal.shieldBonus`.
3. `combat.ts`: no `playerReactionVsStrike`, Shield Block reduz o dano pela
   hardness e o excedente vai para o HP do escudo (quebra em BT).
4. Teste: escudo com hardness 5 contra golpe de 8 → 3 de dano ao jogador.

**Verificar:** a feat-audit deve tirar `Shield Block` dos FAIL — e isso custa
GPU, então só com OK explícito.

---

### W-03 — Os 140 iconics vazios

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno

**Medido:** o importador só extrai `items` para `type === "npc"` ou `"hazard"`.
Os 140 pregens da Paizo (Amiri, Ezren, Feiya… níveis 1/3/5) entram como casca:
`text: "Level 1 common character."`, zero feats/magias/equipamento. O
`manifest.json` prova paridade de **documentos**, não de conteúdo.

**Passos:**
1. Extrair `items[]` também para `type === "character"`, mapeando para
   feats/magias/equipamento.
2. Converter para o shape `Character` num helper de teste.
3. Somar ao corpus (`rules/corpus.ts`) como fichas **canônicas** ao lado das
   sintéticas.

**Ganho:** builds legais da Paizo em 14 classes × 3 níveis no corpus — hoje o
gerador não checa pré-requisito de feat nem progressão de classe, e admite isso.

---

### W-04 — `Purging Toxins`

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** trivial

`formula: "@item.rank"` causa **0 de dano em silêncio**. Conserto no
`scripts/import-pf2e.ts` (resolver `@item.rank` na importação) + um teste de
conformidade que falhe se **qualquer** fórmula de dano ficar não resolvida — o
conserto pontual sem o teste deixa a próxima igual passar.

---

### W-05 — Terceira leva de ações de perícia

**Modelo:** sonnet · **Effort:** medium · **GPU:** não · **Tamanho:** pequeno · **valor BAIXO**

`Seek`, `Sneak`, `Disarm`. **Medir antes de fazer:** `Seek` remove `hidden` de
outro (alvo ambíguo), `Sneak` é movimento (posicional,
[ADR-011](adr/0011-posicao-e-relacao.md)) e `Disarm` não aplica condição oficial
— o efeito dele é um −2 que a engine não modela.

**É provável que o honesto seja DECLARAR as três em vez de implementá-las**, e
isso é resultado legítimo do item, não fracasso. Declarar o que não se faz é a
doutrina 4.

---

### W-06 — Dano correto na arma: `deadly` e `fatal`

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** médio

**Medido:** zero ocorrências de `deadly` e `fatal` em `packages/server/src`. São
dois dos traços de arma mais comuns do jogo e o crítico simplesmente os ignora:
hoje crítico é o total ×2, sempre.

**Passos:**
1. Ler os traços da arma no dataset (o traço já chega ao `roll-context`; falta o
   consumo no dano).
2. `fatal`: no crítico, **troca o dado** da arma e acrescenta um dado do tamanho
   novo. `deadly`: acrescenta dado(s) extras conforme o striking.
3. Teste com arma real de cada traço, e um teste de que arma sem o traço não
   muda em nada.

**Depende de W-01** para a runa striking entrar no cálculo do `deadly` sem
ficar subestimada.

---

### W-07 — A bateria volta a medir

**Modelo:** opus · **Effort:** high · **GPU:** **sim** · **Tamanho:** grande

**Medido:** os 75 cenários da feat-audit **não exercitam** duas entregas: a
paleta `@` (mandam prosa direto, sem `refs`) e os efeitos ativos. As ações de
perícia também não estão entre eles. A bateria mede um jogo que ficou para trás.

**Passos:**
1. Cenários com `refs` fixados, provando que a referência do jogador vence o
   índice — e que ela morre no fim do turno.
2. Cenários de efeito ativo: concedido, aplicado numa rolagem, **expirado** no
   limite certo. O que importa medir é a expiração: efeito que não expira é
   bônus permanente inventado.
3. Cenários de ação de perícia com consequência, inclusive Escape soltando o que
   Grapple prendeu.
4. Rodar com `--repeat` e registrar o gate novo.

**Antes de gastar GPU:** rode `replay-judge.ts`. Ele separa "o juiz mudou de
opinião" de "o jogo mudou", e custa zero.

---

### W-08 — `Clever Gambit`

**Modelo:** opus · **Effort:** high · **GPU:** sim, só para verificar · **Tamanho:** pequeno

O veredito FAIL restante da bateria. O gatilho é detectável; o efeito depende de
identificação via Recall Knowledge, que a engine não modela. **Medir primeiro se
vale implementar ou declarar** — a resposta honesta pode ser a segunda.

---

### W-09 — Sandbox de brain na bateria de bestiary

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** pequeno

**`run-bestiary-battery.ts` não tem sandbox de brain.** Rodá-la hoje **arquiva a
campanha real do jogador a cada um dos 10 cenários**. A feat-audit já foi
consertada assim (`BRAIN_SANDBOX`); é portar o mesmo fix.

> ⚠️ **Não rodar a bateria de bestiary antes deste item.**

---

### W-10 — Baterias seccionadas por área de regra

**Modelo:** opus · **Effort:** high · **GPU:** **sim** · **Tamanho:** grande

`rest`, magias, itens, bestiary/reações/dano persistente têm **zero** cobertura
de bateria. Nota medida: reações de inimigo nunca disparam nos cenários atuais
porque o "bandit" genérico não tem statblock.

**Depende de W-09** (sem sandbox, rodar isto destrói a campanha do jogador).

---

### W-11 — A bateria de simulação não é reproduzível

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** pequeno

**Medido em 2026-08-22:** `npm run sim` dá resultado diferente a cada rodada,
**com a mesma seed**. Três execuções seguidas de `--seed=2026` produziram
contagens de turno, de rolagem e de verificação diferentes.

A causa: `gm/combat.ts` rola dados com `Math.random()` direto
(`rollDice` e a rolagem de d20), sem RNG injetável — enquanto
`dice/check.ts` **já aceita** um parâmetro `rng`. A seed da bateria alimenta
só `makeCorpusCharacter` e a escolha dos inimigos no pool.

**Por que importa:** a bateria é o gate de PR. Hoje, **uma violação que ela
encontrar não pode ser reproduzida** — quem for consertar não consegue rodar de
novo o caso que falhou. Um gate que acusa e não permite reproduzir manda o
próximo desenvolvedor caçar fantasma.

**O agravante:** o cabeçalho do `sim-battery.ts` afirmou *"100% determinística:
mesma seed, mesmo resultado"* até 2026-08-22. É a mesma classe de bug que o
[ADR-012](adr/0012-o-teto-esta-na-fonte.md) documenta — um comentário prometendo
uma garantia que o código não dá. A afirmação já foi corrigida; a garantia, não.

**Passos:**
1. `gm/combat.ts`: aceitar um `rng: () => number` injetável, no mesmo molde
   dos três pontos de injeção que o módulo já tem (`setConditionModifierSource`
   e afins), com `Math.random` como default — produção não muda.
2. `sim-battery.ts`: instalar um PRNG seeded a partir de `--seed` (o
   `mulberry32` do `rules/corpus.ts` já existe e é o mesmo estilo).
3. Teste: duas rodadas com a mesma seed produzem **saída idêntica**; seeds
   diferentes produzem saídas diferentes.
4. Só então voltar a gravar o volume da rodada no bloco de `npm run status` —
   ele foi removido de lá justamente porque mudava sozinho.

**Cuidado:** o default tem de continuar `Math.random`. Semear a produção faria
o jogo do jogador ser previsível, que é o oposto do que se quer.

---

### W-27 — O item investido faz o que diz

**Modelo:** opus · **Effort:** high · **GPU:** não · **Tamanho:** pequeno ·
**Depende do:** W-01

**Medido:** o Ventriloquist's Ring tem `FlatModifier` deception +1 no dataset, o
Pathbuilder não o inclui (Deception 13 = nível 5 + expert 4 + Cha 4) e a engine
o pula por ser incondicional em seletor de ficha. **O anel não faz nada.**

**Passos ([emenda do ADR-008](adr/0008-rule-element-decidivel.md)):**
`FlatModifier` incondicional de item com `invested: true` entra; item não
investido é declarado ("not invested — no effect"). Teste sobre o export real.

---

## Como propor um item novo

Duas fontes valem:

- **Censo** — um número que mediu o buraco antes de escrever a tarefa. Foi assim
  que as entregas de regra que deram certo nasceram.
- **Play-test** — um achado do dono jogando, **com transcript ou save que
  reproduza**. É a régua de "pronto"
  ([ADR-015](adr/0015-pronto-e-uma-campanha-sem-estado-mentindo.md)), e ritmo,
  voz e memória nunca vão gerar métrica de teste.

Proposta sem uma das duas não entra. E se a proposta tocar VTT, mapa, grid ou
posição, o [ADR-001](adr/0001-nao-migrar-para-foundry-vtt.md) já respondeu —
releia antes, não depois.

Perguntas que ainda não viraram decisão vão para
[`QUESTOES-ABERTAS.md`](QUESTOES-ABERTAS.md) e são decididas em sessão de grill.
