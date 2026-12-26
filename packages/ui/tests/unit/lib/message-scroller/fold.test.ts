// @vitest-environment jsdom

import { getClosedFoldHeight, getFoldControl, getOpenFoldHeight } from "#lib/message-scroller/fold";
import { createDomRect } from "#tests/unit/support/dom-rect";

const PANEL_HEIGHT = 120;

function getElement(id: string): HTMLElement {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Missing element: ${id}`);
  }

  return element;
}

/** Draws a list with `markup` in it, and a menu beside it; `panel` and `menu` have a height. */
function drawList(markup: string): HTMLElement {
  document.body.innerHTML = `<div id="list">${markup}</div><div id="menu"></div>`;

  for (const element of document.querySelectorAll<HTMLElement>("#panel, #menu")) {
    element.getBoundingClientRect = () => createDomRect(0, PANEL_HEIGHT);
  }

  return getElement("list");
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("getFoldControl", () => {
  it.each([
    ["a button", `<button id="control" aria-expanded="false"><b id="target">Output</b></button>`],
    ["a summary", `<details><summary id="control"><b id="target">Output</b></summary></details>`],
  ])("finds %s around what was pressed", (_, markup) => {
    const list = drawList(markup);

    expect(getFoldControl(getElement("target"), list)).toBe(getElement("control"));
  });

  it.each([
    ["a button that closes", `<button id="target" aria-expanded="true">Output</button>`],
    ["a summary that closes", `<details open><summary id="target">Output</summary></details>`],
    ["a button that opens nothing", `<button id="target">Copy</button>`],
  ])("finds none for %s", (_, markup) => {
    const list = drawList(markup);

    expect(getFoldControl(getElement("target"), list)).toBeNull();
  });

  it("finds none that has the list in it", () => {
    document.body.innerHTML = `<div aria-expanded="false"><div id="list"><p id="target">Hello</p></div></div>`;

    expect(getFoldControl(getElement("target"), getElement("list"))).toBeNull();
  });
});

describe("getOpenFoldHeight", () => {
  it.each([
    [
      "what a button opens",
      `<button id="control" aria-expanded="true" aria-controls="panel"></button><p id="panel"></p>`,
    ],
    [
      "the one of several that is in the list",
      `<button id="control" aria-expanded="true" aria-controls="menu gone panel"></button><p id="panel"></p>`,
    ],
    ["a details element, with its summary", `<details id="panel" open><summary id="control"></summary></details>`],
  ])("reads the height of %s", (_, markup) => {
    const list = drawList(markup);

    expect(getOpenFoldHeight(getElement("control"), list)).toBe(PANEL_HEIGHT);
  });

  it.each([
    ["is closed", `<button id="control" aria-expanded="false" aria-controls="panel"></button><p id="panel"></p>`],
    ["is a menu above the page", `<button id="control" aria-expanded="true" aria-controls="menu"></button>`],
    ["is not told", `<button id="control" aria-expanded="true"></button>`],
    ["is a closed details element", `<details id="panel"><summary id="control"></summary></details>`],
  ])("reads none when it %s", (_, markup) => {
    const list = drawList(markup);

    expect(getOpenFoldHeight(getElement("control"), list)).toBeNull();
  });
});

describe("getClosedFoldHeight", () => {
  it("reads how much of it shows while it is closed", () => {
    const list = drawList(
      `<button id="control" aria-expanded="false" aria-controls="panel"></button><p id="panel"></p>`,
    );

    expect(getClosedFoldHeight(getElement("control"), list)).toBe(PANEL_HEIGHT);
  });

  it("is nothing for what comes in only as it opens", () => {
    const list = drawList(`<button id="control" aria-expanded="false" aria-controls="panel"></button>`);

    expect(getClosedFoldHeight(getElement("control"), list)).toBe(0);
  });
});
