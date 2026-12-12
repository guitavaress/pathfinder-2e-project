# pathfinder-2e-project

A **solo, web, local** RPG based on **Pathfinder 2e**, with an **AI-driven Game Master** running
**100% locally** (no API cost). You import a character built in
[Pathbuilder 2e](https://pathbuilder2e.com/), and the GM narrates a story driven entirely by your
decisions — with NPCs, a living world, and rules resolved by a deterministic engine rather than by
the model's memory of the rulebook.

> **Status:** playable. Import a character and play — narrative scenes, exploration, and combat.

**The design rule the whole project is built on: mechanics in code, voice in the LLM.** Anything
that demands precision — numbers, conditions, action costs, persistent damage, dying — lives in
deterministic, tested code. The model does exactly two things: call tools, and narrate.

## What the engine actually runs

- **Combat** — initiative, the three-action economy with costs read from the rules dataset,
  Multiple Attack Penalty, automatic damage with crits and Sneak Attack, typed damage with
  immunity/weakness/resistance, persistent damage, and RAW **dying/recovery** with declared solo house rules (stabilizing
  wakes you at 1 HP — [ADR-016](docs/adr/0016-o-ritmo-do-turno.md)). You can die. *Known gaps,
  fixes queued:* HP set outside a Strike can reach 0 without dying, and wounded is never cleared
  yet. *(test: `packages/server/src/gm/combat.test.ts`)*
- **Named enemies use their official bestiary statblocks** — real AC/HP/saves/attacks, code-driven
  reactions like Reactive Strike, enemy spellcasters. *(test: `packages/server/src/gm/enemy-turn.test.ts`)*
- **Encounter difficulty enforced by the GM Core XP budget** for your *real* party size. Solo play
  gets solo-sized encounters: the engine trims whatever the model over-declares, never lets a
  creature far above your level join, and counts defeated enemies toward the budget so
  "reinforcement waves" can't recreate a TPK. *(test: `packages/server/src/gm/encounter.test.ts`)*
- **Spells** with real slots and focus points, spell attacks vs AC and the target's *actual* save
  vs your DC. *Known gap, fix queued:* heightening to a rank you have no slot for isn't blocked
  yet. *(test: `packages/server/src/gm/cast-spell.test.ts`)*
- **Items grounded in your sheet** — `use_item` throws the bomb you actually carry, with its real
  statblock and its real quantity. *(test: `packages/server/src/gm/use-item.test.ts`)*
- **Rest** with the real recovery rules (overnight and Treat Wounds). *Known gap, fix queued:* the
  generic state tool still lets the model pick a positive HP change when a healer's toolkit is
  carried, and the Treat Wounds cooldown is only narrated. *(test: `packages/server/src/gm/rest.test.ts`)*
- **Skill actions with consequences** — Demoralize applies frightened, Trip applies prone, Grapple
  applies grabbed, Escape breaks you free. Each entry is locked to the official text by a
  conformance test. *(test: `packages/server/src/rules/skill-actions.test.ts`)*
- **Active effects with a deadline read from the data** — a buff exists only if the dataset knows
  it *and* your sheet grants it, and it **expires in code**. *Known gap, fix queued:* effects with
  unlimited duration (stances included) don't expire yet. *(test: `packages/server/src/rules/active-effects.test.ts`)*
- **Rule elements as data** — the engine reads the Foundry PF2e rule elements from your feats,
  heritage and ancestry instead of hardcoding them. A modifier whose condition the engine cannot
  decide is **never** applied. *Known gap, fix queued:* the engine doesn't yet tell you when it
  skipped one. *(test: `packages/server/src/rules/actor-modifiers.test.ts`)*
- **Companions** — up to a party of four, with their combat turns resolved in code. *(test: `packages/server/src/gm/companion.test.ts`)*
- **An ability palette (`@`)** in the composer: point at a feat or spell and the engine looks up
  exactly that one, instead of guessing between same-named rules. *(test: `packages/server/src/gm/palette.test.ts`)*
- **The engine declares what it does *not* automate.** A feat it recognizes but cannot execute
  produces an explicit line in the mechanical summary and a marker in the log — because roughly
  half of all PF2e feats are plain prose in *every* source, including Foundry's. *Known gap, fix
  queued:* Strikes and reactions don't declare yet. *(test: `packages/server/src/gm/adjudication.test.ts`)*

## How it works

The GM runs on a **local model served by [llama.cpp](https://github.com/ggml-org/llama.cpp)**, in a
**two-stage pipeline** per turn. **One model** drives both stages — each stage runs its own *context*
(system prompt + message thread), not its own model, so a single set of weights stays resident and
nothing is swapped mid-turn:

1. **Rules context** — resolves the PF2e mechanics with *tool use* (twelve tools: rolls and Strikes,
   combat lifecycle, action spending, items, spells, rest, rule lookup, state updates, companions,
   character sheet) and produces a numbered mechanical summary. Dice, damage, action costs,
   conditions and dying checks all come from **code**. Every tool argument is validated against a
   zod contract before dispatch; what your sheet can't support is rejected.
2. **Narrative context** — receives that summary and writes the immersive scene (streaming),
   consistent with the result. It calls no tools; **what isn't in the summary didn't happen.**

**Combat model:** one player message = one full turn (3 actions). The engine charges the costs,
applies damage, resolves every enemy's retaliation deterministically, and — when you drop to 0 HP —
runs dying/recovery until you stabilize or die. The web UI shows a combat HUD (HP bars, action pips,
MAP) and rich roll medallions.

The server talks to `llama-server` through its **OpenAI-compatible API**, at `LLM_BASE_URL`
(default `http://127.0.0.1:1234/v1`). Any OpenAI-compatible local server works (LM Studio, Ollama);
only two things are actually required:

- **`--jinja`** — tool calling lives or dies on it, and the whole rules stage is tool calling.
- **Enough context.** Both stages carry a sizable fixed prompt before any history, so a 16k window
  is the practical floor and 64k gives the history windows room to breathe.

> **WSL note:** prefer `127.0.0.1` over `localhost` in `LLM_BASE_URL`. `llama-server` binds IPv4
> only unless told otherwise, and on WSL2 `localhost` resolves to IPv6 `::1` first.

- **Default (`GM_MODEL`):** one model for both stages — Gemma 4 12B (Q4). It fits entirely in
  ~12 GB VRAM (no CPU offload) and follows instructions well. llama.cpp serves whatever GGUF you
  loaded and ignores the `model` field on requests, so `GM_MODEL` only feeds the `/health` check.
- **Two-model mode (opt-in):** `RULES_MODEL` / `NARRATIVE_MODEL`. llama.cpp serves one model per
  server, so a real split needs a second `llama-server`.
- **Inference cost:** zero — everything runs on your machine.

## Structure

```
packages/
├── shared/   # shared TS types (Character, GameState, Combat, CheckResult, ActiveEffect...)
├── brain/    # protagonist memory graph: markdown nodes + wikilinks, write-pass gates, graph view
├── server/   # Node/Express: REST API + GM agent (llama.cpp) + combat engine + PF2e rules data
│   └── scripts/   # rules importer, simulation battery, GM regression batteries
└── web/      # React/Vite: import, sheet, narrative scene + combat HUD (streaming via SSE)
```

## Requirements

- Node.js 20+
- An OpenAI-compatible local LLM server, started **with tool calling enabled**
  ([llama.cpp](https://github.com/ggml-org/llama.cpp)'s `llama-server --jinja`, or LM Studio/Ollama)
- NVIDIA GPU: a model that fully fits in ~12 GB runs smoothly; the default Gemma 4 12B (Q4) fits
  entirely on 12 GB alongside a 64k KV cache quantized to `q8_0`.

## Setup

```bash
# 1. Serve the model. llama.cpp, Gemma 4 12B (Q4) on a 12 GB card:
llama-server -m gemma-4-12b-it-UD-Q4_K_XL.gguf \
  -ngl 99 -fa on -c 65536 \
  --cache-type-k q8_0 --cache-type-v q8_0 \
  --jinja --reasoning off \
  --host 127.0.0.1 --port 1234
#    --jinja is REQUIRED: without it there is no tool calling, and the rules stage is tool calling.
#    Optional: --model-draft <MTP draft gguf> --spec-type draft-mtp  (speculative decoding, ~3x faster)

# 2. Project dependencies
npm install
cp .env.example .env   # adjust LLM_BASE_URL / GM_MODEL

# 3. PF2e rules dataset (local index the GM consults)
#    Clones the dataset from the foundryvtt/pf2e repo — a total import of the core:
#    actions, feats, spells, conditions, items, bestiary, hazards, effects, heritages.
#    Requires git. Version via PF2E_GIT_REF.
npm run data:pf2e
#    Alternative: read from your local Foundry install (close Foundry first):
#    npm run data:pf2e -- --from-local      # uses PF2E_SYSTEM_PATH
```

> The generated dataset lives in `packages/server/data/pf2e/generated/` (gitignored — not
> redistributed). Before running `data:pf2e`, the GM uses a small seed dataset.

### World / setting

The world is split into **two layers**, both injected into the GM prompt and both **gitignored**
(kept local, out of the public repo):

- Copy `WORLD.example.md` to **`WORLD.md`** — the **player-facing** surface world plus an authored
  **`## Opening scene`**. This is what the GM may reveal naturally, and what the opening turn narrates
  (so the GM starts small and mundane instead of improvising from secrets). Path via `WORLD_PATH`.
- Copy `LORE.example.md` to **`LORE.md`** — the **GM-only secrets** (spoilers/hidden truth). The GM
  uses these only to plant subtle hints and **never reveals or dumps them**. Path via `LORE_PATH`.

Both are optional: without them the game runs with no specific setting.

## Running

In two terminals:

```bash
npm run dev:server   # GM backend at http://localhost:3001
npm run dev:web      # frontend at http://localhost:5173
```

Open `http://localhost:5173`, import `exemplo_personagem.json` (a level 5 Goblin Rogue) or your own
Pathbuilder 2e export, and start playing. (The LLM server must already be up with the model loaded —
`llama-server` has no load-on-demand.) If you already have a campaign going, the import screen shows a
**Continue campaign** card instead — one click resumes where you left off.

Press **B** in game to open the **Memory Grimoire**, and type **`@`** in the composer to point at
one of your own abilities.

## Memory: the Brain

After each turn, a **write pass** lets the GM record what happened as a markdown knowledge graph in
`brain/` (gitignored — it's *your* story): one file per entity in `brain/nodes/` with typed
front-matter, a session-stamped `## Log`, and `## Connections` wikilinks; Journal, Timeline, and
Protagonist live at the root. Every command the model proposes goes through **gates in code**
(mention gate, name validation, node dedup, near-duplicate Timeline detection) — rejections are
auditable in the activity feed, never silent. The narrator reads relevant nodes back each turn, so
NPCs remember you. Opt out with `BRAIN_DISABLED=1`; relocate with `BRAIN_PATH`.

## Companions

NPCs can join you on the road (up to a party of four). When the story has someone genuinely
signing on, the GM calls a tool and the **engine** takes over: stats are resolved once from the
official bestiary statblock (or an honest level benchmark) and frozen, the companion joins combat
automatically, and **their combat turns run in code** — Strikes, multiple attack penalty, real
attack data. Enemies spread their retaliation across whoever is still standing. Wounds persist
between fights and across sessions; only *your* character has the dying subsystem, so a downed
companion is simply out of the fight.

Their voices go through a **gate**: at most one companion speaks per turn, chosen deterministically
(something mechanical happened to them > you addressed them by name > periodic banter > silence),
and only that one's persona reaches the narrator. A benchmark found no degradation up to four —
and, tellingly, that dumping every persona into the prompt at once doesn't blur them, it makes them
*vanish* into generic prose. The gate is what keeps them alive.

## Campaign continuity

The server writes `brain/save.json` after every turn: character, state (HP, conditions, spell
slots, consumed items), and the recent narrative thread. Reopen the game and the **Continue
campaign** card restores all of it; the first turn then narrates a **deterministic "Previously…"
recap** — the engine assembles the facts (Timeline tail, open quests, the last scene) and the model
only narrates them, so the recap can't invent what didn't happen. Importing a new character starts
a **new campaign** and archives the current one to `brain-archive-<date>/` — nothing is ever
deleted.

## Tests and batteries

```bash
npm test         # unit tests: combat engine, dice/degrees, dying, encounter budget, items,
                 # spells, rest, companions, rule elements, sheet coverage, brain graph, parser
npm run sim      # SIMULATION BATTERY — run it on every PR (no GPU, ~1s)
npm run status   # print the measured numbers (test counts, metric lines, battery gate)
npm run build
```

`npm run sim` generates level-20 characters from the real dataset, plays a full adventuring day
against official bestiary creatures, and checks thousands of invariants step by step. It exits
non-zero on any violation. It answers exactly one question — *does the engine contradict itself?* —
and does **not** replace play-testing.

> The `--seed` flag picks the *characters and foes*, not the dice: the engine rolls with the same
> unseeded RNG the game uses, so a run is not byte-for-byte reproducible yet. Closing that is a
> tracked roadmap item.

### GM regression battery (feat audit)

A reusable audit suite exercises the GM (model + engine) against real PF2e feats, grouped by
mechanical archetype, with hard assertions (action economy vs dataset cost, DC validity,
state-vs-narrative consistency). It uses the GPU while running:

```bash
cd packages/server
npx tsx scripts/feat-audit/classify-feats.ts   # classify every feat (combat × non-combat)
npx tsx scripts/feat-audit/run-feat-tests.ts   # run the scenario battery (resumable)
npx tsx scripts/feat-audit/replay-judge.ts     # re-judge recorded transcripts (zero GPU)
#   filters: --side=combat|noncombat --archetype=<name> --feat="Name" --fresh --repeat=N
```

The judge asserts **in proportion to the evidence**: a state trace gives a hard verdict, a text
heuristic gives a soft one, and when nothing is observable it **declares that it asserted nothing**
rather than passing the scenario. Those declared blind spots are the honest debt map.

## Documentation

| question | file |
|---|---|
| what the system does today, with the measured numbers | [`docs/ESTADO.md`](docs/ESTADO.md) |
| why it was decided that way | [`docs/adr/`](docs/adr/README.md) |
| what's missing | [`docs/ROADMAP.md`](docs/ROADMAP.md) |
| what hasn't been decided yet | [`docs/QUESTOES-ABERTAS.md`](docs/QUESTOES-ABERTAS.md) |
| what shipped, and when | [`docs/HISTORICO.md`](docs/HISTORICO.md) |

(The project's working language for design docs is Portuguese; the game, the UI and the prompts are
in English.)

## License

MIT
