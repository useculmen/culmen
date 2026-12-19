import "@culmen/css/visually-hidden.css";
import { describeVisuallyHidden } from "@culmen/conformance/visually-hidden";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { VisuallyHidden } from "./visually-hidden.tsx";

describeVisuallyHidden((props, container) => {
  const dispose = render(() => <VisuallyHidden {...props} />, container);
  flush();
  return dispose;
});
