// render.js — screens and pieces for Lantern Wok: every screen's HTML,
// composed from Art (scene/portraits), CardArt (drawn card/relic/icon
// art) and Fx (juice playback). One job: layout. It reads state and emits
// data-action hooks for main.js; rules live in engine.js.
"use strict";

const Render = (() => {
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const faceSVG = Art.faceSVG, stallSVG = Art.stallSVG;
  const I = CardArt.icon, FI = CardArt.flavorIcon, AI = CardArt.archIcon;
  // Legacy emoji in copy become drawn SVG icons at render time, so no
  // screen ever shows a stock emoji glyph. (Card/relic/orb art is drawn
  // directly by CardArt; this covers inline copy icons.)
  const EMOJI_ICON = {
    "🔥": () => I("flame"), "❤️": () => I("heart"), "🪙": () => I("coin"),
    "🃏": () => I("deck"), "🎲": () => I("dice"), "🏮": () => I("lantern"),
    "🛡️": () => I("shield"), "🍽️": () => I("plate"), "🧺": () => I("basket"),
    "⭐": () => I("star"), "🗑️": () => I("trash"), "🎯": () => I("target"),
    "☠️": () => I("skull"), "📅": () => I("calendar"), "🌙": () => I("moon"),
    "🏆": () => I("trophy"), "🛒": () => I("cart"), "🍵": () => I("tea"),
    "🧧": () => I("envelope"), "❓": () => I("question"), "📸": () => I("camera"),
    "✒️": () => I("pen"), "💢": () => I("burst"), "⛰️": () => I("mountain"),
    "🔊": () => I("sound"), "🔇": () => I("mute"), "⏰": () => I("clock"),
    "📱": () => I("phone"), "✂️": () => I("scissors"), "📖": () => I("book"),
    "⬆️": () => I("up"), "⬆": () => I("up"), "🍰": () => I("cake"), "⚔️": () => I("swords"),
    "✨": () => I("sparkle"), "🎉": () => I("party"), "🗺️": () => I("map"),
    "🧑‍🍳": () => I("chef"), "⏭️": () => I("next"), "💛": () => I("heart"),
    "🍜": () => I("plate"), "🍳": () => I("flame"), "🍲": () => AI("BROTH"),
    "👑": () => AI("BANQUET"), "🏁": () => I("check"), "🌑": () => I("moon"),
    "😮‍💨": () => FI("smoke"), "🧐": () => I("question"),
    "🌶️": () => FI("chili"), "🫒": () => FI("oil"), "🌿": () => FI("herb"),
    "🍋": () => FI("sour"), "🍯": () => FI("sweet"), "💨": () => FI("smoke"),
    "🧴": () => I("bottle"), "🌧️": () => I("rain"), "🌬️": () => I("wind"),
    "🎆": () => I("fireworks"), "▶": () => I("play"),
  };
  const EMOJI_RE = new RegExp(Object.keys(EMOJI_ICON)
    .sort((a, b) => b.length - a.length)
    .map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  function iconize(html) {
    // Never rewrite inside attribute values (title= tooltips stay text).
    return html.split(/(<[^>]*>)/g).map((part) =>
      part.startsWith("<") ? part
        : part.replace(EMOJI_RE, (m) => EMOJI_ICON[m]())).join("");
  }

  // ---------- pieces ----------
  function cardHTML(id, opts) {
    opts = opts || {};
    const c = cardDef(id);
    const st = opts.state, heat = st && st.battle ? st.battle.heat : 0;
    const arch = c.arch ? ARCHETYPES[c.arch] : null;
    // Exact preview: the same math the engine will do, against the current
    // target (dish strength, Heat tier, pot flavors, combo bonus, Sour).
    let preview = "";
    if (st && st.screen === "battle" && st.battle && (c.fx.dmg || c.fx.xDmg || c.fx.randomDmg)) {
      const b = st.battle;
      const alive = b.customers.filter((x) => !x.satisfied);
      const t = alive[b.target] || alive[0];
      const spoon = b.firstDish && st.relics.includes("tastingSpoon") ? 3 : 0;
      const multFor = (x) => (x.vuln + (c.fx.vuln || 0) + (c.fx.vulnAll || 0)) > 0
        ? (x.trait === "picky" ? 1.25 : 1.5) : 1;
      // Heat-gain dishes stoke the wok before they land (engine order), so
      // crossing a Heat tier with the card itself raises its own damage.
      const heatAfter = Math.min(10, heat + (c.fx.heat
        ? c.fx.heat + (st.relics.includes("bellows") ? 1 : 0) : 0));
      const heatTierBonus = heatAfter >= 8 ? 4 : heatAfter >= 5 ? 2 : 0;
      let base = 0;
      if (c.fx.xDmg) base = c.fx.xDmg * b.energy + Engine.heatBonus(st) + b.strength;
      else if (c.fx.randomDmg) base = c.fx.randomDmg + b.strength;
      else base = c.fx.dmg + (c.fx.potDmg ? c.fx.potDmg * b.pot.length : 0) +
        (c.fx.heatDmg ? c.fx.heatDmg * heat : 0) + heatTierBonus + b.strength;
      const hits = c.fx.hits || 1;
      // Exact total against one customer: spoon on the first hit only,
      // Sour multiplier per hit, combo bonus retargets if this kills.
      const totalFor = (x) => {
        const m = multFor(x);
        let total = Math.floor((base + spoon) * m) + Math.floor(base * m) * (hits - 1);
        if (c.fx.comboBonus && (b.combosThisTurn > 0 || Engine.willIgnite(st, id)))
          total += Math.floor((c.fx.comboBonus + b.strength) * m);
        return total;
      };
      const ignites = Engine.willIgnite(st, id);
      let deals;
      if (c.fx.xDmg && b.energy < 1) deals = "needs a flame";
      else if (c.fx.aoe || c.fx.randomDmg) {
        const totals = alive.map(totalFor);
        const lo = Math.min(...totals), hi = Math.max(...totals);
        deals = "deals <b>" + (lo === hi ? lo : lo + "–" + hi) + "</b>" +
          (c.fx.aoe ? " to ALL" : " random total");
      } else {
        deals = "deals <b>" + totalFor(t) + "</b>" +
          (hits > 1 ? " (" + Math.floor((base + spoon) * multFor(t)) +
            (spoon ? "+" + Math.floor(base * multFor(t)) + "×" + (hits - 1)
                   : "×" + hits) + ")" : "");
      }
      const anyBlock = (c.fx.aoe || c.fx.randomDmg)
        ? alive.some((x) => x.block > 0) : t && t.block > 0;
      // Honest edge notes: multi-hit / combo-bonus damage retargets if the
      // target is satisfied mid-card, and scald goes through your Awning.
      const retargets = !c.fx.aoe && !c.fx.randomDmg && alive.length > 1 && t &&
        (hits > 1 || c.fx.comboBonus) && totalFor(t) >= t.hp + t.block;
      const scaldNet = c.fx.selfDmg ? Math.max(0, c.fx.selfDmg - b.block) : 0;
      preview = '<div class="preview">' +
        (c.fx.heatDmg ? "🔥 Heat " + heat + "→" + Math.floor(heat / 2) + " · " : "") +
        (c.fx.xDmg && b.energy >= 1 ? "🔥 " + b.energy + " flames · " : "") +
        deals +
        (spoon && !(c.fx.xDmg && b.energy < 1) ? " incl. Spoon +3" : "") +
        (t && multFor(t) > 1 && !c.fx.aoe && !c.fx.randomDmg ? " incl. Sour" : "") +
        (anyBlock && !(c.fx.xDmg && b.energy < 1) ? " · before block" : "") +
        (retargets ? " · overflow retargets" : "") +
        (c.fx.selfDmg ? " · scald " + c.fx.selfDmg +
          (scaldNet >= st.hp ? " ☠️ LETHAL" : scaldNet ? " (−" + scaldNet + " rep)" : " (blocked)") : "") +
        (ignites ? " · ignites combo" +
          (b.combosThisTurn ? " chain ×" + (b.combosThisTurn + 1) + "!" : "!") : "") + "</div>";
    }
    const tag = c.tag ? TAGS[c.tag] : null;
    const kindLabel = { dish: "🍽️ Dish", prep: "🧺 Prep", power: "⭐ Power", junk: "🗑️ Junk" }[c.kind];
    const artBg = tag ? "hsl(" + ({ chili: 6, oil: 36, herb: 130, sour: 52, sweet: 330, smoke: 215 }[c.tag]) + ",85%,84%)" : "#ddd6c6";
    return '<div class="card rarity-' + c.rarity + " kind-" + c.kind + (c.tier ? " upgraded" : "") + (opts.cls ? " " + opts.cls : "") + '"' +
      (opts.action ? ' data-action="' + opts.action + '"' : "") +
      (opts.index !== undefined ? ' data-index="' + opts.index + '"' : "") +
      (opts.style ? ' style="' + opts.style + '"' : "") +
      ' title="' + esc(c.name + " — " + c.text) + '"' +
      (opts.action ? ' role="button" tabindex="0" aria-label="' + esc(c.name + ". " + c.text) + '"' : "") + ">" +
      '<div class="cost">' + (c.cost > 9 ? "✕" : c.cost) + "</div>" +
      '<div class="cname2">' + esc(c.name) + "</div>" +
      '<div class="art" style="--artbg:' + artBg + '">' + CardArt.cardArt(c) + "</div>" +
      '<div class="kindline"><span>' + kindLabel + "</span>" +
      (tag ? '<span class="tagchip" style="background:' + tag.color + '">' + FI(c.tag) + " " + tag.name + "</span>" : "") +
      "</div>" + preview +
      '<div class="rarityline rarity-' + c.rarity + '"><span>' +
      ({ starter: "◆ Starter", common: "● Common", uncommon: "◆◆ Uncommon",
         rare: "★★ Rare", junk: "✕ Junk" }[c.rarity] || c.rarity) + "</span>" +
      (arch ? '<span class="archchip" style="background:' + arch.color + '" title="' + esc(arch.text) + '">' + AI(c.arch) + " " + c.arch + "</span>" : "") +
      "</div>" +
      '<div class="ctext">' + esc(c.text) + "</div>" +
      (opts.key ? '<div class="keyhint">[' + opts.key + "]</div>" : "") +
      "</div>";
  }

  // Sauce copy quotes the real Heat gain, Bamboo Bellows included.
  function sauceText(s, id) {
    const f = SAUCES[id].fx;
    if (!f.heat || !s.relics.includes("bellows")) return SAUCES[id].text;
    return SAUCES[id].text.replace("Heat +" + f.heat, "Heat +" + (f.heat + 1) + " (Bellows)");
  }

  function intentHTML(c) {
    if (c.satisfied) return '<div class="intent">💛 Delighted!</div>';
    const m = c.intent;
    const icons = { hit: "💢", multi: "💢💢", guard: "🛡️", buff: "🍽️⬆", heal: "🍰", junk: "🗑️" };
    let amount = "";
    const perHit = Math.max(0, m.n + c.strength -
      (c.weak > 0 ? Math.ceil((m.n + c.strength) * 0.25) : 0));
    const danger = (m.kind === "hit" && perHit >= 11) ||
      (m.kind === "multi" && perHit * m.hits >= 12);
    if (m.kind === "hit") amount = perHit + " dmg";
    if (m.kind === "multi") amount = perHit + "×" + m.hits + " dmg";
    if (m.kind === "guard") amount = "+" + m.n + " block";
    if (m.kind === "buff") amount = "+" + m.n + " hunger";
    if (m.kind === "heal") amount = "+" + m.n + " appetite";
    if (m.kind === "junk") amount = m.n + " junk";
    const nx = c.nextIntent;
    const strNext = c.strength + (m.kind === "buff" ? m.n : 0) +
      (c.trait === "hungry" ? 1 : 0);
    const weakNext = Math.max(0, c.weak - 1);
    const nextDmg = (n) => Math.max(0, n + strNext -
      (weakNext > 0 ? Math.ceil((n + strNext) * 0.25) : 0));
    const nextTxt = nx ? ' <span class="next-intent">then ' +
      ({ hit: "💢 " + nextDmg(nx.n), multi: "💢 " + nextDmg(nx.n) + "×" + nx.hits,
         guard: "🛡️ +" + nx.n, buff: "🍽️ +" + nx.n, heal: "🍰 +" + nx.n, junk: "🗑️ " + nx.n }[nx.kind]) +
      " " + esc(nx.label) + "</span>" : "";
    return '<div class="intent' + (danger ? " danger" : "") + '" title="Next intent: ' + esc(m.label) + " — " + amount + '">' +
      icons[m.kind] + " " + amount + ' <span class="ilab">' + esc(m.label) + "</span>" + nextTxt + "</div>";
  }

  function customerHTML(s, c) {
    const b = s.battle;
    const aliveNow = b.customers.filter((x) => !x.satisfied);
    const targeted = !c.satisfied && (aliveNow[b.target] || aliveNow[0]) === c;
    const badges = [];
    if (c.block) badges.push('<span class="badge block">🛡️ ' + c.block + "</span>");
    if (c.strength) badges.push('<span class="badge str">🍽️ +' + c.strength + "</span>");
    if (c.weak) badges.push('<span class="badge weak">😮‍💨 Full ' + c.weak + "</span>");
    if (c.vuln) badges.push('<span class="badge vuln">🍋 Sour ' + c.vuln + "</span>");
    if (c.boss) badges.push('<span class="badge boss-badge" title="' +
      esc(CUSTOMERS[c.id].mechanic.name + ": " + CUSTOMERS[c.id].mechanic.text) + '">' +
      esc(CUSTOMERS[c.id].mechanic.name) + " · Phase " + c.phase + "/3</span>");
    if (c.trait) badges.push('<span class="badge trait" title="' + esc(TRAITS[c.trait].text) + '">' +
      TRAITS[c.trait].icon + " " + TRAITS[c.trait].name + "</span>");
    const pct = Math.max(0, Math.round((c.hp / c.maxHp) * 100));
    return '<div class="customer' + (c.boss ? " boss-customer" : "") + (targeted ? " targeted" : "") + (c.satisfied ? " satisfied" : "") +
      '" data-action="target" data-uid="' + c.uid + '" id="cust-' + c.uid + '"' +
      (c.satisfied ? "" : ' role="button" tabindex="0" aria-label="Target ' + esc(c.name) + '"') + ">" +
      intentHTML(c) +
      '<div class="face">' + faceSVG(c, c.boss ? 198 : 178) + "</div>" +
      (targeted ? '<div class="target-tag" title="Serve ' + (c.hp + c.block) +
        ' satisfaction to delight ' + esc(c.name) + '">🎯 TARGET · serve ' + (c.hp + c.block) + "</div>" : "") +
      '<div class="cname">' + esc(c.name) + "</div>" +
      '<div class="ctitle">' + esc(c.title) + "</div>" +
      '<div class="hpbar"><div class="fill" style="width:' + pct + '%"></div>' +
      '<div class="hptext">🍽️ Appetite ' + c.hp + " / " + c.maxHp + "</div></div>" +
      '<div class="badges">' + badges.join("") + "</div></div>";
  }

  function topbarHTML(s) {
    const low = s.hp <= 18 ? " hp-low" : "";
    return '<div class="logo">🏮 LANTERN WOK</div>' +
      '<div class="stat' + low + '">❤️ Reputation ' + s.hp + "/" + s.maxHp + "</div>" +
      '<div class="stat">🪙 ' + s.gold + " gold</div>" +
      '<div class="stat deck-stat">🃏 Deck ' + s.deck.length + "</div>" +
      '<div class="stat weather-stat" title="' + esc(WEATHER[s.weather].name + " — " + WEATHER[s.weather].text) + '">' +
      WEATHER[s.weather].icon + " " + WEATHER[s.weather].name + "</div>" +
      '<div class="stat sauce-stat" title="Sauce bottles: free one-shot consumables in battle (Q/W)">🧴 ' +
      (s.sauces ? s.sauces.length : 0) + "/" + SAUCE_SLOTS + "</div>" +
      (s.loop ? '<div class="stat">🌙 Night ' + (s.loop + 1) + "</div>"
        : s.daily ? '<div class="stat">📅 Daily</div>' : "") +
      '<div class="stat seed-stat">🎲 Seed ' + s.seed + " · ⛰️ A" + s.ascension + "</div>" +
      '<div class="relics">' + s.relics.slice(0, 8).map((id) =>
        '<span class="relic-mini" title="' + esc(RELICS[id].name + " — " + RELICS[id].text) + '">' + CardArt.relicArt(id, RELICS[id]) + "</span>").join("") +
      (s.relics.length > 8 ? '<span title="' + esc(s.relics.slice(8).map((id) => RELICS[id].name).join(", ")) +
        '">+' + (s.relics.length - 8) + "</span>" : "") + "</div>" +
      '<div class="spacer"></div>' +
       '<button class="topbtn" data-action="deck">🃏 View deck</button>' +
      '<button class="topbtn" data-action="codex">📖 Codex</button>' +
      '<button class="topbtn" data-action="help">? How to play</button>' +
      '<button class="topbtn" data-action="mute">' + (Audio2.isMuted() ? "🔇 Sound off" : "🔊 Sound on") + "</button>";
  }

  // The Combo Pot as a physical wok at centre stage: six flavor orbs ring
  // the rim (lit = in the pot, pulsing = its pairing flavor is in hand),
  // and the chain pill names the exact recipe one card away.
  function wokHTML(s) {
    const b = s.battle;
    const handTags = new Set(b.hand.map((id) => cardDef(id).tag).filter(Boolean));
    const next = COMBOS
      .map((combo) => {
        const inPot = combo.pair.filter((t) => b.pot.includes(t));
        const missing = combo.pair.find((t) => !b.pot.includes(t));
        return inPot.length === 1 ? { combo, have: inPot[0], missing } : null;
      })
      .filter(Boolean)
      .sort((a, z) => (handTags.has(z.missing) ? 1 : 0) - (handTags.has(a.missing) ? 1 : 0))[0];
    const orbs = Object.keys(TAGS).map((t, i) => {
      const ang = -Math.PI * (0.92 - (i / 5) * 0.84); // arc over the rim, left to right
      const x = 50 + Math.cos(ang) * 42, y = 54 + Math.sin(ang) * 40;
      const cls = b.pot.includes(t) ? " lit"
        : next && next.missing === t && handTags.has(t) ? " next" : "";
      return '<div class="orb' + cls + '" title="' + TAGS[t].name + '" style="left:' +
        x + "%;top:" + y + '%;--orb:' + TAGS[t].color + '">' + FI(t) + "</div>";
    }).join("");
    let chain;
    if (next) {
      const others = COMBOS.filter((combo) => combo !== next.combo &&
        combo.pair.some((t) => b.pot.includes(t)) &&
        handTags.has(combo.pair.find((t) => !b.pot.includes(t)))).length;
      chain = FI(next.have) + " " + TAGS[next.have].name.toUpperCase() + " in pot + " +
        FI(next.missing) + " " + TAGS[next.missing].name.toUpperCase() +
        (handTags.has(next.missing) ? " in hand" : "") + " = " + I("flame") + " <b>" +
        next.combo.name + "</b> " + esc(Engine.comboText(s, next.combo)) +
        "";
    } else if (b.combosThisTurn > 0) {
      chain = "🔥 Combo fired — play 2 new flavors to chain another recipe!";
    } else {
      chain = "Play 2 flavors — " + COUNTS.combos + " recipes: 🌶️+🫒 <b>WOK FIRE</b> · 🌿+🍋 <b>BRIGHT BROTH</b> · 🍯+💨 <b>CARAMEL GLAZE</b> · 🍋+🍯 <b>SWEET &amp; SOUR</b>";
    }
    const heatPct = b.heat * 10;
    const gauge = '<div class="heat-gauge' + (b.heat >= 8 ? " blazing" : b.heat >= 5 ? " sizzling" : "") + '" title="Heat: SEAR cards stoke it, payoff cards spend half. 5+ dishes +2, 8+ dishes +4, cools ' + Engine.coolAmount(s) + '/turn tonight, 10 scalds.">' +
      '<div class="heat-label">🔥 HEAT ' + b.heat + "/10 · " + Engine.heatTier(b.heat) + "</div>" +
      '<div class="heat-bar"><div class="heat-fill" style="width:' + heatPct + '%"></div>' +
      '<span class="heat-tick" style="left:50%"></span><span class="heat-tick" style="left:80%"></span></div></div>';
    return '<div class="wok-wrap"><div class="wok-title">🍳 COMBO POT</div>' + gauge +
      '<div class="wok"><svg viewBox="0 0 300 190" aria-label="The Combo Pot wok">' +
      '<path class="flame f1" d="M118 188 Q104 150 126 128 Q132 152 140 140 Q148 164 138 188 Z" fill="#ff7a2e"/>' +
      '<path class="flame f2" d="M150 190 Q136 142 158 116 Q166 146 176 132 Q186 162 172 190 Z" fill="#ffb340"/>' +
      '<path class="flame f3" d="M182 188 Q172 154 190 134 Q196 156 204 146 Q212 168 202 188 Z" fill="#ff7a2e"/>' +
      '<path d="M150 190 Q142 158 154 140 Q160 162 168 152 Q174 174 164 190 Z" fill="#ffe066"/>' +
      '<rect x="6" y="66" width="42" height="13" rx="6" fill="#3a3542" transform="rotate(14 27 72)"/>' +
      '<rect x="252" y="66" width="42" height="13" rx="6" fill="#3a3542" transform="rotate(-14 273 72)"/>' +
      '<path d="M38 62 Q52 148 150 152 Q248 148 262 62 Q150 92 38 62 Z" fill="#3d3650"/>' +
      '<path d="M52 84 Q72 138 150 142 Q120 128 96 104 Q70 92 52 84 Z" fill="rgba(255,255,255,.13)"/>' +
      '<ellipse cx="150" cy="62" rx="112" ry="21" fill="#17141f"/>' +
      '<ellipse cx="150" cy="60" rx="102" ry="17" fill="#4a2410"/>' +
      '<ellipse cx="150" cy="59" rx="88" ry="13" fill="#7a3a14"/>' +
      '<circle cx="112" cy="57" r="5" fill="#ffb340"/><circle cx="150" cy="63" r="4" fill="#ff8a3d"/>' +
      '<circle cx="188" cy="56" r="5" fill="#ffd27a"/><circle cx="132" cy="64" r="3" fill="#ffe6ae"/>' +
      '<g class="ing i1"><path d="M96 58 Q104 50 112 57 Q104 63 96 58Z" fill="#4fae62"/></g>' +
      '<g class="ing i2"><path d="M168 62 Q178 54 186 61 Q177 68 168 62Z" fill="#e2483d"/></g>' +
      '<g class="ing i3"><circle cx="140" cy="55" r="5" fill="#ffd27a"/><circle cx="140" cy="55" r="2.2" fill="#ff9d2e"/></g>' +
      '<circle class="bubble b1" cx="122" cy="62" r="3" fill="rgba(255,230,174,.85)"/>' +
      '<circle class="bubble b2" cx="176" cy="57" r="2.4" fill="rgba(255,230,174,.85)"/>' +
      '<circle class="bubble b3" cx="152" cy="66" r="2" fill="rgba(255,230,174,.85)"/>' +
      '<g class="ladle"><path d="M196 58 L238 14" stroke="#8a6a3a" stroke-width="7" stroke-linecap="round"/>' +
      '<ellipse cx="192" cy="61" rx="15" ry="7" fill="#c9d4e0"/><ellipse cx="192" cy="59" rx="11" ry="4.5" fill="#8d9bb5"/></g>' +
      '<path class="steam" d="M112 44 Q104 30 114 18 Q122 8 116 -4" fill="none" stroke="rgba(255,243,218,.75)" stroke-width="5" stroke-linecap="round"/>' +
      '<path class="steam s2" d="M152 42 Q144 26 156 14 Q164 4 158 -6" fill="none" stroke="rgba(255,243,218,.6)" stroke-width="5" stroke-linecap="round"/>' +
      '<path class="steam s3" d="M190 44 Q182 30 192 18 Q200 8 194 -4" fill="none" stroke="rgba(255,243,218,.75)" stroke-width="5" stroke-linecap="round"/>' +
      "</svg>" + orbs + "</div>" +
      '<div class="chain-pill">' + chain + "</div></div>";
  }

  // Calculable decision strip: exact incoming damage vs your Awning, and
  // exactly how much satisfaction the target still needs. No guessing.
  function decisionHTML(s) {
    const b = s.battle;
    let incoming = 0; const others = [];
    b.customers.filter((c) => !c.satisfied).forEach((c) => {
      const m = c.intent;
      const per = Math.max(0, m.n + c.strength -
        (c.weak > 0 ? Math.ceil((m.n + c.strength) * 0.25) : 0));
      if (m.kind === "hit") incoming += per;
      else if (m.kind === "multi") incoming += per * m.hits;
      else if (m.kind === "junk") others.push("🗑️ +" + m.n + " junk");
      else if (m.kind === "guard") others.push("🛡️ +" + m.n + " their block (halves to " +
        Math.floor(((c.block || 0) + m.n) / 2) + " before you act)");
      else if (m.kind === "buff") others.push("🍽️ +" + m.n + " hunger");
      else if (m.kind === "heal") others.push("🍰 +" + m.n + " appetite");
      if (c.trait === "viral") others.push("📱 +1 junk");
      if (c.trait === "armored") others.push("🛡️ +6 their block (halves before you act)");
      if (c.trait === "hungry") others.push("🍽️ +1 hunger");
      if (c.trait === "criticised") others.push("✒️ +6 appetite");
      const toll = Engine.tollBlock(c);
      if (toll) others.push("Gilded Toll: +" + toll + " her block after she acts (halves next turn)");
      if (c.id === "steamBaron") {
        const vent = Engine.bossVent(s);
        others.push(vent.will
          ? "Pressure Valve: Heat " + vent.cooled + " after cooling vents (-3 Heat, +8 his block, halving to " +
            Math.floor(((c.block || 0) + 8) / 2) + " before you act)!"
          : "Pressure Valve: vents at Heat " + vent.threshold + "+ after cooling (now " + vent.cooled + ")");
      }
    });
    const scald = b.heat >= 10 ? 2 : 0;
    if (scald) { incoming += scald; others.unshift("🔥 Heat 10 scalds 2"); }
    const net = Math.max(0, incoming - b.block);
    const alive = b.customers.filter((c) => !c.satisfied);
    const t = alive[b.target] || alive[0];
    return '<div class="decision">' +
      '<span class="dmg-math">⚔️ INCOMING <b>' + incoming + ' dmg</b> − 🛡️ AWNING <b>' + b.block +
      "</b> = " + (net > 0
        ? '<b class="net-hurt">❤️ −' + net + " reputation</b> if you end turn"
        : '<b class="net-safe">fully blocked ✓</b>') +
      (net >= s.hp ? ' <b class="lethal">☠️ LETHAL — you fall!</b>'
        : net > 0 ? ' <span class="hp-after">❤️ ' + s.hp + "→" + (s.hp - net) + "</span>" : "") + "</span>" +
      (t ? '<span class="serve-math">🎯 ' + esc(t.name) + ": serve <b>" + (t.hp + t.block) +
        "</b> (" + t.hp + " appetite" + (t.block ? " + " + t.block + " block" : "") +
        ")" + (t.vuln > 0 ? " before Sour" : "") + " to satisfy</span>" : "") +
      (others.length ? '<span class="other-math">' + others.join(" · ") + "</span>" : "") +
      "</div>" +
      (s.log[0] ? '<div class="log-line" aria-live="polite">' + esc(s.log[0]) + "</div>" : "");
  }

  // A relic as a physical card object with named rarity (reward + shop).
  function relicCardHTML(id, opts) {
    opts = opts || {};
    const r = RELICS[id];
    return '<div class="card relic-card rarity-' + r.rarity + '"' +
      (opts.action ? ' data-action="' + opts.action + '" role="button" tabindex="0" aria-label="' +
        esc(r.name + ". " + r.text) + '"' : "") + ">" +
      '<div class="relic-ribbon">🏆 ' + (opts.ribbon || "RELIC") + "</div>" +
      '<div class="cname2">' + esc(r.name) + "</div>" +
      '<div class="art" style="--artbg:#ffe3a8">' + CardArt.relicArt(id, r) + "</div>" +
      '<div class="kindline"><span>⭐ Stall upgrade</span></div>' +
      '<div class="rarityline rarity-' + r.rarity + '">' +
      ({ common: "● Common relic", uncommon: "◆◆ Uncommon relic", rare: "★★ Rare relic" }[r.rarity]) +
      "</div>" +
      '<div class="ctext">' + esc(r.text) + "</div></div>";
  }

  // ---------- screens ----------
  function titleHTML(s) {
    return '<div class="title-wrap">' +
      '<div class="game-title">🏮 LANTERN WOK</div>' +
      '<div class="game-sub">A roguelike deckbuilder. You run a night-market food stall: ' +
      "chain flavors in the Combo Pot, read picky customers' intents, pick your street — " +
      "and win over <b>Madame Lantern</b>, <b>the Steam Baron</b> and finally <b>The Critic</b> before your reputation runs out.</div>" +
      '<div class="counts-strip">' + COUNTS.cards + " cards (" + COUNTS.forms + " forms) · " + COUNTS.relics +
      " relics · " + COUNTS.sauces + " sauce bottles · " + COUNTS.variants + " customer variants · " + COUNTS.combos +
      " combos (chains pay +2/+4) · " + COUNTS.events + " events · " + COUNTS.weather + " weathers · " + COUNTS.acts + " acts · " + COUNTS.streets +
      " streets · " + COUNTS.bosses + " bosses (3 phases each, own mechanic) · " + COUNTS.endings + " endings · daily · endless · Ascension 0-5 · autosaves</div>" +
      '<div class="arch-strip">' + Object.keys(ARCHETYPES).map((a) =>
        '<span class="archchip big" style="background:' + ARCHETYPES[a].color + '">' +
        AI(a) + " " + a + "</span> " + ARCHETYPES[a].text).join(" &nbsp;·&nbsp; ") +
      ' &nbsp;·&nbsp; 🔥 <b>Heat/Wok Hei</b>: stoke it, spend it</div>' +
      '<div class="howto">' +
      '<div class="tip panel"><b>🔥 Stove flames = energy</b>Play dish &amp; prep cards each turn. ' +
      "Keys 1–9 play, Space ends the turn, click a customer to target them.</div>" +
      '<div class="tip panel"><b>🍳 The Combo Pot</b>Two different flavors in one turn ignite a recipe: ' +
      "🌶️+🫒 Wok Fire, 🌿+🍋 Bright Broth, 🍯+💨 Caramel Glaze…</div>" +
      '<div class="tip panel"><b>🗺️ 18 streets, 3 acts</b>Each act climbs to its own boss: Madame Lantern banks block, ' +
      "the Steam Baron vents your Heat, The Critic sharpens his pen. Grow and thin your deck between them.</div></div>" +
      '<div class="title-btns">' +
      (s.hasSave ? '<button class="bigbtn" data-action="continue">▶ Continue saved run</button>' : "") +
      '<button class="' + (s.hasSave ? "ghostbtn daily-btn" : "bigbtn") + '" data-action="start">🍜 Open the stall!</button>' +
       '<button class="ghostbtn daily-btn" data-action="daily">📅 Daily street</button>' +
      '<button class="ghostbtn" data-action="codex">📖 Recipe codex</button>' +
      '<button class="ghostbtn" data-action="ascension" title="' + esc(ASCENSIONS[s.ascension]) +
      '">⛰️ ' + esc(ASCENSIONS[s.ascension]) + "</button></div>" +
      '<div class="seedline">Seed ' + s.seed + " · " + WEATHER[s.weather].icon + " " +
      WEATHER[s.weather].name + ": " + WEATHER[s.weather].text +
      " · daily seed " + Engine.dailySeed() + " (same street for everyone today)" +
      " · beat all 3 bosses to unlock endless nights · your run autosaves</div></div>";
  }

  function mapHTML(s) {
    const open = Engine.reachable(s).map((n) => n.id);
    const icons = { battle: I("swords"), elite: I("camera"), event: I("question"), shop: I("cart"), rest: I("tea"), treasure: I("envelope"), boss: I("pen") };
    const labels = { battle: "Customers", elite: "Elite", event: "Event", shop: "Shop", rest: "Tea break", treasure: "Treasure" };
    // Three act columns in a snake: Act I climbs to Madame Lantern, the
    // path crosses into Act II and descends to the Steam Baron, then
    // crosses again and climbs Act III to The Critic. Boss-to-next-act
    // links stay short instead of slashing across a whole column.
    const pos = (n) => {
      const act = actOfRow(n.row), local = n.row % ACT_ROWS;
      const rowCount = s.map[n.row].length;
      const spread = rowCount === 1 ? [0] : rowCount === 2 ? [-7.5, 7.5] : [-10.5, 0, 10.5];
      const y = act === 1 ? 16.5 + local * 14.8 : 90.5 - local * 14.8;
      return { x: 18 + act * 32 + spread[n.col], y };
    };
    let links = "";
    s.map.flat().forEach((n) => {
      const a = pos(n);
      n.links.forEach((id) => {
        const m = s.map.flat().find((x) => x.id === id), b = pos(m);
        const live = s.at === n.id && open.includes(id);
        const vi = s.visited.indexOf(n.id);
        const walked = vi !== -1 && s.visited[vi + 1] === id;
        const mx = (a.x + b.x) * 5, my = (a.y + b.y) * 5;
        const bend = (b.x - a.x) * 1.6;
        links += '<path d="M' + a.x * 10 + " " + a.y * 10 + " Q" + (mx + bend) + " " + my +
          " " + b.x * 10 + " " + b.y * 10 + '" fill="none" vector-effect="non-scaling-stroke"' +
          (live ? ' class="live-link"' : "") + ' stroke="' +
          (live ? "#ffb340" : walked ? "#ffd27a" : "rgba(255,243,218,.6)") + '" stroke-width="' +
          (live ? 5 : walked ? 4 : 2.6) + '" stroke-dasharray="' + (walked ? "none" : "7 7") +
          '" stroke-linecap="round"/>';
      });
    });
    const nodes = s.map.flat().map((n) => {
      const p = pos(n);
      const isOpen = open.includes(n.id);
      const cls = "map-node k-" + n.kind + (n.kind === "boss" && actOfRow(n.row) === 1 ? " flip" : "") +
        (isOpen ? " open" : n.done ? " done" : " locked");
      const boss = n.kind === "boss" ? CUSTOMERS[n.bossId] : null;
      const label = boss ? boss.name : labels[n.kind];
      const bossFace = boss
        ? faceSVG({ ...boss, id: n.bossId, hp: boss.hp, maxHp: boss.hp, boss: true }, 96)
        : icons[n.kind];
      return '<div class="' + cls + '" style="left:' + p.x + "%;top:" + p.y + '%"' +
        (isOpen ? ' data-action="travel" data-node="' + n.id + '" role="button" tabindex="0" aria-label="Travel to ' + label + " on " + STREET_NAMES[n.row] + '"' : "") +
        ' title="' + label + " — " + STREET_NAMES[n.row] +
        (boss ? " · " + boss.mechanic.name + ": " + boss.mechanic.text : "") + '">' +
        (s.at === n.id ? '<div class="here">🧑‍🍳</div>' : "") +
        '<div class="disc">' + bossFace + "</div>" +
        '<div class="nlabel">' + (n.done ? "✓ " : "") + label +
        (boss ? '<span class="boss-sub">' + esc(boss.mechanic.name) + " · 3 phases</span>" : "") +
        "</div></div>";
    }).join("");
    const actBands = ACTS.map((a, i) =>
      '<div class="act-band act-' + i + '" style="left:' + (1.6 + i * 32.8) + '%">' +
      '<div class="act-label">' + a.name + "</div></div>").join("");
    const here = s.map.flat().find((n) => n.id === s.at);
    const night = s.loop ? "🌙 Endless Night " + (s.loop + 1) + " — appetites +" +
        Math.round(s.loop * 35) + "%, intents +" + s.loop * 2
      : s.daily ? "📅 Daily Street — seed " + s.seed : "🗺️ Tonight's Streets";
    const nextRow = here ? Math.min(COUNTS.streets - 1, here.row + 1) : 0;
    const act = ACTS[actOfRow(nextRow)];
    return '<div class="map-wrap"><div class="map-head">' + night +
      " — " + act.name + " · " + COUNTS.streets + " streets, " + COUNTS.bosses + " bosses</div>" +
      '<div class="map-sub">Next: street ' + (nextRow + 1) + " of " + COUNTS.streets +
      " (" + STREET_NAMES[nextRow] + ") · glowing lanterns are open. " +
      WEATHER[s.weather].icon + " " + WEATHER[s.weather].name +
      " · 📸 elites drop relic + sauce · 🍵 tea · 🛒 shops · ❓ events · 🧧 treasure</div>" +
      '<div class="map-board">' + actBands +
      '<svg class="links" viewBox="0 0 1000 1000" preserveAspectRatio="none">' + links + "</svg>" +
      nodes + "</div></div>";
  }

  function battleHTML(s) {
    const b = s.battle;
    const flames = [];
    for (let i = 0; i < Math.max(b.maxEnergy, b.energy); i++) {
      flames.push('<span class="' + (i < b.energy ? "" : "off") + '">🔥</span>');
    }
    const fan = (i, n) => {
      const mid = (n - 1) / 2, off = i - mid;
      return "transform: rotate(" + (off * 1.6) + "deg) translateY(" + Math.abs(off) * 3 + "px);z-index:" + (i + 1);
    };
    const hand = b.hand.map((id, i) => cardHTML(id, {
      action: "play", index: i, key: i < 9 ? i + 1 : i === 9 ? 0 : null,
      style: fan(i, b.hand.length), state: s,
      cls: Engine.canPlay(s, id) ? "" : "unplayable",
    })).join("");
    const sauces = (s.sauces || []).map((id, i) =>
      '<button class="sauce-btn" data-action="sauce" data-index="' + i + '" title="' +
      esc(SAUCES[id].name + " — " + sauceText(s, id) + " (free, key " + "QW"[i] + ")") + '">' +
      SAUCES[id].icon + " " + esc(SAUCES[id].name) + " [" + "QW"[i] + "]</button>").join("") +
      Array.from({ length: Math.max(0, SAUCE_SLOTS - (s.sauces || []).length) },
        () => '<div class="sauce-empty">🧴 empty sauce slot</div>').join("");
    const canMulligan = b.turn === 1 && !b.mulliganUsed && !b.playedThisTurn && b.hand.length;
    const powers = b.powers.map((id) =>
      '<span title="' + esc(cardDef(id).text) + '">' + (cardDef(id).arch ? AI(cardDef(id).arch) : I("star")) + " " + esc(cardDef(id).name) + "</span>").join("");
    // Screenshot staging may freeze one real combo moment (banner + damage
    // numbers) so the cover shot shows the climax, not an idle board.
    const freeze = s.freeze
      ? '<div class="freeze-banner">' + esc(s.freeze.banner) + "</div>" +
        s.freeze.hits.map((h) =>
          '<div class="freeze-dmg" style="left:' + h.x + "%;top:" + h.y + '%">' +
          esc(h.text) + "</div>").join("")
      : "";
    return '<div class="battle">' + freeze + '<div class="arena">' +
      '<div class="keeper" id="keeper"><div class="stall-art">' + stallSVG() + "</div>" +
      '<div class="who">You — the stall keeper</div>' +
      '<div class="sub">❤️ ' + s.hp + "/" + s.maxHp +
      (b.block ? " · 🛡️ " + b.block + " Awning" : "") +
      (b.strength ? " · 🍽️ +" + b.strength : "") + "</div>" +
      '<div class="powers">' + powers + "</div></div>" +
      wokHTML(s) +
      '<div class="customers">' + b.customers.map((c) => customerHTML(s, c)).join("") + "</div>" +
      "</div>" + decisionHTML(s) +
      '<div class="controls">' +
      '<div class="sidebox"><div class="energy"><div class="flames">' + flames.join("") + "</div>" +
      '<div class="elabel">STOVE FLAMES ' + b.energy + "/" + b.maxEnergy + "</div></div>" +
      '<div class="piles">' +
      '<div class="pile" data-action="piles" data-index="0" role="button" tabindex="0" title="View draw pile (sorted)">' + b.drawPile.length + "<small>DRAW</small></div>" +
      '<div class="pile" data-action="piles" data-index="1" role="button" tabindex="0" title="View discard pile">' + b.discard.length + "<small>DISCARD</small></div>" +
      '<div class="pile" data-action="piles" data-index="2" role="button" tabindex="0" title="View used / exhausted cards">' + b.exhausted.length + "<small>USED</small></div></div>" +
      '<div class="sauces">' + sauces + "</div></div>" +
      '<div class="hand' + (b.hand.length > 5 ? " hand-many" : "") + '">' +
      (hand || '<div class="turnline">No cards in hand — end the turn.</div>') + "</div>" +
      '<div class="endturn"><div class="turnline">Turn ' + b.turn + " · " + STREET_NAMES[b.row] + "</div>" +
      '<button class="bigbtn' + (endConsequence(s).includes("LETHAL") ? " danger-btn" : "") +
      '" data-action="endturn">End turn ⏭️</button>' +
      '<div class="turnline end-consequence">' + endConsequence(s) + "</div>" +
      (canMulligan ? '<button class="ghostbtn mulligan-btn" data-action="mulligan" title="Once per fight, before playing a card">🎲 Redraw hand [R]</button>' : "") +
      '<div class="turnline" style="font-size:12px;opacity:.85">Space = end turn · Q/W = sauce<br>Click customer = target</div></div>' +
      "</div>" +
      '<div class="counts-footer">' + COUNTS.cards + " cards · " + COUNTS.forms + " forms · " +
      COUNTS.relics + " relics · " + COUNTS.sauces + " sauces · " + COUNTS.variants + " variants · " + COUNTS.combos + " combos · " +
      COUNTS.events + " events · " + COUNTS.acts + " acts · " + COUNTS.bosses + " bosses · " + COUNTS.endings + " endings · seed " +
      s.seed + " · A" + s.ascension + "</div></div>";
  }
  function endConsequence(s) {
    const b = s.battle; let incoming = 0;
    b.customers.filter((c) => !c.satisfied).forEach((c) => {
      const m = c.intent;
      const per = Math.max(0, m.n + c.strength - (c.weak > 0 ? Math.ceil((m.n + c.strength) * 0.25) : 0));
      if (m.kind === "hit") incoming += per;
      if (m.kind === "multi") incoming += per * m.hits;
    });
    if (b.heat >= 10) incoming += 2;
    const net = Math.max(0, incoming - b.block);
    // Exact Heat next turn: weather cooling, then Second Stove-style powers
    // stoke it again (Bamboo Bellows adds +1 to each such gain).
    let heatNext = Math.max(0, b.heat - Engine.coolAmount(s));
    const vent = Engine.bossVent(s);
    if (vent && vent.will) heatNext = Math.max(0, heatNext - 3); // Pressure Valve
    b.powers.forEach((p) => {
      const f = cardDef(p).fx;
      if (f.heatPerTurn) heatNext = Math.min(10,
        heatNext + f.heatPerTurn + (s.relics.includes("bellows") ? 1 : 0));
    });
    const retained = b.hand.filter((id) => cardDef(id).fx.retain).length +
      (s.relics.includes("takeoutBox") && b.hand.some((id) => !cardDef(id).fx.retain) ? 1 : 0);
    return net >= s.hp ? "☠️ Ending turn is LETHAL (" + net + " dmg)"
      : "End turn: take " + net + (vent && vent.will ? " · VENTED" : "") + " · Heat " + b.heat + "→" + heatNext +
        " · draw 5" + (retained ? " · keep " + retained : "");
  }

  function rewardHTML(s) {
    const r = s.reward;
    return '<div class="center-wrap reward-wrap"><div class="center-title">' +
      (r.boss ? "🏆 " + esc(r.bossName) + " IS DELIGHTED! +" : "🎉 Service complete! +") +
      r.gold + ' 🪙</div>' +
      '<div class="center-sub">' +
      (r.boss ? "The act is cleared" + (r.healed ? " — you catch your breath and heal " + r.healed + " reputation" : "") +
        ". Next: <b>" + esc(r.nextAct) + "</b>."
        : "The queue applauds.") +
      (r.relic ? (r.boss ? " The boss leaves a relic for your stall — and" : " The elite drops a relic for your stall — and") : "") +
      " choose <b>1 of 3 recipe cards</b>" + (r.elite || r.boss ? " (upgraded + forms!)" : "") + " for your deck, reroll once for 15 gold, or skip to stay lean." +
      (r.sauce ? "<br>🧴 Sauce drop: <b>" + esc(SAUCES[r.sauce].name) + "</b> — " + esc(sauceText(s, r.sauce)) +
        ((s.sauces || []).length >= SAUCE_SLOTS ? " (slots full: sells for 20 gold)" : "") : "") + "</div>" +
      '<div class="reward-row">' +
      (r.relic ? '<div class="reward-col"><div class="reward-lab">🏆 RELIC EARNED</div>' +
        relicCardHTML(r.relic, { ribbon: r.boss ? "BOSS DROP" : "ELITE DROP" }) + "</div>" +
        '<div class="reward-plus">+</div>' : "") +
      '<div class="reward-col"><div class="reward-lab">🃏 CHOOSE 1 RECIPE</div>' +
      '<div class="cardrow">' + r.choices.map((id, i) =>
        cardHTML(id, { action: "reward", index: i, state: s })).join("") + "</div></div></div>" +
      '<div class="reward-btns"><button class="ghostbtn" data-action="rerollreward" ' +
      (r.rerolls && s.gold >= 15 ? "" : "disabled") + ">🎲 Reroll recipes (15 🪙, " +
      r.rerolls + ' left)</button>' +
      '<button class="ghostbtn" data-action="skipreward">Skip — keep the deck lean</button></div></div>';
  }

  function eventHTML(s) {
    const e = s.event;
    if (e.resolved !== null && e.resolved !== undefined) {
      return '<div class="center-wrap"><div class="event-art">' + CardArt.eventArt(e) + "</div>" +
        '<div class="center-title">' + esc(e.title) + "</div>" +
        '<div class="center-sub">' + esc(e.choices[e.resolved].note || "") + "</div>" +
        '<button class="bigbtn" data-action="tomap">Back to the streets 🗺️</button></div>';
    }
    return '<div class="center-wrap"><div class="event-art">' + CardArt.eventArt(e) + "</div>" +
      '<div class="center-title">' + esc(e.title) + "</div>" +
      '<div class="center-sub">' + esc(e.art) + "</div>" +
      '<div class="choice-list">' + e.choices.map((ch, i) => {
        const afford = !ch.fx.gold || ch.fx.gold >= 0 || s.gold >= -ch.fx.gold;
        const useful = (!ch.fx.remove || Engine.canRemove(s)) &&
          (!ch.fx.upgrade || Engine.canUpgrade(s));
        const ok = afford && useful;
        return '<button class="choice" data-action="event" data-index="' + i + '"' +
          (ok ? "" : " disabled") + ">" + esc(ch.label) +
          (ok ? "" : "<small>" + (!afford ? "Not enough gold" : "Nothing to thin or upgrade") + "</small>") + "</button>";
      }).join("") + "</div></div>";
  }

  function shopHTML(s) {
    const shop = s.shop;
    const cards = shop.cards.map((item, i) =>
      '<div class="' + (item.sold ? "sold" : "") + '">' +
      cardHTML(item.id, { action: item.sold ? null : "buycard", index: i, state: s,
        cls: s.gold < item.price ? "unplayable" : "" }) +
      '<div class="price-tag">' + (item.sold ? "SOLD" : "🪙 " + item.price) + "</div></div>").join("");
    const relic = shop.relic
      ? '<div class="' + (shop.relicSold ? "sold" : "") + '">' +
        relicCardHTML(shop.relic, { action: shop.relicSold ? null : "buyrelic", ribbon: "RELIC FOR SALE" }) +
        '<div class="price-tag">' + (shop.relicSold ? "SOLD" : "🪙 " + shop.relicPrice) + "</div></div>"
      : "";
    return '<div class="center-wrap"><div class="center-title">🛒 Wholesale Row</div>' +
      '<div class="center-sub">“Best prices on the street, chef.” You have <b>🪙 ' + s.gold + "</b>. " +
      "Click a card to buy it into your deck.</div>" +
      '<div class="shop-grid">' + cards + relic + "</div>" +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">' +
      (shop.sauce ? '<button class="choice" data-action="buysauce" ' +
        (shop.sauceSold || s.gold < shop.saucePrice || (s.sauces || []).length >= SAUCE_SLOTS ? "disabled" : "") +
        ">" + SAUCES[shop.sauce].icon + " " + esc(SAUCES[shop.sauce].name) + " — " +
        esc(sauceText(s, shop.sauce)) + " (🪙 " + shop.saucePrice + ")" +
        (shop.sauceSold ? "<small>SOLD</small>"
          : (s.sauces || []).length >= SAUCE_SLOTS ? "<small>Sauce slots full (2/2)</small>" : "") + "</button>" : "") +
      '<button class="choice" data-action="buyremove" ' + (shop.removed || s.gold < shop.removePrice || !Engine.canRemove(s) ? "disabled" : "") +
      ">✂️ Thin the deck — choose a card to remove (🪙 " + shop.removePrice + ")</button>" +
      '<button class="choice" data-action="buyupgrade" ' + (shop.upgraded || s.gold < shop.upgradePrice || !Engine.canUpgrade(s) ? "disabled" : "") +
      ">⬆️ Upgrade a card you choose +/++ (🪙 " + shop.upgradePrice + ")</button>" +
      '<button class="bigbtn" data-action="tomap">Leave shop 🗺️</button></div></div>';
  }

  function restHTML(s) {
    return '<div class="center-wrap"><div class="event-art">' +
      CardArt.eventArt({ id: "rest", title: "Tea Break" }) + "</div>" +
      '<div class="center-title">Tea Break</div>' +
      '<div class="center-sub">A quiet stool, a pot of jasmine tea, steam curling into the lantern light. ' +
      "Reputation " + s.hp + "/" + s.maxHp + ".</div>" +
      '<div class="choice-list">' +
      '<button class="choice" data-action="rest" data-index="0">🍵 Rest — heal ' +
      (s.relics.includes("porcelainSpoon") ? 26 : 18) + " reputation</button>" +
      '<button class="choice" data-action="rest" data-index="1" ' + (Engine.canRemove(s) ? "" : "disabled") +
      '>✂️ Sharpen the menu — choose a card to remove (thin the deck)</button>' +
      '<button class="choice" data-action="rest" data-index="2">📖 Study recipes — gain a random card</button>' +
      '<button class="choice" data-action="rest" data-index="3" ' + (Engine.canUpgrade(s) ? "" : "disabled") +
      '>⬆️ Sharpen a recipe — choose a card to upgrade (+/++)</button>' +
      "</div></div>";
  }

  function endHTML(s) {
    const stars = s.won ? (s.hp >= 40 ? "⭐⭐⭐" : s.hp > 8 ? "⭐⭐" : "⭐") : "🌑";
    const face = (id, size, happy) => faceSVG({
      ...CUSTOMERS[id], hp: happy ? 1 : CUSTOMERS[id].hp, maxHp: CUSTOMERS[id].hp,
      boss: !!CUSTOMERS[id].boss, satisfied: !!happy,
    }, size);
    const cast = s.won
      ? '<div class="end-cast"><div class="cast-face side">' + face("lanternMadame", 146, true) +
        '<div class="cast-name">💛 MADAME LANTERN</div></div>' +
        '<div class="cast-face side">' + face("steamBaron", 146, true) +
        '<div class="cast-name">💛 THE STEAM BARON</div></div>' +
        '<div class="cast-stall">' + stallSVG() +
        '<div class="cast-name">🏆 LEGENDARY STALL</div></div>' +
        '<div class="cast-face side">' + face("critic", 170, true) +
        '<div class="cast-name">💛 THE CRITIC</div></div>' +
        '</div>'
      : '<div class="end-cast"><div class="cast-stall dark">' + stallSVG() +
        '<div class="cast-name">🌑 SHUTTERS DOWN</div></div>' +
        '<div class="cast-face side">' + face("critic", 170, false) +
        '<div class="cast-name">✒️ THE CRITIC</div></div></div>';
    const confetti = s.won ? '<div class="confetti" aria-hidden="true">' +
      Array.from({ length: 22 }, (_, i) =>
        '<span style="left:' + ((i * 47) % 96) + "%;animation-delay:" +
        ((i % 7) * 0.45) + "s;animation-duration:" + (3.4 + (i % 5) * 0.7) +
        's">' + [I("heart"), I("sparkle"), I("lantern"), I("star")][i % 4] + "</span>").join("") + "</div>" : "";
    return '<div class="center-wrap end-wrap">' + confetti +
      '<div class="stars">' + stars + "</div>" + cast +
      '<div class="center-title">' + (s.won ? "THE CRITIC IS DELIGHTED!" : "THE STALL GOES DARK…") + "</div>" +
      '<div class="ending-line">🏁 Ending: <b>' + esc(s.ending ? s.ending.name : "") + "</b> — " + esc(s.ending ? s.ending.text : "") + "</div>" +
      '<div class="center-sub">' + (s.won
        ? "“A lantern-lit masterpiece.” Tomorrow the queue will bend around the block. Your stall is a legend of the night market."
        : "The lanterns dim and the shutters come down. But every great stall keeper reopens tomorrow night.") + "</div>" +
      '<div class="end-stats">' +
      '<div class="stat-card panel"><div class="num">' + s.score + '</div><div class="lab">Score</div></div>' +
      '<div class="stat-card panel"><div class="num">' + s.fightsWon + '</div><div class="lab">Services won</div></div>' +
      '<div class="stat-card panel"><div class="num">' + s.combosFired + '</div><div class="lab">Combos fired</div></div>' +
      '<div class="stat-card panel"><div class="num">' + s.deck.length + '</div><div class="lab">Deck size</div></div>' +
      '<div class="stat-card panel"><div class="num">🪙 ' + s.gold + '</div><div class="lab">Gold left</div></div>' +
      "</div>" +
      '<div class="title-btns">' +
      (s.won ? '<button class="bigbtn" data-action="endless">🌙 Endless night ' +
        (s.loop + 2) + " — hungrier streets</button>" : "") +
      '<button class="' + (s.won ? "ghostbtn daily-btn" : "bigbtn") +
      '" data-action="restart">🏮 Open again tomorrow night</button></div>' +
      '<div class="seedline">Seed ' + s.seed + (s.daily ? " (daily)" : "") + " · " +
      s.cardsPlayed + " cards played · " + s.turnCount + " turns · night " +
      (s.loop + 1) + " · " + COUNTS.cards + " cards (" + COUNTS.forms + " forms) · " + COUNTS.relics +
      " relics · " + COUNTS.variants + " variants · " + COUNTS.combos +
      " combos · " + COUNTS.streets + " streets</div></div>";
  }

  const SCREENS = { title: titleHTML, map: mapHTML, battle: battleHTML, reward: rewardHTML,
                    event: eventHTML, shop: shopHTML, rest: restHTML, end: endHTML };

  function render(s) {
    $("#topbar").innerHTML = iconize(topbarHTML(s));
    $("#screen").innerHTML = iconize(SCREENS[s.screen](s));
  }

  function deckOverlay(s) {
    const counts = {};
    s.deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    const cards = Object.keys(counts).sort().map((id) =>
      '<div>' + cardHTML(id) + '<div class="price-tag">× ' + counts[id] + "</div></div>").join("");
    const archCount = {}, tagCount = {};
    s.deck.forEach((id) => {
      const c = cardDef(id);
      if (c.arch) archCount[c.arch] = (archCount[c.arch] || 0) + 1;
      if (c.tag) tagCount[c.tag] = (tagCount[c.tag] || 0) + 1;
    });
    const summary = Object.keys(ARCHETYPES).map((a) =>
      AI(a) + " " + a + " ×" + (archCount[a] || 0)).join(" · ") +
      " &nbsp;|&nbsp; " + Object.keys(TAGS).map((t) =>
      FI(t) + " ×" + (tagCount[t] || 0)).join(" ");
    const sauceLine = (s.sauces && s.sauces.length)
      ? " &nbsp;|&nbsp; 🧴 " + s.sauces.map((id) => esc(SAUCES[id].name)).join(", ")
      : " &nbsp;|&nbsp; 🧴 no sauce bottles";
    return iconize('<div class="overlay-box panel"><h2>🃏 Your recipe deck (' + s.deck.length + " cards)</h2>" +
      '<div class="deck-summary">' + summary + sauceLine + " &nbsp;|&nbsp; " +
      WEATHER[s.weather].icon + " " + WEATHER[s.weather].name + "</div>" +
      '<div class="deck-grid">' + cards + "</div>" +
      '<div style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="closeoverlay">Close</button></div></div>');
  }

  // Card picker for chosen removal / upgrade. Every copy is its own
  // button (deck index), ineligible cards are shown greyed with no action.
  function pickOverlay(s, mode, mandatory) {
    const cards = s.deck.map((id, i) => {
      const c = cardDef(id);
      const ok = mode === "remove" ? Engine.canRemove(s)
        : c.kind !== "junk" && !id.endsWith("++");
      return "<div>" + cardHTML(id, ok
        ? { action: "pickcard", index: i, state: s }
        : { state: s, cls: "unplayable" }) + "</div>";
    }).join("");
    return iconize('<div class="overlay-box panel"><h2>' +
      (mode === "remove" ? "✂️ Choose a card to remove" : "⬆️ Choose a card to upgrade") +
      '</h2><div class="deck-summary">' +
      (mode === "remove"
        ? "Thinning is permanent for this run. Deck: " + s.deck.length + " cards (floor 5)."
        : "The chosen card becomes its next form (+ then ++), with real scaled numbers.") +
      '</div><div class="deck-grid pick-grid">' + cards + "</div>" +
      (mandatory ? '<div class="deck-summary" style="text-align:center;margin-top:14px">Pick one to continue.</div>'
        : '<div style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="cancelpick">Cancel</button></div>') +
      "</div>");
  }

  function pilesOverlay(s, which) {
    const b = s.battle;
    const piles = [["Draw pile (sorted — order hidden)", b.drawPile],
      ["Discard pile", b.discard], ["Used / exhausted", b.exhausted]];
    const [title, pile] = piles[which] || piles[0];
    const counts = {};
    pile.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    const cards = Object.keys(counts).sort().map((id) =>
      "<div>" + cardHTML(id) + '<div class="price-tag">× ' + counts[id] + "</div></div>").join("");
    return iconize('<div class="overlay-box panel"><h2>🃏 ' + title + " (" + pile.length +
      ')</h2><div class="deck-grid">' +
      (cards || '<div class="deck-summary">Empty.</div>') + "</div>" +
      '<div style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="closeoverlay">Close</button></div></div>');
  }


  // Recipe codex: every card in the game, grouped by archetype, with the
  // base/+/++ form math spelled out. This is the collection proof screen.
  function codexOverlay() {
    const groups = ["SEAR", "BROTH", "BANQUET", null];
    const sections = groups.map((arch) => {
      const ids = Object.keys(CARDS).filter((id) => (archetypeOf(id) || null) === arch);
      if (!ids.length) return "";
      const label = arch ? AI(arch) + " " + arch + " — " + ARCHETYPES[arch].text
        : "Stall basics & junk";
      const tiles = ids.map((id) => {
        const c = cardDef(id);
        return '<div class="codex-tile rarity-' + c.rarity + '" style="background:linear-gradient(180deg,' + (c.tag ? TAGS[c.tag].color + '33' : '#fff6df') + ',#fff6df)" title="' +
          esc(c.name + " — " + c.text) + '"><div class="codex-cost">' +
          (c.cost > 9 ? "✕" : c.cost) + '</div><div class="codex-art">' +
          CardArt.cardArt(c) + '</div><div class="codex-name">' + esc(c.name) +
          '</div><div class="codex-meta">' + (c.tag ? FI(c.tag) + " " + TAGS[c.tag].name : c.kind) +
          " · " + c.rarity + "</div></div>";
      }).join("");
      return '<div class="codex-head">' + label + " (" + ids.length + ')</div>' +
        '<div class="codex-grid">' + tiles + "</div>";
    }).join("");
    const formProof = ["wokHei", "wokHei+", "wokHei++"].map((id) => {
      const c = cardDef(id);
      return '<span class="codex-form-chip"><b>' + esc(c.name) + "</b> Deal " + c.fx.dmg + " +" + c.fx.heatDmg + "/Heat · combo +" + c.fx.comboBonus + "</span>";
    }).join('<span class="codex-arrow">→</span>');
    return iconize('<div class="overlay-box panel codex-box"><h2>📖 Recipe Codex — ' +
      COUNTS.cards + " cards · " + COUNTS.forms + " obtainable forms</h2>" +
      '<div class="deck-summary">Chain sauces in the Combo Pot, stoke Heat to Wok Fire, ' +
      "serve Appetite before Reputation falls. Every playable recipe upgrades twice: " +
      COUNTS.recipes + " recipes × base/+/++ + " + COUNTS.junk + " junk = " + COUNTS.forms +
      " forms · " + COUNTS.relics + " relics · " + COUNTS.combos + " combos · " +
      COUNTS.events + " events · " + COUNTS.acts + " acts · " + COUNTS.bosses +
      " bosses · " + COUNTS.endings + " endings</div>" + sections +
       '<div class="codex-forms"><span class="codex-forms-label">One recipe, three real forms:</span>' + formProof + "</div>" +
      '<div style="text-align:center;margin-top:12px"><button class="bigbtn" data-action="closeoverlay">Back to the stall</button></div></div>');
  }

  function helpOverlay() {
    return iconize('<div class="overlay-box panel"><h2>🏮 How to play Lantern Wok</h2><div class="help-body">' +
      "<p><b>Goal:</b> cross " + COUNTS.streets + " streets in " + COUNTS.acts + " acts and satisfy all " + COUNTS.bosses + " bosses — <b>Madame Lantern</b> (banks block from phase 2: burst or Sour her), <b>the Steam Baron</b> (end your turn too hot and he vents your Heat into block: spend Heat first) and <b>The Critic</b> (his intents sharpen each phase). Clearing an act boss heals 20% and drops a relic. " +
      "If your ❤️ reputation hits 0, the stall closes.</p>" +
      "<p><b>Battle:</b> each turn you have 🔥 stove flames (energy) and draw 5 cards. " +
      "Dishes deal satisfaction to a customer's 🍽️ appetite; prep cards give 🛡️ Awning (block). " +
      "The pill above each customer is their <b>next intent</b> — plan around it! Click a customer to target them.</p>" +
      "<p><b>Combo Pot:</b> flavors played this turn collect in the pot. A pairing flavor ignites one of " +
      COUNTS.combos + " recipes: " +
      "🌶️ Chili + 🫒 Oil = <b>Wok Fire</b> (8 to all), 🌿 Herb + 🍋 Sour = <b>Bright Broth</b> (heal + draw), " +
      "🍯 Sweet + 💨 Smoke = <b>Caramel Glaze</b> (block + flame), 🌶️+🍯 <b>Sweet Heat</b>, 🫒+💨 <b>Char &amp; Sizzle</b>, " +
      "🌿+🍯 <b>Garden Dessert</b>, 🌶️+💨 <b>Smoked Chili</b> (Full to all), 🫒+🌿 <b>Herb Oil</b>, " +
      "🍋+🍯 <b>Sweet &amp; Sour</b>, 🌿+💨 <b>Tea-Smoked</b> (Sour to all). " +
      "Each pair fires once per turn; leftover flavors stay in the pot. " +
      "<b>Chains:</b> a second recipe in the same turn pays +2 (damage/heal/Awning/gold), " +
      "a third +4 — sequence flavors to chain.</p>" +
      "<p><b>Sauce bottles:</b> " + COUNTS.sauces + " one-shot consumables, 2 slots, free in battle (Q/W). " +
      "Elites always drop one, other fights 25%, shops and events stock them. " +
      "<b>Weather:</b> " + COUNTS.weather + " nights bend the run — clear holds Heat (cools 1), " +
      "breeze draws +1 on turn 1, drizzle starts fights with +4 Awning but cools Heat 3, " +
      "festival pays +20% fight gold. <b>Redraw:</b> once per fight, before playing a card, " +
      "redraw your opening hand (R). Removal and upgrades are <b>your choice</b> of card. " +
      "Your run <b>autosaves</b> — Continue on the title screen resumes it exactly.</p>" +
      "<p><b>Heat / Wok Hei:</b> SEAR cards stoke the 🔥 Heat gauge (0-10); at 5+ dishes deal +2, " +
      "8+ deal +4. Payoff cards (Wok Hei Breath, Volcano Noodles) spend half your Heat for bonus " +
      "damage — the card shows the exact before→after. Heat cools 2 per turn (weather bends this); at 10 it scalds you. " +
      "Archetypes: 🔥 SEAR (Heat), 🍲 BROTH (heal/block/control), 👑 BANQUET (feasts/gold).</p>" +
      "<p><b>Content:</b> " + COUNTS.cards + " cards (" + COUNTS.forms + " forms with +/++ upgrades), " +
      COUNTS.relics + " relics, " + COUNTS.sauces + " sauce bottles, " + COUNTS.variants + " customer variants (" + COUNTS.traits +
      " elite traits), " + COUNTS.events + " events, " + COUNTS.acts + " acts, " + COUNTS.bosses + " bosses, " + COUNTS.endings +
      " endings, Ascension 0-5. <b>Daily street</b> uses today's date as the seed — the same map for everyone. " +
      "Beat all three bosses and <b>endless nights</b> reopen the market hungrier: +35% appetite and " +
      "+2 intent damage per loop, same deck and relics.</p>" +
      "<p><b>Statuses:</b> 🍋 Sour = takes +50% satisfaction, 😮‍💨 Full = deals 25% less, 🍽️⬆ = hungrier (hits harder). " +
      "Junk cards clog your hand — thin them at tea breaks and shops.</p>" +
      "<p><b>Map:</b> three act columns, each climbing to its boss. Choose glowing streets. 📸 Elites drop stall upgrades, 🛒 shops sell cards, " +
      "🍵 tea breaks heal or thin your deck, ❓ events are a gamble. After each fight, pick 1 of 3 recipe cards — or skip.</p>" +
      "<p><b>Exact numbers:</b> every dish card previews the exact satisfaction it will deal " +
      "right now (Heat, strength, Sour and combo bonus included), intent pills show this turn " +
      "and the next, and the strip under the arena does incoming − Awning for you.</p>" +
      "<p><b>Keys:</b> 1–9/0 play a card, Q/W use a sauce, R redraws the opening hand, " +
      "←/→ switch target, Space ends the turn, M mutes, Esc closes panels. " +
      "Click a pile to inspect it.</p></div>" +
      '<div style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="closeoverlay">Back to the stall</button></div></div>');
  }
  return { startScene: Art.startScene, render, playFx: Fx.playFx, banner: Fx.banner,
           deckOverlay, helpOverlay, cardHTML, pickOverlay, pilesOverlay, codexOverlay };
})();
