import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function load(file, window) {
  vm.runInNewContext(fs.readFileSync(new URL('../js/' + file, import.meta.url), 'utf8'), { window });
  return window.G;
}

test('preferences round, clamp and persist; malformed values use defaults', () => {
  let value = '{broken';
  const window = { localStorage: { getItem: () => value, setItem: (_, data) => { value = data; } } };
  const prefs = load('preferences.js', window).Preferences;
  assert.equal(prefs.get().volume, 30);
  assert.equal(prefs.set({ volume: 96 }).volume, 95);
  assert.equal(prefs.set({ volume: -1, instantDialogue: true }).volume, 0);
  const restored = load('preferences.js', window).Preferences.get();
  assert.equal(restored.volume, 0);
  assert.equal(restored.instantDialogue, true);
});

test('session options work when browser storage is blocked', () => {
  const window = {};
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('Blocked'); } });
  const prefs = load('preferences.js', window).Preferences;
  assert.equal(prefs.set({ volume: 35 }).volume, 35);
  assert.equal(prefs.get().volume, 35);
});

test('volume respects pause and repeated play does not stack drone oscillators', () => {
  const oscillators = [];
  class AudioContext {
    createGain() { return { gain: {}, connect() {}, disconnect() {} }; }
    createOscillator() {
      const oscillator = { frequency: {}, connect() {}, disconnect() {}, start() {},
        stop() { assert.equal(this.stopped, undefined); this.stopped = true; } };
      oscillators.push(oscillator);
      return oscillator;
    }
  }
  const audio = load('audio.js', { AudioContext }).Audio;
  audio.setVolume(70);
  audio.setPaused(true);
  audio.init();
  assert.equal(audio.masterGain.gain.value, 0);
  audio.setPaused(false);
  assert.equal(audio.masterGain.gain.value, .7);
  audio.startDrone();
  audio.startDrone();
  assert.equal(oscillators.length, 2);
  audio.stopDrone();
  audio.stopDrone();
  assert.ok(oscillators.every(oscillator => oscillator.stopped));
  audio.startDrone();
  assert.equal(oscillators.length, 4);
});
