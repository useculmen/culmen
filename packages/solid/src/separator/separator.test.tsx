import "@culmen/css/separator.css";
import { describeSeparator } from "@culmen/conformance/separator";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Separator } from "./separator.tsx";

describeSeparator((props, container) => {
  const dispose = render(() => <Separator {...props} />, container);
  flush();
  return dispose;
});
