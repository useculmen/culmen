import "@culmen/css/stack.css";
import { describeStack } from "@culmen/conformance/stack";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Stack } from "./stack.tsx";

describeStack((props, container) => {
  const dispose = render(() => <Stack {...props} />, container);
  flush();
  return dispose;
});
