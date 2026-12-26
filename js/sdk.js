// CrazyGames SDK v3 Integration with Safe Local/Standalone Fallback
window.PlatformSDK = (function () {
  let sdkReady = false;
  let inCrazyGames = false;
  let gameplayActive = false;

  async function init() {
    try {
      if (window.CrazyGames && window.CrazyGames.SDK) {
        await window.CrazyGames.SDK.init();
        sdkReady = true;
        const env = window.CrazyGames.SDK.environment;
        inCrazyGames = env === 'crazygames' || env === 'local';
      }
    } catch (err) {
      // Safe fallback when running outside CrazyGames
      sdkReady = false;
      inCrazyGames = false;
    }
    return sdkReady;
  }

  function hasSDK() {
    return sdkReady && window.CrazyGames && window.CrazyGames.SDK;
  }

  function loadingStart() {
    try { hasSDK() && window.CrazyGames.SDK.game.loadingStart(); } catch {}
  }

  function loadingStop() {
    try { hasSDK() && window.CrazyGames.SDK.game.loadingStop(); } catch {}
  }

  function gameplayStart() {
    if (gameplayActive) return;
    gameplayActive = true;
    try { hasSDK() && window.CrazyGames.SDK.game.gameplayStart(); } catch {}
  }

  function gameplayStop() {
    if (!gameplayActive) return;
    gameplayActive = false;
    try { hasSDK() && window.CrazyGames.SDK.game.gameplayStop(); } catch {}
  }

  function happytime() {
    try { hasSDK() && window.CrazyGames.SDK.game.happytime(); } catch {}
  }

  // Request real CrazyGames Rewarded or Midgame Ad (with mandatory pause & audio mute)
  function requestAd(type, { onStart, onReward, onFinish, onFallback }) {
    if (!hasSDK() || !inCrazyGames) {
      if (onFallback) {
        onFallback();
      } else {
        onReward && onReward();
        onFinish && onFinish();
      }
      return;
    }

    let rewarded = false;
    const callbacks = {
      adStarted: () => {
        gameplayStop();
        window.AudioEngine && window.AudioEngine.setAdMuted(true);
        onStart && onStart();
      },
      adFinished: () => {
        window.AudioEngine && window.AudioEngine.setAdMuted(false);
        rewarded = true;
        onReward && onReward();
        onFinish && onFinish();
      },
      adError: () => {
        window.AudioEngine && window.AudioEngine.setAdMuted(false);
        // Never soft-lock the player if ad fails / adblock
        if (type === 'midgame') {
          onFinish && onFinish();
        } else {
          // On rewarded ad error, gracefully notify or skip reward
          onFinish && onFinish(false);
        }
      }
    };

    try {
      window.CrazyGames.SDK.ad.requestAd(type, callbacks);
    } catch {
      window.AudioEngine && window.AudioEngine.setAdMuted(false);
      if (!rewarded && onFallback) onFallback();
      else onFinish && onFinish();
    }
  }

  return {
    init,
    isCrazyGames: () => inCrazyGames,
    loadingStart,
    loadingStop,
    gameplayStart,
    gameplayStop,
    happytime,
    requestAd
  };
})();
