# ADR-017 — Idioma: o jogo em inglês, o trabalho em português

- **Status:** Aceito em 2026-12-12. Responde as questões Q-I e a de idioma dos
  comentários. A regra já valia desde o PR #21 (2026-08-16), mas só morava no
  `CLAUDE.md`.
- **Contexto:** o dono joga em inglês e trabalha em português. A UI migrou para
  inglês no PR #21, mas o Grimório da Memória (diário, cronologia, feed do
  escriba, estados vazios do grafo) ficou em português — moldura em português em
  volta de conteúdo (o brain) em inglês. E há comentários de código em inglês em
  `agent.ts`, `combat.ts`, `dataset.ts` e `types.ts`.
- **Decisão:**
  - **Inglês:** tudo que o **jogador** ou o **modelo** lê — UI (inclusive o
    Grimório, que o jogador abre com `B` no meio do jogo), prompts, mensagens de
    tool, eventos SSE, o brain.
  - **Português:** conversa, comentários de código, ADRs, commits, PRs e docs.
  - **String nova:** pergunte quem é a audiência.
  - **Comentários existentes em inglês:** a regra vale para código **novo e
    tocado**. Não há reescrita em massa — sujaria o `git blame` sem mudar
    comportamento.
- **Consequências:** o Grimório migra para inglês (item no roadmap).
- **Revisitar quando:** o jogo ganhar um segundo idioma de jogador (i18n de
  verdade) — aí "inglês" vira "o idioma do jogador".
