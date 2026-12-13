# Lantern Wok — chain sauces in the Combo Pot, stoke Heat to Wok Fire, serve Appetite or lose Reputation: 48 cards (140 forms), 24 relics, 10 combos, 12 events, 3 acts, 3 bosses, 4 endings

![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chimu1234/makefun-deckbuilder/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chimu1234/makefun-deckbuilder/reward.svg)

Bounty: [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) on make.fun

**48 cards (140 obtainable forms: 46 playable cards × base/+/++ plus 2 junk) ·
24 relics · 6 sauce-bottle consumables · 33 customer variants (15 base + 18 elite-trait forms) ·
10 combo recipes with chain bonuses · 12 street events · 4 run weathers · 3 acts across
18 streets · 3 bosses (one per act, 3 phases each, each with its own mechanic) ·
4 endings · Ascension 0-5 · daily seed · endless nights · autosave/continue.**
Every count is computed from the content tables in `game/src/data.js` (`COUNTS`)
and quoted from there on the title and win screens, so the numbers can never
drift from what is actually in the reward, relic and spawn pools. A complete, original roguelike deckbuilder that plays offline in desktop Chrome
from its own files. You run a **night-market food stall**: cards are dishes and
ingredients, energy is **stove flames**, enemies are picky customers whose
**next intent** is always shown (complain, rush, demand, slip junk into your
deck), and a branching map of **18 market streets in 3 acts** leads through three
bosses — **Madame Lantern**, who owns the lane and banks block every turn;
**the Steam Baron**, whose pressure valve vents a too-hot wok into his own
block; and finally **The Critic**, whose pen sharpens every phase. Clearing
an act boss heals 20% and drops a relic, an upgraded card choice and a sauce
bottle before the next act opens. The run ends won (a legendary stall) or
lost (the shutters come down).

## The signature stack: Heat / Wok Hei

SEAR cards stoke the **Heat gauge (0-10)**; at 5+ every dish deals +2, at 8+
+4 (BLAZING). Payoff cards — Wok Hei Breath, Volcano Noodles — spend half
your Heat for bonus damage, and every dish card previews the exact
satisfaction it will deal right now — Heat tier, dish strength, pot
flavors, combo bonus and the target's Sour multiplier included
("Heat 7→3 · deals 73 incl. Sour · ignites combo!"). Dragon Feast is X-cost (7 per
flame spent, Heat +X). Heat cools 2 per turn (weather bends this: clear
nights cool 1, drizzle cools 3) and scalds you at 10, so the
gauge is a decision, not a decoration. Three archetypes to draft toward:
**SEAR** (17 cards: Heat/char), **BROTH** (21: heal/Awning/control),
**BANQUET** (8: feasts/gold/desserts) — every card wears its archetype chip. Intent pills show the
current move, the exact damage, **and the next move after it** — and the
preview is binding: the move shown is the move that happens; the decision
strip does incoming − Awning = reputation lost, flags LETHAL, and the
End Turn button states its consequence. Elite customers carry named traits
(Armored, Viral, Picky…), rewards can be rerolled once for 15 gold, elite
rewards come upgraded, and tea breaks/shops/events let you **choose** the
card to thin or upgrade to +/++ (upgraded text is generated from the real
scaled numbers — powers like Knife Work+ genuinely deal +3). Six **sauce
bottles** (2 slots, free in battle, keys Q/W) drop from elites always and
other fights 25%, sell in shops and turn up in events; the night's
**weather** bends Heat, draw, Awning or gold for the whole run; and once
per fight you may **redraw your opening hand** before playing a card.

## The twist: the Combo Pot

Every playable card carries a flavor — Chili, Oil, Herb, Sour, Sweet,
Smoke (the 2 junk cards carry none). Flavors you play collect in the **Combo Pot** — a physical wok at centre
stage whose six flavor orbs light up, with a chain pill naming the exact
recipe one card away ("Herb in pot + Sour in hand = Bright Broth"); a pairing flavor
ignites a named recipe, once per pair per turn:

- Chili + Oil **Wok Fire** — 8 satisfaction to ALL customers
- Herb + Sour **Bright Broth** — heal 4, draw 1
- Sweet + Smoke **Caramel Glaze** — 9 Awning (block) and +1 flame
- Chili + Sweet **Sweet Heat** — 10 to your target
- Oil + Smoke **Char & Sizzle** — dishes deal +1 this fight
- Herb + Sweet **Garden Dessert** — heal 3, +12 gold
- Chili + Smoke **Smoked Chili** — 4 to ALL, 1 Full to ALL
- Oil + Herb **Herb Oil** — 6 Awning, draw 1
- Sour + Sweet **Sweet & Sour** — 8 to your target, heal 3
- Herb + Smoke **Tea-Smoked** — 8 Awning, 1 Sour to ALL

Deck-building is therefore about flavor pairs, not just big numbers: a cheap
0-cost Chili Oil Drizzle can be the most important card in your hand.
**Chains:** a second recipe in the same turn pays +2 (damage / heal /
Awning / gold), a third +4 — sequencing flavors to chain two recipes in
one turn is the expert line, and every preview and chain pill quotes the
chain-included numbers exactly.

## How to play

Double-click `game/index.html` (classic scripts, works from `file://` — no ES
modules, which Chrome blocks locally), or serve `game/` statically. No network,
no build step. Click **Open the stall!** or press Enter.

- **Mouse** — click a card to play it, click a customer to target them, click a
 glowing lantern on the map to travel
- **Keys 1–9/0** — play that card · **Q/W** — use a sauce bottle · **R** —
 redraw the opening hand · **←/→** — switch target · **Space** —
 end turn · **M** — mute · **Esc** — close panels. Click a pile to inspect
 it (draw pile sorted, order hidden). Cards and map lanterns
 are keyboard-focusable; reduced-motion preferences stop the backdrop
 animation, and phone portrait shows a rotate tip over a scaled stage.
 Your run **autosaves** after every action — **Continue saved run** on the
 title screen resumes it exactly, RNG stream included.
- Each turn: 3 stove flames, draw 5. Dishes reduce a customer's **appetite**;
 prep cards raise your **Awning** (block). The pill above each customer is
 their next intent with exact numbers, and the strip under the arena does
 the math for you: incoming damage − your Awning = reputation lost if you
 end the turn, plus exactly how much satisfaction the target still needs.
- Statuses: Sour (takes +50%), Full (deals 25% less), hunger
 (hits harder). Junk cards (Cold Leftovers, Bad Review) clog your hand.
- **Map of 18 streets in 3 act columns** (seeded, branching, snake layout):
 each act is 5 branching streets climbing to its boss, with a guaranteed
 elite mid-act and a guaranteed rest-or-shop breather right before the boss.
 Customer fights, elites that drop stall upgrades (relics), shops, tea
 breaks (heal / thin your deck / study), street events and treasures fill
 the streets; crowds thicken act by act (pairs are a treat in Act I, the
 norm by Act III). 15 customers in the spawn pools: 6 regulars (Auntie
 Lin … Delivery Rider), Skewer Twins and Chess Grandpa as heavier fights,
 4 elites (Food Blogger, Health Inspector, Rival Stall Owner, Queue
 Scalper), and the 3 act bosses.
- After each fight choose **1 of 3 recipe cards** (or skip to stay lean).
 48 cards: 4 starter, 16 common, 16 uncommon, 10 rare, 2 junk — including
 combo-triggered powers (Mala Peanuts, Steamer Basket), all-customer status
 cards (Pickled Radish) and Volcano Noodles, which deals +4 per flavor
 already simmering in the Pot. 24 named-rarity relics, from the Red
 Envelope (+40 gold on pickup) and Golden Abacus (shop prices −20%) to the
 Mooncake Mold (every fight starts with 1 Sour on all customers) and the
 Cast-Iron Ladle (every combo also gains 4 Awning). 12 street events.
- **Three bosses, three mechanics, 3 phases each** (66% / 33% appetite):
 **Madame Lantern** (Act I, Gilded Toll) banks 8 block after she acts from
 phase 2, 12 in phase 3 — chip damage stops working, so burst or Sour her
 (customer block halves each turn, so the wall is breakable, never a
 soft-lock). **The Steam Baron** (Act II, Pressure Valve) vents your Heat:
 end your turn at Heat 6+ after cooling (5+ in phase 2, 4+ in phase 3) and
 he drains 3 Heat into 8 block — spend Heat before you end the turn; the
 decision strip and End Turn button quote the exact vent math. **The
 Critic** (Act III, The Pen) hits +3 harder from phase 2, gains hunger and
 a third Column Inches hit in phase 3, and drafts pans (junk) into your
 deck. Every boss wears a drawn SVG portrait with a signature prop —
 lantern crown and rent ledger, boiler stovepipe with a red-zone gauge and
 valve wheel, top hat and notebook.
- Score, star rating, seeded runs (same seed = same street), 4 run weathers
 (clear holds Heat, breeze draws +1 on turn 1, drizzle starts fights with
 +4 Awning but cools Heat 3, festival pays +20% fight gold), deck/pile
 viewers, and a full how-to-play panel.
- **Daily street**: one shared seed per local calendar day (YYYYMMDD) —
 everyone in the same timezone who opens it today walks the same map.
 **Endless nights**: beat all three bosses and reopen on a fresh 18 streets
 (all 3 acts, all 3 bosses) with the same deck and relics;
 appetites scale +35% and intents hit +2 harder per loop, the weather
 rerolls, a sauce bottle is restocked, and you heal 20%
 of max reputation between nights.

Balance was verified headlessly with a greedy autoplay bot that plays
combo-aware, uses sauces and the redraw, spends Heat down before the Steam
Baron's vent, and chooses its own removals and upgrades: in the v9 audit it
won 321 of 400 seeded runs at Ascension 0 (80.3%), 133/200 at Ascension 3
(66.5%) and 116/200 at Ascension 5 (58.0%), with 0 stuck runs and 0
invariant violations across 800 runs (average run: 18 streets, ~11.5
fights, ~55 turns). The first v9 tuning pass was far too easy (95% at
Ascension 0 — the longer run snowballs through extra rewards, relics and
act-boss heals); appetite scaling (+14% per street plus an Act III step),
intent scaling by depth, boss appetites and the act-boss heal were
steepened until the ladder bit again, and deaths now spread across Acts II
and III instead of piling up on one boss. Plus 309,181 unit/map/determinism
assertions (map invariants over 1,000 seeds: 18 rows, boss crowning each
act, guaranteed elite and pre-boss breather, every node reachable; boss
mechanic units for the toll, the vent order and phase previews; same-seed
replay and save/restore of the RNG stream) and 28,685 random legal actions
over 250 fuzz runs with no zone, hand-cap, Heat, energy, sauce-slot or
block-bound violation. The Combo Pot is the skill gap, boss mechanics are
the act gates, and Ascension is the expert ladder. Full runs were also
played end-to-end through the real UI in headless Chrome on three seeds
(title, 3-act map, battles against all three bosses, rewards, shops,
events, rest picker, autosave → reload → Continue mid-Act-II, run to the
end screen — all three won) with no page errors, and all four screenshot
screens were layout-audited at 1280x720 with zero overflowing elements.

v10 adversarial bug hunt (no balance or content changes): heat-gain dishes
(Chili Oil, Pepper Skewer, Charcoal Corn, Mala Hotpot) stoke the wok before
they land, so crossing a Heat tier with the card itself raises its damage —
the card preview now quotes that exact number (3,744 preview-vs-actual
checks, 0 mismatches, Bamboo Bellows included; sauce and combo copy quote
the Bellows Heat gain too). A fast double-click can no longer end a second
turn or travel a second street. Autosaves are validated field by field, so
a corrupt save offers no Continue instead of crashing, and a mandatory
event removal/upgrade picker now survives a refresh instead of vanishing.
The decision strip notes that guard/vent/armored block halves before you
act, the boss-cleared banner actually shows, the TARGET marker follows the
fallback customer after a kill, and phone-width map nodes no longer clip
off-screen. Re-verified with 800 greedy-bot runs (0 stuck, 0 invariant
violations; deaths concentrate on the Act II/III bosses), map invariants
over 200 Ascension-5 seeds, exact End Turn/intent-promotion/save-round-trip
checks, and headless-Chrome UI runs with no page errors.

v9 run-length fix: the v8 run was a single 8-street climb to one boss, with
"3 acts" as labels over one map. v9 makes the acts real — 18 streets, one
3-phase boss per act with a distinct mechanic and drawn SVG portrait
(Gilded Toll block-banking, Pressure Valve Heat-venting, The Pen phase
pressure), act-boss rewards (heal 20%, relic, upgraded card, sauce), a
snake-layout 3-column map, crowds and intents that thicken by act, and
endless nights that replay all three acts. Bug hunt: the balance bot found
a real soft-lock — enemy block never decayed, so Madame Lantern's toll plus
guard intents stacked to 653 block in a fight neither side could end;
customer block now halves at the start of your turn (first turn exempt, so
Picky's starting block is real), which bounds every guard/toll wall. The
vent is judged on Heat after cooling and both the decision strip and the
End Turn consequence quote that exact order; phase-pressure preview
adjustments apply only to The Critic, whose mechanic they are. Autosaves
moved to a v2 key, since v1 saves hold an 8-street map that no longer
exists.

v8 depth + bug-hunt: sauce-bottle consumables, run weather with real
effects, combo chains, opening-hand redraw, chosen removal/upgrade
everywhere (shop/rest/event picker; any card, 5-card floor), autosave/
continue with exact RNG resume, clickable pile inspector; held keys no
longer machine-gun actions (Space/digits ignore key-repeat), the 10th
card is playable on key 0 and its keyhint says so, reduced-motion
backdrop repaints after resize (and the canvas caps DPR at 1.25),
music pauses in hidden tabs, floaters are capped, hand-full burns are
logged instead of silent, previews flag overflow retargeting and lethal
scald, intent danger accounts for Full, the End Turn consequence quotes
exact next-turn Heat (weather + stove powers) and retained cards, and
mid-size windows scale the battle stage instead of clipping it.

v7 bug-hunt fixes: no upgrade form is identical to the form below it
(Street Tea+, Lime Soda+, Second Stove+ and four others previously
changed nothing); the Takeout Box retains a random card from hand
instead of resurrecting the last card you played; Wok Hei Breath's
combo bonus retargets instead of dying with its target; the Tasting
Spoon applies to X-cost and random dishes and only the first hit of a
multi-hit dish, and previews say so; AoE and random previews show the
exact Sour range and "before block"; next-intent pills account for
Full and Hungry; the Combo Pot chain pill quotes relic/power-modified
payoffs; street 7 always offers a rest or shop before The Critic;
event choices cannot be bought without the gold and "+max, heal"
works at full reputation; reward rerolls are rarity-weighted and
never return the same set; banners sit clear of intent pills and
faces; and the stylesheet was consolidated from 824 to 562 lines by
removing only declarations provably overridden later.

## Feel & look

A living lantern street: three depth layers of swaying, flickering lanterns,
rooftop and stall silhouettes with glowing windows, drifting steam, a moon,
and a warm pool of light on the street — all canvas-drawn. Every card and relic
wears its own drawn SVG scene — vessel, food, garnish and steam on a
flavor-tinted lantern backdrop, framed by its archetype emblem (SEAR
flame / BROTH bowl / BANQUET crown); no stock emoji anywhere in the UI,
every HUD, flavor, map and intent icon is drawn in code too. Customers are
hand-built SVG portraits whose expression changes with appetite (stern →
startled → delighted, with hearts). Customers are modeled
per character — shaded clothing, blinking eyes, idle breathing, and a
signature prop each (the Inspector's clipboard, the Scalper's VIP tickets,
Chess Grandpa's pawn, the Nurse's red cross, Madame Lantern's rent ledger
and abacus, the Steam Baron's valve wheel…). Juice everywhere: cards fan
and lift on hover with a shine sweep, played cards arc into the Combo Pot or
onto their target, fresh hands deal in staggered, damage numbers pop, hits
flash and knock customers back with a squash, the screen shakes when your
reputation takes a hit, combos fire a banner, a shockwave ring and a spark burst from the wok
(bobbing ingredients, broth bubbles, a swaying ladle, flavor orbs that pop
as they light) with a brief hit-stop pulse, customers lunge when they act
and burst with hearts when delighted, screen shake scales with the hit,
dangerous intents pulse, map paths flow toward open lanterns, and a procedural WebAudio score (pentatonic plucks over a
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
 15 customers (incl. the 3 act bosses with their mechanics and phase names)
+ 18 elite variants, 24 relics, 6 sauce bottles, 4 weathers,
12 street events, archetypes, card forms, acts/endings/ascensions, and the
computed `COUNTS` the UI quotes.
- `game/src/engine.js` — the simulation: seeded RNG (state exposed for
 saves), constrained branching map generation, combat rules, the Combo Pot
 with chains, sauces, weather, redraw, chosen removal/upgrade, boss phases,
 rewards, events. Never touches the DOM; visual effects are queued for
 the renderer.
- `game/src/art.js` — animated lantern-street backdrop (canvas), SVG
 customer portraits with signature props, and the stall.
- `game/src/cardart.js` — drawn SVG art for all 48 cards and 24 relics
 (one composed scene each), event art, and every inline HUD / flavor /
 archetype / map icon. No emoji, no image files.
- `game/src/fx.js` — juice playback: banners, floaters, combo spark
 bursts, shockwave, screen shake, hit-flash and lunges.
- `game/src/render.js` — screens and pieces: every screen's HTML,
 composed from Art, CardArt and Fx.
- `game/src/audio.js` — procedural WebAudio music + SFX. No audio files.
- `game/src/main.js` — input and flow: clicks, keys, screen transitions,
 autosave/continue, the card-picker flow, and `?shot=battle|map|reward|codex|boss|win`
 staging for screenshots.
- `screenshots/` — 4 real renders (cover first): The Critic phase-3 boss
 fight (Heat 8/10, Chili in the Combo Pot + Oil in hand = Wok Fire, exact
 incoming/Awning math, upgraded/X-cost/Power hand, counts footer), the
 3-act snake map mid-Act-II with all three boss portraits and mechanics,
 the Madame Lantern act-clear reward (Dragon Lantern relic + sauce drop +
 upgraded 1-of-3 with reroll), and the Recipe Codex — all 48 cards grouped
 by archetype with the 46x3+2=140 form math and one recipe in three forms.
 The codex is a real in-game screen (title screen and top bar).

All art is canvas/SVG-drawn in code and all sound is procedural — no
external assets, no downloads, nothing to license. MIT licensed (see
`LICENSE`).
