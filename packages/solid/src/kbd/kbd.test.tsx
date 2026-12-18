import "@culmen/css/kbd.css";
import { describeKbd } from "@culmen/conformance/kbd";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Kbd } from "./kbd.tsx";

describeKbd((props, container) => {
  const dispose = render(() => <Kbd {...props} />, container);
  flush();
  return dispose;
});
