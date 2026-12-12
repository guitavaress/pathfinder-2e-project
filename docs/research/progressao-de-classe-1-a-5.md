# Progressão de classe do nível 1 ao 5: quanto é dado

**Data:** 2026-12-12 · **Tipo:** censo (pesquisa, sem código do jogo) ·
**Ticket:** "Quanto da progressão de classe do nível 1 ao 5 é dado"

**Ref medida:** `foundryvtt/pf2e`, tag `7.8.0` (commit `1465f719`, "Release
Notes 7.8.0", 2025-12-03). É a mesma ref do importador
(`PF2E_GIT_REF ?? "7.8.0"`, `packages/server/scripts/import-pf2e.ts:33`) e do
dataset gerado (`manifest.json` → `"ref": "7.8.0"`, 27 docs do tipo `class`).

**pf2e-mcp lido em:** `rjenks/pf2e-mcp@884ba8ab` (branch `main`, último push
em 2026-12-10). Ele não fixa ref: sempre baixa a release `pf2e-X.Y.Z` mais nova
(`ingestion/source.py`). Hoje essa release é a `pf2e-8.7.2`. Ou seja, o que ele
corrige pode já ter mudado em relação à nossa 7.8.0. A seção 5 diz caso a caso.

---

## Resumo

**A progressão de classe do 1 ao 5 está quase toda no dado do Foundry, em
forma legível por máquina, mas quase nada dela chega ao nosso dataset.** O
documento de classe tem 14 campos estruturados de progressão, e o importador
não guarda nenhum. Dos aumentos de proficiência dos níveis 2 a 5, 38 de 40 estão
em campo estruturado, mas 34 deles ficam num campo que não é rule element e que
nenhum código da engine lê. Os slots de magia só existem numa tabela HTML de um
journal que o importador descarta inteiro.

| pergunta | resposta curta | recomendação (uma frase) |
|---|---|---|
| 1. A progressão está em campo estruturado? | **Sim, toda a espinha:** `items` (feature → nível *por classe*), `hp`, `keyAbility`, proficiências iniciais, as 5 listas de níveis de feat/aumento. O importador guarda 0 dos 14 campos. | Importar o documento de classe inteiro, principalmente `items` e `hp`, porque é dado que já baixamos e jogamos fora. |
| 2. Proficiência por RE ou por prosa? | Nos níveis 2–5 (27 classes): 40 de 64 entradas mexem em proficiência. **34 via `system.subfeatures.proficiencies`** (campo estruturado, *não* RE), 9 com RE de rank (7 delas junto com `subfeatures`), 2 via opção de subclasse, **2 só em prosa**. | A subida deve ler `subfeatures.proficiencies` como fonte principal e `ActiveEffectLike`/`MartialProficiency` como complemento, e declarar as 2 de prosa. |
| 3. Slots de magia em forma legível? | **Só no journal `Classes`**, como `<table>` HTML (11 conjuradores), com anotações (`2*`, `2+2`) e ajustes que só existem em prosa (Divine Font, curriculum do Wizard). Nenhum item carrega slots. | Extrair a tabela do journal no import como dado, e codificar os ajustes de prosa à mão com teste de conformidade (o mesmo regime do `skill-actions.ts`). |
| 4. Que chaves a mais? Quantas dependem de `ChoiceSet`? | Além do que a engine lê: `subfeatures.proficiencies` (não é RE), `ActiveEffectLike` (path `*.rank`), `MartialProficiency`, `ChoiceSet` e `GrantItem` com uuid-template. **39 das 168 entradas 1–5** dependem de escolha (32 no nível 1; 7 nos níveis 2–5). | A subida precisa de 4 leitores novos, e o gabarito deve exigir duas coisas: que a ficha importada registre a subclasse do nível 1 (sem a doutrina, o Cleric não chega ao 3) e que a subida peça ao jogador as escolhas dos níveis 2–5 (no lote, o grupo de arma do Fighter e a bênção do Champion). |
| 5. O que o pf2e-mcp escreve à mão? | Slots de Magus/Summoner, `Nature` do Ranger, perícias por divindade/subclasse, níveis de aumento de atributo, teto de rank de perícia, HP por nível de feat. **Na 7.8.0 só parte disso é lacuna de dado.** | Copiar à mão só a regra do core que está fora do dado (aumentos de atributo no 5, teto de rank de perícia por nível); Ranger/Nature não é lacuna na 7.8.0, e Magus/Summoner é questão de versão. |

**Para a campanha com conjurador:** na 7.8.0, Magus, Psychic, Summoner e
Thaumaturge ainda são as versões **pré-Remaster** (`publication.remaster:
false`). Dos 11 conjuradores com slot do lote, os outros 8 estão em versão
Remaster: Wizard, Cleric, Sorcerer, Bard, Druid, Witch, Oracle e Animist.

---

## Método

1. **Fonte primária.** Clone esparso de `foundryvtt/pf2e` na tag `7.8.0`
   (`packs/classes`, `packs/classfeatures`, `packs/feats`, `packs/journals`,
   `src/`), o mesmo pacote que `npm run data:pf2e` baixa. Leitura só no
   scratchpad, fora do repositório.
2. **Censo.** Para cada uma das 27 classes, cada entrada de
   `system.items` com `level ≤ 5` foi resolvida até o documento de feature
   (uuid `Compendium.pf2e.classfeatures.Item.<nome>`; 168 de 168 resolveram).
   Em cada feature registrei: as chaves de `system.rules`;
   `system.subfeatures.proficiencies`; `ActiveEffectLike` cujo `path` termina
   em `.rank`; `MartialProficiency`; `ChoiceSet`; `GrantItem` com uuid-template
   (`{…}`). Também registrei se a prosa (`description.value`) anuncia aumento de
   proficiência, por regex. Os predicados `class:<slug>` foram avaliados para a
   classe da linha (o `Weapon Expertise` só dá `martial` a 6 classes).
3. **Subclasses.** Os `ChoiceSet` com filtro `item:tag:<x>` foram expandidos
   para todos os docs de `classfeatures`/`feats` com aquele `otherTag`,
   medidos do mesmo jeito.
4. **Prosa.** Toda feature sem mecanismo estruturado cuja prosa fala em
   `trained in`, `expert`, `proficiency rank`… foi **revista à mão** (lista na
   seção 2). A segunda passada achou um caso que a primeira regex perdeu
   ("expert proficiency in Warfare Lore"). Por isso a contagem de "só prosa" é um
   **mínimo**.
5. **Código do sistema.** Li o `src/` da mesma tag para saber quem aplica cada
   campo: `item/class/document.ts`, `item/feat/document.ts`,
   `item/deity/document.ts`, `actor/character/document.ts`,
   `item/spell/document.ts`.
6. **Nosso lado.** `import-pf2e.ts` (o que o import guarda),
   `data/pf2e/generated/classes.json` e `feats.json` do checkout principal
   (só leitura), e `rules/coverage.ts`/`rules/granted.ts` (o que a engine lê).
7. **pf2e-mcp.** Arquivos lidos via `gh api …/contents?ref=884ba8ab`. Nada foi
   instalado nem executado.

**Unidade de contagem:** "entrada" é uma linha de `system.items` de uma classe.
Uma feature compartilhada (como `Reflex Expertise`, que está em várias classes)
conta uma vez por classe. Total: 520 entradas (níveis 1–20) e **168 nos níveis
1–5**: 104 no nível 1, 33 no 3 e 31 no 5. **Nenhuma classe ganha feature de
classe nos níveis 2 e 4**: esses níveis só dão feats e, no Rogue, aumento de
perícia.

**O nível 1 vem do Pathbuilder** (a ficha importada), então o que a subida
precisa *somar* são os níveis 2–5. As contagens trazem os dois recortes.

---

## 1. O documento de classe bruto e o que o importador descarta

O `system` de um documento `class` na 7.8.0 (schema em
`src/module/item/class/data.ts`; aplicação em `class/document.ts`,
`prepareActorData`):

| campo | o que é | exemplo (Wizard) | importador guarda? |
|---|---|---|---|
| `items` | **feature → nível, por classe**: `{level, name, uuid}` | 15 entradas; `Reflex Expertise` no nível 5 | **não** |
| `hp` | HP por nível da classe | `6` | **não** |
| `keyAbility.value` | atributo-chave (ou opções) | `["int"]` | **não** |
| `perception` | rank inicial de Percepção (0–4) | `1` | **não** |
| `savingThrows` | rank inicial de Fort/Ref/Will | `1/1/2` | **não** |
| `attacks` | rank inicial simple/martial/advanced/unarmed/other | simple 1, unarmed 1 | **não** |
| `defenses` | rank inicial unarmored/light/medium/heavy | unarmored 1 | **não** |
| `spellcasting` | rank inicial de conjuração | `1` | **não** |
| `trainedSkills` | perícias fixas + nº de livres | `["arcana"]` + 2 | **não** |
| `ancestryFeatLevels` | níveis de feat de ancestralidade | 1, 5, 9… | **não** |
| `classFeatLevels` | níveis de feat de classe | 2, 4, 6… | **não** |
| `generalFeatLevels` | níveis de feat geral | 3, 7, 11… | **não** |
| `skillFeatLevels` | níveis de feat de perícia | 2, 4, 6… | **não** |
| `skillIncreaseLevels` | níveis de aumento de perícia | 3, 5, 7… | **não** |
| `rules` | rule elements da própria classe | `[]` (5 classes têm) | sim |
| `description` | prosa | — | sim (como `text`, limpo) |

`classes.json` gerado tem só `name, category, traits, level, rarity, text,
source, uuid, docType, pack, rules, actionType, actionCost`. O `toRecord` do
importador (`import-pf2e.ts`) não tem ramo para `type === "class"`, então todo o
`system` acima, menos `rules` e `description`, cai fora.

**Três fatos que tornam o descarte caro:**

- **O nível por classe só existe no documento de classe.** Em 78 das 520
  entradas (5 das 168 nos níveis 1–5), o nível em que a classe ganha a feature
  difere do `system.level` do próprio doc da feature. Exemplo: `Reflex
  Expertise` tem `level 3` no doc, mas o Wizard a ganha no 5. O doc da feature
  não substitui o `items` da classe.
- **O doc da feature chega inteiro.** As features de classe são `type: feat`
  com `category: classfeature` e vão para `feats.json` com `rules` **e**
  `subfeatures` (o importador guarda `subfeatures` verbatim). No dataset gerado,
  320 docs têm `subfeatures.proficiencies` (179 são `classfeature`). Mas **nenhum
  código da engine lê `subfeatures`**: a única menção em `packages/*/src` é a
  declaração do tipo em `rules/dataset.ts:56-57`.
- **O journal de classes é descartado inteiro.** `toRecord` exige
  `doc.type`, e um `JournalEntry` não tem esse campo (os 7 arquivos de
  `packs/journals` têm `type` indefinido). Então o import os conta como
  metadocumento e segue. É lá que mora a tabela de slots (seção 3).

---

## 2. Aumentos de proficiência: rule element, campo estruturado ou prosa

Na 7.8.0 a proficiência sobe por **cinco** caminhos, e só dois deles são rule
element:

| caminho | onde | quem aplica no Foundry | semântica |
|---|---|---|---|
| A. campos do doc de classe | `perception`, `savingThrows`, `attacks`, `defenses`, `spellcasting`, `trainedSkills` | `class/document.ts`, `prepareActorData` | `Math.max` (baseline do nível 1) |
| B. `system.subfeatures.proficiencies` | doc da feature | `feat/document.ts`, laço "Proficiency-rank increases" | `Math.max`. Chaves: `perception`, `spellcasting`, saves, categorias de arma e de armadura, slug de classe (= CD de classe). **Não cobre perícia.** |
| C. RE `ActiveEffectLike` | `path` `system.skills.<x>.rank`, `system.proficiencies.attacks.<x>.rank`, `…defenses…` | motor de RE | `mode: "upgrade"` em todos os casos medidos |
| D. RE `MartialProficiency` | cria categoria nova (grupo de arma, armas de fogo) | motor de RE | rank fixo ou fórmula |
| E. prosa | `description` | ninguém | — |

**Consequência para deltas:** A, B e C são *max/upgrade*, logo idempotentes.
Aplicar de novo um aumento que a ficha do Pathbuilder já traz não muda nada. Isso
casa com o não-duplo-cômputo do ADR-008: somar um delta "upgrade" sobre a ficha
exportada não conta duas vezes.

### Contagem: as 27 classes

| recorte | entradas | mexem em proficiência | só B (`subfeatures`) | só C/D (RE) | B + RE | via opção de subclasse | **só prosa** |
|---|---|---|---|---|---|---|---|
| níveis 1–5 | 168 | 49 | 27 | 3 | 7 | 7 | 5 |
| nível 1 | 104 | 9 | 0 | 1 | 0 | 5 | 3 |
| **níveis 2–5** | **64** | **40** | **27** | **2** | **7** | **2** | **2** |

Nos níveis 2–5: **34 de 40 dependem de B**, 9 têm RE (7 delas junto com B),
2 só existem na opção de subclasse escolhida e 2 só em prosa. O dado cobre
**38 de 40** (95%).

O nível 1 conta pouco proficiência nas features porque o baseline vem do
caminho A, o doc de classe. O nível 1 é justamente o que o Pathbuilder já
entrega.

**As 2 de RE puro nos níveis 2–5:** `Fighter Weapon Mastery` (nível 5;
`ChoiceSet` de grupo de arma + 2× `MartialProficiency`) e `Expert Overdrive`
(Inventor 3; `ActiveEffectLike` `system.skills.crafting.rank = 2`).

**As 7 com B + RE:** `Weapon Expertise` no nível 5 de 6 classes. `subfeatures`
dá `simple`/`unarmed`, e um `ActiveEffectLike` com predicado `class:` dá
`martial` só para Champion, Exemplar, Guardian, Investigator, Magus e
Swashbuckler. A sétima é `Gunslinger Weapon Mastery`.

### As 5 entradas só em prosa (níveis 1–5), revistas à mão

| classe | nível | feature | o que a prosa concede | observação |
|---|---|---|---|---|
| Champion | 1 | Deity (Champion) | perícia divina da divindade | o doc de divindade tem `system.skill`, mas **nem RE nem código do sistema a aplica**: `deity/document.ts` só a copia para `details.deities.primary` |
| Cleric | 1 | Deity (Cleric) | idem | idem |
| Thaumaturge | 1 | Esoteric Lore | trained em Esoteric Lore; **expert no 3**, master no 7 (prosa) | Lore não tem chave em `subfeatures` |
| Commander | 3 | Warfare Expertise | expert em Warfare Lore | `subfeatures.proficiencies` vazio |
| Summoner | 5 | Eidolon Unarmed Expertise | o *eidolon* vira expert em ataque desarmado | proficiência do companheiro, não do PC |

As 7 "via opção de subclasse" são features-mãe cuja prosa diz "o skill listado"
e cujo mecanismo está no doc da opção: `Druidic Order`, `Mystery`,
`Bloodline Spells`, `Swashbuckler's Style`, `Root Epithet` (nível 3), `First
Doctrine` e `Second Doctrine` (nível 3). No Cleric, `Second Doctrine` é um
`GrantItem` com uuid-template `{actor|flags.pf2e.cleric.secondDoctrine}`. A
doutrina escolhida grava esse flag, e o alvo (`Second Doctrine (Warpriest)`,
`… (Cloistered Cleric)`) carrega `subfeatures`: `martial: 1` no Warpriest e
`fortitude: 2` no Cloistered.

**Opções de subclasse do primeiro lote:** 132 opções distintas, **73 com
proficiência estruturada**, quase todas `ActiveEffectLike` de perícia
(`system.skills.<x>.rank = 1`): ordens do Druid, mistérios do Oracle,
linhagens do Sorcerer, patronos da Witch, eidolons do Summoner, rackets do
Rogue. Os predicados dessas RE só excluem casos de arquétipo (`not:
feat:order-explorer:…`, `not: parent:granter:slug:crossblooded-evolution`). Para
a progressão pura de classe, o ramo padrão se aplica.

**Perícia não sobe por feature de classe nos níveis 2–5 do lote.** O que sobe
é o *aumento de perícia*, que é escolha do jogador nos níveis de
`skillIncreaseLevels`: 3 e 5 na maioria das classes, todo nível a partir do 2 no
Rogue.

### Progressão escondida dentro de feature do nível 1

Nove features dos níveis 1–5 trazem RE com predicado de nível ou fórmula com
`@actor.level`. A subida não ganha feature nova, mas o valor muda:
`Sneak Attack`, `Deny Advantage` (Rogue), `Strategic Strike` e `Keen
Recollection` (Investigator), `Precise Strike` e `Vivacious Speed`
(Swashbuckler), `Incredible Movement` (Monk), `Guardian's Armor`, `Familiar
(Witch)`. Some-se a isso a prosa com degrau de nível dentro de feature do nível 1
(Divine Font 4 → 5 slots no nível 5, Esoteric Lore expert no 3).

---

## Tabela por classe: primeiro lote

Fonte: doc de classe e features na 7.8.0. "2–5" lista as entradas de
`system.items` nos níveis 3 e 5 (não há feature de classe nos níveis 2 e 4).
Mecanismo: **B** = `subfeatures.proficiencies`, **RE** = `ActiveEffectLike`
de rank ou `MartialProficiency`, **TPL** = `GrantItem` com uuid-template,
**CS** = `ChoiceSet`. Comum a todos os 15: feat de ancestralidade nos níveis 1 e
5; feat geral no 3; aumento de atributo no 5 (código, ver seção 5).

| classe | HP/nível | atributo-chave | feat de classe ≤5 | feat de perícia ≤5 | aumento de perícia ≤5 | entradas 2–5 (mecanismo) | slots 1º/2º/3º no nível 5 (journal) |
|---|---|---|---|---|---|---|---|
| Fighter | 10 | Str/Dex | 1, 2, 4 | 2, 4 | 3, 5 | 3 Bravery (B: will 2) · 5 Fighter Weapon Mastery (CS + RE) | — |
| Rogue | 8 | Dex¹ | 1, 2, 4 | 1–5 | 2, 3, 4, 5 | 3 Deny Advantage (sem prof.) · 5 Weapon Tricks (B) | — |
| Champion | 10 | Str/Dex | 1, 2, 4 | 2, 4 | 3, 5 | 3 Blessing of the Devoted (CS + TPL) · 5 Weapon Expertise (B + RE) | — |
| Monk | 10 | Str/Dex | 1, 2, 4 | 2, 4 | 3, 5 | 3 Incredible Movement, Mystic Strikes · 5 Expert Strikes (B), Perception Expertise (B) | — |
| Wizard | 6 | Int | 2, 4 | 2, 4 | 3, 5 | 5 Reflex Expertise (B) | 3/3/2 (+ curriculum, prosa) |
| Cleric | 8 | Wis | 2, 4 | 2, 4 | 3, 5 | 3 Second Doctrine (TPL → B da doutrina) · 5 Perception Expertise (B) | 3/3/2\* (+ Divine Font, prosa) |
| Sorcerer | 6 | Cha | 2, 4 | 2, 4 | 3, 5 | 3 Signature Spells · 5 Magical Fortitude (B) | 4/4/3 |
| Bard | 8 | Cha | 2, 4 | 2, 4 | 3, 5 | 3 Reflex Expertise (B), Signature Spells | 3/3/2 |
| Druid | 8 | Wis | 2, 4 | 2, 4 | 3, 5 | 3 Fortitude Expertise (B), Perception Expertise (B) · 5 Reflex Expertise (B) | 3/3/2 |
| Witch | 6 | Int | 2, 4 | 2, 4 | 3, 5 | 5 Magical Fortitude (B) | 3/3/2 |
| Oracle | 8 | Cha | 2, 4 | 2, 4 | 3, 5 | 3 Signature Spells | 4/4/3 |
| Psychic² | 6 | *(vazio)*³ | 2, 4 | 2, 4 | 3, 5 | 3 Signature Spells · 5 Clarity of Focus, Precognitive Reflexes (B) | 2/2/1 |
| Animist | 8 | Wis | 2, 4 | 2, 4 | 3, 5 | 3 Fortitude Expertise (B) | 2+1/2+1/1+1 |
| Magus² | 8 | Str/Dex | 2, 4 | 2, 4 | 3, 5 | 5 Reflex Expertise (B), Weapon Expertise (B + RE) | –/2/2 (pré-Remaster) |
| Summoner² | 10 | Cha | 2, 4 | 2, 4 | 3, 5 | 3 Shared Vigilance (B), Unlimited Signature Spells · 5 Eidolon Unarmed Expertise (**prosa**) | –/2/2 (pré-Remaster) |

¹ O racket troca o atributo-chave por `subfeatures.keyOptions` no doc da
opção (Ruffian → Str, Mastermind → Int, Scoundrel → Cha, Eldritch Trickster →
Int/Cha/Wis). ² Versão pré-Remaster na 7.8.0. ³ O Psychic tem
`keyAbility.value: []`; o atributo vem do `keyOptions` da mente subconsciente.

**Primeiro lote, níveis 2–5:** 31 entradas, 21 mexem em proficiência. São 16 só
B, 1 só RE (Fighter Weapon Mastery), 2 B + RE (Weapon Expertise de Champion e
Magus), 1 via subclasse (Second Doctrine) e 1 só prosa (Eidolon Unarmed
Expertise, que é do eidolon). Nos níveis 1–5 o lote tem 94 entradas: 27 mexem em
proficiência, 3 só em prosa (as duas Deity e a Eidolon) e 24 dependem de escolha.

---

## 3. Slots de magia

**Onde está:** em lugar nenhum dos itens. O `system.spellcasting` do doc de
classe é só o rank inicial de conjuração (`ProficiencyRankField`). Os
`spellcastingEntry` têm `system.slots.slotN.max` preenchido pelo usuário. Não há
tabela de slots no `src/` da 7.8.0: busquei `slots` em todo o `src/module` e só
achei o consumo do que já está na entrada.

**O único lugar legível por máquina** é o journal `packs/journals/classes.json`
(`JournalEntry` "Classes", 29 páginas). A página de cada um dos 11 conjuradores
tem um `<table>` "Spells per Day" com 20 linhas (nível) e colunas
`Cantrips | 1st … 10th`. As features de conjuração apontam para ele em prosa ("as
shown in Cleric Spells per Day table above"). Níveis 1–5:

| classe | nível 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Wizard, Druid, Witch, Bard | 5 · 2 | 5 · 3 | 5 · 3/2 | 5 · 3/3 | 5 · 3/3/2 |
| Cleric | 5 · 2\* | 5 · 3\* | 5 · 3/2\* | 5 · 3/3\* | 5 · 3/3/2\* |
| Sorcerer, Oracle | 5 · 3 | 5 · 4 | 5 · 4/3 | 5 · 4/4 | 5 · 4/4/3 |
| Psychic | 3\* · 1 | 3\* · 2 | 3\* · 2/1 | 3\* · 2/2 | 3\* · 2/2/1 |
| Animist | 2+2 · 1+1 | 2+2 · 2+1 | 2+2 · 2+1/1+1 | 2+2 · 2+1/2+1 | 2+2 · 2+1/2+1/1+1 |
| Magus, Summoner | 5 · 1 | 5 · 2 | 5 · 2/1 | 5 · 2/2 | 5 · –/2/2 |

(formato: truques · slots 1º/2º/3º)

**O que um parser precisa tratar:**

- **Anotações na célula:** `*` (Cleric: a fonte divina; Psychic: os psi
  cantrips) e `a+b` (Animist: slots de animista + slots de aparição).
- **Ajustes que só existem em prosa:** Divine Font dá **+4 slots** do rank
  mais alto no nível 1 e **+5 no nível 5** ("At 5th level, the number of
  additional slots increases to 5"). A escola arcana do Wizard dá um slot de
  curriculum por rank ("You gain additional spells and spell slots from the
  curriculum"). O repertório dos espontâneos cresce "each time you get a spell
  slot", também em prosa.
- **Magus/Summoner pré-Remaster:** na 7.8.0 a linha do nível 5 perde os
  slots de 1º rank (`– | 2 | 2`). Isso é coerente com a feature da própria ref
  (`Arcane Spellcasting (Magus)`, *Secrets of Magic*: "no more than two spell
  slots of your highest rank and … two spell slots of 1 rank lower"). Não é
  defeito de dado *nesta* ref (ver seção 5).
- **Foco:** o máximo de pontos de foco não está em dado. O
  `spell/document.ts:656` soma +1 por magia de foco possuída. Exceção:
  `Psi Cantrips and Amps` fixa `system.resources.focus.max = 2` por
  `ActiveEffectLike`.

---

## 4. Chaves de RE que a subida exige, e a dependência de `ChoiceSet`

**O que a engine lê hoje:** `CONSUMED_KEYS = {FlatModifier, Resistance,
Weakness, Immunity}` (`rules/coverage.ts:41`), mais `GrantItem` **só com uuid
literal** (`rules/granted.ts`): o uuid-template é pulado e fica declarado.

**Chaves nas entradas dos níveis 2–5 (27 classes) que a engine não lê**, por
número de entradas que as contêm:

| chave | entradas 2–5 | a subida precisa? | por quê |
|---|---|---|---|
| *(não é RE)* `subfeatures.proficiencies` | 34 | **sim — o principal** | 34 dos 40 aumentos de proficiência |
| `ActiveEffectLike` | 10 | **sim, só `path` `*.rank`** | paths nos 2–5: `attacks.martial.rank` ×6, três de armas de fogo, `skills.crafting.rank` ×1. Os outros dois (`resources.focus.max`, `attributes.flanking.offGuardable`) não são proficiência |
| `ChoiceSet` | 5 | **sim** | Fighter Weapon Mastery (grupo de arma), Blessing of the Devoted, Root Epithet, Gate's Threshold, Second Implement |
| `GrantItem` com uuid-template | 6 | **sim** | `{item\|flags.pf2e.rulesSelections.<x>}` e `{actor\|flags.pf2e.cleric.<n>Doctrine}`/`{actor\|flags.pf2e.alchemist.fieldDiscovery}` |
| `MartialProficiency` | 1 | **sim** | Fighter Weapon Mastery |
| `CriticalSpecialization` | 14 | não para a subida | efeito de crítico que *chega* no nível 5, mecânica de combate nova |
| `ItemAlteration` | 12 | não | as 24 ocorrências são `property: description` (11) ou `traits` (13): texto por classe, cosmético |
| `AdjustModifier` | 3 | não | combate |
| `AdjustDegreeOfSuccess` | 1 | não | combate (Bravery) |

**Os 4 leitores novos que a subida pede:** `subfeatures.proficiencies`,
`ActiveEffectLike` restrito a `*.rank` com `mode: upgrade`,
`MartialProficiency`, e o par `ChoiceSet` → `GrantItem`-template (resolver a
escolha registrada). `subfeatures.keyOptions` (atributo-chave do Rogue e do
Psychic) é um quinto campo não-RE, mas só importa no nível 1.

**Dependência de escolha:**

| recorte | entradas | com `ChoiceSet` | com `GrantItem`-template | **com um dos dois** |
|---|---|---|---|---|
| níveis 1–5, 27 classes | 168 | 36 | 37 | **39** |
| nível 1 | 104 | 31 | 31 | 32 |
| níveis 2–5 | 64 | 5 | 6 | **7** |
| primeiro lote, 1–5 | 94 | — | — | 24 |
| primeiro lote, 2–5 | 31 | — | — | **3** (Fighter Weapon Mastery, Blessing of the Devoted, Second Doctrine) |

Há 32 `ChoiceSet` de subclasse (filtro `item:tag:<x>`) em 29 entradas. As
escolhas de subclasse do lote (racket, doctrine, bloodline, muse, order, mystery,
patron, school, thesis, practice, mind, hybrid study, eidolon) acontecem no
**nível 1**. Para elas a subida não pergunta nada: só precisa **saber qual foi**.
O caso crítico é o Cleric, porque sem a doutrina o `Second Doctrine` do nível 3
não resolve. **Cinco escolhas caem nos níveis 2–5**, e nelas a subida precisa
*pedir* a escolha ao jogador: `Fighter Weapon Mastery` (grupo de arma, nível 5)
e `Blessing of the Devoted` (Champion 3), no lote; `Root Epithet` (Exemplar 3),
`Gate's Threshold` (Kineticist 5) e `Second Implement` (Thaumaturge 5), fora
dele.

---

## 5. O que o pf2e-mcp escreve à mão, e se é lacuna na 7.8.0

| onde (pf2e-mcp@884ba8ab) | o que codifica à mão | é lacuna do dado na 7.8.0? |
|---|---|---|
| `server/class_skills.py` `MISSING_FIXED_SKILLS = {"ranger": ["nature"]}` | Ranger treinado em Nature ("Nothing else in the class item grants Nature -- no rule element") | **Não.** Na 7.8.0 o próprio doc de classe do Ranger tem `system.rules: [ActiveEffectLike system.skills.nature.rank = 1, predicate not:feature:vindicator]`. A lacuna é do leitor dele, que não lê `rules` do doc de classe. Nós guardamos esse `rules`. |
| `server/class_skills.py` `CONDITIONAL_SKILLS` | perícia "determinada" por divindade (Champion, Cleric), ordem (Druid), racket (Rogue), linhagem (Sorcerer) | **Só a da divindade.** Ordem, racket e linhagem carregam `ActiveEffectLike` de perícia no doc da opção. A perícia da divindade está em `deity.system.skill`, que nada aplica. Só afeta o nível 1. |
| `ingestion/build.py` `_parse_spell_slot_table` | lê a tabela "Spells per Day" do journal `Classes` ("no compendium item anywhere carries this as structured data") | **Sim**, confirma a seção 3: o slot só existe no journal |
| `ingestion/build.py` `_CUMULATIVE_SLOT_CLASSES = {"magus","summoner"}` + `_remaster_slot_table()` | tabela de slots Remaster reconstruída à mão, porque o journal "is pre-Remaster" | **Não nesta ref.** Na 7.8.0 as próprias classes Magus e Summoner são pré-Remaster (`publication.remaster: false`, *Secrets of Magic*), e o journal é coerente com elas. Vira lacuna quando a ref sobe para a versão Remaster dessas classes. |
| `ingestion/build.py` `_insert_item_proficiency_grants` | lê `system.subfeatures.proficiencies` ("a structured field distinct from `system.rules` … Foundry's own actor-preparation code reads this field directly") | não é remendo: é o mesmo achado da seção 2 |
| `server/character_replay.py` `_DYNAMIC_SUBCLASS_TAGS = {cleric, alchemist}` + `_DYNAMIC_GRANT_RE` | segue o uuid-template `{actor\|flags.system.<classe>.<x>}` até a feature concreta da subclasse | **Não** (o dado está lá, indireto). Atenção: na ref dele o namespace é `flags.system.*`; na 7.8.0 é `flags.pf2e.*`. Um leitor de template é **por ref**. |
| `server/build_tools.py` `ABILITY_BOOST_LEVELS = (5, 10, 15, 20)` | níveis de aumento de atributo | **Sim, mas o Foundry também codifica:** `actor/character/document.ts:261` `boostLevels = [1, 5, 10, 15, 20]`. Regra do core fora do dado. |
| `server/pf2e_math.py` `SKILL_RANK_MIN_LEVEL` · `server/skill_reconstruction.py` `MIN_LEVEL = {2: 3, 3: 7, 4: 15}` | teto de rank de perícia por nível (expert no 3, master no 7, legendary no 15) | **Sim.** O doc de classe só lista `skillIncreaseLevels`, e não achei o teto no `src/` da 7.8.0 (busca, não leitura exaustiva) |
| `server/pf2e_math.py` `RANK_BONUS` | 0/2/4/6/8 por rank | aritmética do core, não lacuna |
| `server/character_replay.py` `HP_PER_LEVEL_FEATS = {toughness, mountains-stoutness}` | +1 HP por nível de feat | **Não no dado**: as feats têm `FlatModifier` seletor `hp` com fórmula `@actor.level`. A lacuna dele é avaliar fórmula. |
| `server/feat_skill_grants.py` | lê da prosa a perícia que dedicações de arquétipo treinam | lacuna real, mas de **feat de arquétipo**, não de progressão de classe |
| `ingestion/prerequisite_overrides.json` | 19 pré-requisitos em prosa que o parser dele não estrutura | lacuna de *validação de feat*, não de progressão |

**Para as classes do lote, o que é escrito à mão e é lacuna de verdade na
7.8.0:** a tabela de slots (só no journal), os níveis de aumento de atributo e o
teto de rank de perícia (regra do core, no código), e a perícia da divindade de
Cleric/Champion (dado sem aplicação, só no nível 1).

---

## Lacunas e defeitos achados

1. **Slots só em HTML de journal**, que o importador descarta (seção 3). Os
   ajustes (Divine Font, curriculum, repertório) só existem em prosa.
2. **Aumento de atributo no nível 5 e teto de rank de perícia** são regra do
   core e não estão em dado nenhum.
3. **Perícia da divindade** (Cleric/Champion, nível 1): dado no doc de
   divindade, aplicado por ninguém.
4. **Proficiência em Lore** (Esoteric Lore, Warfare Lore) não tem chave em
   `subfeatures`, então fica só em prosa, inclusive o expert do Thaumaturge no 3.
5. **Defeito no dado da 7.8.0:** o epíteto `The Deft` (Exemplar, nível 3,
   `_id Mu89z7bsdXfZTUwb`) tem `ActiveEffectLike` com
   `path: "system.skills.theivery.rank"`, com erro de grafia. É um no-op
   silencioso. Um leitor de `*.rank` precisa validar o path contra as 16
   perícias e **rejeitar**, nunca criar a chave.
6. **4 das 27 classes são pré-Remaster na 7.8.0:** Magus, Psychic, Summoner e
   Thaumaturge. Três são conjuradoras do lote.
7. **Progressão escondida em feature do nível 1:** 9 features mudam de valor
   com o nível sem ganhar entrada nova (seção 2). A subida precisa reavaliá-las,
   não só somar features.

## O que não consegui medir

- **Se a ficha do Pathbuilder registra a subclasse** de forma que resolva o
  `ChoiceSet` (nome da doutrina, do racket…). É a dependência da pergunta 4,
  e não a medi aqui.
- **Se o nosso leitor de `FlatModifier` avalia `@actor.level`** (seletor `hp`
  do Toughness). Não testei.
- **A tabela Remaster de Magus/Summoner.** Só tenho a afirmação do pf2e-mcp
  ("Impossible Magic pg. 9/63"), não conferida contra o livro.
- **A contagem de "só prosa" é um mínimo.** É regex mais revisão manual, e uma
  frase fora do padrão escapou da primeira passada. Uma variação não prevista
  pode ter escapado das duas.
- **Níveis 6+, arquétipos e dedicações** ficaram fora do escopo.
- **O pf2e-mcp foi lido, não executado.** Os números dele (por exemplo "287 of
  the 556 granted class features carry such rows") são da ref que ele usa, não
  da 7.8.0.
