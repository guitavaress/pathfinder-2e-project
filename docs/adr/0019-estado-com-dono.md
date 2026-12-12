# ADR-019 — O `agent.ts` se divide por dono de estado, não por tamanho

- **Status:** Aceito em 2026-12-12. Responde a questão Q-F.
- **Contexto:** `gm/agent.ts` passa de 3.800 linhas e é o arquivo que toda
  mudança de regra toca. A questão original oferecia três cortes por tamanho
  (extrair o resolvedor de turno não-jogador; uma tool por arquivo; não
  refatorar). O code-review de 2026-12-12 mudou a pergunta: o problema não é o
  tamanho, é que **o estado não tem dono**.
  - O HP do jogador é escrito em cerca de 12 lugares; dois deles o levam a 0 sem
    passar por `enterDying`, e nenhum caminho de cura limpa dying/unconscious.
  - As condições do jogador moram em dois armazenamentos (`state.conditions` e o
    combatente), e cada caminho escreve num.
  - O ramo de dying de `runRulesStage` é uma cópia à mão de `resolveRoundEnd` —
    exatamente a cópia que o `CLAUDE.md` proíbe.
- **Decisão:**
  - **Não se quebra o arquivo por tamanho.** O `switch` de `executeTool` fica:
    cada `case` é autocontido e tem teste denso.
  - **Extraem-se donos de estado:** um módulo dono do **HP do jogador** (dano,
    cura, entrada em dying, limpeza de dying/unconscious/wounded) e um dono das
    **condições** (um só armazenamento, tipo estruturado em vez de string). Todo
    caminho passa por eles.
  - O resolvedor de turno não-jogador sai junto, quando a cópia do dying for
    eliminada e o turno e a sim usarem o mesmo `resolveRoundEnd`.
- **Consequências:** os consertos de HP/morte e de condições do roadmap são
  também a refatoração — não há PR de "refactor" separado. Custo aceito: o
  `agent.ts` continua grande.
- **Revisitar quando:** um terceiro estado mostrar o mesmo sintoma (escrito em
  vários lugares, com caminhos que pulam a regra) — candidatos: slots de magia e
  efeitos ativos.
