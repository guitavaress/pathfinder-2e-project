# ADR-002 — Mecânica em código, voz no LLM (a Régua)

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** Aceito (é a arquitetura vigente) · **emendado em 2026-12-12**: o modelo não escolhe número de HP.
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

## Emendado em 2026-12-12 — o modelo não escolhe número de HP

**O furo:** o `update_state` era uma porta sem nome pela qual o modelo escolhia o
número de HP. O prompt de regras (`gm/prompts.ts`) mandava ele calcular o dano de
armadilha e a cura do descanso; com um healer's toolkit no inventário, qualquer
`hpDelta` positivo passava em combate — inclusive num inimigo — e dano num
inimigo que não levou Strike passava livre. É o teste de violação acima,
reprovado por instrução.

**Decisão (questão Q15'):**
- O `hpDelta` numérico sai do `update_state`.
- Dano de armadilha ou hazard vira **fórmula** (`"2d6"`) que a engine rola e
  aplica pela função dona do HP ([ADR-019](0019-estado-com-dono.md)) — a 0 HP o
  personagem entra em dying.
- Cura só por `rest`, `use_item`, `cast_spell`, Treat Wounds ou Battle Medicine,
  sempre com rolagem.
- Dano em inimigo só por `roll_check`, `cast_spell` ou dano persistente.

**A exceção nomeada à Régua:** num hazard improvisado o modelo ainda escolhe a
*fórmula*. O número sai do dado rolado pela engine, nunca da cabeça do modelo.
