import "@culmen/css/ai-label.css";
import { describeAiLabel } from "@culmen/conformance/ai-label";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { AiLabel } from "./ai-label.tsx";

describeAiLabel((props, container) => {
  const dispose = render(() => <AiLabel {...props} />, container);
  flush();
  return dispose;
});
