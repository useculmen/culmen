import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/chart";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import type { ChartRow, ChartSeries, ChartTarget } from "@culmen/core/chart";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const chartFixture = {
  label: "Visitors by month",
  x: "month",
  xLabel: "Month",
  data: [
    { month: "January", desktop: 186, mobile: 80 },
    { month: "February", desktop: 305, mobile: 200 },
    { month: "March", desktop: 237, mobile: 120 },
  ],
  series: [
    { key: "desktop", label: "Desktop" },
    { key: "mobile", label: "Mobile" },
  ],
} as const;

export interface ChartContract extends SpecProps<typeof spec> {
  class?: string;
  data?: readonly ChartRow[];
  x?: string;
  xLabel?: string;
  bubble?: string;
  bubbleLabel?: string;
  total?: string;
  id?: string;
  "data-testid"?: string;
  series?: readonly ChartSeries[];
  targets?: readonly ChartTarget[];
  onPointPress?: (
    point: { index: number; row: ChartRow; series: string },
    details: ChangeDetails,
  ) => void;
}

export type Render = (props: ChartContract, container: HTMLElement) => () => void;

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-chart__${name}`);
const all = (root: HTMLElement, name: string) => [
  ...root.querySelectorAll<SVGElement>(`.culmen-chart__${name}`),
];
const topLevel = (root: Element) => [...root.children].map((child) => child.classList[0]);

export function describeChart(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<ChartContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 28rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    const isSingle = ["pie", "donut", "radial", "waterfall"].includes(overrides.kind ?? "bar");
    const props =
      scripted && isSingle ? { series: chartFixture.series.slice(0, 1), ...overrides } : overrides;
    disposers.push(render(props, host));
    await settle();
    await settle();
    return host.querySelector<HTMLElement>(".culmen-chart")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Chart in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount(props);
      await expectNoAxeViolations();
    });
  });

  describe("Chart spec conformance", () => {
    test("renders the bar chart in the spec part for part", async () => {
      const rendered = await mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(rendered, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test.each(cases)("renders the spec's top-level parts with %s", async (_, props) => {
      const rendered = await mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(topLevel(rendered)).toEqual(topLevel(expected.firstElementChild!));
      expect(rendered.dataset.kind).toBe(props.kind ?? spec.props.kind.default);
    });

    test("names the figure and summarizes the plot", async () => {
      const root = await mount();
      expect(root.getAttribute("aria-label")).toBe(chartFixture.label);
      expect(part(root, "plot")!.getAttribute("aria-label")).toBe(
        "Bar chart of Desktop and Mobile, January to March.",
      );
    });

    test("lists every value in the data table", async () => {
      const rows = [...part(await mount(), "table")!.querySelectorAll("tbody tr")];
      expect(rows.map((row) => row.textContent)).toEqual([
        "January18680",
        "February305200",
        "March237120",
      ]);
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle(await mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("Chart behavior", () => {
    test("draws one bar per value, side by side", async () => {
      const bars = all(await mount(), "bar");
      expect(bars).toHaveLength(6);
      const [desktop, , , mobile] = bars.map((bar) => bar.getBoundingClientRect());
      expect(mobile!.left).toBeGreaterThanOrEqual(desktop!.right);
      expect(mobile!.top).toBeGreaterThan(desktop!.top);
    });

    test("stacks the bars of a category", async () => {
      const [desktop, , , mobile] = all(await mount({ stacked: true }), "bar").map((bar) =>
        bar.getBoundingClientRect(),
      );
      expect(Math.round(mobile!.left)).toBe(Math.round(desktop!.left));
      expect(mobile!.bottom).toBeLessThanOrEqual(desktop!.top);
    });

    test("draws a line per series for line and area", async () => {
      expect(all(await mount({ kind: "line" }), "line")).toHaveLength(2);
      document.body.replaceChildren();
      const area = await mount({ kind: "area" });
      expect(all(area, "area")).toHaveLength(2);
      expect(all(area, "line")).toHaveLength(2);
    });

    test("draws one slice per category for pie and donut, with the first series", async () => {
      const pie = await mount({ kind: "pie" });
      const slices = all(pie, "slice");
      expect(slices.map((slice) => slice.dataset.series)).toEqual(["1", "2", "3"]);
      expect(pie.querySelectorAll(".culmen-chart__legend-item")).toHaveLength(3);
      expect(part(pie, "plot")!.getAttribute("aria-label")).toBe(
        "Pie chart of Desktop, January to March.",
      );
      const pieArea = slices[1]!.getBoundingClientRect();
      document.body.replaceChildren();
      const donut = await mount({ kind: "donut" });
      expect(all(donut, "slice")[1]!.getAttribute("d")).not.toBe(slices[1]!.getAttribute("d"));
      expect(pieArea.width).toBeGreaterThan(0);
    });

    test("draws a radar polygon per series over rings and labelled spokes", async () => {
      const root = await mount({ kind: "radar" });
      expect(all(root, "area")).toHaveLength(2);
      expect(all(root, "line")[0]!.getAttribute("d")).toMatch(/^M.*Z$/);
      expect(part(root, "grid")!.querySelectorAll("path").length).toBeGreaterThan(0);
      expect(part(root, "grid")!.querySelectorAll("line")).toHaveLength(3);
      expect(
        [...root.querySelectorAll('[data-axis="angle"] text')].map((text) => text.textContent),
      ).toEqual(["January", "February", "March"]);
      expect(part(root, "cursor")).toBeNull();
    });

    test("shows the radar category nearest the pointer", async () => {
      const root = await mount({ kind: "radar" });
      const plot = part(root, "plot")!;
      const { width, height } = plot.getBoundingClientRect();
      await userEvent.hover(plot, { position: { x: width / 2, y: 4 } });
      await settle();
      expect(part(root, "tooltip")!.textContent).toBe("JanuaryDesktop186Mobile80");
      expect(all(root, "marker")).toHaveLength(2);
      await userEvent.hover(plot, { position: { x: width - 40, y: height - 20 } });
      await settle();
      expect(part(root, "tooltip")!.textContent).toContain("February");
    });

    test("draws a radial bar per category on its track, longest for the largest", async () => {
      const root = await mount({ kind: "radial" });
      expect(all(root, "track")).toHaveLength(3);
      const slices = all(root, "slice");
      expect(slices.map((slice) => slice.dataset.series)).toEqual(["1", "2", "3"]);
      expect(root.querySelectorAll(".culmen-chart__legend-item")).toHaveLength(3);
      const [january, february] = slices.map((slice) => (slice as SVGPathElement).getTotalLength());
      expect(february).toBeGreaterThan(january!);
      const { width } = slices[1]!.getBoundingClientRect();
      await userEvent.hover(slices[1]!, { position: { x: width / 2 + 8, y: 6 } });
      await settle();
      expect(part(root, "tooltip")!.textContent).toBe("FebruaryDesktop305");
    });

    test("shows a slice's value under the pointer", async () => {
      const root = await mount({ kind: "donut" });
      const slice = all(root, "slice")[1]!;
      const { width, height } = slice.getBoundingClientRect();
      await userEvent.hover(slice, { position: { x: width / 2, y: height - 8 } });
      await settle();
      expect(part(root, "tooltip")!.textContent).toBe("FebruaryDesktop305");
      expect(all(root, "slice")[1]!.hasAttribute("data-active")).toBe(true);
    });

    test("reads each category with the arrow keys and announces it", async () => {
      const root = await mount();
      part(root, "plot")!.focus();
      await userEvent.keyboard("{ArrowRight}");
      await settle();
      expect(part(root, "tooltip")!.textContent).toContain("January");
      expect(part(root, "status")!.textContent).toBe("January: Desktop 186, Mobile 80");
      await userEvent.keyboard("{End}");
      await settle();
      expect(part(root, "status")!.textContent).toBe("March: Desktop 237, Mobile 120");
      await userEvent.keyboard("{Escape}");
      await settle();
      expect(part(root, "tooltip")).toBeNull();
    });

    const combined = {
      series: [
        { key: "desktop", label: "Desktop" },
        { key: "mobile", label: "Mobile", kind: "line", axis: "end" },
      ],
      targets: [{ label: "Goal", value: 400 }],
    } as const;

    test("draws a line over bars, a second axis and a target, and passes axe", async () => {
      const root = await mount(combined);
      expect(all(root, "bar")).toHaveLength(3);
      expect(all(root, "line")).toHaveLength(1);
      expect(root.querySelectorAll('[data-axis="end"] text').length).toBeGreaterThan(1);
      expect(part(root, "target")!.textContent).toBe("Goal 400");
      expect(part(root, "legend")!.textContent).toBe("DesktopMobile (right axis)");
      expect(part(root, "plot")!.getAttribute("aria-label")).toBe(
        "Bar and line chart of Desktop and Mobile, January to March. Goal 400.",
      );
      await expectNoAxeViolations();
    });

    const homes = {
      kind: "scatter",
      data: [
        { area: 90, price: 300, offers: 4 },
        { area: 40, price: 100, offers: 16 },
        { price: 50, offers: 1 },
        { area: 60, offers: 9 },
        { area: 70, price: 280, rent: 260, offers: 0 },
      ],
      x: "area",
      xLabel: "Area",
      series: [
        { key: "price", label: "Price" },
        { key: "rent", label: "Rent" },
      ],
      bubble: "offers",
      bubbleLabel: "Offers",
    } as const;

    const mountScatter = async (overrides: Partial<ChartContract> = {}) => {
      const root = await mount({ ...homes, ...overrides });
      await expect.poll(() => all(root, "bubble").length).toBe(4);
      return root;
    };

    test("draws a scatter chart from low to high, and passes axe", async () => {
      const root = await mountScatter();
      await expectNoAxeViolations();
      expect([...root.querySelectorAll('[data-axis="x"] text')].at(-1)!.textContent).toBe("Area");
      expect(part(root, "plot")!.getAttribute("aria-label")).toBe(
        "Scatter chart of Price and Rent, Area 40 to Area 90.",
      );
      const cells = [...root.querySelectorAll("tr")].map((row) =>
        [...row.children].map((cell) => cell.textContent),
      );
      expect(cells).toEqual([
        ["Area", "Price", "Rent", "Offers"],
        ["40", "100", "", "16"],
        ["60", "", "", "9"],
        ["70", "280", "260", "0"],
        ["90", "300", "", "4"],
        ["", "50", "", "1"],
      ]);
    });

    test("reads a scatter chart with the arrow keys", async () => {
      const root = await mountScatter();
      part(root, "plot")!.focus();
      await userEvent.keyboard("{ArrowRight}");
      await settle();
      expect(part(root, "status")!.textContent).toBe("Area 40: Price 100, Offers 16");
      expect(part(root, "tooltip")!.textContent).toBe("Area 40Price100RentOffers16");
      expect(root.querySelectorAll(".culmen-chart__bubble[data-active]")).toHaveLength(1);
      await userEvent.keyboard("{End}");
      await settle();
      expect(part(root, "status")!.textContent).toBe("Area 90: Price 300, Offers 4");
    });

    test("presses the nearest point of a scatter chart, and never a size", async () => {
      const onPointPress = vi.fn();
      const root = await mountScatter({ onPointPress });
      const rent = root.querySelector('[data-series="2"] .culmen-chart__bubble')!;
      await userEvent.click(rent);
      const point = { index: 4, row: homes.data[4], series: "rent" };
      expect(onPointPress.mock.lastCall![0]).toEqual(point);
      expect(rent.hasAttribute("data-active")).toBe(true);
      part(root, "plot")!.focus();
      await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}{ArrowDown}{ArrowDown}{Enter}");
      await settle();
      expect(part(root, "status")!.textContent).toBe("Area 70: Rent 260, Offers 0");
      expect(onPointPress).toHaveBeenCalledTimes(2);
      expect(onPointPress.mock.lastCall![0]).toEqual(point);
      expect(root.querySelectorAll(".culmen-chart__press")).toHaveLength(5);
    });

    const cash = {
      kind: "waterfall",
      data: [
        { step: "Opening", amount: 100, sum: true },
        { step: "Sales", amount: 50 },
        { step: "Costs", amount: -80 },
        { step: "Closing", sum: true },
      ],
      x: "step",
      xLabel: "Step",
      series: [{ key: "amount", label: "Cash" }],
      total: "sum",
    } as const;

    const mountWaterfall = async (overrides: Partial<ChartContract> = {}) => {
      const root = await mount({ ...cash, ...overrides });
      await expect.poll(() => all(root, "bar").length).toBe(4);
      return root;
    };

    test("draws a waterfall chart with signs and a running total, and passes axe", async () => {
      const root = await mountWaterfall();
      await expectNoAxeViolations();
      const bars = all(root, "bar");
      expect(bars.map((bar) => bar.dataset.tone)).toEqual(["total", "up", "down", "total"]);
      const [opening, sales, costs] = bars.map((bar) =>
        (bar as Element as SVGGraphicsElement).getBBox(),
      );
      expect(sales!.y + sales!.height).toBeCloseTo(opening!.y, 0);
      expect(costs!.y).toBeCloseTo(sales!.y, 0);
      expect(all(root, "link")).toHaveLength(3);
      expect(part(root, "plot")!.getAttribute("aria-label")).toBe(
        "Waterfall chart of Cash, Opening to Closing.",
      );
      const cells = [...root.querySelectorAll("tr")].map((row) =>
        [...row.children].map((cell) => cell.textContent),
      );
      expect(cells).toEqual([
        ["Step", "Cash", "Running total"],
        ["Opening", "100", "100"],
        ["Sales", "+50", "150"],
        ["Costs", "−80", "70"],
        ["Closing", "70", "70"],
      ]);
    });

    test("names increases, decreases and totals in the legend, and each looks different without color", async () => {
      const root = await mountWaterfall();
      const names = () => [...part(root, "legend")!.children].map((item) => item.textContent);
      expect(names()).toEqual(["Increase", "Decrease", "Total"]);
      const [, up, down] = all(root, "bar").map((bar) => getComputedStyle(bar));
      expect(up!.fillOpacity).toBe("1");
      expect(Number(down!.fillOpacity)).toBeLessThan(0.5);
      const colors = new Set(all(root, "bar").map((bar) => getComputedStyle(bar).fill));
      expect(colors.size).toBe(3);
    });

    test("reads a waterfall chart with the keys and presses a bar, a total and a value", async () => {
      const onPointPress = vi.fn();
      const root = await mountWaterfall({ onPointPress });
      part(root, "plot")!.focus();
      await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}{ArrowDown}");
      await settle();
      expect(part(root, "status")!.textContent).toBe("Costs: Cash −80, Running total 70");
      expect(part(root, "tooltip")!.textContent).toBe("CostsCash−80Running total70");
      expect(all(root, "bar")[2]!.hasAttribute("data-active")).toBe(true);
      await userEvent.keyboard("{End}{Enter}");
      expect(onPointPress.mock.lastCall![0]).toEqual({
        index: 3,
        row: cash.data[3],
        series: "amount",
      });
      await userEvent.click(all(root, "bar")[1]!);
      expect(onPointPress.mock.lastCall![0]).toMatchObject({ index: 1 });
      expect(root.querySelectorAll(".culmen-chart__press")).toHaveLength(4);
    });

    test("presses the point under the pointer", async () => {
      const onPointPress = vi.fn();
      const root = await mount({ onPointPress });
      await expectNoAxeViolations();
      await userEvent.click(all(root, "bar")[4]!);
      const [point, details] = onPointPress.mock.lastCall!;
      expect(point).toEqual({ index: 1, row: chartFixture.data[1], series: "mobile" });
      expect(details).toMatchObject({ reason: "point-press", source: "mouse" });
    });

    test("chooses a point with the arrow keys, presses it with Enter and announces it", async () => {
      const onPointPress = vi.fn();
      const root = await mount({ onPointPress });
      part(root, "plot")!.focus();
      await userEvent.keyboard("{Enter}");
      expect(onPointPress).not.toHaveBeenCalled();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowDown}");
      await settle();
      expect(part(root, "status")!.textContent).toBe("February: Mobile 200");
      await userEvent.keyboard("{Enter}");
      const [point, details] = onPointPress.mock.lastCall!;
      expect(point).toEqual({ index: 1, row: chartFixture.data[1], series: "mobile" });
      expect(details.source).toBe("keyboard");
    });

    test("presses a slice, and a value in the data table", async () => {
      const onPointPress = vi.fn();
      const root = await mount({ kind: "donut", onPointPress });
      const slice = all(root, "slice")[1]!;
      const { width, height } = slice.getBoundingClientRect();
      await userEvent.click(slice, { position: { x: width / 2, y: height - 8 } });
      expect(onPointPress.mock.lastCall![0]).toMatchObject({ index: 1, series: "desktop" });
      await userEvent.unhover(slice);
      all(root, "slice")[0]!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(onPointPress.mock.lastCall![0]).toMatchObject({ index: 0, series: "desktop" });
      await userEvent.click(part(root, "data-toggle")!);
      await userEvent.click(root.querySelector("[aria-label='March: Desktop 237']")!);
      expect(onPointPress.mock.lastCall![0]).toMatchObject({ index: 2, series: "desktop" });
    });

    test("shows the nearest category under the pointer", async () => {
      const root = await mount({ kind: "line" });
      const plot = part(root, "plot")!;
      const { width, height } = plot.getBoundingClientRect();
      await userEvent.hover(plot, { position: { x: width - 60, y: height / 2 } });
      await settle();
      expect(part(root, "tooltip")!.textContent).toContain("March");
      expect(part(root, "cursor")).not.toBeNull();
    });
  });

  describe("Chart layout", () => {
    test("colors each series from its chart token", async () => {
      const root = await mount();
      const [first, second] = [1, 2].map(
        (slot) => getComputedStyle(root.querySelector(`[data-series="${slot}"] path`)!).fill,
      );
      const probe = document.createElement("span");
      probe.style.color = "var(--culmen-color-chart-1)";
      root.append(probe);
      expect(first).toBe(getComputedStyle(probe).color);
      expect(second).not.toBe(first);
    });

    test("keeps the plot at --culmen-chart-height", async () => {
      const plot = part(await mount(), "plot")!;
      expect(plot.getBoundingClientRect().height).toBe(256);
    });

    test.runIf(scripted)("forwards an id and data attributes to the root", async () => {
      const root = await mount({ id: "app-part", "data-testid": "part" });
      expect([root.id, root.dataset["testid"]]).toEqual(["app-part", "part"]);
    });

    test("forwards class to the root", async () => {
      const root = await mount({ class: "app-traffic" });
      expect(root.classList.contains("culmen-chart")).toBe(true);
      expect(root.classList.contains("app-traffic")).toBe(true);
    });
  });

  describe("Chart in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps series colors and outlines each bar",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = await mount();
          const bar = getComputedStyle(all(root, "bar")[0]!);
          const probe = document.createElement("span");
          probe.style.color = "CanvasText";
          document.body.append(probe);
          expect(bar.stroke).toBe(getComputedStyle(probe).color);
          expect(bar.fill).not.toBe(getComputedStyle(probe).color);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
