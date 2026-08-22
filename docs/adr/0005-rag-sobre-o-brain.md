# ADR-005 — Escala de campanha via RAG sobre o Brain

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** Proposto.
- **Contexto:** Hoje a memória relevante é injetada no contexto; conforme a
  campanha cresce, isso aperta a janela.
- **Decisão:** Adicionar embeddings + recuperação top-k sobre os nós do Brain,
  injetando por turno só o que for relevante, em vez de despejar tudo.
- **Consequências:** Contexto permanece limitado mesmo com Brain grande; campanhas
  longas (dezenas de sessões) viáveis. Custo: infra de embeddings local + um bench
  de qualidade de recuperação.
- **Revisitar quando:** implementar antes de a janela de contexto virar gargalo é
  otimização prematura; fazer quando a dor aparecer.

