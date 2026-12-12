# ADR-000 — Restrições inegociáveis do projeto

> Migrado de `docs/DECISOES-E-CONTEXTO.md` §3 em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Recebeu número de ADR porque é isso que sempre foi: a decisão que todas as
> outras herdam.

- **Status:** Aceito. É o contrato do produto, não uma preferência técnica.
- **Contexto:** propostas de arquitetura tendem a chegar boas em abstrato e
  incompatíveis com o que este jogo é. Sem uma lista curta e explícita, cada
  proposta reabre a mesma discussão.

**Qualquer proposta que quebre uma destas está fora de escopo por padrão:**

- **Local e custo zero.** Nada de API paga. Inferência na máquina do jogador.
- **Solo.** Um jogador humano; o resto é dirigido pela IA/engine.
- **Pathfinder 2e**, ancorado no dataset do repo `foundryvtt/pf2e` (fonte de
  regras), consultado como índice local. A pergunta "existe fonte melhor?" já
  foi medida e respondida — ver [ADR-012](0012-o-teto-esta-na-fonte.md).
- **Ambiente:** WSL (usar `127.0.0.1`, não `localhost`, no `LLM_BASE_URL`).
- **Orçamento de hardware:** caber em ~12 GB de VRAM com o modelo default.
- **Fronteira dos dois estágios** (Regras / Narrativa) é sagrada — não vaze tool
  use para o estágio narrativo nem narração para o estágio de regras.

**Consequências:** o teto de qualidade do jogo é o teto do modelo local. Isso é
aceito de propósito: ver os tetos conhecidos em [`../ESTADO.md`](../ESTADO.md).

**Revisitar quando:** o usuário decidir mudar de produto. Nenhuma destas cai por
conveniência de implementação.
