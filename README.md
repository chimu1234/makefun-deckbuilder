# Lantern Wok — Night Market Deckbuilder (30 cards · 8 relics · 9 customers · 6 combos · 8 streets · 3-phase boss)

![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chimu1234/makefun-deckbuilder/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chimu1234/makefun-deckbuilder/reward.svg)

Bounty: [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) on make.fun

**30 cards (28 recipes + 2 junk) · 8 relics · 9 customers · 6 combo recipes ·
5 street events · 8 seeded streets · 3-phase boss.** A complete, original roguelike deckbuilder that plays offline in desktop Chrome
from its own files. You run a **night-market food stall**: cards are dishes and
ingredients, energy is **stove flames**, enemies are picky customers whose
**next intent** is always shown (complain, rush, demand, slip junk into your
deck), and a branching map of eight market streets leads to **The Critic** —
one review decides the street. The run ends won (a legendary stall) or lost
(the shutters come down).

## The twist: the Combo Pot

Every card carries a flavor — 🌶️ Chili, 🫒 Oil, 🌿 Herb, 🍋 Sour, 🍯 Sweet,
💨 Smoke. Flavors you play collect in the **Combo Pot** — a physical wok at centre
stage whose six flavor orbs light up, with a chain pill naming the exact
recipe one card away ("Herb in pot + Sour in hand = Bright Broth"); a pairing flavor
ignites a named recipe, once per pair per turn:

- 🌶️+🫒 **Wok Fire** — 8 satisfaction to ALL customers
- 🌿+🍋 **Bright Broth** — heal 4, draw 1
- 🍯+💨 **Caramel Glaze** — 9 Awning (block) and +1 flame
- 🌶️+🍯 **Sweet Heat** — 10 to your target
- 🫒+💨 **Char & Sizzle** — dishes deal +1 this fight
- 🌿+🍯 **Garden Dessert** — heal 3, +12 gold

Deck-building is therefore about flavor pairs, not just big numbers: a cheap
0-cost Chili Oil Drizzle can be the most important card in your hand.

## How to play

Double-click `game/index.html` (classic scripts, works from `file://` — no ES
modules, which Chrome blocks locally), or serve `game/` statically. No network,
no build step. Click **Open the stall!** or press Enter.

- **Mouse** — click a card to play it, click a customer to target them, click a
  glowing lantern on the map to travel
- **Keys 1–9** — play that card · **Space** — end turn · **M** — mute ·
  **Esc** — close panels
- Each turn: 3 stove flames, draw 5. Dishes reduce a customer's **appetite**;
  prep cards raise your **Awning** (block). The pill above each customer is
  their next intent with exact numbers, and the strip under the arena does
  the math for you: incoming damage − your Awning = reputation lost if you
  end the turn, plus exactly how much satisfaction the target still needs.
- Statuses: 🍋 Sour (takes +50%), 😮‍💨 Full (deals 25% less), 🍽️ hunger
  (hits harder). Junk cards (Cold Leftovers, Bad Review) clog your hand.
- **Map of 8 streets** (seeded, branching): customer fights, 📸 elites that
  drop stall upgrades (relics), 🛒 shops, 🍵 tea breaks (heal / thin your
  deck / study), ❓ street events, 🧧 treasures, and the boss.
- After each fight choose **1 of 3 recipe cards** (or skip to stay lean).
  30 cards across starter/common/uncommon/rare (+2 junk), 8 named-rarity relics,
9 customers, 6 combo recipes, 5 street events.
- **The Critic** fights in 3 phases: leaning in at 66% appetite, pen out at
  33% — harder hits, extra column inches, drafted pans (junk) in your deck.
- Score, star rating, seeded runs (same seed = same street), weather flavor,
  deck viewer, and a full how-to-play panel.

Balance was verified with a greedy autoplay bot over 200 seeded runs
(85 wins, 0 stuck runs): a real roguelike curve, winnable with combo play.

## Feel & look

A living lantern street: three depth layers of swaying, flickering lanterns,
rooftop and stall silhouettes with glowing windows, drifting steam, a moon,
and a warm pool of light on the street — all canvas-drawn. Customers are
hand-built SVG portraits whose expression changes with appetite (stern →
startled → delighted, with hearts). Juice everywhere: cards fan and lift on
hover, damage numbers pop, hits flash and knock customers back, the screen
shakes when your reputation takes a hit, combos fire a banner, intents bob,
and a procedural WebAudio score (pentatonic plucks over a wok-sizzle bed,
gong on the bar) plays with sizzle/thock/chime SFX. No audio files.

## Structure (one clear job per file)

- `main.ts` — entry program (Node 22, stdlib only): copies `game/` +
  `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes
  `dossier.json` via `buildDossier`.
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged.
- `game/index.html` — page shell only; loads `game/style.css` and the classic
  (non-module) scripts under `game/src/` in order, so it starts by
  double-clicking it (`file://`) in desktop Chrome.
- `game/src/data.js` — content tables: 6 flavors, 30 cards, 6 combo recipes,
  9 customers with weighted intents, 8 relics, 5 street events.
- `game/src/engine.js` — the simulation: seeded RNG, constrained branching
  map generation, combat rules, the Combo Pot, boss phases, rewards, events.
  Never touches the DOM; visual effects are queued for the renderer.
- `game/src/render.js` — all drawing: animated lantern-street backdrop,
  SVG customer portraits and stall art, every screen's HTML, fx playback
  (floaters, banners, shake, hit-flash).
- `game/src/audio.js` — procedural WebAudio music + SFX. No audio files.
- `game/src/main.js` — input and flow: clicks, keys, screen transitions,
  and `?shot=battle|map|reward|win` staging for screenshots.
- `screenshots/` — 4 real renders of the game (cover first): climax battle
  (Wok Fire banner, damage numbers, central Combo Pot wok with flavor chain,
  incoming-vs-Awning math, 5 large cards), 8-street map with The Critic,
  relic + 1-of-3 recipe reward, victory cast screen.

All art is canvas/SVG/emoji-drawn in code and all sound is procedural — no
external assets, no downloads, nothing to license. MIT licensed (see
`LICENSE`).
