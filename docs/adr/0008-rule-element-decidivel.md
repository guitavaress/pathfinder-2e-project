# ADR-008 — Rule element só vira número quando o contexto DECIDE

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** Aceito (2026-08-03). Implementado na Fase 2.5 · **emendado em 2026-08-12 e em 2026-12-12** (ver o fim).
- **Contexto:** A auditoria de 2026-08-03 mediu a distância entre a doutrina 3 e
  o código e achou um vão grande. O import era total (ADR-007), mas a engine
  consumia **1 key de 38** — `FlatModifier`, e só da categoria `conditions` (16
  rule elements). Os passivos de feat moravam numa tabela escrita à mão,
  `PASSIVE_FEAT_EFFECTS`, com **uma entrada** para os 4.925 feats passivos do
  dado. E as duas peças construídas para resolver isso — `roll-options.ts` (T2)
  e `predicate.ts` (T3) — **não eram importadas por nenhum módulo fora de
  `rules/`**: o parâmetro `ro` de `conditionModifiersFor` nunca chegava, então
  todo `FlatModifier` com predicado era descartado. Infraestrutura testada e
  desligada.
- **Decisão:** Três invariantes, nesta ordem de precedência:
  1. **Indecidível não aplica.** Predicado que o contexto não decide não vira
     bônus. Vale para condições, feats e defesas. O que não se aplica sai num
     diagnóstico (`skipped`, com motivo), nunca em silêncio.
  2. **Não-duplo-cômputo.** O Pathbuilder exporta valores FINAIS (`ac`,
     `perception`, `saves`, `skills[].modifier`, `weapons[].attack`). Em seletor
     que vem pronto da ficha, só se aplica `FlatModifier` COM predicado — um
     modificador situacional não pode estar embutido num número estático. Em
     seletor que a ENGINE compõe (`initiative`, dano), aplica-se também o
     incondicional. Seletor desconhecido cai no lado conservador (presumido na
     ficha).
  3. **O rule element é avaliado do ponto de vista de quem o carrega.** `self:`
     dentro do predicado é o dono da condição/feat, então a CA do defensor e a
     rolagem do atacante pedem contextos DIFERENTES (`rollOptionsOf` monta os
     dois). Um contexto só inverteria calado todo predicado sobre alvo.
- **Consequências:** consumo sobe de 1 para **4 keys** (`FlatModifier`,
  `Resistance`, `Weakness`, `Immunity`) e de 16 para **1.057 rule elements
  alcançáveis**; `PASSIVE_FEAT_EFFECTS` deixa de existir; condições passam a
  pesar em perícia e save (antes só em ataque); `ability` e `proficiency` viram
  tipos próprios na pilha de modificadores. A ponte é `rules/roll-context.ts`,
  e o dado entra em `combat.ts` por injeção (`setActorModifierSource`,
  `setActorDefenseSource`) — o núcleo segue puro.
- **Revisitar quando:** houver registro de efeitos ativos. É o teto atual: dos
  781 `FlatModifier` das categorias de ficha, 133 ficam INDECIDÍVEIS, travados
  em `self:effect:*` e nos slugs que `RollOption` (1.334 REs, sem leitor)
  deveria acender. Sem esse registro, `GrantItem`/`ChoiceSet`/`ActiveEffectLike`
  também não têm como entrar.
- **Revisado em 2026-08-12 (ADR-009):** o registro foi construído, e a medição
  desmentiu parte da justificativa acima. Correções, para que ninguém volte a
  planejar por elas: dos 133 indecidíveis, só **30** travavam em `self:effect:*`
  (o resto era `origin:trait` 16, `check:statistic` 10, `item:tag` 9 e uma cauda
  de vocabulário barato); e `ActiveEffectLike` **não** era prêmio nenhum — 1.259
  dos 1.461 estão nas categorias de ficha e são `system.skills.X.rank`, que o
  Pathbuilder já exporta somado. Seria duplo-cômputo puro. O prêmio real estava
  em `effects.json`, que o ADR-008 não mencionava.


## Emendado em 2026-12-12 — o `skipped` chega ao jogador, e as exceções ganham nome

**1. "Nunca em silêncio" era falso em produção.** O canal `.skipped` é calculado
e jogado fora: as chamadas de produção de `actorModifiersFor` só usam `.applied`
(`gm/agent.ts`), e `rules/condition-modifiers.ts` nem tem o canal — descarta o
indecidível com `continue`. Só a auditoria estática (`rules/coverage.ts`) o lia.
**Decisão (Q24):** o `skipped` vai ao jogador como **uma linha agregada no
resultado da rolagem** ("not applied: +1 vs undead — the engine can't tell"),
pelo canal `adjudicated`, e só quando houver algo. `condition-modifiers` ganha o
canal.

**2. Exceção nomeada: o item investido (Q-D).** A premissa deste ADR — o
Pathbuilder exporta o valor final — é falsa para item investido: o
Ventriloquist's Ring tem `FlatModifier` deception +1 no dado, o export não o
inclui (Deception 13 = nível 5 + expert 4 + Cha 4) e a engine o pulava por ser
incondicional em seletor de ficha. **Decisão:** `FlatModifier` incondicional de
item com `invested: true` entra; item não investido é declarado ("not invested —
no effect"). Depende de o parser ler o flag (item W-01).

**3. Exceções declaradas à doutrina "regras como dados".** Onde a fonte não tem
mecânica, código honesto vale mais que prosa ignorada — desde que um teste de
conformidade amarre cada entrada ao texto oficial:
- `rules/skill-actions.ts` (as ações de perícia têm zero rule elements) — já
  existia, agora registrada aqui;
- `PLAYER_STRIKE_REACTIONS` (`gm/combat.ts`, as reações do jogador que dão CA) —
  **questão Q17**. Antes do teste, mede-se se o dado já tem a mecânica; se tiver,
  lê-se do dado e a exceção não nasce.
