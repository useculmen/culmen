import "@culmen/tokens/theme.css";
import "./card.css";
import "./dialog.css";
import { expect, test } from "vitest";

const lightness = (className: string) => {
  const root = document.createElement("div");
  root.className = "culmen";
  root.dataset.mode = "dark";
  const part = document.createElement("div");
  part.className = className;
  part.dataset.mode = "dark";
  part.dataset.open = "";
  root.append(part);
  document.body.append(root);
  const color = getComputedStyle(part).backgroundColor;
  root.remove();
  return Number(/^oklch\(([\d.]+)/.exec(color)?.[1]);
};

test("a popup is lighter than a card in dark mode", () => {
  expect(lightness("culmen-dialog")).toBeGreaterThan(lightness("culmen-card"));
});

test("a popup that sets its own mode keeps the background of a card", () => {
  expect(lightness("culmen culmen-dialog")).toBe(lightness("culmen-card"));
});
