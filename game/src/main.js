// main.js — input and flow for Lantern Wok: clicks, keys, screen transitions,
// and the ?shot= staging used to take the entry's screenshots from real play
// states. One job: wiring. Rules are in engine.js, drawing in render.js.
"use strict";

(function () {
  const params = new URLSearchParams(location.search);
  const seedParam = parseInt(params.get("seed") || "", 10);
  const shotMode = !!params.get("shot");
  let state = Engine.newRun(Number.isFinite(seedParam) ? seedParam : (Date.now() % 1000000000));
  window.__game = () => state; // play-test hook (also handy in devtools)

  // ---- autosave: the whole run (including the RNG stream) survives a
  // refresh. Title never overwrites a save; the end screen clears it.
  const SAVE_KEY = "lantern-wok-save-v2"; // v9: 18-street map; v1 saves are not resumable
  // A corrupt or hand-edited save must never reach the renderer: validate
  // every field the screens dereference, or Continue crashes to a blank
  // stall. Anything invalid simply means "no saved run".
  function validSaveState(s) {
    if (!s || typeof s !== "object") return false;
    if (!["map", "battle", "reward", "event", "shop", "rest"].includes(s.screen)) return false;
    if (!Array.isArray(s.deck) || s.deck.length < 5 ||
        !s.deck.every((id) => cardDef(id))) return false;
    if (!Array.isArray(s.map) || s.map.length !== COUNTS.streets ||
        !s.map.every((r) => Array.isArray(r) && r.length &&
          r.every((n) => n && typeof n.id === "string" && Array.isArray(n.links)))) return false;
    if (typeof s.hp !== "number" || typeof s.maxHp !== "number" ||
        s.hp <= 0 || s.hp > s.maxHp) return false;
    if (typeof s.gold !== "number" || s.gold < 0 || !WEATHER[s.weather]) return false;
    if (!Array.isArray(s.relics) || !s.relics.every((id) => RELICS[id])) return false;
    if (!Array.isArray(s.sauces) || s.sauces.length > SAUCE_SLOTS ||
        !s.sauces.every((id) => SAUCES[id])) return false;
    if (s.screen === "battle") {
      const b = s.battle;
      if (!b || !Array.isArray(b.hand) || !Array.isArray(b.drawPile) ||
          !Array.isArray(b.discard) || !Array.isArray(b.exhausted) ||
          !Array.isArray(b.pot) || !Array.isArray(b.powers) ||
          !Array.isArray(b.customers) || !b.customers.length ||
          typeof b.heat !== "number" || typeof b.energy !== "number") return false;
      if (!b.customers.every((c) => c && CUSTOMERS[c.id] && c.intent && c.nextIntent)) return false;
    }
    if (s.screen === "reward" && (!s.reward || !Array.isArray(s.reward.choices) ||
        !s.reward.choices.every((id) => cardDef(id)))) return false;
    if (s.screen === "shop" && (!s.shop || !Array.isArray(s.shop.cards) ||
        !s.shop.cards.every((it) => it && cardDef(it.id)))) return false;
    if (s.screen === "event" && (!s.event || !Array.isArray(s.event.choices) ||
        !s.event.choices.every((ch) => ch && ch.fx && typeof ch.fx === "object"))) return false;
    return true;
  }
  function readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.v !== 2 || !validSaveState(data.state)) return null;
      return data;
    } catch (e) { return null; }
  }
  function saveGame() {
    if (shotMode) return;
    try {
      if (state.screen === "end") { localStorage.removeItem(SAVE_KEY); return; }
      if (state.screen === "title") return;
      const snapshot = { ...state, fx: [], freeze: undefined, hasSave: undefined,
        _pendingTrait: undefined };
      localStorage.setItem(SAVE_KEY, JSON.stringify(
        { v: 2, state: snapshot, rngState: Engine.rngState(),
          // A mandatory event picker must survive a refresh too, or the
          // removal/upgrade half of the event silently vanishes.
          pendingPick: pendingPick || null }));
    } catch (e) { /* private mode / quota: the run simply does not persist */ }
  }
  state.hasSave = !shotMode && !!readSave();
  let pendingPick = null; // { mode, source, mandatory } card-picker flow

  let prevScreen = null;
  function refresh() {
    saveGame();
    if (prevScreen && prevScreen !== state.screen) {
      // Transient battle juice must not spill onto the next screen:
      // flying card clones and floaters die with the screen that made them.
      document.querySelectorAll(".card.flying").forEach((el) => el.remove());
      const fl = document.querySelector("#floaters");
      if (fl) fl.innerHTML = "";
    }
    prevScreen = state.screen;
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
    const card = cardDef(state.battle.hand[index]);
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
    const id = state.battle && state.battle.hand[index];
    if (!id || !Engine.canPlay(state, id)) {
      const c = id && cardDef(id);
      Render.banner(c && c.kind === "junk" && id !== "coldLeftovers"
        ? "Junk — it only clogs your hand!"
        : c && c.cost === "X" ? "Dragon Feast needs a flame!" : "Not enough flames!");
      return;
    }
    flyCard(index);
    if (Engine.playCard(state, index, targetUid())) {
      refresh();
      if (state.screen === "end") (state.won ? Audio2.win : Audio2.lose)();
      else if (state.screen === "reward") Audio2.coin();
    }
  }

  // Double-click / double-tap guard: the re-rendered End Turn button and
  // map lanterns sit under the cursor, so a fast second click used to end
  // a second turn or travel a second street the player never chose.
  let lastEndTurnAt = 0, lastTravelAt = 0;
  function doEndTurn() {
    const now = Date.now();
    if (now - lastEndTurnAt < 500) return;
    lastEndTurnAt = now;
    Audio2.unlock();
    Engine.endTurn(state);
    refresh();
    if (state.screen === "battle") markDrawn();
    if (state.screen === "end") Audio2.lose();
    else Audio2.turn();
  }

  const actions = {
    start() { Audio2.unlock(); Audio2.click(); lastTravelAt = Date.now(); state.screen = "map"; refresh(); },
    continue() {
      const data = readSave();
      if (!data) { state.hasSave = false; refresh(); return; }
      Audio2.unlock(); Audio2.click();
      state = data.state;
      state.fx = []; state.log = state.log || [];
      Engine.setRngState(data.rngState);
      const pp = data.pendingPick;
      pendingPick = pp && ["remove", "upgrade"].includes(pp.mode) &&
        ["shop", "rest", "event"].includes(pp.source) ? pp : null;
      refresh();
      if (pendingPick) showOverlay(Render.pickOverlay(state, pendingPick.mode, !!pendingPick.mandatory));
      const atNode = state.map.flat().find((n) => n.id === state.at);
      const street = Math.max(1, Math.min(COUNTS.streets,
        (atNode ? atNode.row : -1) + (state.screen === "map" ? 2 : 1)));
      Render.banner("RUN RESUMED — street " + street + " of " + COUNTS.streets);
    },
    sauce(el) {
      Audio2.unlock();
      if (Engine.useSauce(state, parseInt(el.dataset.index, 10), targetUid())) {
        refresh();
        if (state.screen === "end") (state.won ? Audio2.win : Audio2.lose)();
        else if (state.screen === "reward") Audio2.coin();
        else Audio2.combo();
      }
    },
    mulligan() {
      Audio2.unlock();
      if (Engine.mulligan(state)) { Audio2.draw(); refresh(); markDrawn(); }
      else Render.banner("Redraw is turn 1 only, before playing a card!");
    },
    piles(el) {
      if (!state.battle) return;
      showOverlay(Render.pilesOverlay(state, parseInt(el.dataset.index, 10)));
    },
    pickcard(el) {
      if (!pendingPick) return;
      const i = parseInt(el.dataset.index, 10);
      const done = pendingPick.mode === "remove"
        ? Engine.removeCardAt(state, i) : Engine.upgradeCardAt(state, i);
      if (!done) { Render.banner("That card cannot be " +
        (pendingPick.mode === "remove" ? "removed" : "upgraded") + "."); return; }
      if (pendingPick.source === "shop") {
        if (pendingPick.mode === "remove") {
          state.gold -= state.shop.removePrice; state.shop.removed = true;
        } else {
          state.gold -= state.shop.upgradePrice; state.shop.upgraded = true;
        }
      } else if (pendingPick.source === "rest") {
        state.screen = "map";
      }
      pendingPick = null;
      hideOverlay(true);
      Audio2.coin(); refresh();
    },
    cancelpick() {
      if (pendingPick && pendingPick.mandatory) {
        Render.banner("Choose a card to continue."); return;
      }
      pendingPick = null; hideOverlay(true); saveGame();
    },
    daily() {
      Audio2.unlock(); Audio2.click();
      state = Engine.newRun(Engine.dailySeed(), state.ascension);
      state.daily = true; state.screen = "map"; refresh();
      Render.banner("DAILY STREET — seed " + state.seed);
    },
    ascension() {
      const keep = (state.ascension + 1) % ASCENSIONS.length;
      const hadSave = state.hasSave;
      state = Engine.newRun(state.seed, keep);
      state.hasSave = hadSave;
      Audio2.click(); refresh();
      Render.banner("" + ASCENSIONS[keep]);
    },
    rerollreward() {
      if (Engine.rerollReward(state)) { Audio2.coin(); refresh(); }
      else Render.banner("Reroll needs 15 gold!");
    },
    buyupgrade() {
      if (!state.shop || state.screen !== "shop") return;
      const shop = state.shop;
      if (shop.upgraded || state.gold < shop.upgradePrice || !Engine.canUpgrade(state)) return;
      pendingPick = { mode: "upgrade", source: "shop", mandatory: false };
      showOverlay(Render.pickOverlay(state, "upgrade", false));
    },
    buysauce() {
      if (!state.shop || state.screen !== "shop") return;
      const shop = state.shop;
      if (!shop.sauce || shop.sauceSold || state.gold < shop.saucePrice ||
          (state.sauces || []).length >= SAUCE_SLOTS) {
        Render.banner((state.sauces || []).length >= SAUCE_SLOTS
          ? "Sauce slots full (2/2)!" : "Not enough gold!"); return;
      }
      state.gold -= shop.saucePrice; shop.sauceSold = true;
      Engine.gainSauce(state, shop.sauce);
      Audio2.coin(); refresh();
    },
    endless() {
      Audio2.unlock(); Audio2.click();
      if (Engine.continueEndless(state)) {
        refresh();
        Render.banner("ENDLESS NIGHT " + (state.loop + 1) + " — hungrier streets!");
      }
    },
    restart() {
      state = Engine.newRun(Date.now() % 1000000000, state.ascension);
      state.screen = "map"; refresh();
    },
    travel(el) {
      const now = Date.now();
      if (now - lastTravelAt < 500) return;
      lastTravelAt = now;
      Audio2.unlock(); Audio2.click();
      if (Engine.travel(state, el.dataset.node)) {
        refresh();
        if (state.screen === "battle") markDrawn();
        if (state.screen === "battle" && state.battle.kind === "boss") {
          Render.banner(CUSTOMERS[state.battle.customers[0].id].phaseNames[0]);
        }
      }
    },
    target(el) {
      if (!state.battle || state.screen !== "battle") return;
      const alive = state.battle.customers.filter((c) => !c.satisfied);
      const i = alive.findIndex((c) => c.uid === el.dataset.uid);
      if (i >= 0) { state.battle.target = i; Audio2.click(); refresh(); }
    },
    play(el) { doPlay(parseInt(el.dataset.index, 10)); },
    endturn() { doEndTurn(); },
    reward(el) {
      if (!state.reward || state.screen !== "reward") return;
      const id = state.reward.choices[parseInt(el.dataset.index, 10)];
      if (!id) return;
      state.deck.push(id);
      if (state.reward.relic) Engine.gainRelic(state, state.reward.relic);
      if (state.reward.sauce) Engine.gainSauce(state, state.reward.sauce);
      Engine.log(state, "New recipe: " + cardDef(id).name + ".");
      state.reward = null; state.battle = null; state.screen = "map";
      Audio2.coin(); refresh();
    },
    skipreward() {
      if (!state.reward || state.screen !== "reward") return;
      if (state.reward.relic) Engine.gainRelic(state, state.reward.relic);
      if (state.reward.sauce) Engine.gainSauce(state, state.reward.sauce);
      state.reward = null; state.battle = null; state.screen = "map";
      refresh();
    },
    event(el) {
      if (!state.event || state.screen !== "event" || state.event.resolved != null) return;
      const i = parseInt(el.dataset.index, 10);
      if (!state.event.choices[i]) return;
      // Removal / upgrade are the player's choice: apply the rest of the
      // event now, then open the mandatory picker for that part.
      const fx = { ...state.event.choices[i].fx };
      const pickMode = fx.remove ? "remove" : fx.upgrade ? "upgrade" : null;
      delete fx.remove; delete fx.upgrade;
      if (!Engine.applyEventFx(state, fx)) {
        Render.banner("Not enough gold!"); return;
      }
      if (state.screen !== "end") state.event.resolved = i;
      if (pickMode && state.screen !== "end" &&
          (pickMode === "remove" ? Engine.canRemove(state) : Engine.canUpgrade(state))) {
        pendingPick = { mode: pickMode, source: "event", mandatory: true };
      }
      Audio2.coin(); refresh();
      if (pendingPick && pendingPick.source === "event") {
        showOverlay(Render.pickOverlay(state, pendingPick.mode, true));
      }
    },
    tomap() { state.event = null; state.shop = null; state.screen = "map"; Audio2.click(); refresh(); },
    buycard(el) {
      if (!state.shop || state.screen !== "shop") return;
      const item = state.shop.cards[parseInt(el.dataset.index, 10)];
      if (!item) return;
      if (item.sold || state.gold < item.price) { Render.banner("Not enough gold!"); return; }
      state.gold -= item.price; item.sold = true; state.deck.push(item.id);
      Engine.log(state, "Bought " + cardDef(item.id).name + ".");
      Audio2.coin(); refresh();
    },
    buyrelic() {
      if (!state.shop || state.screen !== "shop") return;
      const shop = state.shop;
      if (!shop.relic || shop.relicSold || state.gold < shop.relicPrice) {
        Render.banner("Not enough gold!"); return;
      }
      state.gold -= shop.relicPrice; shop.relicSold = true;
      Engine.gainRelic(state, shop.relic);
      Audio2.coin(); refresh();
    },
    buyremove() {
      if (!state.shop || state.screen !== "shop") return;
      const shop = state.shop;
      if (shop.removed || state.gold < shop.removePrice || !Engine.canRemove(state)) return;
      pendingPick = { mode: "remove", source: "shop", mandatory: false };
      showOverlay(Render.pickOverlay(state, "remove", false));
    },
    rest(el) {
      if (state.screen !== "rest") return;
      const i = parseInt(el.dataset.index, 10);
      if (i === 1 && Engine.canRemove(state)) {
        pendingPick = { mode: "remove", source: "rest", mandatory: false };
        showOverlay(Render.pickOverlay(state, "remove", false)); return;
      }
      if (i === 3 && Engine.canUpgrade(state)) {
        pendingPick = { mode: "upgrade", source: "rest", mandatory: false };
        showOverlay(Render.pickOverlay(state, "upgrade", false)); return;
      }
      if (i === 0) Engine.heal(state, state.relics.includes("porcelainSpoon") ? 26 : 18, true);
      else if (i === 2) Engine.applyEventFx(state, { card: "random" });
      else return;
      state.screen = "map"; Audio2.coin(); refresh();
    },
    deck() { showOverlay(Render.deckOverlay(state)); },
    help() { showOverlay(Render.helpOverlay()); },
    closeoverlay() { hideOverlay(); },
    mute() { Audio2.unlock(); Audio2.toggleMute(); refresh(); },
  };

  let overlayReturnFocus = null;
  function showOverlay(html) {
    const ov = document.querySelector("#overlay");
    if (ov.hidden) overlayReturnFocus = document.activeElement;
    ov.innerHTML = html; ov.hidden = false;
    saveGame(); // persist a just-opened picker (see pendingPick in saveGame)
    const first = ov.querySelector("[data-action='pickcard'], button, [tabindex]");
    if (first) first.focus();
  }
  function hideOverlay(force) {
    if (pendingPick && pendingPick.mandatory && !force) {
      Render.banner("Choose a card to continue."); return false;
    }
    // Escape/backdrop dismissing a non-mandatory picker cancels it for
    // real — no stale pendingPick waiting for a later pickcard element.
    if (pendingPick && !force) { pendingPick = null; saveGame(); }
    const ov = document.querySelector("#overlay");
    ov.hidden = true; ov.innerHTML = "";
    if (overlayReturnFocus && document.contains(overlayReturnFocus)) {
      overlayReturnFocus.focus();
    }
    overlayReturnFocus = null;
    return true;
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-action]");
    if (ev.target.id === "overlay") { hideOverlay(); return; }
    if (!el || !actions[el.dataset.action]) return;
    actions[el.dataset.action](el, ev);
  });

  document.addEventListener("keydown", (ev) => {
    // Held keys must not machine-gun actions (Space would end turn after
    // turn, a held digit would play the whole hand as it shifts).
    if (ev.repeat && ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    if (ev.key === "Escape") { hideOverlay(); return; }
    if ((ev.key === "m" || ev.key === "M") && !ev.metaKey && !ev.ctrlKey) {
      actions.mute(); return;
    }
    if (!document.querySelector("#overlay").hidden) return;
    const focused = document.activeElement;
    const focusedAction = focused && focused.dataset && focused.dataset.action;
    // A focused native button activates itself on Enter/Space; never also
    // end the turn or start the run underneath it (double activation).
    if ((ev.key === "Enter" || ev.key === " ") && focused &&
        focused.tagName === "BUTTON") return;
    // Focused cards, customers, relics and map lanterns are role=button
    // divs: Enter/Space activates exactly that element, once.
    if ((ev.key === "Enter" || ev.key === " ") && focusedAction &&
        actions[focusedAction]) {
      ev.preventDefault();
      actions[focusedAction](focused, ev);
      return;
    }
    if (state.screen === "battle") {
      if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); doEndTurn(); return; }
      if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
        const alive = state.battle.customers.filter((c) => !c.satisfied);
        if (alive.length > 1) {
          state.battle.target = (state.battle.target +
            (ev.key === "ArrowRight" ? 1 : alive.length - 1)) % alive.length;
          Audio2.click(); refresh();
        }
        return;
      }
      if (!ev.metaKey && !ev.ctrlKey && !ev.altKey) {
        const k = ev.key.toLowerCase();
        if (k === "q" || k === "w") {
          actions.sauce({ dataset: { index: k === "q" ? 0 : 1 } }); return;
        }
        if (k === "r") { actions.mulligan(); return; }
        const n = ev.key === "0" ? 10 : parseInt(ev.key, 10);
        if (n >= 1 && n <= 10 && n <= state.battle.hand.length) doPlay(n - 1);
      }
    } else if (state.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
      ev.preventDefault(); actions.start();
    }
  });

  // ---- screenshot staging: real states, arranged for the camera ----------
  function stageCustomer(id, hpFrac, row, extra) {
    const base = CUSTOMERS[id];
    // Appetite scaled as the engine scales it at that street, so the
    // staged numbers are real-run numbers.
    const maxHp = Math.round(base.hp * Engine.appetiteScale(row));
    const hp = Math.max(1, Math.round(maxHp * hpFrac));
    return Object.assign({
      uid: id + "-shot", id, name: base.name, title: base.title, hue: base.hue,
      hat: base.hat, elite: !!base.elite, boss: !!base.boss,
      act: base.boss ? base.act : actOfRow(row), row, hp, maxHp,
      block: 0, strength: 0, weak: 0, vuln: 0, phase: 1, satisfied: false,
      intent: { ...base.moves[0] },
    }, extra || {});
  }

  function stage(shot) {
    state = Engine.newRun(20261213);
    state.hp = 54; state.gold = 168;
    state.deck = STARTER_DECK.concat(["malaHotpot", "candiedHaw", "secretSauce",
      "knifeWork", "honeyGlaze", "charcoalCorn", "goldenDumpling", "bigAwning",
      "volcanoNoodles", "citrusGlazeWings", "malaPeanuts", "pickledRadish",
      "wokHei+", "dragonFeast", "steamerBasket", "herbOilNoodles+"]);
    state.relics = ["copperWok", "paperLantern", "luckyCat", "castIronLadle", "mooncakeMold", "wokRing", "bellows", "spiceRack"];
    state.sauces = ["dragonPepper", "honeyJar"];
    state.weather = "festival";
    state.fightsWon = 8; state.combosFired = 14; state.score = 1240;
    state.bossesBeaten = 1;
    // Walk a plausible path through Act I (boss included) into Act II, so
    // the map shows real progress across the act columns.
    let node = state.map[0][0];
    for (let row = 0; row < 9; row++) {
      node.done = true; state.visited.push(node.id); state.at = node.id;
      const nextId = node.links[0];
      node = state.map.flat().find((n) => n.id === nextId);
    }
    if (shot === "map") { state.screen = "map"; return; }
    if (shot === "reward") {
      // Madame Lantern cleared: relic + sauce + upgraded choices, Act II next.
      state.reward = { choices: ["imperialBanquet+", "volcanoNoodles+", "jadeHerbSoup+"],
        gold: 55, elite: false, boss: true, bossName: "MADAME LANTERN",
        nextAct: ACTS[1].name, healed: 18, relic: "dragonLantern", rerolls: 1, sauce: "chiliBottle" };
      state.sauces = ["honeyJar"];
      state.screen = "reward"; return;
    }
    if (shot === "boss") {
      // The Steam Baron, phase 3: Heat 9 will vent unless it is spent.
      state.screen = "map";
      state.at = state.map[10][0].id;
      Engine.travel(state, state.map[11][0].id);
      const bb = state.battle;
      bb.customers = [stageCustomer("steamBaron", 0.27, 11, { phase: 3, strength: 4, block: 14, vuln: 1,
        intent: { kind: "hit", n: 12, label: "Pressure Jet" },
        nextIntent: { kind: "multi", n: 6, hits: 2, label: "Steam Jets" } })];
      bb.hand = ["wokHei++", "dragonFeast+", "imperialBanquet", "phoenixBroth", "volcanoNoodles+"];
      bb.energy = 3; bb.block = 12; bb.strength = 3; bb.turn = 7; bb.heat = 9;
      bb.powers = ["knifeWork", "malaPeanuts", "secondStove"];
      bb.pot = ["chili"]; bb.combosThisTurn = 1;
      bb.drawPile = state.deck.slice(0, 8); bb.discard = state.deck.slice(8, 16);
      state.log = ["FULL BOIL — NOTHING STAYS HOT NEAR HIM! — phase 3/3",
        "Combo! WOK FIRE! — 8 satisfaction to ALL"];
      state.fx = [];
      state.freeze = { banner: "PHASE 3 — FULL BOIL!", hits: [{ x: 76, y: 22, text: "−18" }] };
      return;
    }
    if (shot === "win") {
      state.won = true; state.screen = "end"; state.hp = 38; state.score = 2680;
      state.ending = ENDINGS[1];
      state.fightsWon = 15; state.combosFired = 24; state.cardsPlayed = 168; state.turnCount = 58;
      return;
    }
    // battle (cover): Act II mid-fight against the Queue Scalper elite +
    // Chess Grandpa, appetites scaled for street 10.
    state.screen = "map";
    const open = Engine.reachable(state)[0];
    Engine.travel(state, open.id);
    if (state.screen !== "battle") { // force a battle node if the map said otherwise
      state.at = state.map[8][0].id;
      const bnode = state.map[9].find((n) => n.kind === "battle") || state.map[9][0];
      bnode.kind = "battle";
      state.map[8][0].links = [bnode.id];
      Engine.travel(state, bnode.id);
    }
    const b = state.battle;
    b.customers = [
      stageCustomer("scalper", 0.62, 9, { block: 6, vuln: 2, trait: "viral", elite: true,
        name: "Viral Queue Scalper",
        intent: { kind: "hit", n: 15, label: "Markup!" },
        nextIntent: { kind: "multi", n: 6, hits: 2, label: "Fake Queue" } }),
      stageCustomer("chessGrandpa", 0.85, 9, { strength: 2, trait: "picky",
        name: "Picky Chess Grandpa",
        intent: { kind: "hit", n: 12, label: "Check!" },
        nextIntent: { kind: "guard", n: 12, label: "Castled" } }),
    ];
    // Climax freeze-frame: Wok Fire just ignited (chili + oil spent, 8 to
    // all), Herb is already in the pot and Citrus Glaze Wings (Sour) is in
    // hand, so the next recipe in the chain is readable at a glance.
    b.hand = ["wokHei+", "dragonFeast", "knifeWork", "citrusGlazeWings++", "goldenDumpling"];
    b.energy = 3; b.maxEnergy = 3; b.block = 9; b.strength = 2; b.turn = 3; b.heat = 7;
    b.powers = ["knifeWork", "malaPeanuts"];
    b.pot = ["herb"];
    b.combosThisTurn = 1;
    b.drawPile = state.deck.slice(0, 9); b.discard = state.deck.slice(9, 15);
    state.log = ["Combo! WOK FIRE! — 8 satisfaction to ALL customers",
      "Mala Hotpot → Queue Scalper (9)", "Queue Scalper slips junk into your recipe book."];
    state.fx = [];
    state.freeze = {
      banner: "WOK FIRE! 8 TO ALL",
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
