// Universal Web Portal SDK Adapter: Supports Poki SDK v2, CrazyGames SDK v3, and Standalone Fallback
window.PlatformSDK = (function () {
  let provider = 'none'; // 'poki' | 'crazygames' | 'none'
  let gameplayActive = false;

  async function init() {
    // 1. Poki SDK v2
    if (window.PokiSDK && typeof window.PokiSDK.init === 'function') {
      try {
        await window.PokiSDK.init();
      } catch {
        // Poki recommends continuing cleanly even if init rejects (e.g., adblock)
      }
      provider = 'poki';
      return 'poki';
    }

    // 2. CrazyGames SDK v3
    if (window.CrazyGames && window.CrazyGames.SDK) {
      try {
        await window.CrazyGames.SDK.init();
        const env = window.CrazyGames.SDK.environment;
        if (env === 'crazygames' || env === 'local') {
          provider = 'crazygames';
          return 'crazygames';
        }
      } catch {}
    }

    provider = 'none';
    return 'none';
  }

  function loadingStart() {
    try {
      if (provider === 'crazygames') window.CrazyGames.SDK.game.loadingStart();
    } catch {}
  }

  function loadingStop() {
    try {
      if (provider === 'poki') window.PokiSDK.gameLoadingFinished();
      else if (provider === 'crazygames') window.CrazyGames.SDK.game.loadingStop();
    } catch {}
  }

  function gameplayStart() {
    if (gameplayActive) return;
    gameplayActive = true;
    try {
      if (provider === 'poki') window.PokiSDK.gameplayStart();
      else if (provider === 'crazygames') window.CrazyGames.SDK.game.gameplayStart();
    } catch {}
  }

  function gameplayStop() {
    if (!gameplayActive) return;
    gameplayActive = false;
    try {
      if (provider === 'poki') window.PokiSDK.gameplayStop();
      else if (provider === 'crazygames') window.CrazyGames.SDK.game.gameplayStop();
    } catch {}
  }

  function happytime() {
    try {
      if (provider === 'crazygames') window.CrazyGames.SDK.game.happytime();
    } catch {}
  }

  // Unified Ad Request ('rewarded' | 'midgame')
  function requestAd(type, { onStart, onReward, onFinish, onFallback }) {
    // POKI SDK v2
    if (provider === 'poki' && window.PokiSDK) {
      gameplayStop();
      window.AudioEngine && window.AudioEngine.setAdMuted(true);
      onStart && onStart();

      if (type === 'midgame') {
        window.PokiSDK.commercialBreak(() => {
          window.AudioEngine && window.AudioEngine.setAdMuted(true);
        }).then(() => {
          window.AudioEngine && window.AudioEngine.setAdMuted(false);
          onFinish && onFinish(true);
        }).catch(() => {
          window.AudioEngine && window.AudioEngine.setAdMuted(false);
          onFinish && onFinish(false);
        });
        return;
      }

      window.PokiSDK.rewardedBreak(() => {
        window.AudioEngine && window.AudioEngine.setAdMuted(true);
      }).then((success) => {
        window.AudioEngine && window.AudioEngine.setAdMuted(false);
        if (success) {
          onReward && onReward();
          onFinish && onFinish(true);
        } else {
          onFinish && onFinish(false);
        }
      }).catch(() => {
        window.AudioEngine && window.AudioEngine.setAdMuted(false);
        onFinish && onFinish(false);
      });
      return;
    }

    // CRAZYGAMES SDK v3
    if (provider === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK) {
      const callbacks = {
        adStarted: () => {
          gameplayStop();
          window.AudioEngine && window.AudioEngine.setAdMuted(true);
          onStart && onStart();
        },
        adFinished: () => {
          window.AudioEngine && window.AudioEngine.setAdMuted(false);
          onReward && onReward();
          onFinish && onFinish(true);
        },
        adError: () => {
          window.AudioEngine && window.AudioEngine.setAdMuted(false);
          onFinish && onFinish(type === 'midgame');
        }
      };
      try {
        window.CrazyGames.SDK.ad.requestAd(type, callbacks);
      } catch {
        window.AudioEngine && window.AudioEngine.setAdMuted(false);
        onFallback ? onFallback() : onFinish && onFinish(false);
      }
      return;
    }

    // STANDALONE / LOCAL FALLBACK
    if (onFallback) {
      onFallback();
    } else {
      onReward && onReward();
      onFinish && onFinish(true);
    }
  }

  return Object.freeze({
    init,
    getProvider: () => provider,
    hasPortalAds: () => provider === 'poki' || provider === 'crazygames',
    isCrazyGames: () => provider === 'crazygames',
    loadingStart,
    loadingStop,
    gameplayStart,
    gameplayStop,
    happytime,
    requestAd
  });
})();
