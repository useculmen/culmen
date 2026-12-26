import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/sankey";
import type { ChartRow } from "@culmen/core/chart";
import { chartPicture } from "@culmen/core/picture";
import { afterEach, describe, expect, onTestFinished, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";

export const sankeyFixture = {
  label: "Visits from source to outcome",
  source: "from",
  sourceLabel: "From",
  target: "to",
  targetLabel: "To",
  value: "people",
  valueLabel: "Visitors",
  data: [
    { from: "Search", to: "Pricing", people: 500 },
    { from: "Social", to: "Pricing", people: 200 },
    { from: "Search", to: "Left", people: 150 },
    { from: "Pricing", to: "Signed up", people: 260 },
    { from: "Pricing", to: "Left", people: 440 },
    { from: "Social", to: "Signed up", people: 0 },
  ],
} as const;

export interface SankeyContract {
  class?: string;
  id?: string;
  "data-testid"?: string;
  data?: readonly ChartRow[];
  savable?: boolean;
}

export type Render = (props: SankeyContract, container: HTMLElement) => () => void;

const chartPart = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-chart__${name}`);

const all = (root: HTMLElement, name: string) => [
  ...root.querySelectorAll<SVGGraphicsElement>(`.culmen-sankey__${name}`),
];

const words = (root: Element) =>
  [...root.querySelectorAll("text, th, td")].map((element) => element.textContent);

const press = async (root: HTMLElement, keys: string) => {
  chartPart(root, "plot")!.focus();
  await userEvent.keyboard(keys);
  await settle();
};

const overlap = (a: DOMRect, b: DOMRect, slack = 2) =>
  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 &&
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > slack;

const lineOf = (label: Element, height = 16) => {
  const box = label.getBoundingClientRect();
  const excess = Math.max(box.height - height, 0);
  return new DOMRect(box.x, box.y + excess / 2, box.width, box.height - excess);
};

export function describeSankey(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: SankeyContract = {}, inlineSize = "28rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${inlineSize}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render(props, host));
    await settle();
    await settle();
    return host.querySelector<HTMLElement>(".culmen-sankey")!;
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

  test.each(["light", "dark"])("Sankey passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    await mount();
    await expectNoAxeViolations();
  });

  describe("Sankey spec conformance", () => {
    test("renders the markup in the spec", async () => {
      const rendered = await mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(rendered, spec)).toEqual(shape(expected.firstElementChild!, spec));
      expect(words(rendered)).toEqual(words(expected));
    });

    test("names the figure, and says which flows are the largest", async () => {
      const root = await mount();
      expect(root.getAttribute("aria-label")).toBe(sankeyFixture.label);
      expect(chartPart(root, "plot")!.getAttribute("aria-label")).toBe(
        "Flow diagram. The largest: Search to Pricing 500, Pricing to Left 440, and Pricing to Signed up 260.",
      );
    });

    test("lists every flow in the data table, also one that is not drawn", async () => {
      const rows = [...(await mount()).querySelectorAll("tr")].map((row) =>
        [...row.children].map((cell) => cell.textContent),
      );
      expect(rows[0]).toEqual(["From", "To", "Visitors"]);
      expect(rows).toHaveLength(7);
      expect(rows).toContainEqual(["Search", "Left", "150"]);
      expect(rows.at(-1)).toEqual(["Social", "Signed up", "0"]);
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
      const root = await mount({ class: "app-visits" });
      expect(root.classList.contains("culmen-chart")).toBe(true);
      expect(root.classList.contains("app-visits")).toBe(true);
    });

    test.runIf(server.browser === "chromium")("outlines each flow in forced colors", async () => {
      await commands.emulateForcedColors(true);
      try {
        const root = await mount();
        const flow = getComputedStyle(all(root, "flow")[0]!);
        expect(flow.stroke).toBe(getComputedStyle(all(root, "label")[0]!).fill);
        expect(Number(flow.fillOpacity)).toBeLessThan(0.5);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });

  describe.runIf(scripted)("Sankey behavior", () => {
    test("draws each flow as wide as its share of a node", async () => {
      const root = await mount();
      expect(all(root, "flow")).toHaveLength(5);
      const heights = new Map(
        all(root, "node").map((node) => [
          Math.round(node.getBoundingClientRect().height * 100),
          node,
        ]),
      );
      expect(heights.size).toBe(5);
      const [search, pricing] = all(root, "node").map(
        (node) => node.getBoundingClientRect().height,
      );
      expect(pricing! / search!).toBeCloseTo(700 / 650, 2);
    });

    test.each([
      ["34rem", "16px"],
      ["18rem", "16px"],
      ["34rem", "24px"],
      ["18rem", "24px"],
    ])(
      "keeps the names whole and apart, and off the nodes, at %s with a root font of %s",
      async (size, rootSize) => {
        document.documentElement.style.fontSize = rootSize;
        onTestFinished(() => void (document.documentElement.style.fontSize = ""));
        const data = [
          ["Subscriptions", "Income", 420],
          ["Professional services", "Income", 130],
          ["WWW MMM", "Income", 6],
          ["Income", "Salaries", 290],
          ["Income", "Cloud hosting", 84],
          ["Income", "数据中心租赁", 62],
          ["Income", "Rent and power", 38],
          ["Income", "Tools", 14],
          ["Income", "Profit", 68],
          ["Subscriptions", "Refunds", 12],
        ].map(([from, to, people]) => ({ from, to, people }));
        const root = await mount({ data }, size);
        const names = data.flatMap(({ from, to }) => `${from} ${to}`.split(" "));
        const labels = [...all(root, "label"), ...all(root, "value")];
        expect(all(root, "label").length).toBeGreaterThan(8);
        const plot = chartPart(root, "plot")!.getBoundingClientRect();
        const boxes = labels.map((label) => lineOf(label, Number.parseFloat(rootSize)));
        const nodes = all(root, "node").map((node) => node.getBoundingClientRect());
        for (const [index, box] of boxes.entries()) {
          const text = labels[index]!.textContent!;
          expect(box.left, text).toBeGreaterThanOrEqual(plot.left);
          expect(box.right, text).toBeLessThanOrEqual(plot.right);
          expect(
            [...boxes.slice(index + 1), ...nodes].some((other) =>
              overlap(box, other, Number.parseFloat(rootSize) / 8),
            ),
            text,
          ).toBe(false);
        }
        for (const label of all(root, "label"))
          for (const word of label.textContent!.split(" ")) expect(names).toContain(word);
      },
    );

    test("reads every flow with the arrow keys", async () => {
      const root = await mount();
      await press(root, "{ArrowRight}");
      const first = chartPart(root, "status")!.textContent;
      expect(first).toMatch(
        /^(Search|Social) to \w+: Visitors \d+, (Search|Social) in total \d+, \w+ in total \d+$/,
      );
      expect(all(root, "flow")[0]!.hasAttribute("data-active")).toBe(true);
      const heard = new Set([first]);
      for (let flow = 1; flow < 5; flow += 1) {
        await press(root, "{ArrowRight}");
        heard.add(chartPart(root, "status")!.textContent);
      }
      expect(heard.size).toBe(5);
      expect(heard).toContain(
        "Pricing to Left: Visitors 440, Pricing in total 700, Left in total 590",
      );
      await press(root, "{Escape}");
      expect(chartPart(root, "tooltip")).toBeNull();
    });

    test("shows the flow under the pointer, and draws it stronger", async () => {
      const root = await mount();
      const plot = chartPart(root, "plot")!;
      const pricing = all(root, "node")[1]!.getBoundingClientRect();
      const { left, top } = plot.getBoundingClientRect();
      const resting = getComputedStyle(all(root, "flow")[0]!).fillOpacity;
      await userEvent.hover(plot, {
        position: { x: pricing.left - left - 4, y: pricing.top - top + 8 },
      });
      await settle();
      expect(chartPart(root, "tooltip")!.textContent).toContain(" to Pricing");
      const active = root.querySelectorAll(".culmen-sankey__flow[data-active]");
      expect(active).toHaveLength(1);
      expect(Number(getComputedStyle(active[0]!).fillOpacity)).toBeGreaterThan(Number(resting));
    });

    test("keeps one long word inside a phone screen", async () => {
      const long = "a".repeat(60);
      const root = await mount({ data: [{ from: long, to: `${long}s`, people: 5 }] }, "18rem");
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

    test("keeps its names beside their nodes on a page that reads from the right", async () => {
      document.body.dir = "rtl";
      try {
        const root = await mount();
        const plot = chartPart(root, "plot")!.getBoundingClientRect();
        const nodes = all(root, "node").map((node) => node.getBoundingClientRect());
        for (const label of all(root, "label")) {
          const box = lineOf(label);
          expect(box.left, label.textContent!).toBeGreaterThanOrEqual(plot.left);
          expect(box.right, label.textContent!).toBeLessThanOrEqual(plot.right);
          expect(
            nodes.some((node) => overlap(box, node)),
            label.textContent!,
          ).toBe(false);
        }
        const text = await (await chartPicture(root, { format: "svg" })).text();
        const svg = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
        const written = [...svg.querySelectorAll("text")].find(
          (line) => line.textContent === "Search",
        );
        expect(written!.getAttribute("direction")).toBe("ltr");
      } finally {
        document.body.removeAttribute("dir");
      }
    });

    test("saves a picture with the flows and the names", async () => {
      const root = await mount({ savable: true });
      await expect.poll(() => chartPart(root, "saving")).not.toBeNull();
      const text = await (await chartPicture(root, { format: "svg" })).text();
      expect(text).not.toMatch(/var\(|oklch\(|color-mix\(/);
      const svg = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
      expect(svg.querySelectorAll("path")).toHaveLength(5);
      const texts = [...svg.querySelectorAll("text")].map((line) => line.textContent);
      expect(texts).toEqual(
        expect.arrayContaining([sankeyFixture.label, "Search", "Pricing", "Signed up", "Left"]),
      );
    });
  });
}
