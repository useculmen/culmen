import "@culmen/css/tool-call.css";
import { describeToolCall } from "@culmen/conformance/tool-call";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ToolCall } from "./tool-call.tsx";

describeToolCall((props, container) => {
  const dispose = render(() => <ToolCall {...props} />, container);
  flush();
  return dispose;
});
