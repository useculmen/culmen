import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/treemap";
import type { ChangeDetails } from "@culmen/core";
import type { ChartRow } from "@culmen/core/chart";
import { chartPicture } from "@culmen/core/picture";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";

export const treemapFixture = {
  label: "Costs this year",
  x: "item",
  xLabel: "Item",
  value: "cost",
  valueLabel: "Cost",
  group: "team",
  groupLabel: "Team",
  data: [
    { item: "Events", team: "Marketing", cost: 72 },
    { item: "Salaries", team: "Product", cost: 412 },
    { item: "Refunds", team: "Marketing", cost: -8 },
    { item: "Hosting", team: "Product", cost: 138 },
    { item: "Tea", team: "Marketing", cost: 1 },
  ],
} as const;

export interface TreemapContract {
  class?: string;
  id?: string;
  "data-testid"?: string;
  data?: readonly ChartRow[];
  savable?: boolean;
  locale?: string;
  onCellPress?: (cell: { index: number; row: ChartRow }, details: ChangeDetails) => void;
}

export type Render = (props: TreemapContract, container: HTMLElement) => () => void;

const chartPart = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-chart__${name}`);

const all = (root: HTMLElement, name: string) => [
  ...root.querySelectorAll<SVGGraphicsElement>(`.culmen-treemap__${name}`),
];

const press = async (root: HTMLElement, keys: string) => {
  chartPart(root, "plot")!.focus();
  await userEvent.keyboard(keys);
  await settle();
};

const words = (root: Element) =>
  [...root.querySelectorAll("text, li, th, td")].map((element) => element.textContent);

export function describeTreemap(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: TreemapContract = {}, inlineSize = "28rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${inlineSize}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render(props, host));
    await settle();
    await settle();
    return host.querySelector<HTMLElement>(".culmen-treemap")!;
  };

  const tooltipPlaces = async (direction: string) => {
    document.body.dir = direction;
    const root = await mount();
    const places = [];
    for (const key of ["{Home}", "{End}"]) {
      await press(root, key);
      const { left } = chartPart(root, "plot")!.getBoundingClientRect();
      places.push(Math.round(chartPart(root, "tooltip")!.getBoundingClientRect().left - left));
    }
    root.parentElement!.remove();
    return places;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test.each(["light", "dark"])("Treemap passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    await mount();
    await expectNoAxeViolations();
  });

  describe("Treemap spec conformance", () => {
    test("renders the markup in the spec", async () => {
      const rendered = await mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(rendered, spec)).toEqual(shape(expected.firstElementChild!, spec));
      expect(words(rendered)).toEqual(words(expected));
    });

    test("names the figure, and says which parts are the largest", async () => {
      const root = await mount();
      expect(root.getAttribute("aria-label")).toBe(treemapFixture.label);
      expect(chartPart(root, "plot")!.getAttribute("aria-label")).toBe(
        "Treemap. The largest: Salaries 66.1%, Hosting 22.2%, and Events 11.6%.",
      );
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle(await mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test.runIf(scripted)("forwards an id and data attributes to the root", async () => {
      const root = await mount({ id: "app-part", "data-testid": "part" });
      expect([root.id, root.dataset["testid"]]).toEqual(["app-part", "part"]);
    });

    test("forwards class to the root", async () => {
      const root = await mount({ class: "app-costs" });
      expect(root.classList.contains("culmen-chart")).toBe(true);
      expect(root.classList.contains("app-costs")).toBe(true);
    });
  });

  describe("Treemap colors", () => {
    test("gives each group its own color, in the legend too", async () => {
      const root = await mount();
      const fills = all(root, "cell").map((cell) => getComputedStyle(cell).fill);
      expect(fills[0]).toBe(fills[1]);
      expect(new Set(fills).size).toBe(2);
      const swatches = [...chartPart(root, "legend")!.children].map(
        (item) => getComputedStyle(item, "::before").backgroundColor,
      );
      expect(swatches).toEqual([fills[0], fills[2]]);
    });

    test.runIf(server.browser === "chromium")("outlines each cell in forced colors", async () => {
      await commands.emulateForcedColors(true);
      try {
        const [cell] = all(await mount(), "cell");
        const [label] = all(document.body, "label");
        expect(getComputedStyle(cell!).stroke).toBe(getComputedStyle(label!).fill);
        expect(getComputedStyle(cell!).fill).not.toBe(getComputedStyle(cell!).stroke);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });

  describe.runIf(scripted)("Treemap behavior", () => {
    test.each([
      ["28rem", "16px"],
      ["18rem", "16px"],
      ["8rem", "16px"],
      ["28rem", "24px"],
      ["18rem", "24px"],
    ])(
      "keeps every label whole and inside its cell at %s with a root font of %s",
      async (size, rootSize) => {
        document.documentElement.style.fontSize = rootSize;
        onTestFinished(() => void (document.documentElement.style.fontSize = ""));
        const data = [
          ["Salaries and benefits", 40],
          ["WWWWWW MMMMMM", 12],
          ["Annual conference", 9],
          ["Administration", 7],
          ["数据中心租赁费用", 7],
          ["Tea", 5],
          ["Internationalization", 4],
          ["Miscellaneous", 2],
          ["ЖШЩЮЖШЩЮМ", 8],
          ["Общие шумы щётки", 6],
        ].map(([item, cost]) => ({ item, cost, team: "All" }));
        const root = await mount({ data }, size);
        const cells = all(root, "cell").map((cell) => cell.getBoundingClientRect());
        const labels = [...all(root, "label"), ...all(root, "value")];
        expect(labels.length).toBeGreaterThan(size === "28rem" ? 6 : 0);
        const names = data.flatMap(({ item }) => `${item}`.split(" "));
        for (const label of labels) {
          const box = label.getBoundingClientRect();
          expect(
            cells.some(
              (cell) =>
                box.left >= cell.left &&
                box.right <= cell.right &&
                box.top >= cell.top - 1 &&
                box.bottom <= cell.bottom + 1,
            ),
            label.textContent!,
          ).toBe(true);
          if (label.matches(".culmen-treemap__label"))
            for (const word of label.textContent!.split(" ")) expect(names).toContain(word);
        }
      },
    );

    test("writes the shares in the locale of the provider", async () => {
      const data = [
        { item: "Rent", team: "Office", cost: 2 },
        { item: "Tea", team: "Office", cost: 1 },
      ];
      const root = await mount({ data, locale: "de-DE" });
      expect(root.querySelector("tbody td:nth-child(3)")!.textContent).toBe("66,7\u00a0%");
      expect(chartPart(root, "plot")!.getAttribute("aria-label")).toContain("Rent 66,7\u00a0%");
    });

    test("reads every cell with the arrow keys, from large to small", async () => {
      const root = await mount();
      await press(root, "{ArrowRight}");
      expect(chartPart(root, "status")!.textContent).toBe(
        "Salaries: Cost 412, Share 66.1%, Team Product",
      );
      expect(chartPart(root, "tooltip")!.textContent).toBe("SalariesCost412Share66.1%TeamProduct");
      expect(all(root, "cell")[0]!.hasAttribute("data-active")).toBe(true);
      await press(root, "{End}");
      expect(chartPart(root, "status")!.textContent).toBe(
        "Tea: Cost 1, Share 0.2%, Team Marketing",
      );
      await press(root, "{Escape}");
      expect(chartPart(root, "tooltip")).toBeNull();
    });

    test("shows the cell under the pointer", async () => {
      const root = await mount();
      await userEvent.hover(all(root, "cell")[1]!);
      await settle();
      expect(chartPart(root, "tooltip")!.textContent).toContain("Hosting");
      expect(root.querySelectorAll(".culmen-treemap__cell[data-active]")).toHaveLength(1);
    });

    test("presses a cell with the pointer, the keyboard and the data table", async () => {
      const onCellPress = vi.fn();
      const root = await mount({ onCellPress });
      await expectNoAxeViolations();
      await userEvent.click(all(root, "cell")[1]!);
      const [cell, details] = onCellPress.mock.lastCall!;
      expect(cell).toEqual({ index: 3, row: treemapFixture.data[3] });
      expect(details).toMatchObject({ reason: "cell-press", source: "mouse" });
      await press(root, "{Home}{Enter}");
      expect(onCellPress.mock.lastCall![0].index).toBe(1);
      expect(onCellPress.mock.lastCall![1].source).toBe("keyboard");
      await userEvent.click(chartPart(root, "data-toggle")!);
      const values = root.querySelectorAll<HTMLElement>(".culmen-chart__press");
      expect(values).toHaveLength(5);
      await userEvent.click(values[4]!);
      expect(onCellPress.mock.lastCall![0].index).toBe(2);
    });

    test("keeps one long word inside a phone screen", async () => {
      const long = "a".repeat(60);
      const root = await mount(
        {
          data: [
            { item: long, team: long, cost: 5 },
            { item: "Tea", team: "Other", cost: 4 },
          ],
        },
        "18rem",
      );
      await userEvent.click(chartPart(root, "data-toggle")!);
      await press(root, "{ArrowRight}");
      const { right } = root.getBoundingClientRect();
      for (const name of ["tooltip", "table", "legend"]) {
        const part = chartPart(root, name);
        if (part) expect(part.getBoundingClientRect().right, name).toBeLessThanOrEqual(right + 1);
      }
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth + 1);
    });

    test("keeps the tooltip at its mark on a page that reads from the right", async () => {
      try {
        expect(await tooltipPlaces("rtl")).toEqual(await tooltipPlaces("ltr"));
      } finally {
        document.body.removeAttribute("dir");
      }
    });

    test("saves a picture with the cells, their names and the groups", async () => {
      const root = await mount({ savable: true });
      await expect.poll(() => chartPart(root, "saving")).not.toBeNull();
      const text = await (await chartPicture(root, { format: "svg" })).text();
      expect(text).not.toMatch(/var\(|oklch\(|color-mix\(/);
      const svg = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
      const texts = [...svg.querySelectorAll("text")].map((line) => line.textContent);
      expect(texts).toEqual(
        expect.arrayContaining([treemapFixture.label, "Salaries", "412", "Product 550"]),
      );
      const fills = [...svg.querySelectorAll("rect[rx='2']")].map((cell) =>
        cell.getAttribute("fill"),
      );
      expect(fills).toHaveLength(4);
      expect(new Set(fills).size).toBe(2);
    });

    test("keeps its names in their cells on a page that reads from the right", async () => {
      document.body.dir = "rtl";
      try {
        const root = await mount();
        const label = all(root, "label")[0]!.getBoundingClientRect();
        const cell = all(root, "cell")[0]!.getBoundingClientRect();
        expect(label.left).toBeGreaterThan(cell.left);
        const text = await (await chartPicture(root, { format: "svg" })).text();
        const svg = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
        const written = [...svg.querySelectorAll("text")].find(
          (line) => line.textContent === "Salaries",
        );
        expect(written!.getAttribute("direction")).toBe("ltr");
      } finally {
        document.body.removeAttribute("dir");
      }
    });
  });
}
