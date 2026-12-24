"use client";

import "@culmen/css/terminal-output.css";
import { TerminalOutput } from "./index.ts";

export function Example() {
  return (
    <TerminalOutput
      command="pnpm test"
      output={"\u001B[1;32mPASS\u001B[0m src/retry.test.ts\n\nTests  128 passed (128)"}
    />
  );
}
