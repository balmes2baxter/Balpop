// HYPER PULSE v2.1 — Ultra-Optimized 60-120 FPS Engine with Juicy Bubble-Pop Animations
window.HyperPulseEngine = (function () {
  const W = 580;
  const H = 500;
  const MAX_BUBBLES = 180;
  // FAIR COMPETITIVE STANDARD: identical physics & top speed across Mouse, Keyboard, Tablet & Mobile Joystick
  const BASE_SPEED = 310;
  const OD_SPEED = 355;
  const ACCEL_RATE = 18;

  const WAVE_THEMES = [
    { grid: 'rgba(0, 245, 160, 0.07)', accent: '#00f5a0' },
    { grid: 'rgba(0, 240, 255, 0.07)', accent: '#00f0ff' },
    { grid: 'rgba(168, 85, 247, 0.08)', accent: '#a855f7' },
    { grid: 'rgba(255, 183, 3, 0.08)', accent: '#ffb703' },
    { grid: 'rgba(255, 56, 100, 0.09)', accent: '#ff3864' }
  ];

  // Offscreen sprite caches (eliminates slow ctx.shadowBlur in hot loop!)
  const glowCache = {};
  const gridCache = {};

  function getGlow(color) {
    if (glowCache[color]) return glowCache[color];
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(48, 48, 4, 48, 48, 46);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color + '88');
    grad.addColorStop(1, color + '00');
    g.fillStyle = grad;
    g.fillRect(0, 0, 96, 96);
    glowCache[color] = c;
    return c;
  }

  function getGridCanvas(color) {
    if (gridCache[color]) return gridCache[color];
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.strokeStyle = color;
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 40; x < W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H); }
    for (let y = 40; y < H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    gridCache[color] = c;
    return c;
  }

  function drawGlow(g, x, y, radius, color, alpha = 0.75) {
    const sp = getGlow(color);
    g.globalAlpha = alpha;
    g.drawImage(sp, x - radius, y - radius, radius * 2, radius * 2);
    g.globalAlpha = 1;
  }

  let canvas, ctx;
  let callbacks = {};
  let mode = 'classic';
  let rng = Math.random;
  let mods = null;
  let skin = null;

  let state = 'idle';
  let rafId = null;
  let lastTime = 0;
  let clock = 0;

  // Starfield
  const stars = Array.from({ length: 38 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 1 + Math.random() * 1.6,
    sp: 22 + Math.random() * 44,
    a: 0.22 + Math.random() * 0.48
  }));

  let player = null;
  let targetPos = null;
  let keys = {};
  let joystick = { x: 0, y: 0 };
  let moveVel = { x: 0, y: 0 };

  let orbs = [];
  let hazards = [];
  let lasers = [];
  let powerups = [];
  let boss = null;

  // Bubbly Visual Effects
  let bubbles = [];      // Glossy pop bubbles & sparks
  let shockwaves = [];   // Expanding glossy bubble rings
  let flashDiscs = [];   // Instant bright pop core discs
  let grazeArcs = [];    // Electric cyan arcs on near-miss
  let popups = [];       // Elastic bouncy score popups

  // Metrics & timers
  let score = 0;
  let survAcc = 0;
  let elapsed = 0;
  let wave = 1;
  let prevWave = 1;
  let mult = 1;
  let multTimer = 0;
  let empCharge = 100;
  let odCharge = 0;
  let odActive = 0;
  let slowmoTime = 0;
  let superMagnetTime = 0;

  let spawnTimer = 0;
  let orbTimer = 0;
  let laserTimer = 3.8;
  let powerupTimer = 8.5;
  let shakeTime = 0;
  let shakePower = 0;
  let hitstop = 0;
  let arenaZoom = 1;
  let flashAlpha = 0;
  let flashColor = '#ffffff';
  let damageVignette = 0;   // Bold pulsing crimson damage border around arena
  let impactMarker = null;  // { x, y, life, fatal } unmistakable red X crash starburst
  let dyingTimer = 0;       // 0.55s dramatic death reveal before Game Over modal
  let pendingGameOver = null;

  let revivedOnce = false;
  let runStats = { orbs: 0, grazes: 0, kills: 0, overdrives: 0 };
  // Anti-cheat integrity state (closure-protected)
  let runWallStart = 0;
  let runPausedWallMs = 0;
  let pauseWallStart = 0;
  let speedhackStrikes = 0;
  let scoreSalt = 0x5a3c91;
  let shadowScore = 0;
  let bossKills = 0;

  // --- JUICY BUBBLE FX HELPERS ---
  function kickShipPop(boost = 1.48) {
    if (!player) return;
    player.scale = Math.max(player.scale, boost);
    player.scaleVel = 3.2;
  }

  function kickArenaPulse(zoom = 1.032, shake = 0.16, power = 9) {
    arenaZoom = Math.max(arenaZoom, zoom);
    shakeTime = Math.max(shakeTime, shake);
    shakePower = Math.max(shakePower, power);
  }

  function spawnBubbleBurst(x, y, colors, count = 14, opts = {}) {
    const speedMin = opts.speedMin || 65;
    const speedMax = opts.speedMax || 250;
    const rMin = opts.rMin || 4;
    const rMax = opts.rMax || 13;
    const hollowRatio = opts.hollowRatio !== undefined ? opts.hollowRatio : 0.65;

    for (let i = 0; i < count; i++) {
      if (bubbles.length >= MAX_BUBBLES) bubbles.shift();
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      const col = Array.isArray(colors) ? colors[i % colors.length] : colors;
      bubbles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: rMin + Math.random() * (rMax - rMin),
        maxR: (rMin + Math.random() * (rMax - rMin)) * 1.35,
        color: col,
        hollow: Math.random() < hollowRatio,
        wobble: Math.random() * Math.PI * 2,
        life: 1,
        decay: 1.55 + Math.random() * 0.95
      });
    }
  }

  function spawnRing(x, y, startR, maxR, color, lineWidth = 5, fillAlpha = 0.16, speed = 0.24) {
    shockwaves.push({
      x, y,
      r: startR,
      maxR,
      color,
      lw: lineWidth,
      fillAlpha,
      speed,
      alpha: 1
    });
  }

  function spawnFlashDisc(x, y, r, color) {
    flashDiscs.push({ x, y, r, maxR: r, color, alpha: 0.95 });
  }

  function spawnOrbPopFX(x, y, multVal) {
    // Super noticeable glossy golden bubble pop!
    spawnFlashDisc(x, y, 24, '#ffffff');
    spawnRing(x, y, 8, 66, '#fde047', 5.5, 0.22, 0.24);
    spawnRing(x, y, 4, 44, '#ffffff', 3, 0, 0.3);
    spawnBubbleBurst(x, y, ['#fde047', '#ffb703', '#00f5a0', '#ffffff'], 14, {
      speedMin: 75, speedMax: 240, rMin: 4.5, rMax: 12, hollowRatio: 0.72
    });
    kickShipPop(1.52);
    kickArenaPulse(1.018, 0.08, 4.5);
  }

  function spawnExplosionFX(x, y, color = '#ff3864', big = false) {
    const scale = big ? 1.55 : 1;
    spawnFlashDisc(x, y, 30 * scale, '#ffffff');
    spawnRing(x, y, 10, 82 * scale, color, 6 * scale, 0.24, 0.22);
    spawnRing(x, y, 6, 54 * scale, '#fde047', 3.5, 0, 0.28);
    spawnBubbleBurst(x, y, [color, '#fde047', '#00f0ff', '#ffffff'], big ? 26 : 16, {
      speedMin: 80 * scale,
      speedMax: 300 * scale,
      rMin: 5 * scale,
      rMax: 14 * scale,
      hollowRatio: 0.68
    });
    kickArenaPulse(big ? 1.04 : 1.022, big ? 0.22 : 0.11, big ? 11 : 6);
  }

  function spawnPopup(x, y, text, color = '#00f5a0', size = 18) {
    popups.push({
      x: Math.max(66, Math.min(W - 66, x)),
      y: Math.max(30, Math.min(H - 22, y)),
      text, color, size,
      life: 1,
      age: 0
    });
  }

  function addScore(pts) {
    if (!Number.isFinite(pts) || pts <= 0) return;
    const odMult = odActive > 0 ? 2 : 1;
    const gain = Math.min(8000, pts * odMult);
    score += gain;
    shadowScore = Math.floor(score) ^ scoreSalt;
  }

  function validateRunIntegrity() {
    const cleanScore = Math.floor(score);
    const shadowOk = (cleanScore ^ scoreSalt) === shadowScore;
    const wallSec = Math.max(0.5, (Date.now() - runWallStart - runPausedWallMs) / 1000);
    // Reject obvious speedhacks (game clock running >1.35x faster than real wall clock)
    const clockDriftRatio = elapsed / wallSec;
    const speedOk = speedhackStrikes < 4 && clockDriftRatio <= 1.35;
    // Theoretical maximum score ceiling based on verified run telemetry
    const maxTheoretical =
      Math.ceil(elapsed * 24 * 24) +
      runStats.orbs * 1250 +
      runStats.grazes * 1850 +
      runStats.kills * 1850 +
      bossKills * 6500 +
      500;
    const scoreOk = cleanScore >= 0 && cleanScore <= maxTheoretical;
    return {
      valid: shadowOk && speedOk && scoreOk,
      wallSec: Number(wallSec.toFixed(2)),
      elapsedSec: Number(elapsed.toFixed(2)),
      bossKills
    };
  }

  function addOverdrive(amount) {
    if (odActive > 0) return;
    odCharge = Math.min(100, odCharge + amount * mods.odGain);
    if (odCharge >= 100) activateOverdrive();
  }

  function activateOverdrive() {
    odCharge = 0;
    odActive = mods.odDuration;
    runStats.overdrives++;
    hitstop = 0.04;
    flashAlpha = 0.34;
    flashColor = '#ffb703';
    spawnFlashDisc(player.x, player.y, 64, '#fde047');
    spawnRing(player.x, player.y, 18, 250, '#ffb703', 8, 0.22, 0.18);
    spawnRing(player.x, player.y, 10, 170, '#ffffff', 4, 0, 0.25);
    spawnBubbleBurst(player.x, player.y, ['#fde047', '#ffb703', '#ff3864', '#ffffff'], 28, {
      speedMin: 110, speedMax: 340, rMin: 6, rMax: 16, hollowRatio: 0.75
    });
    kickShipPop(1.75);
    kickArenaPulse(1.048, 0.28, 12);
    window.AudioEngine.overdrive();
    spawnPopup(player.x, player.y - 30, '🔥 ¡HYPER OVERDRIVE x2!', '#fde047', 22);
    callbacks.onBanner && callbacks.onBanner('🔥 HYPER OVERDRIVE · PUNTOS x2 + CHOQUE DESTRUCTOR');
  }

  function spawnOrb(forcedX = null, forcedY = null) {
    const pad = 42;
    let x = forcedX !== null ? forcedX : pad + rng() * (W - pad * 2);
    let y = forcedY !== null ? forcedY : pad + rng() * (H - pad * 2);
    if (forcedX === null && Math.hypot(x - player.x, y - player.y) < 75) {
      x = W - x;
      y = H - y;
    }
    orbs.push({ x, y, r: 12, life: 10.5, pulse: rng() * Math.PI * 2, spawnScale: 0.15 });
  }

  function spawnPowerup() {
    const pad = 55;
    const roll = rng();
    const kind = roll < 0.38 ? 'shield' : roll < 0.72 ? 'magnet' : 'slowmo';
    powerups.push({
      kind,
      x: pad + rng() * (W - pad * 2),
      y: pad + rng() * (H - pad * 2),
      r: 15,
      life: 11,
      pulse: 0,
      spawnScale: 0.15
    });
  }

  function spawnHazard() {
    const edge = Math.floor(rng() * 4);
    let x, y;
    if (edge === 0) { x = rng() * W; y = -16; }
    else if (edge === 1) { x = W + 16; y = rng() * H; }
    else if (edge === 2) { x = rng() * W; y = H + 16; }
    else { x = -16; y = rng() * H; }

    let type = 'dart';
    const r = rng();
    if (wave >= 3 && r < 0.22) type = 'seeker';
    else if (wave >= 2 && r < 0.45) type = 'mine';

    const ang = Math.atan2(player.y - y, player.x - x);
    const spread = (rng() - 0.5) * (type === 'mine' ? 1.05 : 0.38);
    const speed = type === 'mine'
      ? 115 + wave * 11
      : type === 'seeker'
        ? 135 + wave * 13
        : 185 + wave * 20 + rng() * 65;

    hazards.push({
      type,
      x, y,
      vx: Math.cos(ang + spread) * speed,
      vy: Math.sin(ang + spread) * speed,
      r: type === 'mine' ? 14 : type === 'seeker' ? 11.5 : 9.5,
      bounces: type === 'mine' ? 3 : 0,
      grazed: false,
      age: 0
    });
  }

  function spawnLaser(forceCross = false) {
    const makeOne = (horizontal) => ({
      horizontal,
      pos: horizontal ? 50 + rng() * (H - 100) : 50 + rng() * (W - 100),
      warnTime: Math.max(0.72, 1.18 - wave * 0.04),
      fireTime: 0.32,
      state: 'warn',
      grazed: false
    });
    if (forceCross || (wave >= 5 && rng() < 0.34)) {
      lasers.push(makeOne(true));
      lasers.push(makeOne(false));
    } else {
      lasers.push(makeOne(rng() < 0.5));
    }
  }

  function spawnBoss() {
    boss = {
      x: W / 2,
      y: 115,
      r: 30,
      hp: 3,
      maxHp: 3,
      phase: 0,
      shootTimer: 1.4,
      nodes: [
        { angle: 0, alive: true },
        { angle: (Math.PI * 2) / 3, alive: true },
        { angle: (Math.PI * 4) / 3, alive: true }
      ]
    };
    spawnRing(W / 2, 115, 16, 130, '#ff3864', 6, 0.18, 0.2);
    callbacks.onBanner && callbacks.onBanner('☢️ ¡NÚCLEO JEFE! ATRAPA SUS 3 NODOS CIAN O USA EMP');
  }

  function triggerWaveEvent(w) {
    if (w === 3 || w === 7 || w === 11) {
      callbacks.onBanner && callbacks.onBanner('🌟 ¡LLUVIA DE ORBES! SUBE TU MULTIPLICADOR');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const ox = W / 2 + Math.cos(a) * 145;
        const oy = H / 2 + Math.sin(a) * 145;
        spawnOrb(ox, oy);
        spawnRing(ox, oy, 4, 34, '#fde047', 3, 0.1, 0.25);
      }
    } else if ((w === 4 || w === 8 || w === 12) && !boss) {
      spawnBoss();
    } else if (w === 5 || w === 10) {
      callbacks.onBanner && callbacks.onBanner('⚡ ¡TORMENTA LÁSER! CUIDADO CON LAS CRUCES');
      spawnLaser(true);
    }
  }

  function damageBoss(reason = 'NODO') {
    if (!boss) return;
    boss.hp--;
    hitstop = 0.04;
    window.AudioEngine.bossHit();
    spawnExplosionFX(boss.x, boss.y, '#00f0ff', true);

    if (boss.hp <= 0) {
      bossKills++;
      const reward = 800 * Math.max(1, Math.min(mult, 4));
      addScore(reward);
      runStats.kills += 5;
      flashAlpha = 0.36;
      flashColor = '#00f5a0';
      spawnExplosionFX(boss.x, boss.y, '#fde047', true);
      spawnRing(boss.x, boss.y, 24, 340, '#00f5a0', 9, 0.22, 0.16);
      spawnPopup(boss.x, boss.y, `💥 ¡JEFE DESTRUIDO! +${reward}`, '#fde047', 22);
      hazards.forEach((h) => spawnExplosionFX(h.x, h.y, '#ff3864', false));
      hazards = [];
      boss = null;
      window.PlatformSDK && window.PlatformSDK.happytime();
      callbacks.onBanner && callbacks.onBanner('🏆 ¡NÚCLEO JEFE ELIMINADO!');
    } else {
      spawnPopup(boss.x, boss.y - 26, `💥 ${reason}! (${boss.hp} HP)`, '#00f0ff', 18);
    }
  }

  function triggerEMP() {
    if (state !== 'playing' || empCharge < 100) return;
    empCharge = 0;
    window.AudioEngine.emp();
    const radius = mods.empRadius;

    // Giant glossy cyan bubble dome blast!
    spawnFlashDisc(player.x, player.y, 58, '#00f0ff');
    spawnRing(player.x, player.y, 18, radius, '#00f0ff', 9, 0.22, 0.22);
    spawnRing(player.x, player.y, 12, radius * 0.72, '#00f5a0', 4.5, 0, 0.28);
    spawnBubbleBurst(player.x, player.y, ['#00f0ff', '#00f5a0', '#ffffff'], 24, {
      speedMin: 120, speedMax: 340, rMin: 5, rMax: 15, hollowRatio: 0.78
    });
    kickShipPop(1.65);
    kickArenaPulse(1.038, 0.24, 11);

    let killed = 0;
    hazards = hazards.filter((h) => {
      if (Math.hypot(h.x - player.x, h.y - player.y) <= radius) {
        spawnExplosionFX(h.x, h.y, '#00f0ff', false);
        killed++;
        return false;
      }
      return true;
    });

    if (boss && Math.hypot(boss.x - player.x, boss.y - player.y) <= radius + boss.r) {
      damageBoss('IMPACTO EMP');
    }

    if (killed > 0) {
      runStats.kills += killed;
      if (killed >= 4) hitstop = 0.038;
      const pts = killed * 45 * mult;
      addScore(pts);
      addOverdrive(killed * 5);
      spawnPopup(player.x, player.y - 28, `⚡ EMP x${killed}! +${Math.round(pts)}`, '#00f0ff', 21);
    } else {
      spawnPopup(player.x, player.y - 24, '⚡ ¡PULSO EMP!', '#00f0ff', 18);
    }
  }

  function takeHit(hx = null, hy = null) {
    if (player.invuln > 0) return;
    const ix = hx !== null ? (player.x + hx) / 2 : player.x;
    const iy = hy !== null ? (player.y + hy) / 2 : player.y;

    if (player.shields > 0) {
      player.shields--;
      player.invuln = 1.65 + mods.invulnBonus;
      hitstop = 0.09;
      flashAlpha = 0.42;
      flashColor = '#ff1e4d';
      damageVignette = 1.0;
      impactMarker = { x: ix, y: iy, life: 1.0, fatal: false };
      kickArenaPulse(1.048, 0.32, 16);
      window.AudioEngine.shieldBreak();
      spawnExplosionFX(ix, iy, '#ff1e4d', true);
      spawnRing(player.x, player.y, 14, 150, '#00f0ff', 7, 0.18, 0.22);
      hazards = hazards.filter((h) => Math.hypot(h.x - player.x, h.y - player.y) > 155);
      spawnPopup(ix, iy - 28, '⚠️ ¡GOLPE! ESCUDO ROTO', '#ff4d6d', 20);
      return;
    }

    // Fatal bad hit: 0.55s dramatic freeze + red warning border + killer highlight BEFORE modal!
    state = 'dying';
    dyingTimer = 0.58;
    hitstop = 0.11;
    flashAlpha = 0.6;
    flashColor = '#ff1744';
    damageVignette = 1.35;
    impactMarker = { x: ix, y: iy, life: 1.35, fatal: true };
    kickArenaPulse(1.06, 0.45, 20);
    spawnExplosionFX(ix, iy, '#ff1744', true);
    spawnRing(ix, iy, 12, 190, '#ff1744', 9, 0.25, 0.2);
    spawnRing(ix, iy, 6, 120, '#ffffff', 5, 0, 0.26);
    spawnBubbleBurst(ix, iy, ['#ff1744', '#ff5252', '#fde047', '#ffffff'], 38, {
      speedMin: 110, speedMax: 390, rMin: 6, rMax: 17, hollowRatio: 0.65
    });
    spawnPopup(ix, iy - 28, '💥 ¡IMPACTO!', '#ff3864', 26);
    window.AudioEngine.gameOver();
    const integrity = validateRunIntegrity();
    pendingGameOver = {
      score: integrity.valid ? Math.floor(score) : 0,
      flagged: !integrity.valid,
      integrity,
      wave,
      grazes: runStats.grazes,
      orbs: runStats.orbs,
      kills: runStats.kills,
      overdrives: runStats.overdrives,
      canRevive: !revivedOnce && integrity.valid
    };
  }

  function revive() {
    revivedOnce = true;
    state = 'playing';
    hazards = [];
    lasers = [];
    player.x = W / 2;
    player.y = H / 2;
    player.shields = Math.max(player.shields, 1);
    player.invuln = 2.6;
    empCharge = 100;
    damageVignette = 0;
    impactMarker = null;
    dyingTimer = 0;
    pendingGameOver = null;
    spawnRing(player.x, player.y, 18, 280, '#00f5a0', 8, 0.2, 0.2);
    spawnBubbleBurst(player.x, player.y, ['#00f5a0', '#00f0ff', '#ffffff'], 24, {
      speedMin: 100, speedMax: 300, rMin: 6, rMax: 15
    });
    kickShipPop(1.7);
    window.AudioEngine.powerup();
    spawnPopup(W / 2, H / 2 - 28, '🛡️ ¡REVIVIDO!', '#00f5a0', 22);
    lastTime = performance.now();
  }

  function update(dt) {
    clock += dt;

    // Visual effects keep animating even briefly after gameover for juicy death pop!
    if (arenaZoom > 1) arenaZoom = Math.max(1, arenaZoom - (arenaZoom - 1) * Math.min(1, dt * 12) - dt * 0.08);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.8);
    if (damageVignette > 0) damageVignette = Math.max(0, damageVignette - dt * 1.45);
    if (impactMarker) {
      impactMarker.life -= dt * 1.5;
      if (impactMarker.life <= 0) impactMarker = null;
    }

    // Update bubbles / rings / flashDiscs / arcs / popups always when not paused
    if (state !== 'paused') {
      for (let i = flashDiscs.length - 1; i >= 0; i--) {
        const fd = flashDiscs[i];
        fd.alpha -= dt * 5.2;
        fd.r += (fd.maxR * 1.5 - fd.r) * Math.min(1, dt * 18);
        if (fd.alpha <= 0) flashDiscs.splice(i, 1);
      }
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 14 * (sw.speed / 0.22));
        sw.alpha -= dt * 2.4;
        if (sw.alpha <= 0) shockwaves.splice(i, 1);
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const drag = Math.pow(0.92, dt * 60);
        b.vx *= drag;
        b.vy *= drag;
        b.vy -= 26 * dt; // subtle buoyant bubble float!
        b.wobble += dt * 10;
        b.life -= dt * b.decay;
        if (b.life <= 0) bubbles.splice(i, 1);
      }
      for (let i = grazeArcs.length - 1; i >= 0; i--) {
        grazeArcs[i].alpha -= dt * 5.5;
        if (grazeArcs[i].alpha <= 0) grazeArcs.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.age += dt;
        p.y -= 52 * dt;
        p.life -= dt * 1.2;
        if (p.life <= 0) popups.splice(i, 1);
      }
    }

    // Dramatic bad-hit reveal delay before opening Game Over modal
    if (state === 'dying') {
      if (hitstop > 0) {
        hitstop = Math.max(0, hitstop - dt);
        return;
      }
      dyingTimer -= dt;
      if (dyingTimer <= 0) {
        state = 'gameover';
        const payload = pendingGameOver;
        pendingGameOver = null;
        if (payload && callbacks.onGameOver) callbacks.onGameOver(payload);
      }
      return;
    }

    if (state !== 'playing') return;

    // Starfield
    const starBoost = odActive > 0 ? 3.2 : 1.35;
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      st.y += st.sp * starBoost * dt;
      if (st.y > H) { st.y = -4; st.x = Math.random() * W; }
    }

    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - dt);
      return;
    }

    const worldDt = slowmoTime > 0 ? dt * 0.48 : dt;
    elapsed = Math.max(0, elapsed + dt);
    wave = Math.max(1, 1 + Math.floor(elapsed / 11));
    if (wave > prevWave) {
      prevWave = wave;
      window.AudioEngine.setWave(wave);
      triggerWaveEvent(wave);
    }

    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (slowmoTime > 0) slowmoTime = Math.max(0, slowmoTime - dt);
    if (superMagnetTime > 0) superMagnetTime = Math.max(0, superMagnetTime - dt);
    if (odActive > 0) odActive = Math.max(0, odActive - dt);

    // Elastic jelly spring for ship scale
    const springF = (1 - player.scale) * 260;
    player.scaleVel += springF * dt;
    player.scaleVel *= Math.pow(0.78, dt * 60);
    player.scale += player.scaleVel * dt;

    // Survival score
    survAcc += dt * 24 * mult * (odActive > 0 ? 2 : 1);
    if (survAcc >= 1) {
      const add = Math.floor(survAcc);
      survAcc -= add;
      score += add;
      shadowScore = Math.floor(score) ^ scoreSalt;
    }

    // Periodic wall-clock speedhack check
    if (elapsed > 3 && Math.floor(elapsed) !== Math.floor(elapsed - dt)) {
      const wallSec = Math.max(1, (Date.now() - runWallStart - runPausedWallMs) / 1000);
      if (elapsed / wallSec > 1.32) speedhackStrikes++;
    }

    // EMP charge
    if (empCharge < 100) {
      empCharge = Math.min(100, empCharge + dt * 15 * mods.empRate);
    }

    // Multiplier decay
    if (mult > 1 && odActive <= 0) {
      multTimer -= dt;
      if (multTimer <= 0) {
        mult = Math.max(1, mult - 1);
        multTimer = 3.2;
      }
    }

    // UNIFIED FAIR MOVEMENT: identical BASE_SPEED / OD_SPEED across Mouse, Keyboard & Mobile Joystick!
    const prevX = player.x;
    const prevY = player.y;
    const maxSp = odActive > 0 ? OD_SPEED : BASE_SPEED;
    let kx = 0, ky = 0;
    if (keys['ArrowLeft'] || keys['KeyA']) kx -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) kx += 1;
    if (keys['ArrowUp'] || keys['KeyW']) ky -= 1;
    if (keys['ArrowDown'] || keys['KeyS']) ky += 1;

    let desiredVx = 0;
    let desiredVy = 0;
    const joyMag = Math.hypot(joystick.x, joystick.y);
    const deadzone = 0.14;

    if (joyMag > deadzone) {
      targetPos = null;
      const norm = Math.min(1, (joyMag - deadzone) / (1 - deadzone));
      const curved = Math.pow(norm, 1.45);
      desiredVx = (joystick.x / joyMag) * maxSp * curved;
      desiredVy = (joystick.y / joyMag) * maxSp * curved;
    } else if (kx !== 0 || ky !== 0) {
      targetPos = null;
      const len = Math.hypot(kx, ky) || 1;
      desiredVx = (kx / len) * maxSp;
      desiredVy = (ky / len) * maxSp;
    } else if (targetPos) {
      const dx = targetPos.x - player.x;
      const dy = targetPos.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        // Same exact max speed cap as joystick & keyboard; gentle ramp within 28px so no jitter at cursor
        const factor = Math.min(1, dist / 28);
        desiredVx = (dx / dist) * maxSp * factor;
        desiredVy = (dy / dist) * maxSp * factor;
      }
    }

    const accel = 1 - Math.exp(-ACCEL_RATE * dt);
    moveVel.x += (desiredVx - moveVel.x) * accel;
    moveVel.y += (desiredVy - moveVel.y) * accel;
    // Hard speed clamp guarantee
    const curSp = Math.hypot(moveVel.x, moveVel.y);
    if (curSp > maxSp) {
      moveVel.x = (moveVel.x / curSp) * maxSp;
      moveVel.y = (moveVel.y / curSp) * maxSp;
    }
    player.x += moveVel.x * dt;
    player.y += moveVel.y * dt;

    player.x = Math.max(player.r + 4, Math.min(W - player.r - 4, player.x));
    player.y = Math.max(player.r + 4, Math.min(H - player.r - 4, player.y));

    const vx = player.x - prevX;
    const vy = player.y - prevY;
    const moveSpeed = Math.hypot(vx, vy);
    player.stretch = Math.min(0.32, moveSpeed * 0.022);
    if (moveSpeed > 0.5) {
      player.angle = Math.atan2(vy, vx);
    }

    // Bubbly trail
    player.trail.push({ x: player.x, y: player.y, r: player.r * (0.55 + Math.random() * 0.35) });
    if (player.trail.length > (odActive > 0 ? 18 : 13)) player.trail.shift();

    // Extra glossy trail bubbles during Overdrive
    if (odActive > 0 && Math.random() < 0.45 && bubbles.length < MAX_BUBBLES) {
      bubbles.push({
        x: player.x + (Math.random() - 0.5) * 14,
        y: player.y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 40,
        vy: -30 - Math.random() * 45,
        r: 4 + Math.random() * 6,
        maxR: 11,
        color: Math.random() < 0.5 ? '#fde047' : '#ffb703',
        hollow: true,
        wobble: Math.random() * 6,
        life: 0.75,
        decay: 1.8
      });
    }

    // Spawners (brisk, exciting arcade pacing!)
    orbTimer -= dt;
    if (orbTimer <= 0 && orbs.length < 5) {
      spawnOrb();
      orbTimer = Math.max(1.05, 1.85 - wave * 0.06);
    }

    powerupTimer -= dt;
    if (powerupTimer <= 0 && powerups.length < 2) {
      spawnPowerup();
      powerupTimer = 9 + rng() * 4.5;
    }

    spawnTimer -= worldDt;
    if (spawnTimer <= 0) {
      spawnHazard();
      if (wave >= 3 && rng() < 0.36) spawnHazard();
      spawnTimer = Math.max(0.22, 0.74 - wave * 0.055);
    }

    if (wave >= 2) {
      laserTimer -= worldDt;
      if (laserTimer <= 0) {
        spawnLaser(false);
        laserTimer = Math.max(1.85, 4.3 - wave * 0.24);
      }
    }

    // Boss logic
    if (boss) {
      boss.phase += worldDt * 1.55;
      boss.x = W / 2 + Math.sin(boss.phase * 0.9) * 120;
      boss.y = 115 + Math.cos(boss.phase * 1.25) * 34;
      boss.shootTimer -= worldDt;
      if (boss.shootTimer <= 0) {
        boss.shootTimer = Math.max(1.0, 1.8 - wave * 0.06);
        const a = Math.atan2(player.y - boss.y, player.x - boss.x);
        [-0.28, 0, 0.28].forEach((off) => {
          hazards.push({
            type: 'dart',
            x: boss.x, y: boss.y,
            vx: Math.cos(a + off) * (195 + wave * 14),
            vy: Math.sin(a + off) * (195 + wave * 14),
            r: 9.5, bounces: 0, grazed: false, age: 0
          });
        });
      }

      boss.nodes.forEach((n) => {
        if (!n.alive) return;
        const nx = boss.x + Math.cos(n.angle + boss.phase * 1.65) * 64;
        const ny = boss.y + Math.sin(n.angle + boss.phase * 1.65) * 64;
        if (Math.hypot(nx - player.x, ny - player.y) < player.r + 15) {
          n.alive = false;
          spawnExplosionFX(nx, ny, '#00f0ff', false);
          damageBoss('NODO DESTRUIDO');
        }
      });

      if (boss && odActive > 0 && Math.hypot(boss.x - player.x, boss.y - player.y) < player.r + boss.r + 8) {
        if (!boss.odCooldown) {
          boss.odCooldown = 0.75;
          damageBoss('CHOQUE OVERDRIVE');
        }
      }
      if (boss && boss.odCooldown) boss.odCooldown = Math.max(0, boss.odCooldown - dt);
    }

    // Orbs
    const magRange = superMagnetTime > 0 ? 900 : mods.magnetRange * (odActive > 0 ? 1.85 : 1);
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.life -= dt;
      o.pulse += dt * 7;
      if (o.spawnScale < 1) o.spawnScale = Math.min(1, o.spawnScale + dt * 6);
      if (o.life <= 0) { orbs.splice(i, 1); continue; }

      const dist = Math.hypot(o.x - player.x, o.y - player.y);
      if (dist < magRange) {
        const pull = superMagnetTime > 0 ? 540 : 300;
        o.x += ((player.x - o.x) / (dist || 1)) * pull * dt;
        o.y += ((player.y - o.y) / (dist || 1)) * pull * dt;
      }
      if (dist < player.r + o.r + 6) {
        orbs.splice(i, 1);
        runStats.orbs++;
        mult = Math.min(12, mult + 1);
        multTimer = 4.6;
        empCharge = Math.min(100, empCharge + 18 * mods.empRate);
        addOverdrive(15);
        const pts = 50 * mult;
        addScore(pts);
        window.AudioEngine.orb(mult);
        spawnOrbPopFX(o.x, o.y, mult);
        spawnPopup(o.x, o.y - 14, `+${pts * (odActive > 0 ? 2 : 1)}  x${mult}`, '#fde047', mult >= 6 ? 21 : 17);
      }
    }

    // Powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const pw = powerups[i];
      pw.life -= dt;
      pw.pulse += dt * 6;
      if (pw.spawnScale < 1) pw.spawnScale = Math.min(1, pw.spawnScale + dt * 5.5);
      if (pw.life <= 0) { powerups.splice(i, 1); continue; }

      const dist = Math.hypot(pw.x - player.x, pw.y - player.y);
      if (dist < mods.magnetRange * 1.15) {
        pw.x += ((player.x - pw.x) / (dist || 1)) * 220 * dt;
        pw.y += ((player.y - pw.y) / (dist || 1)) * 220 * dt;
      }
      if (dist < player.r + pw.r + 6) {
        powerups.splice(i, 1);
        window.AudioEngine.powerup();
        kickShipPop(1.62);
        if (pw.kind === 'shield') {
          player.shields = Math.min(3, player.shields + 1);
          spawnExplosionFX(pw.x, pw.y, '#00f0ff', false);
          spawnPopup(pw.x, pw.y - 14, '🛡️ +1 ESCUDO', '#67e8f9', 19);
        } else if (pw.kind === 'magnet') {
          superMagnetTime = 5.5;
          spawnExplosionFX(pw.x, pw.y, '#c084fc', false);
          spawnPopup(pw.x, pw.y - 14, '🧲 SUPER IMÁN!', '#e9d5ff', 19);
        } else {
          slowmoTime = 4.5;
          spawnExplosionFX(pw.x, pw.y, '#38bdf8', false);
          spawnPopup(pw.x, pw.y - 14, '⏱️ TIEMPO BALA!', '#7dd3fc', 19);
        }
      }
    }

    // Hazards
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      h.age += worldDt;

      if (h.type === 'seeker' && h.age < 4.5) {
        const desired = Math.atan2(player.y - h.y, player.x - h.x);
        const sp = Math.hypot(h.vx, h.vy);
        const cur = Math.atan2(h.vy, h.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const nextAng = cur + Math.max(-2.5 * worldDt, Math.min(2.5 * worldDt, diff));
        h.vx = Math.cos(nextAng) * sp;
        h.vy = Math.sin(nextAng) * sp;
      }

      h.x += h.vx * worldDt;
      h.y += h.vy * worldDt;

      if (h.type === 'mine' && h.bounces > 0) {
        if (h.x < h.r && h.vx < 0) { h.vx = -h.vx; h.bounces--; spawnRing(h.x, h.y, 4, 24, '#ec4899', 2.5, 0, 0.3); }
        if (h.x > W - h.r && h.vx > 0) { h.vx = -h.vx; h.bounces--; spawnRing(h.x, h.y, 4, 24, '#ec4899', 2.5, 0, 0.3); }
        if (h.y < h.r && h.vy < 0) { h.vy = -h.vy; h.bounces--; spawnRing(h.x, h.y, 4, 24, '#ec4899', 2.5, 0, 0.3); }
        if (h.y > H - h.r && h.vy > 0) { h.vy = -h.vy; h.bounces--; spawnRing(h.x, h.y, 4, 24, '#ec4899', 2.5, 0, 0.3); }
      }

      if (h.x < -70 || h.x > W + 70 || h.y < -70 || h.y > H + 70 || h.age > 11) {
        hazards.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(h.x - player.x, h.y - player.y);
      const hitDist = player.r + h.r - 3;

      if (dist < hitDist + (odActive > 0 ? 18 : 0)) {
        if (odActive > 0) {
          hazards.splice(i, 1);
          runStats.kills++;
          const pts = 75 * mult;
          addScore(pts);
          kickShipPop(1.55);
          window.AudioEngine.smash();
          spawnExplosionFX(h.x, h.y, '#ffb703', false);
          spawnPopup(h.x, h.y - 12, `💥 +${pts * 2}`, '#fde047', 18);
          continue;
        }
        takeHit(h.x, h.y);
        if (state !== 'playing') return;
        continue;
      }

      if (!h.grazed && dist < hitDist + 28 && player.invuln <= 0 && odActive <= 0) {
        h.grazed = true;
        runStats.grazes++;
        addOverdrive(19);
        const pts = 45 * mult;
        addScore(pts);
        window.AudioEngine.graze();
        const mx = (h.x + player.x) / 2;
        const my = (h.y + player.y) / 2;
        grazeArcs.push({ x1: player.x, y1: player.y, x2: h.x, y2: h.y, alpha: 1 });
        spawnRing(mx, my, 4, 34, '#00f0ff', 3.5, 0.14, 0.32);
        spawnBubbleBurst(mx, my, ['#00f0ff', '#ffffff'], 7, { speedMin: 60, speedMax: 160, rMin: 3, rMax: 7 });
        kickShipPop(1.26);
        spawnPopup(player.x, player.y - 22, `⚡ ROZÓN +${pts}`, '#00f0ff', 16);
      }
    }

    // Lasers
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      if (l.state === 'warn') {
        l.warnTime -= worldDt;
        if (l.warnTime <= 0) {
          l.state = 'fire';
          kickArenaPulse(1.018, 0.12, 6);
        }
      } else {
        l.fireTime -= worldDt;
        const dist = l.horizontal ? Math.abs(player.y - l.pos) : Math.abs(player.x - l.pos);
        if (dist < player.r + 7 && player.invuln <= 0 && odActive <= 0) {
          takeHit(l.horizontal ? player.x : l.pos, l.horizontal ? l.pos : player.y);
          if (state !== 'playing') return;
        } else if (!l.grazed && dist < player.r + 32 && player.invuln <= 0 && odActive <= 0) {
          l.grazed = true;
          runStats.grazes++;
          addOverdrive(24);
          const pts = 75 * mult;
          addScore(pts);
          window.AudioEngine.graze();
          spawnRing(player.x, player.y, 10, 48, '#00f0ff', 4, 0.14, 0.28);
          spawnBubbleBurst(player.x, player.y, ['#00f0ff', '#fde047', '#ffffff'], 9, { speedMin: 70, speedMax: 180, rMin: 3.5, rMax: 8 });
          kickShipPop(1.36);
          spawnPopup(player.x, player.y - 24, `🔥 LÁSER ROZADO +${pts}`, '#00f0ff', 17);
        }
        if (l.fireTime <= 0) lasers.splice(i, 1);
      }
    }

    callbacks.onTick && callbacks.onTick({
      score: Math.floor(score),
      mult: mult * (odActive > 0 ? 2 : 1),
      wave,
      empCharge,
      odPct: odActive > 0 ? (odActive / mods.odDuration) * 100 : odCharge,
      odActive: odActive > 0
    });
  }

  function drawGlossyBubble(g, x, y, r, color, hollow = true, alpha = 1) {
    if (r <= 0.8 || alpha <= 0.02) return;
    g.globalAlpha = alpha;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (hollow) {
      g.fillStyle = color;
      g.globalAlpha = alpha * 0.24;
      g.fill();
      g.globalAlpha = alpha * 0.92;
      g.strokeStyle = color;
      g.lineWidth = Math.max(1.5, r * 0.2);
      g.stroke();
    } else {
      g.fillStyle = color;
      g.fill();
    }
    // Glossy specular bubble shine dot
    if (r >= 3.2) {
      g.globalAlpha = alpha * 0.88;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(x - r * 0.32, y - r * 0.32, Math.max(1.1, r * 0.24), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function drawShip(g, x, y, ang, r, sk, isOd, scale, stretch) {
    const col = isOd ? '#fde047' : sk.color;
    drawGlow(g, x, y, r * (isOd ? 3.8 : 2.8) * scale, col, isOd ? 0.95 : 0.72);

    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.scale(scale * (1 + stretch), scale * (1 - stretch * 0.6));
    g.fillStyle = col;

    if (sk.shape === 'chevron') {
      g.beginPath();
      g.moveTo(r + 5, 0); g.lineTo(-r, -r); g.lineTo(-r * 0.45, 0); g.lineTo(-r, r);
      g.closePath();
      g.fill();
    } else if (sk.shape === 'diamond') {
      g.beginPath();
      g.moveTo(r + 4, 0); g.lineTo(0, -r * 0.9); g.lineTo(-r - 2, 0); g.lineTo(0, r * 0.9);
      g.closePath();
      g.fill();
    } else if (sk.shape === 'fighter') {
      g.beginPath();
      g.moveTo(r + 6, 0); g.lineTo(-r * 0.25, -r * 1.18); g.lineTo(-r, -r * 0.45);
      g.lineTo(-r * 0.65, 0); g.lineTo(-r, r * 0.45); g.lineTo(-r * 0.25, r * 1.18);
      g.closePath();
      g.fill();
    } else if (sk.shape === 'star') {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r + 4 : r * 0.55;
        const a = (i * Math.PI) / 5;
        if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      g.closePath();
      g.fill();
    } else {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
    }

    // Bright glossy core
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, r * 0.46, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function draw() {
    if (!ctx) return;
    ctx.fillStyle = '#04070f';
    ctx.fillRect(0, 0, W, H);

    const themeIdx = Math.max(0, Math.min(WAVE_THEMES.length - 1, Math.floor((wave - 1) / 2)));
    const theme = WAVE_THEMES[themeIdx];

    ctx.save();
    // Arena zoom pulse + crisp screen shake
    if (arenaZoom > 1.001 || shakeTime > 0) {
      const sx = shakeTime > 0 ? (Math.random() - 0.5) * shakePower * Math.min(1, shakeTime * 5) : 0;
      const sy = shakeTime > 0 ? (Math.random() - 0.5) * shakePower * Math.min(1, shakeTime * 5) : 0;
      ctx.translate(W / 2 + sx, H / 2 + sy);
      ctx.scale(arenaZoom, arenaZoom);
      ctx.translate(-W / 2, -H / 2);
    }

    // Overdrive / slowmo tint
    if (odActive > 0) {
      ctx.fillStyle = 'rgba(255, 183, 3, 0.07)';
      ctx.fillRect(0, 0, W, H);
    } else if (slowmoTime > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(0, 0, W, H);
    }

    // Cached cyber grid (single drawImage!)
    ctx.drawImage(getGridCanvas(odActive > 0 ? 'rgba(255, 183, 3, 0.09)' : theme.grid), 0, 0);

    // Stars
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      ctx.globalAlpha = st.a;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Lasers (Unmistakable red hazard strip + ⚠️ warning signs)
    for (let i = 0; i < lasers.length; i++) {
      const l = lasers[i];
      if (l.state === 'warn') {
        const blink = 0.4 + Math.sin(clock * 32) * 0.35;
        ctx.fillStyle = `rgba(255, 23, 68, ${blink * 0.16})`;
        if (l.horizontal) ctx.fillRect(0, l.pos - 10, W, 20);
        else ctx.fillRect(l.pos - 10, 0, 20, H);

        ctx.strokeStyle = `rgba(255, 40, 80, ${blink})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        if (l.horizontal) { ctx.moveTo(0, l.pos); ctx.lineTo(W, l.pos); }
        else { ctx.moveTo(l.pos, 0); ctx.lineTo(l.pos, H); }
        ctx.stroke();
        ctx.setLineDash([]);

        // Warning icons at ends
        ctx.font = '700 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (l.horizontal) {
          ctx.fillText('⚠️', 22, l.pos);
          ctx.fillText('⚠️', W - 22, l.pos);
        } else {
          ctx.fillText('⚠️', l.pos, 22);
          ctx.fillText('⚠️', l.pos, H - 22);
        }
      } else {
        ctx.strokeStyle = 'rgba(255, 23, 68, 0.42)';
        ctx.lineWidth = 30;
        ctx.beginPath();
        if (l.horizontal) { ctx.moveTo(0, l.pos); ctx.lineTo(W, l.pos); }
        else { ctx.moveTo(l.pos, 0); ctx.lineTo(l.pos, H); }
        ctx.stroke();

        ctx.strokeStyle = '#ff1744';
        ctx.lineWidth = 14;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.5;
        ctx.stroke();
      }
    }

    // Expanding glossy bubble shockwaves
    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      if (sw.fillAlpha > 0) {
        ctx.globalAlpha = sw.alpha * sw.fillAlpha;
        ctx.fillStyle = sw.color;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = sw.alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1.5, sw.lw * sw.alpha);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();

      // Glossy specular bubble arc on big rings
      if (sw.r > 24) {
        ctx.globalAlpha = sw.alpha * 0.65;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, sw.lw * 0.45 * sw.alpha);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r - 2, -Math.PI * 0.82, -Math.PI * 0.42);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Flash pop discs
    for (let i = 0; i < flashDiscs.length; i++) {
      const fd = flashDiscs[i];
      ctx.globalAlpha = fd.alpha * 0.85;
      ctx.fillStyle = fd.color;
      ctx.beginPath();
      ctx.arc(fd.x, fd.y, fd.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Boss
    if (boss) {
      drawGlow(ctx, boss.x, boss.y, boss.r * 2.7, '#ff3864', 0.85);
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#ff3864';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, boss.r + Math.sin(clock * 8) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`HP ${boss.hp}`, boss.x, boss.y);

      boss.nodes.forEach((n) => {
        if (!n.alive) return;
        const nx = boss.x + Math.cos(n.angle + boss.phase * 1.65) * 64;
        const ny = boss.y + Math.sin(n.angle + boss.phase * 1.65) * 64;
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.38)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(boss.x, boss.y); ctx.lineTo(nx, ny); ctx.stroke();
        drawGlow(ctx, nx, ny, 28, '#00f0ff', 0.85);
        drawGlossyBubble(ctx, nx, ny, 11, '#00f0ff', false, 1);
      });
    }

    // Powerups (glossy bouncy bubbles!)
    for (let i = 0; i < powerups.length; i++) {
      const pw = powerups[i];
      const sc = pw.spawnScale * (1 + Math.sin(pw.pulse) * 0.12);
      const col = pw.kind === 'shield' ? '#00f0ff' : pw.kind === 'magnet' ? '#c084fc' : '#38bdf8';
      const ico = pw.kind === 'shield' ? '🛡️' : pw.kind === 'magnet' ? '🧲' : '⏱️';
      drawGlow(ctx, pw.x, pw.y, pw.r * 2.6 * sc, col, 0.85);
      drawGlossyBubble(ctx, pw.x, pw.y, pw.r * sc, col, true, 1);
      ctx.font = `${Math.round(14 * sc)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ico, pw.x, pw.y + 1);
    }

    // Orbs (super juicy golden jelly bubbles!)
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const wobbleX = 1 + Math.sin(o.pulse) * 0.14;
      const wobbleY = 1 - Math.sin(o.pulse) * 0.14;
      const rad = o.r * o.spawnScale;

      drawGlow(ctx, o.x, o.y, rad * 2.9, '#ffb703', 0.82);

      // Pulsing outer bubble ring
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x, o.y, rad * (1.28 + Math.sin(o.pulse * 0.7) * 0.15), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Jelly orb body
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(wobbleX, wobbleY);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Glossy highlight bubble dot + friendly '+' sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-rad * 0.32, -rad * 0.34, rad * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(5, 8, 17, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.28, 0); ctx.lineTo(rad * 0.28, 0);
      ctx.moveTo(0, -rad * 0.28); ctx.lineTo(0, rad * 0.28);
      ctx.stroke();
      ctx.restore();
    }

    // Hazards (ALL BAD = SHARP SPIKY CRIMSON SILHOUETTES — zero confusion with round good orbs!)
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (h.type === 'dart') {
        drawGlow(ctx, h.x, h.y, 26, '#ff3864', 0.78);
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(Math.atan2(h.vy, h.vx));
        // Sharp crimson warning streak tail
        ctx.fillStyle = 'rgba(255, 23, 68, 0.35)';
        ctx.beginPath();
        ctx.moveTo(-6, -5); ctx.lineTo(-24, 0); ctx.lineTo(-6, 5);
        ctx.closePath();
        ctx.fill();
        // Jagged spearhead
        ctx.fillStyle = '#ff1744';
        ctx.strokeStyle = '#ffd6de';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(16, 0); ctx.lineTo(-9, -9.5); ctx.lineTo(-4, 0); ctx.lineTo(-9, 9.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (h.type === 'seeker') {
        drawGlow(ctx, h.x, h.y, 30, '#ff3864', 0.8);
        // Pulsing danger lock ring
        ctx.strokeStyle = 'rgba(255, 56, 100, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r + 5 + Math.sin(clock * 16) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(Math.atan2(h.vy, h.vx));
        ctx.fillStyle = '#ff5722';
        ctx.strokeStyle = '#ffebee';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(16, 0); ctx.lineTo(-2, -11); ctx.lineTo(-10, -5); ctx.lineTo(-5, 0); ctx.lineTo(-10, 5); ctx.lineTo(-2, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#14050a';
        ctx.beginPath(); ctx.arc(2, 0, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        // SPIKY ROTATING SAWBLADE MINE (100% distinct from round golden orbs!)
        drawGlow(ctx, h.x, h.y, 32, '#ff3864', 0.85);
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(clock * 3.8 + h.age);
        const spikes = 8;
        ctx.fillStyle = '#ff1744';
        ctx.strokeStyle = '#ffd6de';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k < spikes * 2; k++) {
          const rad = k % 2 === 0 ? h.r + 4.5 : h.r * 0.62;
          const a = (k * Math.PI) / spikes;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Dark core + glowing red X
        ctx.fillStyle = '#18040b';
        ctx.beginPath(); ctx.arc(0, 0, h.r * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff5252';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-4, -4); ctx.lineTo(4, 4);
        ctx.moveTo(4, -4); ctx.lineTo(-4, 4);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Graze electric arcs
    for (let i = 0; i < grazeArcs.length; i++) {
      const a = grazeArcs[i];
      ctx.globalAlpha = a.alpha;
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo((a.x1 + a.x2) / 2 + (Math.random() - 0.5) * 10, (a.y1 + a.y2) / 2 + (Math.random() - 0.5) * 10);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Player + Bubble Trail + Bubble Shield
    if (player && state !== 'gameover' && state !== 'dying') {
      const trailCol = odActive > 0 ? '#ffb703' : skin.trail;
      for (let i = 0; i < player.trail.length; i++) {
        const pt = player.trail[i];
        const ratio = (i + 1) / player.trail.length;
        drawGlossyBubble(ctx, pt.x, pt.y, pt.r * ratio * 0.92, trailCol, true, ratio * (odActive > 0 ? 0.65 : 0.45));
      }

      // Overdrive pulsing golden bubble dome
      if (odActive > 0) {
        const odR = (player.r + 17 + Math.sin(clock * 22) * 3) * player.scale;
        drawGlossyBubble(ctx, player.x, player.y, odR, '#fde047', true, 0.9);
      }

      // Glossy shield soap-bubbles around ship
      for (let s = 0; s < player.shields; s++) {
        const shR = (player.r + 9 + s * 6) * player.scale;
        drawGlossyBubble(ctx, player.x, player.y, shR, s === 0 ? '#00f0ff' : '#c084fc', true, 0.85);
      }

      if (player.invuln <= 0 || Math.floor(clock * 16) % 2 === 0) {
        drawShip(ctx, player.x, player.y, player.angle, player.r, skin, odActive > 0, player.scale, player.stretch);
      }

      // Subtle desktop mouse aim reticle so standard-speed steering feels crisp
      if (targetPos && state === 'playing') {
        ctx.save();
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = skin.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(targetPos.x, targetPos.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Glossy Bubble Particles
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      // Pop-inflate near start, smooth shrink near end
      const sizeCurve = b.life > 0.78 ? 1 + (1 - b.life) * 2.2 : b.life * 1.15;
      const rad = Math.max(1.2, b.r * sizeCurve);
      const wx = b.x + Math.sin(b.wobble) * 1.5;
      drawGlossyBubble(ctx, wx, b.y, rad, b.color, b.hollow, Math.min(1, b.life * 1.3));
    }

    // Bouncy Elastic Popups
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < popups.length; i++) {
      const p = popups[i];
      // Elastic pop-in scale: 0.3 -> 1.38 -> 1.0
      const t = Math.min(1, p.age / 0.22);
      const popScale = t < 1 ? 0.35 + Math.sin(t * Math.PI * 0.78) * 1.1 : 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(popScale, popScale);
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.font = `900 ${p.size}px Outfit, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(4, 7, 15, 0.9)';
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }

    // Unmistakable Bad-Hit Impact Crosshair Starburst
    if (impactMarker) {
      const m = impactMarker;
      const a = Math.min(1, m.life);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.globalAlpha = a;
      // Jagged red crash star
      ctx.rotate(clock * 5);
      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = 4;
      ctx.beginPath();
      const pts = 10;
      for (let k = 0; k < pts * 2; k++) {
        const rad = (k % 2 === 0 ? 44 : 18) * (1.25 - a * 0.25);
        const ang = (k * Math.PI) / pts;
        if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 23, 68, 0.28)';
      ctx.fill();
      ctx.stroke();

      // Bold white-red X at exact collision point
      ctx.rotate(-clock * 5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-14, -14); ctx.lineTo(14, 14);
      ctx.moveTo(14, -14); ctx.lineTo(-14, 14);
      ctx.stroke();
      ctx.restore();
    }

    // Full-screen subtle flash
    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    // UNMISTAKABLE CRIMSON DAMAGE BORDER VIGNETTE ON BAD HIT
    if (damageVignette > 0) {
      const dv = Math.min(1, damageVignette);
      const borderW = 24;
      ctx.save();
      ctx.globalAlpha = dv * 0.85;
      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = borderW;
      ctx.strokeRect(borderW / 2, borderW / 2, W - borderW, H - borderW);
      ctx.globalAlpha = dv * 0.32;
      ctx.strokeStyle = '#ff5252';
      ctx.lineWidth = borderW * 2.2;
      ctx.strokeRect(0, 0, W, H);
      ctx.restore();
    }

    // Paused overlay
    if (state === 'paused') {
      ctx.fillStyle = 'rgba(4, 7, 15, 0.62)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⏸ PAUSADO', W / 2, H / 2);
    }

    ctx.restore();
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    const rawDt = (now - lastTime) / 1000;
    const dt = (!Number.isFinite(rawDt) || rawDt <= 0) ? 0.016 : Math.min(0.033, rawDt);
    lastTime = now;
    update(dt);
    draw();
  }

  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    const lift = e.pointerType === 'touch' ? 48 : 0;
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H - lift
    };
  }

  function init(cb) {
    callbacks = cb;
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d', { alpha: false });
    skin = window.GameStore.getSkin();
    mods = window.GameStore.getModifiers('classic');
    player = { x: W / 2, y: H / 2, r: 12.5, angle: -Math.PI / 2, shields: 0, invuln: 0, scale: 1, scaleVel: 0, stretch: 0, trail: [] };

    // Pre-warm common glow sprites so frame 1 is instant!
    ['#00f5a0', '#00f0ff', '#ffb703', '#ff3864', '#ec4899', '#fb923c', '#c084fc', '#fde047'].forEach(getGlow);

    // Desktop mouse controls on canvas (touch uses the dedicated 360° joystick below so finger never blocks screen!)
    canvas.addEventListener('pointermove', (e) => {
      if (state !== 'playing' || e.pointerType === 'touch') return;
      targetPos = pointerPos(e);
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (state !== 'playing' || e.pointerType === 'touch') return;
      targetPos = pointerPos(e);
      if (e.pointerType === 'mouse' && empCharge >= 100) triggerEMP();
    });

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      keys[e.code] = true;
      if (e.code === 'Space' && state === 'playing') {
        e.preventDefault();
        triggerEMP();
      }
      if (e.code === 'KeyP' && (state === 'playing' || state === 'paused')) {
        togglePause();
      }
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function startRun(runMode = 'classic', bonusShield = false) {
    mode = runMode;
    skin = window.GameStore.getSkin();
    mods = window.GameStore.getModifiers(mode);
    rng = mode === 'daily'
      ? window.GameStore.createRNG('hyperpulse-v2-daily-' + window.GameStore.getTodayKey())
      : Math.random;

    const initialShields = mods.startShields + (bonusShield ? 1 : 0);
    player = {
      x: W / 2, y: H / 2, r: 12.5,
      angle: -Math.PI / 2,
      shields: Math.min(3, initialShields),
      invuln: 1.8,
      scale: 1.45,
      scaleVel: 0,
      stretch: 0,
      trail: []
    };
    targetPos = null;
    keys = {};
    joystick = { x: 0, y: 0 };
    moveVel = { x: 0, y: 0 };
    orbs = [];
    hazards = [];
    lasers = [];
    powerups = [];
    boss = null;
    bubbles = [];
    shockwaves = [];
    flashDiscs = [];
    grazeArcs = [];
    popups = [];

    score = 0;
    survAcc = 0;
    elapsed = 0;
    wave = 1;
    prevWave = 1;
    mult = 1;
    multTimer = 0;
    empCharge = 100;
    odCharge = 0;
    odActive = 0;
    slowmoTime = 0;
    superMagnetTime = 0;
    spawnTimer = 0.5;
    orbTimer = 0.25;
    laserTimer = 3.8;
    powerupTimer = 8.5;
    shakeTime = 0;
    shakePower = 0;
    hitstop = 0;
    arenaZoom = 1.03;
    flashAlpha = 0;
    damageVignette = 0;
    impactMarker = null;
    dyingTimer = 0;
    pendingGameOver = null;
    revivedOnce = false;
    runStats = { orbs: 0, grazes: 0, kills: 0, overdrives: 0 };
    bossKills = 0;
    scoreSalt = (Math.floor(Math.random() * 0x7fffff) | 0x10101);
    shadowScore = 0 ^ scoreSalt;
    runWallStart = Date.now();
    runPausedWallMs = 0;
    pauseWallStart = 0;
    speedhackStrikes = 0;

    window.AudioEngine.setWave(1);
    spawnRing(W / 2, H / 2, 10, 95, skin.color, 5, 0.16, 0.22);
    spawnBubbleBurst(W / 2, H / 2, [skin.color, '#ffffff'], 12, { speedMin: 70, speedMax: 180, rMin: 4, rMax: 10 });
    spawnOrb();
    spawnOrb();
    state = 'playing';
    lastTime = performance.now();
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      pauseWallStart = Date.now();
    } else if (state === 'paused') {
      state = 'playing';
      if (pauseWallStart > 0) {
        runPausedWallMs += Date.now() - pauseWallStart;
        pauseWallStart = 0;
      }
      lastTime = performance.now();
    }
    callbacks.onPauseChange && callbacks.onPauseChange(state);
    return state;
  }

  function stopToIdle() {
    state = 'idle';
    joystick = { x: 0, y: 0 };
    moveVel = { x: 0, y: 0 };
  }

  function setJoystick(x, y) {
    joystick.x = Math.max(-1, Math.min(1, x || 0));
    joystick.y = Math.max(-1, Math.min(1, y || 0));
  }

  return Object.freeze({
    init,
    startRun,
    triggerEMP,
    revive,
    togglePause,
    stopToIdle,
    setJoystick,
    getState: () => state
  });
})();
