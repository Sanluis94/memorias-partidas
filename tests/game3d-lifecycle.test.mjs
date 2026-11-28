import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/game3d.js', import.meta.url), 'utf8');
const instrumented = source.replace(/\}\)\(\);\s*$/, `
  globalThis.probe = {
    state, keys, DLG, inventory, interactCounts, checkProgress, returnToTitle,
    clearTitle() { chapterTitleTimer = 0; }
  };
})();`);
assert.notEqual(source, instrumented);

function boot({ hasThree = true, rejectCapture = false, legacyDenial = false, instantDialogue = false } = {}) {
  const createTarget = () => ({
    listeners: new Map(), style: {}, focused: false,
    addEventListener(event, callback) {
      this.listeners.set(event, [...(this.listeners.get(event) || []), callback]);
    },
    emit(event, detail = {}) {
      for (const callback of this.listeners.get(event) || []) callback(detail);
    },
    focus() { this.focused = true; }
  });
  const window = createTarget();
  const document = createTarget();
  const overlay = createTarget();
  const button = createTarget();
  const status = createTarget();
  const volume = createTarget();
  const level = createTarget();
  const instant = createTarget();
  const ids = {
    'click-to-start': overlay, 'start-game': button, 'start-status': status, 'audio-volume': volume, 'audio-volume-value': level, 'instant-dialogue': instant,
    'ui-canvas': { getContext: () => ({}) }
  };
  document.getElementById = id => ids[id];
  document.pointerLockElement = null;
  document.exitPointerLock = () => {
    document.pointerLockElement = null;
    document.emit('pointerlockchange');
  };
  document.body = {
    requestPointerLock() {
      if (legacyDenial) return document.emit('pointerlockerror');
      if (rejectCapture) return Promise.reject(new Error('permission denied'));
      document.pointerLockElement = document.body;
      document.emit('pointerlockchange');
    }
  };
  const counters = { frames: 0, starts: 0, rooms: 0 };
  const settings = { volume: 30, instantDialogue };
  const audioCalls = [];
  const G = {
    Preferences: { get() { return settings; }, set(changes) { return Object.assign(settings, changes); } },
    Audio: { init() {}, startDrone() {}, stopDrone() {}, setPaused(value) { audioCalls.push(value); },
      setVolume(value) { audioCalls.push(value); } },
    Story: { chapters: { 1: { startRoom: 'bedroom', name: 'Intro', events: [] } } },
    World3D: {
      init() { counters.starts++; },
      loadRoom() { counters.rooms++; }, getRoomDef() { return undefined; }
    }
  };
  Object.assign(window, { THREE: hasThree ? {} : undefined, G });
  const sandbox = { window, document, G, console, performance: { now: () => 0 },
    requestAnimationFrame: () => ++counters.frames, setTimeout: () => 0 };
  vm.runInNewContext(instrumented, sandbox);
  window.emit('load');
  return { ...sandbox.probe, window, document, overlay, button, status, counters, volume, level, instant, settings, audioCalls,
    start: () => button.emit('click') };
}

test('title leaves browser tab navigation alone', () => {
  const game = boot();
  game.window.emit('keydown', { code: 'Tab', preventDefault: () => assert.fail('Tab was intercepted') });
  assert.equal(game.keys.Tab, undefined);
});

test('missing library leaves a usable title with visible status', () => {
  const game = boot({ hasThree: false });
  game.start();
  assert.equal(game.state.mode, 'title');
  assert.match(game.status.textContent, /indispon/);
});

test('mouse lock denial can be retried without reloading the session', async () => {
  const game = boot({ rejectCapture: true });
  game.start();
  await Promise.resolve();
  assert.equal(game.overlay.style.display, 'flex');
  assert.match(game.status.textContent, /recusada/);
  game.start();
  await Promise.resolve();
  assert.equal(game.counters.rooms, 1);
});

test('session restart clears progress and does not add an animation loop', () => {
  const game = boot();
  game.start();
  game.interactCounts.bed_bedroom = 1;
  game.inventory.push('bathroom_key');
  game.DLG.show('Previous dialogue');
  game.returnToTitle();
  assert.equal(game.button.focused, true);
  game.start();
  assert.equal(game.interactCounts.bed_bedroom, undefined);
  assert.equal(game.inventory.length, 0);
  assert.equal(game.DLG.active, false);
  assert.equal(game.counters.frames, 1);
});

test('mouse unlock clears movement and returns a visible resume control', () => {
  const game = boot();
  game.start();
  game.window.emit('keydown', { code: 'KeyW' });
  assert.equal(game.keys.KeyW, true);
  game.document.exitPointerLock();
  assert.equal(game.keys.KeyW, undefined);
  assert.equal(game.button.textContent, 'Retomar jogo');
  assert.equal(game.overlay.style.display, 'flex');
});

test('chapter transition keeps existing dialogue visible', () => {
  const game = boot();
  game.start();
  game.clearTitle();
  game.state.chapter = 2;
  game.inventory.push('diary_page_1', 'photo_family');
  game.interactCounts.note_kitchen = 1;
  game.DLG.show('Leia este bilhete primeiro');
  game.checkProgress(.016);
  assert.equal(game.DLG.text, 'Leia este bilhete primeiro');
  assert.equal(game.state.flags.ch2done, undefined);
  game.DLG.active = false;
  game.checkProgress(.016);
  assert.equal(game.state.flags.ch2done, true);
});

test('legacy mouse-lock failure exposes the focused retry without restarting', () => {
  const game = boot({ legacyDenial: true });
  game.start();
  assert.equal(game.button.textContent, 'Retomar jogo');
  assert.equal(game.button.focused, true);
  assert.match(game.status.textContent, /recusada/);
  game.start();
  assert.equal(game.counters.rooms, 1);
});

test('menu preferences apply to audio and instant dialogue without advancing it', () => {
  const game = boot();
  assert.equal(game.level.textContent, '30%');
  game.volume.value = '0';
  game.volume.emit('input');
  assert.equal(game.level.textContent, '0%');
  assert.equal(game.audioCalls.at(-1), 0);
  game.instant.checked = true;
  game.instant.emit('change');
  game.start();
  game.DLG.show('Resposta', { choices: [{ text: 'A' }] });
  assert.equal(game.DLG.display, 'Resposta');
  assert.equal(game.DLG.active, true);
  assert.equal(game.audioCalls.at(-1), false);
  game.document.exitPointerLock();
  assert.equal(game.audioCalls.at(-1), true);
});
