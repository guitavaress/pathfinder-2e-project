# ADR-002 — Mecânica em código, voz no LLM (a Régua)

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** Aceito (já é a arquitetura vigente).
- **Contexto:** o gargalo de um modelo pequeno (12B) nunca foi "sobrecarga" de
  processamento — é **confiabilidade**. Ele erra aritmética e perde estado
  aplicado dezenas de mensagens atrás. Código não.
- **Decisão:** Formalizar a Régua como restrição de projeto. Nenhuma mecânica de
  estado sobe para o modelo.
- **Consequências:** Confiabilidade e testabilidade altas; o modelo fica livre
  para o que faz bem (julgamento e prosa). Custo: toda regra nova exige código +
  teste, não só prompt.
- **Revisitar quando:** nunca por conveniência. Só se um modelo local ficar
  comprovadamente confiável em estado/aritmética — o que hoje não é o caso.

**A regra, na forma em que é aplicada** (enunciada no `CLAUDE.md`, que é o guia
carregado a cada sessão):

> **Mecânica em código. Voz no LLM.**

Todo estado que exige precisão (números, condições, dano persistente, custo de
ação, dying) mora em código determinístico, validado, testável. O modelo faz
duas coisas: **chamar tools** (estágio de Regras) e **narrar** (estágio de
Narrativa). O que não está no resumo mecânico, não aconteceu.

**Teste de violação:** se uma tarefa proposta faz o modelo *rastrear* ou
*calcular* estado (em vez de a engine fazer e o modelo apenas narrar/consultar),
ela viola a Régua. Reprojete para que a engine seja a fonte da verdade.
