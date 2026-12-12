# gloamdeck-atlas-dec12
[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xomgenit/gloamdeck-atlas-dec12/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xomgenit/gloamdeck-atlas-dec12/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Gloamdeck Atlas — 3 Acts, 66 Cards, 18 Relics, Branching Map & Intent-Reading Foes

A complete roguelike deckbuilder in the browser. You are a cartographer whose
atlas fights back: climb a branching map of rooms through three acts, read
every foe's next move from its intent badge, draft a deck from a 66-card pool,
gather 18 relics, and beat the boss at the end of each act — or the run ends.

## What's inside (all counts are true in code)

- **3 acts** — The Verdant Margins, The Ember Causeway, The Gloam Observatory —
  each with its own palette, foe pool, elite and two-phase boss.
- **Branching map** — 15 rows per act; Battle, Elite, Event, Rest, Shop,
  Treasure and Boss rooms wired into climbing paths you choose between.
- **66 distinct cards** — 24 attacks, 28 skills, 14 powers across
  common/uncommon/rare, every one upgradeable to a permanent **+** version.
  Keywords with their own names: **Vanish**, **Fleeting**, **Keepsake**,
  **Firstlight**. Card text is generated from the effect data, so it can
  never lie about what a card does.
- **Intent-reading combat** — draw/discard/vanished piles with counts, a hand
  of up to 10, 3 Energy per turn (+ relic bonuses), Guard, and a badge over
  every foe showing its exact next move and value.
- **Statuses** — Venom, Kindled, Frostbit, Weakened, Exposed, Might, plus
  lasting Powers (Thorns, Regen, extra draw/energy/Guard per turn…).
- **21 foe types** — 18 regular/elite foes plus 3 act bosses with Phase II
  intent patterns at half HP; multi-foe fights and per-act scaling.
- **18 relics** with real hooks (opening draw, combat-start statuses, shop
  discounts, 4-card drafts, a Phoenix revive, +1 Energy every turn…).
- **8 potions**, 3 belt slots, clickable mid-combat.
- **10 events** with real choices (gambles, trades, shrines, a gambler fox).
- **Draft 1 of 3** after every battle (skip for gold), **shops** selling
  cards/relics/potions plus card removal, **rest sites** to heal or upgrade,
  **treasure rooms**, boss relic choice 1 of 3.
- **Meta** — seeded runs (type any seed on the title screen), run score,
  victory/defeat summary, deck viewer, how-to-play panel, pause, synthesized
  WebAudio sound with mute. No assets, no fonts, no network: every foe, card
  and sound is drawn/synthesized by the code itself.

## How to play

1. Pick a glowing room on the map. Elites guard relics; the boss waits at the top.
2. In combat, click a card, then click its target foe. The badge over each foe
   is its next move — spend Guard cards on the big hits.
3. After battles, draft a card. Rest to heal or upgrade. Spend gold in shops.
4. Beat the boss to open the next act. Beat all three to complete the atlas.

## Controls

- **Mouse** — click rooms, cards, target foes, potions, buttons.
- **1–9** — play/select a card (then 1–9 picks the target foe).
- **E** — end turn. **M** — map. **D** — deck viewer.
- **P / Esc** — pause. **?** — how to play.

## Run it

Static files, no build step. Serve the `game/` folder with any static server:

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static HTTP server in desktop Chrome.
Screenshot scenes of the game itself: `?shot=cover`, `?shot=combat`,
`?shot=map`, `?shot=shop`.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json`
with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=x90fkarn&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
