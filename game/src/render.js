// render.js — all drawing for Lantern Wok: the animated lantern-street
// backdrop (canvas), customer portraits (inline SVG), and every screen's
// HTML. One job: presentation. It reads state, emits data-action hooks for
// main.js, and plays the fx queue the engine produced.
"use strict";

const Render = (() => {
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- animated night-market backdrop ----------
  const lanterns = [], steam = [], stars = [];
  let sceneStarted = false;
  function startScene() {
    if (sceneStarted) return; sceneStarted = true;
    const cv = $("#scene"), ctx = cv.getContext("2d");
    for (let i = 0; i < 90; i++) stars.push({ x: Math.random(), y: Math.random() * 0.45, r: Math.random() * 1.6 + 0.4, p: Math.random() * 6.28 });
    for (let row = 0; row < 3; row++) {
      const n = 9 - row * 2;
      for (let i = 0; i < n; i++) lanterns.push({
        x: (i + 0.5) / n + (row % 2) * 0.03, y: 0.07 + row * 0.085, row,
        hue: [18, 38, 350, 45][(i + row) % 4], p: Math.random() * 6.28,
        size: 15 - row * 3.5,
      });
    }
    for (let i = 0; i < 26; i++) steam.push({ x: Math.random(), y: Math.random(), r: 14 + Math.random() * 30, v: 0.00016 + Math.random() * 0.0003, p: Math.random() * 6.28 });
    function resize() { cv.width = innerWidth; cv.height = innerHeight; }
    addEventListener("resize", resize); resize();
    function frame(t) {
      const W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      // moon
      const mg = ctx.createRadialGradient(W * 0.86, H * 0.13, 8, W * 0.86, H * 0.13, 90);
      mg.addColorStop(0, "rgba(255,244,205,.95)"); mg.addColorStop(0.32, "rgba(255,230,170,.55)");
      mg.addColorStop(1, "rgba(255,230,170,0)");
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(W * 0.86, H * 0.13, 90, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(W * 0.86, H * 0.13, 27, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(230,205,150,.5)";
      ctx.beginPath(); ctx.arc(W * 0.86 - 9, H * 0.13 - 5, 5, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(W * 0.86 + 8, H * 0.13 + 9, 4, 0, 6.29); ctx.fill();
      // stars
      stars.forEach((s) => {
        ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t / 900 + s.p));
        ctx.fillStyle = "#ffeec4"; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 6.29); ctx.fill();
      });
      ctx.globalAlpha = 1;
      // distant rooftops + stall silhouettes (two depth layers)
      drawSkyline(ctx, W, H, 0.60, "rgba(28,26,62,.85)", 46, 7);
      drawSkyline(ctx, W, H, 0.72, "rgba(18,15,42,.94)", 64, 5);
      // glowing stall windows
      for (let i = 0; i < 14; i++) {
        const x = ((i * 173) % 100) / 100 * W, y = H * (0.66 + ((i * 37) % 10) / 90);
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t / 700 + i * 2.1);
        ctx.fillStyle = "#ffb340"; ctx.fillRect(x, y, 16, 11);
      }
      ctx.globalAlpha = 1;
      // street floor with warm pool of light
      const floor = ctx.createLinearGradient(0, H * 0.8, 0, H);
      floor.addColorStop(0, "rgba(46,26,52,.0)"); floor.addColorStop(1, "rgba(24,12,30,.92)");
      ctx.fillStyle = floor; ctx.fillRect(0, H * 0.8, W, H * 0.2);
      const pool = ctx.createRadialGradient(W / 2, H * 0.94, 40, W / 2, H * 0.94, W * 0.52);
      pool.addColorStop(0, "rgba(255,160,60,.20)"); pool.addColorStop(1, "rgba(255,160,60,0)");
      ctx.fillStyle = pool; ctx.fillRect(0, H * 0.6, W, H * 0.4);
      // lantern strings
      [0.07, 0.155, 0.24].forEach((yy, row) => {
        ctx.strokeStyle = "rgba(20,16,40,.75)"; ctx.lineWidth = 2; ctx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const sag = Math.sin((x / W) * Math.PI * 3 + row) * 12;
          const y = yy * H + sag + 14;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      lanterns.forEach((L) => {
        const sway = Math.sin(t / 1100 + L.p) * 5;
        const sag = Math.sin(L.x * Math.PI * 3 + L.row) * 12;
        const x = L.x * W + sway, y = L.y * H + sag + 30;
        const flicker = 0.88 + 0.12 * Math.sin(t / 160 + L.p * 3);
        const glow = ctx.createRadialGradient(x, y, 2, x, y, L.size * 3.4);
        glow.addColorStop(0, "hsla(" + L.hue + ",100%,68%," + (0.55 * flicker) + ")");
        glow.addColorStop(1, "hsla(" + L.hue + ",100%,60%,0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, L.size * 3.4, 0, 6.29); ctx.fill();
        ctx.strokeStyle = "rgba(20,16,40,.8)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x - sway, y - L.size - 13); ctx.lineTo(x, y - L.size * 0.92); ctx.stroke();
        ctx.fillStyle = "hsl(" + L.hue + ",92%," + (62 * flicker) + "%)";
        ctx.beginPath(); ctx.ellipse(x, y, L.size * 0.82, L.size, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = "hsla(" + L.hue + ",80%,32%,.55)"; ctx.lineWidth = 1.2;
        [-0.5, 0, 0.5].forEach((k) => {
          ctx.beginPath(); ctx.ellipse(x, y, Math.abs(L.size * 0.82 * (1 - Math.abs(k))) + 1.5, L.size, 0, 0, 6.29); ctx.stroke();
        });
        ctx.fillStyle = "#7a3b12"; ctx.fillRect(x - 4, y - L.size - 3, 8, 4);
        ctx.fillRect(x - 4, y + L.size - 1, 8, 4);
        ctx.strokeStyle = "#d9a441"; ctx.beginPath();
        ctx.moveTo(x, y + L.size + 3); ctx.lineTo(x + sway * 0.4, y + L.size + 14); ctx.stroke();
      });
      // drifting steam
      steam.forEach((p) => {
        p.y -= p.v; if (p.y < 0.52) { p.y = 0.97; p.x = Math.random(); }
        const x = (p.x + Math.sin(t / 2400 + p.p) * 0.012) * W, y = p.y * H;
        const g = ctx.createRadialGradient(x, y, 2, x, y, p.r);
        g.addColorStop(0, "rgba(255,240,220,.10)"); g.addColorStop(1, "rgba(255,240,220,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29); ctx.fill();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function drawSkyline(ctx, W, H, base, color, maxH, seedStep) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
    let x = 0, i = 0;
    while (x < W) {
      const w = 60 + ((i * seedStep * 37) % 70);
      const h = maxH * (0.45 + ((i * seedStep * 53) % 55) / 100);
      const y = H * base - h;
      ctx.lineTo(x, y + 14); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w, y + 14);
      ctx.lineTo(x + w, H * base + 30);
      x += w + 4; i++;
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }

  // ---------- portraits ----------
  function faceSVG(c, size) {
    const skin = ["#f6c99b", "#eebd8f", "#d99e6a", "#f2d0ac"][c.hue % 4];
    const cloth = "hsl(" + c.hue + ",52%,44%)", cloth2 = "hsl(" + c.hue + ",58%,34%)";
    const mood = c.satisfied ? "happy" : c.hp / c.maxHp < 0.35 ? "wow" : "stern";
    const brows = mood === "happy" ? "M62 78 Q72 72 82 78 M118 78 Q128 72 138 78"
      : mood === "wow" ? "M62 72 Q72 66 82 72 M118 72 Q128 66 138 72"
      : "M62 74 L82 80 M138 74 L118 80";
    const mouth = mood === "happy" ? "M82 122 Q100 140 118 122"
      : mood === "wow" ? "M92 126 Q100 118 108 126 Q100 136 92 126"
      : "M86 130 Q100 124 114 130";
    const eyes = mood === "happy"
      ? "M64 94 Q72 86 80 94 M120 94 Q128 86 136 94"
      : "";
    const hat = {
      bun: '<circle cx="100" cy="26" r="17" fill="#3a2a22"/><path d="M48 66 Q100 18 152 66 L152 52 Q100 8 48 52 Z" fill="#3a2a22"/>',
      cap: '<path d="M46 62 Q100 14 154 62 L154 70 L46 70 Z" fill="' + cloth2 + '"/><ellipse cx="158" cy="70" rx="26" ry="7" fill="' + cloth2 + '"/>',
      flat: '<path d="M44 64 Q100 22 156 64 L162 72 L38 72 Z" fill="#5a4632"/><rect x="44" y="60" width="112" height="9" rx="4" fill="#43331f"/>',
      sun: '<ellipse cx="100" cy="60" rx="76" ry="15" fill="#e8cf8f"/><path d="M62 58 Q100 16 138 58 Z" fill="#f2dd9f"/><rect x="62" y="50" width="76" height="9" fill="' + cloth + '"/>',
      top: '<rect x="66" y="2" width="68" height="58" rx="6" fill="#23202e"/><rect x="66" y="44" width="68" height="12" fill="#c9a227"/><ellipse cx="100" cy="62" rx="66" ry="11" fill="#23202e"/>',
    }[c.hat] || "";
    const glasses = c.boss || c.id === "inspector"
      ? '<g fill="none" stroke="#2b2118" stroke-width="3.4"><circle cx="72" cy="94" r="17"/><circle cx="128" cy="94" r="17"/><path d="M89 94 L111 94"/></g>' : "";
    const blush = mood === "happy"
      ? '<circle cx="58" cy="112" r="9" fill="rgba(255,120,110,.5)"/><circle cx="142" cy="112" r="9" fill="rgba(255,120,110,.5)"/>' : "";
    const hearts = c.satisfied
      ? '<text x="30" y="52" font-size="30">💛</text><text x="142" y="40" font-size="24">✨</text>' : "";
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 200 200" role="img" aria-label="' + esc(c.name) + '">' +
      '<path d="M38 200 Q44 152 100 148 Q156 152 162 200 Z" fill="' + cloth + '"/>' +
      '<path d="M82 150 L100 176 L118 150 L106 146 L100 158 L94 146 Z" fill="#fff3da"/>' +
      '<circle cx="100" cy="96" r="56" fill="' + skin + '"/>' +
      '<circle cx="44" cy="98" r="10" fill="' + skin + '"/><circle cx="156" cy="98" r="10" fill="' + skin + '"/>' +
      hat + blush +
      '<path d="' + brows + '" fill="none" stroke="#3a2a22" stroke-width="4.4" stroke-linecap="round"/>' +
      (eyes ? '<path d="' + eyes + '" fill="none" stroke="#3a2a22" stroke-width="4.4" stroke-linecap="round"/>'
        : '<circle cx="72" cy="94" r="5.4" fill="#2b2118"/><circle cx="128" cy="94" r="5.4" fill="#2b2118"/>') +
      '<path d="M100 98 Q106 110 99 114" fill="none" stroke="#c98d5a" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="' + mouth + '" fill="' + (mood === "wow" ? "#8a4a3a" : "none") + '" stroke="#8a4a3a" stroke-width="4.2" stroke-linecap="round"/>' +
      glasses + hearts + "</svg>";
  }

  function stallSVG() {
    return '<svg width="236" height="196" viewBox="0 0 236 196" role="img" aria-label="Your night-market stall">' +
      '<path d="M14 52 L222 52 L204 16 L32 16 Z" fill="#c9402f"/>' +
      '<path d="M32 16 L62 16 L56 52 L14 52 Z M92 16 L122 16 L120 52 L86 52 Z M152 16 L182 16 L188 52 L152 52 Z" fill="#fff3da"/>' +
      '<g fill="#c9402f"><circle cx="30" cy="56" r="9"/><circle cx="62" cy="56" r="9"/><circle cx="94" cy="56" r="9"/><circle cx="126" cy="56" r="9"/><circle cx="158" cy="56" r="9"/><circle cx="190" cy="56" r="9"/><circle cx="216" cy="56" r="9"/></g>' +
      '<rect x="26" y="52" width="8" height="128" fill="#6e4a26"/><rect x="202" y="52" width="8" height="128" fill="#6e4a26"/>' +
      '<circle cx="118" cy="92" r="27" fill="#f6c99b"/>' +
      '<path d="M90 84 Q118 58 146 84 L146 76 Q118 52 90 76 Z" fill="#2b2118"/>' +
      '<circle cx="118" cy="58" r="11" fill="#2b2118"/>' +
      '<path d="M102 92 Q107 87 112 92 M124 92 Q129 87 134 92" fill="none" stroke="#3a2a22" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M108 106 Q118 113 128 106" fill="none" stroke="#8a4a3a" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="96" cy="101" r="6" fill="rgba(255,120,110,.55)"/><circle cx="140" cy="101" r="6" fill="rgba(255,120,110,.55)"/>' +
      '<path d="M84 150 Q90 118 118 116 Q146 118 152 150 Z" fill="#1d7a8c"/>' +
      '<path d="M104 118 L118 134 L132 118 L124 114 L118 122 L112 114 Z" fill="#fff3da"/>' +
      '<rect x="18" y="148" width="200" height="16" rx="4" fill="#8a5a2e"/>' +
      '<rect x="26" y="164" width="184" height="26" rx="4" fill="#6e4a26"/>' +
      '<ellipse cx="118" cy="146" rx="42" ry="11" fill="#2e2a33"/><ellipse cx="118" cy="142" rx="36" ry="8" fill="#4a4454"/>' +
      '<text x="96" y="150" font-size="24">🍜</text>' +
      '<text x="38" y="146" font-size="27">🏮</text><text x="172" y="146" font-size="27">🏮</text>' +
      '<text x="56" y="146" font-size="21">🥟</text><text x="146" y="146" font-size="21">🍢</text>' +
      "</svg>";
  }

  // ---------- pieces ----------
  function cardHTML(id, opts) {
    opts = opts || {};
    const c = CARDS[id];
    const tag = c.tag ? TAGS[c.tag] : null;
    const kindLabel = { dish: "🍽️ Dish", prep: "🧺 Prep", power: "⭐ Power", junk: "🗑️ Junk" }[c.kind];
    const artBg = tag ? "hsl(" + ({ chili: 6, oil: 36, herb: 130, sour: 52, sweet: 330, smoke: 215 }[c.tag]) + ",85%,84%)" : "#ddd6c6";
    return '<div class="card rarity-' + c.rarity + " kind-" + c.kind + (opts.cls ? " " + opts.cls : "") + '"' +
      (opts.action ? ' data-action="' + opts.action + '"' : "") +
      (opts.index !== undefined ? ' data-index="' + opts.index + '"' : "") +
      (opts.style ? ' style="' + opts.style + '"' : "") +
      ' title="' + esc(c.name) + '">' +
      '<div class="cost">' + (c.cost > 9 ? "✕" : c.cost) + "</div>" +
      '<div class="cname2">' + esc(c.name) + "</div>" +
      '<div class="art" style="--artbg:' + artBg + '">' + c.icon + "</div>" +
      '<div class="kindline"><span>' + kindLabel + "</span>" +
      (tag ? '<span class="tagchip" style="background:' + tag.color + '">' + tag.icon + " " + tag.name + "</span>" : "") +
      "</div>" +
      '<div class="ctext">' + esc(c.text) + "</div>" +
      (opts.key ? '<div class="keyhint">[' + opts.key + "]</div>" : "") +
      "</div>";
  }

  function intentHTML(c) {
    if (c.satisfied) return '<div class="intent">💛 Delighted!</div>';
    const m = c.intent;
    const icons = { hit: "💢", multi: "💢💢", guard: "🛡️", buff: "🍽️⬆", heal: "🍰", junk: "🗑️" };
    const danger = (m.kind === "hit" && m.n + c.strength >= 11) || m.kind === "multi";
    let amount = "";
    if (m.kind === "hit") amount = (m.n + c.strength) + " dmg";
    if (m.kind === "multi") amount = (m.n + c.strength) + "×" + m.hits + " dmg";
    if (m.kind === "guard") amount = "+" + m.n + " block";
    if (m.kind === "buff") amount = "+" + m.n + " hunger";
    if (m.kind === "heal") amount = "+" + m.n + " appetite";
    if (m.kind === "junk") amount = m.n + " junk";
    return '<div class="intent' + (danger ? " danger" : "") + '" title="Next intent: ' + esc(m.label) + " — " + amount + '">' +
      icons[m.kind] + " " + amount + ' <span class="ilab">' + esc(m.label) + "</span></div>";
  }

  function customerHTML(s, c) {
    const b = s.battle;
    const targeted = !c.satisfied && b.customers.filter((x) => !x.satisfied)[b.target] === c;
    const badges = [];
    if (c.block) badges.push('<span class="badge block">🛡️ ' + c.block + "</span>");
    if (c.strength) badges.push('<span class="badge str">🍽️ +' + c.strength + "</span>");
    if (c.weak) badges.push('<span class="badge weak">😮‍💨 Full ' + c.weak + "</span>");
    if (c.vuln) badges.push('<span class="badge vuln">🍋 Sour ' + c.vuln + "</span>");
    if (c.boss) badges.push('<span class="badge">✒️ Phase ' + c.phase + "/3</span>");
    const pct = Math.max(0, Math.round((c.hp / c.maxHp) * 100));
    return '<div class="customer' + (targeted ? " targeted" : "") + (c.satisfied ? " satisfied" : "") +
      '" data-action="target" data-uid="' + c.uid + '" id="cust-' + c.uid + '">' +
      intentHTML(c) +
      '<div class="face">' + faceSVG(c, c.boss ? 190 : 166) + "</div>" +
      '<div class="reticle">🎯</div>' +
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
      '<div class="stat">🃏 Deck ' + s.deck.length + "</div>" +
      '<div class="relics">' + s.relics.map((id) =>
        '<span title="' + esc(RELICS[id].name + " — " + RELICS[id].text) + '">' + RELICS[id].icon + "</span>").join("") + "</div>" +
      '<div class="spacer"></div>' +
      '<button class="topbtn" data-action="deck">🃏 View deck</button>' +
      '<button class="topbtn" data-action="help">? How to play</button>' +
      '<button class="topbtn" data-action="mute">' + (Audio2.isMuted() ? "🔇 Sound off" : "🔊 Sound on") + "</button>";
  }

  // ---------- screens ----------
  function titleHTML(s) {
    return '<div class="title-wrap">' +
      '<div class="game-title">🏮 LANTERN WOK</div>' +
      '<div class="game-sub">A roguelike deckbuilder. You run a night-market food stall: ' +
      "chain flavors in the Combo Pot, read picky customers' intents, pick your street — " +
      "and win over <b>The Critic</b> before your reputation runs out.</div>" +
      '<div class="howto">' +
      '<div class="tip panel"><b>🔥 Stove flames = energy</b>Play dish &amp; prep cards each turn. ' +
      "Keys 1–9 play, Space ends the turn, click a customer to target them.</div>" +
      '<div class="tip panel"><b>🍳 The Combo Pot</b>Two different flavors in one turn ignite a recipe: ' +
      "🌶️+🫒 Wok Fire, 🌿+🍋 Bright Broth, 🍯+💨 Caramel Glaze…</div>" +
      '<div class="tip panel"><b>🗺️ Eight streets</b>Branching map of fights, elites, shops, tea breaks ' +
      "and events. Grow and thin your deck; the run ends won or closed.</div></div>" +
      '<button class="bigbtn" data-action="start">🍜 Open the stall!</button>' +
      '<div class="seedline">Seed ' + s.seed + " · weather tonight: " + s.weather +
      " · a fresh street every run</div></div>";
  }

  function mapHTML(s) {
    const open = Engine.reachable(s).map((n) => n.id);
    const icons = { battle: "🍢", elite: "📸", event: "❓", shop: "🛒", rest: "🍵", treasure: "🧧", boss: "✒️" };
    const labels = { battle: "Customers", elite: "Elite", event: "Event", shop: "Shop", rest: "Tea break", treasure: "Treasure", boss: "THE CRITIC" };
    const pos = (n) => {
      const rowCount = s.map[n.row].length;
      const x = rowCount === 1 ? 50 : 31 + (n.col * 38) / (rowCount - 1);
      const y = 92 - n.row * 12;
      return { x, y };
    };
    let links = "";
    s.map.flat().forEach((n) => {
      const a = pos(n);
      n.links.forEach((id) => {
        const m = s.map.flat().find((x) => x.id === id), b = pos(m);
        const live = s.at === n.id && open.includes(id);
        const walked = n.done && m.done;
        links += '<line x1="' + a.x * 10 + '" y1="' + a.y * 10 + '" x2="' + b.x * 10 + '" y2="' + b.y * 10 + '" vector-effect="non-scaling-stroke" stroke="' +
          (live ? "#ffb340" : walked ? "#ffe6ae" : "rgba(255,243,218,.4)") + '" stroke-width="' +
          (live ? 4 : 2.4) + '" stroke-dasharray="' + (live || walked ? "none" : "5 6") + '" stroke-linecap="round"/>';
      });
    });
    const nodes = s.map.flat().map((n) => {
      const p = pos(n);
      const isOpen = open.includes(n.id);
      const cls = "map-node k-" + n.kind + (isOpen ? " open" : n.done ? " done" : " locked");
      return '<div class="' + cls + '" style="left:' + p.x + "%;top:" + p.y + '%"' +
        (isOpen ? ' data-action="travel" data-node="' + n.id + '"' : "") +
        ' title="' + labels[n.kind] + " — " + STREET_NAMES[n.row] + '">' +
        (s.at === n.id ? '<div class="here">🧑‍🍳</div>' : "") +
        '<div class="disc">' + icons[n.kind] + "</div>" +
        '<div class="nlabel">' + (n.done ? "✓ " : "") + labels[n.kind] + "</div></div>";
    }).join("");
    const streetLabels = STREET_NAMES.map((name, row) =>
      '<div class="street-label" style="top:' + (92 - row * 12) + '%">' + name + "</div>").join("");
    return '<div class="map-wrap"><div class="map-head">🗺️ Tonight\'s Streets</div>' +
      '<div class="map-sub">Choose your next street — glowing lanterns are open. ' +
      "Elites 📸 pay in stall upgrades; tea breaks 🍵 heal or thin your deck. The Critic waits at the end.</div>" +
      '<div class="map-board"><svg class="links" viewBox="0 0 1000 1000" preserveAspectRatio="none">' + links + "</svg>" +
      streetLabels + nodes + "</div></div>";
  }

  function battleHTML(s) {
    const b = s.battle;
    const flames = [];
    for (let i = 0; i < Math.max(b.maxEnergy, b.energy); i++) {
      flames.push('<span class="' + (i < b.energy ? "" : "off") + '">🔥</span>');
    }
    const potTags = b.pot.length
      ? b.pot.map((t) => '<span title="' + TAGS[t].name + '">' + TAGS[t].icon + "</span>").join(" ")
      : '<span style="opacity:.45">🍳</span>';
    const comboHint = b.combosThisTurn > 0 ? "Combo fired! Chain another pair!"
      : b.pot.length ? "Add a pairing flavor to ignite!"
      : "Play 2 flavors to ignite a combo";
    const fan = (i, n) => {
      const mid = (n - 1) / 2, off = i - mid;
      return "transform: rotate(" + (off * 3.2) + "deg) translateY(" + Math.abs(off) * 4 + "px);z-index:" + (i + 1);
    };
    const hand = b.hand.map((id, i) => cardHTML(id, {
      action: "play", index: i, key: i + 1, style: fan(i, b.hand.length),
      cls: Engine.canPlay(s, id) ? "" : "unplayable",
    })).join("");
    const powers = b.powers.map((id) =>
      '<span title="' + esc(CARDS[id].text) + '">' + CARDS[id].icon + " " + esc(CARDS[id].name) + "</span>").join("");
    return '<div class="battle"><div class="arena">' +
      '<div class="keeper" id="keeper"><div class="stall-art">' + stallSVG() + "</div>" +
      '<div class="who">You — the stall keeper</div>' +
      '<div class="sub">❤️ ' + s.hp + "/" + s.maxHp +
      (b.block ? " · 🛡️ " + b.block + " Awning" : "") +
      (b.strength ? " · 🍽️ +" + b.strength : "") + "</div>" +
      '<div class="powers">' + powers + "</div></div>" +
      '<div class="customers">' + b.customers.map((c) => customerHTML(s, c)).join("") + "</div>" +
      "</div>" +
      '<div class="controls">' +
      '<div class="sidebox"><div class="energy"><div class="flames">' + flames.join("") + "</div>" +
      '<div class="elabel">STOVE FLAMES ' + b.energy + "/" + b.maxEnergy + "</div></div>" +
      '<div class="piles"><div class="pile">' + b.drawPile.length + "<small>DRAW PILE</small></div>" +
      '<div class="pile">' + b.discard.length + "<small>DISCARD</small></div>" +
      '<div class="pile">' + b.exhausted.length + "<small>USED</small></div></div>" +
      '<div class="pot"><div class="pot-title">🍳 COMBO POT</div><div class="pot-tags">' + potTags + "</div>" +
      '<div class="pot-hint">' + comboHint + "</div></div></div>" +
      '<div class="hand">' + (hand || '<div class="turnline">No cards in hand — end the turn.</div>') + "</div>" +
      '<div class="endturn"><div class="turnline">Turn ' + b.turn + " · " + STREET_NAMES[b.row] + "</div>" +
      '<button class="bigbtn" data-action="endturn">End turn ⏭️</button>' +
      '<div class="turnline" style="font-size:12px;opacity:.85">Space = end turn<br>Click customer = target</div></div>' +
      '<div class="logbox">' + s.log.map((l) => "<div>" + esc(l) + "</div>").join("") + "</div>" +
      "</div></div>";
  }

  function rewardHTML(s) {
    const r = s.reward;
    return '<div class="center-wrap"><div class="center-title">🎉 Service complete!</div>' +
      '<div class="center-sub">The queue applauds. You earned <b>🪙 ' + r.gold + " gold</b>" +
      (r.relic ? ' and a stall upgrade: <b>' + RELICS[r.relic].icon + " " + esc(RELICS[r.relic].name) +
        "</b> (" + esc(RELICS[r.relic].text) + ")" : "") +
      ".<br>Choose a recipe card for your deck — or skip to keep it lean.</div>" +
      '<div class="cardrow">' + r.choices.map((id, i) =>
        cardHTML(id, { action: "reward", index: i })).join("") + "</div>" +
      '<button class="ghostbtn" data-action="skipreward">Skip — keep the deck lean</button></div>';
  }

  function eventHTML(s) {
    const e = s.event;
    if (e.resolved !== null && e.resolved !== undefined) {
      return '<div class="center-wrap"><div class="event-art">' + e.icon + "</div>" +
        '<div class="center-title">' + esc(e.title) + "</div>" +
        '<div class="center-sub">' + esc(e.choices[e.resolved].note || "") + "</div>" +
        '<button class="bigbtn" data-action="tomap">Back to the streets 🗺️</button></div>';
    }
    return '<div class="center-wrap"><div class="event-art">' + e.icon + "</div>" +
      '<div class="center-title">' + esc(e.title) + "</div>" +
      '<div class="center-sub">' + esc(e.art) + "</div>" +
      '<div class="choice-list">' + e.choices.map((ch, i) => {
        const afford = !ch.fx.gold || ch.fx.gold >= 0 || s.gold >= -ch.fx.gold;
        return '<button class="choice" data-action="event" data-index="' + i + '"' +
          (afford ? "" : " disabled") + ">" + esc(ch.label) +
          (afford ? "" : "<small>Not enough gold</small>") + "</button>";
      }).join("") + "</div></div>";
  }

  function shopHTML(s) {
    const shop = s.shop;
    const cards = shop.cards.map((item, i) =>
      '<div class="' + (item.sold ? "sold" : "") + '">' +
      cardHTML(item.id, { action: item.sold ? null : "buycard", index: i,
        cls: s.gold < item.price ? "unplayable" : "" }) +
      '<div class="price-tag">' + (item.sold ? "SOLD" : "🪙 " + item.price) + "</div></div>").join("");
    const relic = shop.relic
      ? '<div class="' + (shop.relicSold ? "sold" : "") + '"><div class="card rarity-rare" data-action="' +
        (shop.relicSold ? "" : "buyrelic") + '"><div class="cname2">' + esc(RELICS[shop.relic].name) + "</div>" +
        '<div class="art" style="--artbg:#ffe3a8">' + RELICS[shop.relic].icon + "</div>" +
        '<div class="kindline"><span>⭐ Stall upgrade</span></div>' +
        '<div class="ctext">' + esc(RELICS[shop.relic].text) + "</div></div>" +
        '<div class="price-tag">' + (shop.relicSold ? "SOLD" : "🪙 " + shop.relicPrice) + "</div></div>"
      : "";
    return '<div class="center-wrap"><div class="center-title">🛒 Wholesale Row</div>' +
      '<div class="center-sub">“Best prices on the street, chef.” You have <b>🪙 ' + s.gold + "</b>. " +
      "Click a card to buy it into your deck.</div>" +
      '<div class="shop-grid">' + cards + relic + "</div>" +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">' +
      '<button class="choice" data-action="buyremove" ' + (shop.removed || s.gold < shop.removePrice ? "disabled" : "") +
      ">✂️ Thin the deck — remove a weak card (🪙 " + shop.removePrice + ")</button>" +
      '<button class="bigbtn" data-action="tomap">Leave shop 🗺️</button></div></div>';
  }

  function restHTML(s) {
    return '<div class="center-wrap"><div class="event-art">🍵</div>' +
      '<div class="center-title">Tea Break</div>' +
      '<div class="center-sub">A quiet stool, a pot of jasmine tea, steam curling into the lantern light. ' +
      "Reputation " + s.hp + "/" + s.maxHp + ".</div>" +
      '<div class="choice-list">' +
      '<button class="choice" data-action="rest" data-index="0">🍵 Rest — heal 18 reputation</button>' +
      '<button class="choice" data-action="rest" data-index="1">✂️ Sharpen the menu — remove a weak card (thin the deck)</button>' +
      '<button class="choice" data-action="rest" data-index="2">📖 Study recipes — gain a random card</button>' +
      "</div></div>";
  }

  function endHTML(s) {
    const stars = s.won ? (s.hp >= 40 ? "⭐⭐⭐" : s.hp >= 20 ? "⭐⭐" : "⭐") : "🌑";
    return '<div class="center-wrap">' +
      '<div class="stars">' + stars + "</div>" +
      '<div class="center-title">' + (s.won ? "THE CRITIC IS DELIGHTED!" : "THE STALL GOES DARK…") + "</div>" +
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
      '<button class="bigbtn" data-action="restart">🏮 Open again tomorrow night</button>' +
      '<div class="seedline">Seed ' + s.seed + " · " + s.cardsPlayed + " cards played · " + s.turnCount + " turns</div></div>";
  }

  const SCREENS = { title: titleHTML, map: mapHTML, battle: battleHTML, reward: rewardHTML,
                    event: eventHTML, shop: shopHTML, rest: restHTML, end: endHTML };

  function render(s) {
    $("#topbar").innerHTML = topbarHTML(s);
    $("#screen").innerHTML = SCREENS[s.screen](s);
  }

  // ---------- fx playback ----------
  let bannerTimer = null;
  function banner(text) {
    const el = $("#banner");
    el.textContent = text;
    el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.classList.remove("show"), 1550);
  }
  function floater(where, text, cls) {
    const anchor = where === "player" ? $("#keeper") : document.getElementById("cust-" + where);
    const box = $("#floaters");
    const el = document.createElement("div");
    el.className = "floater " + (cls || "dmg");
    el.textContent = text;
    let x = innerWidth / 2, y = innerHeight * 0.4;
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      x = r.left + r.width / 2 + (Math.random() * 56 - 28);
      y = r.top + r.height * 0.34;
    }
    el.style.left = x + "px"; el.style.top = y + "px";
    box.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
  function playFx(s) {
    const events = s.fx.splice(0, s.fx.length);
    events.forEach((e, i) => {
      setTimeout(() => {
        if (e.type === "float") floater(e.where, e.text, e.cls);
        else if (e.type === "banner") banner(e.text);
        else if (e.type === "combo") { banner(e.icon + " " + e.name); Audio2.combo(); }
        else if (e.type === "shake") {
          const app = $("#app");
          app.classList.remove("shaking"); void app.offsetWidth; app.classList.add("shaking");
          Audio2.hurt();
        } else if (e.type === "hit") {
          const el = document.getElementById("cust-" + e.where);
          if (el) { el.classList.remove("hit-flash"); void el.offsetWidth; el.classList.add("hit-flash"); }
          Audio2.hit(e.power > 0.6);
        } else if (e.type === "satisfied") { Audio2.coin(); }
        else if (e.type === "turn") { /* quiet */ }
        else if (e.type === "play") { Audio2.play(); }
        else if (e.type === "enemyAct") { /* intent label already in log */ }
      }, Math.min(i * 130, 900));
    });
    return events;
  }

  function deckOverlay(s) {
    const counts = {};
    s.deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    const cards = Object.keys(counts).sort().map((id) =>
      '<div>' + cardHTML(id) + '<div class="price-tag">× ' + counts[id] + "</div></div>").join("");
    return '<div class="overlay-box panel"><h2>🃏 Your recipe deck (' + s.deck.length + " cards)</h2>" +
      '<div class="deck-grid">' + cards + "</div>" +
      '<div style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="closeoverlay">Close</button></div></div>';
  }

  function helpOverlay() {
    return '<div class="overlay-box panel"><h2>🏮 How to play Lantern Wok</h2><div class="help-body">' +
      "<p><b>Goal:</b> cross 8 streets of the night market and satisfy <b>The Critic</b>. " +
      "If your ❤️ reputation hits 0, the stall closes.</p>" +
      "<p><b>Battle:</b> each turn you have 🔥 stove flames (energy) and draw 5 cards. " +
      "Dishes deal satisfaction to a customer's 🍽️ appetite; prep cards give 🛡️ Awning (block). " +
      "The pill above each customer is their <b>next intent</b> — plan around it! Click a customer to target them.</p>" +
      "<p><b>Combo Pot:</b> flavors played this turn collect in the pot. A pairing flavor ignites a recipe: " +
      "🌶️ Chili + 🫒 Oil = <b>Wok Fire</b> (8 to all), 🌿 Herb + 🍋 Sour = <b>Bright Broth</b> (heal + draw), " +
      "🍯 Sweet + 💨 Smoke = <b>Caramel Glaze</b> (block + flame), 🌶️+🍯 <b>Sweet Heat</b>, 🫒+💨 <b>Char &amp; Sizzle</b>, " +
      "🌿+🍯 <b>Garden Dessert</b>. Each pair fires once per turn; leftover flavors stay in the pot.</p>" +
      "<p><b>Statuses:</b> 🍋 Sour = takes +50% satisfaction, 😮‍💨 Full = deals 25% less, 🍽️⬆ = hungrier (hits harder). " +
      "Junk cards clog your hand — thin them at tea breaks and shops.</p>" +
      "<p><b>Map:</b> choose glowing streets. 📸 Elites drop stall upgrades, 🛒 shops sell cards, " +
      "🍵 tea breaks heal or thin your deck, ❓ events are a gamble. After each fight, pick 1 of 3 recipe cards — or skip.</p>" +
      "<p><b>Keys:</b> 1–9 play a card, Space ends the turn, M mutes, Esc closes panels.</p></div>" +
      '<div style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="closeoverlay">Back to the stall</button></div></div>';
  }

  return { startScene, render, playFx, banner, deckOverlay, helpOverlay, cardHTML };
})();
