import "@culmen/css/chart.css";
import { chartFixture, describeChart } from "@culmen/conformance/chart";
import { render } from "@solidjs/web";
import { createSignal, flush, omit } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { Chart } from "./chart.tsx";

describeChart((props, container) => {
  const rest = omit(props, "series");
  const dispose = render(
    () => (
      <Chart
        {...rest}
        aria-label={chartFixture.label}
        data={chartFixture.data}
        x={chartFixture.x}
        xLabel={chartFixture.xLabel}
        series={props.series ?? chartFixture.series}
      />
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
