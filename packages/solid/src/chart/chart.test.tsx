import "@culmen/css/chart.css";
import { chartFixture, describeChart } from "@culmen/conformance/chart";
import { settle } from "@culmen/conformance/overlay";
import { loadChartLayout, type ChartRow } from "@culmen/core/chart";
import { render } from "@solidjs/web";
import { createSignal, flush, omit } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { Chart } from "./chart.tsx";

vi.mock("@culmen/core/chart", { spy: true });

const requested = (file: string) =>
  performance.getEntriesByType("resource").some(({ name }) => name.includes(file));

test("a plain bar chart loads neither the zoom nor the menu that saves it", async () => {
  const [zoomable, setZoomable] = createSignal(false);
  onTestFinished(
    render(
      () => (
        <Chart
          aria-label={chartFixture.label}
          data={chartFixture.data}
          x={chartFixture.x}
          series={chartFixture.series}
          zoomable={zoomable()}
        />
      ),
      document.body,
    ),
  );
  flush();
  await settle();
  await settle();
  expect(requested("/chart/chart.tsx")).toBe(true);
  expect(requested("zoom-controls")).toBe(false);
  expect(requested("chart-zoom")).toBe(false);
  expect(requested("save-menu")).toBe(false);
  setZoomable(true);
  await expect.poll(() => requested("zoom-controls")).toBe(true);
});

describeChart((props, container) => {
  const rest = omit(props, "series", "data", "x", "xLabel", "locale", "messages");
  const dispose = render(
    () => (
      <LocaleProvider locale={props.locale ?? "en-US"} messages={props.messages ?? {}}>
        <Chart
          {...rest}
          aria-label={chartFixture.label}
          data={props.data ?? chartFixture.data}
          x={props.x ?? chartFixture.x}
          xLabel={props.xLabel ?? chartFixture.xLabel}
          series={props.series ?? chartFixture.series}
        />
      </LocaleProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

const press = (key: string) => {
  document
    .querySelector(".culmen-chart__plot")!
    .dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  flush();
};

const tooltip = () => document.querySelector(".culmen-chart__tooltip-label")?.textContent;

test("keeps the arrow keys working after the data gets shorter", () => {
  const [count, setCount] = createSignal(3);
  onTestFinished(
    render(
      () => (
        <Chart
          aria-label={chartFixture.label}
          data={chartFixture.data.slice(0, count())}
          x={chartFixture.x}
          series={chartFixture.series}
        />
      ),
      document.body,
    ),
  );
  flush();
  press("End");
  expect(tooltip()).toBe("March");
  setCount(1);
  flush();
  press("ArrowLeft");
  expect(tooltip()).toBe("January");
});

const prices = [
  { price: 10, sold: 900 },
  { price: 20, sold: 500 },
];

const find = (selector: string) => document.querySelector<HTMLElement>(`.culmen-chart ${selector}`);

test.each(["data", "size"] as const)(
  "tries again to load its code when the %s of the chart changes",
  async (changed) => {
    const failed = Promise.reject(new Error("offline"));
    failed.catch(() => {});
    vi.mocked(loadChartLayout).mockReturnValue(failed);
    const [data, setData] = createSignal<readonly ChartRow[]>(prices);
    onTestFinished(
      render(
        () => (
          <Chart
            aria-label="Sales"
            kind="scatter"
            data={data()}
            x="price"
            series={[{ key: "sold", label: "Sold" }]}
          />
        ),
        document.body,
      ),
    );
    flush();
    await expect(failed).rejects.toThrow("offline");
    await settle();
    expect(find(".culmen-chart__bubble")).toBeNull();
    vi.mocked(loadChartLayout).mockReset();
    if (changed === "data") setData([...prices, { price: 30, sold: 100 }]);
    else find(".culmen-chart__plot")!.style.inlineSize = "20rem";
    await expect.poll(() => find(".culmen-chart__bubble")).not.toBeNull();
  },
);
