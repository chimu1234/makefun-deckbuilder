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
// gold, selfDmg, randomDmg, weakAll / vulnAll (status on every customer),
// potDmg (+dmg per flavor already in the Combo Pot), comboBonus, and
// onCombo (a power that triggers whenever a combo recipe ignites).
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
  chiveDumplings: { name: "Chive Dumplings", icon: "🥟", cost: 1, kind: "dish", tag: "herb", rarity: "common",
                text: "Deal 6. Heal 2 reputation.", fx: { dmg: 6, heal: 2 } },
  vinegarPeanuts: { name: "Vinegar Peanuts", icon: "🥜", cost: 1, kind: "dish", tag: "sour", rarity: "common",
                text: "Deal 5. Apply 1 Sour.", fx: { dmg: 5, vuln: 1 } },
  brownSugarBuns: { name: "Brown Sugar Buns", icon: "🍞", cost: 1, kind: "prep", tag: "sweet", rarity: "common",
                text: "Gain 6 Awning. Draw 1.", fx: { block: 6, draw: 1 } },
  sesameFlatbread: { name: "Sesame Flatbread", icon: "🫓", cost: 1, kind: "dish", tag: "oil", rarity: "common",
                text: "Deal 7. Gain 3 gold.", fx: { dmg: 7, gold: 3 } },
  smokedEgg: { name: "Tea-Smoked Egg", icon: "🥚", cost: 1, kind: "prep", tag: "smoke", rarity: "common",
                text: "Gain 6 Awning. Apply 1 Full.", fx: { block: 6, weak: 1 } },
  chiliCrispEggs: { name: "Chili Crisp Eggs", icon: "🍳", cost: 1, kind: "dish", tag: "chili", rarity: "common",
                text: "Deal 7. Take 1 scald.", fx: { dmg: 7, selfDmg: 1 } },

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
  herbOilNoodles: { name: "Herb Oil Noodles", icon: "🍝", cost: 2, kind: "dish", tag: "oil", rarity: "uncommon",
                text: "Deal 9. Draw 1.", fx: { dmg: 9, draw: 1 } },
  pickledRadish: { name: "Pickled Radish", icon: "🥒", cost: 1, kind: "prep", tag: "sour", rarity: "uncommon",
                text: "Apply 1 Sour to ALL. Gain 5 Awning.", fx: { vulnAll: 1, block: 5 } },
  honeyWalnuts: { name: "Honey Walnuts", icon: "🌰", cost: 1, kind: "dish", tag: "sweet", rarity: "uncommon",
                text: "Deal 6. Heal 3 reputation.", fx: { dmg: 6, heal: 3 } },
  charcoalSkewers: { name: "Charcoal Skewers", icon: "🍢", cost: 1, kind: "dish", tag: "smoke", rarity: "uncommon",
                text: "Deal 4 to a random customer, 3 times.", fx: { randomDmg: 4, hits: 3 } },
  malaPeanuts: { name: "Mala Peanuts", icon: "🌶️", cost: 1, kind: "power", tag: "chili", rarity: "uncommon",
                text: "Power: each combo also deals 2 to ALL.", fx: { onCombo: { aoeDmg: 2 } } },
  steamerBasket: { name: "Steamer Basket", icon: "🧺", cost: 1, kind: "power", tag: "herb", rarity: "uncommon",
                text: "Power: each combo also gains 4 Awning.", fx: { onCombo: { block: 4 } } },
  goldenSyrup: { name: "Golden Syrup", icon: "🍯", cost: 0, kind: "prep", tag: "sweet", rarity: "uncommon",
                text: "Gain 1 flame. Draw 1. Exhaust.", fx: { energy: 1, draw: 1, exhaust: true } },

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
  imperialBanquet: { name: "Imperial Banquet", icon: "👑", cost: 3, kind: "dish", tag: "sweet", rarity: "rare",
                text: "Deal 12 to ALL. Heal 6. Exhaust.", fx: { dmg: 12, aoe: true, heal: 6, exhaust: true } },
  volcanoNoodles: { name: "Volcano Noodles", icon: "🌋", cost: 2, kind: "dish", tag: "chili", rarity: "rare",
                text: "Deal 9, +4 per flavor already in the Pot.", fx: { dmg: 9, potDmg: 4 } },
  jadeHerbSoup: { name: "Jade Herb Soup", icon: "🍵", cost: 2, kind: "prep", tag: "herb", rarity: "rare",
                text: "Heal 8. Draw 2. Gain 8 Awning. Exhaust.", fx: { heal: 8, draw: 2, block: 8, exhaust: true } },
  smokedDuck: { name: "Smoked Duck", icon: "🦆", cost: 2, kind: "dish", tag: "smoke", rarity: "rare",
                text: "Deal 14. Apply 2 Full and 1 Sour.", fx: { dmg: 14, weak: 2, vuln: 1 } },
  citrusGlazeWings: { name: "Citrus Glaze Wings", icon: "🍗", cost: 2, kind: "dish", tag: "sour", rarity: "rare",
                text: "Apply 1 Sour. Deal 7 twice.", fx: { vuln: 1, dmg: 7, hits: 2 } },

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
  { pair: ["chili", "smoke"], name: "SMOKED CHILI", icon: "🌶️",
    text: "4 to ALL, apply 1 Full to ALL", fx: { aoeDmg: 4, weakAll: 1 } },
  { pair: ["oil", "herb"], name: "HERB OIL", icon: "🌿",
    text: "Gain 6 Awning, draw 1", fx: { block: 6, draw: 1 } },
  { pair: ["sour", "sweet"], name: "SWEET & SOUR", icon: "🍍",
    text: "Deal 8 to your target, heal 3", fx: { dmg: 8, heal: 3 } },
  { pair: ["herb", "smoke"], name: "TEA-SMOKED", icon: "🍵",
    text: "Gain 8 Awning, apply 1 Sour to ALL", fx: { block: 8, vulnAll: 1 } },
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
  nurse: { name: "Night-Shift Nurse", title: "on a 20-minute break", hp: 38, hue: 185, hat: "bun", tier: 1,
    moves: [ { kind: "hit", n: 8, label: "Quick, Please", w: 3 }, { kind: "heal", n: 5, label: "Power Nap", w: 1 },
             { kind: "guard", n: 9, label: "Clinical Eye", w: 1 } ] },
  rider: { name: "Delivery Rider", title: "double-parked, obviously", hp: 30, hue: 95, hat: "cap", tier: 1,
    moves: [ { kind: "multi", n: 3, hits: 2, label: "App Keeps Pinging", w: 2 },
             { kind: "hit", n: 9, label: "Five-Star or Else", w: 2 }, { kind: "buff", n: 2, label: "Rush Hour", w: 1 } ] },
  twins: { name: "Skewer Twins", title: "finish each other's orders", hp: 26, hue: 275, hat: "cap", tier: 2,
    moves: [ { kind: "multi", n: 4, hits: 2, label: "Double Trouble", w: 2 }, { kind: "hit", n: 9, label: "Twin Tantrum", w: 2 } ] },
  chessGrandpa: { name: "Chess Grandpa", title: "has seen every trick", hp: 52, hue: 260, hat: "flat", tier: 2,
    moves: [ { kind: "hit", n: 11, label: "Check!", w: 2 }, { kind: "guard", n: 12, label: "Castled", w: 1 },
             { kind: "buff", n: 2, label: "Endgame", w: 1 }, { kind: "heal", n: 7, label: "Tea Refill", w: 1 } ] },
  blogger: { name: "Food Blogger", title: "films everything", hp: 58, hue: 320, hat: "bun", tier: 2, elite: true,
    moves: [ { kind: "hit", n: 11, label: "Live Review", w: 2 }, { kind: "junk", n: 1, label: "One-Star Threat", w: 1, junk: "badReview" },
             { kind: "buff", n: 3, label: "Going Viral", w: 1 }, { kind: "multi", n: 5, hits: 2, label: "Comment Storm", w: 1 } ] },
  inspector: { name: "Health Inspector", title: "clipboard of doom", hp: 66, hue: 190, hat: "flat", tier: 2, elite: true,
    moves: [ { kind: "hit", n: 12, label: "Citation", w: 2 }, { kind: "guard", n: 14, label: "Regulations", w: 1 },
             { kind: "junk", n: 2, label: "Paperwork", w: 1 } ] },
  rival: { name: "Rival Stall Owner", title: "sabotage, politely", hp: 62, hue: 120, hat: "sun", tier: 2, elite: true,
    moves: [ { kind: "multi", n: 6, hits: 2, label: "Price War", w: 2 }, { kind: "buff", n: 2, label: "New Signboard", w: 1 },
             { kind: "hit", n: 15, label: "Queue Steal", w: 1 } ] },
  scalper: { name: "Queue Scalper", title: "sells your own spots back", hp: 60, hue: 15, hat: "sun", tier: 2, elite: true,
    moves: [ { kind: "multi", n: 5, hits: 2, label: "Fake Queue", w: 2 }, { kind: "hit", n: 14, label: "Markup!", w: 1 },
             { kind: "junk", n: 1, label: "Forged Ticket", w: 1 }, { kind: "buff", n: 2, label: "Cornering Demand", w: 1 } ] },
  critic: { name: "THE CRITIC", title: "one review decides the street", hp: 132, hue: 45, hat: "top", tier: 3, boss: true,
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
  bambooSteamer: { name: "Bamboo Steamer", icon: "🍱", rarity: "common", text: "Heal 3 reputation at the start of each fight." },
  redEnvelope: { name: "Red Envelope", icon: "🧧", rarity: "common", text: "Gain 40 gold immediately." },
  porcelainSpoon: { name: "Porcelain Spoon", icon: "🥄", rarity: "common", text: "Tea breaks heal 26 instead of 18." },
  saffronTin: { name: "Saffron Tin", icon: "🫙", rarity: "uncommon", text: "Gain 15 extra gold after elite fights." },
  castIronLadle: { name: "Cast-Iron Ladle", icon: "🍴", rarity: "uncommon", text: "Combo Pot recipes also gain 4 Awning." },
  mooncakeMold: { name: "Mooncake Mold", icon: "🥮", rarity: "uncommon", text: "Start each fight: apply 1 Sour to ALL customers." },
  dragonLantern: { name: "Dragon Lantern", icon: "🪔", rarity: "rare", text: "+8 max reputation and heal 8 when picked up." },
  goldenAbacus: { name: "Golden Abacus", icon: "🧮", rarity: "rare", text: "Shop prices are 20% lower." },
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
  { id: "wallet", icon: "👛", title: "A Lost Wallet", art: "Fat, warm from someone's pocket, sitting by the stool leg. Nobody is watching. The lanterns are.",
    choices: [
      { label: "Chase down the owner", fx: { card: "random" }, note: "She is a chef from two streets over. She pays in recipes." },
      { label: "Keep the cash", fx: { gold: 40 }, note: "It spends the same. It just tastes different." },
      { label: "Hand it to the street warden", fx: { heal: 6 }, note: "He nods like he has seen this film. You sleep well." } ] },
  { id: "stove", icon: "🔧", title: "The Stove Splutters", art: "Blue flame, orange flame, no flame. The queue pretends not to notice.",
    choices: [
      { label: "Fix it yourself (take 5 scald)", fx: { selfDmg: 5, relic: "random" }, note: "Burned knuckles, steady flame — and a part worth keeping." },
      { label: "Pay the smith (30 gold)", fx: { gold: -30, maxHp: 4, heal: 4 }, note: "He rebuilds it better than new and refuses your soup." },
      { label: "Cook over candles tonight", fx: { card: "rare" }, note: "Slow, smoky, unforgettable. Someone writes it down." } ] },
  { id: "parade", icon: "🎺", title: "Midnight Parade", art: "Drums, a paper dragon, and forty dancers who have not eaten since dusk.",
    choices: [
      { label: "Dance with the troupe", fx: { maxHp: 5, heal: 5 }, note: "You are terrible. The street loves you for it." },
      { label: "Sell skewers to the dancers", fx: { gold: 38 }, note: "The dragon itself stops for seconds." },
      { label: "Slip away down Steam Alley", fx: { card: "random" }, note: "A quiet stall, a shared pot, a new idea." } ] },
  { id: "fortune", icon: "🔮", title: "The Fortune Teller", art: "“I see a tall man with a notebook. He is… hungry.” She holds out her palm.",
    choices: [
      { label: "Cross her palm (20 gold)", fx: { gold: -20, card: "rare" }, note: "“Cook this on the eighth street.” She is very specific." },
      { label: "Ask what to stop cooking", fx: { remove: 1 }, note: "She points without looking. She is right." },
      { label: "Thank her and move on", fx: { heal: 5 }, note: "Some futures you season yourself." } ] },
];

const STREET_NAMES = [
  "Lantern Lane", "Steam Alley", "Neon Corner", "Dumpling Row",
  "Midnight Market", "River Steps", "Old Archway", "Critic's Table",
];

// Content counts, computed from the tables above — the title screen, win
// screen and README quote these numbers, and they can never drift from
// what is actually in the pools.
const COUNTS = {
  cards: Object.keys(CARDS).length,
  recipes: Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "junk").length,
  junk: Object.keys(CARDS).filter((id) => CARDS[id].rarity === "junk").length,
  rewardPool: REWARD_POOL.length,
  relics: Object.keys(RELICS).length,
  customers: Object.keys(CUSTOMERS).length,
  elites: Object.keys(CUSTOMERS).filter((id) => CUSTOMERS[id].elite).length,
  combos: COMBOS.length,
  events: EVENTS.length,
  streets: STREET_NAMES.length,
  flavors: Object.keys(TAGS).length,
};
