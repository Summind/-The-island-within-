"use strict";

function attachLandmarkPreview(world, markers, areas) {
  const details = {
    harbor: {
      icon: "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7v13m8-13v13",
      text: "旅程开始的地方。你可以暂时寄存一些东西，也可以带着它们继续出发。"
    },
    forest: {
      icon: "M5 18C0 6 13 7 20 3c1 11-3 19-13 16M3 22 15 10m-5 5v-4m0 4h5",
      text: "这里的每一片叶子，都保存着一段记忆。走进森林，寻找散落在时光里的故事。"
    },
    bridge: {
      icon: "M2 15h20M5 18V6m14 12V6M2 12l3-4q7 8 14 0l3 4M9 12v3m6-3v3M2 20q2 1.5 5 0t5 0 5 0 5 0",
      text: "每一座小岛都有自己的位置。你可以自由选择与他人联结的方式和距离。"
    },
    shore: {
      icon: "M2 15c6 0 6-10 13-10 4 0 6 3 6 6-3-3-7-2-7 1 0 2 2 3 6 3M2 19q2 2 5 0t5 0 5 0 5 0",
      text: "海浪带来了不同颜色的海玻璃。拾起它们，在沙滩上拼出此刻的心情。"
    },
    lighthouse: {
      icon: "M12 2.5 15 9l7 .9-5.2 5 1.3 6.7-6.1-3.3-6.1 3.3 1.3-6.7-5.2-5L9 9Z",
      text: "在星光下寻找那些对你而言重要的事物，让它们成为照亮远方的微光。"
    },
    post: {
      icon: "M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 7l9 7 9-7M3.5 18l6-6m11 6-6-6",
      text: "将旅途中的记忆、色彩与星光，制作成一张属于自己的岛屿明信片。"
    }
  };
  const card = world.querySelector("#landmark-preview");
  const canvas = world.querySelector("#ocean");
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  let current = null;
  let pending = null;
  let timer;
  let touchPreview = false;

  function close() {
    clearTimeout(timer);
    pending = null;
    touchPreview = false;
    if (!current) return;
    current.button.removeAttribute("aria-describedby");
    card.setAttribute("aria-hidden", "true");
    current = null;
  }

  // Measure the projected labels only while a preview is open, in viewport pixels.
  function position() {
    if (!current) return;
    const bounds = world.getBoundingClientRect();
    const label = current.button.getBoundingClientRect();
    const width = card.offsetWidth, height = card.offsetHeight;
    const cx = label.left + label.width / 2, cy = label.top + label.height / 2;
    const avoid = [...world.querySelectorAll(
      "#traveler-badge,.atlas-title,.menu,#map-settings,#weather-options,.controls,.map-help,#instructions"
    )].filter(el => el.getClientRects().length && getComputedStyle(el).visibility === "visible")
      .map(el => el.getBoundingClientRect());
    const others = Object.values(markers).filter(entry => entry !== current);
    const labels = others.map(entry => entry.button.getBoundingClientRect());
    const anchors = Object.values(markers).map(entry => entry.anchor).filter(Boolean);
    const overlaps = (x, y, rect) => x < rect.right + 3 && x + width > rect.left - 3 &&
      y < rect.bottom + 3 && y + height > rect.top - 3;

    let best;
    function consider(side, left, top, preference) {
      const x = clamp(left, bounds.left + 10, bounds.right - width - 10);
      const y = clamp(top, bounds.top + 10, bounds.bottom - height - 10);
      if (overlaps(x, y, label)) return;
      if ((side === "above" || side === "below") && (cx < x || cx > x + width)) return;
      if ((side === "left" || side === "right") && (cy < y || cy > y + height)) return;
      let cost = preference + Math.hypot(x - left, y - top);
      for (const rect of avoid) if (overlaps(x, y, rect)) cost += 5000;
      for (const rect of labels) if (overlaps(x, y, rect)) cost += 500;
      // Prefer a nearby card over a pointer that would cross another landmark.
      const distance = Math.hypot(cx - clamp(cx, x, x + width), cy - clamp(cy, y, y + height));
      cost += Math.max(0, distance - 95) * 9;
      for (const point of anchors) {
        const ax = bounds.left + point.x, ay = bounds.top + point.y;
        if (ax > x - 22 && ax < x + width + 22 && ay > y - 18 && ay < y + height + 36) cost += 120;
      }
      if (!best || cost < best.cost) best = {side, x, y, cost};
    }
    // Leave room for nearby labels on narrow phones and for the menu beside the tower.
    for (const shift of [0, -.26, .26, -.4, .4, -.48, .48]) {
      const left = cx - width / 2 + shift * width;
      const top = cy - height / 2 + shift * height;
      const bias = Math.abs(shift) * 60;
      if (bounds.width <= 360) consider("above", left, label.top - height - 3, bias);
      for (const gap of [0, 12, 24, 38, 52, 70, 90, 115, 140, 165]) {
        const penalty = bias + gap * 2.5;
        consider("above", left, label.top - height - 6 - gap, penalty);
        consider("below", left, label.bottom + 6 + gap, penalty + 12);
        consider("left", label.left - width - 10 - gap, top, penalty + 8);
        consider("right", label.right + 10 + gap, top, penalty + 8);
      }
    }
    if (bounds.width <= 360) {
      // On a compact phone, use the strip between the badge and the topmost pin.
      const top = world.querySelector("#traveler-badge").getBoundingClientRect().bottom + 4;
      if (top + height < label.top) consider("above", cx - width / 2, top, label.top - top - height);
    }
    if (!best) { close(); return; }
    card.dataset.side = best.side;
    card.style.left = (best.x - bounds.left) + "px";
    card.style.top = (best.y - bounds.top) + "px";
    card.style.setProperty("--tip-x", clamp(cx - best.x, 18, width - 18) + "px");
    card.style.setProperty("--tip-y", clamp(cy - best.y, 18, height - 18) + "px");
  }

  function show(key) {
    if (location.hash !== "#map" || canvas.classList.contains("dragging")) return;
    close();
    current = markers[key];
    current.button.setAttribute("aria-describedby", card.id);
    card.querySelector("path").setAttribute("d", details[key].icon);
    card.querySelector("strong").textContent = areas[key].name;
    card.querySelector("p").textContent = details[key].text;
    card.style.setProperty("--accent", areas[key].accent);
    position();
    if (current) card.setAttribute("aria-hidden", "false");
  }

  for (const [key, entry] of Object.entries(markers)) {
    const button = entry.button;
    function queuePreview(event) {
      if (event.pointerType === "touch" || event.sourceCapabilities?.firesTouchEvents || event.buttons) return;
      if (current === entry || pending === entry) return;
      if (canvas.classList.contains("dragging")) return;
      close();
      pending = entry;
      timer = setTimeout(() => {
        pending = null;
        show(key);
      }, 240);
    }
    function leave(event) {
      // Touch browsers can synthesize a mouseleave just after a successful tap.
      if (touchPreview || event.pointerType === "touch" || event.sourceCapabilities?.firesTouchEvents) return;
      if (pending === entry || current === entry) close();
    }
    // Embedded browsers may deliver only mouse events or skip the initial enter.
    // Movement can start the delay, but never restarts a pending timer.
    button.addEventListener("pointerenter", queuePreview);
    button.addEventListener("mouseenter", queuePreview);
    button.addEventListener("mousemove", queuePreview);
    button.addEventListener("pointerleave", leave);
    button.addEventListener("mouseleave", leave);
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) show(key);
    });
    button.addEventListener("blur", () => {
      if (current === entry) close();
    });
    button.addEventListener("click", event => {
      if (current !== entry) show(key);
      touchPreview = event.pointerType === "touch" || Boolean(event.sourceCapabilities?.firesTouchEvents);
      // Scene navigation can subscribe here when playable destinations are ready.
      button.dispatchEvent(new CustomEvent("island:landmark", {bubbles:true, detail:{key}}));
    });
  }
  world.addEventListener("pointerdown", event => {
    if (!event.target.closest(".marker")) close();
  }, true);
  world.addEventListener("wheel", close, {passive:true});
  document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
  window.addEventListener("blur", close);
  document.addEventListener("visibilitychange", close);
  return {close, position};
}
