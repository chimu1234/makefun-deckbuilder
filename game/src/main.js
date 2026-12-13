// main.js — input and flow for Lantern Wok: clicks, keys, screen transitions,
// and the ?shot= staging used to take the entry's screenshots from real play
// states. One job: wiring. Rules are in engine.js, drawing in render.js.
"use strict";

(function () {
  const params = new URLSearchParams(location.search);
  const seedParam = parseInt(params.get("seed") || "", 10);
  let state = Engine.newRun(Number.isFinite(seedParam) ? seedParam : (Date.now() % 1000000000));
  window.__game = () => state; // play-test hook (also handy in devtools)

  function refresh() {
    Render.render(state);
    Render.playFx(state);
  }

  function targetUid() {
    const alive = state.battle.customers.filter((c) => !c.satisfied);
    const c = alive[state.battle.target] || alive[0];
    return c ? c.uid : null;
  }

  // Card flight: clone the played card and arc it into the Combo Pot
  // (prep/power) or onto the target customer (dish), shrinking as it lands.
  function flyCard(index) {
    const el = document.querySelector('.hand .card[data-index="' + index + '"]');
    if (!el || !state.battle) return;
    const card = CARDS[state.battle.hand[index]];
    const dest = card && card.kind === "dish"
      ? document.getElementById("cust-" + targetUid())
      : document.querySelector(".wok");
    if (!dest) return;
    const r = el.getBoundingClientRect(), d = dest.getBoundingClientRect();
    const clone = el.cloneNode(true);
    clone.classList.add("flying");
    clone.style.left = r.left + "px"; clone.style.top = r.top + "px";
    clone.style.width = r.width + "px"; clone.style.height = r.height + "px";
    document.body.appendChild(clone);
    const dx = d.left + d.width / 2 - (r.left + r.width / 2);
    const dy = d.top + d.height * 0.42 - (r.top + r.height / 2);
    const anim = clone.animate([
      { transform: "translate(0,0) rotate(0deg) scale(1)", opacity: 1 },
      { transform: "translate(" + dx * 0.55 + "px," + (dy * 0.55 - 72) +
          "px) rotate(-7deg) scale(1.06)", opacity: 1, offset: 0.55 },
      { transform: "translate(" + dx + "px," + dy + "px) rotate(9deg) scale(.42)",
        opacity: 0.15 },
    ], { duration: 460, easing: "cubic-bezier(.3,.7,.4,1)" });
    anim.onfinish = () => clone.remove();
    setTimeout(() => clone.remove(), 700);
  }

  function markDrawn() {
    document.querySelectorAll(".hand .card").forEach((el, i) => {
      el.classList.add("drawn");
      el.style.animationDelay = (i * 65) + "ms";
    });
  }

  function doPlay(index) {
    Audio2.unlock();
    flyCard(index);
    if (Engine.playCard(state, index, targetUid())) {
      refresh();
      if (state.screen === "end") (state.won ? Audio2.win : Audio2.lose)();
      else if (state.screen === "reward") Audio2.coin();
    } else {
      Render.banner("Not enough flames! 🔥");
    }
  }

  function doEndTurn() {
    Audio2.unlock();
    Engine.endTurn(state);
    refresh();
    if (state.screen === "battle") markDrawn();
    if (state.screen === "end") Audio2.lose();
    else Audio2.turn();
  }

  const actions = {
    start() { Audio2.unlock(); Audio2.click(); state.screen = "map"; refresh(); },
    daily() {
      Audio2.unlock(); Audio2.click();
      state = Engine.newRun(Engine.dailySeed());
      state.daily = true; state.screen = "map"; refresh();
      Render.banner("📅 DAILY STREET — seed " + state.seed);
    },
    endless() {
      Audio2.unlock(); Audio2.click();
      if (Engine.continueEndless(state)) {
        refresh();
        Render.banner("🌙 ENDLESS NIGHT " + (state.loop + 1) + " — hungrier streets!");
      }
    },
    restart() {
      state = Engine.newRun(Date.now() % 1000000000);
      state.screen = "map"; refresh();
    },
    travel(el) {
      Audio2.unlock(); Audio2.click();
      if (Engine.travel(state, el.dataset.node)) {
        refresh();
        if (state.screen === "battle") markDrawn();
        if (state.screen === "battle" && state.battle.kind === "boss") {
          Render.banner("✒️ THE CRITIC ARRIVES");
        }
      }
    },
    target(el) {
      const alive = state.battle.customers.filter((c) => !c.satisfied);
      const i = alive.findIndex((c) => c.uid === el.dataset.uid);
      if (i >= 0) { state.battle.target = i; Audio2.click(); refresh(); }
    },
    play(el) { doPlay(parseInt(el.dataset.index, 10)); },
    endturn() { doEndTurn(); },
    reward(el) {
      const id = state.reward.choices[parseInt(el.dataset.index, 10)];
      state.deck.push(id);
      if (state.reward.relic) Engine.gainRelic(state, state.reward.relic);
      Engine.log(state, "New recipe: " + CARDS[id].name + ".");
      state.reward = null; state.battle = null; state.screen = "map";
      Audio2.coin(); refresh();
    },
    skipreward() {
      if (state.reward.relic) Engine.gainRelic(state, state.reward.relic);
      state.reward = null; state.battle = null; state.screen = "map";
      refresh();
    },
    event(el) {
      const i = parseInt(el.dataset.index, 10);
      Engine.applyEventFx(state, state.event.choices[i].fx);
      if (state.screen !== "end") state.event.resolved = i;
      Audio2.coin(); refresh();
    },
    tomap() { state.event = null; state.shop = null; state.screen = "map"; Audio2.click(); refresh(); },
    buycard(el) {
      const item = state.shop.cards[parseInt(el.dataset.index, 10)];
      if (item.sold || state.gold < item.price) { Render.banner("Not enough gold! 🪙"); return; }
      state.gold -= item.price; item.sold = true; state.deck.push(item.id);
      Engine.log(state, "Bought " + CARDS[item.id].name + ".");
      Audio2.coin(); refresh();
    },
    buyrelic() {
      const shop = state.shop;
      if (!shop.relic || shop.relicSold || state.gold < shop.relicPrice) {
        Render.banner("Not enough gold! 🪙"); return;
      }
      state.gold -= shop.relicPrice; shop.relicSold = true;
      Engine.gainRelic(state, shop.relic);
      Audio2.coin(); refresh();
    },
    buyremove() {
      const shop = state.shop;
      if (shop.removed || state.gold < shop.removePrice) return;
      state.gold -= shop.removePrice; shop.removed = true;
      Engine.applyEventFx(state, { remove: 1 });
      Audio2.click(); refresh();
    },
    rest(el) {
      const i = parseInt(el.dataset.index, 10);
      if (i === 0) Engine.heal(state, state.relics.includes("porcelainSpoon") ? 26 : 18, true);
      else if (i === 1) Engine.applyEventFx(state, { remove: 1 });
      else Engine.applyEventFx(state, { card: "random" });
      state.screen = "map"; Audio2.coin(); refresh();
    },
    deck() { showOverlay(Render.deckOverlay(state)); },
    help() { showOverlay(Render.helpOverlay()); },
    closeoverlay() { hideOverlay(); },
    mute() { Audio2.unlock(); Audio2.toggleMute(); refresh(); },
  };

  function showOverlay(html) {
    const ov = document.querySelector("#overlay");
    ov.innerHTML = html; ov.hidden = false;
  }
  function hideOverlay() {
    const ov = document.querySelector("#overlay");
    ov.hidden = true; ov.innerHTML = "";
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-action]");
    if (ev.target.id === "overlay") { hideOverlay(); return; }
    if (!el || !actions[el.dataset.action]) return;
    actions[el.dataset.action](el, ev);
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") { hideOverlay(); return; }
    if (ev.key === "m" || ev.key === "M") { actions.mute(); return; }
    if (!document.querySelector("#overlay").hidden) return;
    if (state.screen === "battle") {
      if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); doEndTurn(); }
      const n = parseInt(ev.key, 10);
      if (n >= 1 && n <= 9 && n <= state.battle.hand.length) doPlay(n - 1);
    } else if (state.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
      actions.start();
    }
  });

  // ---- screenshot staging: real states, arranged for the camera ----------
  function stageCustomer(id, hpFrac, extra) {
    const base = CUSTOMERS[id];
    const hp = Math.max(1, Math.round(base.hp * hpFrac));
    return Object.assign({
      uid: id + "-shot", id, name: base.name, title: base.title, hue: base.hue,
      hat: base.hat, elite: !!base.elite, boss: !!base.boss, hp, maxHp: base.hp,
      block: 0, strength: 0, weak: 0, vuln: 0, phase: 1, satisfied: false,
      intent: { ...base.moves[0] },
    }, extra || {});
  }

  function stage(shot) {
    state = Engine.newRun(20261213);
    state.hp = 47; state.gold = 128;
    state.deck = STARTER_DECK.concat(["malaHotpot", "candiedHaw", "secretSauce",
      "knifeWork", "honeyGlaze", "charcoalCorn", "goldenDumpling", "bigAwning",
      "volcanoNoodles", "citrusGlazeWings", "malaPeanuts", "pickledRadish"]);
    state.relics = ["copperWok", "paperLantern", "luckyCat", "castIronLadle", "mooncakeMold"];
    state.fightsWon = 4; state.combosFired = 6; state.score = 640;
    // Walk a plausible path so the map shows progress.
    let node = state.map[0][0];
    for (let row = 0; row < 4; row++) {
      node.done = true; state.visited.push(node.id); state.at = node.id;
      const nextId = node.links[0];
      node = state.map.flat().find((n) => n.id === nextId);
    }
    if (shot === "map") { state.screen = "map"; return; }
    if (shot === "reward") {
      state.reward = { choices: ["imperialBanquet", "volcanoNoodles", "jadeHerbSoup"], gold: 42, elite: true, relic: "dragonLantern" };
      state.screen = "reward"; return;
    }
    if (shot === "win") {
      state.won = true; state.screen = "end"; state.hp = 34; state.score = 1480;
      state.fightsWon = 8; state.combosFired = 11; state.cardsPlayed = 86; state.turnCount = 31;
      return;
    }
    // battle (cover): mid-fight against the Queue Scalper elite + Chess Grandpa.
    state.screen = "map";
    const open = Engine.reachable(state)[0];
    Engine.travel(state, open.id);
    if (state.screen !== "battle") { // force a battle node if the map said otherwise
      state.at = state.map[3][0].id;
      const bnode = state.map[4].find((n) => n.kind === "battle") || state.map[4][0];
      bnode.kind = "battle";
      state.map[3][0].links = [bnode.id];
      Engine.travel(state, bnode.id);
    }
    const b = state.battle;
    b.customers = [
      stageCustomer("scalper", 0.62, { block: 6, vuln: 2, intent: { kind: "hit", n: 14, label: "Markup!" } }),
      stageCustomer("chessGrandpa", 0.85, { strength: 2, intent: { kind: "hit", n: 11, label: "Check!" } }),
    ];
    // Climax freeze-frame: Wok Fire just ignited (chili + oil spent, 8 to
    // all), Herb is already in the pot and Citrus Glaze Wings (Sour) is in
    // hand, so the next recipe in the chain is readable at a glance.
    b.hand = ["volcanoNoodles", "candiedHaw", "honeyGlaze", "citrusGlazeWings", "goldenDumpling"];
    b.energy = 2; b.maxEnergy = 3; b.block = 9; b.strength = 2; b.turn = 3;
    b.powers = ["knifeWork", "malaPeanuts"];
    b.pot = ["herb"];
    b.combosThisTurn = 1;
    b.drawPile = state.deck.slice(0, 7); b.discard = state.deck.slice(7, 11);
    state.log = ["Combo! WOK FIRE! — 8 satisfaction to ALL customers",
      "Mala Hotpot → Queue Scalper (9)", "Queue Scalper slips junk into your recipe book."];
    state.fx = [];
    state.freeze = {
      banner: "🔥 WOK FIRE! 8 TO ALL",
      hits: [
        { x: 66, y: 24, text: "−8" },
        { x: 86, y: 24, text: "−8" },
      ],
    };
  }

  Render.startScene();
  const shot = params.get("shot");
  if (shot) { document.body.classList.add("shot-mode"); stage(shot); }
  refresh();
})();
