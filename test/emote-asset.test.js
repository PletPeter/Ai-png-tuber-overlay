'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createEmoteVariantPlayback,
  pickEmoteVariant,
  selectEmoteAsset,
  selectEmoteAssetVariants,
} = require('../public/emote-asset');

test('a happy expression selects the happy emote animation', () => {
  assert.equal(
    selectEmoteAsset({
      idle: '/emotes/wave/idle.webm',
      happy_idle: '/emotes/wave/happy_idle.webm',
    }, 'happy', false),
    '/emotes/wave/happy_idle.webm',
  );
});

test('a talking emote selects its speaking animation', () => {
  assert.equal(
    selectEmoteAsset({
      idle: '/emotes/wave/idle.webm',
      speaking: '/emotes/wave/speaking.webm',
    }, 'neutral', true),
    '/emotes/wave/speaking.webm',
  );
});

test('a happy talking emote prefers its happy speaking animation', () => {
  assert.equal(
    selectEmoteAsset({
      idle: '/emotes/wave/idle.webm',
      speaking: '/emotes/wave/speaking.webm',
      happy_idle: '/emotes/wave/happy_idle.webm',
      happy_speaking: '/emotes/wave/happy_speaking.webm',
    }, 'happy', true),
    '/emotes/wave/happy_speaking.webm',
  );
});

test('a sad expression selects the sad emote animation', () => {
  assert.equal(
    selectEmoteAsset({
      idle: '/emotes/wave/idle.webm',
      sad_idle: '/emotes/wave/sad_idle.webm',
    }, 'sad', false),
    '/emotes/wave/sad_idle.webm',
  );
});

test('a sad talking emote prefers its sad speaking animation', () => {
  assert.equal(
    selectEmoteAsset({
      idle: '/emotes/wave/idle.webm',
      speaking: '/emotes/wave/speaking.webm',
      sad_idle: '/emotes/wave/sad_idle.webm',
      sad_speaking: '/emotes/wave/sad_speaking.webm',
    }, 'sad', true),
    '/emotes/wave/sad_speaking.webm',
  );
});

test('a surprised expression selects the surprised emote animation', () => {
  assert.equal(
    selectEmoteAsset({
      idle: '/emotes/wave/idle.webm',
      surprised_idle: '/emotes/wave/surprised_idle.webm',
    }, 'surprised', false),
    '/emotes/wave/surprised_idle.webm',
  );
});

test('a surprised talking emote prefers its surprised speaking animation', () => {
  assert.equal(
    selectEmoteAsset({
      idle: '/emotes/wave/idle.webm',
      speaking: '/emotes/wave/speaking.webm',
      surprised_idle: '/emotes/wave/surprised_idle.webm',
      surprised_speaking: '/emotes/wave/surprised_speaking.webm',
    }, 'surprised', true),
    '/emotes/wave/surprised_speaking.webm',
  );
});

test('emote asset selection returns all variants for the preferred speaking state', () => {
  assert.deepEqual(
    selectEmoteAssetVariants({
      idle: '/emotes/wave/idle.webm',
      idle_variants: ['/emotes/wave/idle.webm', '/emotes/wave/idle2.webm'],
      speaking: '/emotes/wave/speaking.webm',
      speaking_variants: ['/emotes/wave/speaking.webm', '/emotes/wave/speaking2.webm'],
      happy_idle: '/emotes/wave/happy_idle.webm',
      happy_idle_variants: ['/emotes/wave/happy_idle.webm', '/emotes/wave/happy_idle2.webm'],
      happy_speaking: '/emotes/wave/happy_speaking.webm',
      happy_speaking_variants: [
        '/emotes/wave/happy_speaking.webm',
        '/emotes/wave/happy_speaking2.webm',
      ],
    }, 'happy', true),
    [
      '/emotes/wave/happy_speaking.webm',
      '/emotes/wave/happy_speaking2.webm',
    ],
  );
});

test('emote asset selection falls back to base state variants', () => {
  assert.deepEqual(
    selectEmoteAssetVariants({
      idle: '/emotes/wave/idle.webm',
      speaking: '/emotes/wave/speaking.webm',
      speaking_variants: ['/emotes/wave/speaking.webm', '/emotes/wave/speaking2.webm'],
    }, 'sad', true),
    ['/emotes/wave/speaking.webm', '/emotes/wave/speaking2.webm'],
  );
});

test('variant selection avoids immediately replaying the previous item', () => {
  assert.equal(
    pickEmoteVariant(['/emotes/wave/idle.webm', '/emotes/wave/idle2.webm'], '/emotes/wave/idle.webm', () => 0),
    '/emotes/wave/idle2.webm',
  );
});

test('emote loop state changes are immediate and repeated states keep the current clip', () => {
  const playback = createEmoteVariantPlayback();
  const idle = ['/emotes/wave/idle.webm', '/emotes/wave/idle2.webm'];
  const speaking = ['/emotes/wave/speaking.webm', '/emotes/wave/speaking2.webm'];
  const happyIdle = ['/emotes/wave/happy_idle.webm', '/emotes/wave/happy_idle2.webm'];

  assert.deepEqual(playback.request(idle, false), { action: 'play', variants: idle });
  assert.deepEqual(playback.request(idle, true), { action: 'keep' });
  assert.deepEqual(playback.request(speaking, true), { action: 'play', variants: speaking });
  assert.deepEqual(playback.current(), speaking);
  assert.deepEqual(playback.request(speaking, true), { action: 'keep' });
  assert.deepEqual(playback.request(happyIdle, true), { action: 'play', variants: happyIdle });
});
