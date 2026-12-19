import "@culmen/css/text.css";
import { describeText } from "@culmen/conformance/text";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Text } from "./text.tsx";

describeText((props, container) => {
  const dispose = render(() => <Text {...props} />, container);
  flush();
  return dispose;
});
