// audio.js — procedural WebAudio for Lantern Wok: pentatonic plucks over a
// soft market murmur, plus sizzle/thock/chime SFX. No audio files, no network.
"use strict";

const Audio2 = (() => {
  let ctx = null, master = null, muted = false, musicTimer = null, step = 0;
  const SCALE = [262, 294, 330, 392, 440, 523, 587, 659]; // C major pentatonic-ish

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      startMusic();
      return true;
    } catch (e) { return false; }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || "sine"; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = "bandpass";
    filter.frequency.value = filterFreq || 3200; filter.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol || 0.12;
    src.connect(filter); filter.connect(g); g.connect(master); src.start(t);
  }

  // A lazy market loop: a plucked note most beats, a low gong now and then,
  // and a faint sizzle bed underneath like a wok that never quite cools.
  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!ctx || muted || document.hidden) return;
      step++;
      if (step % 16 === 0) tone(98, 2.4, "sine", 0.10);
      if (Math.random() < 0.72) {
        const note = SCALE[Math.floor(Math.random() * SCALE.length)];
        tone(note, 0.9, "triangle", 0.055);
        if (Math.random() < 0.25) tone(note * 2, 0.6, "sine", 0.02);
      }
      if (step % 4 === 0) noise(0.5, 0.012, 5200);
    }, 460);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    play() { tone(520, 0.12, "triangle", 0.10, 780); noise(0.18, 0.10, 4200); },
    hit(big) { noise(0.16, big ? 0.22 : 0.13, 1800); tone(big ? 140 : 190, 0.18, "square", 0.06, 70); },
    hurt() { tone(220, 0.25, "sawtooth", 0.07, 110); },
    block() { tone(340, 0.14, "sine", 0.10); tone(510, 0.18, "sine", 0.06); },
    combo() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.12), i * 70)); noise(0.5, 0.14, 6000); },
    coin() { tone(988, 0.12, "square", 0.05); setTimeout(() => tone(1319, 0.22, "square", 0.05), 80); },
    draw() { noise(0.09, 0.05, 2600); },
    turn() { tone(392, 0.2, "triangle", 0.08); },
    win() { [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.6, "triangle", 0.12), i * 130)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.7, "sine", 0.10), i * 200)); },
    click() { tone(660, 0.06, "triangle", 0.05); },
  };
})();
