# ADR-004 — Companheiros: split mecânico/narrativo, "uma voz por vez"

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** Aceito (implementado e gateado na Fase 2, 2026-07-25 — 75/75 na
  feat-audit, 353 unitários).
- **Contexto:** NPCs aliados no grupo ainda não existem. O risco não é "quantos
  NPCs há", é **quantas vozes distintas o 12B mantém no mesmo contexto ao mesmo
  tempo** — ele borra personalidades quando encarna 3-4 de uma vez.
- **Decisão:** Dividir o companheiro em duas metades. A **mecânica** (turno,
  ataques, magias) é resolvida pela engine, igual ao turno de inimigo que já
  existe — praticamente de graça. A **personalidade** entra só quando o NPC
  *teria* motivo de falar, injetando a persona **apenas daquele** NPC naquele
  momento (nunca todos, todo turno).
- **Consequências:** Permite grupo pequeno (3-4) sem estourar o modelo. Exige um
  gate de "quando um companheiro fala" e um bench que meça o vazamento de voz com
  1/2/3/4 personas ativas — é assim que se descobre o teto real do Gemma.
- **Revisitar quando:** o bench indicar onde a coerência de vozes quebra.
- **Fase 2 — CONCLUÍDA em 2026-07-25 (gate: 75/75 na feat-audit).** Entregue: `Companion`
  no shared (stats resolvidos e CONGELADOS no recrutamento — statblock oficial
  ou benchmark de nível), roster em `GameState.companions` (persistido no save,
  campo opcional para não quebrar saves v1), tool `manage_companion`
  (join/leave com enforcement de engine: bestiary vence o palpite de nível,
  dedupe fuzzy, teto de party 4, saída bloqueada em combate), `resolveAllyTurns`
  espelhando o motor inimigo, revide inimigo distribuído por round-robin e o
  gate `gm/voice-gate.ts`.
- **O achado do bench (2026-07-25, 64 gerações, `scripts/voice-bench/`):** a
  premissa do ADR estava **certa no risco, errada no sintoma**. Com o gate: 0
  violações de silêncio e 0 vazamentos de marcador verbal em 1/2/3/4 personas;
  o escolhido falou em 23 de 24 turnos, 22 na voz certa — **nenhuma degradação
  até 4 personas**. O braço de CONTROLE (todas as personas no prompt, sem
  diretiva de vez — o approach ingênuo) revelou o modo de falha real: as vozes
  não se BORRAM, elas **somem** (o escolhido falou em 5 de 24 turnos, com o
  marcador em 6). Ou seja, o custo de despejar todas as personas não é confusão
  de personalidade — é diálogo genérico e raro, com a persona nunca chegando a
  existir. O gate não só contém as vozes: é o que as torna vivas.
- **Teto medido:** ≥4 personas com o gate (o limite do ADR-004 não foi
  alcançado). Se um dia a party crescer além de 4, re-rodar o bench antes de
  subir `MAX_PARTY_SIZE` — o teto é empírico, não teórico.

