# ADR-011 — Posição é RELAÇÃO, não geometria

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).


> **Fundido no [ADR-001](0001-nao-migrar-para-foundry-vtt.md) em 2026-12-12.** A restrição continua valendo por lá, e as reações com gatilho posicional ficam **fora de escopo** (questão Q-E). Este arquivo fica como registro das medições e do desenho relacional.

**Data:** 2026-08-15 · **Revisa:** a Fase 3 do ADR-003. **Preserva:** ADR-001.

**Status:** a **restrição** é aceita e vale; o **plano de fase** que ela
descrevia foi retirado no mesmo dia. Horas depois de escrito, o usuário decidiu
que a direção do roadmap da Fase 3 em diante não é a que ele imagina para o jogo,
e o plano inteiro foi congelado em [`../HISTORICO.md`](../HISTORICO.md). O que morre é
o cronograma; o que fica de pé é: **(a)** o projeto não vira VTT — geometria fina
é gatilho de mudança de produto, não de evolução (ADR-001); **(b)** as medições
abaixo, que qualquer proposta posicional futura herda em vez de refazer; **(c)**
o desenho relacional (faixas + evento de movimento + relação derivada), como
**referência de COMO fazer**, caso posição volte à mesa — não como fila de
tarefas aprovada.

**Contexto — o roadmap contradizia um ADR.** A Fase 3 do ADR-003 ("combate
posicional + geração procedural") tinha como terceira tarefa *"camada tática no
HUD: render de grid + tokens"*. O ADR-001 recusou migrar para o Foundry e
registrou que a decisão só se revisita quando o objetivo virar *"a experiência
visual completa de VTT (mapa/token/grid tático maduro)"* — e que aí é **mudar de
produto, não evoluir este**. O roadmap portanto carregava, escrita, a coisa que o
ADR-001 recusou. Sinalizado pelo usuário em 2026-08-15.

**A medição que decidiu.** Antes de reescrever, medimos o que a geometria
compraria de verdade.

*Vocabulário posicional nos 16.671 rule elements:* `cover` 35, `range-increment`
28, `forced-movement` 21, `flanking.canFlank/flankable` 18, **`target:distance`
11**. Excluindo `terrain:*` (68, exploração) e `off-guard` (84, condição que a
engine já tem), a família posicional inteira vale **~113 REs — menos de 1%**.
Para escala: a Fase 2.6 sozinha moveu +2.491 alcançáveis, e `ItemAlteration`,
hoje sem leitor, tem 1.714 — **quinze vezes toda a geometria**. Como "regras
como dados", o grid é o pior investimento disponível.

*Reações:* das 582 do dataset, **166 (29%) têm gatilho posicional** — o maior
buraco estrutural que sobrou depois da Fase 2.6. Mas ao ler o que elas pedem, a
geometria não aparece. As quatro que a bateria declara bloqueadas:

| reação | gatilho literal do dado |
|---|---|
| Reactive Strike | "A creature **within your reach** … or **leaves a square**" |
| Stand Still | "A creature **within your reach** uses a move action…" |
| Disrupt Prey | "Your hunted prey is **within your reach**, and it uses…" |
| Goblin Scuttle | "An ally **ends a move action adjacent to you**" |

Nenhuma pede coordenada. Todas pedem **uma relação binária** (ao alcance?
adjacente?) e **um evento de movimento**. Das 166, 41 pedem adjacência binária e
54 pedem evento de movimento; mesmo as 53 que dizem "within N feet" são
respondíveis por faixa.

**Decisão (o desenho, hoje sem fase associada).** Se posição voltar à mesa, ela é
**relacional, sem grid**: o estado é a
relação, não a coordenada. Faixas (`engaged`/`near`/`far`) no `Combatant`, o
`Stride` como ação discreta que muda faixa **emitindo um evento de movimento**
(o gancho que hoje não existe), adjacência/alcance/flanqueamento/cobertura
derivados, e as reações posicionais disparando em código no molde do
`triggerEnemyReactions`. O HUD mostra as relações como **texto/badge**: zero
render espacial. A geração procedural sai da fase (vira fase própria, medida
pelo próprio mérito).

**Por que isto NÃO é meio-Foundry.** É theater of mind com estado estruturado —
o modelo continua narrando "você avança sobre o goblin"; a engine registra
`engaged(jogador, goblin)`. A Régua fica satisfeita (a regra posicional roda em
código, não na inferência) sem importar o modelo espacial de uma VTT.

**Consequência honesta — o que fica de fora, por escolha:** contagem exata de
alvos de área (quantos o fireball pega vira função da faixa/grupo, aproximação
DECLARADA), economia de movimento em pés, elevação, terreno difícil, e as 68 REs
de `terrain:*`. Se um dia isso importar de verdade, esse é o gatilho honesto
para reabrir o ADR-001 — e aí como mudança de produto, com os olhos abertos.

**Consequência de ordem (o que sobreviveu à retirada do plano).** As Fases 2.8
(dano correto na arma) e 2.9 (a bateria voltar a medir) seguem no roadmap vivo, e
o motivo delas independe de posição: **a régua parou de medir** — a bateria não
enxerga a Fase 2.6 nem a 2.7 — e mecânica nova sem evidência foi exatamente como
as duas últimas fases entraram. Evidência antes de mais mecânica, venha o que
vier depois.

**Revisitar quando:** posição voltar à mesa numa proposta nova. Aí este ADR é o
ponto de partida (medições + desenho relacional), não um documento a refazer.

