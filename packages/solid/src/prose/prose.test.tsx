import "@culmen/css/prose.css";
import { describeProse } from "@culmen/conformance/prose";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Prose } from "./prose.tsx";

describeProse((props, container) => {
  const dispose = render(() => <Prose {...props} />, container);
  flush();
  return dispose;
});
