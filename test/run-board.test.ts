// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { App } from "../sdk/run-board/src/App.js";

it("filters board cards without changing totals and counts a new run", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const board = document.createElement("div");
  const root = createRoot(board);
  const counts = () =>
    Array.from(board.querySelectorAll(".metrics strong"), (el) => el.textContent);
  try {
    await act(async () => root.render(createElement(App)));
    const buttons = Array.from(board.querySelectorAll<HTMLButtonElement>(".filters button"));
    expect(buttons.map((button) => button.textContent)).toEqual([
      "All",
      "Active",
      "Done",
      "Failed",
      "Stopped",
      "Timed out",
    ]);
    await act(async () => buttons[1]?.click());
    expect(board.querySelectorAll(".card")).toHaveLength(1);
    expect(board.querySelector(".card")?.classList.contains("accepted")).toBe(true);
    expect(counts()).toEqual(["3", "1", "1", "1"]);
    await act(async () => board.querySelector<HTMLButtonElement>(".topbar button")?.click());
    expect(counts()).toEqual(["4", "2", "1", "1"]);
    await act(async () => buttons[2]?.click());
    expect(board.querySelectorAll(".card.completed")).toHaveLength(2);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
