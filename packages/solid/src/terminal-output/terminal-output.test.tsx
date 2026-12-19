import "@culmen/css/terminal-output.css";
import { describeTerminalOutput } from "@culmen/conformance/terminal-output";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { TerminalOutput } from "./terminal-output.tsx";

describeTerminalOutput((props, container) => {
  const dispose = render(
    () => <TerminalOutput {...props} output={props.children ?? ""} />,
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

test("turns terminal color codes into marked spans and names the status itself", () => {
  const escape = String.fromCharCode(27);
  dispose = render(
    () => (
      <TerminalOutput
        status="failed"
        output={`${escape}[1;31mFAIL${escape}[0m upload.test.ts ${escape}[2m(12 ms)${escape}[0m`}
      />
    ),
    document.body,
  );
  flush();
  const code = document.querySelector(".culmen-terminal-output__code")!;
  expect(code.textContent).toBe("FAIL upload.test.ts (12 ms)");
  expect(
    [...code.querySelectorAll("span")].map((span) => [span.textContent, { ...span.dataset }]),
  ).toEqual([
    ["FAIL", { color: "red", bold: "" }],
    ["(12 ms)", { dim: "" }],
  ]);
  expect(document.querySelector(".culmen-terminal-output__status")!.textContent).toBe("Failed");
  expect(document.querySelector(".culmen-terminal-output__command")).toBeNull();
});
