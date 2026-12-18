import "@culmen/css/range-slider.css";
import { describeRangeSlider } from "@culmen/conformance/range-slider";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { RangeSlider } from "./range-slider.tsx";

describeRangeSlider((props, container) => {
  const dispose = render(() => <RangeSlider {...props} />, container);
  flush();
  return dispose;
});
