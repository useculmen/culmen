import "@culmen/css/sources.css";
import { describeSources } from "@culmen/conformance/sources";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Sources } from "./sources.tsx";

describeSources((props, container) => {
  const dispose = render(() => <Sources {...props} />, container);
  flush();
  return dispose;
});
