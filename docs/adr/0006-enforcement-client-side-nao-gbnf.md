# ADR-006 — Enforcement de argumento de tool é client-side, não GBNF

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** Aceito (2026-07-25).
- **Contexto:** A Fase 1 nasceu com a premissa de "restringir a saída do estágio
  de Regras por gramática (GBNF)". Ao ler o código real do `llama.cpp`
  (commit `505b1ed`), a premissa se mostrou parcialmente desatualizada:
  1. Com `--jinja` + o template do Gemma 4, o servidor **já monta uma gramática
     lazy** disparada por `<|tool_call>` (`common/chat.cpp:1412-1430`), que
     garante o formato: o nome da tool é um dos declarados e o dict de
     argumentos é sintaticamente válido. O critério de aceite original
     ("formato inválido impossível de emitir") **já estava satisfeito**.
  2. O schema dos ARGUMENTOS é ignorado nesse caminho: `chat.cpp:1386` usa um
     dict genérico e a linha que passaria `parameters` está comentada com um
     TODO upstream. Todos os outros formatos de chat fazem
     `p.tool_args(p.schema(...))` — Gemma 4 é a única exceção.
  3. Não há como injetar gramática pelo request: `response_format`/`json_schema`
     faz o caminho gemma4 **abandonar o tool calling** (`chat.cpp:1334-1339`), e
     um `grammar` no corpo é sobrescrito pela gramática do template.
- **Decisão:** Enforcement de argumento em **camada cliente** — zod é o dono do
  contrato (`packages/server/src/gm/tool-schemas.ts`), o JSON Schema mandado ao
  modelo é derivado dele, e `validateToolArgs` roda antes do dispatch. Não
  forkar o `llama.cpp`.
- **Consequências:** Argumento fora do contrato é rejeitado de forma auditável
  antes de chegar à engine, e a rejeição volta ao modelo pelo mesmo canal dos
  erros semânticos. Em troca, a emissão em si não é impossível — a garantia é a
  rejeição, não a impossibilidade. O `enum` do schema ainda chega ao modelo como
  texto, porque o template do Gemma 4 renderiza `enum` de propriedades string.
- **Revisitar quando:** o TODO de `chat.cpp:1386` for resolvido upstream — aí a
  gramática passa a cobrir argumentos e vale reavaliar. **Ao atualizar o
  `llama.cpp`, reconferir essa linha.**

