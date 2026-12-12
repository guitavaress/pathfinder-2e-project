# ADR-010 — Desambiguação de nome: a intenção vem da origem, não da inferência

> Migrado de `docs/DECISOES-E-CONTEXTO.md` em 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)).
> Texto preservado por recorte, sem reescrita. Os números aqui são **snapshot**
> da data em que foram medidos — o presente vive em [`../ESTADO.md`](../ESTADO.md).


**Data:** 2026-08-15 · **Status:** aceito, implementado na Fase 2.7

**Contexto.** 309 nomes do dataset existem em duas ou mais categorias, com
textos DIFERENTES — `Shake It Off` é reação em `actions` e feat de bárbaro em
`feats`; `Fly` é ação de voar e magia. O índice por nome é primeiro-ganha por
precedência de categoria, então o GM lia a errada em **47 dos 53** pares
`feats`×`actions` medidos (Jaccard < 0,6). Era a causa de FAILs na bateria.

**Decisão.** Três forças, nesta ordem, em `rules/sheet-lookup.ts`:

1. **Referência explícita** (uuid ou categoria). A paleta `@` da UI manda o
   documento que o JOGADOR escolheu; a engine fixa no turno (`session.turnRefs`,
   um turno só) e o `lookup_rule` consulta antes de qualquer coisa que o modelo
   tenha pedido. Sem casamento por nome, não há colisão possível.
2. **Portão da ficha.** Se o personagem nomeia exatamente um dos lados, aquele
   é o certo — decidido em código. Cobre **172 das 309** colisões (56%).
3. **Índice**, inalterado, para a prosa livre. Homônimos sempre LISTADOS.

**Por que não só (2), como o rascunho original propunha.** Porque 131 colisões
(42%) têm dois lados nomeáveis pela ficha: nenhum código as decide, só a
intenção. E porque a alternativa — precedência estática por categoria —
resolve **zero**: para `Shake It Off` a resposta certa depende da CLASSE do
personagem, não da categoria; precedência estática só muda de quem é o erro.

**Por que a referência não viaja como prosa.** Um marcador no texto ("Shake It
Off (feat)") depende de o modelo repassar a categoria à tool. Isso é prompt,
logo mitigação, e um 12B esquece — doutrina 1. A referência viaja **fora** da
conversa, no payload do turno, e a engine a aplica sozinha.

**Consequência honesta.** A paleta reduz a ambiguidade, não a elimina: texto
livre continua existindo e continua caindo no portão e no índice. E 6 colisões
não têm lado nenhum na ficha (bestiary, hazard) — ali quem escolhe é o modelo,
com os dois à vista.

**Efeito colateral que virou correção:** a nota de homônimo afirmava "esta é a
que o personagem usa" mesmo quando ninguém tinha decidido. Agora ela diz quando
a ficha NÃO decidiu. Era o estado mentindo (doutrina 4).

**Revisitar quando:** a bateria medir o caminho da paleta (hoje ela só exercita
prosa livre), ou se `lookupLocalRule` ganhar desambiguação semântica.


---

## Anexo — o rascunho de medição de 2026-08-14

> Este anexo era `docs/colisao-de-nomes.md`, um arquivo que **nenhum outro
> documento e nenhum ponto do código referenciava**. Foi absorvido aqui em
> 2026-08-22 (ver [ADR-013](0013-documentacao-por-tempo-verbal.md)) porque é a
> medição que originou esta decisão, e uma decisão sem a medição que a produziu
> é uma opinião.
>
> **Atenção ao ler a tabela "167 / 128 / 14" abaixo:** ela está errada **de
> propósito**. É o número do rascunho, antes de `deities` contar como categoria
> da ficha. Os números corretos são **172 / 131 / 6**, e estão no corpo do ADR.
> A tabela antiga fica porque mostra que a implementação corrigiu a estimativa
> — apagá-la esconderia isso.


> **DECIDIDO e IMPLEMENTADO em 2026-08-15** (Fase 2.7, ADR-010). O usuário
> escolheu o portão da ficha **e** acrescentou a peça que faltava: se a UI
> deixar o jogador apontar a habilidade, o `lookup_rule` sabe exatamente o que
> olhar e a ambiguidade morre na origem, antes do modelo. Foi assim que ficou —
> referência explícita primeiro, portão da ficha depois, índice por último.
>
> O texto abaixo é o rascunho original de 2026-08-14, preservado como registro
> do que se sabia na hora de decidir. Duas correções de medição vieram da
> implementação: com `deities` contando como categoria da ficha, os números
> são **172 / 131 / 6** (e não 167 / 128 / 14), e o portão que já existia no
> código cobria **73** dessas 172 — era feats-only.

## O problema, em um caso

`lookupLocalRule` indexa por nome exato com precedência de categoria
(`NAME_INDEX_ORDER`, com `actions` na frente de `feats`). Quando o mesmo nome
existe nas duas, a de `actions` ganha e a outra fica invisível.

```
Shake It Off (actions) → "Frequency once per day. Trigger You fail or critically
                          fail a saving throw against a condition…"
Shake It Off (feats)   → "You concentrate on your rage, overcoming fear and
                          fighting back sickness. Reduce your Frightened…"
```

São **habilidades diferentes** que dividem o nome. O GM pede a regra do feat do
bárbaro e recebe a reação de uma vez por dia. É a causa do FAIL do Shake it Off
na bateria — e do Shield Block.

## O tamanho real (medido no dataset @ 7.8.0)

| | |
|---|---|
| nomes distintos indexáveis | 27.077 |
| **colisões** (mesmo nome em 2+ categorias) | **309** (1,1%) |
| maiores pares | `feats ⟵ spells` 85 · `actions ⟵ feats` 50 · `equipment ⟵ feats` 26 |
| feats sombreados por actions | 53 |
| **destes, com texto DIVERGENTE** (Jaccard < 0,6) | **47** |

Os 6 restantes são o mesmo texto em dois lugares — colisão inofensiva. Os 47 são
o GM lendo a regra errada. Os mais divergentes: `Opportune Riposte` (0,00),
`Swim` (0,03), `Overdrive` (0,05), `Shake It Off` (0,05), `Quick Alchemy` (0,05),
`Shield Block` (0,06).

**Conclusão da medição: a colisão não é cosmética.** Onde ela acontece, erra em
~89% dos casos.

## As três opções que você levantou

| opção | o que resolve | o que não resolve |
|---|---|---|
| (a) expor homônimos no `lookupLocalRule` | o modelo vê os dois e escolhe pelo contexto | custa tokens em toda consulta; depende do modelo escolher certo |
| (b) só registrar | nada — vira telemetria | o GM continua lendo a regra errada |
| (c) precedência explícita por categoria | os casos em que uma categoria é sempre certa | **nenhum destes**: para `Shake It Off` a resposta certa depende da CLASSE do personagem, não da categoria. Precedência estática só muda de quem é o erro |

## O que eu recomendo, e por quê

**(a), com um portão determinístico antes: prefira o documento que a FICHA
nomeia.**

Se o personagem tem "Shake It Off" na lista de feats, o doc de `feats` é o certo
— e isso a engine decide em código, sem modelo. É o mesmo portão da doutrina 4
que já rejeita cura e item sem fonte, e que a T6.3 usa para disparar efeito.

Quanto isso cobre, medido:

| | colisões |
|---|---|
| **exatamente um lado é nomeável pela ficha** → decide em código | **167 (54%)** |
| 2+ lados nomeáveis → ambígua mesmo com ficha | 128 (41%) |
| nenhum lado na ficha (bestiary, hazard…) → o GM escolhe | 14 (5%) |

Então: **54% resolvidos deterministicamente**, e os outros 46% caem no (a) —
`lookupLocalRule` devolve o principal e LISTA os homônimos, para o modelo
desambiguar com o contexto da cena. O (b) fica embutido de graça: expor o
homônimo já é registrar.

Custo de tokens: só nas 309 consultas colidentes, e só uma linha extra
("também existe X em `feats`"). `homonymsOf(rec)` já existe em `dataset.ts` —
metade da peça está construída.

## Como eu mediria se funcionou

Os dois FAIL da bateria (`Shake it Off`, `Shield Block`) são o teste. O primeiro
deve virar PASS só com esta mudança; o segundo **não** — ele precisa de hardness
estruturado, que o importador ainda não guarda (verificado: os 115 docs
`docType: "shield"` vêm sem hardness/HP/BT).

---

## O que efetivamente foi construído (2026-08-15)

A opção (a) + portão da ficha, **mais** a paleta como quarta opção — que não
estava no rascunho porque veio do usuário depois:

| força | onde | resolve |
|---|---|---|
| referência explícita (uuid/categoria) | `sheet-lookup.ts`, `refs` no turno | tudo o que passa pela paleta, inclusive as 131 que a ficha não decide |
| portão da ficha, generalizado | `sheetCategoriesOf` | **172 (56%)**, em código |
| índice + homônimos listados | `lookupLocalRule` | o resto, com os dois lados à vista |

O `(b)` ficou embutido de graça: expor o homônimo já é registrar. O `(c)`
continua rejeitado — precedência estática não resolve nenhum destes casos.

**A previsão do rascunho sobre a bateria não foi testada.** O rascunho dizia
que `Shake it Off` deveria virar PASS só com esta mudança. Ele já vinha
passando antes da fase, porque o portão feats-only cobria justamente esse caso;
o que a fase acrescenta são as outras 99 colisões que a ficha decide e o
caminho da paleta — e **nenhum dos dois está na bateria hoje**, que manda prosa
direto ao servidor, sem `refs`. Medir isto exige cenários novos.
