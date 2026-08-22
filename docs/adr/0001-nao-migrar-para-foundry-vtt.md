# ADR-001 — Não migrar para o Foundry VTT (por ora)

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).

- **Status:** Aceito.
- **Contexto:** O apelo do Foundry seria ganhar uma engine de regras madura "de
  graça". Mas essa engine **já existe neste projeto**, própria e testada, e o
  projeto já consome o *dataset* `pf2e` do Foundry sem depender do *runtime* dele.
- **Decisão:** Manter a stack própria (Node/Express + React/Vite). Não portar o
  GM para módulo Foundry.
- **Consequências:** Evita um rewrite grande contra a corrente do Foundry (feito
  para mesa multiplayer com mestre humano; nosso caso é solo com mestre-IA).
  Mantém o controle total sobre engine e Brain. Em troca, seguimos mantendo a
  camada de regras e a UI nós mesmos.
- **Revisitar quando:** o objetivo passar a ser a experiência visual completa de
  VTT (mapa/token/grid tático maduro) **e** houver disposição de aposentar a
  engine própria. Aí vira decisão de *mudar de produto*, não de evoluir este.
- **Defendido em 2026-08-15:** a Fase 3 do roadmap trazia "render de grid +
  tokens no HUD" — a própria cláusula acima, escrita como tarefa. O **ADR-011**
  reescreveu a fase para posição RELACIONAL (sem grid), mantendo este ADR de pé.
  A cláusula segue valendo: geometria fina (área, elevação, terreno) é o gatilho.

