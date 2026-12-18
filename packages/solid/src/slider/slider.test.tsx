import "@culmen/css/field.css";
import "@culmen/css/slider.css";
import { describeSlider } from "@culmen/conformance/slider";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Slider } from "./slider.tsx";

describeSlider((props, container) => {
  const dispose = render(() => <Slider {...props} />, container);
  flush();
  return dispose;
});
