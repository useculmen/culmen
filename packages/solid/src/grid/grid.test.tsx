import "@culmen/css/grid.css";
import { describeGrid } from "@culmen/conformance/grid";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Grid } from "./grid.tsx";

describeGrid((props, container) => {
  const dispose = render(() => <Grid {...props} />, container);
  flush();
  return dispose;
});
