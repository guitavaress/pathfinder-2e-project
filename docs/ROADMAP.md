# Roadmap — o que falta

> **Este arquivo só tem futuro.** O que já foi entregue está em
> [`HISTORICO.md`](HISTORICO.md); o que existe hoje está em
> [`ESTADO.md`](ESTADO.md); o porquê de cada decisão está em
> [`adr/`](adr/README.md).
>
> **Leia os ADRs antes de executar qualquer item.** Se uma tarefa daqui parecer
> contradizer uma decisão registrada, **pare e sinalize** em vez de seguir.

## Como este arquivo funciona

- A unidade é o **item `W-NN`** ([ADR-014](adr/0014-nomenclatura-e-execucao.md)):
  plano, sequencial, sem decimais. **Um item = uma branch = um PR.**
- **Não há ordem obrigatória.** A tabela está por retorno sobre esforço, não por
  dependência — quando um item depende de outro, ele diz.
- Item concluído **sai daqui** e vira uma seção do `HISTORICO.md`. O número não
  é reutilizado.
- Cada item declara **Modelo · Effort · GPU · tamanho** no cabeçalho, para pegar
  trabalho não exigir re-decidir. A tabela de defaults está no `CLAUDE.md`.

**Regras que valem para todos:**

1. **A Régua é lei** ([ADR-002](adr/0002-mecanica-em-codigo-voz-no-llm.md)):
   mecânica em código, voz no LLM. PR que mova estado para o modelo é rejeitado
   por princípio.
2. **Leia o código real primeiro.** Os caminhos abaixo foram conferidos contra o
   código em 2026-08-22, mas confirme assinaturas antes de mexer. Não invente API.
3. **Todo comportamento mecânico novo nasce com teste** e, quando couber, estende
   a bateria feat-audit.
4. **A cada PR:** `npm test`, `npm run sim` e `npm run status -- --write`.
5. Uma coisa por vez. Nada de frentes paralelas.

## A fila

| item | o quê | tamanho | modelo · effort | GPU |
|---|---|---|---|---|
| [W-01](#w-01--runas-de-propriedade-e-o-flag-invested-no-parser) | Runas de propriedade + flag `Invested` no parser | médio | opus · high | não |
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

E, fora da fila até haver decisão: [**BLOQUEADO — o item investido**](#bloqueado--decisão-de-adr-o-item-investido).

---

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

**Destrava:** o `invested` que o item BLOQUEADO precisa para existir como dado,
sem ainda tomar a decisão de o quê fazer com ele.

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

### BLOQUEADO — decisão de ADR: o item investido

**Não vira `W-NN` até haver decisão.**

O [ADR-008](adr/0008-rule-element-decidivel.md) presume que o Pathbuilder
exporta o valor final. **É falso para item investido:** o Ventriloquist's Ring
tem `FlatModifier` deception +1 no dataset, o Pathbuilder não o inclui (medido:
Deception 13 = nível 5 + expert 4 + Cha 4), e a engine o pula por ser
incondicional em seletor de ficha. **O anel não faz nada.**

É a questão **Q-D** em [`QUESTOES-ABERTAS.md`](QUESTOES-ABERTAS.md). Nenhuma
linha de código sobre item investido antes dela.

---

## Como propor um item novo

O que a história deste projeto ensina sobre COMO propor:

- As entregas que deram certo **não vieram do plano**. Nasceram de um censo que
  mediu o buraco antes de escrever a tarefa, e cada uma entrou com uma linha de
  métrica no `npm test`.
- As que vieram do plano abstrato precisaram ser reescritas: a primeira fase
  perdeu o GBNF por impossibilidade técnica
  ([ADR-006](adr/0006-enforcement-client-side-nao-gbnf.md)) e a Fase 3 perdeu o
  grid por medição ([ADR-011](adr/0011-posicao-e-relacao.md)).

Portanto: **proposta sem medição não entra.** O número vem primeiro; o item vem
depois. E se a proposta tocar VTT, mapa ou grid, o
[ADR-001](adr/0001-nao-migrar-para-foundry-vtt.md) e o
[ADR-011](adr/0011-posicao-e-relacao.md) já responderam — releia antes, não
depois.

As perguntas que ainda não viraram decisão estão em
[`QUESTOES-ABERTAS.md`](QUESTOES-ABERTAS.md). Várias delas geram itens quando
respondidas.
