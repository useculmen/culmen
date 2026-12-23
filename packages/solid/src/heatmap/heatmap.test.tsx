import "@culmen/css/heatmap.css";
import { describeHeatmap, heatmapFixture } from "@culmen/conformance/heatmap";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Heatmap } from "./heatmap.tsx";

describeHeatmap((props, container) => {
  const dispose = render(() => <Heatmap {...heatmapFixture} {...props} />, container);
  flush();
  return dispose;
});

test("names the columns and rows, formats the numbers and follows new data in place", () => {
  const [data, setData] = createSignal([{ x: "Jan", y: "North", total: 1200 }]);
  const dispose = render(
    () => (
      <Heatmap
        caption="Sales"
        data={data()}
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
  flush();
  expect([...document.querySelectorAll("th")].map((header) => header.textContent)).toEqual([
    "Month",
    "Region",
    "Jan",
    "North",
  ]);
  const cell = document.querySelector(".culmen-heatmap__cell")!;
  expect(cell.textContent).toBe("$1,200");
  setData([{ x: "Jan", y: "North", total: 3400 }]);
  flush();
  expect(document.querySelector(".culmen-heatmap__cell")).toBe(cell);
  expect(cell.textContent).toBe("$3,400");
  dispose();
});

test("draws no legend without a number", () => {
  const dispose = render(
    () => <Heatmap caption="Sales" data={[]} x="x" y="y" value="total" />,
    document.body,
  );
  flush();
  expect(document.querySelector(".culmen-heatmap__legend")).toBeNull();
  dispose();
});
