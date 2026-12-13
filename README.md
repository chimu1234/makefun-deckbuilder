# Lantern Wok — Night Market Deckbuilder (48 cards · 16 relics · 13 customers · 10 combos · 9 events · daily seed · endless nights)

![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chimu1234/makefun-deckbuilder/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chimu1234/makefun-deckbuilder/reward.svg)

Bounty: [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) on make.fun

**48 cards (46 recipes + 2 junk) · 16 relics · 13 customers · 10 combo recipes ·
9 street events · 8 seeded streets · 3-phase boss · daily seed · endless nights.**
Every count is computed from the content tables in `game/src/data.js` (`COUNTS`)
and quoted from there on the title and win screens, so the numbers can never
drift from what is actually in the reward, relic and spawn pools. A complete, original roguelike deckbuilder that plays offline in desktop Chrome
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
- 🌶️+💨 **Smoked Chili** — 4 to ALL, 1 Full to ALL
- 🫒+🌿 **Herb Oil** — 6 Awning, draw 1
- 🍋+🍯 **Sweet & Sour** — 8 to your target, heal 3
- 🌿+💨 **Tea-Smoked** — 8 Awning, 1 Sour to ALL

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
  deck / study), ❓ street events, 🧧 treasures, and the boss. 13 customers
  in the spawn pools: 6 regulars (Auntie Lin … Delivery Rider), Skewer Twins
  and Chess Grandpa as heavier mid-street fights, 4 elites (Food Blogger,
  Health Inspector, Rival Stall Owner, Queue Scalper), and The Critic.
- After each fight choose **1 of 3 recipe cards** (or skip to stay lean).
  48 cards: 4 starter, 16 common, 16 uncommon, 10 rare, 2 junk — including
  combo-triggered powers (Mala Peanuts, Steamer Basket), all-customer status
  cards (Pickled Radish) and Volcano Noodles, which deals +4 per flavor
  already simmering in the Pot. 16 named-rarity relics, from the Red
  Envelope (+40 gold on pickup) and Golden Abacus (shop prices −20%) to the
  Mooncake Mold (every fight starts with 1 Sour on all customers) and the
  Cast-Iron Ladle (every combo also gains 4 Awning). 9 street events.
- **The Critic** fights in 3 phases: leaning in at 66% appetite, pen out at
  33% — harder hits, extra column inches, drafted pans (junk) in your deck.
- Score, star rating, seeded runs (same seed = same street), weather flavor,
  deck viewer, and a full how-to-play panel.
- **📅 Daily street**: one shared seed per calendar day (YYYYMMDD) — everyone
  who opens it today walks the same map. **🌙 Endless nights**: beat The
  Critic and reopen on a fresh 8 streets with the same deck and relics;
  appetites scale +35% and intents hit +2 harder per loop, and you heal 30%
  of max reputation between nights.

Balance was verified headlessly: every one of the 47 playable cards was
played in a real battle state, all 10 combo recipes were ignited, every
event choice and relic hook was exercised, and a combo-aware greedy autoplay
bot won 145 of 200 seeded runs with 0 stuck runs (the same bot won 153/200
on the previous 30-card build) — a real roguelike curve, winnable with
combo play, losable without it.

## Feel & look

A living lantern street: three depth layers of swaying, flickering lanterns,
rooftop and stall silhouettes with glowing windows, drifting steam, a moon,
and a warm pool of light on the street — all canvas-drawn. Customers are
hand-built SVG portraits whose expression changes with appetite (stern →
startled → delighted, with hearts). Customers are modeled
per character — shaded clothing, blinking eyes, idle breathing, and a
signature prop each (the Inspector's clipboard, the Scalper's VIP tickets,
Chess Grandpa's pawn, the Nurse's red cross…). Juice everywhere: cards fan
and lift on hover with a shine sweep, played cards arc into the Combo Pot or
onto their target, fresh hands deal in staggered, damage numbers pop, hits
flash and knock customers back with a squash, the screen shakes when your
reputation takes a hit, combos fire a banner plus a spark burst from the wok
(bobbing ingredients, broth bubbles, a swaying ladle, flavor orbs that pop
as they light), dangerous intents pulse, map paths flow toward open
lanterns, and a procedural WebAudio score (pentatonic plucks over a
wok-sizzle bed, gong on the bar) plays with sizzle/thock/chime SFX. No
audio files. Reduced-motion preferences are respected.

## Structure (one clear job per file)

- `main.ts` — entry program (Node 22, stdlib only): copies `game/` +
  `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes
  `dossier.json` via `buildDossier`.
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged.
- `game/index.html` — page shell only; loads `game/style.css` and the classic
  (non-module) scripts under `game/src/` in order, so it starts by
  double-clicking it (`file://`) in desktop Chrome.
- `game/src/data.js` — content tables: 6 flavors, 48 cards, 10 combo recipes,
  13 customers with weighted intents, 16 relics, 9 street events, and the
  computed `COUNTS` the UI quotes.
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
  vs the Queue Scalper elite and Chess Grandpa (Wok Fire banner, damage
  numbers, central Combo Pot wok with flavor chain, incoming-vs-Awning math,
  5 large cards), 8-street map with The Critic, Dragon Lantern relic +
  1-of-3 rare recipe reward, victory cast screen with the endless-night
  option and the full content counts.

All art is canvas/SVG/emoji-drawn in code and all sound is procedural — no
external assets, no downloads, nothing to license. MIT licensed (see
`LICENSE`).
