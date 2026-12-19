import "@culmen/css/live-region.css";
import { describeLiveRegion } from "@culmen/conformance/live-region";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { LiveRegion } from "./live-region.tsx";

describeLiveRegion((props, container) => {
  const dispose = render(() => <LiveRegion {...props} />, container);
  flush();
  return dispose;
});
