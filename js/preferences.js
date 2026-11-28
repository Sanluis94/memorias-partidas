(function () {
  'use strict';
  const key = 'memorias-partidas:preferences:v1';
  const defaults = { volume: 30, instantDialogue: false };
  function sanitize(value) {
    const volume = value?.volume;
    return {
      volume: typeof volume === 'number' && Number.isFinite(volume)
        ? Math.min(100, Math.max(0, Math.round(volume / 5) * 5))
        : defaults.volume,
      instantDialogue: value?.instantDialogue === true
    };
  }
  let settings = { ...defaults };
  try { settings = sanitize(JSON.parse(window.localStorage.getItem(key))); } catch (_) {}
  window.G = window.G || {};
  window.G.Preferences = {
    get() { return { ...settings }; },
    set(changes) {
      settings = sanitize({ ...settings, ...changes });
      try { window.localStorage.setItem(key, JSON.stringify(settings)); } catch (_) {}
      return this.get();
    }
  };
})();
