import "@culmen/css/icon-button.css";
import "@culmen/css/code-block.css";
import { describeCodeBlock } from "@culmen/conformance/code-block";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { CodeBlock } from "./code-block.tsx";

describeCodeBlock(({ children, ...props }, container) => {
  const dispose = render(() => <CodeBlock code={children} {...props} />, container);
  flush();
  return dispose;
});
