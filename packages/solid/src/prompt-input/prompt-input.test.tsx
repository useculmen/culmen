import "@culmen/css/prompt-input.css";
import { describePromptInput } from "@culmen/conformance/prompt-input";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { PromptInput } from "./prompt-input.tsx";

describePromptInput((props, container) => {
  const dispose = render(() => <PromptInput {...props} />, container);
  flush();
  return dispose;
});
