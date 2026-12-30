// Measurable checks for one canvas board, run in the Browser pane on a locally served board:
//   (await import("/check.js")).check({ frameHeight: 2000 })
// It reports what a script can decide and leaves judgement (sources, decisions, behaviour) to the reviewer.

const MIN_TARGET = 24;
const FADE = 32; // site.css: the .scroll-x end fade
const CLICKABLE = 'button, [role="switch"], [role="tab"], [role="radio"], [role="checkbox"], summary';
const INTERACTIVE = `a[href], input, select, textarea, ${CLICKABLE}, [tabindex="0"]`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isShown(element) {
  const style = getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden") {
    return false;
  }
  const rect = element.getBoundingClientRect();
  // A visually hidden element (a skip link before it takes focus) is 1px or less.
  return rect.width > 1 && rect.height > 1;
}

function describe(element) {
  const label = element.getAttribute("aria-label") ?? element.textContent?.trim().replace(/\s+/g, " ") ?? "";
  const id = element.id ? `#${element.id}` : "";
  return `${element.tagName.toLowerCase()}${id} "${label.slice(0, 48)}"`;
}

// --- Frame fit -------------------------------------------------------------------------------------------------------

// The lowest edge of content that is not inside a scroll region or a small clipping box. A board that draws one screen
// (an open menu, a dialog, a banner over a page) marks its frame `data-viewport`: the page under the fold is cut on
// purpose, so only the screen's own edge counts.
function contentBottom(frameHeight) {
  let bottom = 0;
  for (const screen of document.querySelectorAll("[data-viewport]")) {
    bottom = Math.max(bottom, screen.getBoundingClientRect().bottom + window.scrollY);
  }
  for (const element of document.body.querySelectorAll("*")) {
    if (!isShown(element) || element.closest(".scroll-region, [aria-hidden='true'], [data-viewport]")) {
      continue;
    }
    let clipped = false;
    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const clips = /(auto|scroll|hidden|clip)/.test(style.overflowX + style.overflowY);
      if (clips && parent.getBoundingClientRect().height < frameHeight * 0.9) {
        clipped = true;
        break;
      }
    }
    // The board's own frame and the page containers span it; their edge is the frame, not content.
    if (clipped || element.getBoundingClientRect().height >= frameHeight * 0.9) {
      continue;
    }
    bottom = Math.max(bottom, element.getBoundingClientRect().bottom + window.scrollY);
  }
  return Math.ceil(bottom);
}

// --- Overlap -------------------------------------------------------------------------------------------------------

const clips = (style) => /(auto|scroll|hidden|clip)/.test(style.overflowX + style.overflowY);

// A block in normal flow that reaches past its parent's edge, where the parent does not clip it, and lands on another
// element: a table wider than its column runs under the next column. Reaching into empty space is not reported. Only the
// outermost such block is; positioned layers (popovers, hit areas) are placed on purpose and skipped.
function escapes() {
  const found = [];
  const shown = [...document.body.querySelectorAll("*")].filter(
    (node) => isShown(node) && !node.closest(".sr-only, [aria-hidden='true']"),
  );
  // Whether a node belongs to a layer placed over the block, such as an open menu or its backdrop.
  const isOver = (node, element) => {
    for (let layer = node; layer && !layer.contains(element); layer = layer.parentElement) {
      if (/^(absolute|fixed)$/.test(getComputedStyle(layer).position)) {
        return true;
      }
    }
    return false;
  };
  const strikes = (element, strip) =>
    shown.find((other) => {
      if (other.contains(element) || element.contains(other)) {
        return false;
      }
      const box = other.getBoundingClientRect();
      return (
        box.left < strip.right &&
        box.right > strip.left &&
        box.top < strip.bottom &&
        box.bottom > strip.top &&
        !isOver(other, element)
      );
    });
  for (const element of document.body.querySelectorAll("*")) {
    const parent = element.parentElement;
    if (!parent || parent === document.body || !isShown(element) || element.closest(".sr-only, [aria-hidden='true']")) {
      continue;
    }
    const style = getComputedStyle(element);
    const parentStyle = getComputedStyle(parent);
    if (style.position === "absolute" || style.position === "fixed" || parentStyle.display === "contents") {
      continue;
    }
    if (clips(parentStyle) || found.some((entry) => entry.node.contains(element))) {
      continue;
    }
    // A clipping ancestor cuts what escapes it, so only the part inside the nearest one is drawn.
    let clipBox;
    for (let node = parent.parentElement; node && node !== document.body; node = node.parentElement) {
      if (clips(getComputedStyle(node))) {
        clipBox = node.getBoundingClientRect();
        break;
      }
    }
    const box = element.getBoundingClientRect();
    const edge = parent.getBoundingClientRect();
    const visible = {
      left: Math.max(box.left, clipBox?.left ?? -Infinity),
      right: Math.min(box.right, clipBox?.right ?? Infinity),
      top: Math.max(box.top, clipBox?.top ?? -Infinity),
      bottom: Math.min(box.bottom, clipBox?.bottom ?? Infinity),
    };
    // The parts of the block past each edge of its parent.
    const strips = [
      { ...visible, left: edge.right, by: visible.right - edge.right },
      { ...visible, right: edge.left, by: edge.left - visible.left },
      { ...visible, top: edge.bottom, by: visible.bottom - edge.bottom },
    ].filter((strip) => strip.by > 1);
    for (const strip of strips) {
      const other = strikes(element, strip);
      if (other) {
        found.push({ node: element, element: describe(element), over: describe(other), by: Math.round(strip.by) });
        break;
      }
    }
  }
  return found.map(({ element, over, by }) => ({ element, over, by }));
}

// --- Contrast --------------------------------------------------------------------------------------------------------

const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

// Any CSS colour (oklch, color-mix, rgb) to sRGB 0–255 plus alpha 0–1, through the canvas.
function toRgba(color) {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

function over(top, bottom) {
  const alpha = top[3] + bottom[3] * (1 - top[3]);
  if (alpha === 0) {
    return [0, 0, 0, 0];
  }
  const mix = (i) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / alpha;
  return [mix(0), mix(1), mix(2), alpha];
}

function backgroundOf(element) {
  const layers = [];
  for (let node = element; node; node = node.parentElement) {
    const color = toRgba(getComputedStyle(node).backgroundColor);
    if (color[3] > 0) {
      layers.push(color);
    }
    if (color[3] === 1) {
      break;
    }
  }
  return layers.reduceRight((below, layer) => over(layer, below), [255, 255, 255, 1]);
}

function luminance([r, g, b]) {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function opacityOf(element) {
  let opacity = 1;
  for (let node = element; node; node = node.parentElement) {
    opacity *= Number(getComputedStyle(node).opacity);
  }
  return opacity;
}

function contrastFailures() {
  const failures = [];
  for (const element of document.body.querySelectorAll("*")) {
    const ownText = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());
    if (!ownText || !isShown(element) || element.closest("[aria-hidden='true'], .sr-only")) {
      continue;
    }
    // Disabled controls are exempt (WCAG 1.4.3); a picture of one carries data-disabled, as Radix parts do.
    if (element.closest(":disabled, [aria-disabled='true'], [data-disabled]")) {
      continue;
    }
    // Text that is part of a logo has no contrast minimum (WCAG 1.4.3).
    if (element.closest("[data-logotype]")) {
      continue;
    }
    const style = getComputedStyle(element);
    const background = backgroundOf(element);
    const foreground = toRgba(style.color);
    foreground[3] *= opacityOf(element);
    const ink = over(foreground, background);
    const [light, dark] = [luminance(ink), luminance(background)].sort((a, b) => b - a);
    const ratio = (light + 0.05) / (dark + 0.05);
    const size = Number.parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const needed = large ? 3 : 4.5;
    if (ratio < needed) {
      failures.push({ element: describe(element), ratio: Number(ratio.toFixed(2)), needed });
    }
  }
  return failures;
}

// --- Targets ---------------------------------------------------------------------------------------------------------

// A target under 24px passes when a pseudo-element hit area or its spacing makes up the size (WCAG 2.5.8); the
// report lists the rest, marking links inside running text, which 2.5.8 exempts.
function smallTargets() {
  const small = [];
  for (const element of document.querySelectorAll(INTERACTIVE)) {
    if (!isShown(element) || element.closest("[aria-hidden='true']") || element.classList.contains("sr-only")) {
      continue;
    }
    const rect = element.getBoundingClientRect();
    if (rect.width >= MIN_TARGET && rect.height >= MIN_TARGET) {
      continue;
    }
    const before = getComputedStyle(element, "::before");
    const hitArea = before.content !== "none" && before.position === "absolute";
    if (hitArea) {
      continue;
    }
    const inline = element.tagName === "A" && element.parentElement?.closest("p, li, td, dd") !== null;
    small.push({ element: describe(element), size: `${Math.round(rect.width)}x${Math.round(rect.height)}`, inline });
  }
  return small;
}

// --- Links and bindings ----------------------------------------------------------------------------------------------

function danglingAnchors() {
  const dangling = [];
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    const id = decodeURIComponent(link.getAttribute("href").slice(1));
    if (id && id !== "top" && id !== "main" && !document.getElementById(id) && isShown(link)) {
      dangling.push(describe(link));
    }
  }
  return dangling;
}

// A `{{name}}` the runtime left in the page; code samples are skipped, since JSX writes `style={{ … }}`.
function unrenderedBindings() {
  const found = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.closest("code, pre, script, style")) {
      continue;
    }
    for (const match of node.textContent.match(/\{\{[^}]*\}\}/g) ?? []) {
      found.add(match);
    }
  }
  return [...found];
}

// A scroll strip draws a fade on its inline end; over a strip that does not overflow, or one scrolled to its end, the
// fade only dims the last item (site.css: .is-end drops it).
function needlessFades() {
  const fades = [];
  for (const strip of document.querySelectorAll(".scroll-x:not(.is-end)")) {
    if (!isShown(strip) || getComputedStyle(strip).maskImage === "none") {
      continue;
    }
    const atEnd = Math.abs(strip.scrollLeft) + strip.clientWidth >= strip.scrollWidth - 1;
    if (!atEnd) {
      continue;
    }
    // Only a fade over the last item dims it; a strip wider than its items fades empty space.
    const rtl = getComputedStyle(strip).direction === "rtl";
    const box = strip.getBoundingClientRect();
    const edges = [...strip.querySelectorAll("*")].filter(isShown).map((item) => item.getBoundingClientRect());
    const reach = rtl ? Math.min(...edges.map((edge) => edge.left)) : Math.max(...edges.map((edge) => edge.right));
    const gap = rtl ? reach - box.left : box.right - reach;
    if (gap < FADE) {
      fades.push(describe(strip));
    }
  }
  return fades;
}

// --- Focus after a click ---------------------------------------------------------------------------------------------

// Text that starts above the board's top edge, which no scroll reaches: the frame cuts it off.
function cutAtEdge() {
  return [...document.body.querySelectorAll("*")]
    .filter((node) => isShown(node) && !node.closest(".sr-only, .skip-link, [aria-hidden='true'], svg"))
    .filter((node) => [...node.childNodes].some((child) => child.nodeType === 3 && child.data.trim()))
    .filter((node) => {
      // Text above a region that is scrolled comes back with its scroll: only the region's own edge counts.
      const region = node.closest(".scroll-region");
      return ((region?.scrollTop ?? 0) > 0 ? region : node).getBoundingClientRect().top < -1;
    })
    .map(describe);
}

// A radio group or tab list with a roving tabindex, whose arrow keys do not move focus: a keyboard reaches one item only.
async function deadArrowGroups() {
  const dead = [];
  for (const group of document.querySelectorAll('[role="radiogroup"], [role="tablist"]')) {
    const items = [...group.querySelectorAll('[role="radio"], [role="tab"]')].filter(isShown);
    const start = items.find((item) => item.tabIndex === 0);
    if (!start || !items.some((item) => item.tabIndex < 0)) {
      continue;
    }
    start.focus();
    start.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    await sleep(50);
    if (document.activeElement === start) {
      dead.push(describe(group));
    }
  }
  return dead;
}

// Clicks each control the way a keyboard user would activate it, and records the ones after which focus falls to the
// page. A control that is still busy is checked again once it settles.
async function focusLosses(limit) {
  const losses = [];
  const controls = [...document.querySelectorAll(CLICKABLE)].filter(
    (element) =>
      isShown(element) &&
      !element.closest("[aria-hidden='true']") &&
      !element.matches(":disabled, [type='submit']") &&
      !element.closest("form[action]"),
  );
  for (const control of controls.slice(0, limit)) {
    if (!control.isConnected || !isShown(control)) {
      continue;
    }
    control.focus();
    if (document.activeElement !== control) {
      continue;
    }
    const name = describe(control);
    control.click();
    await sleep(80);
    if (document.activeElement?.getAttribute("aria-busy") === "true") {
      await sleep(1200);
    }
    // A control that disables itself keeps activeElement in Chrome but takes no keys: that is focus lost too.
    const active = document.activeElement;
    if (!active || active === document.body || !active.isConnected || active.matches(":disabled")) {
      losses.push(name);
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }
  return { tried: Math.min(controls.length, limit), losses };
}

// --- Report ----------------------------------------------------------------------------------------------------------

/**
 * Runs every check on the board in this page.
 *
 * @param {{ frameHeight: number, clicks?: number }} options `frameHeight` is the board's `h` in `canvas.json`; `clicks`
 *   caps how many controls the focus check activates (default 80). Run it last: it changes the board's state.
 * @returns {Promise<object>} The report; `pass` is false when a frame clips, the page overflows sideways, text fails
 *   contrast, focus is lost, an anchor leads nowhere, a binding is left unrendered, a fade covers a strip's last item,
 *   a block reaches past its parent into the space beside it, text starts above the frame, or a choice group ignores
 *   the arrow keys.
 */
export async function check({ frameHeight, clicks = 80 }) {
  window.scrollTo(0, 0);
  await sleep(300);
  const bottom = contentBottom(frameHeight);
  const frame = { content: bottom, frame: frameHeight, fits: bottom <= frameHeight };
  const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const contrast = contrastFailures();
  const targets = smallTargets();
  const anchors = danglingAnchors();
  const bindings = unrenderedBindings();
  const fades = needlessFades();
  const overlaps = escapes();
  const cut = cutAtEdge();
  const arrows = await deadArrowGroups();
  const focus = await focusLosses(clicks);
  const pass =
    frame.fits &&
    overflowX <= 0 &&
    contrast.length === 0 &&
    focus.losses.length === 0 &&
    anchors.length === 0 &&
    bindings.length === 0 &&
    fades.length === 0 &&
    overlaps.length === 0 &&
    cut.length === 0 &&
    arrows.length === 0;
  return { pass, frame, overflowX, contrast, targets, anchors, bindings, fades, overlaps, cut, arrows, focus };
}

/**
 * Checks many boards in one page: each loads in an iframe at its own width and is checked in turn. The run is too long
 * for one tool call, so it starts and returns; read `window.canvasCheck` until `done` is true.
 *
 * @param {string[]} [names] Board files to check; all boards in `canvas.json` when omitted.
 * @returns {Promise<string>} "started", once the run is under way.
 */
export async function start(names) {
  const { boards } = await (await fetch("/canvas.json")).json();
  const queue = names ?? Object.keys(boards);
  const state = { done: false, results: {} };
  window.canvasCheck = state;
  void (async () => {
    for (const name of queue) {
      const board = boards[name];
      if (!board) {
        state.results[name] = "not in canvas.json";
        continue;
      }
      const served = await fetch(`/${name}`, { method: "HEAD" });
      if (!served.ok) {
        state.results[name] = `not served (${served.status}): copy it and its imports into the folder`;
        continue;
      }
      const frame = document.createElement("iframe");
      frame.style.cssText = `position: absolute; inset: 0 auto auto 0; width: ${board.w}px; height: ${board.h + 1500}px; border: 0; opacity: 0;`;
      frame.src = `/${name}`;
      document.body.append(frame);
      await new Promise((resolve) => {
        frame.onload = resolve;
      });
      await sleep(700);
      try {
        const module = await frame.contentWindow.eval(`import("${import.meta.url}")`);
        state.results[name] = await module.check({ frameHeight: board.h, clicks: 60 });
      } catch (error) {
        state.results[name] = `error: ${error.message}`;
      }
      frame.remove();
    }
    state.done = true;
  })();
  return "started";
}

/** The failures of a finished `start` run, one line per board; boards that pass are counted, not listed. */
export function summary() {
  const { done, results } = window.canvasCheck ?? { done: false, results: {} };
  const lines = [];
  let passed = 0;
  for (const [name, result] of Object.entries(results)) {
    if (typeof result === "string") {
      lines.push(`${name}: ${result}`);
    } else if (result.pass) {
      passed += 1;
    } else {
      const failed = [];
      if (!result.frame.fits) {
        failed.push(`frame ${result.frame.content} > ${result.frame.frame}`);
      }
      if (result.overflowX > 0) {
        failed.push(`overflow ${result.overflowX}px`);
      }
      if (result.contrast.length) {
        failed.push(`contrast ${JSON.stringify(result.contrast.slice(0, 3))}`);
      }
      if (result.focus.losses.length) {
        failed.push(`focus lost after ${result.focus.losses.join(", ")}`);
      }
      if (result.cut.length) {
        failed.push(`cut off at the top ${result.cut.join(", ")}`);
      }
      if (result.arrows.length) {
        failed.push(`arrow keys do nothing in ${result.arrows.join(", ")}`);
      }
      if (result.anchors.length) {
        failed.push(`anchors to nothing ${result.anchors.join(", ")}`);
      }
      if (result.bindings.length) {
        failed.push(`bindings ${result.bindings.join(", ")}`);
      }
      if (result.fades.length) {
        failed.push(`fade over the last item ${result.fades.join(", ")}`);
      }
      if (result.overlaps.length) {
        const shown = result.overlaps
          .slice(0, 3)
          .map((entry) => `${entry.element} over ${entry.over} by ${entry.by}px`);
        failed.push(`overlap ${shown.join(", ")}`);
      }
      lines.push(`${name}: ${failed.join("; ")}`);
    }
  }
  return { done, passed, failed: lines };
}
