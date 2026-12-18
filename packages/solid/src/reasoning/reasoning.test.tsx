import "@culmen/css/reasoning.css";
import { describeReasoning } from "@culmen/conformance/reasoning";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Reasoning } from "./reasoning.tsx";

describeReasoning((props, container) => {
  const dispose = render(() => <Reasoning {...props} />, container);
  flush();
  return dispose;
});
