// Lightweight ES/EN Localization (Auto-detects browser language for global CrazyGames traffic)
window.I18N = (function () {
  const KEY = 'balpop_lang_v1';
  const DICT = {
    es: {
      play: '🎮 Jugar',
      top: '🏆 Top Mundial',
      shop: '⚙️ Mejoras',
      missions: '🎯 Misiones',
      bonus: '🎁 Gratis',
      classic: '⚡ Clásico',
      daily: '📅 Hoy',
      rival: 'RIVAL',
      points: 'PUNTOS',
      best: 'RÉCORD',
      mult: 'MULT',
      wave: 'OLEADA',
      modeClassicChip: '⚡ MODO CLÁSICO · MEJORAS ACTIVAS',
      modeDailyChip: '📅 RETO DIARIO · 100% IGUALADO',
      descClassic: 'Esquiva peligros picudos, explota burbujas doradas, carga <strong>OVERDRIVE x2</strong> y conquista el <strong>#1 Mundial</strong>.',
      descDaily: 'Todos los jugadores del mundo enfrentan exactamente la <strong>misma oleada y patrones</strong> hoy sin ventajas de tienda.',
      nameLabel: '🏆 Nombre para tu Ranking Mundial',
      namePlaceholder: 'Escribe tu apodo...',
      freeShield: 'Empezar con 🛡️ Escudo',
      shieldArmed: '🛡️ ¡Escudo inicial armado!',
      playNow: '▶ JUGAR AHORA',
      controls: ['🖱️ Ratón / Dedo', '⌨️ WASD / Flechas', '⚡ Espacio / Clic = EMP'],
      pause: '⏸ Pausa',
      resume: '▶ Reanudar',
      restart: '↻ Reiniciar',
      fireEmp: '⚡ DISPARAR EMP',
      live: 'EN VIVO',
      world: '🌍 Mundial',
      country: '🏳️ Tu País',
      today: '📅 Hoy',
      todayMissions: '🎯 Misiones de Hoy',
      seeAll: 'Ver todas →',
      shopTitle: '⚙️ Taller de Mejoras y Naves',
      shopDesc: 'Mejora tu rendimiento en <strong>Modo Clásico</strong> y equipa naves exclusivas visibles en el Top Mundial. <em>(En Reto Diario todos juegan igualados).</em>',
      permUpgrades: 'Mejoras Permanentes',
      skinsHeading: 'Naves / Skins',
      missionsTitle: '🎯 Misiones Diarias',
      missionsDesc: 'Completa los 3 retos de hoy para ganar montones de <strong>💎 Cristales</strong> y subir tu racha.',
      streak: '🔥 Racha:',
      day: 'día',
      days: 'días',
      profileTitle: 'Tu identidad en el Top Mundial',
      profileDesc: 'Tu apodo, bandera y nave aparecerán en los rankings globales de BALPOP!.',
      nickLabel: 'Apodo (máx. 14 caracteres)',
      countryLabel: 'País',
      cancel: 'Cancelar',
      save: 'Guardar',
      bonusTitle: '🎁 Cofre de Cristales Gratis',
      bonusDesc: 'Mira un anuncio corto para recibir <strong>+75 💎 Cristales</strong> al instante y desbloquear mejoras o naves más rápido.',
      bonusBtn: 'Reclamar +75 💎',
      close: 'Cerrar',
      gameOver: 'FIN DE LA PARTIDA',
      newRecord: '🏆 ¡NUEVO RÉCORD PERSONAL!',
      reviveBtn: 'Revivir con Escudo (1x)',
      doubleBtn: 'Duplicar Cristales',
      playAgain: '↻ Jugar otra vez',
      grazes: 'Rozones',
      crystals: 'Cristales',
      skipSplash: 'Toca en cualquier parte para entrar',
      presents: 'PRESENTA ·',
      splashSteps: ['Iniciando Balmes Games...', 'Cargando motor bubble turbo...', 'Sincronizando Top Mundial...', '¡Listo para jugar BALPOP!'],
      you: '(Tú)',
      firstWorld: '👑 ¡Eres #1 MUNDIAL!',
      ptsTo: 'pts →',
      inProgress: 'En progreso...',
      claimed: '✅ Reclamada',
      claim: '🎁 Reclamar',
      maxed: '✅ MÁXIMO',
      upgrade: 'Mejorar',
      inUse: '✓ En uso',
      equip: 'Equipar nave',
      unlock: 'Desbloquear',
      equipped: 'EQUIPADA',
      adTitleDefault: 'Cargando anuncio...'
    },
    en: {
      play: '🎮 Play',
      top: '🏆 World Top',
      shop: '⚙️ Upgrades',
      missions: '🎯 Missions',
      bonus: '🎁 Free',
      classic: '⚡ Classic',
      daily: '📅 Daily',
      rival: 'RIVAL',
      points: 'SCORE',
      best: 'BEST',
      mult: 'MULT',
      wave: 'WAVE',
      modeClassicChip: '⚡ CLASSIC MODE · UPGRADES ACTIVE',
      modeDailyChip: '📅 DAILY CHALLENGE · 100% FAIR',
      descClassic: 'Dodge spiky red hazards, pop golden bubbles, charge <strong>OVERDRIVE x2</strong> and climb to <strong>#1 World</strong>.',
      descDaily: 'Every player worldwide faces the exact <strong>same wave patterns</strong> today with equal base stats.',
      nameLabel: '🏆 Name for World Ranking',
      namePlaceholder: 'Enter your nickname...',
      freeShield: 'Start with 🛡️ Shield',
      shieldArmed: '🛡️ Starting shield armed!',
      playNow: '▶ PLAY NOW',
      controls: ['🖱️ Mouse / Touch', '⌨️ WASD / Arrows', '⚡ Space / Click = EMP'],
      pause: '⏸ Pause',
      resume: '▶ Resume',
      restart: '↻ Restart',
      fireEmp: '⚡ FIRE EMP',
      live: 'LIVE',
      world: '🌍 Global',
      country: '🏳️ Country',
      today: '📅 Today',
      todayMissions: '🎯 Today\'s Missions',
      seeAll: 'View all →',
      shopTitle: '⚙️ Upgrades & Ships Workshop',
      shopDesc: 'Boost your power in <strong>Classic Mode</strong> and equip exclusive ships shown on the World Leaderboard. <em>(Daily Challenge is equalized).</em>',
      permUpgrades: 'Permanent Upgrades',
      skinsHeading: 'Ships / Skins',
      missionsTitle: '🎯 Daily Missions',
      missionsDesc: 'Complete today\'s 3 challenges to earn <strong>💎 Crystals</strong> and grow your daily streak.',
      streak: '🔥 Streak:',
      day: 'day',
      days: 'days',
      profileTitle: 'Your World Ranking Identity',
      profileDesc: 'Your nickname, flag, and equipped ship appear on the BALPOP! global leaderboards.',
      nickLabel: 'Nickname (max 14 chars)',
      countryLabel: 'Country',
      cancel: 'Cancel',
      save: 'Save',
      bonusTitle: '🎁 Free Crystal Chest',
      bonusDesc: 'Watch a short rewarded ad to claim <strong>+75 💎 Crystals</strong> instantly and unlock upgrades or ships faster.',
      bonusBtn: 'Claim +75 💎',
      close: 'Close',
      gameOver: 'GAME OVER',
      newRecord: '🏆 NEW PERSONAL BEST!',
      reviveBtn: 'Revive with Shield (1x)',
      doubleBtn: 'Double Crystals',
      playAgain: '↻ Play Again',
      grazes: 'Grazes',
      crystals: 'Crystals',
      skipSplash: 'Tap anywhere to start',
      presents: 'PRESENTS ·',
      splashSteps: ['Starting Balmes Games...', 'Loading turbo bubble engine...', 'Syncing World Top...', 'Ready to play BALPOP!'],
      you: '(You)',
      firstWorld: '👑 You are #1 WORLD!',
      ptsTo: 'pts →',
      inProgress: 'In progress...',
      claimed: '✅ Claimed',
      claim: '🎁 Claim',
      maxed: '✅ MAXED',
      upgrade: 'Upgrade',
      inUse: '✓ Equipped',
      equip: 'Equip Ship',
      unlock: 'Unlock',
      equipped: 'EQUIPPED',
      adTitleDefault: 'Loading ad...'
    }
  };

  function detectLang() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'es' || saved === 'en') return saved;
    } catch {}
    const nav = (navigator.language || 'en').toLowerCase();
    return nav.startsWith('es') ? 'es' : 'en';
  }

  let lang = detectLang();

  function t(key) {
    return (DICT[lang] && DICT[lang][key] !== undefined) ? DICT[lang][key] : (DICT.es[key] || key);
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'es';
    try { localStorage.setItem(KEY, lang); } catch {}
    document.documentElement.lang = lang;
    return lang;
  }

  function toggle() {
    return setLang(lang === 'es' ? 'en' : 'es');
  }

  document.documentElement.lang = lang;
  return { t, getLang: () => lang, setLang, toggle };
})();
