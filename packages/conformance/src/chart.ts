import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/chart";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import { chartPicture } from "@culmen/core/picture";
import type { ChartRange, ChartRow, ChartSeries, ChartTarget } from "@culmen/core/chart";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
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
  locale?: string;
  messages?: Record<string, string>;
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
  zoomable?: boolean;
  range?: ChartRange | null;
  defaultRange?: ChartRange | null;
  onRangeChange?: (range: ChartRange | null, details: ChangeDetails) => void;
  savable?: boolean;
  fileName?: string;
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

const shownDays = (root: HTMLElement) =>
  part(root, "plot")!
    .getAttribute("aria-label")!
    .match(/Day (\d+) to Day (\d+)/)!
    .slice(1)
    .map(Number);

const pressButton = async (root: HTMLElement, name: string) => {
  await userEvent.click(root.querySelector(`button[aria-label="${name}"]`)!, {
    force: true,
  });
  await settle();
};

const pointAt = (root: HTMLElement, fraction: number) => {
  const { left, top, width, height } = part(root, "plot")!.getBoundingClientRect();
  return { clientX: left + 48 + (width - 56) * fraction, clientY: top + height / 2 };
};

const turnWheel = async (root: HTMLElement, fraction: number, init: WheelEventInit) => {
  const event = new WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    ...pointAt(root, fraction),
    ...init,
  });
  part(root, "plot")!.dispatchEvent(event);
  await settle();
  return event;
};

const touch = (root: HTMLElement, type: string, fraction: number, init: PointerEventInit = {}) =>
  part(root, "plot")!.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      isPrimary: true,
      pointerId: 1,
      pointerType: "touch",
      ...pointAt(root, fraction),
      ...init,
    }),
  );

const svgOf = async (root: HTMLElement, options: { mode?: "light" | "dark" } = {}) => {
  const text = await (await chartPicture(root, { format: "svg", ...options })).text();
  const svg = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
  expect(svg.localName).toBe("svg");
  return { text, svg };
};

const pageWithoutAnnouncer = () => {
  const page = document.documentElement.cloneNode(true) as HTMLElement;
  for (const region of page.querySelectorAll("[data-culmen-announcer]")) region.remove();
  return page.outerHTML;
};

const pixelsOf = async (blob: Blob) => {
  const image = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0);
  const corner = [...context.getImageData(2, 2, 1, 1).data];
  return { width: image.width, height: image.height, corner };
};

const surface = (mode: string) => {
  const probe = document.createElement("div");
  probe.className = "culmen";
  probe.dataset["mode"] = mode;
  probe.innerHTML = '<span style="background: var(--culmen-color-bg-surface)"></span>';
  document.body.append(probe);
  const context = new OffscreenCanvas(1, 1).getContext("2d")!;
  context.fillStyle = getComputedStyle(probe.firstElementChild!).backgroundColor;
  context.fillRect(0, 0, 1, 1);
  probe.remove();
  return [...context.getImageData(0, 0, 1, 1).data];
};

const shapes = (element: Element) =>
  [...element.querySelectorAll("path")].map((path) => path.getAttribute("d") !== "");

const choose = (name: string) =>
  userEvent.click(
    [...document.querySelectorAll("[role=menuitem]")].find((item) => item.textContent === name)!,
  );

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

  const tooltipPlaces = async (direction: string) => {
    document.body.dir = direction;
    const root = await mount();
    const places = [];
    for (const key of ["{Home}", "{End}"]) {
      part(root, "plot")!.focus();
      await userEvent.keyboard(key);
      await settle();
      const { left } = part(root, "plot")!.getBoundingClientRect();
      places.push(Math.round(part(root, "tooltip")!.getBoundingClientRect().left - left));
    }
    root.parentElement!.remove();
    return places;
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

    test.runIf(scripted)(
      "writes its summary and its values in the language of the provider",
      async () => {
        const root = await mount({
          locale: "de-DE",
          messages: {
            "chart.bar": "Balken",
            "chart.summaryRange": "{kinds}diagramm f\u00fcr {names}, {from} bis {to}.",
          },
          data: [
            { month: "Januar", desktop: 1_500_000, mobile: 1 },
            { month: "Februar", desktop: 2_500_000, mobile: 1 },
          ],
        });
        expect(part(root, "plot")!.getAttribute("aria-label")).toBe(
          "Balkendiagramm f\u00fcr Desktop und Mobile, Januar bis Februar.",
        );
        expect(root.querySelector("tbody td")!.textContent).toBe("1,5\u00a0Mio.");
      },
    );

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
    test("keeps the tooltip at its mark on a page that reads from the right", async () => {
      try {
        expect(await tooltipPlaces("rtl")).toEqual(await tooltipPlaces("ltr"));
      } finally {
        document.body.removeAttribute("dir");
      }
    });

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

  describe.runIf(scripted)("Chart zoom", () => {
    const days = Array.from({ length: 12 }, (_, index) => ({
      day: `Day ${index + 1}`,
      sold: (index + 1) * 10,
    }));
    const daily = {
      kind: "line",
      data: days,
      x: "day",
      xLabel: "Day",
      series: [{ key: "sold", label: "Sold" }],
      zoomable: true,
    } as const;
    const middle = { from: "Day 4", to: "Day 9" };

    const mountZoom = async (overrides: Partial<ChartContract> = {}) => {
      const root = await mount({ ...daily, ...overrides });
      await expect.poll(() => part(root, "part")).not.toBeNull();
      await settle();
      return root;
    };

    test("zooms with the buttons and gets back in one step", async () => {
      const onRangeChange = vi.fn();
      const root = await mountZoom({ onRangeChange });
      expect(shownDays(root)).toEqual([1, 12]);
      expect(part(root, "window")).toBeNull();
      expect(part(root, "part")!.textContent).toBe("");
      await pressButton(root, "Zoom in");
      expect(shownDays(root)).toEqual([4, 9]);
      expect(part(root, "part")!.textContent!.trim()).toBe("6 of 12 Day 4 to Day 9");
      expect(part(root, "status")!.textContent).toBe("6 of 12, Day 4 to Day 9");
      const [range, details] = onRangeChange.mock.lastCall!;
      expect(range).toEqual(middle);
      expect(details).toMatchObject({ reason: "zoom", source: "mouse" });
      await expectNoAxeViolations();
      await pressButton(root, "Later");
      expect(shownDays(root)).toEqual([7, 12]);
      expect(onRangeChange.mock.lastCall![1].reason).toBe("pan");
      await pressButton(root, "Earlier");
      expect(shownDays(root)).toEqual([4, 9]);
      await pressButton(root, "Reset zoom");
      expect(shownDays(root)).toEqual([1, 12]);
      expect(onRangeChange.mock.lastCall![0]).toBeNull();
      expect(document.activeElement).toBe(part(root, "plot"));
      expect(part(root, "status")!.textContent).toBe("All 12 shown");
    });

    test("stops at two rows, at both ends and at the whole chart, and keeps the focus there", async () => {
      const onRangeChange = vi.fn();
      const root = await mountZoom({ onRangeChange });
      for (let times = 0; times < 6; times += 1) await pressButton(root, "Zoom in");
      const [from, to] = shownDays(root);
      expect(to! - from!).toBe(1);
      const zoomIn = root.querySelector<HTMLElement>('[aria-label="Zoom in"]')!;
      expect(zoomIn.ariaDisabled).toBe("true");
      expect(document.activeElement).toBe(zoomIn);
      const calls = onRangeChange.mock.calls.length;
      await pressButton(root, "Zoom in");
      expect(onRangeChange).toHaveBeenCalledTimes(calls);
      for (let times = 0; times < 12; times += 1) await pressButton(root, "Later");
      expect(shownDays(root)).toEqual([11, 12]);
      for (let times = 0; times < 4; times += 1) await pressButton(root, "Zoom out");
      expect(shownDays(root)).toEqual([1, 12]);
      expect(part(root, "window")).toBeNull();
    });

    test("keeps every row in the data table and fits the scale to the shown rows", async () => {
      const root = await mountZoom({ defaultRange: { from: "Day 1", to: "Day 3" } });
      expect(shownDays(root)).toEqual([1, 3]);
      expect(root.querySelectorAll("tbody tr")).toHaveLength(12);
      const top = [...root.querySelectorAll('[data-axis="y"] text')].at(-1)!;
      expect(top.textContent).toBe("30");
    });

    test("leaves the plain wheel to the page and zooms around the pointer with Control or Command", async () => {
      const root = await mountZoom();
      expect((await turnWheel(root, 0.5, { deltaY: -100 })).defaultPrevented).toBe(false);
      expect((await turnWheel(root, 0.5, { deltaX: 100 })).defaultPrevented).toBe(false);
      expect(shownDays(root)).toEqual([1, 12]);
      const zoomed = await turnWheel(root, 0.99, { deltaY: -100, ctrlKey: true });
      expect(zoomed.defaultPrevented).toBe(true);
      expect(shownDays(root)[1]).toBe(12);
      expect(shownDays(root)[0]).toBeGreaterThan(1);
      const [before] = shownDays(root);
      expect((await turnWheel(root, 0.5, { deltaX: -120 })).defaultPrevented).toBe(true);
      expect(shownDays(root)[0]).toBeLessThan(before!);
      expect((await turnWheel(root, 0.5, { deltaY: 100 })).defaultPrevented).toBe(false);
      for (let times = 0; times < 4; times += 1)
        await turnWheel(root, 0.5, { deltaY: 100, metaKey: true });
      expect(shownDays(root)).toEqual([1, 12]);
    });

    test("adds up the small steps of a trackpad", async () => {
      const root = await mountZoom();
      for (let times = 0; times < 20; times += 1)
        await turnWheel(root, 0.5, { deltaY: -5, ctrlKey: true });
      const [from, to] = shownDays(root);
      expect(to! - from! + 1).toBe(6);
    });

    test("moves with a drag, and a press that barely moves still presses the point", async () => {
      const onPointPress = vi.fn();
      const root = await mountZoom({ defaultRange: middle, onPointPress });
      const plot = part(root, "plot")!;
      const { width, height } = plot.getBoundingClientRect();
      const y = height / 2;
      await userEvent.dragAndDrop(plot, plot, {
        sourcePosition: { x: width / 2, y },
        targetPosition: { x: width / 2 + 2 * (width / 6), y },
      });
      await settle();
      expect(shownDays(root)).toEqual([2, 7]);
      expect(onPointPress).not.toHaveBeenCalled();
      await userEvent.dragAndDrop(plot, plot, {
        sourcePosition: { x: width / 2, y },
        targetPosition: { x: width / 2 + 2, y },
      });
      expect(shownDays(root)).toEqual([2, 7]);
      expect(onPointPress).toHaveBeenCalledOnce();
    });

    test("ends a drag that was released outside the plot", async () => {
      const root = await mountZoom({ defaultRange: middle });
      const plot = part(root, "plot")!;
      const { width, height } = plot.getBoundingClientRect();
      const sourcePosition = { x: width / 6, y: height / 2 };
      await userEvent.dragAndDrop(plot, part(root, "data")!, {
        sourcePosition,
        targetPosition: { x: sourcePosition.x, y: 5 },
      });
      await userEvent.hover(plot, { position: { x: width / 2, y: height / 2 } });
      await settle();
      expect(shownDays(root)).toEqual([4, 9]);
    });

    test("zooms with a pinch and moves with one finger, while the page keeps the other direction", async () => {
      const root = await mountZoom();
      const touchAction = () => getComputedStyle(part(root, "plot")!).touchAction;
      expect(touchAction()).toBe("pan-x pan-y");
      const second = { pointerId: 2, isPrimary: false };
      touch(root, "pointerdown", 0.4);
      touch(root, "pointerdown", 0.6, second);
      touch(root, "pointermove", 0.3);
      touch(root, "pointermove", 0.7, second);
      await settle();
      expect(shownDays(root)).toEqual([4, 9]);
      expect(touchAction()).toBe("pan-y");
      touch(root, "pointerup", 0.7, second);
      touch(root, "pointermove", 0.3 + 1 / 3);
      await settle();
      expect(shownDays(root)).toEqual([2, 7]);
      touch(root, "pointercancel", 0.3);
      touch(root, "pointermove", 0.1);
      await settle();
      expect(shownDays(root)).toEqual([2, 7]);
    });

    test("zooms with the keys around the row a person reads", async () => {
      const root = await mountZoom();
      part(root, "plot")!.focus();
      await userEvent.keyboard("{End}+");
      await settle();
      expect(shownDays(root)).toEqual([7, 12]);
      expect(part(root, "tooltip")!.textContent).toContain("Day 12");
      expect(part(root, "status")!.textContent).toBe("6 of 12, Day 7 to Day 12");
      await userEvent.keyboard("-");
      await settle();
      expect(shownDays(root)).toEqual([1, 12]);
      await userEvent.keyboard("++0");
      await settle();
      expect(shownDays(root)).toEqual([1, 12]);
      expect(part(root, "tooltip")!.textContent).toContain("Day 12");
    });

    test("reads every row with the arrow keys while zoomed, and the window follows", async () => {
      const root = await mountZoom({ defaultRange: { from: "Day 5", to: "Day 7" } });
      part(root, "plot")!.focus();
      const read: string[] = [];
      const step = async (key: string) => {
        await userEvent.keyboard(`{${key}}`);
        await settle();
        read.push(part(root, "status")!.textContent!.split(":")[0]!);
        const [from, to] = shownDays(root);
        expect(to! - from!).toBe(2);
        expect(part(root, "tooltip")!.textContent).toContain(read.at(-1)!);
      };
      await step("Home");
      for (let row = 1; row < 12; row += 1) await step("ArrowRight");
      expect(read).toEqual(days.map(({ day }) => day));
      read.length = 0;
      for (let row = 1; row < 12; row += 1) await step("ArrowLeft");
      expect(read).toEqual(
        days
          .slice(0, -1)
          .map(({ day }) => day)
          .toReversed(),
      );
      await step("End");
      expect(read.at(-1)).toBe("Day 12");
    });

    test("presses the row under the pointer while zoomed", async () => {
      const onPointPress = vi.fn();
      const root = await mountZoom({ kind: "bar", defaultRange: middle, onPointPress });
      await userEvent.click(all(root, "bar")[1]!);
      expect(onPointPress.mock.lastCall![0]).toEqual({ index: 4, row: days[4], series: "sold" });
    });

    test("a range that the app holds does not drift", async () => {
      const onRangeChange = vi.fn();
      const root = await mountZoom({ range: middle, onRangeChange });
      for (let times = 0; times < 5; times += 1)
        await turnWheel(root, 0.5, { deltaY: -50, ctrlKey: true });
      await pressButton(root, "Later");
      await pressButton(root, "Later");
      expect(shownDays(root)).toEqual([4, 9]);
      const asked = onRangeChange.mock.calls.map(([range]) => range);
      expect(asked.length).toBeGreaterThan(2);
      expect(new Set(asked.slice(0, -2).map((range) => JSON.stringify(range))).size).toBe(1);
      expect(asked.at(-1)).toEqual(asked.at(-2));
    });

    test("an app that cancels the change keeps its range", async () => {
      const root = await mountZoom({ onRangeChange: (_, details) => details.cancel() });
      await pressButton(root, "Zoom in");
      expect(shownDays(root)).toEqual([1, 12]);
    });

    test("shows a range without controls, and says that it is a part", async () => {
      const root = await mountZoom({ zoomable: false, range: middle });
      expect(shownDays(root)).toEqual([4, 9]);
      expect(part(root, "part")!.textContent).toContain("6 of 12");
      expect(root.querySelector("button")).toBeNull();
      expect((await turnWheel(root, 0.5, { deltaY: -100, ctrlKey: true })).defaultPrevented).toBe(
        false,
      );
    });

    test("keeps the line that says a part shows readable on a phone", async () => {
      const root = await mountZoom({ savable: true, range: middle });
      await expect.poll(() => root.querySelector(".culmen-chart__saving button")).not.toBeNull();
      root.parentElement!.style.inlineSize = "18rem";
      await expect.poll(() => root.scrollWidth - root.clientWidth).toBeLessThanOrEqual(0);
      const lines = [...part(root, "part")!.children];
      expect(lines.map((line) => line.textContent!.trim())).toEqual(["6 of 12", "Day 4 to Day 9"]);
      for (const line of lines) {
        expect(line.clientWidth).toBeGreaterThan(40);
        expect(line.scrollWidth).toBeLessThanOrEqual(line.clientWidth);
      }
    });

    test("zooms a scatter chart by its numbers", async () => {
      const root = await mountZoom({
        kind: "scatter",
        data: days.map(({ sold }) => ({ day: 1000 - sold, sold })),
        defaultRange: { from: 885, to: 925 },
      });
      await expect.poll(() => all(root, "bubble").length).toBe(4);
      expect(part(root, "part")!.textContent).toContain("4 of 12");
      expect(root.querySelectorAll("tbody tr")).toHaveLength(12);
      await pressButton(root, "Reset zoom");
      expect(all(root, "bubble")).toHaveLength(12);
    });

    test.each(["pie", "radar", "waterfall"] as const)("a %s chart has no zoom", async (kind) => {
      const root = await mount({ kind, zoomable: true, range: middle });
      await settle();
      expect(part(root, "tools")).toBeNull();
      expect(root.querySelectorAll("tbody tr")).toHaveLength(3);
    });
  });

  const openSaving = async (props: Partial<ChartContract> = {}) => {
    const root = await mount({ savable: true, ...props });
    await expect.poll(() => root.querySelector(".culmen-chart__saving button")).not.toBeNull();
    await userEvent.click(root.querySelector(".culmen-chart__saving button")!);
    await expect.poll(() => document.querySelectorAll("[role=menuitem]").length).toBe(2);
    return root;
  };

  describe.runIf(scripted)("Chart picture", () => {
    test.each(["bar", "line", "area", "pie", "donut", "radar", "radial"] as const)(
      "writes a %s chart as an SVG that needs no stylesheet, and leaves the page as it was",
      async (kind) => {
        const root = await mount({ kind });
        const before = pageWithoutAnnouncer();
        const { text, svg } = await svgOf(root);
        expect(pageWithoutAnnouncer()).toBe(before);
        expect(text).not.toMatch(/var\(|oklch\(|class=|NaN|undefined/);
        expect(svg.querySelector("title")!.textContent).toBe(chartFixture.label);
        const words = [...svg.querySelectorAll("text")].map((element) => element.textContent);
        const legend = [...root.querySelectorAll(".culmen-chart__legend-item")];
        expect(words).toEqual([
          chartFixture.label,
          ...[...root.querySelectorAll("svg text")].map((element) => element.textContent),
          ...legend.map((element) => element.textContent),
        ]);
        expect(shapes(svg)).toEqual(shapes(part(root, "svg")!));
      },
    );

    test("leaves out what the pointer marks", async () => {
      const root = await mount({ kind: "line" });
      const plain = await svgOf(root);
      await userEvent.hover(part(root, "plot")!);
      await settle();
      expect(part(root, "cursor")).not.toBeNull();
      expect((await svgOf(root)).text).toBe(plain.text);
    });

    test("writes the target of a chart over a halo", async () => {
      const root = await mount({ targets: [{ label: "Goal", value: 400 }] });
      const goals = [...(await svgOf(root)).svg.querySelectorAll("text")].filter(
        (element) => element.textContent === "Goal 400",
      );
      expect(goals.map((goal) => goal.getAttribute("fill") === "none")).toEqual([true, false]);
    });

    test("says that a picture of a zoomed chart shows a part", async () => {
      const root = await mount({ kind: "line", range: { from: "January", to: "February" } });
      await expect.poll(() => part(root, "part")?.textContent).toContain("2 of 3");
      await settle();
      const { text } = await svgOf(root);
      expect(text).toContain("2 of 3");
      expect(text).toContain("January to February");
      expect(text).not.toContain("March");
    });

    test("leaves out of the picture what XML forbids, and still draws it", async () => {
      const root = await mount({
        data: [{ month: "Jan\u000buary \ud83d", desktop: 186, mobile: 80 }],
        series: [
          { key: "desktop", label: "Desk\u0001top\ude00 \ud83d\ude00" },
          { key: "mobile", label: "Mobile" },
        ],
      });
      const { svg } = await svgOf(root);
      expect(svg.querySelector("parsererror")).toBeNull();
      const words = [...svg.querySelectorAll("text")].map((text) => text.textContent);
      expect(words).toEqual(expect.arrayContaining(["Jan uary  ", "Desk top \ud83d\ude00"]));
      const picture = await chartPicture(root, { format: "png" });
      expect((await pixelsOf(picture)).width).toBeGreaterThan(0);
    });

    test("draws a PNG at its scale with the font of the page, and twice the size at least", async () => {
      const request = vi.spyOn(globalThis, "fetch");
      onTestFinished(() => request.mockRestore());
      const root = await mount();
      const { svg } = await svgOf(root);
      const [width, height] = ["width", "height"].map((name) => Number(svg.getAttribute(name)));
      const picture = await chartPicture(root, { format: "png", scale: 3 });
      expect(picture.type).toBe("image/png");
      expect(await pixelsOf(picture)).toMatchObject({ width: width! * 3, height: height! * 3 });
      expect(request.mock.calls.map(([url]) => String(url)).join()).toContain("mona-sans");
      const usual = await pixelsOf(await chartPicture(root, { format: "png" }));
      expect(usual.width).toBeGreaterThanOrEqual(width! * 2);
    });

    test("still draws a PNG when the font does not load", async () => {
      const request = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
      onTestFinished(() => request.mockRestore());
      const picture = await chartPicture(await mount(), { format: "png" });
      expect((await pixelsOf(picture)).width).toBeGreaterThan(0);
    });

    test("takes the mode of the page, or the one the app asks for", async () => {
      const root = await mount();
      const cornerOf = async (mode?: "light" | "dark") =>
        (await pixelsOf(await chartPicture(root, { format: "png", ...(mode ? { mode } : {}) })))
          .corner;
      document.body.dataset["mode"] = "light";
      expect(surface("dark")).not.toEqual(surface("light"));
      expect(await cornerOf()).toEqual(surface("light"));
      expect(await cornerOf("dark")).toEqual(surface("dark"));
      const asked = await svgOf(root, { mode: "dark" });
      document.body.dataset["mode"] = "dark";
      expect(await cornerOf()).toEqual(surface("dark"));
      expect((await svgOf(root)).text).toBe(asked.text);
      const clear = await chartPicture(root, { format: "png", background: false });
      expect((await pixelsOf(clear)).corner[3]).toBe(0);
    });

    test.each([
      ["Save as PNG", undefined, `${chartFixture.label}.png`],
      ["Save as SVG", "visitors", "visitors.svg"],
    ])("%s saves a file", async (choice, fileName, saved) => {
      const names: string[] = [];
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        names.push(this.download);
      });
      onTestFinished(() => click.mockRestore());
      const root = await openSaving(fileName ? { fileName } : {});
      await expectNoAxeViolations();
      await choose(choice);
      await expect.poll(() => names).toEqual([saved]);
      expect(part(root, "problem")!.textContent).toBe("");
    });

    test("says when a picture could not be saved", async () => {
      const draw = vi
        .spyOn(HTMLCanvasElement.prototype, "toBlob")
        .mockImplementation((callback) => callback(null));
      onTestFinished(() => draw.mockRestore());
      const root = await openSaving();
      await choose("Save as PNG");
      await expect
        .poll(() => part(root, "problem")!.textContent)
        .toBe("The picture could not be saved.");
      await expectNoAxeViolations();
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

    test.runIf(scripted)("keeps its own props off the root", async () => {
      const plain = await mount();
      const names = plain.getAttributeNames();
      const root = await mount({ zoomable: true, savable: true, fileName: "visitors" });
      expect(root.getAttributeNames().filter((name) => !names.includes(name))).toEqual([]);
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
