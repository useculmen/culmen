import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import { describeIconButton } from "@culmen/conformance/icon-button";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { IconButton } from "./icon-button.tsx";

describeIconButton((props, container) => {
  const dispose = render(() => <IconButton {...props} />, container);
  flush();
  return dispose;
});
