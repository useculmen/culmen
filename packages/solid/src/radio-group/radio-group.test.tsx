import "@culmen/css/radio-group.css";
import { describeRadioGroup, radioGroupItems } from "@culmen/conformance/radio-group";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { RadioGroup } from "./radio-group.tsx";

describeRadioGroup((props, container) => {
  const dispose = render(() => <RadioGroup {...props} items={radioGroupItems} />, container);
  flush();
  return dispose;
});
