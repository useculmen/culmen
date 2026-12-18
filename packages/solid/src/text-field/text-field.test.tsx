import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import { describeTextField } from "@culmen/conformance/text-field";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { TextField } from "./text-field.tsx";

describeTextField((props, container) => {
  const dispose = render(() => <TextField {...props} />, container);
  flush();
  return dispose;
});
