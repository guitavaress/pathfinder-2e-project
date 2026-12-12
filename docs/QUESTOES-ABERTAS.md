# Questões abertas — o que ainda não foi decidido

> **Este arquivo é uma pauta, não um plano.** Cada questão aqui é uma decisão
> que ainda não foi tomada e que, quando for, vira um ADR em
> [`adr/`](adr/README.md) — e possivelmente um item em
> [`ROADMAP.md`](ROADMAP.md).
>
> Nenhuma delas deve ser respondida escrevendo código primeiro. A regra do
> projeto é a inversa: **medição, decisão, código.**
>
> **Onde elas são respondidas:** numa sessão de grill com o dono — o agente
> mede, propõe com recomendação, e o dono decide. Este arquivo é a fila; não há
> cópia em ferramenta externa.

## Nenhuma questão aberta

As doze questões levantadas em 2026-08-22 (Q-A a Q-L) foram decididas em
**2026-12-12**, junto com as que um code-review do projeto inteiro e uma análise
das ADRs abriram no mesmo dia. Onde cada uma foi parar:

| questão | decidida em |
|---|---|
| Q-A — o que é "pronto" | [ADR-015](adr/0015-pronto-e-uma-campanha-sem-estado-mentindo.md) |
| Q-B — o relógio de jogo | [ADR-018](adr/0018-relogio-de-jogo.md) |
| Q-C — efeito em terceiros | emenda do [ADR-009](adr/0009-efeito-ativo-com-prazo.md) |
| Q-D — o item investido | emenda do [ADR-008](adr/0008-rule-element-decidivel.md) |
| Q-E — posição como relação binária | emenda do [ADR-001](adr/0001-nao-migrar-para-foundry-vtt.md) (absorveu o 011) |
| Q-F — o tamanho do `agent.ts` | [ADR-019](adr/0019-estado-com-dono.md) |
| Q-G — prompt e engine discordam | item no [ROADMAP](ROADMAP.md) (W-13) |
| Q-H — código morto que é decisão | [ADR-016](adr/0016-o-ritmo-do-turno.md) |
| Q-I — a UI bilíngue | [ADR-017](adr/0017-idioma.md) |
| Q-J — a branch da imagem de cena | congelada — [HISTORICO](HISTORICO.md) |
| Q-K — o `.env.example` incompleto | item no [ROADMAP](ROADMAP.md) (W-24) |
| Q-L — o gate da bateria | [ADR-015](adr/0015-pronto-e-uma-campanha-sem-estado-mentindo.md) |

## Como responder uma questão daqui

1. Meça o que falta medir. Quase toda questão pede um número a mais.
2. Escreva o ADR **antes** do código, com o gatilho de "revisitar quando". O
   número é atribuído na hora de escrever, nunca reservado antes.
3. Remova a questão deste arquivo e aponte o ADR novo no
   [índice](adr/README.md).
4. Se ela gerar trabalho, crie o item `W-NN` no [roadmap](ROADMAP.md).
