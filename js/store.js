// Persistent Store: Profile, Global Leaderboard, Upgrades, Skins, Daily Missions & VIP Demo
window.GameStore = (function () {
  const KEY = 'hyperpulse_v2_save';

  const UPGRADES = [
    {
      id: 'emp',
      icon: '⚡',
      name: 'Reactor EMP',
      desc: 'Recarga tu pulso EMP +15% más rápido y amplía su radio de explosión.',
      max: 5,
      costs: [60, 140, 260, 440, 700]
    },
    {
      id: 'magnet',
      icon: '🧲',
      name: 'Imán de Orbes',
      desc: 'Atrae orbes dorados y power-ups desde mayor distancia (+26px por nivel).',
      max: 5,
      costs: [50, 120, 230, 390, 620]
    },
    {
      id: 'overdrive',
      icon: '🔥',
      name: 'Núcleo Overdrive',
      desc: 'Carga Overdrive más rápido y extiende su duración +0.9s por nivel.',
      max: 5,
      costs: [75, 165, 300, 500, 780]
    },
    {
      id: 'shield',
      icon: '🛡️',
      name: 'Escudo Inicial',
      desc: 'Nvl 1: empiezas con 1 escudo. Nvl 2: invulnerabilidad extendida. Nvl 3: 2 escudos iniciales.',
      max: 3,
      costs: [140, 360, 720]
    },
    {
      id: 'bits',
      icon: '💎',
      name: 'Extractor de Cristales',
      desc: 'Aumenta los 💎 Cristales ganados al final de cada partida (+20% por nivel).',
      max: 5,
      costs: [65, 150, 280, 460, 720]
    }
  ];

  const SKINS = [
    { id: 'emerald', name: 'Pulso Esmeralda', icon: '🟢', color: '#00f5a0', trail: '#00f5a0', shape: 'orb',     cost: 0,    desc: 'Clásico núcleo de energía cuántica.' },
    { id: 'solar',   name: 'Fénix Solar',     icon: '🔥', color: '#ffb703', trail: '#fb923c', shape: 'chevron', cost: 180,  desc: 'Ala delta ardiente de alta velocidad.' },
    { id: 'cyber',   name: 'Espectro Ciber',  icon: '💠', color: '#00f0ff', trail: '#38bdf8', shape: 'diamond', cost: 400,  desc: 'Prisma neón diseñado para rozones extremos.' },
    { id: 'nebula',  name: 'Dragón Neón',     icon: '🟣', color: '#c084fc', trail: '#f472b6', shape: 'fighter', cost: 720,  desc: 'Caza estelar de doble estela plasmática.' },
    { id: 'legend',  name: 'Corona Leyenda',  icon: '👑', color: '#fde047', trail: '#00f5a0', shape: 'star',    cost: 1400, vipFree: true, desc: 'Emblema exclusivo de élite mundial (o gratis con VIP).' }
  ];

  const MISSION_TEMPLATES = [
    { id: 'orbs',      label: (t) => `Atrapa ${t} orbes dorados`,         targets: [18, 28, 40], reward: 95 },
    { id: 'grazes',    label: (t) => `Haz ${t} rozones a peligros`,       targets: [6, 10, 15],  reward: 110 },
    { id: 'kills',     label: (t) => `Destruye ${t} peligros (EMP/OD)`,   targets: [12, 20, 32], reward: 120 },
    { id: 'overdrive', label: (t) => `Activa Overdrive ${t} veces`,       targets: [2, 3, 4],    reward: 130 },
    { id: 'wave',      label: (t) => `Alcanza la Oleada ${t}`,            targets: [3, 4, 5],    reward: 140, singleRun: true },
    { id: 'score',     label: (t) => `Logra ${t.toLocaleString('es-CO')} pts en una partida`, targets: [1200, 2200, 3500], reward: 150, singleRun: true }
  ];

  const BOTS = [
    { name: 'Kira_JP',    code: 'JP', flag: '🇯🇵', icon: '👑' },
    { name: 'SoraX',      code: 'KR', flag: '🇰🇷', icon: '🟣' },
    { name: 'MateoPro',   code: 'CO', flag: '🇨🇴', icon: '💠' },
    { name: 'ElMago_MX',  code: 'MX', flag: '🇲🇽', icon: '🔥' },
    { name: 'Valkiria',   code: 'ES', flag: '🇪🇸', icon: '💠' },
    { name: 'PixelKing',  code: 'US', flag: '🇺🇸', icon: '👑' },
    { name: 'LucasBR',    code: 'BR', flag: '🇧🇷', icon: '🔥' },
    { name: 'Nati_AR',    code: 'AR', flag: '🇦🇷', icon: '🟣' },
    { name: 'Camilo99',   code: 'CO', flag: '🇨🇴', icon: '🔥' },
    { name: 'DiegoCL',    code: 'CL', flag: '🇨🇱', icon: '🟢' },
    { name: 'TaroNova',   code: 'JP', flag: '🇯🇵', icon: '💠' },
    { name: 'Sofi_PE',    code: 'PE', flag: '🇵🇪', icon: '🟢' },
    { name: 'Carlos_MX',  code: 'MX', flag: '🇲🇽', icon: '🟢' },
    { name: 'AndresCO',   code: 'CO', flag: '🇨🇴', icon: '🔥' },
    { name: 'ZetaWave',   code: 'ES', flag: '🇪🇸', icon: '🟢' },
    { name: 'Luna_AR',    code: 'AR', flag: '🇦🇷', icon: '💠' },
    { name: 'Riku_KR',    code: 'KR', flag: '🇰🇷', icon: '🟢' },
    { name: 'Bruno_BR',   code: 'BR', flag: '🇧🇷', icon: '🟢' },
    { name: 'ValenCO',    code: 'CO', flag: '🇨🇴', icon: '🟢' },
    { name: 'AlexUS',     code: 'US', flag: '🇺🇸', icon: '🟢' },
    { name: 'Dani_MX',    code: 'MX', flag: '🇲🇽', icon: '🟢' },
    { name: 'Leo_CO',     code: 'CO', flag: '🇨🇴', icon: '🟢' }
  ];

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function createRNG(seedStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function defaultState() {
    return {
      profile: { name: 'Jugador', code: 'CO', flag: '🇨🇴' },
      bits: 80, // starter crystals so player can test shop quickly
      vip: false,
      bestClassic: 0,
      dailyScores: {}, // { 'YYYY-MM-DD': score }
      upgrades: { emp: 0, magnet: 0, overdrive: 0, shield: 0, bits: 0 },
      ownedSkins: ['emerald'],
      equippedSkin: 'emerald',
      missionsDate: '',
      missions: [],
      streakDays: 1,
      lastPlayDate: ''
    };
  }

  function computeSig(st) {
    const payload = [
      st.bestClassic || 0,
      st.bits || 0,
      JSON.stringify(st.dailyScores || {}),
      JSON.stringify(st.upgrades || {}),
      (st.ownedSkins || []).join(','),
      'bp-fair-v2'
    ].join('|');
    let h = 2166136261 >>> 0;
    for (let i = 0; i < payload.length; i++) {
      h ^= payload.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const def = defaultState();
        const merged = {
          ...def,
          ...parsed,
          profile: { ...def.profile, ...(parsed.profile || {}) },
          upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) }
        };
        // Reject manual localStorage tampering if signed save hash does not match
        if (parsed._sig && parsed._sig !== computeSig(merged)) {
          return def;
        }
        // Sanity clamp upgrade levels & scores
        UPGRADES.forEach((u) => {
          merged.upgrades[u.id] = Math.max(0, Math.min(u.max, Math.floor(merged.upgrades[u.id] || 0)));
        });
        merged.bestClassic = Math.max(0, Math.min(500000, Math.floor(merged.bestClassic || 0)));
        merged.bits = Math.max(0, Math.min(250000, Math.floor(merged.bits || 0)));
        return merged;
      }
    } catch {}
    return defaultState();
  }

  function save() {
    try {
      state._sig = computeSig(state);
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }

  function ensureDailyMissions() {
    const today = getTodayKey();
    if (state.missionsDate === today && state.missions.length === 3) return;
    const rng = createRNG(`hp-missions-${today}`);
    const pool = MISSION_TEMPLATES.slice().sort(() => rng() - 0.5).slice(0, 3);
    state.missionsDate = today;
    state.missions = pool.map((tpl, idx) => {
      const tier = Math.min(2, idx);
      const target = tpl.targets[tier];
      return {
        id: tpl.id,
        label: tpl.label(target),
        target,
        progress: 0,
        reward: tpl.reward + tier * 25,
        singleRun: !!tpl.singleRun,
        claimed: false
      };
    });
    // Update streak
    if (state.lastPlayDate && state.lastPlayDate !== today) {
      const prev = new Date(state.lastPlayDate + 'T00:00:00');
      const curr = new Date(today + 'T00:00:00');
      const diffDays = Math.round((curr - prev) / 86400000);
      state.streakDays = diffDays === 1 ? state.streakDays + 1 : 1;
    }
    state.lastPlayDate = today;
    save();
  }

  ensureDailyMissions();

  function getSkin(id = state.equippedSkin) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  function getBest(mode = 'classic') {
    if (mode === 'daily') return state.dailyScores[getTodayKey()] || 0;
    return state.bestClassic || 0;
  }

  function getLeague(rank) {
    if (rank === 1) return { label: 'LEYENDA', cls: 'lg-legend' };
    if (rank <= 3) return { label: 'DIAMANTE', cls: 'lg-diamond' };
    if (rank <= 8) return { label: 'ORO', cls: 'lg-gold' };
    if (rank <= 15) return { label: 'PLATA', cls: 'lg-silver' };
    return { label: 'BRONCE', cls: 'lg-bronze' };
  }

  const botsCache = {};
  function generateBots(mode) {
    const cacheKey = mode === 'daily' ? `daily-${getTodayKey()}` : 'classic';
    if (botsCache[cacheKey]) return botsCache[cacheKey];
    const seed = mode === 'daily' ? `hp2-daily-${getTodayKey()}` : 'hp2-classic-global-v2';
    const rng = createRNG(seed);
    const maxScore = mode === 'daily' ? 9800 : 14800;
    const minScore = 260;
    const result = BOTS.map((bot, idx) => {
      const t = 1 - idx / (BOTS.length - 1);
      const base = minScore + Math.pow(t, 1.62) * (maxScore - minScore);
      const jitter = (rng() - 0.5) * 0.14 * base;
      return {
        id: `bot-${idx}`,
        name: bot.name,
        code: bot.code,
        flag: bot.flag,
        icon: bot.icon,
        score: Math.max(80, Math.round((base + jitter) / 10) * 10),
        isMe: false
      };
    });
    botsCache[cacheKey] = result;
    return result;
  }

  function getRanking(mode = 'classic', scope = 'world', liveScore = 0) {
    const effMode = scope === 'daily' ? 'daily' : mode;
    const bots = generateBots(effMode);
    const myBest = getBest(effMode);
    const myScore = Math.max(myBest, Math.floor(liveScore));
    const skin = getSkin();

    let list = [
      ...bots,
      {
        id: 'me',
        name: state.profile.name,
        code: state.profile.code,
        flag: state.profile.flag,
        icon: state.vip ? '👑' : skin.icon,
        score: myScore,
        isMe: true,
        vip: state.vip
      }
    ];
    if (scope === 'country') {
      list = list.filter((e) => e.code === state.profile.code);
    }
    list.sort((a, b) => b.score - a.score || (a.isMe ? -1 : 1));
    return list.map((e, i) => ({ ...e, rank: i + 1, league: getLeague(i + 1) }));
  }

  function getNextRival(mode, liveScore) {
    const list = getRanking(mode, mode === 'daily' ? 'daily' : 'world', liveScore);
    const idx = list.findIndex((e) => e.isMe);
    const me = list[idx];
    if (idx <= 0) {
      return { isFirst: true, myRank: 1, rival: null, diff: 0, pct: 100 };
    }
    const rival = list[idx - 1];
    const below = list[idx + 1] ? list[idx + 1].score : 0;
    const span = Math.max(1, rival.score - below);
    const pct = Math.max(4, Math.min(100, ((liveScore - below) / span) * 100));
    return {
      isFirst: false,
      myRank: me.rank,
      rival,
      diff: Math.max(1, rival.score - Math.floor(liveScore) + 1),
      pct
    };
  }

  function recordRun(mode, stats) {
    ensureDailyMissions();
    if (stats && stats.flagged) {
      return { isNewRecord: false, earnedBits: 0, best: getBest(mode), flagged: true };
    }
    const s = Math.max(0, Math.min(500000, Math.floor(stats.score || 0)));
    const prevBest = getBest(mode);
    const isNewRecord = s > prevBest;
    if (isNewRecord) {
      if (mode === 'daily') state.dailyScores[getTodayKey()] = s;
      else state.bestClassic = s;
    }

    // Calculate crystals earned
    const bitsBonus = 1 + (state.upgrades.bits || 0) * 0.2 + (state.vip ? 0.25 : 0);
    const baseBits = Math.max(5, Math.floor(s / 45) + (stats.wave || 1) * 4 + (stats.grazes || 0) * 2);
    const earnedBits = Math.round(baseBits * bitsBonus);
    state.bits += earnedBits;

    // Update daily missions
    state.missions.forEach((m) => {
      if (m.claimed) return;
      if (m.id === 'orbs') m.progress = Math.min(m.target, m.progress + (stats.orbs || 0));
      if (m.id === 'grazes') m.progress = Math.min(m.target, m.progress + (stats.grazes || 0));
      if (m.id === 'kills') m.progress = Math.min(m.target, m.progress + (stats.kills || 0));
      if (m.id === 'overdrive') m.progress = Math.min(m.target, m.progress + (stats.overdrives || 0));
      if (m.id === 'wave') m.progress = Math.max(m.progress, Math.min(m.target, stats.wave || 1));
      if (m.id === 'score') m.progress = Math.max(m.progress, Math.min(m.target, s));
    });

    save();
    return { isNewRecord, earnedBits, best: getBest(mode) };
  }

  function addBits(amount) {
    const safe = Math.max(0, Math.min(500, Math.floor(amount || 0)));
    state.bits = Math.min(250000, state.bits + safe);
    save();
  }

  function buyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up) return false;
    const lvl = state.upgrades[id] || 0;
    if (lvl >= up.max) return false;
    const cost = up.costs[lvl];
    if (state.bits < cost) return false;
    state.bits -= cost;
    state.upgrades[id] = lvl + 1;
    save();
    return true;
  }

  function buyOrEquipSkin(id) {
    const sk = SKINS.find((s) => s.id === id);
    if (!sk) return false;
    const owned = state.ownedSkins.includes(id) || (sk.vipFree && state.vip);
    if (owned) {
      state.equippedSkin = id;
      save();
      return true;
    }
    if (state.bits < sk.cost) return false;
    state.bits -= sk.cost;
    state.ownedSkins.push(id);
    state.equippedSkin = id;
    save();
    return true;
  }

  function claimMission(idx) {
    ensureDailyMissions();
    const m = state.missions[idx];
    if (!m || m.claimed || m.progress < m.target) return 0;
    m.claimed = true;
    state.bits += m.reward;
    save();
    return m.reward;
  }

  function hasClaimableMissions() {
    ensureDailyMissions();
    return state.missions.some((m) => !m.claimed && m.progress >= m.target);
  }

  function saveProfile(name, code, flag) {
    state.profile = {
      name: (name || 'Jugador').trim().slice(0, 14) || 'Jugador',
      code,
      flag
    };
    save();
  }

  function toggleVipDemo() {
    state.vip = !state.vip;
    if (state.vip && !state.ownedSkins.includes('legend')) {
      state.ownedSkins.push('legend');
    }
    save();
    return state.vip;
  }

  function getModifiers(mode) {
    // Daily challenge is 100% fair (zero upgrade advantages)
    if (mode === 'daily') {
      return { empRate: 1, empRadius: 185, magnetRange: 64, odDuration: 5.5, odGain: 1, startShields: 0, invulnBonus: 0 };
    }
    const u = state.upgrades;
    return {
      empRate: 1 + (u.emp || 0) * 0.15,
      empRadius: 185 + (u.emp || 0) * 16,
      magnetRange: 64 + (u.magnet || 0) * 26,
      odDuration: 5.5 + (u.overdrive || 0) * 0.9,
      odGain: 1 + (u.overdrive || 0) * 0.12,
      startShields: (u.shield || 0) >= 3 ? 2 : (u.shield || 0) >= 1 ? 1 : 0,
      invulnBonus: (u.shield || 0) >= 2 ? 0.65 : 0
    };
  }

  UPGRADES.forEach((u) => Object.freeze(u));
  SKINS.forEach((s) => Object.freeze(s));
  Object.freeze(UPGRADES);
  Object.freeze(SKINS);

  return Object.freeze({
    UPGRADES,
    SKINS,
    getState: () => state,
    getTodayKey,
    createRNG,
    getSkin,
    getBest,
    getRanking,
    getNextRival,
    recordRun,
    addBits,
    buyUpgrade,
    buyOrEquipSkin,
    claimMission,
    hasClaimableMissions,
    saveProfile,
    toggleVipDemo,
    getModifiers
  });
})();
