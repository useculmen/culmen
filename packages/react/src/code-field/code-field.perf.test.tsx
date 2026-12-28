import "@culmen/css/code-field.css";
import { query } from "@culmen/conformance/samples/code-field";
import { useState } from "react";
import { expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { CodeField } from "./index.ts";

const presses = 30;

const percentile = (values: readonly number[], share: number) =>
  values.toSorted((a, b) => a - b)[Math.ceil(share * values.length) - 1]!;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

test.for([
  { lines: 1000, most: 200 },
  { lines: 5000, most: undefined },
])("typing stays quick in $lines lines", async ({ lines, most }, { annotate }) => {
  const code = Array.from({ length: lines / 8 }, () => query).join("\n");
  const host = document.body.appendChild(document.createElement("div"));
  document.body.classList.add("culmen");
  const Query = () => {
    const [text, setText] = useState(code);
    return (
      <CodeField
        label="Query"
        language="sql"
        lineNumbers
        completions={["aardvark"]}
        value={text}
        onValueChange={setText}
      />
    );
  };
  const dispose = mount(<Query />, host);
  const area = () => host.querySelector("textarea")!;
  await expect.poll(() => host.querySelectorAll(".culmen-code-field__line").length).toBe(lines);
  area().focus();
  area().setSelectionRange(40, 40);
  await commands.throttleCPU(4);
  const latencies: number[] = [];
  for (let index = 0; index < presses; index += 1) {
    const latency = new Promise<number>((resolve) => {
      document.addEventListener(
        "keydown",
        ({ timeStamp }) => void nextFrame().then(() => resolve(performance.now() - timeStamp)),
        { capture: true, once: true },
      );
    });
    await userEvent.keyboard(index % 10 === 9 ? "{Enter}" : "a");
    latencies.push(await latency);
  }
  await commands.throttleCPU(1);
  expect(area().value).toContain("a".repeat(9));
  dispose();
  host.remove();
  const p95 = percentile(latencies, 0.95);
  await annotate(
    `${lines} lines, CPU slowed 4 times: p50 ${percentile(latencies, 0.5).toFixed(0)} ms, p95 ${p95.toFixed(0)} ms`,
  );
  if (most !== undefined) expect(p95).toBeLessThan(most);
});
