# Questões abertas — o que ainda não foi decidido

> **Este arquivo é uma pauta, não um plano.** Cada questão aqui é uma decisão
> que ainda não foi tomada e que, quando for, vira um ADR em
> [`adr/`](adr/README.md) — e possivelmente um item em
> [`ROADMAP.md`](ROADMAP.md).
>
> Nenhuma delas deve ser respondida escrevendo código primeiro. A regra do
> projeto é a inversa: **medição, decisão, código.**
>
> **Onde elas são respondidas:** no Notion, em
> [Pathfinder 2e — Decisões](https://app.notion.com/p/3caca21f3d82814ab24bfac64550bc19).
> Este arquivo é o registro versionado; lá é onde a decisão acontece, com status
> e comentário, longe do terminal. Quando uma questão é decidida, ela vira ADR
> aqui e sai de ambos.

Levantadas em **2026-08-22**, a partir de uma auditoria do código e da
documentação. Cada uma traz o que está em jogo, o que já está medido, e as
opções — não a resposta.

| | questão | tipo | decide |
|---|---|---|---|
| [Q-A](#q-a--o-que-é-pronto) | O que é "pronto"? | produto | tudo abaixo |
| [Q-B](#q-b--o-relógio-de-jogo) | Existe um relógio de jogo? | arquitetura | 6 dívidas de uma vez |
| [Q-C](#q-c--efeitos-em-terceiros) | Efeito ativo em inimigo e aliado | arquitetura | escopo do ADR-009 |
| [Q-D](#q-d--o-item-investido) | O item investido | regra | destrava o BLOQUEADO |
| [Q-E](#q-e--posição-como-relação-binária) | Posição como relação binária | arquitetura | 166 reações mortas |
| [Q-F](#q-f--o-tamanho-do-agentts) | O tamanho do `agent.ts` | código | manutenibilidade |
| [Q-G](#q-g--prompt-e-engine-discordam) | Prompt e engine discordam | código | confiabilidade |
| [Q-H](#q-h--código-morto-que-é-decisão-não-registrada) | Código morto que é decisão | código | clareza |
| [Q-I](#q-i--a-ui-bilíngue) | A UI bilíngue | produto | consistência |
| [Q-J](#q-j--a-branch-da-imagem-de-cena) | A branch da imagem de cena | produto | dívida parada |
| [Q-K](#q-k--o-envexample-incompleto) | O `.env.example` incompleto | operação | onboarding |
| [Q-L](#q-l--o-gate-da-bateria-é-piso-honesto) | O gate da bateria é piso honesto? | aferição | confiança na régua |

---

## Q-A — O que é "pronto"?

**Em jogo:** o projeto não tem definição de acabado. O plano de longo prazo foi
retirado em 2026-08-15 e o vazio é deliberado — mas um vazio permanente faz toda
proposta parecer igualmente válida.

**Medido:** a auditoria de cobertura de ficha (`[T9]`, valores em
[`ESTADO.md`](ESTADO.md)) diz que a maior parte das entradas de uma ficha típica
cai no balde CEGO. O [ADR-012](adr/0012-o-teto-esta-na-fonte.md) já mediu o teto
honesto: metade dos feats é prosa pura em qualquer fonte, e nenhum código fecha
isso.

**As opções, e elas não são a mesma coisa:**

1. **Alvo de cobertura.** "Pronto" = o balde MECANIZADO chega a X. Mensurável e
   claro, mas persegue um número que a fonte limita — e o próprio ADR-012 diz
   que automatizar tudo não é o alvo.
2. **Alvo de experiência.** "Pronto" = uma campanha completa (nível 1 → 10, com
   arco, companheiros e morte possível) roda de ponta a ponta sem o jogador
   precisar corrigir a engine. Mede o que o jogador sente, mas é caro de aferir
   e depende de play-test.
3. **Alvo de honestidade.** "Pronto" = zero silêncio: toda entrada de ficha é
   MECANIZADA ou DECLARADA, nunca CEGA. É o alvo que o ADR-012 sugere sem
   nomear, e o único que não colide com o teto da fonte.

**Viraria:** um ADR próprio — e ele reordenaria o roadmap inteiro. **Esta é a questão
que vale mais responder primeiro** — as outras herdam a resposta.

---

## Q-B — O relógio de jogo

**Em jogo:** a engine não tem noção de tempo entre turnos. Só isso.

**Medido:** essa ausência única produz **seis dívidas declaradas** hoje, em
quatro arquivos diferentes:

| dívida | onde |
|---|---|
| Grapple e Feint duram "até o fim do seu próximo turno" — a engine deixa expirar no upkeep genérico | `rules/skill-actions.ts` |
| Demoralize dá 10 minutos de imunidade ao alvo — não modelado | idem |
| Treat Wounds custa 10 min + 1 h de imunidade — vai para a narração | `gm/agent.ts` |
| Efeitos com prazo em `hours`/`days` não têm relógio — expiram no descanso | `rules/active-effects.ts` |
| `Frequency` de período longo só é julgável dentro do mesmo combate | `gm/agent.ts` |
| Efeito em rodadas concedido fora de combate não tem tick | `rules/active-effects.ts` |

Cada uma é honesta sozinha. Juntas, elas dizem que falta **uma** peça.

**As opções:**

1. **Relógio narrativo grosso.** Um contador de minutos que só avança quando a
   engine sabe que avançou (descanso, Treat Wounds, viagem declarada). Barato,
   fecha 4 das 6, e não exige o modelo rastrear nada.
2. **Relógio fino.** Tempo de jogo real, com rodadas convertendo em segundos.
   Fecha as 6, mas exige decidir o que acontece quando o modelo narra "horas
   depois" sem chamar tool.
3. **Não fazer.** As seis seguem declaradas. É defensável: nenhuma delas quebra
   o jogo, e todas estão visíveis.

**Viraria:** um ADR próprio. Note que a opção 2 tem risco de Régua: se o *modelo* virar
a fonte de quanto tempo passou, é violação.

---

## Q-C — Efeitos em terceiros

**Em jogo:** o registro de efeitos ativos cobre **só o jogador**. Inimigo e
aliado recebem *condição* (frightened, prone), mas nunca *efeito* (uma bênção,
uma postura, um buff de magia).

**Medido:** está declarado em três lugares do código — `GameState.effects`,
`gm/agent.ts` e o próprio [ADR-009](adr/0009-efeito-ativo-com-prazo.md), que
chama isso de "dívida declarada".

**Consequência prática:** o jogador não consegue abençoar um companheiro, e um
inimigo caster não consegue se fortalecer de um jeito que a engine veja.

**As opções:** (1) estender `effects` a todo combatente, com a mesma regra de
expiração; (2) estender só a aliados (o jogador é quem tem magias de apoio); (3)
manter como fronteira permanente e dizer isso no ADR-009, em vez de "dívida".

**Viraria:** emenda ao ADR-009 ou ADR novo.

---

## Q-D — O item investido

**Em jogo:** um item mágico investido da ficha do jogador **não faz nada**.

**Medido:** o [ADR-008](adr/0008-rule-element-decidivel.md) presume que o
Pathbuilder exporta o valor final da perícia, e por isso a engine ignora
`FlatModifier` incondicional em seletor de ficha (é a regra de
não-duplo-cômputo). **A premissa é falsa para item investido:** o
Ventriloquist's Ring tem `FlatModifier` deception +1 no dataset; o Pathbuilder
não o inclui (medido: Deception 13 = nível 5 + expert 4 + Cha 4); a engine o
pula. Ninguém está errado — a regra é boa, o caso é exceção.

**As opções:** (1) tratar item investido como exceção nomeada à regra (o
`invested` do [W-01](ROADMAP.md#w-01--runas-de-propriedade-e-o-flag-invested-no-parser)
existe justamente para isso); (2) declarar o item investido como não-executado e
deixar a prosa resolver; (3) reabrir a premissa do ADR-008 e medir **quanto** do
export do Pathbuilder é de fato final.

**Bloqueia:** todo o trabalho de item investido no roadmap.

---

## Q-E — Posição como relação binária

**Em jogo:** o [ADR-011](adr/0011-posicao-e-relacao.md) vetou geometria, e o veto
segue de pé. Mas ele também mediu que **166 das 582 reações do dataset têm
gatilho posicional**, e que nenhuma delas pede coordenada — pedem uma relação
binária ("within your reach") e um evento de movimento.

O plano relacional foi retirado junto com o resto, e está congelado em
[`HISTORICO.md`](HISTORICO.md). A questão é se ele deve voltar, sozinho.

**Consequência de não decidir:** quatro reações seguem impossíveis de disparar e
a bateria as declara "sem asserção"; a string `(Fase 3)` continua sendo impressa
em relatórios como referência a uma fase que não existe mais.

**As opções:** (1) trazer só a tarefa 1 do plano congelado (faixas + evento de
movimento) e medir o que ela destrava antes de decidir o resto; (2) fechar a
questão declarando as reações posicionais permanentemente fora de escopo e
trocar as sete citações de "Fase 3" no código por essa declaração; (3) manter em
aberto.

**Viraria:** emenda ao ADR-011. **Note que (2) também é uma decisão** — e é a
que desbloqueia a limpeza das strings no código, que hoje está parada esperando
esta resposta.

---

## Q-F — O tamanho do `agent.ts`

**Em jogo:** `gm/agent.ts` tem mais de 3.800 linhas e é o arquivo que toda
mudança de regra toca.

**Medido:** o `switch` de `executeTool` é cerca de 1.480 linhas e cada `case` é
autocontido. O bloco de reações + `strikeAt` + `enemySpellTurn` + os
resolvedores de turno formam ~540 linhas coesas, **sem acoplamento ao laço de
LLM**. As funções de construção do resumo mecânico já são puras e exportadas.

**As opções:** (1) extrair o resolvedor de turno não-jogador para um módulo
próprio (é o corte mais limpo e o de menor risco); (2) extrair também o `switch`,
uma tool por arquivo; (3) **decidir explicitamente que não se refatora**, e
registrar o porquê — arquivo grande com testes densos é um problema menor que um
refactor sem rede.

**Viraria:** ADR. Qualquer que seja a resposta, ela precisa estar escrita: hoje
o silêncio faz parecer descuido.

---

## Q-G — Prompt e engine discordam

**Em jogo:** o system prompt de regras manda o modelo usar `update_state` com
`hpDelta` positivo para descanso noturno. A engine **rejeita exatamente isso** e
manda usar `rest`.

Ou seja: o prompt ensina o modelo a fazer uma coisa que a engine recusa. Toda
vez que ele obedece ao prompt, gasta uma iteração do laço para levar um
`REJECTED`.

**A questão maior:** `prompts.ts` e as descrições em `tool-schemas.ts` são
**duas fontes** do que o modelo lê sobre as mesmas tools, e elas podem divergir
sem ninguém notar. A doutrina "fonte única" já foi aplicada ao *contrato de
argumentos*; não foi aplicada ao *texto*.

**As opções:** (1) só consertar a contradição do descanso; (2) fazer o prompt
derivar das descrições das tools, como o JSON Schema já deriva do zod; (3)
adicionar um teste que falhe quando o prompt instruir algo que a engine rejeita
(possível para os casos com guard nomeado).

**Viraria:** ADR pequeno + item de roadmap.

---

## Q-H — Código morto que é decisão não registrada

**Em jogo:** duas funções exportadas nunca são chamadas em produção.

- `advanceTurn` em `combat.ts`: o índice de turno fica sempre em zero, e a ordem
  real dos inimigos é reimplementada dentro de `resolveEnemyTurns`. Isso é
  consequência do desenho "uma mensagem = um turno" — que é uma **decisão**, e
  não está registrada em ADR nenhum.
- `removeEffect` em `active-effects.ts`: efeitos só saem por expiração.

**As opções:** (1) apagar as duas e registrar a decisão do turno num ADR; (2)
manter e documentar por que existem; (3) apagar sem registrar — que é como
chegamos aqui.

**Viraria:** ADR curto sobre a economia de turno. O ganho real não é remover
código: é que "uma mensagem = um turno" é uma escolha de produto forte e hoje
ninguém que chega ao projeto descobre que ela foi feita de propósito.

---

## Q-I — A UI bilíngue

**Em jogo:** a interface migrou para inglês, mas o Grimório da Memória ficou
para trás: diário, cronologia, feed do escriba e os estados vazios do grafo
ainda estão em português.

**Contexto da decisão anterior:** o jogo, a UI, os prompts e o brain são em
inglês; conversa, comentários, ADRs e commits em português. O Grimório é UI.

**As opções:** (1) migrar o que faltou; (2) declarar o Grimório como superfície
de ferramenta, não de jogo, e deixá-lo em português de propósito.

**Viraria:** nota no ADR de idioma (que ainda não existe — talvez deva).

---

## Q-J — A branch da imagem de cena

**Em jogo:** `feat/scene-image` está aberta, parada e **atrás da main**, com
resíduo compilado em `packages/server/dist/image/` e imagens em
`scene-images/`. Não há rota nem componente correspondente na main.

**Contexto:** a feature foi implementada e estacionada por decisão do usuário,
que priorizou continuidade de campanha.

**As opções:** (1) rebasear e reintegrar; (2) congelar formalmente, com uma nota
no roadmap dizendo o que ela contém e o que custaria trazer de volta; (3) fechar
o PR e apagar a branch, deixando o histórico do git como registro.

**Custo de não decidir:** a branch envelhece, e o resíduo na árvore confunde
quem procura a feature no código.

---

## Q-K — O `.env.example` incompleto

**Em jogo:** o código lê 13 variáveis de ambiente; o `.env.example` documenta 4.
As não documentadas incluem `BRAIN_PATH` e `BRAIN_DISABLED` — as duas que mais
importam para rodar uma bateria sem destruir a campanha do jogador.

A tabela completa está em [`ESTADO.md`](ESTADO.md).

**As opções:** (1) completar o `.env.example`; (2) completar **e** adicionar um
teste que falhe quando o código passar a ler uma variável que o exemplo não
documenta.

**Viraria:** item de roadmap trivial. Está aqui porque a opção 2 é a que impede
a recorrência, e vale a pergunta.

---

## Q-L — O gate da bateria é piso honesto?

**Em jogo:** a feat-audit é a régua do GM, e ela custa GPU. O gate atual está no
bloco de medições de [`ESTADO.md`](ESTADO.md).

**O incômodo, medido:** cerca de metade dos 75 cenários **não asseriu nada** — o
juiz declara honestamente que não tinha o que verificar, o que é muito melhor
que fingir aprovação, mas significa que "passou" ali quer dizer apenas "não
quebrou". E a cobertura de asserção **caiu** entre a penúltima e a última
rodada, sem que nenhum documento registrasse isso.

**As opções:** (1) tratar a **cobertura de asserção** como a métrica principal
do gate, e o veredito como secundário; (2) reduzir a bateria aos cenários que
asserem de fato, e medir o resto por outro meio; (3) manter e aceitar que a
bateria é uma rede grossa, com a `npm run sim` fazendo o trabalho fino.

**Viraria:** ADR sobre o que a bateria promete medir — e provavelmente muda a
forma do relatório.

---

## Como responder uma questão daqui

1. Meça o que falta medir. A questão traz o que já está medido; quase todas
   pedem um número a mais.
2. Escreva o ADR **antes** do código, com o gatilho de "revisitar quando". O
   número é atribuído na hora de escrever, nunca reservado antes — duas questões
   respondidas fora de ordem colidiriam.
3. Remova a questão deste arquivo e aponte o ADR novo no
   [índice](adr/README.md).
4. Se ela gerar trabalho, crie o item `W-NN` no [roadmap](ROADMAP.md).
