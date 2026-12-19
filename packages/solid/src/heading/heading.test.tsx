import "@culmen/css/heading.css";
import { describeHeading } from "@culmen/conformance/heading";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Heading } from "./heading.tsx";

describeHeading((props, container) => {
  const dispose = render(() => <Heading {...props} />, container);
  flush();
  return dispose;
});
