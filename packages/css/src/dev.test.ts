import type { ComponentSpec } from "@culmen/core";
import { expectStyles } from "@culmen/core/dev";
import { renderMarkup } from "@culmen/conformance/markup";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import theme from "@culmen/tokens/theme.css?inline";

const specs = import.meta.glob<ComponentSpec>("../../core/src/specs/*.ts", {
  eager: true,
  import: "default",
});

const sheets = import.meta.glob<string>("./*.css", {
  query: "?inline",
  import: "default",
  eager: true,
});

const ids = Object.entries(specs)
  .map(([file, spec]) => [/([^/]+)\.ts$/.exec(file)![1]!, spec] as const)
  .filter(([id, { markup }]) => new RegExp(`culmen-${id}(?![\\w-])`).test(markup.html));

const warnings: string[] = [];

const style = (...texts: string[]) => {
  document.head.querySelectorAll("[data-under-test]").forEach((sheet) => sheet.remove());
  for (const text of texts) {
    const element = document.createElement("style");
    element.dataset["underTest"] = "";
    element.textContent = text;
    document.head.append(element);
  }
};

const show = (id: string, root = "culmen") => {
  document.body.className = root;
  renderMarkup(ids.find(([other]) => other === id)![1])({}, document.body);
  expectStyles(id);
};

const later = async () => {
  await vi.advanceTimersByTimeAsync(5000);
  return warnings.splice(0);
};

const link = (text: string) => URL.createObjectURL(new Blob([text], { type: "text/css" }));

vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation((text: string) => void warnings.push(text));
});

afterEach(() => {
  style();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

test("says once that the root class is missing", async () => {
  style(theme, sheets["./button.css"]!);
  show("button", "");
  expect(await later()).toEqual([expect.stringMatching(/button are outside .* class culmen/)]);
  show("button", "");
  expect(await later()).toEqual([]);
});

test("says once that the tokens are missing", async () => {
  style(sheets["./button.css"]!);
  show("button");
  expect(await later()).toEqual([expect.stringContaining('import "@culmen/tokens/theme.css";')]);
  show("button");
  expect(await later()).toEqual([]);
});

test("finds a stylesheet behind an import, a layer and a media rule", async () => {
  const inner = link(`@media (width > 1px) { ${sheets["./badge.css"]} }`);
  style(theme, `@import url("${link(`@import url("${inner}") layer(app);`)}");`);
  await new Promise((resolve) => document.head.lastElementChild!.addEventListener("load", resolve));
  show("badge");
  document.body.insertAdjacentHTML("beforeend", '<i class="culmen-unknown"></i>');
  expectStyles("unknown");
  expect(await later()).toEqual([expect.stringContaining('import "@culmen/css/unknown.css";')]);
});

test("stays silent while a stylesheet cannot be read", async () => {
  style(theme);
  const { sheet } = document.head.querySelector<HTMLStyleElement>("[data-under-test]")!;
  Object.defineProperty(sheet!, "cssRules", {
    get: () => {
      throw new DOMException("Cannot access rules", "SecurityError");
    },
  });
  show("badge");
  expect(await later()).toEqual([]);
});

test("waits for a stylesheet that comes after the component", async () => {
  style(theme);
  show("badge");
  await vi.advanceTimersByTimeAsync(1500);
  style(theme, sheets["./badge.css"]!);
  expect(await later()).toEqual([]);
});

test("finds a component that comes later, and one that is hidden", async () => {
  style(theme);
  document.body.className = "culmen";
  expectStyles("hidden-part");
  expect(await later()).toEqual([]);
  document.body.innerHTML = '<div hidden><span class="culmen-hidden-part"></span></div>';
  expect(await later()).toEqual([expect.stringContaining('import "@culmen/css/hidden-part.css";')]);
});

test("does not take a rule of another component for the stylesheet", async () => {
  style(theme, sheets["./dashboard-grid.css"]!);
  show("chart");
  expect(await later()).toEqual([expect.stringContaining('import "@culmen/css/chart.css";')]);
});

test.each(ids.filter(([id]) => id !== "chart"))(
  "%s is silent with its stylesheet and names it once without",
  async (id) => {
    style(theme, sheets[`./${id}.css`]!);
    show(id);
    expect(await later()).toEqual([]);
    style(theme);
    show(id);
    expect(await later()).toEqual([expect.stringContaining(`import "@culmen/css/${id}.css";`)]);
    show(id);
    expect(await later()).toEqual([]);
  },
);
