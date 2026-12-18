import "@culmen/css/toggle.css";
import { describeToggle } from "@culmen/conformance/toggle";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Toggle } from "./toggle.tsx";

describeToggle((props, container) => {
  const dispose = render(() => <Toggle {...props} />, container);
  flush();
  return dispose;
});
