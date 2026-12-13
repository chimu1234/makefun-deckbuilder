// fx.js — juice playback for Lantern Wok: banners, floating numbers,
// combo spark bursts, shockwave, screen shake, hit-flash and lunges.
// The engine queues events; this module plays them, tiered by size.
"use strict";

const Fx = (() => {
  const $ = (sel) => document.querySelector(sel);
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
    // Cap live floaters: a huge combo turn must not stack DOM without bound.
    while (box.children.length > 40) box.firstChild.remove();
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
      el.innerHTML = CardArt.icon(["sparkle", "flame", "star"][i % 3]);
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
    const screenAtQueue = s.screen;
    events.forEach((e, i) => {
      setTimeout(() => {
        // Battle-anchored juice does not follow the player to the next
        // screen (a winning combo must not float "Blocked!" over the
        // end screen). Banners still play: the end banner is queued last.
        if (s.screen !== screenAtQueue && e.type !== "banner") return;
        // On the end/reward screen only that screen's own banner plays;
        // the winning combo's banner must not headline the ending.
        if (e.type === "banner" && s.screen === "end" &&
            !/LEGENDARY|DARK/.test(e.text)) return;
        if (e.type === "banner" && s.screen === "reward" &&
            !/SERVICE COMPLETE|CLEARED/.test(e.text)) return;
        if (e.type === "float") floater(e.where, e.text, e.cls);
        else if (e.type === "banner") banner(e.text);
        else if (e.type === "combo") {
          banner(e.name + "!");
          const wok = document.querySelector(".wok");
          if (wok) {
            wok.classList.remove("flare"); void wok.offsetWidth; wok.classList.add("flare");
            burst(wok);
            const ring = document.createElement("div");
            ring.className = "shockwave";
            const r = wok.getBoundingClientRect();
            ring.style.left = (r.left + r.width / 2) + "px";
            ring.style.top = (r.top + r.height * 0.42) + "px";
            $("#floaters").appendChild(ring);
            setTimeout(() => ring.remove(), 650);
            const scr = $("#screen");
            if (scr.animate) scr.animate(
              [{ transform: "scale(1)" }, { transform: "scale(1.012)", offset: 0.35 },
               { transform: "scale(1)" }],
              { duration: 190, easing: "cubic-bezier(.2,1.4,.4,1)" });
          }
          Audio2.combo();
        }
        else if (e.type === "shake") {
          const app = $("#app");
          app.style.setProperty("--shake", (4 + (e.power || 0.5) * 9).toFixed(1) + "px");
          app.classList.remove("shaking"); void app.offsetWidth; app.classList.add("shaking");
          Audio2.hurt();
        } else if (e.type === "hit") {
          const el = document.getElementById("cust-" + e.where);
          if (el) { el.classList.remove("hit-flash"); void el.offsetWidth; el.classList.add("hit-flash"); }
          Audio2.hit(e.power > 0.6);
        } else if (e.type === "satisfied") {
          Audio2.coin();
          const el = document.getElementById("cust-" + e.where);
          if (el) burst(el);
        }
        else if (e.type === "turn") { /* quiet */ }
        else if (e.type === "play") { Audio2.play(); }
        else if (e.type === "enemyAct") {
          const el = document.getElementById("cust-" + e.where);
          if (el) { el.classList.remove("lunging"); void el.offsetWidth; el.classList.add("lunging"); }
        }
      }, Math.min(i * 130, 900));
    });
    return events;
  }

  return { banner, floater, burst, playFx };
})();
