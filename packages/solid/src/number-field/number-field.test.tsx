import "@culmen/css/field.css";
import "@culmen/css/number-field.css";
import { describeNumberField } from "@culmen/conformance/number-field";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { NumberField } from "./number-field.tsx";

describeNumberField((props, container) => {
  const dispose = render(() => <NumberField {...props} />, container);
  flush();
  return dispose;
});
