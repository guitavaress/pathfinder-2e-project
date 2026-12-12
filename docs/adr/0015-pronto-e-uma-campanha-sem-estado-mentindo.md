# ADR-015 — "Pronto" é uma campanha do nível 1 ao 5 sem estado mentindo

- **Status:** Aceito em 2026-12-12, numa sessão de grill. Responde a questão Q-A.
- **Contexto:** o projeto não tinha definição de acabado desde que o plano de
  longo prazo foi retirado (2026-08-15). Três candidatos estavam na mesa:
  **cobertura** (o balde MECANIZADO do `[T9]` chega a X), **honestidade** (zero
  entrada CEGA) e **experiência** (uma campanha jogada de ponta a ponta).

  A honestidade chegou a ser aceita na primeira rodada, por recomendação do
  agente, e foi **reaberta** no mesmo dia por três fatos:

  1. O [ADR-012](0012-o-teto-esta-na-fonte.md) diz com todas as letras que
     exigir zero CEGO "seria desonesto". A recomendação o contradizia sem dizer.
  2. O `[T9]` **não mede o que o jogador vê.** Conta como DECLARADO o `skipped`
     que o runtime descarta, e como CEGO a prosa que o runtime declara quando a
     habilidade é citada pelo nome (`adjudicationFor`). Zerar o CEGO era possível
     só reclassificando a auditoria — métrica no lugar de experiência, o mesmo
     erro que o HISTORICO registra duas vezes (o 75/75 que não verificava nada; o
     teto proporcional que acusou regressão falsa).
  3. Um code-review do projeto inteiro, no mesmo dia, achou **bugs de estado no
     núcleo** que nenhuma métrica via: HP a 0 sem entrar em dying, wounded que
     nunca sai, condições do jogador em dois armazenamentos (frightened sem
     efeito na rolagem em combate), toda condição com valor decrementando por
     rodada, efeito `unlimited` eterno, heighten sem slot, cura sem fonte pelo
     `update_state`. Eles existiam enquanto o projeto media cobertura de rule
     element.

- **Decisão:** **"pronto" é uma campanha do nível 1 ao 5, jogada pelo dono, sem
  bug de estado no núcleo** — HP, dying, wounded, condições, slots e efeitos.

  - O **play-test** é a régua de "bom". Continua sendo também o portão de merge.
  - O núcleo ganha **invariantes executáveis na `npm run sim`**, uma por conserto
    (0 HP ⇒ dying; um só armazenamento de condição; slot existe para o nível
    conjurado; efeito tem fim; a sim passa por `dispatchToolCall`). É assim que
    "sem bug de estado" deixa de ser opinião.
  - O `[T9]` vira **restrição de não-regressão**: os pisos absolutos continuam
    no `npm test`, mas cobertura deixa de ser alvo.
  - Na feat-audit, a **cobertura de asserção** passa a ser a métrica principal do
    gate, e o veredito a secundária (questão Q-L): um "passou" sem asserção só
    diz que nada quebrou. O relatório abre por ela. Sem teste novo.
  - Cobertura nova de regra (W-01 a W-11) fica **congelada** até o núcleo ter as
    invariantes. A ordem dos consertos está no [ROADMAP](../ROADMAP.md).

- **Consequências:** o roadmap inverte — consertos de estado na frente,
  cobertura atrás. Proposta de trabalho pode nascer de play-test (com transcript
  ou save que reproduza), não só de censo. Custo aceito: "pronto" depende de o
  dono jogar, e isso não roda no CI.
- **Revisitar quando:** a campanha 1→5 for jogada sem bug de estado (aí a
  pergunta passa a ser o que vem depois: níveis mais altos, ou cobertura); ou se
  o play-test parar de acontecer por um mês — sinal de que a régua escolhida não
  está sendo usada.
