// art.js — drawn art for Lantern Wok: the animated lantern-street backdrop
// (canvas), hand-built SVG customer portraits, and the stall. Card, relic
// and icon art live in cardart.js; screens live in render.js.
"use strict";

const Art = (() => {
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
    // Cap DPR at 1.25: crisp enough for a backdrop, a quarter of the
    // fill-rate of full retina. Reduced-motion redraws on resize too
    // (resizing a canvas clears it; a static frame must be repainted).
    let W = innerWidth, H = innerHeight, dpr = 1;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function resize() {
      W = innerWidth; H = innerHeight;
      dpr = Math.min(1.25, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (reducedMotion) frame(0);
    }
    addEventListener("resize", resize);
    function frame(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      if (!reducedMotion) requestAnimationFrame(frame);
    }
    resize();
    if (!reducedMotion) requestAnimationFrame(frame);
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
  // Hand-built SVG customers: shaded clothing, neck and collar, hair under
  // each hat, blinking eyes, mood brows/mouth, and a signature prop per
  // customer (clipboard, camera, tickets, chess pawn…) so every one of the
  // 15 reads at a glance. Idle breathing/blink live in style.css.
  function faceSVG(c, size) {
    const skin = ["#f6c99b", "#eebd8f", "#d99e6a", "#f2d0ac"][c.hue % 4];
    const skinShade = ["#e0aa76", "#d69f68", "#bd7f4c", "#ddb183"][c.hue % 4];
    const cloth = "hsl(" + c.hue + ",52%,44%)", cloth2 = "hsl(" + c.hue + ",58%,32%)";
    const clothLight = "hsl(" + c.hue + ",62%,58%)";
    const mood = c.satisfied ? "happy" : c.hp / c.maxHp < 0.35 ? "wow" : "stern";
    const brows = mood === "happy" ? "M62 78 Q72 72 82 78 M118 78 Q128 72 138 78"
      : mood === "wow" ? "M62 70 Q72 64 82 70 M118 70 Q128 64 138 70"
      : "M62 74 L82 81 M138 74 L118 81";
    const mouth = mood === "happy" ? "M80 120 Q100 142 120 120"
      : mood === "wow" ? "M91 127 Q100 118 109 127 Q100 138 91 127"
      : "M86 131 Q100 125 114 131";
    const gid = "cg" + c.hue + "-" + (c.id || "x");
    const hat = {
      bun: '<circle cx="100" cy="24" r="16" fill="#3a2a22"/><circle cx="94" cy="18" r="5" fill="#5a4436"/>' +
        '<path d="M47 68 Q100 16 153 68 L153 52 Q100 6 47 52 Z" fill="#3a2a22"/>' +
        '<path d="M52 62 Q100 24 148 62" fill="none" stroke="#5a4436" stroke-width="3"/>',
      cap: '<path d="M45 64 Q100 12 155 64 L155 72 L45 72 Z" fill="' + cloth2 + '"/>' +
        '<path d="M70 34 Q100 20 130 34" fill="none" stroke="' + clothLight + '" stroke-width="4"/>' +
        '<ellipse cx="160" cy="72" rx="27" ry="7.5" fill="' + cloth2 + '"/><circle cx="100" cy="24" r="5" fill="' + clothLight + '"/>',
      flat: '<path d="M43 66 Q100 20 157 66 L164 74 L36 74 Z" fill="#5a4632"/>' +
        '<path d="M58 52 Q100 30 142 52" fill="none" stroke="#7a6248" stroke-width="3.5"/>' +
        '<rect x="43" y="62" width="114" height="9" rx="4.5" fill="#43331f"/>',
      sun: '<ellipse cx="100" cy="62" rx="78" ry="15" fill="#e8cf8f"/>' +
        '<ellipse cx="100" cy="60" rx="78" ry="13" fill="#f2dd9f"/>' +
        '<path d="M61 60 Q100 14 139 60 Z" fill="#f2dd9f"/><rect x="61" y="50" width="78" height="10" fill="' + cloth + '"/>',
      top: '<rect x="65" y="0" width="70" height="60" rx="7" fill="#23202e"/>' +
        '<rect x="72" y="4" width="12" height="52" rx="5" fill="rgba(255,255,255,.13)"/>' +
        '<rect x="65" y="44" width="70" height="13" fill="#c9a227"/><ellipse cx="100" cy="63" rx="68" ry="11" fill="#23202e"/>',
      // Madame Lantern: a glowing paper-lantern crown with gold ribs and
      // red tassels — she quite literally wears the lane's rent.
      lantern: '<ellipse cx="100" cy="34" rx="46" ry="34" fill="#e2483d"/>' +
        '<ellipse cx="100" cy="34" rx="46" ry="34" fill="url(#' + gid + ')" opacity=".35"/>' +
        '<path d="M100 2 Q72 34 100 66 M100 2 Q128 34 100 66 M100 2 L100 66 M58 20 Q100 34 142 20 M58 48 Q100 62 142 48" fill="none" stroke="#ffd27a" stroke-width="3"/>' +
        '<ellipse cx="82" cy="22" rx="14" ry="9" fill="rgba(255,230,174,.75)"/>' +
        '<rect x="82" y="-2" width="36" height="9" rx="4" fill="#8a4d0c"/><rect x="82" y="62" width="36" height="9" rx="4" fill="#8a4d0c"/>' +
        '<path d="M66 66 L62 92 M134 66 L138 92" stroke="#c9402f" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="62" cy="96" r="5" fill="#ffd27a"/><circle cx="138" cy="96" r="5" fill="#ffd27a"/>' +
        '<path d="M47 72 Q100 40 153 72 L153 60 Q100 30 47 60 Z" fill="#3a2a22"/>',
      // The Steam Baron: a riveted boiler stovepipe with a pressure gauge
      // whose needle lives in the red.
      boiler: '<rect x="62" y="2" width="76" height="58" rx="10" fill="#3d4a5a"/>' +
        '<rect x="62" y="2" width="76" height="14" rx="7" fill="#5a6b7d"/>' +
        '<rect x="72" y="8" width="11" height="46" rx="5" fill="rgba(255,255,255,.16)"/>' +
        '<path d="M62 34 L138 34" stroke="#232e3a" stroke-width="4"/>' +
        '<g fill="#c9d4e0"><circle cx="70" cy="27" r="3"/><circle cx="86" cy="27" r="3"/><circle cx="114" cy="27" r="3"/><circle cx="130" cy="27" r="3"/></g>' +
        '<circle cx="100" cy="46" r="13" fill="#fff3da" stroke="#232e3a" stroke-width="3.5"/>' +
        '<path d="M92 52 A10 10 0 0 1 108 52" fill="none" stroke="#e2483d" stroke-width="3.5"/>' +
        '<path d="M100 46 L107 39" stroke="#b02a20" stroke-width="3.5" stroke-linecap="round"/><circle cx="100" cy="46" r="2.6" fill="#232e3a"/>' +
        '<ellipse cx="100" cy="64" rx="66" ry="10" fill="#232e3a"/>' +
        '<path class="steam" d="M78 0 Q72 -12 80 -20 M118 0 Q112 -12 120 -20" fill="none" stroke="rgba(255,243,218,.8)" stroke-width="4" stroke-linecap="round"/>',
    }[c.hat] || "";
    const glasses = c.id === "critic" || c.id === "inspector"
      ? '<g fill="rgba(255,255,255,.14)" stroke="#2b2118" stroke-width="3.4">' +
        '<circle cx="72" cy="94" r="17"/><circle cx="128" cy="94" r="17"/>' +
        '<path d="M89 94 L111 94" fill="none"/><path d="M60 84 L82 104 M116 84 L138 104" stroke="rgba(255,255,255,.5)" stroke-width="3"/></g>' : "";
    const beard = ["uncle", "chessGrandpa", "rival", "steamBaron"].includes(c.id)
      ? '<path d="M70 124 Q100 156 130 124 Q124 148 100 150 Q76 148 70 124Z" fill="' +
        (c.id === "chessGrandpa" ? "#cfc8bd" : "#4a3828") + '" opacity=".92"/>' : "";
    const blush = mood === "happy"
      ? '<ellipse cx="57" cy="112" rx="10" ry="7" fill="rgba(255,120,110,.55)"/><ellipse cx="143" cy="112" rx="10" ry="7" fill="rgba(255,120,110,.55)"/>' : "";
    const heartPath = (x, y, sc, fill) =>
      '<path transform="translate(' + x + " " + y + ") scale(" + sc + ')" d="M0 12 C-16 1 -18 -8 -11 -13 C-5 -17 0 -12 0 -8 C0 -12 5 -17 11 -13 C18 -8 16 1 0 12Z" fill="' + fill + '"/>';
    const hearts = c.satisfied
      ? '<g class="heart-float">' + heartPath(30, 52, 1.15, "#ff6b5c") + "</g>" +
        '<g class="heart-float h2">' + heartPath(158, 40, 0.9, "#ffb340") + "</g>" +
        '<g class="heart-float h3">' + heartPath(166, 94, 0.72, "#ff8ac2") + "</g>" : "";
    // Signature props: one readable object per customer.
    const props = {
      auntie: '<path d="M150 150 L182 150 L176 192 L156 192 Z" fill="#c9402f"/><path d="M158 150 Q166 134 174 150" fill="none" stroke="#8a2a20" stroke-width="4"/><circle cx="166" cy="170" r="8" fill="#ffd27a"/>',
      student: '<rect x="8" y="138" width="34" height="46" rx="9" fill="#2e7fc2"/><rect x="15" y="150" width="20" height="16" rx="4" fill="#7cc4ff"/><path d="M42 146 L70 168" stroke="#174a75" stroke-width="7"/>',
      uncle: '<path d="M148 164 L180 164 L175 188 L153 188 Z" fill="#fff3da"/><path d="M180 168 Q192 172 180 182" fill="none" stroke="#fff3da" stroke-width="5"/><path class="steam" d="M158 156 Q154 146 160 138 M170 156 Q166 146 172 138" fill="none" stroke="rgba(255,243,218,.85)" stroke-width="3.5" stroke-linecap="round"/>',
      tourist: '<rect x="140" y="146" width="46" height="34" rx="7" fill="#2b2118"/><circle cx="163" cy="163" r="11" fill="#7cc4ff"/><circle cx="163" cy="163" r="5" fill="#174a75"/><rect x="152" y="138" width="16" height="9" rx="3" fill="#2b2118"/><circle cx="178" cy="154" r="3" fill="#ffd27a"/>',
      blogger: '<rect x="152" y="118" width="30" height="52" rx="7" fill="#2b2118"/><rect x="156" y="124" width="22" height="36" rx="3" fill="#ff8ac2"/><circle cx="167" cy="166" r="3" fill="#fff3da"/><circle cx="167" cy="134" r="6" fill="#fff3da"/>',
      inspector: '<rect x="142" y="132" width="42" height="56" rx="5" fill="#e8dcc0"/><rect x="152" y="126" width="22" height="12" rx="4" fill="#8a6a3a"/><path d="M150 150 L176 150 M150 162 L176 162 M150 174 L166 174" stroke="#8a6a3a" stroke-width="4" stroke-linecap="round"/><path d="M150 186 L158 192 L174 180" fill="none" stroke="#c9402f" stroke-width="4"/>',
      rival: '<rect x="6" y="118" width="52" height="34" rx="6" fill="#fff3da"/><path d="M32 152 L32 192" stroke="#6e4a26" stroke-width="6"/><text x="14" y="143" font-size="19" font-weight="900" fill="#c9402f">-50%</text>',
      nurse: '<circle cx="100" cy="40" r="13" fill="#fff3da"/><path d="M100 32 L100 48 M92 40 L108 40" stroke="#c9402f" stroke-width="5" stroke-linecap="round"/><path d="M72 152 Q72 182 94 184 Q112 184 112 168" fill="none" stroke="#2b2118" stroke-width="5"/><circle cx="112" cy="164" r="7" fill="#c9d4e0" stroke="#2b2118" stroke-width="3"/>',
      rider: '<rect x="138" y="140" width="52" height="44" rx="8" fill="#2fa36b"/><rect x="138" y="156" width="52" height="7" fill="#14532d"/><path d="M152 140 Q164 126 176 140" fill="none" stroke="#14532d" stroke-width="5"/><circle cx="164" cy="172" r="7" fill="#fff3da"/>',
      chessGrandpa: '<circle cx="166" cy="146" r="10" fill="#fff3da"/><path d="M154 186 L178 186 L172 158 L160 158 Z" fill="#fff3da"/><rect x="150" y="184" width="32" height="8" rx="3" fill="#e8dcc0"/>',
      scalper: '<g transform="rotate(-14 162 162)"><rect x="138" y="146" width="48" height="28" rx="5" fill="#ffd27a"/><path d="M146 160 L178 160" stroke="#b8860b" stroke-width="4" stroke-dasharray="5 4"/></g><g transform="rotate(10 166 176)"><rect x="142" y="162" width="48" height="28" rx="5" fill="#ffe6ae"/><text x="150" y="182" font-size="15" font-weight="900" fill="#b02a20">VIP</text></g>',
      // Madame Lantern: rent ledger with a gold seal, abacus beads below.
      lanternMadame: '<rect x="138" y="132" width="46" height="58" rx="5" fill="#7a1f3d"/><rect x="138" y="132" width="10" height="58" fill="#5c1630"/><path d="M154 148 L176 148 M154 160 L176 160 M154 172 L168 172" stroke="#ffd27a" stroke-width="3.5" stroke-linecap="round"/><circle cx="168" cy="182" r="7" fill="#ffd27a"/><circle cx="168" cy="182" r="3.4" fill="#c9402f"/><path d="M14 168 L52 168" stroke="#8a6a3a" stroke-width="4"/><g fill="#e2483d"><circle cx="20" cy="168" r="5.5"/><circle cx="33" cy="168" r="5.5"/></g><g fill="#ffb340"><circle cx="43" cy="168" r="5.5"/><circle cx="52" cy="168" r="5.5"/></g>',
      // The Steam Baron: a red valve wheel on a pipe, steam curling off it.
      steamBaron: '<rect x="156" y="150" width="12" height="42" rx="4" fill="#3d4a5a"/><circle cx="162" cy="140" r="21" fill="none" stroke="#c9402f" stroke-width="7"/><path d="M162 119 L162 161 M141 140 L183 140 M147 125 L177 155 M177 125 L147 155" stroke="#c9402f" stroke-width="5" stroke-linecap="round"/><circle cx="162" cy="140" r="6" fill="#8a2a20"/><path class="steam" d="M146 112 Q140 100 148 90 M172 110 Q166 98 174 88" fill="none" stroke="rgba(255,243,218,.85)" stroke-width="4" stroke-linecap="round"/>',
      critic: '<rect x="140" y="138" width="44" height="54" rx="5" fill="#23202e"/><path d="M148 154 L176 154 M148 166 L176 166 M148 178 L164 178" stroke="#c9a227" stroke-width="3.5" stroke-linecap="round"/><path d="M128 128 L146 104 L154 112 L138 136 Z" fill="#c9a227"/>',
      twins: "",
    };
    const twinHead = c.id === "twins"
      ? '<g transform="translate(52 34) scale(.62)"><circle cx="100" cy="96" r="56" fill="' + skin + '"/>' +
        '<path d="M45 64 Q100 12 155 64 L155 72 L45 72 Z" fill="' + cloth2 + '"/>' +
        '<ellipse cx="160" cy="72" rx="27" ry="7.5" fill="' + cloth2 + '"/>' +
        '<circle cx="72" cy="94" r="6" fill="#2b2118"/><circle cx="128" cy="94" r="6" fill="#2b2118"/>' +
        '<path d="M82 122 Q100 138 118 122" fill="none" stroke="#8a4a3a" stroke-width="5" stroke-linecap="round"/></g>' : "";
    const eyes = mood === "happy"
      ? '<path d="M63 95 Q72 86 81 95 M119 95 Q128 86 137 95" fill="none" stroke="#3a2a22" stroke-width="4.6" stroke-linecap="round"/>'
      : '<ellipse class="eye" cx="72" cy="94" rx="5.6" ry="6.4" fill="#2b2118"/>' +
        '<ellipse class="eye" cx="128" cy="94" rx="5.6" ry="6.4" fill="#2b2118"/>' +
        '<circle cx="74" cy="91" r="1.9" fill="#fff"/><circle cx="130" cy="91" r="1.9" fill="#fff"/>';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 200 200" role="img" aria-label="' + esc(c.name) + '">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + clothLight + '"/><stop offset=".55" stop-color="' + cloth +
      '"/><stop offset="1" stop-color="' + cloth2 + '"/></linearGradient></defs>' +
      twinHead +
      '<ellipse cx="100" cy="194" rx="62" ry="8" fill="rgba(0,0,0,.38)"/>' +
      '<path d="M34 200 Q38 150 100 146 Q162 150 166 200 Z" fill="url(#' + gid + ')"/>' +
      '<path d="M34 200 Q38 150 100 146 L100 200 Z" fill="rgba(255,255,255,.10)"/>' +
      '<rect x="88" y="132" width="24" height="24" rx="8" fill="' + skinShade + '"/>' +
      '<path d="M80 148 L100 178 L120 148 L107 143 L100 157 L93 143 Z" fill="#fff3da"/>' +
      '<circle cx="100" cy="186" r="4" fill="#ffd27a"/>' +
      '<ellipse cx="45" cy="99" rx="9" ry="12" fill="' + skin + '"/><ellipse cx="155" cy="99" rx="9" ry="12" fill="' + skin + '"/>' +
      '<ellipse cx="46" cy="100" rx="4" ry="6" fill="' + skinShade + '"/><ellipse cx="154" cy="100" rx="4" ry="6" fill="' + skinShade + '"/>' +
      '<circle cx="100" cy="96" r="56" fill="' + skin + '"/>' +
      '<ellipse cx="78" cy="66" rx="30" ry="20" fill="rgba(255,255,255,.20)"/>' +
      hat + blush +
      '<path d="' + brows + '" fill="none" stroke="#3a2a22" stroke-width="4.6" stroke-linecap="round"/>' +
      eyes +
      '<path d="M100 98 Q107 110 99 115" fill="none" stroke="' + skinShade + '" stroke-width="3.6" stroke-linecap="round"/>' +
      beard +
      '<path d="' + mouth + '" fill="' + (mood === "wow" ? "#8a4a3a" : "none") +
      '" stroke="#8a4a3a" stroke-width="4.4" stroke-linecap="round"/>' +
      glasses + (props[c.id] || "") + hearts + "</svg>";
  }

  function stallSVG() {
    return '<svg width="236" height="196" viewBox="0 0 236 196" role="img" aria-label="Your night-market stall">' +
      '<ellipse cx="118" cy="190" rx="104" ry="8" fill="rgba(0,0,0,.4)"/>' +
      '<path d="M14 52 L222 52 L204 16 L32 16 Z" fill="#c9402f"/>' +
      '<path d="M32 16 L62 16 L56 52 L14 52 Z M92 16 L122 16 L120 52 L86 52 Z M152 16 L182 16 L188 52 L152 52 Z" fill="#fff3da"/>' +
      '<path d="M14 52 L222 52 L218 42 L18 42 Z" fill="rgba(0,0,0,.14)"/>' +
      '<g fill="#c9402f"><circle cx="30" cy="56" r="9"/><circle cx="62" cy="56" r="9"/><circle cx="94" cy="56" r="9"/><circle cx="126" cy="56" r="9"/><circle cx="158" cy="56" r="9"/><circle cx="190" cy="56" r="9"/><circle cx="216" cy="56" r="9"/></g>' +
      '<g class="stall-lantern"><path d="M40 58 L40 70" stroke="#7a3b12" stroke-width="2.5"/>' +
      '<ellipse cx="40" cy="82" rx="12" ry="14" fill="#ff8a3d"/><ellipse cx="40" cy="82" rx="6" ry="14" fill="none" stroke="#c25e1e" stroke-width="2"/>' +
      '<path d="M40 96 L40 106" stroke="#d9a441" stroke-width="2.5"/></g>' +
      '<g class="stall-lantern sl2"><path d="M196 58 L196 70" stroke="#7a3b12" stroke-width="2.5"/>' +
      '<ellipse cx="196" cy="82" rx="12" ry="14" fill="#e2483d"/><ellipse cx="196" cy="82" rx="6" ry="14" fill="none" stroke="#a82a20" stroke-width="2"/>' +
      '<path d="M196 96 L196 106" stroke="#d9a441" stroke-width="2.5"/></g>' +
      '<rect x="26" y="52" width="8" height="128" fill="#6e4a26"/><rect x="202" y="52" width="8" height="128" fill="#6e4a26"/>' +
      '<rect x="40" y="66" width="34" height="44" rx="5" fill="#2a1836" stroke="#d9a441" stroke-width="2"/>' +
      '<path d="M47 78 L67 78 M47 89 L67 89 M47 100 L60 100" stroke="#ffd27a" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="118" cy="92" r="27" fill="#f6c99b"/>' +
      '<ellipse cx="108" cy="76" rx="14" ry="9" fill="rgba(255,255,255,.25)"/>' +
      '<path d="M90 84 Q118 58 146 84 L146 76 Q118 52 90 76 Z" fill="#2b2118"/>' +
      '<circle cx="118" cy="58" r="11" fill="#2b2118"/><circle cx="114" cy="54" r="3.5" fill="#5a4436"/>' +
      '<path d="M102 92 Q107 87 112 92 M124 92 Q129 87 134 92" fill="none" stroke="#3a2a22" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M108 106 Q118 114 128 106" fill="none" stroke="#8a4a3a" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="96" cy="101" r="6" fill="rgba(255,120,110,.55)"/><circle cx="140" cy="101" r="6" fill="rgba(255,120,110,.55)"/>' +
      '<path d="M84 150 Q90 118 118 116 Q146 118 152 150 Z" fill="#1d7a8c"/>' +
      '<path d="M96 150 L100 124 L136 124 L140 150 Z" fill="#fff3da"/>' +
      '<path d="M104 118 L118 134 L132 118 L124 114 L118 122 L112 114 Z" fill="#fff3da"/>' +
      '<path class="keeper-arm" d="M146 128 Q168 122 176 136" fill="none" stroke="#1d7a8c" stroke-width="11" stroke-linecap="round"/>' +
      '<circle cx="177" cy="137" r="6" fill="#f6c99b"/>' +
      '<path d="M177 137 L158 148" stroke="#8a6a3a" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="154" cy="149" rx="9" ry="4.5" fill="#c9d4e0"/>' +
      '<rect x="18" y="148" width="200" height="16" rx="4" fill="#8a5a2e"/>' +
      '<rect x="18" y="148" width="200" height="5" rx="2" fill="#a8733c"/>' +
      '<rect x="26" y="164" width="184" height="26" rx="4" fill="#6e4a26"/>' +
      '<path d="M26 177 L210 177" stroke="rgba(0,0,0,.25)" stroke-width="3"/>' +
      '<ellipse cx="118" cy="146" rx="42" ry="11" fill="#2e2a33"/><ellipse cx="118" cy="142" rx="36" ry="8" fill="#4a4454"/>' +
      '<ellipse cx="118" cy="141" rx="29" ry="6" fill="#7a3a14"/>' +
      '<path class="steam" d="M104 132 Q100 122 106 114 M122 130 Q118 120 124 112 M138 132 Q134 122 140 114" fill="none" stroke="rgba(255,243,218,.8)" stroke-width="3.5" stroke-linecap="round"/>' +
      '<g><path d="M92 146 q8 -6 16 0 q8 5 16 0" fill="none" stroke="#ffd98f" stroke-width="3.6" stroke-linecap="round"/>' +
      '<path d="M44 148 Q42 136 56 135 Q70 136 68 148 Q56 152 44 148Z" fill="#fff3da"/>' +
      '<path d="M48 140 Q56 135 64 140" fill="none" stroke="#d9b98a" stroke-width="2.6"/>' +
      '<path d="M172 124 L172 152" stroke="#a8733c" stroke-width="3.4"/>' +
      '<rect x="162" y="128" width="20" height="12" rx="5" fill="#d93a2b"/>' +
      '<rect x="162" y="142" width="20" height="12" rx="5" fill="#e8a33d"/></g>' +
      '<rect x="30" y="168" width="30" height="20" rx="3" fill="#8a5a2e"/><path d="M30 175 L60 175 M30 182 L60 182" stroke="#6e4a26" stroke-width="3"/>' +
      '<rect x="176" y="168" width="30" height="20" rx="3" fill="#8a5a2e"/><path d="M176 175 L206 175 M176 182 L206 182" stroke="#6e4a26" stroke-width="3"/>' +
      "</svg>";
  }

  return { startScene, faceSVG, stallSVG };
})();
