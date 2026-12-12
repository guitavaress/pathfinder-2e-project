# A subclasse no export do Pathbuilder

**Data:** 2026-12-12 · **Tipo:** pesquisa (sem código do jogo) ·
**Ticket:** "A subclasse no export do Pathbuilder"

**Contexto:** a subida de nível por deltas (ADR-020, ainda não mergeado) só
aplica os deltas certos se souber qual opção do `ChoiceSet` de subclasse do
nível 1 a ficha escolheu. O censo `docs/research/progressao-de-classe-1-a-5.md`
(branch `research/progressao-de-classe`) mostrou que essas escolhas são
`ChoiceSet` → `GrantItem` com uuid-template. Este documento responde onde o export
do Pathbuilder grava a escolha, e se a grafia dele casa com a do dado.

**Refs lidas:**

| fonte | ref | para quê |
|---|---|---|
| `foundryvtt/pf2e` | tag `7.8.0`, commit `1465f719` (2025-12-03) | o `ChoiceSet` de cada classe e as opções (`system.traits.otherTags`). É a ref do nosso dataset. |
| `foundryvtt/pf2e` | branch `v14-dev`, commit `705760ba` (2026-12-12) | só para separar "opção que não existe na 7.8.0" de "grafia diferente" |
| `MrPrimate/pathmuncher` | commit `0a049efc` (2026-12-09) | **os exports**: 261 JSON de Pathbuilder em `tests/fixtures/pathbuilder/`, e a tabela de renomeação em `src/data/features.js` |
| `rjenks/pf2e-mcp` | commit `884ba8ab` (2026-12-10) | como ele casa a subclasse (pergunta 3) |
| este repo | `main` @ `3e6d3b3` | `exemplo_personagem.json`, `pathbuilder/parse.ts`, `rules/actor-modifiers.ts`, `rules/condition-modifiers.ts`, `scripts/import-pf2e.ts` |
| dataset gerado | `/home/gui_t/pathfinder-project/packages/server/data/pf2e/generated/` (só leitura) | o que o nosso import guarda |

---

## Resumo

1. **O Pathbuilder grava a subclasse só em `build.specials`**, que é uma lista de
   strings com o **nome de exibição**. Não grava slug, uuid nem id, e não grava
   o rótulo de qual escolha é ("racket", "doctrine"). Os `feats` não trazem a
   subclasse. A divindade é a exceção: ela tem campo próprio, `build.deity`.
2. **A grafia casa por nome exato em 77 de 191 casamentos medidos** (um
   casamento é um par build × `ChoiceSet`). Removendo uma lista fechada de
   afixos (`Arcane School: `, ` Racket`, ` Mystery`, ` Patron`, ` Style`,
   ` Cause (Holy)`, um parêntese no fim), casam mais 99. Uma tabela de aliases
   casa mais 1. Sobram **14 que não casam**. Nenhum deles é grafia: são opções
   que **não existem na 7.8.0** (12) ou um export de 2020, pré-Remaster (2).
3. **O pf2e-mcp não resolve isso no import.** O `import_pathbuilder` nunca
   preenche `build.subclasses`. A recuperação dele está em outro lugar, a
   `subclass_selections` do `sheet.py`: um regex `\bNOME\b` de cada opção da
   classe sobre `specials` + nomes de feats. Quando dá uma resposta, ela é a
   certa (0 erros medidos). Mas ele dá **mais de uma** resposta em 10 casos, 7
   deles falsos positivos por nome de feat (`Lore`, `Battle`, `Scoundrel's
   Surprise`).
4. **O nosso dataset não consegue enumerar as opções de um `ChoiceSet` hoje.** O
   filtro é `item:tag:<x>`, e a tag mora em `system.traits.otherTags`, campo que
   `import-pf2e.ts` não guarda (0 ocorrências em `feats.json`).
5. **Pergunta 4: não.** Nenhum dos dois `FlatModifier` da engine avalia
   `@actor.level`. Valor string vira `unresolved`. No `actor-modifiers.ts` ele
   sai declarado em `skipped`. No `condition-modifiers.ts` ele é descartado sem
   declaração.

**Recomendação (uma frase):** a engine deve casar a subclasse por **igualdade
exata** entre uma string de `classFeatures` (que o parser já guarda) e o nome de
uma opção **daquele `ChoiceSet`** (o import precisa passar a guardar
`otherTags`), depois de remover uma **lista fechada e testada** de afixos por
classe e de aplicar uma **tabela de aliases**, e deve **declarar como adjudicada**
toda grafia que não casar, nunca adivinhar por substring.

---

## Método

1. **Opções do dado.** Clone esparso de `foundryvtt/pf2e@7.8.0`
   (`packs/classfeatures`, `packs/classes`, `packs/feats`) no scratchpad. Para
   cada doc de `classfeatures` com rule `ChoiceSet` cujo `choices.filter` tem
   `item:tag:<x>`, listei as opções = todos os docs de `classfeatures`/`feats`
   com `<x>` em `system.traits.otherTags`. Resultado: 40 `ChoiceSet` desse tipo (contando repetições, como os três de ikon do Exemplar).
   Os de nível 1 das classes pedidas estão na tabela da seção 2.
2. **Exports.** As 261 fixtures do Pathmuncher, lidas pelo tarball do commit
   `0a049efc` via `gh api` (nada instalado nem executado), mais
   `exemplo_personagem.json` deste repo. Segundo o `tests/fixtures/README.md`
   delas, as de `generated/` são **exports reais do Pathbuilder Web v111
   (remaster on, todos os livros), uma build por opção de subclasse**, buscadas
   em `pathbuilder2e.com/json.php?id=<id>` pelo autor do Pathmuncher. Não
   busquei nada no pathbuilder2e.com.
3. **Casamento.** Para cada build × `ChoiceSet` de nível 1 da classe dela, testei
   em `build.specials`, nesta ordem: (a) igualdade exata com o nome de uma opção;
   (b) igualdade depois de remover os afixos
   `^(Arcane School|Arcane Thesis|Hunter's Edge): `,
   ` (Racket|Style|Mystery|Patron|Cause( \((Holy|Unholy)\))?)$` e ` \(…\)$`;
   (c) a tabela de alias; (d) nada. A normalização de caixa e acento
   (casefold, NFKD, pontuação → espaço) **não casou nenhum caso a mais** que (a),
   então ela não entra na tabela.
4. **Os que não casam.** Procurei o nome de arquivo da opção na
   `packs/pf2e/class-features` da `v14-dev` (árvore via `gh api`), para separar
   versão de grafia.
5. **pf2e-mcp.** Reimplementei a heurística dele (seção 3) e comparei com a
   resposta de (a)–(c) em cada build.

Os scripts ficaram no scratchpad da sessão, fora do repo.

---

## 1. Onde a subclasse aparece no export

Formato do export (`{"success": true, "build": {...}}`), conferido na fixture do
repo e nas 261 do Pathmuncher:

| campo | formato | traz a subclasse? |
|---|---|---|
| `build.class` | string, nome da classe (`"Rogue"`) | não |
| `build.specials` | `string[]` de nomes de exibição: features de classe, sentidos, heranças. Em ordem aproximada de nível. | **sim, e é o único lugar** |
| `build.feats` | tuplas `[nome, extra, tipo, nível, rótulo do slot, tipo de escolha, rótulo pai]` | não. Só os feats que a subclasse concede, como `"Awarded Feat"` (ex.: `Student of the Canon`, do muse Polymath). |
| `build.deity` | string (`"Sarenrae"`, ou `"Not set"`) | é a escolha do `ChoiceSet` `deity` do Cleric e do Champion |
| `build.keyability` | `"str"`, `"dex"`… | efeito do racket (Ruffian → Str), não a escolha |

**Grafia:** sempre o **nome de exibição do Pathbuilder**, nunca slug nem uuid.
Ele casa com o `name` do doc do Foundry, com ou sem afixo. Exemplos reais:

```
exemplo_personagem.json (Rogue 5)  specials: ["Scoundrel Racket", "Sneak Attack", …]
generated/bard-01.json             specials: ["Enigma", "Composition Spells", …]
generated/sorcerer-07.json         specials: ["Bloodline: Draconic (Divine)", …]
generated/wizard-01.json           specials: ["Arcane School: School of Ars Grammatica",
                                              "Arcane Thesis: Spell Substitution", …]
generated/champion-01.json         specials: [… "Desecration Cause (Unholy)", …]
generated/cleric-01.json           specials: ["Deity", "Healing Font", …, "Cloistered Cleric", …, "Holy", …]
generated/fighter-01.json          specials: [… "Bravery", "Brawling", …]   ← grupo da Fighter Weapon Mastery
```

**O que o nosso parser já faz com isso:** `parse.ts` separa `specials` em
`senses` (lista fixa de 8 sentidos) e `classFeatures` (todo o resto), **sem
alterar a string**. Então `Character.classFeatures` já contém `"Scoundrel
Racket"`. O casamento pode ser feito sobre o que já é importado, sem campo novo
no schema da ficha.

**Duas subclasses na mesma lista.** Um feat pode dar uma segunda opção do mesmo
grupo: `Multifarious Muse` no bard-05, provavelmente um feat como o `Order
Explorer` no druid-02 e no druid-05 (o feat não conferi). Nos 3 casos, a opção do
nível 1 é a **primeira** que aparece em `specials`. É uma observação de 3 casos,
não uma regra garantida pelo Pathbuilder.

---

## 2. Classe por classe: a grafia casa com o `ChoiceSet` da 7.8.0?

"n" = quantas builds dessa classe existem nos exports. **exato / afixo / alias /
não** = como cada uma casou.

### Conjuradores

| classe | `ChoiceSet` (flag · tag) | grafia no export (`specials`) | opção no dado 7.8.0 | n | exato | afixo | alias | não | casa? |
|---|---|---|---|---|---|---|---|---|---|
| **Wizard** | `Arcane School` (`arcaneSchool` · `wizard-arcane-school`) | `Arcane School: School of Gates` | `School of Gates` | 20 | 0 | 11 | 1 | 8 | **prefixo.** Alias: `School of the Red Mantis` → `Red Mantis Magic School` (nome diferente, na 7.8.0 e na v14-dev). Não casam: 4 escolas que só existem na v14-dev (Breathtaking Influence, Keen Inquiry, Quantic Control, Shadow Veils), `School of the Armada` (na v14-dev é `School of Corentyn Armada`), 2 em nenhuma das duas refs (Neoplanar Spaces, Trade) e `Universalist` (export de 2020). |
| **Wizard** | `Arcane Thesis` (`arcaneThesis` · `wizard-arcane-thesis`) | `Arcane Thesis: Staff Nexus` | `Staff Nexus` | 20 | 0 | 19 | 0 | 1 | **prefixo.** O que não casa é `Metamagical Experimentation`, do export de 2020 (nome pré-Remaster). |
| **Cleric** | `Doctrine` (`doctrine` · `cleric-doctrine`) | `Cloistered Cleric`, `Warpriest` | igual | 8 | 8 | 0 | 0 | 0 | **exato** |
| Cleric | `Deity` (`deity` · `itemType: deity`) | `build.deity`: `"Sarenrae"` | doc de `deities` | 8 | 8 | — | — | 0 | **exato** (8 de 8 nomes estão em `deities.json`) |
| Cleric | `Divine Font` (`divineFont`, opções fixas `heal`/`harm`) | `Healing Font` / `Harmful Font` em `specials` | valor `heal` / `harm` | 8 | 0 | — | 2 entradas | 0 | **tabela de 2** |
| **Sorcerer** | `Bloodline` (`bloodline` · `sorcerer-bloodline`) | `Bloodline: Aberrant`; `Bloodline: Draconic (Divine)` | `Bloodline: Aberrant`; `Bloodline: Draconic` | 34 | 16 | 18 | 0 | 0 | **exato, ou parêntese.** O parêntese é a **sub-escolha** de um segundo `ChoiceSet` no doc da linhagem: `dragonBloodline` (`Divine` → valor `divine`, casa por caixa), `elementalBloodline` (`Air` → `air`) e `genie` (**não casa**: Pathbuilder `Djinni`/`Efreeti`/`Marid`/`Shaitan`, dado `jaathoom`/`ifrit`/`faydhaan`/`jabali`; o Pathmuncher tem `GENIE_NAMES` para isso). |
| **Bard** | `Muses` (`muse` · `bard-muse`) | `Enigma` | `Enigma` | 5 | 5 | 0 | 0 | 0 | **exato.** O bard-05 tem duas (Multifarious Muse); a primeira é a do nível 1. |
| **Druid** | `Druidic Order` (`druidicOrder` · `druid-order`) | `Animal Order` | `Animal Order` | 9 | 9 | 0 | 0 | 0 | **exato.** Dois exports têm duas ordens; a primeira é a do nível 1. |
| **Witch** | `Patron` (`patron` · `witch-patron`) | `Baba Yaga Patron` | `Baba Yaga` | 16 | 0 | 15 | 0 | 1 | **sufixo.** O que não casa é `The Traveler Patron`: a opção não existe na 7.8.0 nem na v14-dev. |
| **Oracle** | `Mystery` (`mystery` · `oracle-mystery`) | `Ashes Mystery` | `Ashes` | 12 | 0 | 12 | 0 | 0 | **sufixo** |
| **Psychic** | `Conscious Mind` (`consciousMind` · `psychic-conscious-mind`) | `The Distant Grasp` | igual | 7 | 7 | 0 | 0 | 0 | **exato.** O Psychic é pré-Remaster na 7.8.0, mas os nomes não mudaram. |
| Psychic | `Subconscious Mind` (`subconsciousMind` · `psychic-subconscious-mind`) | `Gathered Lore` | igual | 7 | 7 | 0 | 0 | 0 | **exato** |
| **Animist** | `Animistic Practice` (`animisticPractice` · `animistic-practice`) | `Liturgist` | igual | 4 | 4 | 0 | 0 | 0 | **exato.** As aparições não foram medidas. |
| **Magus** | `Hybrid Study` (`hybridStudy` · `magus-hybrid-study`) | `Laughing Shadow` | igual | 11 | 9 | 0 | 0 | 2 | **exato.** Não casam `Twofold Tine` e `Volatile Spark`, que só existem na v14-dev. |
| **Summoner** | `Eidolon` (`eidolon` · `summoner-eidolon`) | `Beast Eidolon`; `Elemental Eidolon (Air)` | `Beast Eidolon`; `Elemental Eidolon` | 20 | 12 | 6 | 0 | 2 | **exato, ou parêntese.** Na 7.8.0 o `Elemental Eidolon` não tem `ChoiceSet` de elemento, então o parêntese não tem onde casar. Não casam `Aberrant Eidolon` e `Ooze Eidolon`, que só existem na v14-dev. |

### Marciais pedidos

| classe | `ChoiceSet` | grafia no export | opção no dado 7.8.0 | n | exato | afixo | alias | não | casa? |
|---|---|---|---|---|---|---|---|---|---|
| **Rogue** | `Rogue's Racket` (`roguesRacket` · `rogue-racket`) | `Scoundrel Racket` (inclusive no `exemplo_personagem.json`) | `Scoundrel` | 7 | 0 | 7 | 0 | 0 | **sufixo** |
| **Champion** | `Cause` (`cause` · `champion-cause`) | `Desecration Cause (Unholy)`, `Justice Cause` | `Desecration`, `Justice` | 11 | 0 | 11 | 0 | 0 | **sufixo** (` Cause` mais `(Holy)`/`(Unholy)` opcional) |
| Champion | `Deity (Champion)` | `build.deity` | doc de `deities` | 11 | 11 | — | — | 0 | **exato** |
| Champion | `Blessing of the Devoted`, **nível 3** (`blessing` · `blessing-of-the-devoted`) | `Blessed Armament` | igual | 11 | 11 | 0 | 0 | 0 | **exato.** Escolha dos níveis 2–5 que a subida precisa *perguntar*. Quando é a ficha que traz, casa. |
| **Fighter** | **nenhum `ChoiceSet` de subclasse.** Nos níveis 1–5, o único é `Fighter Weapon Mastery` (nível 5, `choices: "weaponGroups"`) | o grupo, **nu**: `Brawling`, `Dart`. Num export de nível 5 sem escolha: `Not Selected`. | slug de grupo (`brawling`) | 4 (2 de nível 20, 1 de nível 5, 1 de nível 4) | — | — | — | — | **por caixa** nos 2 de nível 20. Mas não há rótulo: é preciso saber que a string nua logo depois de `Bravery` é o grupo. |
| **Monk** | **nenhum `ChoiceSet`** nas features dos níveis 1–5 (`Flurry of Blows`, `Powerful Fist`, `Mystic Strikes`, `Incredible Movement`, `Expert Strikes`, `Perception Expertise`) | — | — | 2 | — | — | — | — | **nada a casar** |

### Total do lote

| | casamentos | % |
|---|---|---|
| exato | 77 | 40 % |
| afixo (lista fechada) | 99 | 52 % |
| alias (1 entrada) | 1 | 0,5 % |
| **não casa** | **14** | 7 % |
| **total** (13 classes com subclasse, 15 `ChoiceSet`) | **191** | |

Os 14 que não casam, por causa:

| causa | casos |
|---|---|
| a opção existe na `v14-dev` com o **mesmo nome**, mas não na 7.8.0 | 8: Twofold Tine, Volatile Spark, Aberrant Eidolon, Ooze Eidolon, School of Breathtaking Influence, School of Keen Inquiry, School of Quantic Control, School of Shadow Veils |
| a opção existe na `v14-dev` com **outro nome** | 1: `School of the Armada` → `school-of-corentyn-armada` |
| a opção não está **em nenhuma** das duas refs | 3: School of Neoplanar Spaces, School of Trade, The Traveler (patron) |
| export de **2020, pré-Remaster** | 2: `Universalist`, `Metamagical Experimentation` |

**Leitura:** com a lista de afixos, a divergência de **grafia** está resolvida
em todo o lote. Os 2 aliases (`Red Mantis`, e `Superstitious Instinct` →
`Superstition Instinct` do Barbarian, fora do lote) e o `GENIE_NAMES` também
estão na tabela do Pathmuncher. O resto é **conteúdo que o Pathbuilder oferece e a
7.8.0 não tem**. Nesses casos a engine não pode casar, e pelo ADR-008
("indecidível não aplica") ela precisa declarar.

### Classes e opções sem cobertura

- **Classes pedidas sem nenhum export:** nenhuma. As 15 têm pelo menos um.
  Fighter e Monk não têm subclasse no nível 1, então para elas só há o que está
  na tabela acima.
- **Opções do `ChoiceSet` 7.8.0 sem nenhum export de exemplo:** Cleric
  `Battle Creed`; Rogue `Avenger`; Witch `Cobyslarni`; Wizard `Runelord` e
  `School of Kalistrade`. A grafia delas é **estimativa** pelo padrão da classe
  (`Avenger Racket`, `Cobyslarni Patron`, `Arcane School: Runelord`…).
- **Não medido:** as aparições do Animist; o `ChoiceSet` de santificação do
  Champion e do Cleric (o export grava `Holy`/`Unholy` solto em `specials`, ou no
  parêntese da causa); os domínios do Cleric.
- **Pathbuilder de qual versão:** as fixtures `generated/` são do Web v111. A
  versão do `exemplo_personagem.json` é desconhecida, mas a grafia dele
  (`Scoundrel Racket`) é a mesma.

### Um pré-requisito que o censo anterior não pegou

O casamento precisa saber **quais** são as opções do `ChoiceSet`. O filtro
delas é `item:tag:rogue-racket`, e a tag mora em `system.traits.otherTags` do doc
da opção. O nosso `import-pf2e.ts` não guarda `otherTags`:
`grep -c otherTags feats.json` dá **0**, e nenhum código em `packages/*/src` cita
o campo. O `uuid` do doc sobrevive (`Scoundrel` → `ZvfxtUMtfIOLYHyg`), e
`system.slug` é `null` nos docs de opção que conferi na 7.8.0. Então, com o dado
de hoje, a engine pode achar o doc **pelo nome**, mas não pode garantir que ele
é uma opção **daquele** `ChoiceSet`. Isso abre colisão de nome entre packs, o
mesmo risco que o pf2e-mcp evita restringindo o pack.

---

## 3. Como o pf2e-mcp resolve (e não resolve)

**No import, não resolve.** `server/character_import.py` (`import_pathbuilder`)
preenche `build.ancestry/heritage/background/class/deity` por `_slug_for`, uma
busca por nome com `COLLATE NOCASE` restrita a um pack. **Não há nenhuma
atribuição a `build.subclasses`** no arquivo (a palavra só aparece em docstring).
Os `feats` do tipo `Awarded Feat` viram `automatic`. Os `specials` **não são
lidos**. O schema nativo dele tem `build.subclasses`, chaveado pela tag
(`"cleric-doctrine": "<slug>"`, ver `character_schema.json`), mas é o jogador
ou o agente que o preenche.

**A heurística está na ficha impressa**, `server/sheet.py`,
`subclass_selections`:

```python
def subclass_selections(self, class_name, character):
    """Best-effort recovery of a subclass choice (cleric doctrine, druid
    order, sorcerer bloodline). Character exports record these only in
    free-text `specials` prose, so this matches the class's own tagged
    option names against that prose. ..."""
    tag = f"{class_name.lower().replace(' ', '-')}-"
    rows = self._conn.execute(
        "SELECT name FROM entries WHERE pack = 'class-features' " "AND other_tags LIKE ?",
        (f'%"{tag}%',),
    ).fetchall()
    haystack = (
        " ".join(str(s) for s in character.get("specials", []) or [])
        + " "
        + " ".join(str(f[0]) for f in character.get("feats", []) or [] if f)
    )
    ...
        if re.search(rf"\b{re.escape(row['name'])}\b", haystack):
```

Ou seja: todas as opções cujas `other_tags` começam com `<classe>-`, procuradas
como palavra inteira (sensível a caixa) dentro de `specials` + nomes de feats. É
por **conter**, não por igualdade, e isso absorve os afixos sem listá-los. A
docstring dele confirma o achado da seção 1: "Character exports record these only
in free-text `specials`".

**Medido no mesmo lote** (resposta dele × resposta da seção 2):

| classe · escolha | certo | mais de uma opção | nenhuma |
|---|---|---|---|
| Oracle · mystery | 6 | **6** (`Lore` casa com `Additional Lore`, `Battle` com `Jotun's Battle Stance`…) | 0 |
| Rogue · racket | 6 | **1** (`Scoundrel` casa com o feat `Scoundrel's Surprise`) | 0 |
| Bard · muse / Druid · order | 4 / 7 | 1 / 2 (segunda opção legítima, vinda de feat) | 0 |
| Wizard · school | 11 | 0 | **1** (`Red Mantis`, nome diferente) |
| demais do lote | todos | 0 | 0 |

Quando dá uma resposta só, ela está certa: 0 erros. A substring é o que a faz
errar para mais, por nome de feat. O pf2e-mcp também segue o uuid-template do
Cleric (`_DYNAMIC_SUBCLASS_TAGS = {"cleric": "cleric-doctrine", "alchemist":
…}` em `character_replay.py`). O namespace dele é `flags.system.*`, e na 7.8.0 é
`flags.pf2e.*`, como o censo anterior já tinha registrado.

**A evidência mais forte de onde a grafia diverge é o Pathmuncher**, o
importador Pathbuilder → Foundry mantido. Em `src/data/features.js` ele tem:

- `POSTFIX_PB_REMOVALS`: `/(.*) (Racket)$/`, `/(.*) (Style)$/`, `/(.*) Mystery$/`,
  `/(.*) (Patron)$/`, `/(.*) (Cause)(?: \((?:Holy|Unholy)\))?$/`,
  `/^(Bloodline: [^(]+?) \((.*)\)$/`, `/(.*) (Doctrine)$/`…
- `PREFIX_PB_REMOVALS`: `/^(Arcane Thesis): (.*)/`, `/^(Arcane School): (.*)/`,
  `/^(Blessing): (.*)/`…
- `FEAT_RENAME_STATIC_MAP`: `{ pbName: "Superstitious Instinct", foundryName:
  "Superstition Instinct" }`, e os muses legados (`Enigma` → `Enigma Muse` no
  módulo `pf2e-legacy-content`).
- `GENIE_NAMES = { Djinni: "Jaathoom", Efreeti: "Ifrit", Marid: "Faydhaan",
  Shaitan: "Jabali", … }`.

É a mesma lista que a medição da seção 2 chegou de forma independente, e é uma
lista **fechada e pequena**.

---

## 4. Pergunta 4: o `FlatModifier` avalia `@actor.level`?

**Não, em nenhum dos dois arquivos.** Valor que não é número fica `null`.

`packages/server/src/rules/actor-modifiers.ts:119-129` (comentário e função):

```ts
/**
 * 641 dos 781 valores são número puro. Os 134 restantes são expressões do
 * Foundry (`@actor.level`, `ternary(gte(...))`, `@weapon.system.damage.dice`)
 * que dependem de um avaliador que não temos — ficam DECLARADAS. ...
 */
function resolveValue(raw: unknown): Pick<SheetModifier, "value" | "unresolved"> {
  if (typeof raw === "number" && Number.isFinite(raw)) return { value: raw };
  if (typeof raw === "string" && raw.trim()) return { value: null, unresolved: raw };
  return { value: null };
}
```

E no ponto de aplicação (`actor-modifiers.ts:262-269`), o `null` vira
`skipped` com `reason: "value-unresolved"` e a expressão em `detail`. Ele é
declarado, não aplicado.

`packages/server/src/rules/condition-modifiers.ts:78-87`:

```ts
  if (typeof raw === "number") return { value: raw, scalesWithValue: false };
  if (typeof raw !== "string") return { value: null, scalesWithValue: false };
  const expr = raw.replace(/\s+/g, "");
  if (expr === "-@item.badge.value" || expr === "-1*@item.badge.value") {
    return { value: null, scalesWithValue: true, scaleSign: -1 };
  }
  if (expr === "@item.badge.value" || expr === "1*@item.badge.value") {
    return { value: null, scalesWithValue: true, scaleSign: 1 };
  }
  return { value: null, scalesWithValue: false, unresolved: raw };
```

A única expressão que ele avalia é o valor da condição (`@item.badge.value`).
O comentário dele cita justamente o caso de nível: "o `hp` do Drained é
`min(-1 * @actor.level,-1) * badge`".

**Um achado de passagem:** em `conditionModifiersFor`
(`condition-modifiers.ts:131-136`), o `unresolved` **não vai para lugar
nenhum**. `amount === null` só faz `continue`, e a função não devolve `skipped`.
O ramo de ator declara. O de condição descarta em silêncio. Hoje isso afeta 1
`FlatModifier` de `conditions.json` com `@actor.level` (o do Drained).

**Quanto disso existe no dado** (dataset gerado, contagem por script):
`FlatModifier` com valor string que cita `@actor.level` são 121 de 3808. Os
arquivos que mais têm: `feats.json` 43, `equipment.json` 37, `effects.json` 26.
A subida de nível por deltas não muda o valor deles hoje: esses bônus não são
aplicados em nível nenhum.

---

## Recomendação

A engine deve casar a subclasse por **igualdade exata** entre uma string de
`Character.classFeatures` e o nome de uma opção **daquele `ChoiceSet`**, depois
de uma **lista fechada de afixos** (a da seção 2) e de uma **tabela de aliases**
com teste. O que não casar é **declarado como adjudicado**, nunca adivinhado por
substring.

Na prática, isso pede três coisas, cada uma com teste:

1. o import guardar `system.traits.otherTags`, para que as opções de um
   `ChoiceSet` sejam enumeráveis;
2. uma tabela de conformidade no regime do `skill-actions.ts`, onde cada afixo e
   cada alias só passa se o export de exemplo e o nome do dado aparecerem no
   teste;
3. a regra "primeira ocorrência em `specials` é a do nível 1" para as classes
   que podem ganhar uma segunda opção por feat.

A substring do pf2e-mcp é descartada pela medição: ela erra para mais em 7
builds por causa de nomes de feat. O motivo é o mesmo do `dc ?? 0` do CLAUDE.md:
um casamento que adivinha falha sem avisar, e um casamento que recusa falha em
voz alta.
