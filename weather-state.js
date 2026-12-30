"use strict";

// Shared by the map and future locations. Only the weather identifier is persisted.
const islandWeather = (() => {
  const labels = { clear: "晴天", rain: "雨天", mist: "大雾天", snow: "下雪天" };
  const storageKey = "island.weather.v1";
  let selected = "clear";
  try {
    const saved = localStorage.getItem(storageKey);
    if (Object.hasOwn(labels, saved)) selected = saved;
  } catch { /* Storage can be disabled. Keep the preference for this visit. */ }
  const listeners = new Set();
  return Object.freeze({
    labels: Object.freeze(labels),
    get current() { return selected; },
    select(id) {
      if (!Object.hasOwn(labels, id) || id === selected) return;
      selected = id;
      try { localStorage.setItem(storageKey, id); } catch { /* Session-only fallback. */ }
      for (const listener of listeners) listener(id);
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
  });
})();

function attachWeatherMenu() {
  const button = document.querySelector("#weather-switch");
  const panel = document.querySelector("#weather-options");
  const icons = {
    clear: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    rain: '<path d="M5 14a4 4 0 0 1-.1-8 5.3 5.3 0 0 1 10.2-1 4.6 4.6 0 1 1 2.4 9H5Zm2 3-1 2m6-2-1 3m6-3-1 2"/>',
    mist: '<path d="M3 6h9m4 0h4M5 10h16M2 14h12m3 0h4M6 18h12"/>',
    snow: '<path d="M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1"/>'
  };
  function contents(id) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg><span>'+islandWeather.labels[id]+'</span>';
  }
  function open(value, focusButton=false) {
    panel.hidden = !value;
    button.setAttribute("aria-expanded", String(value));
    if (value) panel.querySelector('[aria-pressed="true"]').focus();
    else if (focusButton) button.focus({preventScroll:true});
    panel.dispatchEvent(new Event("weatherlayout"));
  }
  for (const id of Object.keys(icons)) {
    const option = document.createElement("button");
    option.type = "button"; option.dataset.weather = id;
    option.innerHTML = contents(id);
    option.onclick = () => { islandWeather.select(id); open(false,true); };
    panel.append(option);
  }
  function reflect(id) {
    button.innerHTML = contents(id);
    button.setAttribute("aria-label", "天气，当前"+islandWeather.labels[id]);
    for (const option of panel.children) option.setAttribute("aria-pressed",String(option.dataset.weather===id));
  }
  reflect(islandWeather.current); islandWeather.subscribe(reflect);
  button.onclick = () => open(panel.hidden);
  document.addEventListener("pointerdown", e => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) open(false);
  });
  document.addEventListener("keydown", e => {
    if (!panel.hidden && e.key === "Escape") { e.preventDefault();open(false,true); }
  });
  document.addEventListener("focusin", e => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) open(false);
  });
  window.addEventListener("hashchange", () => open(false));
}
attachWeatherMenu();
