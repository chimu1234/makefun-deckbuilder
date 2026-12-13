// engine.js — run state, seeded map generation and combat rules for Lantern Wok.
// One job: the simulation. It never touches the DOM; render.js reads state,
// main.js feeds it player actions, and every visual effect is queued in
// state.fx for render.js to play (damage numbers, shakes, banners).
"use strict";

// Small deterministic RNG (mulberry32) so a seed always builds the same street.
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

  // ---- map: 8 streets, branching choices, boss at the end -----------------
  // Rows 0..6 are choices (2-3 stalls each), row 7 is the Critic's table.
  // Node kinds are constrained: no elite/shop/rest on street 1, a rest or
  // shop is guaranteed before the boss, elites get likelier deeper in.
  function genMap() {
    const rows = [];
    const kindsFor = (row) => {
      if (row === 0) return ["battle", "battle", "battle"];
      if (row === 6) return ["rest", "shop", "battle"];
      const pool = ["battle", "battle", "battle", "event", "shop", "rest", "treasure"];
      if (row >= 2) pool.push("elite", "elite");
      if (row >= 4) pool.push("elite");
      return pool;
    };
    for (let row = 0; row < 7; row++) {
      const count = row === 0 ? 2 : irnd(2, 3);
      const nodes = [];
      for (let i = 0; i < count; i++) {
        let kind = pick(kindsFor(row));
        if (nodes.some((n) => n.kind === kind) && kind !== "battle") kind = "battle";
        nodes.push({ id: row + "-" + i, row, col: i, kind, done: false, links: [] });
      }
      rows.push(nodes);
    }
    rows.push([{ id: "7-0", row: 7, col: 0, kind: "boss", done: false, links: [] }]);
    // Link each node to 1-2 nodes in the next row; guarantee every node is
    // reachable and every node can reach the boss.
    for (let row = 0; row < 7; row++) {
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

  function newRun(seed) {
    rng = makeRng(seed);
    const state = {
      seed, screen: "title", // title | map | battle | reward | event | shop | rest | end
      hp: 62, maxHp: 62, gold: 55,
      deck: STARTER_DECK.slice(), relics: [],
      map: genMap(), at: null, visited: [],
      battle: null, reward: null, event: null, shop: null,
      score: 0, fightsWon: 0, combosFired: 0, cardsPlayed: 0,
      fx: [], log: [], weather: pick(["clear", "clear", "breeze", "drizzle", "festival"]),
      won: false, turnCount: 0, loop: 0, daily: false,
    };
    return state;
  }

  const hasRelic = (s, id) => s.relics.includes(id);
  function fx(s, e) { s.fx.push(e); }
  function log(s, text) { s.log.unshift(text); if (s.log.length > 6) s.log.pop(); }

  // ---- battle setup --------------------------------------------------------
  function spawnCustomers(s, kind, row) {
    const tier1 = Object.keys(CUSTOMERS).filter((id) => CUSTOMERS[id].tier === 1);
    const tier2 = Object.keys(CUSTOMERS).filter(
      (id) => CUSTOMERS[id].tier === 2 && !CUSTOMERS[id].elite);
    const elites = Object.keys(CUSTOMERS).filter((id) => CUSTOMERS[id].elite);
    let ids;
    if (kind === "boss") ids = ["critic"];
    else if (kind === "elite") ids = [pick(elites)];
    else if (row >= 4 && rng() < 0.45) ids = [pick(tier2), pick(tier1)];
    else if (row >= 3 && rng() < 0.55) ids = shuffle(tier1.slice()).slice(0, 2);
    else if (row >= 1 && rng() < 0.35) ids = [pick(tier1), pick(tier2)];
    else ids = [pick(tier1)];
    return ids.map((id, i) => {
      const base = CUSTOMERS[id];
      // Endless nights scale appetite up loop by loop (see continueEndless).
      const scale = (1 + row * 0.12) * (1 + (s.loop || 0) * 0.35);
      const hp = Math.round(base.hp * scale) + irnd(-2, 3);
      return {
        uid: id + "-" + i + "-" + Math.floor(rng() * 1e6), id, name: base.name,
        title: base.title, hue: base.hue, hat: base.hat, elite: !!base.elite,
        boss: !!base.boss, row, hp, maxHp: hp, block: 0, strength: 0,
        weak: 0, vuln: 0, intent: null, phase: 1, satisfied: false,
      };
    });
  }

  function rollIntent(s, c) {
    const moves = CUSTOMERS[c.id].moves;
    let total = 0; moves.forEach((m) => { total += m.w; });
    let r = rng() * total, move = moves[0];
    for (const m of moves) { r -= m.w; if (r <= 0) { move = m; break; } }
    c.intent = { ...move };
    if (c.intent.kind === "hit" || c.intent.kind === "multi") {
      if (c.row >= 5) c.intent.n += 1; // deep streets are less forgiving
      if (s.loop) c.intent.n += s.loop * 2; // endless nights hit harder
    }
    if (c.boss) {
      const frac = c.hp / c.maxHp;
      const phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
      if (phase !== c.phase) {
        c.phase = phase;
        fx(s, { type: "banner", text: phase === 2 ? "THE CRITIC LEANS IN…" : "THE CRITIC'S PEN IS OUT!" });
        if (phase === 3) c.strength += 3;
      }
      if (phase >= 2 && c.intent.kind === "hit") c.intent.n += 3;
      if (phase === 3 && c.intent.kind === "multi") c.intent.hits += 1;
    }
  }

  function startBattle(s, kind, row) {
    const b = {
      kind, row, turn: 0, energy: 0, maxEnergy: 3 + (hasRelic(s, "ironStove") ? 1 : 0),
      drawPile: shuffle(s.deck.slice()), hand: [], discard: [], exhausted: [],
      customers: spawnCustomers(s, kind, row), target: 0,
      block: hasRelic(s, "paperLantern") ? 6 : 0,
      strength: hasRelic(s, "copperWok") ? 1 : 0,
      powers: [], pot: [], combosThisTurn: 0, busy: false,
    };
    s.battle = b; s.screen = "battle";
    if (hasRelic(s, "mooncakeMold")) b.customers.forEach((c) => { c.vuln += 1; });
    if (hasRelic(s, "bambooSteamer")) heal(s, 3, true);
    b.customers.forEach((c) => rollIntent(s, c));
    startTurn(s, true);
    log(s, kind === "boss" ? "The Critic sits down. The street holds its breath."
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
      if (b.hand.length >= 10) { b.discard.push(b.drawPile.pop()); continue; }
      b.hand.push(b.drawPile.pop());
    }
  }

  function startTurn(s, first) {
    const b = s.battle;
    b.turn++; s.turnCount++;
    if (!first) b.block = 0;
    b.energy = b.maxEnergy + (first && hasRelic(s, "jadeChopsticks") ? 1 : 0);
    b.powers.forEach((p) => {
      const f = CARDS[p].fx;
      if (f.energyPerTurn) b.energy += f.energyPerTurn;
      if (f.healPerTurn) heal(s, f.healPerTurn, true);
    });
    b.pot = []; b.combosThisTurn = 0;
    drawCards(s, 5 + (first && hasRelic(s, "teaKettle") ? 1 : 0));
    fx(s, { type: "turn", n: b.turn });
  }

  function heal(s, n, quiet) {
    const before = s.hp;
    s.hp = Math.min(s.maxHp, s.hp + n);
    if (s.hp > before && !quiet) fx(s, { type: "float", where: "player", text: "+" + (s.hp - before), cls: "heal" });
    if (s.hp > before && quiet) fx(s, { type: "float", where: "player", text: "+" + (s.hp - before), cls: "heal" });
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

  function damageCustomer(s, c, raw, label) {
    if (c.satisfied) return 0;
    let n = raw + (s.battle ? s.battle.strength : 0);
    if (c.vuln > 0) n = Math.floor(n * 1.5);
    let left = n;
    if (c.block > 0) { const absorbed = Math.min(c.block, left); c.block -= absorbed; left -= absorbed; }
    c.hp -= left;
    fx(s, { type: "float", where: c.uid, text: left > 0 ? "-" + left : "Blocked", cls: left >= 12 ? "crit" : "dmg" });
    fx(s, { type: "hit", where: c.uid, power: Math.min(1, 0.25 + n / 22) });
    if (label) log(s, label + " → " + c.name + " (" + left + ")");
    if (c.hp <= 0 && !c.satisfied) {
      c.hp = 0; c.satisfied = true;
      fx(s, { type: "satisfied", where: c.uid });
      log(s, c.name + " is delighted! “Best on the street!”");
      s.score += c.boss ? 500 : c.elite ? 160 : 70;
    }
    return left;
  }

  // ---- playing cards -------------------------------------------------------
  function canPlay(s, cardId) {
    const b = s.battle; if (!b || b.busy || s.screen !== "battle") return false;
    const card = CARDS[cardId];
    return card.cost <= b.energy && card.kind !== "junk" || (cardId === "coldLeftovers" && card.cost <= b.energy);
  }

  function applyCardFx(s, cardId, targetUid) {
    const b = s.battle, card = CARDS[cardId], f = card.fx;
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
      fx(s, { type: "banner", text: card.icon + " " + card.name + "!" });
    }
    if (target && f.weak) target.weak += f.weak;
    if (target && f.vuln) target.vuln += f.vuln;
    if (f.weakAll) alive().forEach((c) => { c.weak += f.weakAll; });
    if (f.vulnAll) alive().forEach((c) => { c.vuln += f.vulnAll; });
    if (f.dmg) {
      // Volcano Noodles: flavors already simmering in the Pot feed the dish.
      const dmg = f.dmg + (f.potDmg ? f.potDmg * b.pot.length : 0);
      const hits = f.hits || 1;
      for (let h = 0; h < hits; h++) {
        if (f.aoe) alive().slice().forEach((c) => damageCustomer(s, c, dmg, h === 0 ? card.name : null));
        else if (target && !target.satisfied) damageCustomer(s, target, dmg, h === 0 ? card.name : null);
        else { target = alive()[0]; if (target) damageCustomer(s, target, dmg, null); }
      }
      if (f.comboBonus && b.combosThisTurn > 0 && target && !target.satisfied) {
        damageCustomer(s, target, f.comboBonus, "Combo bonus");
      }
    }
    if (f.randomDmg) {
      for (let h = 0; h < (f.hits || 1); h++) {
        const pool = alive(); if (!pool.length) break;
        damageCustomer(s, pick(pool), f.randomDmg, h === 0 ? card.name : null);
      }
    }
    if (f.selfDmg) hurtPlayer(s, f.selfDmg, card.name);
    return target;
  }

  // The Combo Pot: when a played card's flavor pairs with a different flavor
  // already in the pot this turn, the recipe fires once and both tags are spent.
  function checkCombo(s, cardId, targetUid) {
    const b = s.battle, tag = CARDS[cardId].tag;
    if (!tag) return;
    for (const combo of COMBOS) {
      if (!combo.pair.includes(tag)) continue;
      const other = combo.pair.find((t) => t !== tag);
      const idx = b.pot.indexOf(other);
      if (idx === -1) continue;
      b.pot.splice(idx, 1);
      b.combosThisTurn++; s.combosFired++; s.score += 25;
      const boost = hasRelic(s, "chiliString") ? 1 : 0;
      fx(s, { type: "combo", name: combo.name, icon: combo.icon, text: combo.text });
      log(s, "Combo! " + combo.name + " — " + combo.text);
      const f = combo.fx;
      if (f.aoeDmg) b.customers.filter((c) => !c.satisfied).forEach((c) => damageCustomer(s, c, f.aoeDmg + boost * 3, combo.name));
      if (f.dmg) {
        const t = b.customers.find((c) => c.uid === targetUid && !c.satisfied) ||
          b.customers.find((c) => !c.satisfied);
        if (t) damageCustomer(s, t, f.dmg + boost * 3, combo.name);
      }
      if (f.heal) heal(s, f.heal + boost * 2);
      if (f.draw) drawCards(s, f.draw);
      if (f.block) b.block += f.block;
      if (f.energy) b.energy += f.energy;
      if (f.strength) b.strength += f.strength;
      if (f.gold) s.gold += f.gold;
      if (f.weakAll) b.customers.filter((c) => !c.satisfied).forEach((c) => { c.weak += f.weakAll; });
      if (f.vulnAll) b.customers.filter((c) => !c.satisfied).forEach((c) => { c.vuln += f.vulnAll; });
      if (hasRelic(s, "castIronLadle")) b.block += 4;
      // Combo-triggered powers (Mala Peanuts, Steamer Basket) fire here.
      b.powers.forEach((p) => {
        const oc = CARDS[p].fx.onCombo;
        if (!oc) return;
        if (oc.aoeDmg) b.customers.filter((c) => !c.satisfied)
          .forEach((c) => damageCustomer(s, c, oc.aoeDmg, CARDS[p].name));
        if (oc.block) b.block += oc.block;
        if (oc.heal) heal(s, oc.heal);
        if (oc.draw) drawCards(s, oc.draw);
        if (oc.gold) s.gold += oc.gold;
      });
      return; // one combo per card; leftover tags stay in the pot
    }
    if (!b.pot.includes(tag)) b.pot.push(tag);
  }

  function playCard(s, handIndex, targetUid) {
    const b = s.battle;
    const cardId = b.hand[handIndex];
    if (!cardId || !canPlay(s, cardId)) return false;
    const card = CARDS[cardId];
    b.energy -= card.cost;
    b.hand.splice(handIndex, 1);
    s.cardsPlayed++;
    fx(s, { type: "play", card: cardId, where: targetUid || (b.customers.find((c) => !c.satisfied) || {}).uid });
    const target = applyCardFx(s, cardId, targetUid);
    checkCombo(s, cardId, target ? target.uid : targetUid);
    if (card.fx.exhaust || card.kind === "power") b.exhausted.push(cardId);
    else b.discard.push(cardId);
    if (s.hp > 0 && b.customers.every((c) => c.satisfied)) winBattle(s);
    return true;
  }

  function endTurn(s) {
    const b = s.battle;
    if (!b || b.busy || s.screen !== "battle") return;
    const kept = [];
    b.hand.forEach((id) => { if (CARDS[id].fx.retain) kept.push(id); else b.discard.push(id); });
    b.hand = kept;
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
      rollIntent(s, c);
    }
    if (s.hp > 0 && s.screen === "battle") startTurn(s, false);
  }

  function winBattle(s) {
    const b = s.battle;
    s.fightsWon++;
    const baseGold = b.kind === "boss" ? 0 : b.kind === "elite" ? irnd(38, 55) : irnd(16, 30);
    const gold = baseGold + (hasRelic(s, "luckyCat") ? 8 : 0) +
      (b.kind === "elite" && hasRelic(s, "saffronTin") ? 15 : 0);
    s.gold += gold;
    if (hasRelic(s, "festivalBanner")) heal(s, 4, true);
    s.score += s.hp; // reputation left is worth points
    if (b.kind === "boss") { endRun(s, true); return; }
    const choices = [];
    const pool = REWARD_POOL.slice();
    while (choices.length < 3 && pool.length) {
      // Weight by rarity: rares are a treat, not the norm.
      const bag = [];
      pool.forEach((id) => {
        const w = CARDS[id].rarity === "rare" ? 1 : CARDS[id].rarity === "uncommon" ? 3 : 6;
        for (let i = 0; i < w; i++) bag.push(id);
      });
      const id = pick(bag);
      choices.push(id); pool.splice(pool.indexOf(id), 1);
    }
    s.reward = { choices, gold, elite: b.kind === "elite",
      relic: b.kind === "elite" ? randomRelic(s) : null };
    s.screen = "reward";
    fx(s, { type: "banner", text: "SERVICE COMPLETE! +" + gold + " 🪙" });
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
    fx(s, { type: "banner", text: RELICS[id].icon + " " + RELICS[id].name + "!" });
    log(s, "Stall upgrade: " + RELICS[id].name + " — " + RELICS[id].text);
  }

  function endRun(s, won) {
    s.won = won; s.screen = "end";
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
        id, price: Math.floor(off * (CARDS[id].rarity === "rare" ? irnd(95, 130)
          : CARDS[id].rarity === "uncommon" ? irnd(55, 80) : irnd(32, 50))),
        sold: false }));
      s.shop = { cards, relic: randomRelic(s), relicPrice: Math.floor(110 * off),
        relicSold: false, removePrice: Math.floor(45 * off), removed: false };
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
    if (!f) return;
    if (f.gold) s.gold = Math.max(0, s.gold + f.gold);
    if (f.heal) heal(s, f.heal, true);
    if (f.selfDmg) { s.hp -= f.selfDmg; if (s.hp <= 0) { s.hp = 0; endRun(s, false); } }
    if (f.maxHp) s.maxHp += f.maxHp;
    if (f.card === "random") s.deck.push(pick(REWARD_POOL));
    if (f.card === "rare") s.deck.push(pick(REWARD_POOL.filter((id) => CARDS[id].rarity === "rare")));
    if (f.card2 === "random") s.deck.push(pick(REWARD_POOL));
    if (f.remove) {
      // Thin the weakest starter first: deck-thinning is a real choice.
      const order = ["coldLeftovers", "badReview", "prepBoard", "wokToss", "chiliOil", "streetTea"];
      for (const id of order) {
        const i = s.deck.indexOf(id);
        if (i !== -1) { s.deck.splice(i, 1); log(s, "Removed " + CARDS[id].name + " from your deck."); break; }
      }
    }
    if (f.relic === "random") gainRelic(s, randomRelic(s));
    if (f.relicId) gainRelic(s, f.relicId);
  }

  // Endless nights: after The Critic is delighted, reopen on a fresh set of
  // 8 streets with the same deck and relics. Appetites scale +35% and
  // intents hit +2 harder per loop; you heal 30% of max reputation.
  function continueEndless(s) {
    if (!s.won) return false;
    s.loop = (s.loop || 0) + 1;
    s.won = false;
    s.map = genMap(); s.at = null; s.visited = [];
    s.battle = null; s.reward = null; s.event = null; s.shop = null;
    s.score += 250;
    heal(s, Math.round(s.maxHp * 0.3), true);
    s.screen = "map";
    log(s, "Endless night " + (s.loop + 1) + ": the lanterns relight, hungrier.");
    return true;
  }

  // The daily street: one shared seed per calendar day (YYYYMMDD), so
  // everyone who opens the Daily Street today walks the same map.
  function dailySeed(date) {
    const d = date || new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  return { newRun, travel, reachable, playCard, canPlay, endTurn, gainRelic,
           applyEventFx, heal, log, continueEndless, dailySeed, _rng: () => rng };
})();
