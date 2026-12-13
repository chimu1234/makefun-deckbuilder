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
  // Hand-built SVG customers: shaded clothing, neck and collar, hair under
  // each hat, blinking eyes, mood brows/mouth, and a signature prop per
  // customer (clipboard, camera, tickets, chess pawn…) so every one of the
  // 13 reads at a glance. Idle breathing/blink live in style.css.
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
    const gid = "cg" + c.hue;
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
    }[c.hat] || "";
    const glasses = c.boss || c.id === "inspector"
      ? '<g fill="rgba(255,255,255,.14)" stroke="#2b2118" stroke-width="3.4">' +
        '<circle cx="72" cy="94" r="17"/><circle cx="128" cy="94" r="17"/>' +
        '<path d="M89 94 L111 94" fill="none"/><path d="M60 84 L82 104 M116 84 L138 104" stroke="rgba(255,255,255,.5)" stroke-width="3"/></g>' : "";
    const beard = ["uncle", "chessGrandpa", "rival"].includes(c.id)
      ? '<path d="M70 124 Q100 156 130 124 Q124 148 100 150 Q76 148 70 124Z" fill="' +
        (c.id === "chessGrandpa" ? "#cfc8bd" : "#4a3828") + '" opacity=".92"/>' : "";
    const blush = mood === "happy"
      ? '<ellipse cx="57" cy="112" rx="10" ry="7" fill="rgba(255,120,110,.55)"/><ellipse cx="143" cy="112" rx="10" ry="7" fill="rgba(255,120,110,.55)"/>' : "";
    const hearts = c.satisfied
      ? '<text class="heart-float" x="24" y="56" font-size="30">💛</text>' +
        '<text class="heart-float h2" x="146" y="44" font-size="24">✨</text>' +
        '<text class="heart-float h3" x="156" y="96" font-size="20">💛</text>' : "";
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
      '<text x="96" y="150" font-size="24">🍜</text>' +
      '<text x="52" y="147" font-size="21">🥟</text><text x="158" y="147" font-size="21">🍢</text>' +
      '<rect x="30" y="168" width="30" height="20" rx="3" fill="#8a5a2e"/><path d="M30 175 L60 175 M30 182 L60 182" stroke="#6e4a26" stroke-width="3"/>' +
      '<rect x="176" y="168" width="30" height="20" rx="3" fill="#8a5a2e"/><path d="M176 175 L206 175 M176 182 L206 182" stroke="#6e4a26" stroke-width="3"/>' +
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
      '<div class="rarityline rarity-' + c.rarity + '">' +
      ({ starter: "◆ Starter", common: "● Common", uncommon: "◆◆ Uncommon",
         rare: "★★ Rare", junk: "✕ Junk" }[c.rarity] || c.rarity) + "</div>" +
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
      '<div class="face">' + faceSVG(c, c.boss ? 198 : 178) + "</div>" +
      (targeted ? '<div class="target-tag">🎯 TARGET — serve ' + (c.hp + c.block) + " to satisfy</div>" : "") +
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
      (s.loop ? '<div class="stat">🌙 Night ' + (s.loop + 1) + "</div>"
        : s.daily ? '<div class="stat">📅 Daily</div>' : "") +
      '<div class="relics">' + s.relics.map((id) =>
        '<span title="' + esc(RELICS[id].name + " — " + RELICS[id].text) + '">' + RELICS[id].icon + "</span>").join("") + "</div>" +
      '<div class="spacer"></div>' +
      '<button class="topbtn" data-action="deck">🃏 View deck</button>' +
      '<button class="topbtn" data-action="help">? How to play</button>' +
      '<button class="topbtn" data-action="mute">' + (Audio2.isMuted() ? "🔇 Sound off" : "🔊 Sound on") + "</button>";
  }

  // The Combo Pot as a physical wok at centre stage: six flavor orbs ring
  // the rim (lit = in the pot, pulsing = its pairing flavor is in hand),
  // and the chain pill names the exact recipe one card away.
  function wokHTML(s) {
    const b = s.battle;
    const handTags = new Set(b.hand.map((id) => CARDS[id].tag).filter(Boolean));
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
        x + "%;top:" + y + '%;--orb:' + TAGS[t].color + '">' + TAGS[t].icon + "</div>";
    }).join("");
    let chain;
    if (next) {
      chain = TAGS[next.have].icon + " " + TAGS[next.have].name.toUpperCase() + " in pot + " +
        TAGS[next.missing].icon + " " + TAGS[next.missing].name.toUpperCase() +
        (handTags.has(next.missing) ? " in hand" : "") + " = " + next.combo.icon + " <b>" +
        next.combo.name + "</b> " + next.combo.text;
    } else if (b.combosThisTurn > 0) {
      chain = "🔥 Combo fired — play 2 new flavors to chain another recipe!";
    } else {
      chain = "Play 2 flavors — " + COUNTS.combos + " recipes: 🌶️+🫒 <b>WOK FIRE</b> · 🌿+🍋 <b>BRIGHT BROTH</b> · 🍯+💨 <b>CARAMEL GLAZE</b> · 🍋+🍯 <b>SWEET &amp; SOUR</b>";
    }
    return '<div class="wok-wrap"><div class="wok-title">🍳 COMBO POT</div>' +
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
      else if (m.kind === "guard") others.push("🛡️ +" + m.n + " their block");
      else if (m.kind === "buff") others.push("🍽️ +" + m.n + " hunger");
      else if (m.kind === "heal") others.push("🍰 +" + m.n + " appetite");
    });
    const net = Math.max(0, incoming - b.block);
    const alive = b.customers.filter((c) => !c.satisfied);
    const t = alive[b.target] || alive[0];
    return '<div class="decision">' +
      '<span class="dmg-math">⚔️ INCOMING <b>' + incoming + ' dmg</b> − 🛡️ AWNING <b>' + b.block +
      "</b> = " + (net > 0
        ? '<b class="net-hurt">❤️ −' + net + " reputation</b> if you end turn"
        : '<b class="net-safe">fully blocked ✓</b>') + "</span>" +
      (t ? '<span class="serve-math">🎯 ' + esc(t.name) + ": serve <b>" + (t.hp + t.block) +
        "</b> (" + t.hp + " appetite" + (t.block ? " + " + t.block + " block" : "") +
        ") to satisfy</span>" : "") +
      (others.length ? '<span class="other-math">' + others.join(" · ") + "</span>" : "") +
      (s.log[0] ? '<span class="log-ticker">' + esc(s.log[0]) + "</span>" : "") +
      "</div>";
  }

  // A relic as a physical card object with named rarity (reward + shop).
  function relicCardHTML(id, opts) {
    opts = opts || {};
    const r = RELICS[id];
    return '<div class="card relic-card rarity-' + r.rarity + '"' +
      (opts.action ? ' data-action="' + opts.action + '"' : "") + ">" +
      '<div class="relic-ribbon">🏆 ' + (opts.ribbon || "RELIC") + "</div>" +
      '<div class="cname2">' + esc(r.name) + "</div>" +
      '<div class="art" style="--artbg:#ffe3a8">' + r.icon + "</div>" +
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
      "and win over <b>The Critic</b> before your reputation runs out.</div>" +
      '<div class="counts-strip">' + COUNTS.cards + " cards · " + COUNTS.relics +
      " relics · " + COUNTS.customers + " customers · " + COUNTS.combos +
      " combo recipes · " + COUNTS.events + " street events · " + COUNTS.streets +
      " streets · 3-phase boss · daily seed · endless nights</div>" +
      '<div class="howto">' +
      '<div class="tip panel"><b>🔥 Stove flames = energy</b>Play dish &amp; prep cards each turn. ' +
      "Keys 1–9 play, Space ends the turn, click a customer to target them.</div>" +
      '<div class="tip panel"><b>🍳 The Combo Pot</b>Two different flavors in one turn ignite a recipe: ' +
      "🌶️+🫒 Wok Fire, 🌿+🍋 Bright Broth, 🍯+💨 Caramel Glaze…</div>" +
      '<div class="tip panel"><b>🗺️ Eight streets</b>Branching map of fights, elites, shops, tea breaks ' +
      "and events. Grow and thin your deck; the run ends won or closed.</div></div>" +
      '<div class="title-btns"><button class="bigbtn" data-action="start">🍜 Open the stall!</button>' +
      '<button class="ghostbtn daily-btn" data-action="daily">📅 Daily street</button></div>' +
      '<div class="seedline">Seed ' + s.seed + " · weather tonight: " + s.weather +
      " · daily seed " + Engine.dailySeed() + " (same street for everyone today)" +
      " · beat The Critic to unlock endless nights</div></div>";
  }

  function mapHTML(s) {
    const open = Engine.reachable(s).map((n) => n.id);
    const icons = { battle: "🍢", elite: "📸", event: "❓", shop: "🛒", rest: "🍵", treasure: "🧧", boss: "✒️" };
    const labels = { battle: "Customers", elite: "Elite", event: "Event", shop: "Shop", rest: "Tea break", treasure: "Treasure", boss: "THE CRITIC" };
    const pos = (n) => {
      const rowCount = s.map[n.row].length;
      const x = rowCount === 1 ? 54 : rowCount === 2 ? 40 + n.col * 28
        : 34 + (n.col * 40) / (rowCount - 1);
      const y = n.row === 7 ? 11 : 90.5 - n.row * 11;
      return { x, y };
    };
    let links = "";
    s.map.flat().forEach((n) => {
      const a = pos(n);
      n.links.forEach((id) => {
        const m = s.map.flat().find((x) => x.id === id), b = pos(m);
        const live = s.at === n.id && open.includes(id);
        const walked = n.done && m.done;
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
      const cls = "map-node k-" + n.kind + (isOpen ? " open" : n.done ? " done" : " locked");
      const bossFace = n.kind === "boss"
        ? faceSVG({ ...CUSTOMERS.critic, hp: CUSTOMERS.critic.hp, maxHp: CUSTOMERS.critic.hp, boss: true }, 96)
        : icons[n.kind];
      return '<div class="' + cls + '" style="left:' + p.x + "%;top:" + p.y + '%"' +
        (isOpen ? ' data-action="travel" data-node="' + n.id + '"' : "") +
        ' title="' + labels[n.kind] + " — " + STREET_NAMES[n.row] + '">' +
        (s.at === n.id ? '<div class="here">🧑‍🍳</div>' : "") +
        '<div class="disc">' + bossFace + "</div>" +
        '<div class="nlabel">' + (n.done ? "✓ " : "") + labels[n.kind] +
        (n.kind === "boss" ? '<span class="boss-sub">3 phases · one review</span>' : "") +
        "</div></div>";
    }).join("");
    const streetLabels = STREET_NAMES.map((name, row) =>
      '<div class="street-label" style="top:' + (90.5 - row * 11) + '%">' +
      (row + 1) + " · " + name + "</div>").join("");
    const here = s.map.flat().find((n) => n.id === s.at);
    const night = s.loop ? "🌙 Endless Night " + (s.loop + 1) + " — appetites +" +
        Math.round(s.loop * 35) + "%, intents +" + s.loop * 2
      : s.daily ? "📅 Daily Street — seed " + s.seed : "🗺️ Tonight's Streets";
    return '<div class="map-wrap"><div class="map-head">' + night +
      " — 8 streets to The Critic</div>" +
      '<div class="map-sub">Street ' + ((here ? here.row : 0) + 1) + " of 8 · glowing lanterns are open. " +
      "📸 Elites drop relics · 🍵 tea breaks heal or thin your deck · 🛒 shops · ❓ events · 🧧 treasure</div>" +
      '<div class="map-board"><svg class="links" viewBox="0 0 1000 1000" preserveAspectRatio="none">' + links + "</svg>" +
      streetLabels + nodes + "</div></div>";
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
      action: "play", index: i, key: i + 1, style: fan(i, b.hand.length),
      cls: Engine.canPlay(s, id) ? "" : "unplayable",
    })).join("");
    const powers = b.powers.map((id) =>
      '<span title="' + esc(CARDS[id].text) + '">' + CARDS[id].icon + " " + esc(CARDS[id].name) + "</span>").join("");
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
      '<div class="piles"><div class="pile">' + b.drawPile.length + "<small>DRAW</small></div>" +
      '<div class="pile">' + b.discard.length + "<small>DISCARD</small></div>" +
      '<div class="pile">' + b.exhausted.length + "<small>USED</small></div></div></div>" +
      '<div class="hand' + (b.hand.length > 5 ? " hand-many" : "") + '">' +
      (hand || '<div class="turnline">No cards in hand — end the turn.</div>') + "</div>" +
      '<div class="endturn"><div class="turnline">Turn ' + b.turn + " · " + STREET_NAMES[b.row] + "</div>" +
      '<button class="bigbtn" data-action="endturn">End turn ⏭️</button>' +
      '<div class="turnline" style="font-size:12px;opacity:.85">Space = end turn<br>Click customer = target</div></div>' +
      "</div></div>";
  }

  function rewardHTML(s) {
    const r = s.reward;
    return '<div class="center-wrap reward-wrap"><div class="center-title">🎉 Service complete! +' +
      r.gold + ' 🪙</div>' +
      '<div class="center-sub">The queue applauds.' +
      (r.relic ? " The elite drops a relic for your stall — and" : "") +
      " choose <b>1 of 3 recipe cards</b> for your deck, or skip to stay lean.</div>" +
      '<div class="reward-row">' +
      (r.relic ? '<div class="reward-col"><div class="reward-lab">🏆 RELIC EARNED</div>' +
        relicCardHTML(r.relic, { ribbon: "ELITE DROP" }) + "</div>" +
        '<div class="reward-plus">+</div>' : "") +
      '<div class="reward-col"><div class="reward-lab">🃏 CHOOSE 1 RECIPE</div>' +
      '<div class="cardrow">' + r.choices.map((id, i) =>
        cardHTML(id, { action: "reward", index: i })).join("") + "</div></div></div>" +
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
      ? '<div class="' + (shop.relicSold ? "sold" : "") + '">' +
        relicCardHTML(shop.relic, { action: shop.relicSold ? null : "buyrelic", ribbon: "RELIC FOR SALE" }) +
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
      '<button class="choice" data-action="rest" data-index="0">🍵 Rest — heal ' +
      (s.relics.includes("porcelainSpoon") ? 26 : 18) + " reputation</button>" +
      '<button class="choice" data-action="rest" data-index="1">✂️ Sharpen the menu — remove a weak card (thin the deck)</button>' +
      '<button class="choice" data-action="rest" data-index="2">📖 Study recipes — gain a random card</button>' +
      "</div></div>";
  }

  function endHTML(s) {
    const stars = s.won ? (s.hp >= 40 ? "⭐⭐⭐" : s.hp >= 20 ? "⭐⭐" : "⭐") : "🌑";
    const face = (id, size, happy) => faceSVG({
      ...CUSTOMERS[id], hp: happy ? 1 : CUSTOMERS[id].hp, maxHp: CUSTOMERS[id].hp,
      boss: !!CUSTOMERS[id].boss, satisfied: !!happy,
    }, size);
    const cast = s.won
      ? '<div class="end-cast"><div class="cast-face side">' + face("blogger", 146, true) +
        '<div class="cast-name">💛 Food Blogger</div></div>' +
        '<div class="cast-stall">' + stallSVG() +
        '<div class="cast-name">🏆 LEGENDARY STALL</div></div>' +
        '<div class="cast-face side">' + face("critic", 170, true) +
        '<div class="cast-name">💛 THE CRITIC</div></div>' +
        '<div class="cast-face side">' + face("twins", 146, true) +
        '<div class="cast-name">💛 Skewer Twins</div></div></div>'
      : '<div class="end-cast"><div class="cast-stall dark">' + stallSVG() +
        '<div class="cast-name">🌑 SHUTTERS DOWN</div></div>' +
        '<div class="cast-face side">' + face("critic", 170, false) +
        '<div class="cast-name">✒️ THE CRITIC</div></div></div>';
    const confetti = s.won ? '<div class="confetti" aria-hidden="true">' +
      Array.from({ length: 22 }, (_, i) =>
        '<span style="left:' + ((i * 47) % 100) + "%;animation-delay:" +
        ((i % 7) * 0.45) + "s;animation-duration:" + (3.4 + (i % 5) * 0.7) +
        's">' + ["💛", "✨", "🏮", "⭐"][i % 4] + "</span>").join("") + "</div>" : "";
    return '<div class="center-wrap end-wrap">' + confetti +
      '<div class="stars">' + stars + "</div>" + cast +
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
      '<div class="title-btns">' +
      (s.won ? '<button class="bigbtn" data-action="endless">🌙 Endless night ' +
        (s.loop + 2) + " — hungrier streets</button>" : "") +
      '<button class="' + (s.won ? "ghostbtn daily-btn" : "bigbtn") +
      '" data-action="restart">🏮 Open again tomorrow night</button></div>' +
      '<div class="seedline">Seed ' + s.seed + (s.daily ? " (daily)" : "") + " · " +
      s.cardsPlayed + " cards played · " + s.turnCount + " turns · night " +
      (s.loop + 1) + " · " + COUNTS.cards + " cards · " + COUNTS.relics +
      " relics · " + COUNTS.customers + " customers · " + COUNTS.combos +
      " combos · " + COUNTS.streets + " streets</div></div>";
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
  // Spark burst from an element's centre (combo ignitions).
  function burst(anchor) {
    const box = $("#floaters"), r = anchor.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.38;
    for (let i = 0; i < 16; i++) {
      const el = document.createElement("div");
      el.className = "spark";
      el.textContent = ["✨", "🔥", "⭐"][i % 3];
      const ang = (i / 16) * Math.PI * 2, dist = 74 + (i % 4) * 26;
      el.style.left = cx + "px"; el.style.top = cy + "px";
      el.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      el.style.setProperty("--dy", Math.sin(ang) * dist * 0.72 - 34 + "px");
      box.appendChild(el);
      setTimeout(() => el.remove(), 850);
    }
  }
  function playFx(s) {
    const events = s.fx.splice(0, s.fx.length);
    events.forEach((e, i) => {
      setTimeout(() => {
        if (e.type === "float") floater(e.where, e.text, e.cls);
        else if (e.type === "banner") banner(e.text);
        else if (e.type === "combo") {
          banner(e.icon + " " + e.name + "!");
          const wok = document.querySelector(".wok");
          if (wok) {
            wok.classList.remove("flare"); void wok.offsetWidth; wok.classList.add("flare");
            burst(wok);
          }
          Audio2.combo();
        }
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
      "<p><b>Combo Pot:</b> flavors played this turn collect in the pot. A pairing flavor ignites one of " +
      COUNTS.combos + " recipes: " +
      "🌶️ Chili + 🫒 Oil = <b>Wok Fire</b> (8 to all), 🌿 Herb + 🍋 Sour = <b>Bright Broth</b> (heal + draw), " +
      "🍯 Sweet + 💨 Smoke = <b>Caramel Glaze</b> (block + flame), 🌶️+🍯 <b>Sweet Heat</b>, 🫒+💨 <b>Char &amp; Sizzle</b>, " +
      "🌿+🍯 <b>Garden Dessert</b>, 🌶️+💨 <b>Smoked Chili</b> (Full to all), 🫒+🌿 <b>Herb Oil</b>, " +
      "🍋+🍯 <b>Sweet &amp; Sour</b>, 🌿+💨 <b>Tea-Smoked</b> (Sour to all). " +
      "Each pair fires once per turn; leftover flavors stay in the pot.</p>" +
      "<p><b>Content:</b> " + COUNTS.cards + " cards (" + COUNTS.recipes + " recipes + " +
      COUNTS.junk + " junk), " + COUNTS.relics + " relics, " + COUNTS.customers +
      " customers (" + COUNTS.elites + " elites + The Critic), " + COUNTS.events +
      " street events. <b>Daily street</b> uses today's date as the seed — the same map for everyone. " +
      "Beat The Critic and <b>endless nights</b> reopen the market hungrier: +35% appetite and " +
      "+2 intent damage per loop, same deck and relics.</p>" +
      "<p><b>Statuses:</b> 🍋 Sour = takes +50% satisfaction, 😮‍💨 Full = deals 25% less, 🍽️⬆ = hungrier (hits harder). " +
      "Junk cards clog your hand — thin them at tea breaks and shops.</p>" +
      "<p><b>Map:</b> choose glowing streets. 📸 Elites drop stall upgrades, 🛒 shops sell cards, " +
      "🍵 tea breaks heal or thin your deck, ❓ events are a gamble. After each fight, pick 1 of 3 recipe cards — or skip.</p>" +
      "<p><b>Keys:</b> 1–9 play a card, Space ends the turn, M mutes, Esc closes panels.</p></div>" +
      '<div style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="closeoverlay">Back to the stall</button></div></div>';
  }

  return { startScene, render, playFx, banner, deckOverlay, helpOverlay, cardHTML };
})();
