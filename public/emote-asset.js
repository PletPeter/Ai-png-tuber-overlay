'use strict';

(() => {
  function getAssetVariants(files, name) {
    const variants = files[`${name}_variants`];
    if (Array.isArray(variants) && variants.length > 0) return variants;
    return files[name] ? [files[name]] : [];
  }

  function selectEmoteAssetVariants(files, expression, speaking) {
    const idle = getAssetVariants(files, 'idle');
    const animation = getAssetVariants(files, 'animation');
    const expressionIdle = expression !== 'neutral'
      ? getAssetVariants(files, `${expression}_idle`)
      : [];

    if (speaking) {
      const expressionSpeaking = expression !== 'neutral'
        ? getAssetVariants(files, `${expression}_speaking`)
        : [];
      if (expressionSpeaking.length > 0) return expressionSpeaking;
      const speakingVariants = getAssetVariants(files, 'speaking');
      if (speakingVariants.length > 0) return speakingVariants;
    }

    if (expressionIdle.length > 0) return expressionIdle;
    return idle.length > 0 ? idle : animation;
  }

  function selectEmoteAsset(files, expression, speaking) {
    return selectEmoteAssetVariants(files, expression, speaking)[0] || null;
  }

  function pickEmoteVariant(variants, previousUrl, random = Math.random) {
    if (!Array.isArray(variants) || variants.length === 0) return null;
    const alternatives = variants.length > 1
      ? variants.filter(url => url !== previousUrl)
      : variants;
    const choices = alternatives.length > 0 ? alternatives : variants;
    return choices[Math.floor(random() * choices.length)];
  }

  function createEmoteVariantPlayback() {
    let activeVariants = [];

    return {
      request(variants, hasActivePlayback) {
        const sameVariants = variants.length === activeVariants.length
          && variants.every((url, index) => url === activeVariants[index]);
        if (hasActivePlayback && sameVariants) return { action: 'keep' };

        activeVariants = variants;
        return { action: 'play', variants: activeVariants };
      },
      current() {
        return activeVariants;
      },
      reset() {
        activeVariants = [];
      },
    };
  }

  const api = {
    createEmoteVariantPlayback,
    pickEmoteVariant,
    selectEmoteAsset,
    selectEmoteAssetVariants,
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    window.ASEmoteAssets = api;
  }
})();
