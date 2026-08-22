# ADR-003 — Ordem de evolução

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** **Substituído em parte por [ADR-014](0014-nomenclatura-e-execucao.md)
  em 2026-08-22.** A ordem executada é história e está em
  [`../HISTORICO.md`](../HISTORICO.md); a *unidade* "Fase" foi aposentada,
  porque as entregas que deram certo não vieram deste plano — nasceram de censo.
  O que sobrevive deste ADR é o princípio: **fase posterior assume a anterior
  pronta**, e não se abrem frentes paralelas.
- **Status original:** Aceito (a validar na prática).
- **Decisão:** Evoluir nesta sequência, por retorno sobre esforço:
  1. **Confiabilidade** — saídas de tool restritas por gramática (GBNF do
     `llama.cpp`), matando classes de erro de formato de graça.
  2. **Companheiros** (ver ADR-004) — é o experimento que responde à pergunta em
     aberto: "até onde o Gemma aguenta?".
  3. **Combate posicional + geração procedural** — o salto real de "vira jogo",
     todo dentro da stack atual.
  4. **RAG sobre o Brain** (ver ADR-005) — quando as campanhas ficarem longas.
- **Consequências:** Confiabilidade primeiro reduz ruído em tudo que vier depois.
  Cada fase mecânica nova **estende a bateria feat-audit**; nada entra que derrube
  o baseline vigente nem os testes unitários.
- **Revisitar quando:** um achado da Fase 2 (limite do modelo) reordenar as
  prioridades.
- **REVISITADO em 2026-08-15 (ver ADR-011).** O item 3 desta lista ("combate
  posicional + geração procedural") foi reescrito: a parte de grid/tokens
  contradizia o ADR-001 e a geometria valia <1% dos rule elements. Virou
  **posição relacional sem grid**, e a geração procedural virou fase própria.
- **RETIRADO no mesmo dia.** Horas depois, o usuário congelou o plano inteiro da
  Fase 3 em diante ([`../HISTORICO.md`](../HISTORICO.md)) para repensar a direção. Os
  itens 3 e 4 deste ADR **não são mais fila de trabalho**. O horizonte vivo vai
  até a Fase 2.9 (dano correto na arma; a bateria voltar a medir), e o que vem
  depois está em aberto de propósito.
- Nasceram fora deste ADR, por medição e não por plano, as Fases 1.5, 2.5, 2.6 e
  2.7 — a lista original era uma ordem de prioridade, não um índice fechado, e na
  prática as fases boas vieram de censo, não de cronograma.
- **Fase 1 — CONCLUÍDA em 2026-07-25.** Entregou o contrato de argumentos em zod
  (`gm/tool-schemas.ts`), a economia de ação real (reação/free action) e uma
  camada determinística de conformidade do dataset. O item "GBNF" saiu por
  impossibilidade técnica, não por desistência — ver **ADR-006**. Piso de teste
  atualizado: **305 unitários** e **73/75 na feat-audit** (gate de 26/07; os 2
  não-PASS são falso positivo/cegueira do juiz, documentados no ROADMAP; o
  75/75 antigo é de 2026-07-05, medido no LM Studio antes da migração, e não é
  comparável).

