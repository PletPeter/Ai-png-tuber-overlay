'use strict';

(() => {
  function selectEmoteAsset(files, expression, speaking) {
    const idle = files.idle || files.animation || null;
    const expressionIdle = expression !== 'neutral' ? files[`${expression}_idle`] : null;

    if (speaking) {
      const expressionSpeaking = expression !== 'neutral' ? files[`${expression}_speaking`] : null;
      if (expressionSpeaking) return expressionSpeaking;
      if (files.speaking) return files.speaking;
    }

    return expressionIdle || idle;
  }

  const api = { selectEmoteAsset };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    window.ASEmoteAssets = api;
  }
})();
