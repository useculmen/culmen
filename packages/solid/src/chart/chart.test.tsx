import "@culmen/css/chart.css";
import { chartFixture, describeChart } from "@culmen/conformance/chart";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Chart } from "./chart.tsx";

describeChart((props, container) => {
  const dispose = render(
    () => (
      <Chart
        {...props}
        aria-label={chartFixture.label}
        data={chartFixture.data}
        x={chartFixture.x}
        xLabel={chartFixture.xLabel}
        series={chartFixture.series}
      />
    ),
    container,
  );
  flush();
  return dispose;
});
