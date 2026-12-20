import "@culmen/css/field.css";
import "@culmen/css/time-field.css";
import { describeTimeField } from "@culmen/conformance/time-field";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { TimeField } from "./time-field.tsx";

describeTimeField((props, container) => {
  const dispose = render(() => <TimeField {...props} />, container);
  flush();
  return dispose;
});
