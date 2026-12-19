import "@culmen/css/container.css";
import { describeContainer } from "@culmen/conformance/container";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Container } from "./container.tsx";

describeContainer((props, container) => {
  const dispose = render(() => <Container {...props} />, container);
  flush();
  return dispose;
});
