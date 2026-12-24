import "@culmen/css/heatmap.css";
import { describeHeatmap, heatmapFixture } from "@culmen/conformance/heatmap";
import { heatmapLayout } from "@culmen/core/heatmap";
import { expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Heatmap } from "./heatmap.tsx";

vi.mock("@culmen/core/heatmap", { spy: true });

const row = (y: string, total: number) => ({ x: "Jan", y, total });

describeHeatmap(({ class: className, ...props }, container) =>
  mount(<Heatmap {...heatmapFixture} {...props} className={className} />, container),
);

test("names the columns and rows, formats the numbers and follows new data in place", () => {
  const { dispose, set } = mountWith(
    [{ x: "Jan", y: "North", total: 1200 }],
    (data) => (
      <Heatmap
        caption="Sales"
        data={data}
        x="x"
        y="y"
        value="total"
        xLabel="Month"
        yLabel="Region"
        format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      />
    ),
    document.body,
  );
  expect([...document.querySelectorAll("th")].map((header) => header.textContent)).toEqual([
    "Month",
    "Region",
    "Jan",
    "North",
  ]);
  const cell = document.querySelector(".culmen-heatmap__cell")!;
  expect(cell.textContent).toBe("$1,200");
  set([{ x: "Jan", y: "North", total: 3400 }]);
  expect(document.querySelector(".culmen-heatmap__cell")).toBe(cell);
  expect(cell.textContent).toBe("$3,400");
  dispose();
});

test("draws no legend without a number", () => {
  const dispose = mount(
    <Heatmap caption="Sales" data={[]} x="x" y="y" value="total" />,
    document.body,
  );
  expect(document.querySelector(".culmen-heatmap__legend")).toBeNull();
  dispose();
});

test("neither measures nor formats again for equal data, and formats only a changed row", () => {
  const format = vi.spyOn(Intl.NumberFormat.prototype, "format" as never, "get");
  const { dispose, set } = mountWith(
    [row("North", 1), row("South", 5), row("West", 9)],
    (data) => (
      <Heatmap
        caption="Sales"
        data={data}
        x="x"
        y="y"
        value="total"
        format={{ style: "percent" }}
      />
    ),
    document.body,
  );
  const ends = 2;
  vi.mocked(heatmapLayout).mockClear();
  format.mockClear();
  set([row("North", 1), row("South", 5), row("West", 9)]);
  expect(heatmapLayout).not.toHaveBeenCalled();
  expect(format).toHaveBeenCalledTimes(ends);
  format.mockClear();
  set([row("North", 1), row("South", 6), row("West", 9)]);
  expect(format).toHaveBeenCalledTimes(ends + 1);
  format.mockRestore();
  dispose();
});
