// data.js — every card, customer, relic and street event in Lantern Wok.
// One job: content tables. Rules live in engine.js, drawing in render.js.
"use strict";

// Flavor tags feed the Combo Pot: two different tags in one turn can ignite
// a named combo (see COMBOS). Tag colors are shared by cards and the pot UI.
const TAGS = {
  chili: { name: "Chili", icon: "🌶️", color: "#e2483d" },
  oil:   { name: "Oil",   icon: "🫒", color: "#e8a33d" },
  herb:  { name: "Herb",  icon: "🌿", color: "#4fae62" },
  sour:  { name: "Sour",  icon: "🍋", color: "#d9c93a" },
  sweet: { name: "Sweet", icon: "🍯", color: "#e07ba8" },
  smoke: { name: "Smoke", icon: "💨", color: "#8d9bb5" },
};

// kind: dish = hurts appetite, prep = block/utility, power = stays all fight.
// fx fields the engine understands: dmg, hits, block, draw, energy, heal,
// weak (enemy deals less), vuln (enemy takes more), strength (your dmg up),
// aoe, exhaust (card leaves the fight), retain (kept at end of turn),
// gold, curse (add junk to your discard), selfDmg, randomDmg.
const CARDS = {
  wokToss:    { name: "Wok Toss", icon: "🍳", cost: 1, kind: "dish", tag: "oil", rarity: "starter",
                text: "Deal 6 satisfaction.", fx: { dmg: 6 } },
  prepBoard:  { name: "Prep Board", icon: "🔪", cost: 1, kind: "prep", tag: "herb", rarity: "starter",
                text: "Gain 5 Awning (block).", fx: { block: 5 } },
  chiliOil:   { name: "Chili Oil Drizzle", icon: "🌶️", cost: 0, kind: "dish", tag: "chili", rarity: "starter",
                text: "Deal 3. Ignites combos fast.", fx: { dmg: 3 } },
  streetTea:  { name: "Street Tea", icon: "🍵", cost: 0, kind: "prep", tag: "herb", rarity: "starter",
                text: "Draw 1 card.", fx: { draw: 1 } },

  scallionPancake: { name: "Scallion Pancake", icon: "🫓", cost: 1, kind: "dish", tag: "herb", rarity: "common",
                text: "Deal 7. Gain 3 Awning.", fx: { dmg: 7, block: 3 } },
  pepperSkewer: { name: "Pepper Skewer", icon: "🍢", cost: 1, kind: "dish", tag: "chili", rarity: "common",
                text: "Deal 4 twice.", fx: { dmg: 4, hits: 2 } },
  sourPlumSoup: { name: "Sour Plum Soup", icon: "🍲", cost: 1, kind: "prep", tag: "sour", rarity: "common",
                text: "Apply 2 Sour (takes +50%). Draw 1.", fx: { vuln: 2, draw: 1 } },
  honeyGlaze: { name: "Honey Glaze", icon: "🍯", cost: 1, kind: "prep", tag: "sweet", rarity: "common",
                text: "Gain 8 Awning. Heal 2 reputation.", fx: { block: 8, heal: 2 } },
  smokedTofu: { name: "Smoked Tofu", icon: "🧈", cost: 1, kind: "dish", tag: "smoke", rarity: "common",
                text: "Deal 5. Apply 1 Full (deals less).", fx: { dmg: 5, weak: 1 } },
  garlicNoodles: { name: "Garlic Noodles", icon: "🍜", cost: 2, kind: "dish", tag: "oil", rarity: "common",
                text: "Deal 13 satisfaction.", fx: { dmg: 13 } },
  gingerBroth: { name: "Ginger Broth", icon: "🥣", cost: 1, kind: "prep", tag: "herb", rarity: "common",
                text: "Heal 5 reputation. Exhaust.", fx: { heal: 5, exhaust: true } },
  limeSoda: { name: "Lime Soda", icon: "🥤", cost: 0, kind: "prep", tag: "sour", rarity: "common",
                text: "Gain 1 flame. Exhaust.", fx: { energy: 1, exhaust: true } },
  sugarPeanuts: { name: "Sugar Peanuts", icon: "🥜", cost: 0, kind: "dish", tag: "sweet", rarity: "common",
                text: "Deal 2. Gain 4 gold.", fx: { dmg: 2, gold: 4 } },
  charcoalCorn: { name: "Charcoal Corn", icon: "🌽", cost: 1, kind: "dish", tag: "smoke", rarity: "common",
                text: "Deal 6 to ALL customers.", fx: { dmg: 6, aoe: true } },

  malaHotpot: { name: "Mala Hotpot", icon: "🍲", cost: 2, kind: "dish", tag: "chili", rarity: "uncommon",
                text: "Deal 9 to ALL. Take 2 scald.", fx: { dmg: 9, aoe: true, selfDmg: 2 } },
  knifeWork: { name: "Knife Work", icon: "🗡️", cost: 1, kind: "power", tag: "herb", rarity: "uncommon",
                text: "Power: your dishes deal +2.", fx: { strength: 2 } },
  bigAwning: { name: "Big Awning", icon: "⛱️", cost: 2, kind: "prep", tag: "smoke", rarity: "uncommon",
                text: "Gain 14 Awning. Retain.", fx: { block: 14, retain: true } },
  secretSauce: { name: "Secret Sauce", icon: "🧂", cost: 1, kind: "prep", tag: "sour", rarity: "uncommon",
                text: "Apply 3 Sour. Draw 2.", fx: { vuln: 3, draw: 2 } },
  wokHei: { name: "Wok Hei Breath", icon: "🔥", cost: 2, kind: "dish", tag: "smoke", rarity: "uncommon",
                text: "Deal 8. If a combo fired this turn, deal 8 again.", fx: { dmg: 8, comboBonus: 8 } },
  candiedHaw: { name: "Candied Hawthorn", icon: "🍡", cost: 1, kind: "dish", tag: "sweet", rarity: "uncommon",
                text: "Deal 5 three times.", fx: { dmg: 5, hits: 3 } },
  oilSplash: { name: "Oil Splash", icon: "💦", cost: 1, kind: "dish", tag: "oil", rarity: "uncommon",
                text: "Deal 3 to a random customer, 4 times.", fx: { randomDmg: 3, hits: 4 } },
  miseEnPlace: { name: "Mise en Place", icon: "🧺", cost: 1, kind: "prep", tag: "herb", rarity: "uncommon",
                text: "Draw 3 cards. Exhaust.", fx: { draw: 3, exhaust: true } },
  secondStove: { name: "Second Stove", icon: "♨️", cost: 1, kind: "power", tag: "oil", rarity: "uncommon",
                text: "Power: +1 flame every turn.", fx: { energyPerTurn: 1 } },

  dragonFeast: { name: "Dragon Feast", icon: "🐉", cost: 3, kind: "dish", tag: "chili", rarity: "rare",
                text: "Deal 22. Exhaust.", fx: { dmg: 22, exhaust: true } },
  grandmasRecipe: { name: "Grandma's Recipe", icon: "📜", cost: 2, kind: "power", tag: "sweet", rarity: "rare",
                text: "Power: heal 3 each turn, dishes +1.", fx: { healPerTurn: 3, strength: 1 } },
  midnightBanquet: { name: "Midnight Banquet", icon: "🌙", cost: 2, kind: "dish", tag: "smoke", rarity: "rare",
                text: "Deal 10 to ALL. Gain 10 Awning.", fx: { dmg: 10, aoe: true, block: 10 } },
  goldenDumpling: { name: "Golden Dumpling", icon: "🥟", cost: 1, kind: "dish", tag: "oil", rarity: "rare",
                text: "Deal 8. Gain 15 gold.", fx: { dmg: 8, gold: 15 } },
  phoenixBroth: { name: "Phoenix Broth", icon: "🍥", cost: 2, kind: "prep", tag: "sour", rarity: "rare",
                text: "Heal 12. Draw 2. Exhaust.", fx: { heal: 12, draw: 2, exhaust: true } },

  coldLeftovers: { name: "Cold Leftovers", icon: "🦠", cost: 1, kind: "junk", tag: null, rarity: "junk",
                text: "Junk. Exhaust: take 1 scald.", fx: { selfDmg: 1, exhaust: true } },
  badReview: { name: "Bad Review", icon: "⭐", cost: 99, kind: "junk", tag: null, rarity: "junk",
                text: "Unplayable. Clogs your hand.", fx: {} },
};

const STARTER_DECK = [
  "wokToss", "wokToss", "wokToss", "wokToss",
  "prepBoard", "prepBoard", "prepBoard", "prepBoard",
  "chiliOil", "streetTea",
];

const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => ["common", "uncommon", "rare"].includes(CARDS[id].rarity));

// Combo Pot recipes: an unordered pair of flavor tags played in one turn.
const COMBOS = [
  { pair: ["chili", "oil"], name: "WOK FIRE!", icon: "🔥",
    text: "8 satisfaction to ALL customers", fx: { aoeDmg: 8 } },
  { pair: ["herb", "sour"], name: "BRIGHT BROTH", icon: "🍋",
    text: "Heal 4, draw 1", fx: { heal: 4, draw: 1 } },
  { pair: ["sweet", "smoke"], name: "CARAMEL GLAZE", icon: "🍮",
    text: "Gain 9 Awning and 1 flame", fx: { block: 9, energy: 1 } },
  { pair: ["chili", "sweet"], name: "SWEET HEAT", icon: "🌶️",
    text: "Deal 10 to your target", fx: { dmg: 10 } },
  { pair: ["oil", "smoke"], name: "CHAR & SIZZLE", icon: "♨️",
    text: "Dishes deal +1 this fight", fx: { strength: 1 } },
  { pair: ["herb", "sweet"], name: "GARDEN DESSERT", icon: "🌸",
    text: "Heal 3, gain 12 gold", fx: { heal: 3, gold: 12 } },
];

// Customers. moves: weighted intents. kind: hit (damage to reputation),
// guard (their block), buff (their strength), junk (add junk to your deck),
// heal (they recover appetite), multi (hit x times).
const CUSTOMERS = {
  auntie: { name: "Auntie Lin", title: "haggles for sport", hp: 34, hue: 350, hat: "bun", tier: 1,
    moves: [ { kind: "hit", n: 7, label: "Complain", w: 3 }, { kind: "guard", n: 8, label: "Picky Shield", w: 1 },
             { kind: "hit", n: 10, label: "Send It Back!", w: 1 } ] },
  student: { name: "Broke Student", title: "counts every coin", hp: 28, hue: 210, hat: "cap", tier: 1,
    moves: [ { kind: "hit", n: 6, label: "Rush Order", w: 3 }, { kind: "buff", n: 2, label: "Hungrier", w: 1 } ] },
  uncle: { name: "Uncle Bao", title: "regular since 1998", hp: 42, hue: 28, hat: "flat", tier: 1,
    moves: [ { kind: "hit", n: 8, label: "Old Stories", w: 2 }, { kind: "heal", n: 6, label: "Second Helping", w: 1 },
             { kind: "hit", n: 12, label: "Back In My Day", w: 1 } ] },
  tourist: { name: "Lost Tourist", title: "points at photos", hp: 36, hue: 160, hat: "sun", tier: 1,
    moves: [ { kind: "hit", n: 7, label: "Photo Flash", w: 2 }, { kind: "junk", n: 1, label: "Confused Order", w: 1 },
             { kind: "guard", n: 10, label: "Guidebook", w: 1 } ] },
  twins: { name: "Skewer Twins", title: "finish each other's orders", hp: 26, hue: 275, hat: "cap", tier: 2,
    moves: [ { kind: "multi", n: 4, hits: 2, label: "Double Trouble", w: 2 }, { kind: "hit", n: 9, label: "Twin Tantrum", w: 2 } ] },
  blogger: { name: "Food Blogger", title: "films everything", hp: 58, hue: 320, hat: "bun", tier: 2, elite: true,
    moves: [ { kind: "hit", n: 11, label: "Live Review", w: 2 }, { kind: "junk", n: 1, label: "One-Star Threat", w: 1, junk: "badReview" },
             { kind: "buff", n: 3, label: "Going Viral", w: 1 }, { kind: "multi", n: 5, hits: 2, label: "Comment Storm", w: 1 } ] },
  inspector: { name: "Health Inspector", title: "clipboard of doom", hp: 66, hue: 190, hat: "flat", tier: 2, elite: true,
    moves: [ { kind: "hit", n: 12, label: "Citation", w: 2 }, { kind: "guard", n: 14, label: "Regulations", w: 1 },
             { kind: "junk", n: 2, label: "Paperwork", w: 1 } ] },
  rival: { name: "Rival Stall Owner", title: "sabotage, politely", hp: 62, hue: 120, hat: "sun", tier: 2, elite: true,
    moves: [ { kind: "multi", n: 6, hits: 2, label: "Price War", w: 2 }, { kind: "buff", n: 2, label: "New Signboard", w: 1 },
             { kind: "hit", n: 15, label: "Queue Steal", w: 1 } ] },
  critic: { name: "THE CRITIC", title: "one review decides the street", hp: 118, hue: 45, hat: "top", tier: 3, boss: true,
    moves: [ { kind: "hit", n: 13, label: "Withering Note", w: 2 }, { kind: "guard", n: 16, label: "Unimpressed", w: 1 },
             { kind: "junk", n: 1, label: "Drafted Pan", w: 1, junk: "badReview" },
             { kind: "multi", n: 7, hits: 2, label: "Column Inches", w: 1 } ] },
};

// Relics are physical stall objects with a named rarity, shown as cards.
const RELICS = {
  copperWok: { name: "Copper Wok", icon: "🥘", rarity: "rare", text: "Your dishes deal +1 satisfaction." },
  luckyCat: { name: "Lucky Cat", icon: "🐱", rarity: "common", text: "Gain 8 extra gold after each fight." },
  paperLantern: { name: "Paper Lantern", icon: "🏮", rarity: "common", text: "Start each fight with 6 Awning." },
  chiliString: { name: "Chili String", icon: "🌶️", rarity: "rare", text: "Combos deal +3 / heal +2 more." },
  teaKettle: { name: "Tea Kettle", icon: "🫖", rarity: "uncommon", text: "Draw +1 card on turn 1 of each fight." },
  jadeChopsticks: { name: "Jade Chopsticks", icon: "🥢", rarity: "uncommon", text: "+1 flame on turn 1 of each fight." },
  festivalBanner: { name: "Festival Banner", icon: "🎏", rarity: "uncommon", text: "Heal 4 reputation after each fight." },
  ironStove: { name: "Iron Stove", icon: "🔥", rarity: "rare", text: "+1 max flame, every turn." },
};

// Street events: choice buttons with engine fx keys like cards, plus
// card (gain a random card), remove (thin the deck), relic, maxHp.
const EVENTS = [
  { id: "rain", icon: "🌧️", title: "Sudden Rain", art: "The awning drums. A soaked busker shelters by your stove, violin case open.",
    choices: [
      { label: "Feed the busker (free)", fx: { card: "random" }, note: "She teaches you a dish from her hometown." },
      { label: "Sell umbrellas from the crate", fx: { gold: 35 }, note: "Every last one. The rain stops, smug." },
      { label: "Wait it out under the awning", fx: { heal: 8 }, note: "Steam, tea, and a quiet minute." } ] },
  { id: "grandma", icon: "👵", title: "Grandma's Visit", art: "She tastes your broth, frowns, then smiles exactly one millimetre.",
    choices: [
      { label: "Ask what is missing", fx: { remove: 1 }, note: "“Less clutter.” She thins your recipe book." },
      { label: "Cook her the old way", fx: { maxHp: 6, heal: 6 }, note: "Your reputation grows roots." },
      { label: "Accept her lucky charm", fx: { relic: "random" }, note: "“For the stall, not for you.”" } ] },
  { id: "festival", icon: "🎆", title: "Lantern Festival", art: "The whole street glows. A cooking duel is announced at the archway!",
    choices: [
      { label: "Enter the duel (take 8 scald)", fx: { selfDmg: 8, relic: "random" }, note: "You lose the final by one dumpling — and win a prize anyway." },
      { label: "Work the festival crowd", fx: { gold: 45 }, note: "Your queue bends around the corner." },
      { label: "Watch the lanterns rise", fx: { heal: 10 }, note: "Some nights are for looking up." } ] },
  { id: "cat", icon: "🐈", title: "The Alley Cat", art: "A one-eared cat guards your crates like it pays rent.",
    choices: [
      { label: "Share the fish scraps", fx: { card: "rare" }, note: "It drags over a recipe card someone lost." },
      { label: "Shoo it (it ignores you)", fx: { gold: 20 }, note: "A tourist pays to photograph the standoff." } ] },
  { id: "supplier", icon: "🚚", title: "Wholesale Supplier", art: "“Bulk discount, tonight only, no questions about the truck.”",
    choices: [
      { label: "Buy the mystery crate (40 gold)", fx: { gold: -40, card: "rare", card2: "random" }, note: "Saffron! And something pickled beyond naming." },
      { label: "Buy sensible stock (15 gold)", fx: { gold: -15, heal: 12 }, note: "Fresh greens, honest prices." },
      { label: "Wave him off", fx: {}, note: "The truck rattles into the neon dark." } ] },
];

const STREET_NAMES = [
  "Lantern Lane", "Steam Alley", "Neon Corner", "Dumpling Row",
  "Midnight Market", "River Steps", "Old Archway", "Critic's Table",
];
