'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { selectEmoteAsset } = require('../public/emote-asset');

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
