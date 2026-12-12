# ADR-016 — O ritmo do turno, e as house rules do jogo solo

- **Status:** Aceito em 2026-12-12. Responde a questão Q-H e registra decisões
  que já estavam no código sem ADR.
- **Contexto:** as escolhas que mais definem como o jogo **se sente** viviam só
  em comentário de código ou numa célula do `ESTADO.md`. Uma delas aparecia como
  código morto: `advanceTurn` (`gm/combat.ts`) nunca é chamado, porque a ordem
  real dos inimigos é reimplementada em `resolveEnemyTurns` — consequência de uma
  decisão de produto que ninguém que chega ao projeto descobre que foi tomada.
- **Decisão:** estas regras são **intencionais**, e valem até um ADR dizer o
  contrário:
  1. **Uma mensagem do jogador = um turno completo** (3 ações). A engine cobra os
     custos, resolve o revide inimigo em código e roda dying/recovery dentro da
     mesma mensagem. `advanceTurn` é apagado.
  2. **Estabilizar acorda com 1 HP** e wounded +1, em vez dos 0 HP inconsciente
     do RAW — que, sem aliados para curar, é um limbo injogável.
  3. **A reação do jogador só é gasta quando muda o desfecho.** No RAW ele
     declara antes de saber; aqui a engine decide por ele, a favor dele.
  4. **Só o jogador tem dying.** Aliado e inimigo a 0 HP ficam `defeated`.
  5. **Efeito ativo só sai por expiração** — com a exceção de troca de postura
     (ver emenda do [ADR-009](0009-efeito-ativo-com-prazo.md)), que é o chamador
     de `removeEffect`. Dismiss não é modelado; é fronteira declarada.
- **Consequências:** o README deixa de prometer "full RAW dying" e passa a dizer
  "RAW dying, with declared solo house rules". Cada regra acima, quando tocada
  por código, cita este ADR no comentário.
- **Revisitar quando:** o jogo ganhar party de verdade (mais de um personagem
  jogável) — 2, 3 e 4 existem por causa do jogo solo; ou se um play-test mostrar
  que "uma mensagem = um turno" tira do jogador uma decisão que ele queria tomar
  no meio do turno.
