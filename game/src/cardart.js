// cardart.js — every card, relic, event and HUD icon in Lantern Wok is
// drawn here as inline SVG: no emoji, no image files. Each of the 48
// cards gets its own composed scene (vessel + food + garnish + steam)
// on a flavor-tinted lantern backdrop, framed by its archetype emblem
// (SEAR flame / BROTH bowl / BANQUET crown) and rarity sparkles.
// One job: pictorial art. Layout lives in render.js, portraits in art.js.
"use strict";

const CardArt = (() => {
  let uid = 0;
  const FLAVOR = {
    chili: { main: "#e2483d", dark: "#8a1f14", light: "#ffd9d2", sky: "#ffe3d9", glow: "#ffb59d" },
    oil:   { main: "#e8a33d", dark: "#8a5510", light: "#ffe9c4", sky: "#fff0d6", glow: "#ffd98f" },
    herb:  { main: "#4fae62", dark: "#1f5c33", light: "#dcf2df", sky: "#e6f6e4", glow: "#a8dcb0" },
    sour:  { main: "#d9b62a", dark: "#7a6410", light: "#fff3bf", sky: "#fff8d9", glow: "#ffe98a" },
    sweet: { main: "#e07ba8", dark: "#8c2f5c", light: "#ffe0ee", sky: "#ffeaf3", glow: "#ffc2da" },
    smoke: { main: "#7d8fb0", dark: "#3d4a66", light: "#e2e9f5", sky: "#e8edf7", glow: "#bccbe4" },
    none:  { main: "#9a8f7d", dark: "#574e3f", light: "#e8e2d4", sky: "#efe9db", glow: "#d8cfba" },
  };
  const ARCH = { SEAR: "#e2483d", BROTH: "#1d7a8c", BANQUET: "#b8860b" };

  // ---- small drawn primitives (all coordinates in a 200x118 stage) ----
  const steam = (x, y, s) =>
    '<path class="art-steam" d="M' + x + " " + y + " q" + (-5 * s) + " " + (-9 * s) +
    " 0 " + (-17 * s) + " q" + (5 * s) + " " + (-8 * s) + " 0 " + (-15 * s) +
    '" fill="none" stroke="rgba(120,90,60,.5)" stroke-width="' + (3.4 * s) +
    '" stroke-linecap="round"/>';
  const bowl = (cx, cy, w, body, rim, food) =>
    '<ellipse cx="' + cx + '" cy="' + (cy + w * 0.34) + '" rx="' + w * 0.34 +
    '" ry="4.5" fill="rgba(60,30,10,.28)"/>' +
    '<path d="M' + (cx - w / 2) + " " + cy + " Q" + cx + " " + (cy + w * 0.72) +
    " " + (cx + w / 2) + " " + cy + ' Z" fill="' + body + '"/>' +
    '<path d="M' + (cx - w / 2) + " " + cy + " Q" + (cx - w * 0.28) + " " +
    (cy + w * 0.5) + " " + cx + " " + (cy + w * 0.52) + " L" + cx + " " + cy +
    ' Z" fill="rgba(255,255,255,.16)"/>' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + w / 2 + '" ry="' + w * 0.13 +
    '" fill="' + rim + '"/>' +
    '<ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="' + w * 0.42 + '" ry="' +
    w * 0.1 + '" fill="' + food + '"/>';
  const plate = (cx, cy, w) =>
    '<ellipse cx="' + cx + '" cy="' + (cy + 7) + '" rx="' + w * 0.52 + '" ry="6" fill="rgba(60,30,10,.25)"/>' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + w / 2 + '" ry="' + w * 0.15 +
    '" fill="#fff8ec" stroke="#d9c39a" stroke-width="2.5"/>' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + w * 0.36 + '" ry="' + w * 0.1 +
    '" fill="none" stroke="#e8d5ae" stroke-width="2"/>';
  const dumpling = (x, y, s, fill, shade) =>
    '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
    '<path d="M-22 8 Q-24 -12 0 -14 Q24 -12 22 8 Q11 14 0 14 Q-11 14 -22 8Z" fill="' + fill + '"/>' +
    '<path d="M-14 -8 Q-7 -13 0 -9 Q7 -13 14 -8" fill="none" stroke="' + shade +
    '" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M-8 -11 L-6 -4 M0 -12 L0 -5 M8 -11 L6 -4" stroke="' + shade +
    '" stroke-width="2.4" stroke-linecap="round"/></g>';
  const chili = (x, y, rot, s) =>
    '<g transform="translate(' + x + " " + y + ") rotate(" + rot + ") scale(" + (s || 1) + ')">' +
    '<path d="M0 -16 Q16 -6 12 12 Q8 26 -8 30 Q4 16 2 0 Q0 -10 0 -16Z" fill="#d93a2b"/>' +
    '<path d="M2 -8 Q10 0 7 13" fill="none" stroke="#ff9a86" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M0 -16 Q-3 -24 5 -27" fill="none" stroke="#2f7a3d" stroke-width="4.4" stroke-linecap="round"/></g>';
  const leaf = (x, y, rot, s, fill) =>
    '<g transform="translate(' + x + " " + y + ") rotate(" + rot + ") scale(" + (s || 1) + ')">' +
    '<path d="M0 -17 Q14 -6 10 12 Q4 20 0 21 Q-4 20 -10 12 Q-14 -6 0 -17Z" fill="' +
    (fill || "#4fae62") + '"/>' +
    '<path d="M0 -14 L0 18" stroke="rgba(255,255,255,.55)" stroke-width="2.2"/></g>';
  const citrus = (x, y, r, rind, flesh) =>
    '<g transform="translate(' + x + " " + y + ')"><circle r="' + r + '" fill="' + rind + '"/>' +
    '<circle r="' + r * 0.82 + '" fill="#fff8ec"/><circle r="' + r * 0.72 + '" fill="' + flesh + '"/>' +
    '<path d="M0 0 L0 ' + (-r * 0.72) + " M0 0 L" + r * 0.62 + " " + r * 0.36 +
    " M0 0 L" + (-r * 0.62) + " " + r * 0.36 + '" stroke="#fff8ec" stroke-width="2.6"/></g>';
  const flame = (x, y, s, c1, c2) =>
    '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
    '<path d="M0 -30 Q16 -8 13 8 Q10 24 0 26 Q-12 24 -14 6 Q-15 -8 -6 -18 Q-4 -8 2 -4 Q0 -18 0 -30Z" fill="' +
    (c1 || "#ff7a2e") + '"/>' +
    '<path d="M0 -12 Q9 0 7 10 Q5 20 0 21 Q-7 19 -7 8 Q-7 -2 0 -12Z" fill="' +
    (c2 || "#ffd94d") + '"/></g>';
  const crown = (x, y, s) =>
    '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
    '<path d="M-26 14 L-30 -12 L-12 2 L0 -20 L12 2 L30 -12 L26 14 Z" fill="#f2b92e" stroke="#b8860b" stroke-width="2.6"/>' +
    '<rect x="-26" y="14" width="52" height="8" rx="3" fill="#d9a514"/>' +
    '<circle cx="-15" cy="7" r="4" fill="#e2483d"/><circle cx="0" cy="3" r="4.6" fill="#2fa36b"/>' +
    '<circle cx="15" cy="7" r="4" fill="#7cc4ff"/>' +
    '<circle cx="-30" cy="-15" r="4" fill="#ffd94d"/><circle cx="0" cy="-23" r="4.6" fill="#ffd94d"/>' +
    '<circle cx="30" cy="-15" r="4" fill="#ffd94d"/></g>';
  const noodleSwirl = (cx, cy, w, color) =>
    '<path d="M' + (cx - w / 2) + " " + cy + " q" + w * 0.16 + " " + (-w * 0.2) + " " +
    w * 0.33 + " 0 q" + w * 0.16 + " " + w * 0.18 + " " + w * 0.33 + " 0 q" +
    w * 0.16 + " " + (-w * 0.18) + " " + w * 0.34 + " 0" +
    '" fill="none" stroke="' + color + '" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M' + (cx - w * 0.36) + " " + (cy + 6) + " q" + w * 0.18 + " " + (-w * 0.16) +
    " " + w * 0.36 + " 0 q" + w * 0.18 + " " + w * 0.15 + " " + w * 0.36 + " 0" +
    '" fill="none" stroke="' + color + '" stroke-width="4.4" stroke-linecap="round" opacity=".8"/>';
  const chopsticks = (x, y, rot) =>
    '<g transform="translate(' + x + " " + y + ") rotate(" + rot + ')">' +
    '<path d="M0 0 L44 -34" stroke="#8a5a2e" stroke-width="4.6" stroke-linecap="round"/>' +
    '<path d="M7 5 L52 -26" stroke="#a8733c" stroke-width="4.6" stroke-linecap="round"/></g>';
  const eggHalf = (x, y, s) =>
    '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
    '<ellipse rx="17" ry="13" fill="#fff8ec" stroke="#e0cda6" stroke-width="2"/>' +
    '<circle cx="1" cy="-1" r="7" fill="#ff9d2e"/><circle cx="-1" cy="-4" r="2.4" fill="#ffd98f"/></g>';
  const peanut = (x, y, rot, s) =>
    '<g transform="translate(' + x + " " + y + ") rotate(" + rot + ") scale(" + (s || 1) + ')">' +
    '<path d="M0 -17 Q11 -14 9 -3 Q13 4 8 14 Q0 20 -8 14 Q-13 4 -9 -3 Q-11 -14 0 -17Z" fill="#e3b06a" stroke="#b9823c" stroke-width="2"/>' +
    '<circle cx="-3" cy="-7" r="1.8" fill="#c99a52"/><circle cx="4" cy="3" r="1.8" fill="#c99a52"/>' +
    '<circle cx="-3" cy="9" r="1.8" fill="#c99a52"/></g>';
  const skewer = (x, y, rot, chunks) =>
    '<g transform="translate(' + x + " " + y + ") rotate(" + rot + ')">' +
    '<path d="M0 -44 L0 48" stroke="#a8733c" stroke-width="4" stroke-linecap="round"/>' +
    chunks.map((c, i) =>
      '<rect x="-13" y="' + (-38 + i * 19) + '" width="26" height="16" rx="6" fill="' + c +
      '" stroke="rgba(90,40,10,.35)" stroke-width="1.6"/>' +
      '<rect x="-9" y="' + (-35 + i * 19) + '" width="9" height="4" rx="2" fill="rgba(255,255,255,.45)"/>'
    ).join("") + "</g>";
  const cup = (cx, cy, w, body, drink) =>
    '<ellipse cx="' + cx + '" cy="' + (cy + w * 0.62) + '" rx="' + w * 0.42 + '" ry="5" fill="rgba(60,30,10,.25)"/>' +
    '<path d="M' + (cx - w / 2) + " " + cy + " L" + (cx - w * 0.38) + " " + (cy + w * 0.58) +
    " Q" + cx + " " + (cy + w * 0.68) + " " + (cx + w * 0.38) + " " + (cy + w * 0.58) +
    " L" + (cx + w / 2) + " " + cy + ' Z" fill="' + body + '"/>' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + w / 2 + '" ry="' + w * 0.12 + '" fill="' + drink + '"/>' +
    '<path d="M' + (cx + w / 2) + " " + (cy + 6) + " q" + w * 0.3 + " " + w * 0.12 + " 0 " +
    w * 0.34 + '" fill="none" stroke="' + body + '" stroke-width="5"/>';
  const lanternMini = (x, y, s, color) =>
    '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
    '<path d="M0 -26 L0 -14" stroke="rgba(90,50,20,.6)" stroke-width="2.4"/>' +
    '<ellipse rx="13" ry="16" fill="' + color + '"/>' +
    '<ellipse rx="6" ry="16" fill="none" stroke="rgba(90,40,10,.4)" stroke-width="1.8"/>' +
    '<rect x="-5" y="-19" width="10" height="5" rx="2" fill="#7a3b12"/>' +
    '<rect x="-5" y="14" width="10" height="5" rx="2" fill="#7a3b12"/>' +
    '<path d="M0 19 L0 28" stroke="#d9a441" stroke-width="2.6"/></g>';
  const sparkle = (x, y, s, color) =>
    '<path transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M0 -11 L2.6 -2.6 L11 0 L2.6 2.6 L0 11 L-2.6 2.6 L-11 0 L-2.6 -2.6Z" fill="' +
    (color || "#ffd94d") + '"/>';

  // ---- one composed scene per card motif ----
  const MOTIFS = {
    wok: (p) => flame(100, 92, 0.85) +
      '<path d="M42 52 Q52 88 100 90 Q148 88 158 52 Q100 68 42 52Z" fill="#3d3650"/>' +
      '<ellipse cx="100" cy="52" rx="58" ry="11" fill="#17141f"/>' +
      '<ellipse cx="100" cy="51" rx="50" ry="8.5" fill="#7a3a14"/>' +
      noodleSwirl(100, 50, 76, "#ffd98f") + chili(76, 42, -24, 0.62) + leaf(124, 40, 30, 0.7) +
      '<rect x="14" y="46" width="30" height="9" rx="4.5" fill="#3a3542" transform="rotate(16 29 50)"/>' +
      chopsticks(112, 44, -8) + steam(84, 38, 0.8) + steam(116, 36, 0.7),
    board: (p) => '<rect x="38" y="66" width="124" height="34" rx="9" fill="#c99a5e"/>' +
      '<rect x="38" y="66" width="124" height="9" rx="4" fill="#e0b57e"/>' +
      '<path d="M48 84 L152 84 M48 93 L152 93" stroke="#a87a42" stroke-width="2.4"/>' +
      leaf(66, 58, -24, 0.95) + leaf(88, 52, 14, 0.85) + chili(112, 56, 32, 0.8) +
      '<circle cx="136" cy="58" r="10" fill="#e2483d"/><path d="M136 48 q2 -7 8 -8" stroke="#2f7a3d" stroke-width="3.4" fill="none"/>' +
      '<path d="M52 40 L96 62 L88 72 L46 52Z" fill="#c9d4e0"/><rect x="40" y="34" width="26" height="9" rx="4.5" fill="#6e4a26" transform="rotate(28 53 38)"/>',
    bottle: (p) => '<path d="M88 30 L112 30 L112 44 Q126 52 126 70 L126 96 Q126 104 118 104 L82 104 Q74 104 74 96 L74 70 Q74 52 88 44Z" fill="#a82a20"/>' +
      '<path d="M82 52 Q80 76 82 98" stroke="rgba(255,255,255,.5)" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<rect x="86" y="18" width="28" height="13" rx="4" fill="#3d3650"/>' +
      '<rect x="82" y="64" width="36" height="26" rx="5" fill="#fff3da"/>' + chili(100, 78, 12, 0.55) +
      '<path d="M126 88 q16 2 14 12 q-8 4 -14 -2Z" fill="#e8a33d"/>' + steam(142, 84, 0.55),
    tea: (p) => cup(100, 52, 74, "#fff8ec", "#8fce6e") + leaf(100, 50, 18, 0.62) +
      '<path d="M64 60 q36 10 72 0" stroke="#d9c39a" stroke-width="3" fill="none"/>' +
      steam(86, 40, 0.9) + steam(112, 38, 0.8),
    pancake: (p) => plate(100, 88, 128) +
      '<ellipse cx="100" cy="76" rx="52" ry="17" fill="#e8b96a" stroke="#c98f3a" stroke-width="2.6"/>' +
      '<ellipse cx="100" cy="68" rx="48" ry="15" fill="#f2cd8a" stroke="#c98f3a" stroke-width="2.4"/>' +
      '<path d="M66 66 q10 -7 20 0 q10 7 20 0 q10 -7 20 0" fill="none" stroke="#7ac74f" stroke-width="4.4" stroke-linecap="round"/>' +
      leaf(82, 58, -30, 0.66) + leaf(118, 58, 34, 0.66) + steam(100, 50, 0.75),
    skewers: (p) => plate(100, 96, 120) + skewer(74, 58, -14, ["#d93a2b", "#f2cd8a", "#4fae62", "#d93a2b"]) +
      skewer(104, 54, 2, ["#e8a33d", "#d93a2b", "#f2cd8a", "#e8a33d"]) +
      skewer(132, 58, 16, ["#4fae62", "#d93a2b", "#e8a33d", "#4fae62"]) + steam(100, 26, 0.6),
    soup: (p) => bowl(100, 58, 116, "#7a4a8c", "#5c3468", "#c94f6d") +
      '<circle cx="78" cy="56" r="6" fill="#8c2f5c"/><circle cx="104" cy="60" r="5" fill="#e07ba8"/>' +
      '<circle cx="124" cy="54" r="6" fill="#8c2f5c"/>' + citrus(138, 44, 13, "#7a4a8c", "#c94f6d") +
      steam(84, 44, 0.85) + steam(114, 42, 0.75),
    honey: (p) => '<path d="M70 52 Q66 92 84 102 L116 102 Q134 92 130 52 Q100 42 70 52Z" fill="#e8a33d"/>' +
      '<path d="M78 58 Q76 84 86 96" stroke="rgba(255,255,255,.55)" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="100" cy="50" rx="30" ry="8" fill="#c47f1e"/><ellipse cx="100" cy="49" rx="24" ry="6" fill="#ffd94d"/>' +
      '<path d="M118 46 L142 16" stroke="#8a5a2e" stroke-width="6" stroke-linecap="round"/>' +
      '<g fill="#f2b92e"><ellipse cx="112" cy="50" rx="11" ry="5"/><ellipse cx="116" cy="42" rx="10" ry="4.6"/><ellipse cx="120" cy="34" rx="8.6" ry="4.2"/></g>' +
      '<path d="M100 56 q3 12 0 20 q-3 -8 0 -20Z" fill="#ffd94d"/>',
    tofu: (p) => plate(100, 92, 126) +
      '<g stroke="#c9b18a" stroke-width="2"><rect x="58" y="62" width="34" height="28" rx="6" fill="#fff3da"/>' +
      '<rect x="92" y="56" width="34" height="28" rx="6" fill="#ffedc9"/><rect x="76" y="78" width="34" height="24" rx="6" fill="#fff8ec"/></g>' +
      '<path d="M62 66 q14 -6 26 0 M96 60 q14 -6 26 0" stroke="#7d8fb0" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      leaf(126, 66, 36, 0.7, "#7d8fb0") + steam(88, 50, 0.7) + steam(116, 48, 0.6),
    noodles: (p) => bowl(100, 60, 122, "#2e6da8", "#1d4a75", "#f7d9a0") +
      noodleSwirl(100, 58, 88, "#f2cd8a") + eggHalf(72, 52, 0.9) + leaf(126, 50, 28, 0.72) +
      chopsticks(104, 52, -6) + steam(84, 44, 0.85) + steam(118, 42, 0.7),
    broth: (p) => bowl(100, 60, 114, "#2fa36b", "#1f7a4d", "#ffe9b8") +
      '<circle cx="80" cy="58" r="5" fill="#ffb59d"/><circle cx="112" cy="62" r="4.4" fill="#ffd98f"/>' +
      leaf(98, 54, -16, 0.8) + '<path d="M126 44 q16 -12 24 -4 q-8 12 -24 10Z" fill="#c9d4e0"/>' +
      steam(82, 46, 0.9) + steam(108, 44, 0.8),
    soda: (p) => '<path d="M76 36 L124 36 L118 102 Q100 108 82 102Z" fill="rgba(190,230,255,.75)" stroke="#7cc4ff" stroke-width="3"/>' +
      '<path d="M79 56 L121 56 L118 100 Q100 105 83 100Z" fill="#ffe98a"/>' +
      '<circle cx="92" cy="76" r="4.4" fill="#fff"/><circle cx="106" cy="88" r="3.6" fill="#fff"/><circle cx="100" cy="66" r="3" fill="#fff"/>' +
      '<path d="M108 34 L126 10" stroke="#e2483d" stroke-width="7" stroke-linecap="round"/>' +
      citrus(78, 40, 14, "#d9b62a", "#ffe98a"),
    peanuts: (p) => plate(100, 92, 118) + peanut(72, 70, -24, 1.05) + peanut(100, 62, 10, 1.15) +
      peanut(128, 70, 30, 1.05) + peanut(86, 84, 48, 0.95) + peanut(114, 84, -42, 0.95) +
      sparkle(64, 44, 0.8) + sparkle(138, 40, 0.65),
    corn: (p) => '<g transform="rotate(-18 100 62)"><rect x="82" y="22" width="36" height="76" rx="17" fill="#ffd94d"/>' +
      '<path d="M90 26 L90 94 M100 24 L100 96 M110 26 L110 94 M84 42 L116 42 M84 60 L116 60 M84 78 L116 78" stroke="#e8a33d" stroke-width="2.6"/>' +
      '<path d="M84 84 Q62 96 58 116 Q80 112 90 96Z" fill="#4fae62"/><path d="M116 84 Q138 96 142 116 Q120 112 110 96Z" fill="#3d9455"/></g>' +
      flame(64, 96, 0.6) + flame(138, 96, 0.6),
    dumplings: (p) => plate(100, 92, 132) + dumpling(68, 74, 1.05, "#fff3da", "#d9b98a") +
      dumpling(104, 64, 1.18, "#fff8ec", "#d9b98a") + dumpling(136, 76, 1.0, "#fff3da", "#d9b98a") +
      leaf(100, 84, 8, 0.6) + steam(88, 48, 0.75) + steam(118, 46, 0.65),
    buns: (p) => plate(100, 94, 124) +
      '<path d="M52 88 Q50 58 78 56 Q104 58 102 88Z" fill="#f2cd8a" stroke="#c98f3a" stroke-width="2.6"/>' +
      '<path d="M96 90 Q94 56 124 54 Q152 56 150 90Z" fill="#e8b96a" stroke="#c98f3a" stroke-width="2.6"/>' +
      '<path d="M62 66 q14 -8 28 0 M106 64 q14 -8 28 0" stroke="#a86a1e" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
      steam(80, 48, 0.7) + steam(124, 46, 0.65),
    flatbread: (p) => plate(100, 90, 130) +
      '<ellipse cx="100" cy="78" rx="56" ry="20" fill="#f2d29a" stroke="#c98f3a" stroke-width="2.8"/>' +
      '<g fill="#fff3da"><ellipse cx="76" cy="72" rx="4.6" ry="2.6"/><ellipse cx="98" cy="66" rx="4.6" ry="2.6"/>' +
      '<ellipse cx="120" cy="74" rx="4.6" ry="2.6"/><ellipse cx="88" cy="82" rx="4.6" ry="2.6"/>' +
      '<ellipse cx="112" cy="84" rx="4.6" ry="2.6"/></g>' +
      '<path d="M62 80 q12 8 24 2 M104 70 q14 6 26 -2" stroke="#d9a441" stroke-width="3.4" fill="none"/>',
    egg: (p) => plate(100, 92, 116) + eggHalf(74, 74, 1.25) + eggHalf(118, 70, 1.35) +
      '<path d="M58 62 q10 -8 20 -2 M104 56 q12 -7 22 -1" stroke="#7d8fb0" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
      steam(96, 50, 0.7),
    eggsPan: (p) => '<circle cx="100" cy="66" r="42" fill="#3d3650"/><circle cx="100" cy="66" r="34" fill="#574e6e"/>' +
      '<rect x="136" y="60" width="42" height="11" rx="5.5" fill="#3a3542"/>' +
      eggHalf(84, 60, 1.05) + eggHalf(116, 76, 0.95) + chili(122, 48, 28, 0.66) + chili(72, 82, -36, 0.58) +
      steam(96, 34, 0.7),
    hotpot: (p) => flame(78, 100, 0.62) + flame(122, 100, 0.62) +
      '<path d="M44 58 L156 58 L148 94 Q100 106 52 94Z" fill="#8a2a20"/>' +
      '<ellipse cx="100" cy="58" rx="56" ry="11" fill="#5c1a12"/>' +
      '<path d="M46 58 A54 10 0 0 1 100 48 L100 68 A54 10 0 0 1 46 58Z" fill="#c9402f"/>' +
      '<path d="M100 48 A54 10 0 0 1 154 58 A54 10 0 0 1 100 68Z" fill="#ffe9b8"/>' +
      chili(72, 54, -20, 0.55) + leaf(126, 54, 24, 0.62) + steam(78, 42, 0.8) + steam(122, 42, 0.8),
    knife: (p) => '<path d="M46 88 Q92 34 152 30 Q146 74 104 92 Q70 102 46 88Z" fill="#d7e2ee" stroke="#8d9bb5" stroke-width="2.6"/>' +
      '<path d="M58 84 Q96 44 140 38" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="34" y="82" width="42" height="13" rx="6.5" fill="#6e4a26" transform="rotate(24 55 88)"/>' +
      sparkle(150, 24, 0.9, "#ffe98a") + leaf(120, 92, 40, 0.8) + leaf(92, 98, -30, 0.7),
    awning: (p) => '<path d="M34 58 L166 58 L148 24 L52 24Z" fill="#1d7a8c"/>' +
      '<path d="M52 24 L76 24 L70 58 L34 58Z M100 24 L124 24 L128 58 L94 58Z" fill="#fff3da"/>' +
      '<g fill="#1d7a8c"><circle cx="48" cy="62" r="10"/><circle cx="76" cy="62" r="10"/><circle cx="104" cy="62" r="10"/><circle cx="132" cy="62" r="10"/><circle cx="156" cy="62" r="10"/></g>' +
      '<rect x="48" y="66" width="7" height="38" fill="#6e4a26"/><rect x="145" y="66" width="7" height="38" fill="#6e4a26"/>' +
      bowl(100, 84, 62, "#2e6da8", "#1d4a75", "#ffe9b8"),
    sauce: (p) => '<path d="M84 34 L116 34 L116 48 Q130 56 130 74 L130 98 Q130 106 122 106 L78 106 Q70 106 70 98 L70 74 Q70 56 84 48Z" fill="#5c3468"/>' +
      '<rect x="82" y="20" width="36" height="15" rx="5" fill="#d9a514"/>' +
      '<rect x="78" y="66" width="44" height="28" rx="6" fill="#fff3da"/>' + citrus(100, 80, 11, "#d9b62a", "#ffe98a") +
      '<path d="M80 54 Q78 78 80 100" stroke="rgba(255,255,255,.5)" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      sparkle(142, 44, 0.8),
    breath: (p) => flame(100, 66, 1.55) + flame(66, 82, 0.8, "#e2483d", "#ff9d2e") +
      flame(134, 82, 0.8, "#e2483d", "#ff9d2e") +
      '<path d="M40 96 Q100 84 160 96" stroke="#8a5510" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      sparkle(52, 36, 0.8, "#ffb59d") + sparkle(148, 32, 0.95, "#ffd94d"),
    hawthorn: (p) => '<path d="M100 14 L100 108" stroke="#a8733c" stroke-width="4.6" stroke-linecap="round"/>' +
      [30, 52, 74, 94].map((y, i) =>
        '<circle cx="100" cy="' + y + '" r="' + (15 - i) + '" fill="#c9402f"/>' +
        '<circle cx="' + (94 - i) + '" cy="' + (y - 5) + '" r="4.4" fill="rgba(255,255,255,.65)"/>').join("") +
      '<path d="M86 30 q14 8 28 0 M87 52 q13 7 26 0 M89 74 q11 6 22 0" stroke="#ffcf5c" stroke-width="3.4" fill="none"/>',
    splash: (p) => '<path d="M52 92 Q60 52 100 48 Q140 52 148 92 Q100 104 52 92Z" fill="#e8a33d"/>' +
      '<g fill="#f2b92e"><circle cx="58" cy="40" r="7"/><circle cx="82" cy="26" r="5.6"/><circle cx="108" cy="20" r="6.4"/>' +
      '<circle cx="134" cy="32" r="5.2"/><circle cx="148" cy="52" r="6"/></g>' +
      '<path d="M70 78 q30 -12 60 0" stroke="#fff3da" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      chili(100, 66, 18, 0.72),
    basket: (p) => '<path d="M52 62 L148 62 L138 102 Q100 110 62 102Z" fill="#c99a5e"/>' +
      '<path d="M56 76 L144 76 M60 90 L140 90" stroke="#a87a42" stroke-width="4"/>' +
      '<path d="M72 62 L78 104 M100 62 L100 106 M128 62 L122 104" stroke="#a87a42" stroke-width="4"/>' +
      '<path d="M62 62 Q100 22 138 62" fill="none" stroke="#8a5a2e" stroke-width="6"/>' +
      leaf(78, 56, -26, 0.85) + leaf(104, 50, 8, 0.9) + chili(126, 56, 30, 0.66),
    stove: (p) => '<rect x="52" y="58" width="96" height="44" rx="9" fill="#4a4454"/>' +
      '<rect x="52" y="58" width="96" height="11" rx="5" fill="#6e6580"/>' +
      '<circle cx="76" cy="86" r="8" fill="#2b2733"/><circle cx="76" cy="86" r="3.4" fill="#ffd94d"/>' +
      '<circle cx="124" cy="86" r="8" fill="#2b2733"/><circle cx="124" cy="86" r="3.4" fill="#ffd94d"/>' +
      flame(76, 44, 0.85) + flame(124, 44, 0.85) +
      '<path d="M58 58 L142 58" stroke="#2b2733" stroke-width="5"/>',
    radish: (p) => plate(100, 94, 118) +
      '<g><circle cx="72" cy="76" r="17" fill="#fff8ec" stroke="#e0b7c9" stroke-width="3"/>' +
      '<circle cx="72" cy="76" r="10" fill="none" stroke="#f2c9da" stroke-width="3"/>' +
      '<circle cx="108" cy="68" r="18" fill="#fff8ec" stroke="#e0b7c9" stroke-width="3"/>' +
      '<circle cx="108" cy="68" r="11" fill="none" stroke="#f2c9da" stroke-width="3"/>' +
      '<circle cx="134" cy="82" r="14" fill="#fff8ec" stroke="#e0b7c9" stroke-width="3"/></g>' +
      leaf(88, 52, -20, 0.72) + citrus(140, 52, 12, "#d9b62a", "#ffe98a"),
    walnuts: (p) => bowl(100, 66, 108, "#8c2f5c", "#6e2147", "#e8b96a") +
      '<g fill="#a86a3a" stroke="#7a4a22" stroke-width="2"><circle cx="74" cy="60" r="11"/><circle cx="100" cy="54" r="12"/>' +
      '<circle cx="126" cy="60" r="11"/></g>' +
      '<path d="M74 52 q3 8 0 16 M100 45 q3 9 0 18 M126 52 q3 8 0 16" stroke="#7a4a22" stroke-width="2.4" fill="none"/>' +
      '<path d="M66 48 q34 -12 68 0" stroke="#ffd94d" stroke-width="4.4" fill="none" stroke-linecap="round"/>',
    steamer: (p) => '<ellipse cx="100" cy="104" rx="56" ry="7" fill="rgba(60,30,10,.25)"/>' +
      '<path d="M46 78 L154 78 L148 102 Q100 110 52 102Z" fill="#d9b06a"/>' +
      '<path d="M50 52 L150 52 L154 78 L46 78Z" fill="#e8c47e"/>' +
      '<path d="M54 30 Q100 14 146 30 L150 52 L50 52Z" fill="#f2d29a"/>' +
      '<path d="M58 40 L142 40 M52 64 L148 64 M50 90 L150 90" stroke="#b9823c" stroke-width="3.6"/>' +
      '<circle cx="100" cy="22" r="6" fill="#8a5a2e"/>' + steam(76, 24, 0.62) + steam(124, 24, 0.62),
    syrup: (p) => '<path d="M72 48 Q68 88 84 100 L116 100 Q132 88 128 48 Q100 38 72 48Z" fill="#f2b92e"/>' +
      '<ellipse cx="100" cy="46" rx="28" ry="7.6" fill="#c47f1e"/><ellipse cx="100" cy="45" rx="22" ry="5.6" fill="#ffe066"/>' +
      '<path d="M82 54 Q80 80 88 94" stroke="rgba(255,255,255,.6)" stroke-width="6.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M100 52 q4 16 0 28 q-4 -12 0 -28Z" fill="#ffd94d"/>' + sparkle(140, 36, 0.85) + sparkle(58, 32, 0.65),
    dragon: (p) => '<path d="M38 92 Q52 52 92 56 Q128 60 132 38 Q150 30 162 44 Q150 58 132 56 Q138 84 104 94 Q64 104 38 92Z" fill="#2fa36b"/>' +
      '<path d="M52 88 Q84 96 112 86" fill="none" stroke="#ffe9b8" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M66 58 L58 40 L76 50 M96 54 L92 34 L108 48" fill="#1f7a4d"/>' +
      '<circle cx="146" cy="42" r="4.6" fill="#fff"/><circle cx="147" cy="42" r="2.4" fill="#2b2118"/>' +
      '<path d="M158 50 q14 2 18 -8 M156 56 q12 6 20 0" stroke="#ffd94d" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M138 30 L132 14 M148 30 L148 12" stroke="#d9a514" stroke-width="4.6" stroke-linecap="round"/>' +
      flame(168, 66, 0.62) + dumpling(66, 92, 0.85, "#fff3da", "#d9b98a"),
    scroll: (p) => '<rect x="56" y="26" width="88" height="68" rx="7" fill="#fff3da" stroke="#d9b98a" stroke-width="3"/>' +
      '<rect x="48" y="20" width="104" height="13" rx="6.5" fill="#8a5a2e"/><rect x="48" y="90" width="104" height="13" rx="6.5" fill="#8a5a2e"/>' +
      '<path d="M70 46 L130 46 M70 60 L122 60 M70 74 L128 74" stroke="#b9823c" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="126" cy="82" r="9" fill="#c9402f"/><path d="M122 82 l3 3 l6 -6" stroke="#fff3da" stroke-width="2.6" fill="none"/>',
    moonBanquet: (p) => '<circle cx="142" cy="34" r="20" fill="#fff3cf"/><circle cx="134" cy="28" r="4" fill="#e8d5ae"/>' +
      '<circle cx="148" cy="42" r="3" fill="#e8d5ae"/>' + sparkle(56, 30, 0.8, "#ffe98a") + sparkle(92, 22, 0.6, "#ffe98a") +
      plate(92, 92, 140) + dumpling(64, 78, 1.0, "#fff3da", "#d9b98a") +
      bowl(112, 66, 66, "#3d4a66", "#2b3650", "#7d8fb0") + leaf(140, 80, 30, 0.72, "#7d8fb0"),
    goldenDumpling: (p) => plate(100, 94, 126) + dumpling(100, 68, 1.65, "#ffd94d", "#c47f1e") +
      sparkle(52, 40, 0.95) + sparkle(150, 34, 0.8) + sparkle(140, 66, 0.6) +
      '<circle cx="62" cy="92" r="9" fill="#f2b92e" stroke="#b8860b" stroke-width="2.4"/>' +
      '<circle cx="140" cy="94" r="9" fill="#f2b92e" stroke="#b8860b" stroke-width="2.4"/>',
    phoenix: (p) => bowl(100, 72, 112, "#2e6da8", "#1d4a75", "#ffe9b8") +
      '<path d="M100 66 Q76 40 52 44 Q74 54 80 66 Q64 60 52 68 Q78 78 100 70Z" fill="#e2483d"/>' +
      '<path d="M100 66 Q124 40 148 44 Q126 54 120 66 Q136 60 148 68 Q122 78 100 70Z" fill="#ff7a2e"/>' +
      '<circle cx="100" cy="58" r="11" fill="#f2b92e"/><path d="M110 56 L124 60 L110 65Z" fill="#e2483d"/>' +
      '<path d="M94 48 q-4 -12 4 -18 M102 47 q2 -12 10 -16" stroke="#e2483d" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="103" cy="56" r="2.4" fill="#2b2118"/>' + steam(72, 44, 0.6),
    banquet: (p) => crown(100, 40, 1.05) + plate(100, 96, 146) +
      dumpling(62, 84, 0.95, "#fff3da", "#d9b98a") + bowl(104, 74, 62, "#8c2f5c", "#6e2147", "#ffd9d2") +
      chili(140, 82, 26, 0.7) + sparkle(46, 52, 0.75) + sparkle(156, 48, 0.85),
    volcano: (p) => '<path d="M38 104 L82 44 L118 44 L162 104Z" fill="#574e3f"/>' +
      '<path d="M82 44 L118 44 L126 60 Q100 70 74 60Z" fill="#3d3650"/>' +
      '<path d="M92 52 Q96 74 88 92 M108 52 Q104 78 114 96" stroke="#ff7a2e" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="100" cy="46" rx="19" ry="6" fill="#ff9d2e"/>' + flame(100, 30, 0.95) +
      noodleSwirl(100, 100, 92, "#f2cd8a") + '<circle cx="66" cy="34" r="4" fill="#e2483d"/><circle cx="136" cy="28" r="4.6" fill="#e2483d"/>',
    jadeSoup: (p) => bowl(100, 62, 118, "#1f7a6d", "#14554c", "#bfe8c9") +
      leaf(78, 56, -24, 0.85) + leaf(104, 52, 10, 0.95) + leaf(128, 58, 34, 0.8) +
      '<circle cx="92" cy="64" r="4.4" fill="#fff"/><circle cx="118" cy="66" r="3.6" fill="#fff"/>' +
      steam(84, 46, 0.85) + steam(116, 44, 0.75) + sparkle(150, 34, 0.7, "#a8dcb0"),
    duck: (p) => plate(100, 94, 136) +
      '<path d="M52 88 Q54 56 96 52 Q138 54 146 82 Q120 96 88 94 Q60 94 52 88Z" fill="#a85a2e"/>' +
      '<path d="M64 66 Q96 56 130 68" fill="none" stroke="#d98a4a" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="142" cy="58" r="15" fill="#b96a36"/><path d="M154 56 L172 62 L154 68Z" fill="#f2b92e"/>' +
      '<circle cx="146" cy="54" r="2.8" fill="#2b2118"/>' +
      '<path d="M66 88 q10 -8 20 0 M96 90 q10 -8 20 0" stroke="#7a3b14" stroke-width="3.6" fill="none"/>',
    wings: (p) => plate(100, 94, 130) +
      '<g><path d="M62 84 Q52 58 78 52 Q98 58 92 80 Q76 92 62 84Z" fill="#c97a3a"/>' +
      '<path d="M104 86 Q96 56 124 50 Q146 58 138 82 Q120 94 104 86Z" fill="#b96a2e"/>' +
      '<path d="M66 66 Q78 60 88 66 M108 64 Q122 58 134 66" stroke="#f2cd8a" stroke-width="4.6" fill="none" stroke-linecap="round"/></g>' +
      citrus(142, 48, 15, "#e8a33d", "#ffd98f") + leaf(60, 50, -28, 0.7) + steam(100, 42, 0.65) +
      '<path d="M58 74 q10 -8 20 0 q10 8 20 0 M102 72 q10 -8 20 0 q8 6 16 1" fill="none" stroke="#ffd94d" stroke-width="4.4" stroke-linecap="round"/>' +
      '<g fill="#fff3da"><circle cx="74" cy="88" r="2.6"/><circle cx="96" cy="90" r="2.6"/><circle cx="120" cy="88" r="2.6"/></g>',
    leftovers: (p) => bowl(100, 64, 112, "#8a8f7d", "#666b58", "#b8bfa8") +
      '<path d="M66 62 q12 -10 24 -2 q12 -8 24 0 q10 -6 20 2" fill="none" stroke="#7d8a68" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="72" cy="40" r="3.4" fill="#574e3f"/><circle cx="128" cy="34" r="3" fill="#574e3f"/>' +
      '<path d="M66 34 q6 -6 12 0 M122 28 q6 -6 12 0" stroke="#8a8f7d" stroke-width="2.6" fill="none"/>' +
      '<path d="M84 48 q-4 -10 2 -16 M112 48 q-4 -10 2 -16" stroke="rgba(110,120,95,.7)" stroke-width="3.6" fill="none" stroke-linecap="round"/>',
    review: (p) => '<rect x="58" y="24" width="84" height="76" rx="8" fill="#fff8ec" stroke="#c9b18a" stroke-width="3" transform="rotate(-5 100 62)"/>' +
      '<path d="M100 36 l5.4 11 12 1.7 -8.7 8.5 2 12 -10.7 -5.6 -10.7 5.6 2 -12 -8.7 -8.5 12 -1.7Z" fill="#d8cfba" stroke="#9a8f7d" stroke-width="2.4"/>' +
      '<path d="M72 82 L128 82 M78 92 L122 92" stroke="#c9b18a" stroke-width="4.4" stroke-linecap="round"/>' +
      '<path d="M118 30 L104 52 L116 58 L100 84" fill="none" stroke="#8a4a3a" stroke-width="2.8"/>',
    cat: (p) => '<circle cx="100" cy="64" r="34" fill="#f2b92e"/>' +
      '<path d="M74 44 L68 18 L92 32 M126 44 L132 18 L108 32Z" fill="#f2b92e"/>' +
      '<path d="M76 40 L73 26 L86 34 M124 40 L127 26 L114 34Z" fill="#e07ba8"/>' +
      '<circle cx="87" cy="62" r="4.4" fill="#2b2118"/><circle cx="113" cy="62" r="4.4" fill="#2b2118"/>' +
      '<path d="M96 74 Q100 78 104 74 M100 74 L100 79" stroke="#8a4a3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M62 70 L80 72 M64 80 L80 77 M138 70 L120 72 M136 80 L120 77" stroke="#c47f1e" stroke-width="2.8" stroke-linecap="round"/>' +
      '<ellipse cx="132" cy="96" rx="13" ry="17" fill="#f2b92e" transform="rotate(-24 132 96)"/>' +
      '<circle cx="138" cy="84" r="5" fill="#e07ba8"/>',
    lantern: (p) => lanternMini(100, 58, 2.1, "#e2483d") + sparkle(58, 36, 0.8) + sparkle(144, 44, 0.65),
    kettle: (p) => '<path d="M64 66 Q62 96 84 102 L116 102 Q138 96 136 66 Q100 54 64 66Z" fill="#7cc4ff"/>' +
      '<path d="M64 72 L38 56 Q34 72 52 84Z" fill="#5aa8dd"/>' +
      '<path d="M136 70 q22 4 16 22 q-10 6 -18 -4" fill="none" stroke="#5aa8dd" stroke-width="7"/>' +
      '<path d="M76 58 Q100 34 124 58" fill="none" stroke="#2b4a66" stroke-width="6"/>' +
      '<circle cx="100" cy="56" r="7" fill="#2b4a66"/>' + steam(42, 50, 0.7),
    chopsticksArt: (p) => '<path d="M52 96 L140 24" stroke="#2fa36b" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M72 104 L156 38" stroke="#1f7a4d" stroke-width="8" stroke-linecap="round"/>' +
      dumpling(76, 84, 0.95, "#fff3da", "#d9b98a") + sparkle(150, 20, 0.8, "#a8dcb0"),
    banner: (p) => '<rect x="46" y="20" width="108" height="58" rx="8" fill="#c9402f"/>' +
      '<path d="M46 78 L66 96 L86 78 L106 96 L126 78 L146 96 L154 78Z" fill="#c9402f"/>' +
      '<circle cx="100" cy="49" r="17" fill="#ffd94d"/><circle cx="100" cy="49" r="10" fill="#e2483d"/>' +
      '<path d="M40 20 L160 20" stroke="#8a5a2e" stroke-width="6" stroke-linecap="round"/>',
    envelope: (p) => '<rect x="56" y="30" width="88" height="62" rx="9" fill="#c9402f"/>' +
      '<path d="M56 38 L100 68 L144 38" fill="none" stroke="#ffd94d" stroke-width="5"/>' +
      '<circle cx="100" cy="66" r="14" fill="#ffd94d"/><circle cx="100" cy="66" r="8" fill="#c9402f"/>' +
      sparkle(48, 26, 0.75) + sparkle(154, 30, 0.65),
    spoon: (p) => '<ellipse cx="84" cy="44" rx="24" ry="30" fill="#fff8ec" stroke="#d9c39a" stroke-width="3" transform="rotate(-24 84 44)"/>' +
      '<ellipse cx="84" cy="44" rx="15" ry="21" fill="#f2e4c4" transform="rotate(-24 84 44)"/>' +
      '<path d="M98 68 Q118 88 140 100" stroke="#e8d5ae" stroke-width="10" fill="none" stroke-linecap="round"/>' +
      '<path d="M66 34 q8 -10 20 -8" stroke="#7cc4ff" stroke-width="4" fill="none" stroke-linecap="round"/>',
    tin: (p) => '<rect x="66" y="38" width="68" height="64" rx="10" fill="#8c2f5c"/>' +
      '<rect x="60" y="28" width="80" height="16" rx="7" fill="#d9a514"/>' +
      '<rect x="78" y="56" width="44" height="30" rx="6" fill="#fff3da"/>' +
      '<path d="M88 78 q6 -14 12 -16 q6 2 12 16" fill="none" stroke="#c9402f" stroke-width="4" stroke-linecap="round"/>',
    ladle: (p) => '<path d="M118 44 L158 12" stroke="#4a4454" stroke-width="9" stroke-linecap="round"/>' +
      '<ellipse cx="96" cy="66" rx="38" ry="26" fill="#6e6580" transform="rotate(-28 96 66)"/>' +
      '<ellipse cx="96" cy="62" rx="29" ry="18" fill="#8d84a0" transform="rotate(-28 96 62)"/>' +
      '<ellipse cx="96" cy="60" rx="21" ry="12" fill="#c94f3d" transform="rotate(-28 96 60)"/>',
    mooncake: (p) => '<circle cx="100" cy="64" r="40" fill="#d98a3a" stroke="#a85f1e" stroke-width="4"/>' +
      '<circle cx="100" cy="64" r="30" fill="none" stroke="#b96f24" stroke-width="3.4"/>' +
      '<path d="M100 44 l5 10 11 1.6 -8 7.8 1.9 11 -9.9 -5.2 -9.9 5.2 1.9 -11 -8 -7.8 11 -1.6Z" fill="#f2b92e"/>' +
      '<g fill="#a85f1e"><circle cx="100" cy="30" r="3.4"/><circle cx="100" cy="98" r="3.4"/>' +
      '<circle cx="66" cy="64" r="3.4"/><circle cx="134" cy="64" r="3.4"/></g>',
    abacus: (p) => '<rect x="44" y="34" width="112" height="58" rx="8" fill="#8a5a2e"/>' +
      '<rect x="52" y="42" width="96" height="42" rx="5" fill="#fff3da"/>' +
      [58, 72, 86].map((y) => '<path d="M54 ' + y + " L146 " + y + '" stroke="#c9b18a" stroke-width="3"/>').join("") +
      '<g fill="#c9402f"><circle cx="72" cy="58" r="7"/><circle cx="90" cy="58" r="7"/><circle cx="122" cy="72" r="7"/>' +
      '<circle cx="80" cy="86" r="7"/><circle cx="98" cy="86" r="7"/><circle cx="116" cy="86" r="7"/></g>' +
      '<g fill="#2fa36b"><circle cx="132" cy="58" r="7"/><circle cx="66" cy="72" r="7"/></g>',
    ring: (p) => '<circle cx="100" cy="64" r="38" fill="none" stroke="#4a4454" stroke-width="15"/>' +
      '<circle cx="100" cy="64" r="38" fill="none" stroke="#ff7a2e" stroke-width="5" stroke-dasharray="42 197" stroke-linecap="round"/>' +
      flame(100, 64, 0.95),
    bellows: (p) => '<path d="M52 84 L128 44 L146 66 L84 104Z" fill="#c99a5e"/>' +
      '<path d="M62 88 L130 54 M74 96 L140 62" stroke="#a87a42" stroke-width="4"/>' +
      '<path d="M128 44 L158 30 M146 66 L170 62" stroke="#6e4a26" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M52 84 L30 96 L44 108 L84 104Z" fill="#8a5a2e"/>' +
      '<path d="M24 78 q-12 4 -16 14 M30 66 q-14 0 -22 8" stroke="#7cc4ff" stroke-width="4.4" fill="none" stroke-linecap="round"/>',
    ice: (p) => '<path d="M58 52 L142 52 L134 102 Q100 110 66 102Z" fill="#7cc4ff"/>' +
      '<path d="M58 52 L142 52 L140 68 L60 68Z" fill="#bfe4ff"/>' +
      '<g fill="#eaf7ff" stroke="#7cc4ff" stroke-width="2"><rect x="72" y="34" width="24" height="24" rx="5" transform="rotate(-12 84 46)"/>' +
      '<rect x="104" y="30" width="24" height="24" rx="5" transform="rotate(14 116 42)"/></g>' +
      '<path d="M76 80 l6 10 M92 78 l6 10 M108 80 l6 10" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>',
    rope: (p) => '<path d="M40 44 Q100 74 160 44" fill="none" stroke="#c9402f" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M40 44 Q100 74 160 44" fill="none" stroke="#ffd94d" stroke-width="3" stroke-dasharray="9 8"/>' +
      '<rect x="34" y="36" width="11" height="68" rx="5" fill="#8a5a2e"/><rect x="155" y="36" width="11" height="68" rx="5" fill="#8a5a2e"/>' +
      '<circle cx="39" cy="34" r="9" fill="#d9a514"/><circle cx="160" cy="34" r="9" fill="#d9a514"/>',
    spiceRack: (p) => '<rect x="46" y="88" width="108" height="10" rx="4" fill="#8a5a2e"/>' +
      '<rect x="46" y="44" width="108" height="9" rx="4" fill="#8a5a2e"/>' +
      [["#e2483d", 62], ["#e8a33d", 88], ["#4fae62", 114], ["#d9b62a", 138]].map(([c, x]) =>
        '<rect x="' + (x - 10) + '" y="62" width="20" height="27" rx="5" fill="' + c + '"/>' +
        '<rect x="' + (x - 11) + '" y="55" width="22" height="8" rx="3.4" fill="#4a4454"/>').join("") +
      [["#e07ba8", 76], ["#7d8fb0", 108]].map(([c, x]) =>
        '<rect x="' + (x - 10) + '" y="20" width="20" height="25" rx="5" fill="' + c + '"/>' +
        '<rect x="' + (x - 11) + '" y="13" width="22" height="8" rx="3.4" fill="#4a4454"/>').join(""),
    takeout: (p) => '<path d="M64 48 L136 48 L128 104 Q100 110 72 104Z" fill="#fff8ec" stroke="#d9c39a" stroke-width="3"/>' +
      '<path d="M64 48 L84 30 L100 44 L116 30 L136 48" fill="none" stroke="#c9b18a" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M78 48 Q100 24 122 48" fill="none" stroke="#b9823c" stroke-width="4"/>' +
      '<circle cx="100" cy="78" r="15" fill="#c9402f"/><path d="M92 78 q8 -8 16 0 q-8 8 -16 0Z" fill="#ffd94d"/>',
    star: (p) => '<path d="M100 18 l13 27 30 4.4 -21.7 21.1 5.1 29.8 L100 86.4 73.6 100.3 78.7 70.5 57 49.4 87 45Z" fill="#e2483d" stroke="#a82a20" stroke-width="3.4"/>' +
      '<path d="M100 34 l7 14.4 15.9 2.3 -11.5 11.2 2.7 15.8 L100 70.2 85.9 77.7 88.6 61.9 77.1 50.7 93 48.4Z" fill="#ffd94d"/>' +
      sparkle(52, 30, 0.8) + sparkle(150, 36, 0.7),
  };

  // Which scene each card wears. Every card id in data.js is listed, so
  // no two cards share a picture; upgraded forms keep the scene and gain
  // gold tier pips in the frame.
  const CARD_MOTIF = {
    wokToss: "wok", prepBoard: "board", chiliOil: "bottle", streetTea: "tea",
    scallionPancake: "pancake", pepperSkewer: "skewers", sourPlumSoup: "soup",
    honeyGlaze: "honey", smokedTofu: "tofu", garlicNoodles: "noodles",
    gingerBroth: "broth", limeSoda: "soda", sugarPeanuts: "peanuts",
    charcoalCorn: "corn", chiveDumplings: "dumplings", vinegarPeanuts: "peanuts",
    brownSugarBuns: "buns", sesameFlatbread: "flatbread", smokedEgg: "egg",
    chiliCrispEggs: "eggsPan", malaHotpot: "hotpot", knifeWork: "knife",
    bigAwning: "awning", secretSauce: "sauce", wokHei: "breath",
    candiedHaw: "hawthorn", oilSplash: "splash", miseEnPlace: "basket",
    secondStove: "stove", herbOilNoodles: "noodles", pickledRadish: "radish",
    honeyWalnuts: "walnuts", charcoalSkewers: "skewers", malaPeanuts: "peanuts",
    steamerBasket: "steamer", goldenSyrup: "syrup", dragonFeast: "dragon",
    grandmasRecipe: "scroll", midnightBanquet: "moonBanquet",
    goldenDumpling: "goldenDumpling", phoenixBroth: "phoenix",
    imperialBanquet: "banquet", volcanoNoodles: "volcano",
    jadeHerbSoup: "jadeSoup", smokedDuck: "duck", citrusGlazeWings: "wings",
    coldLeftovers: "leftovers", badReview: "review",
  };
  const RELIC_MOTIF = {
    copperWok: "wok", luckyCat: "cat", paperLantern: "lantern",
    chiliString: "hawthorn", teaKettle: "kettle", jadeChopsticks: "chopsticksArt",
    festivalBanner: "banner", ironStove: "stove", bambooSteamer: "steamer",
    redEnvelope: "envelope", porcelainSpoon: "spoon", saffronTin: "tin",
    castIronLadle: "ladle", mooncakeMold: "mooncake", dragonLantern: "dragon",
    goldenAbacus: "abacus", wokRing: "ring", bellows: "bellows",
    iceBucket: "ice", tastingSpoon: "spoon", queueRope: "rope",
    spiceRack: "spiceRack", takeoutBox: "takeout", redGuideStar: "star",
  };
  const EVENT_MOTIF = {
    rain: "soda", grandma: "scroll", festival: "lantern", cat: "cat",
    supplier: "basket", wallet: "envelope", stove: "stove", parade: "dragon",
    fortune: "star", rival2: "breath", criticScout: "review",
    ingredients: "basket", rest: "tea",
  };

  function archEmblem(arch) {
    if (!arch) return "";
    const glyph = arch === "SEAR" ? flame(0, 2, 0.42)
      : arch === "BANQUET" ? crown(0, 1, 0.44)
      : bowl(0, -3, 30, "#fff3da", "#ffe9c4", "#8fce6e");
    return '<g transform="translate(178 20)"><circle r="15" fill="' + ARCH[arch] +
      '" stroke="#fff3da" stroke-width="2.6"/>' + glyph + "</g>";
  }

  // The framed scene: flavor sky, lantern bokeh, wooden counter, the
  // motif itself, archetype emblem, rarity sparkles, upgrade pips.
  // Same vessel, different dish: accent garnishes keep look-alike cards
  // (three peanut dishes, two noodle bowls, two skewer plates) distinct.
  const ACCENT = {
    vinegarPeanuts: () => citrus(150, 44, 14, "#d9b62a", "#ffe98a"),
    malaPeanuts: () => chili(52, 52, -28, 0.8) + chili(150, 56, 30, 0.72) + flame(100, 30, 0.55),
    sugarPeanuts: () => sparkle(48, 40, 0.8) + sparkle(154, 46, 0.65),
    herbOilNoodles: () => leaf(52, 44, -30, 0.85) + leaf(150, 42, 32, 0.8),
    garlicNoodles: () => '<g fill="#fff8ec" stroke="#d9c39a" stroke-width="1.8">' +
      '<ellipse cx="54" cy="46" rx="8" ry="11"/><ellipse cx="148" cy="44" rx="8" ry="11"/></g>',
    charcoalSkewers: () => flame(52, 96, 0.62) + flame(150, 96, 0.62),
    pepperSkewer: () => chili(48, 40, -24, 0.7) + chili(154, 42, 26, 0.64),
    tastingSpoon: () => sparkle(140, 34, 0.9) + chili(56, 88, -30, 0.62),
    porcelainSpoon: () => leaf(140, 36, 28, 0.8) + steam(56, 84, 0.6),
    copperWok: () => sparkle(48, 38, 0.9, "#ffb59d") + sparkle(154, 44, 0.75),
    chiliString: () => chili(46, 58, -18, 0.78) + chili(156, 58, 20, 0.78),
    ironStove: () => flame(52, 96, 0.66) + flame(150, 96, 0.66),
    bambooSteamer: () => leaf(48, 42, -28, 0.8) + leaf(154, 42, 30, 0.8),
    dragonLantern: () => lanternMini(40, 44, 0.72, "#e2483d") + lanternMini(162, 44, 0.72, "#ffb340"),
    rain: () => '<g stroke="#7cc4ff" stroke-width="3.4" stroke-linecap="round">' +
      '<path d="M42 22 L34 44 M76 14 L68 36 M124 14 L116 36 M160 22 L152 44"/></g>',
    supplier: () => sparkle(48, 40, 0.85) + '<circle cx="154" cy="42" r="10" fill="#ffd94d" stroke="#b8860b" stroke-width="2.6"/>',
    ingredients: () => leaf(46, 44, -26, 0.85) + citrus(156, 44, 13, "#d9b62a", "#ffe98a"),
    festival: () => sparkle(44, 34, 0.95, "#ff8ac2") + sparkle(158, 30, 0.85, "#7cc4ff"),
    parade: () => sparkle(44, 36, 0.85, "#ffd94d") + flame(158, 44, 0.6),
    fortune: () => sparkle(46, 36, 0.9, "#b79cff") + sparkle(156, 42, 0.75, "#ffe98a"),
    grandma: () => leaf(48, 42, -24, 0.8) + sparkle(154, 38, 0.8, "#ffc2da"),
    cat: () => sparkle(48, 38, 0.8) + sparkle(154, 44, 0.65),
    wallet: () => '<circle cx="50" cy="42" r="10" fill="#ffd94d" stroke="#b8860b" stroke-width="2.6"/>' + sparkle(154, 40, 0.8),
    criticScout: () => sparkle(48, 38, 0.75, "#b79cff"),
    rival2: () => flame(46, 92, 0.62) + flame(156, 92, 0.62),
    rest: () => steam(52, 52, 0.7) + steam(150, 52, 0.7),
  };
  // Small deterministic hash so every card/relic/event scene composes a
  // little differently (lantern placement, bokeh, counter tone, motif
  // framing) even when two dishes share a vessel motif. No Math.random:
  // the same card always wears the same picture.
  function hashOf(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }
  function scene(motif, tag, arch, rarity, tier, label, accentId) {
    const p = FLAVOR[tag] || FLAVOR.none;
    const gid = "ca" + (++uid);
    const rare = rarity === "rare";
    const v = hashOf((accentId || motif) + ":" + motif);
    const v2 = hashOf(motif + ":" + (accentId || ""));
    const lanternCols = [p.main, "#ffb340", "#ffd94d", "#ff8ac2", "#7cc4ff"];
    const lx = 16 + v * 22, rx = 162 + v2 * 22;
    const counter = ["#6e4a26", "#5c3d2e", "#71563a", "#4a3a52"][Math.floor(v * 4) % 4];
    const motifShift = (v - 0.5) * 10, motifScale = 0.96 + v2 * 0.09;
    const bokeh = [0, 1, 2].map((i) => {
      const bx = 24 + ((v * 997 + i * 61) % 152), by = 16 + ((v2 * 613 + i * 29) % 52);
      return '<circle cx="' + bx.toFixed(0) + '" cy="' + by.toFixed(0) + '" r="' +
        (3 + ((v * 10 + i * 2.3) % 4)).toFixed(1) +
        '" fill="rgba(255,255,255,.4)"/>';
    }).join("");
    return '<svg class="card-art" viewBox="0 0 200 118" role="img" aria-label="' +
      label + ' illustration" preserveAspectRatio="xMidYMid slice">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + p.sky + '"/><stop offset=".72" stop-color="' +
      p.light + '"/><stop offset="1" stop-color="' + p.glow + '"/></linearGradient>' +
      '<radialGradient id="' + gid + 'g" cx=".5" cy=".52" r=".55">' +
      '<stop offset="0" stop-color="rgba(255,255,255,.85)"/>' +
      '<stop offset="1" stop-color="rgba(255,255,255,0)"/></radialGradient></defs>' +
      '<rect width="200" height="118" fill="url(#' + gid + ')"/>' +
      '<ellipse cx="100" cy="62" rx="86" ry="52" fill="url(#' + gid + 'g)"/>' +
      bokeh +
      lanternMini(lx, 24 + v2 * 10, 0.62 + v * 0.22, lanternCols[Math.floor(v * 5) % 5]) +
      lanternMini(rx, 26 + v * 10, 0.52 + v2 * 0.2, lanternCols[Math.floor(v2 * 5) % 5]) +
      lanternMini(38 + v2 * 26, 14, 0.42, "#ffd94d") +
      '<rect x="0" y="102" width="200" height="16" fill="' + counter + '"/>' +
      '<rect x="0" y="102" width="200" height="4" fill="rgba(255,230,180,.35)"/>' +
      '<g transform="translate(' + (100 + motifShift).toFixed(1) + ' 62) scale(' +
      motifScale.toFixed(3) + ') translate(-100 -62)">' +
      (MOTIFS[motif] || MOTIFS.broth)(p) + "</g>" +
      (ACCENT[accentId] ? ACCENT[accentId]() : "") +
      (rare ? sparkle(34, 66, 0.8) + sparkle(168, 78, 0.65) + sparkle(156, 52, 0.5) : "") +
      archEmblem(arch) +
      (tier ? '<g fill="#d9a514" stroke="#8a5a00" stroke-width="1.4">' +
        Array.from({ length: tier }, (_, i) =>
          '<path transform="translate(' + (18 + i * 17) + ' 100) scale(.72)" d="M0 -11 L2.6 -2.6 L11 0 L2.6 2.6 L0 11 L-2.6 2.6 L-11 0 L-2.6 -2.6Z"/>'
        ).join("") + "</g>" : "") +
      "</svg>";
  }

  function cardArt(c) {
    const baseId = String(c.id).replace(/\+{1,2}$/, "");
    return scene(CARD_MOTIF[baseId] || "broth", c.tag, c.arch, c.rarity, c.tier, c.name, baseId);
  }
  function relicArt(id, r) {
    return scene(RELIC_MOTIF[id] || "star", "oil", null, r.rarity, 0, r.name, id);
  }
  const EVENT_TAG = { rain: "smoke", grandma: "sweet", festival: "chili", cat: "sweet",
    supplier: "oil", wallet: "sweet", stove: "chili", parade: "herb", fortune: "smoke",
    rival2: "chili", criticScout: "smoke", ingredients: "herb", rest: "herb" };
  function eventArt(e) {
    return scene(EVENT_MOTIF[e.id] || "lantern", EVENT_TAG[e.id] || "oil",
      null, "uncommon", 0, e.title, e.id);
  }

  // ---- inline HUD icons (drawn, 1em, currentColor where sensible) ----
  const ICONS = {
    flame: () => flame(0, 1, 0.52),
    heart: () => '<path d="M0 11 C-15 0 -17 -8 -10 -13 C-4 -16 0 -12 0 -8 C0 -12 4 -16 10 -13 C17 -8 15 0 0 11Z" fill="#ff6b5c"/>',
    coin: () => '<circle r="12" fill="#ffd94d" stroke="#b8860b" stroke-width="2.6"/><circle r="7.4" fill="none" stroke="#b8860b" stroke-width="2.2"/><path d="M-3.4 -3.4 L3.4 -3.4 L3.4 3.4 L-3.4 3.4Z" fill="#f2b92e"/>',
    deck: () => '<rect x="-11" y="-14" width="19" height="27" rx="3.4" fill="#fff3da" stroke="#b9823c" stroke-width="2.2" transform="rotate(-8)"/><rect x="-6" y="-14" width="19" height="27" rx="3.4" fill="#ffe9c4" stroke="#b9823c" stroke-width="2.2" transform="rotate(7)"/><circle cx="3" cy="-1" r="4.6" fill="#e2483d"/>',
    dice: () => '<rect x="-13" y="-13" width="26" height="26" rx="6" fill="#fff3da" stroke="#8a6a3a" stroke-width="2.4"/><g fill="#c9402f"><circle cx="-6" cy="-6" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="6" cy="-6" r="3"/><circle cx="-6" cy="6" r="3"/></g>',
    lantern: () => lanternMini(0, 0, 0.92, "#ff8a3d"),
    shield: () => '<path d="M0 -15 L13 -10 L13 2 Q13 12 0 16 Q-13 12 -13 2 L-13 -10Z" fill="#7cc4ff" stroke="#2e6da8" stroke-width="2.4"/><path d="M0 -15 L0 16" stroke="#2e6da8" stroke-width="2"/>',
    plate: () => '<circle r="14" fill="#fff8ec" stroke="#d9c39a" stroke-width="2.6"/><circle r="8.6" fill="none" stroke="#e8d5ae" stroke-width="2.2"/>',
    basket: () => '<path d="M-14 -2 L14 -2 L10 13 L-10 13Z" fill="#c99a5e"/><path d="M-12 4 L12 4 M-5 -2 L-3 13 M5 -2 L3 13" stroke="#a87a42" stroke-width="2.2"/><path d="M-9 -2 Q0 -16 9 -2" fill="none" stroke="#8a5a2e" stroke-width="3"/>',
    star: () => '<path d="M0 -15 L4.4 -5.4 L15 -4.4 L7.2 3 L9.6 13.4 L0 8 L-9.6 13.4 L-7.2 3 L-15 -4.4 L-4.4 -5.4Z" fill="#ffd94d" stroke="#b8860b" stroke-width="2"/>',
    trash: () => '<path d="M-10 -8 L10 -8 L8 14 L-8 14Z" fill="#9a8f7d"/><rect x="-12" y="-12" width="24" height="5" rx="2.4" fill="#6e6552"/><path d="M-4 -12 q0 -5 4 -5 q4 0 4 5" fill="none" stroke="#6e6552" stroke-width="3"/><path d="M-4 -2 L-3 9 M4 -2 L3 9" stroke="#6e6552" stroke-width="2.6"/>',
    target: () => '<circle r="14" fill="#fff3da"/><circle r="10" fill="#e2483d"/><circle r="6" fill="#fff3da"/><circle r="2.8" fill="#e2483d"/>',
    skull: () => '<path d="M-11 6 Q-13 -12 0 -14 Q13 -12 11 6 L7 6 L7 12 L-7 12 L-7 6Z" fill="#fff3da"/><circle cx="-5" cy="-2" r="3.4" fill="#2b2118"/><circle cx="5" cy="-2" r="3.4" fill="#2b2118"/><path d="M-3 12 L-3 7 M3 12 L3 7" stroke="#2b2118" stroke-width="2"/>',
    calendar: () => '<rect x="-13" y="-11" width="26" height="24" rx="4" fill="#fff3da" stroke="#b9823c" stroke-width="2.4"/><rect x="-13" y="-11" width="26" height="8" rx="4" fill="#e2483d"/><g fill="#b9823c"><circle cx="-6" cy="3" r="2.2"/><circle cx="1" cy="3" r="2.2"/><circle cx="8" cy="3" r="2.2"/><circle cx="-6" cy="9" r="2.2"/><circle cx="1" cy="9" r="2.2"/></g>',
    moon: () => '<path d="M10 -14 Q-12 -8 -10 4 Q-8 15 8 15 Q-4 8 -4 -2 Q-4 -11 10 -14Z" fill="#ffd94d"/>',
    trophy: () => '<path d="M-10 -14 L10 -14 L8 2 Q6 10 0 10 Q-6 10 -8 2Z" fill="#ffd94d" stroke="#b8860b" stroke-width="2.2"/><path d="M-10 -10 Q-19 -8 -14 2 Q-11 7 -7 5 M10 -10 Q19 -8 14 2 Q11 7 7 5" fill="none" stroke="#d9a514" stroke-width="3.2"/><rect x="-3" y="10" width="6" height="5" fill="#b8860b"/><rect x="-9" y="15" width="18" height="4" rx="2" fill="#8a5a00"/>',
    cart: () => '<path d="M-16 -12 L-11 -12 L-7 7 L13 7 L16 -6 L-9 -6" fill="none" stroke="#7cc4ff" stroke-width="3.4" stroke-linejoin="round"/><circle cx="-4" cy="13" r="3.6" fill="#7cc4ff"/><circle cx="11" cy="13" r="3.6" fill="#7cc4ff"/>',
    tea: () => cup(0, -4, 30, "#fff8ec", "#8fce6e") + steam(-5, -12, 0.55) + steam(6, -12, 0.5),
    envelope: () => '<rect x="-15" y="-11" width="30" height="22" rx="4" fill="#c9402f"/><path d="M-15 -7 L0 4 L15 -7" fill="none" stroke="#ffd94d" stroke-width="3"/><circle cy="5" r="4.6" fill="#ffd94d"/>',
    question: () => '<circle r="14" fill="#b79cff"/><path d="M-5 -6 Q-4 -12 1 -12 Q7 -12 6 -6 Q5 -2 0 0 L0 4" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><circle cy="9.4" r="2.4" fill="#fff"/>',
    camera: () => '<rect x="-15" y="-9" width="30" height="21" rx="5" fill="#3d3650"/><rect x="-7" y="-14" width="13" height="6" rx="2.6" fill="#3d3650"/><circle r="7" cy="1.6" fill="#7cc4ff"/><circle r="3.4" cy="1.6" fill="#174a75"/><circle cx="10" cy="-4.4" r="2" fill="#ffd94d"/>',
    pen: () => '<path d="M-4 14 L-9 2 L8 -15 L14 -9 L-2 8Z" fill="#c9a227"/><path d="M-4 14 L-2 8 L3 11Z" fill="#2b2118"/><path d="M6 -13 L12 -7" stroke="#8a5a00" stroke-width="2.6"/>',
    burst: () => '<path d="M0 -16 L3.6 -6 L14 -10 L7 -1 L16 3 L6 5 L10 15 L1 8 L-4 16 L-5 6 L-16 8 L-8 0 L-15 -7 L-5 -6Z" fill="#e2483d"/><circle r="4" fill="#ffd94d"/>',
    mountain: () => '<path d="M-16 13 L-5 -11 L2 0 L7 -7 L16 13Z" fill="#7d8fb0"/><path d="M-8 -5 L-5 -11 L-1 -4 L-4 -2 L-6 -4Z" fill="#fff"/>',
    sound: () => '<path d="M-14 -4 L-7 -4 L3 -13 L3 13 L-7 4 L-14 4Z" fill="#ffe6ae"/><path d="M8 -7 Q13 0 8 7 M12 -11 Q19 0 12 11" fill="none" stroke="#ffe6ae" stroke-width="3" stroke-linecap="round"/>',
    mute: () => '<path d="M-14 -4 L-7 -4 L3 -13 L3 13 L-7 4 L-14 4Z" fill="#9a8f7d"/><path d="M8 -6 L16 6 M16 -6 L8 6" stroke="#e2483d" stroke-width="3.4" stroke-linecap="round"/>',
    check: () => '<circle r="14" fill="#2fa36b"/><path d="M-7 0 L-2 6 L8 -6" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round"/>',
    clock: () => '<circle r="14" fill="#fff3da" stroke="#b9823c" stroke-width="2.6"/><path d="M0 -8 L0 0 L6 4" fill="none" stroke="#8a4a3a" stroke-width="3.2" stroke-linecap="round"/>',
    phone: () => '<rect x="-8" y="-15" width="16" height="30" rx="4" fill="#2b2118"/><rect x="-5.4" y="-11" width="10.8" height="19" rx="2" fill="#ff8ac2"/><circle cy="11.6" r="2" fill="#fff3da"/>',
    scissors: () => '<circle cx="-8" cy="10" r="5" fill="none" stroke="#c9d4e0" stroke-width="3.2"/><circle cx="8" cy="10" r="5" fill="none" stroke="#c9d4e0" stroke-width="3.2"/><path d="M-5 6 L10 -14 M5 6 L-10 -14" stroke="#c9d4e0" stroke-width="3.2" stroke-linecap="round"/>',
    book: () => '<path d="M0 -11 Q-8 -15 -15 -12 L-15 12 Q-8 9 0 13 Q8 9 15 12 L15 -12 Q8 -15 0 -11Z" fill="#fff3da" stroke="#b9823c" stroke-width="2.4"/><path d="M0 -11 L0 13" stroke="#b9823c" stroke-width="2.2"/>',
    up: () => '<path d="M0 -15 L11 -2 L4.6 -2 L4.6 14 L-4.6 14 L-4.6 -2 L-11 -2Z" fill="#8df0ae"/>',
    cake: () => '<rect x="-14" y="0" width="28" height="13" rx="3" fill="#e07ba8"/><path d="M-14 2 q4.6 6 9.3 0 q4.7 6 9.4 0 q4.6 6 9.3 0" fill="#fff3da"/><rect x="-2" y="-11" width="4" height="11" fill="#7cc4ff"/>' + flame(0, -15, 0.34),
    swords: () => '<path d="M-13 -14 L9 8 M13 -14 L-9 8" stroke="#c9d4e0" stroke-width="3.6" stroke-linecap="round"/><path d="M-13 -14 L-8 -9 M13 -14 L8 -9" stroke="#ffd94d" stroke-width="3.6"/><path d="M9 8 L13 13 M-9 8 L-13 13" stroke="#8a5a2e" stroke-width="4.4" stroke-linecap="round"/>',
    sparkle: () => sparkle(0, 0, 1.25),
    party: () => '<path d="M-4 14 L8 -12 L15 -6 L4 15Z" fill="#e07ba8"/><path d="M-2 6 L9 0 M1 11 L12 5" stroke="#ffd94d" stroke-width="3"/><circle cx="-10" cy="-10" r="3" fill="#7cc4ff"/><circle cx="-13" cy="2" r="2.6" fill="#ffd94d"/><circle cx="12" cy="-14" r="2.8" fill="#8df0ae"/>',
    map: () => '<path d="M-15 -10 L-5 -14 L5 -10 L15 -14 L15 10 L5 14 L-5 10 L-15 14Z" fill="#ffe9c4" stroke="#b9823c" stroke-width="2.4"/><path d="M-5 -14 L-5 10 M5 -10 L5 14" stroke="#d9b98a" stroke-width="2.2"/><path d="M-11 6 Q-2 -4 4 2 Q8 6 11 -6" fill="none" stroke="#c9402f" stroke-width="2.6" stroke-dasharray="4 3.4"/>',
    chef: () => '<path d="M-13 2 Q-17 -9 -7 -11 Q-5 -18 2 -16 Q11 -18 12 -10 Q19 -7 15 2Z" fill="#fff8ec" stroke="#d9c39a" stroke-width="2.2"/><rect x="-12" y="2" width="26" height="8" rx="3" fill="#fff3da" stroke="#d9c39a" stroke-width="2.2"/>',
    next: () => '<path d="M-13 -10 L1 0 L-13 10Z M1 -10 L15 0 L1 10Z" fill="#3a1d05"/>',
    bottle: () => '<path d="M-4 -15 L4 -15 L4 -9 Q10 -5 10 2 L10 12 Q10 15 6 15 L-6 15 Q-10 15 -10 12 L-10 2 Q-10 -5 -4 -9Z" fill="#c9402f" stroke="#7d1c14" stroke-width="2.2"/><rect x="-4.6" y="-17" width="9.2" height="4.4" rx="1.6" fill="#ffd94d"/><rect x="-6.4" y="1" width="12.8" height="8.6" rx="2" fill="#fff3da"/><circle cy="5.3" r="2.8" fill="#e2483d"/>',
    rain: () => '<path d="M-12 2 Q-16 -8 -6 -10 Q-3 -16 4 -14 Q13 -12 12 -4 Q16 2 9 3 L-8 3 Q-11 3 -12 2Z" fill="#aebdd4"/><path d="M-8 8 L-10 14 M0 8 L-2 14 M8 8 L6 14" stroke="#7cc4ff" stroke-width="3.2" stroke-linecap="round"/>',
    wind: () => '<path d="M-15 -6 L6 -6 Q13 -6 12 -11 Q11 -16 5 -15 M-15 2 L10 2 Q16 2 15 8 Q14 14 7 12 M-15 10 L-2 10" fill="none" stroke="#a8dcff" stroke-width="3.6" stroke-linecap="round"/>',
    fireworks: () => '<g stroke-linecap="round" stroke-width="3.2"><path d="M0 -15 L0 -6 M11 -11 L6 -4 M-11 -11 L-6 -4 M15 0 L7 0 M-15 0 L-7 0" stroke="#ffd94d"/><path d="M8 9 L4 4 M-8 9 L-4 4 M0 13 L0 6" stroke="#ff8ac2"/></g><circle r="3.2" fill="#fff3da"/><circle cx="-13" cy="12" r="2.4" fill="#7cc4ff"/><circle cx="13" cy="12" r="2.4" fill="#8df0ae"/>',
    play: () => '<path d="M-8 -13 L13 0 L-8 13Z" fill="currentColor"/>',
  };
  const FLAVOR_ICON = {
    chili: () => chili(0, 1, 18, 0.62),
    oil: () => '<path d="M0 -15 Q11 -2 11 6 Q11 15 0 15 Q-11 15 -11 6 Q-11 -2 0 -15Z" fill="#f2b92e"/><circle cx="-3.6" cy="6" r="3.4" fill="#ffe9ae"/>',
    herb: () => leaf(0, 0, 16, 0.85),
    sour: () => citrus(0, 0, 13.4, "#d9b62a", "#ffe98a"),
    sweet: () => '<path d="M-10 -4 Q-12 10 -5 14 L5 14 Q12 10 10 -4 Q0 -9 -10 -4Z" fill="#e8a33d"/><ellipse cy="-5" rx="10" ry="3.6" fill="#ffd94d"/><path d="M4 -6 L11 -15" stroke="#8a5a2e" stroke-width="3.6" stroke-linecap="round"/>',
    smoke: () => '<path d="M-9 12 Q-14 2 -6 -2 Q-12 -10 -4 -14 M3 13 Q-2 3 6 -1 Q0 -9 8 -13" fill="none" stroke="#aebdd4" stroke-width="4.2" stroke-linecap="round"/>',
  };
  const ARCH_ICON = {
    SEAR: () => flame(0, 1, 0.52),
    BROTH: () => bowl(0, -3, 30, "#fff3da", "#ffe9c4", "#8fce6e"),
    BANQUET: () => crown(0, 0, 0.5),
  };
  const wrap = (inner, cls) =>
    '<svg class="ic ' + (cls || "") + '" viewBox="-19 -19 38 38" aria-hidden="true">' + inner + "</svg>";
  const icon = (name, cls) => wrap((ICONS[name] || ICONS.sparkle)(), cls);
  const flavorIcon = (tag) => wrap((FLAVOR_ICON[tag] || ICONS.sparkle)(), "ic-flavor");
  const archIcon = (arch) => wrap((ARCH_ICON[arch] || ICONS.star)(), "ic-arch");

  return { cardArt, relicArt, eventArt, icon, flavorIcon, archIcon,
           motifCount: Object.keys(CARD_MOTIF).length };
})();
