import "@culmen/css/chart.css";
import { chartFixture, describeChart } from "@culmen/conformance/chart";
import { settle } from "@culmen/conformance/overlay";
import { chartLayout, describeCategory, loadChartLayout, type ChartRow } from "@culmen/core/chart";
import { StrictMode, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { componentsDrawn } from "../story-support/drawn.ts";
import { LocaleProvider } from "../locale/locale.tsx";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Chart } from "./chart.tsx";

vi.mock("@culmen/core/chart", { spy: true });

const requested = (file: string) =>
  performance.getEntriesByType("resource").some(({ name }) => name.includes(file));

test("a plain bar chart loads neither the zoom nor the menu that saves it", async () => {
  const { dispose: remove, set } = mountWith(
    false,
    (zoomable) => (
      <Chart
        aria-label={chartFixture.label}
        data={chartFixture.data}
        x={chartFixture.x}
        series={chartFixture.series}
        zoomable={zoomable}
      />
    ),
    document.body.appendChild(document.createElement("div")),
  );
  onTestFinished(remove);
  await settle();
  await settle();
  expect(requested("/chart/chart.tsx")).toBe(true);
  expect(requested("zoom-controls")).toBe(false);
  expect(requested("chart-zoom")).toBe(false);
  expect(requested("save-menu")).toBe(false);
  set(true);
  await expect.poll(() => requested("zoom-controls")).toBe(true);
});

describeChart(
  (
    {
      class: className,
      data = chartFixture.data,
      x = chartFixture.x,
      xLabel = chartFixture.xLabel,
      series = chartFixture.series,
      locale = "en-US",
      messages = {},
      ...props
    },
    container,
  ) =>
    mount(
      <LocaleProvider locale={locale} messages={messages}>
        <Chart
          {...props}
          className={className}
          aria-label={chartFixture.label}
          data={data}
          x={x}
          xLabel={xLabel}
          series={series}
        />
      </LocaleProvider>,
      container,
    ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

function show<T>(first: T, view: (given: T) => ReactNode) {
  const changing = mountWith(first, view, document.body);
  dispose = changing.dispose;
  return changing.set;
}

const find = (selector: string) => document.querySelector<HTMLElement>(`.culmen-chart ${selector}`);

const drawnRows = () => new Set(vi.mocked(describeCategory).mock.calls.map(([{ label }]) => label));

const moveTo = async (fraction: number) => {
  const plot = find(".culmen-chart__plot")!;
  const { left, top, width, height } = plot.getBoundingClientRect();
  plot.dispatchEvent(
    new PointerEvent("pointermove", {
      bubbles: true,
      clientX: left + width * fraction,
      clientY: top + height / 2,
    }),
  );
  await settle();
};

const press = (key: string) =>
  flushSync(() =>
    find(".culmen-chart__plot")!.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true }),
    ),
  );

const width = () => Number(find("svg")!.getAttribute("width"));

const chart = (data: readonly ChartRow[]) => (
  <Chart
    aria-label="Visitors"
    data={data.map((row) => ({ ...row }))}
    x="month"
    series={chartFixture.series.map((entry) => ({ ...entry }))}
    format={(value) => String(value)}
    onPointPress={() => {}}
  />
);

const plain = (data: readonly ChartRow[]) => (
  <Chart
    aria-label="Visitors"
    data={data}
    x="month"
    series={chartFixture.series.map((entry) => ({ ...entry }))}
    onPointPress={() => {}}
  />
);

const tooltip = () => find(".culmen-chart__tooltip-label")?.textContent;

test("draws only the active point again when the pointer moves", async () => {
  show(chartFixture.data, chart);
  await moveTo(0.9);
  await expect.poll(tooltip).toBe("March");
  const active = find(".culmen-chart__bar[data-active]")!;
  const changes = new MutationObserver(() => {});
  changes.observe(document.body, { attributes: true, childList: true, subtree: true });
  vi.clearAllMocks();
  expect(await componentsDrawn(() => moveTo(0.91))).toEqual([]);
  expect(changes.takeRecords()).toEqual([]);
  const drawn = await componentsDrawn(() => moveTo(0.2));
  expect(drawn).toEqual(["Plot", "Bars", "Bars"]);
  await expect.poll(tooltip).toBe("January");
  expect(active.dataset["active"]).toBeUndefined();
  expect(active.isConnected).toBe(true);
  expect(chartLayout).not.toHaveBeenCalled();
  expect(describeCategory).not.toHaveBeenCalled();
});

test("neither measures nor draws the table again for equal data", () => {
  const set = show<readonly ChartRow[]>(chartFixture.data, plain);
  vi.clearAllMocks();
  set(chartFixture.data.map((row) => ({ ...row })));
  expect(chartLayout).not.toHaveBeenCalled();
  expect(describeCategory).not.toHaveBeenCalled();
});

test("draws only the row whose value changed, with a new formatter on each render", () => {
  const set = show<readonly ChartRow[]>(chartFixture.data, chart);
  vi.clearAllMocks();
  set(chartFixture.data);
  expect(chartLayout).toHaveBeenCalled();
  expect(drawnRows()).toEqual(new Set());
  const [january, , march] = chartFixture.data;
  set([january, { month: "February", desktop: 300, mobile: 200 }, march]);
  expect(drawnRows()).toEqual(new Set(["February"]));
  expect(find("tbody tr:nth-child(2) td")!.textContent).toBe("300");
});

test("gives the app its newest row and calls its newest callback", () => {
  const [first, second] = [vi.fn(), vi.fn()];
  const set = show<{ data: readonly ChartRow[]; onPointPress: typeof first }>(
    { data: chartFixture.data, onPointPress: first },
    ({ data, onPointPress }) => (
      <Chart
        aria-label="Visitors"
        data={data}
        x="month"
        series={chartFixture.series}
        onPointPress={onPointPress}
      />
    ),
  );
  const data = chartFixture.data.map((row) => ({ ...row }));
  set({ data, onPointPress: second });
  find(".culmen-chart__press")!.click();
  expect(first).not.toHaveBeenCalled();
  expect(second.mock.lastCall![0].row).toBe(data[0]);
});

test("keeps the arrow keys working after the data gets shorter", () => {
  const set = show<readonly ChartRow[]>(chartFixture.data, chart);
  press("End");
  expect(tooltip()).toBe("March");
  set(chartFixture.data.slice(0, 1));
  expect(find(".culmen-chart__tooltip-label")).toBeNull();
  press("ArrowLeft");
  expect(tooltip()).toBe("January");
});

test("follows the size of its container in StrictMode", async () => {
  show(null, () => (
    <StrictMode>
      <div id="frame" style={{ inlineSize: "20rem" }}>
        {chart(chartFixture.data)}
      </div>
    </StrictMode>
  ));
  expect(width()).toBe(320);
  document.getElementById("frame")!.style.inlineSize = "15rem";
  await vi.waitFor(() => expect(width()).toBe(240));
});

const prices = [
  { price: 10, sold: 900 },
  { price: 20, sold: 500 },
];

test.each(["data", "size"] as const)(
  "tries again to load its code when the %s of the chart changes",
  async (changed) => {
    const failed = Promise.reject(new Error("offline"));
    failed.catch(() => {});
    vi.mocked(loadChartLayout).mockReturnValue(failed);
    const set = show<readonly ChartRow[]>(prices, (data) => (
      <Chart
        aria-label="Sales"
        kind="scatter"
        data={data}
        x="price"
        series={[{ key: "sold", label: "Sold" }]}
      />
    ));
    await expect(failed).rejects.toThrow("offline");
    await settle();
    expect(find(".culmen-chart__bubble")).toBeNull();
    vi.mocked(loadChartLayout).mockReset();
    if (changed === "data") set([...prices, { price: 30, sold: 100 }]);
    else find(".culmen-chart__plot")!.style.inlineSize = "20rem";
    await expect.poll(() => find(".culmen-chart__bubble")).not.toBeNull();
  },
);
