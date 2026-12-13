// engine.js — run state, seeded map generation and combat rules for Lantern Wok.
// One job: the simulation. It never touches the DOM; render.js reads state,
// main.js feeds it player actions, and every visual effect is queued in
// state.fx for render.js to play (damage numbers, shakes, banners).
"use strict";

// Small deterministic RNG (mulberry32) so a seed always builds the same street.
function makeRng(seed) {
  let a = seed >>> 0;
  const rng = function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Exposed so a saved run resumes the exact same random stream.
  rng.getState = () => a >>> 0;
  rng.setState = (v) => { a = v | 0; };
  return rng;
}

const Engine = (() => {
  let rng = makeRng(1);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const irnd = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // ---- map: 18 streets, 3 acts of 6, one boss crowning each act ----------
  // Within an act, local rows 0..4 are branching choices (2-3 stalls each)
  // and local row 5 is that act's boss. Constraints: act I opens with plain
  // customer fights; every act guarantees an elite on local row 2 and a
  // rest-or-shop breather on local row 4, right before its boss; elites
  // get likelier in later acts. Beating an act boss opens the next act.
  function genMap(ascension) {
    const rows = [];
    const kindsFor = (row) => {
      const act = actOfRow(row), local = row % ACT_ROWS;
      if (row === 0) return ["battle", "battle", "battle"];
      if (local === 0) return ["battle", "battle", "event", "rest", "shop"]; // post-boss breather choice
      if (local === 4) return ["rest", "shop", "battle", "event"];
      const pool = ["battle", "battle", "battle", "event", "shop", "rest", "treasure"];
      if (act >= 1 || local >= 2 || ascension >= 3) pool.push("elite", "elite");
      if (act >= 2 || local >= 3) pool.push("elite");
      return pool;
    };
    for (let row = 0; row < ACTS.length * ACT_ROWS; row++) {
      const local = row % ACT_ROWS;
      if (local === ACT_ROWS - 1) { // act boss
        rows.push([{ id: row + "-0", row, col: 0, kind: "boss",
          bossId: ACTS[actOfRow(row)].boss, done: false, links: [] }]);
        continue;
      }
      const count = row === 0 ? 2 : irnd(2, 3);
      const nodes = [];
      for (let i = 0; i < count; i++) {
        let kind = pick(kindsFor(row));
        if (local === 2 && i === 0) kind = "elite"; // guaranteed elite each act
        if (local === 4 && i === 0) kind = rng() < 0.5 ? "rest" : "shop"; // guaranteed breather before the boss
        if (nodes.some((n) => n.kind === kind) && kind !== "battle") kind = "battle";
        nodes.push({ id: row + "-" + i, row, col: i, kind, done: false, links: [] });
      }
      rows.push(nodes);
    }
    // Link each node to 1-2 nodes in the next row; guarantee every node is
    // reachable and every node can reach the final boss.
    for (let row = 0; row < rows.length - 1; row++) {
      const cur = rows[row], next = rows[row + 1];
      cur.forEach((node, i) => {
        const near = next.filter((n) => Math.abs(n.col - i) <= 1);
        node.links = shuffle(near.slice()).slice(0, irnd(1, Math.min(2, near.length))).map((n) => n.id);
        if (!node.links.length) node.links = [pick(next).id];
      });
      next.forEach((n) => {
        if (!cur.some((c) => c.links.includes(n.id))) pick(cur).links.push(n.id);
      });
    }
    return rows;
  }

  function newRun(seed, ascension) {
    rng = makeRng(seed);
    const state = {
      seed, screen: "title", // title | map | battle | reward | event | shop | rest | end
      hp: 72, maxHp: 72, gold: 65,
      deck: STARTER_DECK.slice(), relics: [], sauces: [pick(Object.keys(SAUCES))],
      map: genMap(ascension || 0), at: null, visited: [],
      battle: null, reward: null, event: null, shop: null,
      score: 0, fightsWon: 0, combosFired: 0, cardsPlayed: 0,
      fx: [], log: [], weather: pick(["clear", "clear", "breeze", "drizzle", "festival"]),
      won: false, turnCount: 0, loop: 0, bossesBeaten: 0, daily: false, ascension: ascension || 0, ending: null,
    };
    return state;
  }

  const hasRelic = (s, id) => s.relics.includes(id);
  // Heat / Wok Hei gauge 0-10: SEAR cards stoke it, payoff cards spend it.
  // Tiers: 3+ Sizzling, 5+ Wok Hei (dishes +2), 8+ Blazing (dishes +4).
  function gainHeat(s, n) {
    const b = s.battle; if (!b || !n) return;
    if (n > 0 && hasRelic(s, "bellows")) n += 1;
    const before = b.heat;
    b.heat = Math.max(0, Math.min(10, b.heat + n));
    if (b.heat !== before) fx(s, { type: "float", where: "player",
      text: "🔥 Heat " + before + "→" + b.heat, cls: "gold" });
  }
  const heatBonus = (s) => !s.battle ? 0 : s.battle.heat >= 8 ? 4 : s.battle.heat >= 5 ? 2 : 0;
  // Weather bends the Heat economy: clear nights hold Heat, drizzle douses it.
  const coolAmount = (s) => s.weather === "clear" ? 1 : s.weather === "drizzle" ? 3 : 2;
  const randomSauce = () => pick(Object.keys(SAUCES));
  function gainSauce(s, id) {
    if (!id || !SAUCES[id]) return false;
    if (!s.sauces) s.sauces = [];
    if (s.sauces.length >= SAUCE_SLOTS) {
      s.gold += 20; log(s, "Sauce slots full — " + SAUCES[id].name + " sold for 20 gold.");
      return true;
    }
    s.sauces.push(id);
    log(s, "Sauce bottle: " + SAUCES[id].name + " — " + SAUCES[id].text);
    return true;
  }
  // One-shot consumable, free action in battle. Sauce damage is flat
  // (no dish strength, no Tasting Spoon) but Sour still multiplies it.
  function useSauce(s, index, targetUid) {
    const b = s.battle;
    if (!b || b.busy || s.screen !== "battle" || !s.sauces) return false;
    const id = s.sauces[index];
    if (!id || !SAUCES[id]) return false;
    s.sauces.splice(index, 1);
    const f = SAUCES[id].fx, alive = () => b.customers.filter((c) => !c.satisfied);
    fx(s, { type: "banner", text: SAUCES[id].name + "!" });
    log(s, "Used " + SAUCES[id].name + " — " + SAUCES[id].text);
    if (f.block) b.block += f.block;
    if (f.heal) heal(s, f.heal);
    if (f.energy) b.energy += f.energy;
    if (f.vulnAll) alive().forEach((c) => { c.vuln += f.vulnAll; });
    if (f.weakAll) alive().forEach((c) => { c.weak += f.weakAll; });
    if (f.heat) gainHeat(s, f.heat);
    if (f.draw) drawCards(s, f.draw);
    if (f.dmg) {
      const t = b.customers.find((c) => c.uid === targetUid && !c.satisfied) || alive()[0];
      if (t) damageCustomer(s, t, f.dmg, SAUCES[id].name, { flat: true });
    }
    if (s.hp > 0 && b.customers.every((c) => c.satisfied)) winBattle(s);
    return true;
  }
  // Opening-hand redraw, once per fight, before any card is played.
  function mulligan(s) {
    const b = s.battle;
    if (!b || s.screen !== "battle" || b.turn !== 1 || b.mulliganUsed ||
        b.playedThisTurn > 0 || !b.hand.length) return false;
    const n = b.hand.length;
    b.hand.forEach((id) => b.discard.push(id));
    b.hand = []; b.mulliganUsed = true;
    drawCards(s, n);
    log(s, "Redrew the opening hand (" + n + " cards).");
    fx(s, { type: "shuffle" });
    return true;
  }
  const heatTier = (h) => h >= 8 ? "BLAZING +4" : h >= 5 ? "WOK HEI +2" : h >= 3 ? "Sizzling" : "Cold wok";
  function fx(s, e) { s.fx.push(e); }
  function log(s, text) { s.log.unshift(text); if (s.log.length > 6) s.log.pop(); }

  // Appetite scaling by street: +14% per street, plus an Act III step.
  // Exported so screenshot staging quotes real-run numbers.
  const appetiteScale = (row) => 1 + row * 0.14 + (actOfRow(row) === 2 ? 0.15 : 0);

  // ---- battle setup --------------------------------------------------------
  function spawnCustomers(s, kind, row) {
    const tier1 = Object.keys(CUSTOMERS).filter((id) => CUSTOMERS[id].tier === 1);
    const tier2 = Object.keys(CUSTOMERS).filter(
      (id) => CUSTOMERS[id].tier === 2 && !CUSTOMERS[id].elite);
    const elites = Object.keys(CUSTOMERS).filter((id) => CUSTOMERS[id].elite);
    const act = actOfRow(row), local = row % ACT_ROWS;
    let ids;
    if (kind === "boss") ids = [ACTS[act].boss];
    else if (kind === "elite") {
      const v = pick(ELITE_VARIANTS.concat(elites.flatMap((id) => [[id, null], [id, null]])));
      ids = [v[0]]; s._pendingTrait = v[1];
    }
    // Crowds thicken act by act: pairs are a treat in act I, the norm by
    // act III, where two heavyweights can share a table.
    else if (act === 2 && rng() < 0.3) ids = shuffle(tier2.slice()).slice(0, 2);
    else if (act >= 1 && rng() < 0.55) ids = [pick(tier2), pick(tier1)];
    else if (act >= 1 || local >= 3) ids = rng() < 0.6 ? shuffle(tier1.slice()).slice(0, 2) : [pick(tier1)];
    else if (local >= 1 && rng() < 0.35) ids = [pick(tier1), pick(tier2)];
    else ids = [pick(tier1)];
    return ids.map((id, i) => {
      const base = CUSTOMERS[id];
      // Endless nights scale appetite up loop by loop (see continueEndless).
      const trait = kind === "elite" && i === 0 ? s._pendingTrait : null;
      // v9: the run is 18 streets; appetite scaling ends far higher
      // than v8's 8-street curve (row 17 ≈ ×3.5) because the deck,
      // the player's deck, relics and two act-boss rewards grow with it.
      // Bot-verified below in the README balance audit.
      const scale = appetiteScale(row) * (1 + (s.loop || 0) * 0.35) *
        (s.ascension >= 1 ? 1.1 : 1) * (s.ascension >= 3 ? 1.08 : 1) *
        (base.boss && s.ascension >= 5 ? 1.07 : 1) *
        (trait === "armored" ? 1.2 : trait === "impatient" ? 0.85 : 1);
      const hp = Math.round(base.hp * scale) + irnd(-2, 3);
      return {
        uid: id + "-" + i + "-" + Math.floor(rng() * 1e6), id,
        name: trait ? TRAITS[trait].name + " " + base.name : base.name, trait,
        title: base.title, hue: base.hue, hat: base.hat, elite: !!base.elite || kind === "elite",
        boss: !!base.boss, act: base.boss ? base.act : act, row, hp, maxHp: hp, block: 0, strength: 0,
        weak: 0, vuln: 0, intent: null, nextIntent: null, phase: 1, satisfied: false,
      };
    });
  }

  // Each act boss has 3 phases (66% / 33% appetite) and its own mechanic:
  // Madame Lantern banks block (Gilded Toll), the Steam Baron vents your
  // Heat (Pressure Valve), The Critic's intents sharpen (The Pen).
  function checkBossPhase(s, c) {
    if (!c.boss || c.satisfied) return;
    const frac = c.hp / c.maxHp;
    const phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    if (phase !== c.phase) {
      const was = c.phase;
      c.phase = phase;
      const base = CUSTOMERS[c.id];
      if (c.id === "critic" && c.nextIntent) {
        // The previewed next intent gains the new phase pressure now, so
        // the pill the player reads is still the move that will happen.
        if (was < 2 && phase >= 2 && c.nextIntent.kind === "hit") c.nextIntent.n += 3;
        if (was < 3 && phase === 3 && c.nextIntent.kind === "multi") c.nextIntent.hits += 1;
      }
      if (c.id === "lanternMadame" && phase === 2) c.block += 10;
      if (c.id === "lanternMadame" && phase === 3) c.strength += 2;
      if (c.id === "steamBaron" && phase === 2) c.strength += 1;
      if (c.id === "steamBaron" && phase === 3) { c.strength += 2; c.block += 14; }
      if (c.id === "critic" && phase === 3) c.strength += 3;
      fx(s, { type: "banner", text: base.phaseNames[phase - 1] });
      fx(s, { type: "shake", power: 0.8 });
      log(s, base.phaseNames[phase - 1] + " — phase " + phase + "/3 · " +
        base.mechanic.name + ": " + base.mechanic.text);
    }
  }
  // Pressure Valve threshold by phase; the vent is checked after Heat
  // cools at end of turn, before customers act. Render quotes this exact
  // math in the decision strip and the End Turn consequence.
  const ventThreshold = (c) => 7 - c.phase; // phase 1: 6, phase 2: 5, phase 3: 4
  function bossVent(s) {
    const b = s.battle;
    if (!b) return null;
    const c = b.customers.find((x) => x.boss && !x.satisfied && x.id === "steamBaron");
    if (!c) return null;
    const cooled = Math.max(0, b.heat - coolAmount(s));
    return { c, threshold: ventThreshold(c), cooled, will: cooled >= ventThreshold(c) };
  }
  // Gilded Toll block Madame Lantern banks after she acts (phase 2+).
  const tollBlock = (c) => c.id === "lanternMadame" && c.phase >= 2 ? (c.phase === 3 ? 12 : 8) : 0;
  function rollMove(c) {
    const moves = CUSTOMERS[c.id].moves;
    let total = 0; moves.forEach((m) => { total += m.w; });
    let r = rng() * total, move = moves[0];
    for (const m of moves) { r -= m.w; if (r <= 0) { move = m; break; } }
    return { ...move };
  }
  // c.intent is final once shown: endTurn promotes the previewed nextIntent
  // verbatim, and rollIntent only rolls the NEW preview. The pill never lies.
  function rollIntent(s, c) {
    c._freshIntent = !c.intent;
    if (!c.intent) c.intent = rollMove(c);
    if (c._freshIntent && (c.intent.kind === "hit" || c.intent.kind === "multi")) {
      if (s.ascension >= 2) c.intent.n += 1;
      if (c.trait === "impatient") c.intent.n += 2;
      if (c.boss && s.ascension >= 5) c.intent.n += 2;
      c.intent.n += actOfRow(c.row) + Math.floor(c.row / 5); // deeper streets hit harder
      if (s.loop) c.intent.n += s.loop * 2; // endless nights hit harder
    }
    if (c.boss) {
      checkBossPhase(s, c);
      // Phase pressure applies to a freshly rolled intent only; a previewed
      // intent was already adjusted when it was rolled (see below), except
      // when the phase changed after the preview was shown.
      if (c._freshIntent) {
        if (c.id === "critic" && c.phase >= 2 && c.intent.kind === "hit") c.intent.n += 3;
        if (c.id === "critic" && c.phase === 3 && c.intent.kind === "multi") c.intent.hits += 1;
        c._freshIntent = false;
      }
    }
    // Next-intent preview: the move after this one, shown under the pill.
    // Its numbers get the same modifiers now, so the preview is exact.
    if (!c.nextIntent) {
      c.nextIntent = rollMove(c);
      const nx = c.nextIntent;
      if (nx.kind === "hit" || nx.kind === "multi") {
        if (s.ascension >= 2) nx.n += 1;
        if (c.trait === "impatient") nx.n += 2;
        if (c.boss && s.ascension >= 5) nx.n += 2;
        nx.n += actOfRow(c.row) + Math.floor(c.row / 5);
        if (s.loop) nx.n += s.loop * 2;
        if (c.id === "critic" && c.phase >= 2 && nx.kind === "hit") nx.n += 3;
        if (c.id === "critic" && c.phase === 3 && nx.kind === "multi") nx.hits += 1;
      }
    }
  }

  function startBattle(s, kind, row) {
    const b = {
      kind, row, turn: 0, energy: 0, maxEnergy: 3 + (hasRelic(s, "ironStove") ? 1 : 0),
      drawPile: shuffle(s.deck.slice()), hand: [], discard: [], exhausted: [],
      customers: spawnCustomers(s, kind, row), target: 0,
      block: (hasRelic(s, "paperLantern") ? 6 : 0) + (s.weather === "drizzle" ? 4 : 0),
      strength: hasRelic(s, "copperWok") ? 1 : 0,
      powers: [], pot: [], combosThisTurn: 0, busy: false, heat: hasRelic(s, "wokRing") ? 3 : 0, firstDish: true, bonusGold: 0,
      mulliganUsed: false, playedThisTurn: 0,
    };
    s.battle = b; s.screen = "battle";
    if (hasRelic(s, "mooncakeMold")) b.customers.forEach((c) => { c.vuln += 1; });
    b.customers.forEach((c) => { if (c.trait === "picky") c.block += 14; });
    if (hasRelic(s, "bambooSteamer")) heal(s, 3, true);
    b.customers.forEach((c) => rollIntent(s, c));
    startTurn(s, true);
    log(s, kind === "boss" ? CUSTOMERS[b.customers[0].id].phaseNames[0] + " — " +
        CUSTOMERS[b.customers[0].id].mechanic.name + ": " + CUSTOMERS[b.customers[0].id].mechanic.text
      : kind === "elite" ? "A formidable customer takes a stool!"
      : "Customers gather at the stall…");
  }

  function drawCards(s, n) {
    const b = s.battle;
    for (let i = 0; i < n; i++) {
      if (!b.drawPile.length) {
        if (!b.discard.length) return;
        b.drawPile = shuffle(b.discard); b.discard = [];
        fx(s, { type: "shuffle" });
      }
      if (b.hand.length >= 10) {
        const burned = b.drawPile.pop(); b.discard.push(burned);
        log(s, "Hand full — " + cardDef(burned).name + " burned to the discard pile.");
        fx(s, { type: "float", where: "player", text: "Hand full!", cls: "hurt" });
        continue;
      }
      b.hand.push(b.drawPile.pop());
    }
  }

  function startTurn(s, first) {
    const b = s.battle;
    b.turn++; s.turnCount++;
    // Customer block halves at the start of your turn (first turn exempt,
    // so Picky's starting block is real). Without this, guard intents and
    // Madame Lantern's Gilded Toll stack forever into an unbreakable wall
    // and a soft-locked fight — bot-found in the v9 audit (653 block).
    if (!first) b.customers.forEach((c) => { c.block = Math.floor(c.block / 2); });
    if (!first) b.block = hasRelic(s, "queueRope") ? Math.floor(b.block / 2) : 0;
    b.energy = b.maxEnergy + (first && hasRelic(s, "jadeChopsticks") ? 1 : 0);
    b.powers.forEach((p) => {
      const f = cardDef(p).fx;
      if (f.energyPerTurn) b.energy += f.energyPerTurn;
      if (f.healPerTurn) heal(s, f.healPerTurn, true);
      if (f.heatPerTurn) gainHeat(s, f.heatPerTurn);
    });
    b.pot = []; b.combosThisTurn = 0; b.playedThisTurn = 0;
    drawCards(s, 5 + (first && hasRelic(s, "teaKettle") ? 1 : 0) +
      (first && s.weather === "breeze" ? 1 : 0));
    fx(s, { type: "turn", n: b.turn });
  }

  function heal(s, n, quiet) {
    const before = s.hp;
    s.hp = Math.min(s.maxHp, s.hp + n);
    if (s.hp > before) fx(s, { type: "float", where: "player", text: "+" + (s.hp - before), cls: "heal" });
  }

  function hurtPlayer(s, n, source) {
    const b = s.battle;
    let left = n;
    if (b && b.block > 0) { const absorbed = Math.min(b.block, left); b.block -= absorbed; left -= absorbed; }
    if (left > 0) {
      s.hp -= left;
      fx(s, { type: "float", where: "player", text: "-" + left, cls: "hurt" });
      fx(s, { type: "shake", power: Math.min(1, 0.3 + left / 18) });
      log(s, source + " costs you " + left + " reputation.");
    } else {
      fx(s, { type: "float", where: "player", text: "Blocked!", cls: "block" });
    }
    if (s.hp <= 0) { s.hp = 0; endRun(s, false); }
  }

  // opts.flat: combo/power damage does not take the dish strength bonus.
  function damageCustomer(s, c, raw, label, opts) {
    if (c.satisfied) return 0;
    let n = raw + (s.battle && !(opts && opts.flat) ? s.battle.strength : 0);
    if (c.vuln > 0) n = Math.floor(n * (c.trait === "picky" ? 1.25 : 1.5));
    let left = n;
    if (c.block > 0) { const absorbed = Math.min(c.block, left); c.block -= absorbed; left -= absorbed; }
    c.hp -= left;
    fx(s, { type: "float", where: c.uid, text: left > 0 ? "-" + left : "Blocked", cls: left >= 12 ? "crit" : "dmg" });
    fx(s, { type: "hit", where: c.uid, power: Math.min(1, 0.25 + n / 22) });
    if (label) log(s, label + " → " + c.name + " (" + left + ")");
    if (c.hp <= 0 && !c.satisfied) {
      c.hp = 0; c.satisfied = true;
      fx(s, { type: "satisfied", where: c.uid });
      log(s, c.name + " is delighted! \u201cBest on the street!\u201d");
      s.score += c.boss ? 300 + (c.act || 0) * 100 : c.elite ? 160 : 70;
      if (c.trait === "generous" && s.battle) s.battle.bonusGold += 45;
      if (c.trait === "regular") heal(s, 8, true);
    }
    checkBossPhase(s, c);
    return left;
  }

  // ---- playing cards -------------------------------------------------------
  function canPlay(s, cardId) {
    const b = s.battle; if (!b || b.busy || s.screen !== "battle") return false;
    const card = cardDef(cardId);
    if (card.cost === "X") return b.energy >= 1;
    if (card.cost > b.energy) return false;
    return card.kind !== "junk" || cardId === "coldLeftovers";
  }

  function applyCardFx(s, cardId, targetUid, xSpent) {
    const b = s.battle, card = cardDef(cardId), f = card.fx;
    const alive = () => b.customers.filter((c) => !c.satisfied);
    let target = b.customers.find((c) => c.uid === targetUid && !c.satisfied) || alive()[0];
    if (f.block) { b.block += f.block; fx(s, { type: "float", where: "player", text: "+" + f.block + " 🛡️", cls: "block" }); }
    if (f.heal) heal(s, f.heal);
    if (f.draw) drawCards(s, f.draw);
    if (f.energy) b.energy += f.energy;
    if (f.gold) { s.gold += f.gold; fx(s, { type: "float", where: "player", text: "+" + f.gold + " 🪙", cls: "gold" }); }
    if (f.strength && card.kind !== "power") b.strength += f.strength;
    if (card.kind === "power") {
      b.powers.push(cardId);
      if (f.strength) b.strength += f.strength;
      fx(s, { type: "banner", text: card.name + "!" });
    }
    if (target && f.weak) target.weak += f.weak;
    if (target && f.vuln) target.vuln += f.vuln;
    if (f.weakAll) alive().forEach((c) => { c.weak += f.weakAll; });
    if (f.vulnAll) alive().forEach((c) => { c.vuln += f.vulnAll; });
    if (f.heat) gainHeat(s, f.heat);
    if (f.cool) { const cooled = Math.min(b.heat, f.cool); gainHeat(s, -f.cool);
      if (cooled && hasRelic(s, "iceBucket")) heal(s, 2, true); }
    const spoon = b.firstDish && hasRelic(s, "tastingSpoon") ? 3 : 0;
    if (f.xDmg) {
      const dmg = f.xDmg * (xSpent || 0) + heatBonus(s) + spoon;
      if (f.heatPerX) gainHeat(s, f.heatPerX * (xSpent || 0));
      if (target && !target.satisfied) damageCustomer(s, target, dmg, card.name);
      else { const t2 = alive()[0]; if (t2) damageCustomer(s, t2, dmg, card.name); }
    }
    if (f.dmg) {
      // Volcano Noodles: flavors in the Pot and Heat feed the dish.
      let dmg = f.dmg + (f.potDmg ? f.potDmg * b.pot.length : 0) + heatBonus(s);
      if (f.heatDmg) { dmg += f.heatDmg * b.heat;
        fx(s, { type: "float", where: "player", text: "🔥 Heat " + b.heat + "→" + Math.floor(b.heat / 2), cls: "gold" });
        b.heat = Math.floor(b.heat / 2); }
      const hits = f.hits || 1;
      for (let h = 0; h < hits; h++) {
        const hitDmg = dmg + (h === 0 ? spoon : 0); // Tasting Spoon: first hit only
        if (f.aoe) alive().slice().forEach((c) => damageCustomer(s, c, hitDmg, h === 0 ? card.name : null));
        else if (target && !target.satisfied) damageCustomer(s, target, hitDmg, h === 0 ? card.name : null);
        else { target = alive()[0]; if (target) damageCustomer(s, target, hitDmg, null); }
      }
      if (f.comboBonus && (b.combosThisTurn > 0 || b._willCombo)) {
        // Retarget if the main hit satisfied the target: the previewed
        // combo bonus is never silently wasted on a delighted customer.
        const t2 = target && !target.satisfied ? target : alive()[0];
        if (t2) damageCustomer(s, t2, f.comboBonus, "Combo bonus");
      }
    }
    if (f.randomDmg) {
      for (let h = 0; h < (f.hits || 1); h++) {
        const pool = alive(); if (!pool.length) break;
        damageCustomer(s, pick(pool), f.randomDmg + (h === 0 ? spoon : 0), h === 0 ? card.name : null);
      }
    }
    if (card.kind === "dish") b.firstDish = false;
    if (f.selfDmg) hurtPlayer(s, f.selfDmg, card.name);
    return target;
  }

  // The Combo Pot: when a played card's flavor pairs with a different flavor
  // already in the pot this turn, the recipe fires once and both tags are spent.
  function checkCombo(s, cardId, targetUid) {
    const b = s.battle, tag = cardDef(cardId).tag;
    if (!tag) return;
    for (const combo of COMBOS) {
      if (!combo.pair.includes(tag)) continue;
      const other = combo.pair.find((t) => t !== tag);
      const idx = b.pot.indexOf(other);
      if (idx === -1) continue;
      b.pot.splice(idx, 1);
      // Combo chains: the 2nd recipe in a turn pays +2, the 3rd +4, and so
      // on (damage / heal / Awning / gold). Sequencing flavors to chain
      // two recipes in one turn is the expert line.
      const chain = b.combosThisTurn, chainBonus = chain * 2;
      b.combosThisTurn++; s.combosFired++; s.score += 25 + chain * 10;
      const boost = hasRelic(s, "chiliString") ? 1 : 0;
      fx(s, { type: "combo", name: combo.name + (chain ? " CHAIN ×" + (chain + 1) : ""),
        icon: combo.icon, text: comboText(s, combo, chain) });
      log(s, "Combo! " + combo.name + (chain ? " (chain ×" + (chain + 1) + ")" : "") +
        " — " + comboText(s, combo, chain));
      const f = combo.fx;
      if (f.aoeDmg) b.customers.filter((c) => !c.satisfied).forEach((c) => damageCustomer(s, c, f.aoeDmg + boost * 3 + chainBonus, combo.name, { flat: true }));
      if (f.dmg) {
        const t = b.customers.find((c) => c.uid === targetUid && !c.satisfied) ||
          b.customers.find((c) => !c.satisfied);
        if (t) damageCustomer(s, t, f.dmg + boost * 3 + chainBonus, combo.name, { flat: true });
      }
      if (f.heal) heal(s, f.heal + boost * 2 + chainBonus);
      if (f.draw) drawCards(s, f.draw);
      if (f.block) b.block += f.block + chainBonus;
      if (f.energy) b.energy += f.energy;
      if (f.strength) b.strength += f.strength;
      if (f.gold) s.gold += f.gold + chainBonus;
      if (f.weakAll) b.customers.filter((c) => !c.satisfied).forEach((c) => { c.weak += f.weakAll; });
      if (f.vulnAll) b.customers.filter((c) => !c.satisfied).forEach((c) => { c.vuln += f.vulnAll; });
      if (hasRelic(s, "castIronLadle")) b.block += 4;
      if (hasRelic(s, "spiceRack")) gainHeat(s, 1);
      // Combo-triggered powers (Mala Peanuts, Steamer Basket) fire here.
      b.powers.forEach((p) => {
        const oc = cardDef(p).fx.onCombo;
        if (!oc) return;
        if (oc.aoeDmg) b.customers.filter((c) => !c.satisfied)
          .forEach((c) => damageCustomer(s, c, oc.aoeDmg, cardDef(p).name, { flat: true }));
        if (oc.block) b.block += oc.block;
        if (oc.heal) heal(s, oc.heal);
        if (oc.draw) drawCards(s, oc.draw);
        if (oc.gold) s.gold += oc.gold;
        if (oc.heat) gainHeat(s, oc.heat);
      });
      return; // one combo per card; leftover tags stay in the pot
    }
    if (!b.pot.includes(tag)) b.pot.push(tag);
  }

  // Exact combo payoff right now, relic, power and chain modifiers included.
  // chainOverride: which combo this would be this turn (0 = first); by
  // default the next combo's chain level, which is what previews quote.
  function comboText(s, combo, chainOverride) {
    const f = combo.fx, boost = hasRelic(s, "chiliString") ? 1 : 0, parts = [];
    const chain = chainOverride !== undefined ? chainOverride
      : (s.battle ? s.battle.combosThisTurn : 0);
    const cb = chain * 2;
    if (f.aoeDmg) parts.push((f.aoeDmg + boost * 3 + cb) + " satisfaction to ALL customers");
    if (f.dmg) parts.push("Deal " + (f.dmg + boost * 3 + cb) + " to your target");
    if (f.heal) parts.push("Heal " + (f.heal + boost * 2 + cb));
    if (f.draw) parts.push("draw " + f.draw);
    if (f.block) parts.push("Gain " + (f.block + cb) + " Awning");
    if (f.energy) parts.push("Gain " + f.energy + " flame");
    if (f.strength) parts.push("Dishes deal +" + f.strength + " this fight");
    if (f.gold) parts.push("Gain " + (f.gold + cb) + " gold");
    if (chain) parts.push("(chain ×" + (chain + 1) + ")");
    if (f.weakAll) parts.push("apply " + f.weakAll + " Full to ALL");
    if (f.vulnAll) parts.push("apply " + f.vulnAll + " Sour to ALL");
    if (hasRelic(s, "castIronLadle")) parts.push("+4 Awning");
    if (hasRelic(s, "spiceRack")) parts.push("Heat +" + (hasRelic(s, "bellows") ? 2 : 1));
    if (s.battle) s.battle.powers.forEach((p) => {
      const oc = cardDef(p).fx.onCombo; if (!oc) return;
      const bits = [];
      if (oc.aoeDmg) bits.push(oc.aoeDmg + " to ALL");
      if (oc.block) bits.push(oc.block + " Awning");
      if (oc.heal) bits.push("heal " + oc.heal);
      if (oc.gold) bits.push(oc.gold + " gold");
      if (oc.heat) bits.push("Heat +" + oc.heat);
      if (bits.length) parts.push(cardDef(p).name + ": " + bits.join(", "));
    });
    return parts.join(", ");
  }
  function willIgnite(s, cardId) {
    const tag = cardDef(cardId).tag;
    if (!tag) return false;
    return COMBOS.some((combo) => combo.pair.includes(tag) &&
      s.battle.pot.includes(combo.pair.find((t) => t !== tag)));
  }
  function playCard(s, handIndex, targetUid) {
    const b = s.battle;
    const cardId = b.hand[handIndex];
    if (!cardId || !canPlay(s, cardId)) return false;
    const card = cardDef(cardId);
    const xSpent = card.cost === "X" ? b.energy : 0;
    b.energy -= card.cost === "X" ? b.energy : card.cost;
    b.hand.splice(handIndex, 1);
    s.cardsPlayed++; b.playedThisTurn = (b.playedThisTurn || 0) + 1;
    fx(s, { type: "play", card: cardId, where: targetUid || (b.customers.find((c) => !c.satisfied) || {}).uid });
    b._willCombo = willIgnite(s, cardId);
    const target = applyCardFx(s, cardId, targetUid, xSpent);
    b._willCombo = false;
    if (s.hp > 0) checkCombo(s, cardId, target ? target.uid : targetUid);
    if (card.fx.exhaust || card.kind === "power") b.exhausted.push(cardId);
    else b.discard.push(cardId);
    if (s.hp > 0 && b.customers.every((c) => c.satisfied)) winBattle(s);
    return true;
  }

  function endTurn(s) {
    const b = s.battle;
    if (!b || b.busy || s.screen !== "battle") return;
    const kept = [], rest = [];
    b.hand.forEach((id) => { if (cardDef(id).fx.retain) kept.push(id); else rest.push(id); });
    if (hasRelic(s, "takeoutBox") && rest.length) {
      // Retain 1 random card from hand (never a card already played).
      kept.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]);
    }
    rest.forEach((id) => b.discard.push(id));
    b.hand = kept;
    if (b.heat >= 10) { hurtPlayer(s, 2, "Blazing wok"); }
    // Pressure Valve is judged on the Heat left after cooling (bossVent
    // predicts exactly that from the pre-cool gauge), so read it first.
    const vent = bossVent(s);
    gainHeat(s, -coolAmount(s)); // the wok cools between turns (weather bends this)
    if (vent && vent.will && s.hp > 0) {
      b.heat = Math.max(0, b.heat - 3);
      vent.c.block += 8;
      fx(s, { type: "banner", text: "PRESSURE VALVE — HEAT VENTED!" });
      fx(s, { type: "float", where: vent.c.uid, text: "+8 block", cls: "block" });
      log(s, "Pressure Valve: the Baron vents your Heat (-3) and gains 8 block.");
    }
    // Customers act on their intents, one by one.
    for (const c of b.customers) {
      if (c.satisfied || s.hp <= 0) continue;
      const m = c.intent;
      fx(s, { type: "enemyAct", where: c.uid, label: m.label });
      if (m.kind === "hit") hurtPlayer(s, Math.max(0, m.n + c.strength - (c.weak > 0 ? Math.ceil((m.n + c.strength) * 0.25) : 0)), c.name + " — " + m.label);
      else if (m.kind === "multi") {
        for (let h = 0; h < m.hits; h++) {
          hurtPlayer(s, Math.max(0, m.n + c.strength - (c.weak > 0 ? Math.ceil((m.n + c.strength) * 0.25) : 0)), c.name + " — " + m.label);
          if (s.hp <= 0) break;
        }
      }
      else if (m.kind === "guard") { c.block += m.n; fx(s, { type: "float", where: c.uid, text: "+" + m.n + " 🛡️", cls: "block" }); }
      else if (m.kind === "buff") { c.strength += m.n; fx(s, { type: "float", where: c.uid, text: "Hungrier +" + m.n, cls: "buff" }); }
      else if (m.kind === "heal") { c.hp = Math.min(c.maxHp, c.hp + m.n); fx(s, { type: "float", where: c.uid, text: "+" + m.n, cls: "heal" }); }
      else if (m.kind === "junk") {
        for (let i = 0; i < m.n; i++) b.discard.push(m.junk || "coldLeftovers");
        fx(s, { type: "float", where: "player", text: "Junk in your deck!", cls: "hurt" });
        log(s, c.name + " slips junk into your recipe book.");
      }
      if (c.weak > 0) c.weak--;
      if (c.vuln > 0) c.vuln--;
      // trait upkeep
      if (c.trait === "armored") c.block += 6;
      if (c.trait === "hungry") c.strength += 1;
      if (c.trait === "criticised") c.hp = Math.min(c.maxHp, c.hp + 6);
      if (c.trait === "viral") b.discard.push("coldLeftovers");
      // Gilded Toll: Madame Lantern banks block after she acts (phase 2+).
      const toll = tollBlock(c);
      if (toll) { c.block += toll;
        fx(s, { type: "float", where: c.uid, text: "Gilded Toll +" + toll + " block", cls: "block" }); }
      c.intent = c.nextIntent; c.nextIntent = null; rollIntent(s, c);
    }
    if (s.hp > 0 && s.screen === "battle") startTurn(s, false);
  }

  function winBattle(s) {
    const b = s.battle;
    s.fightsWon++;
    const act = actOfRow(b.row);
    const finalBoss = b.kind === "boss" && act === ACTS.length - 1;
    // Act bosses pay like a prize fight; only The Critic ends the run.
    const baseGold = finalBoss ? 0 : b.kind === "boss" ? 55 + act * 20
      : b.kind === "elite" ? irnd(38, 55) : irnd(16, 30);
    let gold = baseGold + (b.bonusGold || 0) + (hasRelic(s, "luckyCat") ? 8 : 0) +
      (b.kind === "elite" && hasRelic(s, "saffronTin") ? 15 : 0) +
      (b.kind === "elite" && hasRelic(s, "redGuideStar") ? 25 : 0);
    if (s.weather === "festival") gold = Math.floor(gold * 1.2);
    if (s.ascension >= 4) gold = Math.floor(gold * 0.75);
    if (b.kind === "elite" && hasRelic(s, "redGuideStar")) heal(s, 6, true);
    s.gold += gold;
    if (hasRelic(s, "festivalBanner")) heal(s, 4, true);
    s.score += s.hp; // reputation left is worth points
    if (finalBoss) { endRun(s, true); return; }
    // Clearing an act boss: catch your breath (heal 20% of max reputation)
    // before the next act, on top of the relic + upgraded-card reward.
    let healed = 0;
    if (b.kind === "boss") {
      const before = s.hp;
      heal(s, Math.round(s.maxHp * 0.2), true);
      healed = s.hp - before;
      s.bossesBeaten = (s.bossesBeaten || 0) + 1;
    }
    const choices = [];
    const pool = REWARD_POOL.slice();
    while (choices.length < 3 && pool.length) {
      // Weight by rarity: rares are a treat, not the norm.
      const bag = [];
      pool.forEach((id) => {
        const w = cardDef(id).rarity === "rare" ? 1 : cardDef(id).rarity === "uncommon" ? 3 : 6;
        for (let i = 0; i < w; i++) bag.push(id);
      });
      const id = pick(bag);
      choices.push(b.kind === "elite" || b.kind === "boss" ? upgradeId(id) : id);
      pool.splice(pool.indexOf(id), 1);
    }
    s.reward = { choices, gold, elite: b.kind === "elite", boss: b.kind === "boss",
      bossName: b.kind === "boss" ? b.customers[0].name : null,
      nextAct: b.kind === "boss" ? ACTS[act + 1].name : null, healed, rerolls: 1,
      relic: b.kind === "elite" || b.kind === "boss" ? randomRelic(s) : null,
      sauce: b.kind === "elite" || b.kind === "boss" || rng() < 0.25 ? randomSauce() : null };
    s.screen = "reward";
    fx(s, { type: "banner", text: b.kind === "boss"
      ? ACTS[act].short + " CLEARED! +" + gold + " gold"
      : "SERVICE COMPLETE! +" + gold + " 🪙" });
  }

  function rerollReward(s) {
    if (!s.reward || !s.reward.rerolls || s.gold < 15) return false;
    s.gold -= 15; s.reward.rerolls--;
    // Same rarity weighting as the original offer, and never the same set.
    const current = s.reward.choices.map((id) => id.replace(/\+{1,2}$/, ""));
    for (let attempt = 0; attempt < 24; attempt++) {
      const pool = REWARD_POOL.slice(), choices = [];
      while (choices.length < 3 && pool.length) {
        const bag = [];
        pool.forEach((id) => {
          const w = cardDef(id).rarity === "rare" ? 1 : cardDef(id).rarity === "uncommon" ? 3 : 6;
          for (let i = 0; i < w; i++) bag.push(id);
        });
        const id = pick(bag); choices.push(id); pool.splice(pool.indexOf(id), 1);
      }
      if (choices.slice().sort().join() !== current.slice().sort().join() || attempt === 23) {
        s.reward.choices = choices.map((id) => s.reward.elite || s.reward.boss ? upgradeId(id) : id);
        break;
      }
    }
    return true;
  }
  function randomRelic(s) {
    const left = Object.keys(RELICS).filter((id) => !s.relics.includes(id));
    return left.length ? pick(left) : null;
  }
  function gainRelic(s, id) {
    if (!id || s.relics.includes(id)) return;
    s.relics.push(id); s.score += 60;
    if (id === "redEnvelope") s.gold += 40;
    if (id === "dragonLantern") { s.maxHp += 8; heal(s, 8, true); }
    if (id === "wokRing" && s.battle) s.battle.heat = Math.max(s.battle.heat, 3);
    fx(s, { type: "banner", text: RELICS[id].name + "!" });
    log(s, "Stall upgrade: " + RELICS[id].name + " — " + RELICS[id].text);
  }

  function endRun(s, won) {
    s.won = won; s.screen = "end";
    s.ending = !won ? ENDINGS[3] : s.hp >= 40 ? ENDINGS[0] : s.hp > 8 ? ENDINGS[1] : ENDINGS[2];
    if (won) s.score += 400 + s.gold;
    fx(s, { type: "banner", text: won ? "⭐⭐⭐ A LEGENDARY STALL!" : "THE STALL GOES DARK…" });
  }

  // ---- map travel & non-battle nodes --------------------------------------
  function reachable(s) {
    if (!s.at) return s.map[0];
    const node = s.map.flat().find((n) => n.id === s.at);
    return node.links.map((id) => s.map.flat().find((n) => n.id === id));
  }

  function travel(s, nodeId) {
    const node = s.map.flat().find((n) => n.id === nodeId);
    if (!node || !reachable(s).includes(node)) return false;
    s.at = nodeId; node.done = true; s.visited.push(nodeId);
    s.score += 15;
    if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
      startBattle(s, node.kind, node.row);
    } else if (node.kind === "event") {
      s.event = { ...pick(EVENTS), resolved: null };
      s.screen = "event";
    } else if (node.kind === "shop") {
      const off = hasRelic(s, "goldenAbacus") ? 0.8 : 1; // Golden Abacus: 20% lower
      const cards = shuffle(REWARD_POOL.slice()).slice(0, 4).map((id) => ({
        id, price: Math.floor(off * (cardDef(id).rarity === "rare" ? irnd(95, 130)
          : cardDef(id).rarity === "uncommon" ? irnd(55, 80) : irnd(32, 50))),
        sold: false }));
      s.shop = { cards, relic: randomRelic(s), relicPrice: Math.floor(110 * off),
        relicSold: false, removePrice: Math.floor(45 * off), removed: false, upgradePrice: Math.floor(60 * off), upgraded: false,
        sauce: randomSauce(), saucePrice: Math.floor(35 * off), sauceSold: false };
      s.screen = "shop";
    } else if (node.kind === "rest") {
      s.screen = "rest";
    } else if (node.kind === "treasure") {
      const relic = randomRelic(s);
      s.event = { icon: "🧧", title: "Lucky Envelope", resolved: null,
        art: "Tucked behind a crate: a red envelope and something that hums with stall-luck.",
        choices: [{ label: relic ? "Open it — " + RELICS[relic].name : "Open it — 60 gold",
                    fx: relic ? { relicId: relic } : { gold: 60 },
                    note: relic ? RELICS[relic].text : "Crisp notes. The street provides." }] };
      s.screen = "event";
    }
    return true;
  }

  function applyEventFx(s, f) {
    if (!f) return false;
    if (f.gold && f.gold < 0 && s.gold < -f.gold) return false; // cannot buy what you cannot afford
    if (f.gold) s.gold = Math.max(0, s.gold + f.gold);
    if (f.maxHp) s.maxHp += f.maxHp; // before heal, so "+6 max, heal 6" works at full reputation
    if (f.heal) heal(s, f.heal, true);
    if (f.selfDmg) { s.hp -= f.selfDmg; if (s.hp <= 0) { s.hp = 0; endRun(s, false); return true; } }
    if (f.card === "random") s.deck.push(pick(REWARD_POOL));
    if (f.card === "rare") s.deck.push(pick(REWARD_POOL.filter((id) => cardDef(id).rarity === "rare")));
    if (f.card2 === "random") s.deck.push(pick(REWARD_POOL));
    if (f.remove) {
      // Thin the weakest starter first: deck-thinning is a real choice.
      const order = REMOVABLE;
      for (const id of order) {
        const i = s.deck.indexOf(id);
        if (i !== -1) { s.deck.splice(i, 1); log(s, "Removed " + cardDef(id).name + " from your deck."); break; }
      }
    }
    if (f.upgrade) upgradeRandomCard(s);
    if (f.sauce) gainSauce(s, f.sauce === "random" ? randomSauce() : f.sauce);
    if (f.relic === "random") gainRelic(s, randomRelic(s));
    if (f.relicId) gainRelic(s, f.relicId);
    return true;
  }

  const REMOVABLE = ["coldLeftovers", "badReview", "prepBoard", "wokToss", "chiliOil", "streetTea"];
  // Removal/upgrade are the player's choice now (picker overlay): any card
  // may be thinned, down to a 5-card floor so the deck can never vanish.
  const canRemove = (s) => s.deck.length > 5;
  const canUpgrade = (s) => s.deck.some((id) => !id.endsWith("++") && cardDef(id).kind !== "junk");
  function removeCardAt(s, index) {
    if (!canRemove(s) || !s.deck[index]) return null;
    const [id] = s.deck.splice(index, 1);
    log(s, "Removed " + cardDef(id).name + " from your deck.");
    return id;
  }
  function upgradeCardAt(s, index) {
    const id = s.deck[index];
    if (!id || id.endsWith("++") || cardDef(id).kind === "junk") return null;
    s.deck[index] = upgradeId(id);
    log(s, "Upgraded " + cardDef(s.deck[index]).name + "!");
    return s.deck[index];
  }
  function upgradeRandomCard(s) {
    const idx = s.deck.map((id, i) => [id, i]).filter(([id]) => !id.endsWith("++") && cardDef(id).kind !== "junk");
    if (!idx.length) return null;
    const [id, i] = pick(idx);
    s.deck[i] = upgradeId(id);
    log(s, "Upgraded " + cardDef(s.deck[i]).name + "!");
    return s.deck[i];
  }
  // Endless nights: after The Critic is delighted, reopen on a fresh set of
  // 18 streets (all 3 acts, all 3 bosses) with the same deck and relics. Appetites scale +35% and
  // intents hit +2 harder per loop; you heal 20% of max reputation.
  function continueEndless(s) {
    if (!s.won) return false;
    s.loop = (s.loop || 0) + 1;
    s.won = false;
    s.map = genMap(s.ascension); s.at = null; s.visited = [];
    s.battle = null; s.reward = null; s.event = null; s.shop = null;
    s.score += 250;
    heal(s, Math.round(s.maxHp * 0.2), true);
    s.weather = pick(["clear", "clear", "breeze", "drizzle", "festival"]);
    gainSauce(s, randomSauce());
    s.screen = "map";
    log(s, "Endless night " + (s.loop + 1) + ": the lanterns relight, hungrier. " +
      WEATHER[s.weather].name + " — " + WEATHER[s.weather].text);
    return true;
  }

  // The daily street: one shared seed per calendar day (YYYYMMDD), so
  // everyone who opens the Daily Street today walks the same map.
  function dailySeed(date) {
    const d = date || new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  return { newRun, travel, reachable, playCard, canPlay, endTurn, gainRelic, rerollReward, upgradeRandomCard, heatBonus, heatTier, gainHeat,
           applyEventFx, heal, log, continueEndless, dailySeed, canRemove, canUpgrade,
           willIgnite, checkBossPhase, comboText, coolAmount, gainSauce, useSauce,
           mulligan, removeCardAt, upgradeCardAt, bossVent, tollBlock, ventThreshold, appetiteScale,
           rngState: () => rng.getState(), setRngState: (v) => rng.setState(v),
           _rng: () => rng };
})();
