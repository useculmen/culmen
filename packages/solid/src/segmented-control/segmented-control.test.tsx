import "@culmen/css/segmented-control.css";
import { radioItems } from "@culmen/conformance/radios";
import { describeSegmentedControl } from "@culmen/conformance/segmented-control";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { SegmentedControl } from "./segmented-control.tsx";

describeSegmentedControl((props, container) => {
  const dispose = render(() => <SegmentedControl {...props} items={radioItems} />, container);
  flush();
  return dispose;
});
