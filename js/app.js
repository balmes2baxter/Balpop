// HYPER PULSE v2.0 — UI Controller
(function () {
  const Store = window.GameStore;
  const Engine = window.HyperPulseEngine;
  const Audio = window.AudioEngine;
  const SDK = window.PlatformSDK;
  const I18N = window.I18N;
  const tr = (k) => (I18N ? I18N.t(k) : k);
  let runsCompleted = 0;

  let activeMode = 'classic'; // 'classic' | 'daily'
  let lbScope = 'world';      // 'world' | 'country' | 'daily'
  let liveScore = 0;
  let lastRank = null;
  let pregameBonusShield = false;
  let lastEarnedBits = 0;
  let doubledBits = false;
  let runCredited = { bits: 0, orbs: 0, grazes: 0, kills: 0, overdrives: 0 };
  let adTimer = null;
  let toastTimer = null;
  let bannerTimer = null;

  // DOM
  const navBtns = document.querySelectorAll('.nav-btn[data-tab]');
  const tabViews = document.querySelectorAll('.tab-view');
  const modeBtns = document.querySelectorAll('.mode-btn');
  const scopeBtns = document.querySelectorAll('.scope-btn');

  const topBitsEl = document.getElementById('top-bits');
  const shopBitsEl = document.getElementById('shop-bits');
  const profileSkinEl = document.getElementById('profile-skin-icon');
  const profileFlagEl = document.getElementById('profile-flag');
  const profileNameEl = document.getElementById('profile-name');
  const missionsDot = document.getElementById('missions-dot');

  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const hudMult = document.getElementById('hud-mult');
  const hudRank = document.getElementById('hud-rank');
  const hudWave = document.getElementById('hud-wave');

  const barEmp = document.getElementById('bar-emp');
  const empPct = document.getElementById('emp-pct');
  const barOd = document.getElementById('bar-od');
  const odPct = document.getElementById('od-pct');
  const btnEmpMobile = document.getElementById('btn-emp-mobile');
  const btnEmpPad = document.getElementById('btn-emp-pad');
  const empPadPct = document.getElementById('emp-pad-pct');
  const btnPausePad = document.getElementById('btn-pause-pad');
  const btnRestartPad = document.getElementById('btn-restart-pad');

  const rivalInfo = document.getElementById('rival-info');
  const rivalBar = document.getElementById('rival-bar');
  const overtakeToast = document.getElementById('overtake-toast');
  const eventBanner = document.getElementById('event-banner');

  const startOverlay = document.getElementById('start-overlay');
  const overlayChip = document.getElementById('overlay-mode-chip');
  const overlayDesc = document.getElementById('overlay-desc');
  const pregameBoostRow = document.getElementById('pregame-boost-row');
  const btnFreeShield = document.getElementById('btn-free-shield');
  const shieldArmedBadge = document.getElementById('shield-armed-badge');
  const startNickInput = document.getElementById('start-nick-input');
  const startCountrySelect = document.getElementById('start-country-select');

  function syncStartIdentityInputs() {
    const p = Store.getState().profile;
    if (startNickInput && document.activeElement !== startNickInput) {
      startNickInput.value = p.name === 'Jugador' ? '' : p.name;
    }
    if (startCountrySelect) {
      startCountrySelect.value = `${p.code}|${p.flag}`;
    }
  }

  function commitStartIdentity() {
    if (!startNickInput || !startCountrySelect) return;
    const raw = startNickInput.value.trim();
    const [code, flag] = startCountrySelect.value.split('|');
    const nameToSave = raw || Store.getState().profile.name || 'Jugador';
    Store.saveProfile(nameToSave, code, flag);
    refreshHeader();
    renderLeaderboard();
  }

  const lbSubtitle = document.getElementById('lb-subtitle');
  const lbList = document.getElementById('lb-list');
  const lbMeSticky = document.getElementById('lb-me-sticky');
  const lbDrawer = document.getElementById('lb-drawer');
  const lbDrawerBackdrop = document.getElementById('lb-drawer-backdrop');

  function openLeaderboardDrawer() {
    if (Engine.getState() === 'playing') Engine.togglePause();
    renderLeaderboard();
    renderMiniMissions();
    lbDrawer.classList.add('open');
    lbDrawerBackdrop.classList.remove('hidden');
  }
  function closeLeaderboardDrawer() {
    lbDrawer.classList.remove('open');
    lbDrawerBackdrop.classList.add('hidden');
  }

  const miniMissionsList = document.getElementById('mini-missions-list');
  const upgradesGrid = document.getElementById('upgrades-grid');
  const skinsGrid = document.getElementById('skins-grid');
  const missionsGrid = document.getElementById('missions-grid');
  const streakDaysEl = document.getElementById('streak-days');

  const modalProfile = document.getElementById('modal-profile');
  const modalAd = document.getElementById('modal-ad');
  const modalVip = document.getElementById('modal-vip');
  const modalGameOver = document.getElementById('modal-gameover');

  function fmt(n) { return Math.floor(n).toLocaleString('es-CO'); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function showToast(text) {
    overtakeToast.textContent = text;
    overtakeToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => overtakeToast.classList.add('hidden'), 2400);
  }

  function showEventBanner(text) {
    eventBanner.textContent = text;
    eventBanner.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => eventBanner.classList.add('hidden'), 3200);
  }

  function refreshHeader() {
    const st = Store.getState();
    const sk = Store.getSkin();
    topBitsEl.textContent = fmt(st.bits);
    shopBitsEl.textContent = fmt(st.bits);
    profileSkinEl.textContent = st.vip ? '👑' : sk.icon;
    profileFlagEl.textContent = st.profile.flag;
    profileNameEl.textContent = st.profile.name;
    const dot = document.getElementById('missions-dot');
    if (dot) dot.classList.toggle('hidden', !Store.hasClaimableMissions());
  }

  function refreshOverlayMode() {
    const isDaily = activeMode === 'daily';
    overlayChip.textContent = isDaily
      ? `${tr('modeDailyChip')} (${Store.getTodayKey().slice(5)})`
      : tr('modeClassicChip');
    overlayDesc.innerHTML = isDaily ? tr('descDaily') : tr('descClassic');
    pregameBoostRow.classList.toggle('hidden', isDaily);
    btnFreeShield.classList.toggle('hidden', pregameBonusShield);
    shieldArmedBadge.classList.toggle('hidden', !pregameBonusShield);
  }

  function renderLeaderboard() {
    const scopeTxt = lbScope === 'daily' ? 'Reto Diario' : lbScope === 'country' ? 'Tu País' : (activeMode === 'daily' ? 'Reto Diario' : 'Clásico · Global');
    lbSubtitle.textContent = scopeTxt;

    const list = Store.getRanking(activeMode, lbScope, liveScore);
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

    lbList.innerHTML = list.slice(0, 15).map((e) => {
      const topCls = e.rank <= 3 ? `top${e.rank}` : '';
      const meCls = e.isMe ? 'is-me' : '';
      return `
        <div class="lb-row ${topCls} ${meCls}">
          <span class="lb-rank">${medals[e.rank] || '#' + e.rank}</span>
          <span>${e.flag}</span>
          <span class="lb-name">
            <span>${e.icon || ''}</span>
            ${esc(e.name)}
            <span class="lg-tag ${e.league.cls}">${e.league.label}</span>
          </span>
          <span class="lb-score">${fmt(e.score)}</span>
        </div>
      `;
    }).join('');

    const me = list.find((e) => e.isMe);
    if (me) {
      lbMeSticky.innerHTML = `
        <div class="lb-row is-me">
          <span class="lb-rank">#${me.rank}</span>
          <span>${me.flag}</span>
          <span class="lb-name">
            <span>${me.icon || ''}</span>
            ${esc(me.name)} (Tú)
            <span class="lg-tag ${me.league.cls}">${me.league.label}</span>
          </span>
          <span class="lb-score">${fmt(me.score)}</span>
        </div>
      `;
    }
  }

  let lastHud = { score: -1, best: -1, mult: -1, wave: -1, emp: -1, od: -1, odActive: null, rank: -1, diff: -1 };
  let lastLbRenderTs = 0;

  function updateHUD(data, forceLb = false) {
    liveScore = data.score;
    const scoreChanged = liveScore !== lastHud.score;
    const best = Math.max(Store.getBest(activeMode), liveScore);
    if (scoreChanged) { hudScore.textContent = fmt(liveScore); lastHud.score = liveScore; }
    if (best !== lastHud.best) { hudBest.textContent = fmt(best); lastHud.best = best; }
    if (data.mult !== lastHud.mult) { hudMult.textContent = `x${data.mult}`; lastHud.mult = data.mult; }
    if (data.wave !== lastHud.wave) { hudWave.textContent = data.wave; lastHud.wave = data.wave; }

    const emp = Math.round(data.empCharge);
    if (emp !== lastHud.emp) {
      barEmp.style.width = `${emp}%`;
      empPct.textContent = `${emp}%`;
      btnEmpMobile.classList.toggle('ready', emp >= 100);
      if (btnEmpPad) btnEmpPad.classList.toggle('ready', emp >= 100);
      if (empPadPct) empPadPct.textContent = emp >= 100 ? 'LISTO' : `${emp}%`;
      lastHud.emp = emp;
    }

    const od = Math.round(data.odPct);
    if (od !== lastHud.od || data.odActive !== lastHud.odActive) {
      barOd.style.width = `${od}%`;
      odPct.textContent = data.odActive ? 'ACTIVO!' : `${od}%`;
      lastHud.od = od;
      lastHud.odActive = data.odActive;
    }

    const now = performance.now();
    if (!forceLb && !scoreChanged && now - lastLbRenderTs < 350) return;
    if (!forceLb && now - lastLbRenderTs < 140) return;

    const rv = Store.getNextRival(activeMode, liveScore);
    const rankChanged = rv.myRank !== lastHud.rank;
    if (rankChanged) {
      hudRank.textContent = `#${rv.myRank}`;
      lastHud.rank = rv.myRank;
    }

    rivalBar.style.width = `${rv.pct}%`;

    if (lastRank !== null && rv.myRank < lastRank && liveScore > 0) {
      Audio.overtake();
      showToast(`🚀 ¡Subiste al puesto #${rv.myRank} Mundial!`);
    }
    lastRank = rv.myRank;

    if (rv.isFirst) {
      if (lastHud.diff !== 0) {
        rivalInfo.textContent = '👑 ¡Eres #1 MUNDIAL!';
        lastHud.diff = 0;
      }
    } else if (rv.rival && rv.diff !== lastHud.diff) {
      rivalInfo.textContent = `${fmt(rv.diff)} pts → ${rv.rival.flag} ${rv.rival.name} (#${rv.rival.rank})`;
      lastHud.diff = rv.diff;
    }

    if (forceLb || rankChanged || now - lastLbRenderTs > 420) {
      lastLbRenderTs = now;
      renderLeaderboard();
    }
  }

  function renderMiniMissions() {
    const st = Store.getState();
    miniMissionsList.innerHTML = st.missions.map((m, idx) => {
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      const ready = !m.claimed && m.progress >= m.target;
      return `
        <div class="mini-m">
          <div class="mini-m-top">
            <span>${m.claimed ? '✅' : ready ? '🎁' : '•'} ${esc(m.label)}</span>
            <strong>${m.claimed ? 'LISTO' : `${m.progress}/${m.target}`}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill emp-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');
  }

  function renderShop() {
    const st = Store.getState();
    upgradesGrid.innerHTML = Store.UPGRADES.map((u) => {
      const lvl = st.upgrades[u.id] || 0;
      const maxed = lvl >= u.max;
      const cost = maxed ? 0 : u.costs[lvl];
      const canAfford = st.bits >= cost;
      const dots = Array.from({ length: u.max }, (_, i) => `<span class="${i < lvl ? 'on' : ''}"></span>`).join('');
      return `
        <div class="shop-card">
          <div class="shop-top">
            <span class="shop-icon">${u.icon}</span>
            <span class="lvl-badge">NVL ${lvl}/${u.max}</span>
          </div>
          <div class="shop-title">${u.name}</div>
          <p class="shop-desc">${u.desc}</p>
          <div class="lvl-dots">${dots}</div>
          <button class="${maxed ? 'btn-ghost' : canAfford ? 'btn-primary' : 'btn-ghost'}" data-buy-up="${u.id}" ${maxed || !canAfford ? 'disabled' : ''}>
            ${maxed ? '✅ MÁXIMO' : `Mejorar · ${cost} 💎`}
          </button>
        </div>
      `;
    }).join('');

    upgradesGrid.querySelectorAll('[data-buy-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (Store.buyUpgrade(btn.dataset.buyUp)) {
          Audio.buy();
          refreshHeader();
          renderShop();
          showToast('⚙️ ¡Mejora instalada!');
        }
      });
    });

    skinsGrid.innerHTML = Store.SKINS.map((sk) => {
      const owned = st.ownedSkins.includes(sk.id) || (sk.vipFree && st.vip);
      const eq = st.equippedSkin === sk.id;
      const canAfford = st.bits >= sk.cost;
      return `
        <div class="shop-card ${eq ? 'equipped' : ''}">
          <div class="skin-preview">
            <div class="skin-orb" style="background:${sk.color};box-shadow:0 0 24px ${sk.color};"></div>
          </div>
          <div class="shop-top">
            <span class="shop-title">${sk.icon} ${sk.name}</span>
            ${eq ? '<span class="lvl-badge">EQUIPADA</span>' : ''}
          </div>
          <p class="shop-desc">${sk.desc}</p>
          <button class="${eq ? 'btn-ghost' : owned ? 'btn-primary' : canAfford ? 'btn-amber' : 'btn-ghost'}" data-skin="${sk.id}" ${(!owned && !canAfford) || eq ? 'disabled' : ''}>
            ${eq ? '✓ En uso' : owned ? 'Equipar nave' : `Desbloquear · ${sk.cost} 💎`}
          </button>
        </div>
      `;
    }).join('');

    skinsGrid.querySelectorAll('[data-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (Store.buyOrEquipSkin(btn.dataset.skin)) {
          Audio.buy();
          refreshHeader();
          renderShop();
          renderLeaderboard();
          showToast('🛸 ¡Nave equipada!');
        }
      });
    });
  }

  function renderMissions() {
    const st = Store.getState();
    streakDaysEl.textContent = `${st.streakDays} ${st.streakDays === 1 ? 'día' : 'días'}`;
    missionsGrid.innerHTML = st.missions.map((m, idx) => {
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      const ready = !m.claimed && m.progress >= m.target;
      return `
        <div class="mission-card ${m.claimed || ready ? 'done' : ''}">
          <div class="shop-top">
            <span class="shop-title">${esc(m.label)}</span>
            <span class="mission-reward">+${m.reward} 💎</span>
          </div>
          <div class="bar-track"><div class="bar-fill emp-fill" style="width:${pct}%"></div></div>
          <div class="shop-top" style="font-size:0.8rem;color:var(--muted);">
            <span>Progreso: ${m.progress} / ${m.target}</span>
            <span>${pct}%</span>
          </div>
          <button class="${ready ? 'btn-primary' : 'btn-ghost'}" data-claim="${idx}" ${ready ? '' : 'disabled'}>
            ${m.claimed ? '✅ Reclamada' : ready ? `🎁 Reclamar +${m.reward} 💎` : 'En progreso...'}
          </button>
        </div>
      `;
    }).join('');

    missionsGrid.querySelectorAll('[data-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reward = Store.claimMission(Number(btn.dataset.claim));
        if (reward > 0) {
          Audio.powerup();
          refreshHeader();
          renderMissions();
          renderMiniMissions();
          showToast(`💎 ¡Reclamaste +${reward} Cristales!`);
        }
      });
    });
  }

  function switchTab(tabId) {
    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    tabViews.forEach((v) => v.classList.toggle('active', v.id === `tab-${tabId}`));
    if (tabId !== 'play' && Engine.getState() === 'playing') {
      Engine.togglePause();
    }
    if (tabId === 'shop') renderShop();
    if (tabId === 'missions') renderMissions();
  }

  function runRewardedAd(title, onComplete) {
    // Use real CrazyGames SDK v3 Rewarded Ad when inside CrazyGames; clean fallback modal outside
    SDK.requestAd('rewarded', {
      onStart: () => {
        if (Engine.getState() === 'playing') Engine.togglePause();
      },
      onReward: () => {
        onComplete && onComplete();
      },
      onFinish: (ok = true) => {
        if (ok === false) {
          showToast(I18N.getLang() === 'en' ? 'Ad unavailable right now' : 'Anuncio no disponible ahora');
        }
      },
      onFallback: () => {
        if (adTimer) clearInterval(adTimer);
        document.getElementById('ad-title').textContent = title;
        const tEl = document.getElementById('ad-timer');
        const bEl = document.getElementById('ad-bar');
        tEl.textContent = '3';
        bEl.style.width = '0%';
        modalAd.classList.remove('hidden');

        const startTs = performance.now();
        const totalMs = 2000;
        adTimer = setInterval(() => {
          const el = performance.now() - startTs;
          bEl.style.width = `${Math.min(100, (el / totalMs) * 100)}%`;
          tEl.textContent = Math.max(1, Math.ceil((totalMs - el) / 660));
          if (el >= totalMs) {
            clearInterval(adTimer);
            adTimer = null;
            modalAd.classList.add('hidden');
            onComplete && onComplete();
          }
        }, 55);
      }
    });
  }

  function syncPauseBtn(st) {
    const btn = document.getElementById('btn-pause');
    if (btn) btn.textContent = st === 'paused' ? tr('resume') : tr('pause');
    if (btnPausePad) btnPausePad.textContent = st === 'paused' ? '▶' : '⏸';
    if (st === 'playing') SDK.gameplayStart();
    else SDK.gameplayStop();
  }

  function applyLanguage() {
    const btnLang = document.getElementById('btn-lang');
    if (btnLang) btnLang.textContent = I18N.getLang().toUpperCase();
    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };

    setTxt('nav-play', tr('play'));
    setTxt('btn-open-lb', tr('top'));
    setTxt('nav-shop', tr('shop'));
    const navM = document.getElementById('nav-missions');
    if (navM) navM.innerHTML = `${tr('missions')} <span class="notif-dot ${Store.hasClaimableMissions() ? '' : 'hidden'}" id="missions-dot"></span>`;
    setTxt('btn-vip-open', tr('bonus'));
    setTxt('btn-start-run', tr('playNow'));
    setTxt('btn-restart', tr('restart'));
    setTxt('btn-emp-mobile', tr('fireEmp'));
    setTxt('bonus-title', tr('bonusTitle'));
    setHtml('bonus-desc', tr('bonusDesc'));
    setTxt('bonus-btn-txt', tr('bonusBtn'));
    setTxt('btn-vip-close', tr('close'));
    setTxt('go-retry', tr('playAgain'));
    setTxt('btn-goto-missions', tr('seeAll'));

    const lblName = document.querySelector('.start-name-label');
    if (lblName) lblName.textContent = tr('nameLabel');
    if (startNickInput) startNickInput.placeholder = tr('namePlaceholder');
    const shieldBadge = document.getElementById('shield-armed-badge');
    if (shieldBadge) shieldBadge.textContent = tr('shieldArmed');
    if (btnFreeShield) btnFreeShield.innerHTML = `<span class="ad-chip">🎬 AD</span> ${tr('freeShield')}`;
    const ctrlWrap = document.querySelector('.controls-mini');
    if (ctrlWrap) ctrlWrap.innerHTML = tr('controls').map((c) => `<span>${c}</span>`).join('');

    const scopeMap = { world: 'world', country: 'country', daily: 'today' };
    scopeBtns.forEach((b) => { b.textContent = tr(scopeMap[b.dataset.scope] || 'world'); });

    const modeMap = { classic: tr('classic'), daily: `${tr('daily')} <span id="daily-tag">(${Store.getTodayKey().slice(5)})</span>` };
    modeBtns.forEach((b) => { b.innerHTML = modeMap[b.dataset.mode]; });

    syncPauseBtn(Engine.getState());
    refreshOverlayMode();
    renderLeaderboard();
  }

  function startNewRun() {
    modalGameOver.classList.add('hidden');
    startOverlay.classList.add('hidden');
    lastRank = null;
    liveScore = 0;
    doubledBits = false;
    lastEarnedBits = 0;
    runCredited = { bits: 0, orbs: 0, grazes: 0, kills: 0, overdrives: 0 };
    syncPauseBtn('playing');
    const useShield = activeMode === 'classic' && pregameBonusShield;
    pregameBonusShield = false;
    refreshOverlayMode();
    Engine.startRun(activeMode, useShield);
    lastHud = { score: -1, best: -1, mult: -1, wave: -1, emp: -1, od: -1, odActive: null, rank: -1, diff: -1 };
    updateHUD({ score: 0, mult: 1, wave: 1, empCharge: 100, odPct: 0, odActive: false }, true);
  }

  function handleGameOver(stats) {
    const deltaStats = {
      score: stats.score,
      flagged: !!stats.flagged,
      wave: stats.wave,
      orbs: Math.max(0, (stats.orbs || 0) - runCredited.orbs),
      grazes: Math.max(0, (stats.grazes || 0) - runCredited.grazes),
      kills: Math.max(0, (stats.kills || 0) - runCredited.kills),
      overdrives: Math.max(0, (stats.overdrives || 0) - runCredited.overdrives)
    };
    const res = Store.recordRun(activeMode, deltaStats);
    // Avoid double-awarding base crystals if revived earlier
    let totalRunBits = res.earnedBits;
    if (runCredited.bits > 0) {
      const extraBits = Math.max(0, res.earnedBits - runCredited.bits);
      // Store.recordRun already added res.earnedBits; refund overlap if any
      if (res.earnedBits > extraBits) {
        Store.getState().bits = Math.max(0, Store.getState().bits - (res.earnedBits - extraBits));
        Store.addBits(0); // persist
      }
      totalRunBits = runCredited.bits + extraBits;
    }
    runCredited = {
      bits: totalRunBits,
      orbs: stats.orbs || 0,
      grazes: stats.grazes || 0,
      kills: stats.kills || 0,
      overdrives: stats.overdrives || 0
    };
    lastEarnedBits = totalRunBits;
    syncPauseBtn('gameover');
    refreshHeader();
    renderMiniMissions();
    renderLeaderboard();

    const list = Store.getRanking(activeMode, activeMode === 'daily' ? 'daily' : 'world', stats.score);
    const me = list.find((e) => e.isMe);

    const tag = document.getElementById('go-tag');
    if (stats.flagged) {
      tag.textContent = I18N.getLang() === 'en' ? '⚠️ INVALID RUN (CLOCK TAMPER)' : '⚠️ PARTIDA NO VÁLIDA (RELOJ ALTERADO)';
      tag.classList.remove('record');
    } else if (res.isNewRecord && stats.score > 0) {
      tag.textContent = tr('newRecord');
      tag.classList.add('record');
      SDK.happytime();
    } else {
      tag.textContent = tr('gameOver');
      tag.classList.remove('record');
    }
    runsCompleted++;

    document.getElementById('go-score').textContent = fmt(stats.score);
    document.getElementById('go-rank').textContent = me
      ? `Puesto #${me.rank} en el Top ${activeMode === 'daily' ? 'Diario' : 'Mundial'} (${me.league.label})`
      : '';
    document.getElementById('go-wave').textContent = stats.wave;
    document.getElementById('go-grazes').textContent = stats.grazes;
    document.getElementById('go-overdrives').textContent = stats.overdrives;
    document.getElementById('go-bits').textContent = `+${totalRunBits} 💎`;
    document.getElementById('go-double-amt').textContent = `+${totalRunBits}`;

    document.getElementById('go-revive').classList.toggle('hidden', !stats.canRevive);
    document.getElementById('go-double-bits').classList.toggle('hidden', doubledBits || totalRunBits <= 0);
    modalGameOver.classList.remove('hidden');
  }

  // Wire Engine
  Engine.init({
    onTick: updateHUD,
    onBanner: showEventBanner,
    onGameOver: handleGameOver,
    onPauseChange: syncPauseBtn
  });

  // Wire Events
  document.getElementById('btn-brand-home').addEventListener('click', () => { Audio.click(); closeLeaderboardDrawer(); switchTab('play'); });
  document.getElementById('btn-open-lb').addEventListener('click', () => { Audio.click(); openLeaderboardDrawer(); });
  document.getElementById('btn-rank-pill').addEventListener('click', () => { Audio.click(); openLeaderboardDrawer(); });
  document.getElementById('btn-close-lb').addEventListener('click', () => { Audio.click(); closeLeaderboardDrawer(); });
  lbDrawerBackdrop.addEventListener('click', closeLeaderboardDrawer);
  window.addEventListener('keydown', (e) => { if (e.code === 'Escape') closeLeaderboardDrawer(); });
  document.getElementById('go-open-lb').addEventListener('click', () => {
    Audio.click();
    modalGameOver.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    openLeaderboardDrawer();
  });

  navBtns.forEach((b) => b.addEventListener('click', () => { Audio.click(); closeLeaderboardDrawer(); switchTab(b.dataset.tab); }));
  document.getElementById('btn-goto-missions').addEventListener('click', () => { Audio.click(); closeLeaderboardDrawer(); switchTab('missions'); });

  modeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      Audio.click();
      activeMode = b.dataset.mode;
      modeBtns.forEach((x) => x.classList.toggle('active', x.dataset.mode === activeMode));
      lbScope = activeMode === 'daily' ? 'daily' : 'world';
      scopeBtns.forEach((x) => x.classList.toggle('active', x.dataset.scope === lbScope));
      Engine.stopToIdle();
      syncPauseBtn('idle');
      liveScore = 0;
      startOverlay.classList.remove('hidden');
      refreshOverlayMode();
      lastHud = { score: -1, best: -1, mult: -1, wave: -1, emp: -1, od: -1, odActive: null, rank: -1, diff: -1 };
      updateHUD({ score: 0, mult: 1, wave: 1, empCharge: 100, odPct: 0, odActive: false }, true);
    });
  });

  scopeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      Audio.click();
      lbScope = b.dataset.scope;
      scopeBtns.forEach((x) => x.classList.toggle('active', x.dataset.scope === lbScope));
      renderLeaderboard();
    });
  });

  document.getElementById('btn-start-run').addEventListener('click', () => {
    commitStartIdentity();
    Audio.click();
    startNewRun();
  });

  if (startNickInput) {
    startNickInput.addEventListener('input', () => {
      const raw = startNickInput.value.trim();
      const [code, flag] = startCountrySelect.value.split('|');
      Store.saveProfile(raw || 'Jugador', code, flag);
      refreshHeader();
      renderLeaderboard();
    });
    startNickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitStartIdentity();
        Audio.click();
        startNewRun();
      }
    });
  }
  if (startCountrySelect) {
    startCountrySelect.addEventListener('change', () => {
      commitStartIdentity();
      Audio.click();
    });
  }

  btnFreeShield.addEventListener('click', () => {
    runRewardedAd('Activando Escudo Inicial 🛡️', () => {
      pregameBonusShield = true;
      refreshOverlayMode();
      Audio.powerup();
    });
  });

  document.getElementById('btn-pause').addEventListener('click', () => {
    const st = Engine.togglePause();
    document.getElementById('btn-pause').textContent = st === 'paused' ? '▶ Reanudar' : '⏸ Pausa';
  });
  document.getElementById('btn-restart').addEventListener('click', () => {
    Audio.click();
    startNewRun();
  });
  btnEmpMobile.addEventListener('click', () => Engine.triggerEMP());
  if (btnEmpPad) {
    btnEmpPad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Engine.triggerEMP();
    });
  }
  if (btnPausePad) btnPausePad.addEventListener('click', () => Engine.togglePause());
  if (btnRestartPad) btnRestartPad.addEventListener('click', () => { Audio.click(); startNewRun(); });

  // 360° Analog Virtual Joystick for Mobile Touch (zero finger on arena!)
  (function initMobileJoystick() {
    const zone = document.getElementById('joystick-zone');
    const base = document.getElementById('joystick-base');
    const knob = document.getElementById('joystick-knob');
    if (!zone || !base || !knob) return;

    let activeId = null;
    const maxRadius = 46;

    function updateStick(clientX, clientY) {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      Engine.setJoystick(dx / maxRadius, dy / maxRadius);
    }

    function resetStick() {
      activeId = null;
      base.classList.remove('active');
      knob.style.transform = 'translate3d(0, 0, 0)';
      Engine.setJoystick(0, 0);
    }

    zone.addEventListener('pointerdown', (e) => {
      if (activeId !== null) return;
      e.preventDefault();
      activeId = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch {}
      base.classList.add('active');
      updateStick(e.clientX, e.clientY);
    });

    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });

    zone.addEventListener('pointerup', (e) => {
      if (e.pointerId !== activeId) return;
      resetStick();
    });
    zone.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== activeId) return;
      resetStick();
    });
  })();

  // Audio controls
  const btnMusic = document.getElementById('btn-music');
  const btnSfx = document.getElementById('btn-sfx');
  btnMusic.classList.add('off');
  btnMusic.addEventListener('click', () => {
    const on = Audio.toggleMusic();
    btnMusic.classList.toggle('off', !on);
  });
  btnSfx.addEventListener('click', () => {
    const on = Audio.toggleSfx();
    btnSfx.textContent = on ? '🔊' : '🔇';
    btnSfx.classList.toggle('off', !on);
  });

  // Profile modal
  document.getElementById('btn-profile').addEventListener('click', () => {
    const p = Store.getState().profile;
    document.getElementById('input-nick').value = p.name;
    document.getElementById('input-country').value = `${p.code}|${p.flag}`;
    modalProfile.classList.remove('hidden');
  });
  document.getElementById('btn-profile-cancel').addEventListener('click', () => modalProfile.classList.add('hidden'));
  document.getElementById('btn-profile-save').addEventListener('click', () => {
    const nick = document.getElementById('input-nick').value;
    const [code, flag] = document.getElementById('input-country').value.split('|');
    Store.saveProfile(nick, code, flag);
    syncStartIdentityInputs();
    refreshHeader();
    renderLeaderboard();
    modalProfile.classList.add('hidden');
    Audio.click();
  });

  // Free Crystal Chest modal (Rewarded Ad)
  document.getElementById('btn-vip-open').addEventListener('click', () => {
    Audio.click();
    if (Engine.getState() === 'playing') Engine.togglePause();
    modalVip.classList.remove('hidden');
  });
  document.getElementById('btn-vip-close').addEventListener('click', () => modalVip.classList.add('hidden'));
  document.getElementById('btn-vip-demo').addEventListener('click', () => {
    modalVip.classList.add('hidden');
    runRewardedAd(tr('bonusTitle'), () => {
      Store.addBits(75);
      refreshHeader();
      renderShop();
      Audio.powerup();
      showToast(I18N.getLang() === 'en' ? '💎 Claimed +75 Crystals!' : '💎 ¡Reclamaste +75 Cristales!');
    });
  });

  // Language switcher
  const btnLang = document.getElementById('btn-lang');
  if (btnLang) {
    btnLang.addEventListener('click', () => {
      Audio.click();
      I18N.toggle();
      applyLanguage();
    });
  }

  // Auto-pause & mute when switching browser tab (CrazyGames QA best practice)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      Audio.setAdMuted(true);
      if (Engine.getState() === 'playing') Engine.togglePause();
    } else {
      Audio.setAdMuted(false);
    }
  });

  // Game Over actions
  document.getElementById('go-revive').addEventListener('click', () => {
    modalGameOver.classList.add('hidden');
    runRewardedAd(tr('reviveBtn'), () => {
      Engine.revive();
      SDK.gameplayStart();
    });
  });
  document.getElementById('go-double-bits').addEventListener('click', () => {
    runRewardedAd(tr('doubleBtn'), () => {
      doubledBits = true;
      Store.addBits(lastEarnedBits);
      refreshHeader();
      document.getElementById('go-bits').textContent = `+${lastEarnedBits * 2} 💎`;
      document.getElementById('go-double-bits').classList.add('hidden');
      Audio.powerup();
      showToast(I18N.getLang() === 'en' ? `💎 +${lastEarnedBits} Bonus Crystals!` : `💎 ¡Ganaste +${lastEarnedBits} Cristales extra!`);
    });
  });
  document.getElementById('go-retry').addEventListener('click', () => {
    Audio.click();
    // Commercial / Midgame break on Poki (every retry; Poki auto-throttles) or CrazyGames (every 3rd run)
    const shouldBreak =
      (SDK.getProvider() === 'poki' && runsCompleted > 0) ||
      (SDK.isCrazyGames() && runsCompleted > 0 && runsCompleted % 3 === 0);
    if (shouldBreak) {
      modalGameOver.classList.add('hidden');
      SDK.requestAd('midgame', {
        onFinish: () => startNewRun()
      });
    } else {
      startNewRun();
    }
  });
  document.getElementById('go-shop').addEventListener('click', () => {
    modalGameOver.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    switchTab('shop');
  });

  // Init UI + CrazyGames SDK v3
  document.getElementById('daily-tag').textContent = `(${Store.getTodayKey().slice(5)})`;
  syncStartIdentityInputs();
  refreshHeader();
  applyLanguage();
  renderMiniMissions();
  updateHUD({ score: 0, mult: 1, wave: 1, empCharge: 100, odPct: 0, odActive: false }, true);

  // Animated Studio Splash Screen (BALMES GAMES) + SDK loading hooks
  (function runSplash() {
    const splash = document.getElementById('splash-screen');
    const bar = document.getElementById('splash-bar-fill');
    const pctEl = document.getElementById('splash-pct');
    const statusEl = document.getElementById('splash-status');
    SDK.init().then(() => SDK.loadingStart());
    if (!splash) { SDK.loadingStop(); return; }

    const sTexts = tr('splashSteps');
    const steps = [
      { at: 0,  txt: sTexts[0] },
      { at: 35, txt: sTexts[1] },
      { at: 70, txt: sTexts[2] },
      { at: 95, txt: sTexts[3] }
    ];

    let done = false;
    const duration = 2000;
    const start = performance.now();

    function finishSplash() {
      if (done) return;
      done = true;
      SDK.loadingStop();
      if (bar) bar.style.width = '100%';
      if (pctEl) pctEl.textContent = '100%';
      splash.classList.add('fade-out');
      setTimeout(() => splash.classList.add('hidden'), 460);
    }

    splash.addEventListener('click', () => {
      Audio.click();
      finishSplash();
    });

    function stepSplash(now) {
      if (done) return;
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-out progress
      const eased = 1 - Math.pow(1 - t, 2.2);
      const pct = Math.round(eased * 100);
      if (bar) bar.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      for (let i = steps.length - 1; i >= 0; i--) {
        if (pct >= steps[i].at) {
          if (statusEl) statusEl.textContent = steps[i].txt;
          break;
        }
      }
      if (t >= 1) {
        setTimeout(finishSplash, 180);
      } else {
        requestAnimationFrame(stepSplash);
      }
    }
    requestAnimationFrame(stepSplash);
  })();
})();
