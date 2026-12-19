import "@culmen/css/shimmer.css";
import { describeShimmer } from "@culmen/conformance/shimmer";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Shimmer } from "./shimmer.tsx";

describeShimmer((props, container) => {
  const dispose = render(() => <Shimmer {...props} />, container);
  flush();
  return dispose;
});
