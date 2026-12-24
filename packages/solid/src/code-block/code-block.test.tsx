import "@culmen/css/icon-button.css";
import "@culmen/css/code-block.css";
import { describeCodeBlock } from "@culmen/conformance/code-block";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { CodeBlock } from "./code-block.tsx";

describeCodeBlock(({ children, ...props }, container) => {
  const dispose = render(() => <CodeBlock code={children} {...props} />, container);
  flush();
  return dispose;
});

test("reads Windows line ends as ordinary, also after an open quote", () => {
  const host = document.body.appendChild(document.createElement("main"));
  const code = "echo it's\r\n# done\r\necho \"open\r\n";
  const dispose = render(() => <CodeBlock code={code} language="sh" lineNumbers />, host);
  flush();
  expect(host.querySelector("[data-code]")).toBeNull();
  dispose();
  host.remove();
});
