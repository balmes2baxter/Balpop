// Enhanced Web Audio API Engine: Juicy Arcade SFX + Optional Dynamic Synthwave Pulse Beat
window.AudioEngine = (function () {
  let ctx = null;
  let sfxOn = true;
  let musicOn = false;
  let beatTimer = null;
  let step = 0;
  let currentWave = 1;

  const BASS_NOTES = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83]; // A2 C3 D3 E3

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, slide = null) {
    if (!sfxOn) return;
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  function tickMusic() {
    if (!musicOn) return;
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    const note = BASS_NOTES[step % BASS_NOTES.length];

    // Synth bass pulse
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(note, now);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420 + Math.min(currentWave, 8) * 65, now);

    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // Kick on even steps
    if (step % 2 === 0) {
      const k = c.createOscillator();
      const kg = c.createGain();
      k.type = 'sine';
      k.frequency.setValueAtTime(130, now);
      k.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      kg.gain.setValueAtTime(0.08, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      k.connect(kg);
      kg.connect(c.destination);
      k.start(now);
      k.stop(now + 0.12);
    }

    step++;
    const bpm = Math.min(156, 118 + (currentWave - 1) * 4);
    const intervalMs = (60 / bpm / 2) * 1000;
    beatTimer = setTimeout(tickMusic, intervalMs);
  }

  function startMusic() {
    stopMusic();
    if (!musicOn) return;
    tickMusic();
  }

  function stopMusic() {
    if (beatTimer) { clearTimeout(beatTimer); beatTimer = null; }
  }

  return {
    setWave(w) { currentWave = w; },
    isSfxOn: () => sfxOn,
    isMusicOn: () => musicOn,
    toggleSfx() { sfxOn = !sfxOn; return sfxOn; },
    toggleMusic() {
      musicOn = !musicOn;
      if (musicOn) startMusic(); else stopMusic();
      return musicOn;
    },
    startMusic,
    stopMusic,
    click() { tone(520, 0.05, 'triangle', 0.08, 690); },
    orb(mult = 1) {
      const f = 430 + Math.min(mult, 12) * 42;
      tone(f, 0.1, 'sine', 0.12, f * 1.28);
    },
    graze() {
      tone(920, 0.065, 'square', 0.045, 1320);
    },
    emp() {
      tone(160, 0.36, 'sawtooth', 0.15, 680);
      setTimeout(() => tone(540, 0.25, 'sine', 0.11, 110), 50);
    },
    overdrive() {
      [330, 440, 554, 659, 880].forEach((f, i) => {
        setTimeout(() => tone(f, 0.16, 'triangle', 0.13, f * 1.15), i * 48);
      });
    },
    smash() {
      tone(280, 0.1, 'square', 0.09, 520);
    },
    shieldBreak() {
      tone(620, 0.18, 'sawtooth', 0.13, 180);
    },
    powerup() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'sine', 0.12), i * 50));
    },
    bossHit() {
      tone(190, 0.18, 'sawtooth', 0.14, 95);
      setTimeout(() => tone(480, 0.16, 'triangle', 0.12, 740), 70);
    },
    overtake() {
      tone(659, 0.09, 'triangle', 0.11);
      setTimeout(() => tone(987, 0.16, 'triangle', 0.13), 70);
    },
    buy() {
      tone(587, 0.09, 'sine', 0.12);
      setTimeout(() => tone(880, 0.16, 'sine', 0.14), 65);
    },
    gameOver() {
      tone(300, 0.2, 'sawtooth', 0.12, 190);
      setTimeout(() => tone(190, 0.35, 'sawtooth', 0.12, 95), 170);
    }
  };
})();
