import "@culmen/css/button.css";
import { describeButton } from "@culmen/conformance/button";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Button } from "./button.tsx";

describeButton((props, container) => {
  const dispose = render(() => <Button {...props} />, container);
  flush();
  return dispose;
});
