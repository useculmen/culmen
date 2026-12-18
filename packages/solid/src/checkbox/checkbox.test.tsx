import "@culmen/css/checkbox.css";
import { describeCheckbox } from "@culmen/conformance/checkbox";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Checkbox } from "./checkbox.tsx";

describeCheckbox((props, container) => {
  const dispose = render(() => <Checkbox {...props} />, container);
  flush();
  return dispose;
});
