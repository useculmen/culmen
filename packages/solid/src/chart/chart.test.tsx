import "@culmen/css/chart.css";
import { chartFixture, describeChart } from "@culmen/conformance/chart";
import { render } from "@solidjs/web";
import { flush, omit } from "solid-js";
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
