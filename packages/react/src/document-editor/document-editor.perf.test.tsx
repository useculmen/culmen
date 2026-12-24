import "@culmen/css/document-editor.css";
import { documentText } from "@culmen/conformance/samples/document";
import { useState } from "react";
import { expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { DocumentEditor, type DocumentChange } from "./index.ts";

const copies = 100;
const presses = 40;

const longDocument = Array.from({ length: copies }, (_, index) =>
  documentText.replace("Launch plan", `Launch plan ${index}`),
).join("\n");

const changes: DocumentChange[] = Array.from({ length: 20 }, (_, index) => ({
  id: `change-${index}`,
  before: `# Launch plan ${index}\n`,
  after: `# Launch plan ${index}, approved\n`,
  by: { kind: "agent", id: "planner" },
}));

const percentile = (values: readonly number[], share: number) =>
  values.toSorted((a, b) => a - b)[Math.ceil(share * values.length) - 1]!;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

test("typing stays quick in a long document with changes open", async ({ annotate }) => {
  const host = document.body.appendChild(document.createElement("div"));
  document.body.classList.add("culmen");
  let last = "";
  const Notes = () => {
    const [text, setText] = useState(longDocument);
    return (
      <DocumentEditor
        aria-label="Plan"
        value={text}
        onValueChange={(next) => {
          last = next;
          setText(next);
        }}
        changes={changes}
        onKeep={() => {}}
        onUndo={() => {}}
      />
    );
  };
  const dispose = mount(<Notes />, host);
  const field = () => host.querySelector<HTMLElement>("[contenteditable]");
  await expect.poll(field, { timeout: 10_000 }).not.toBeNull();
  const paragraph = field()!.querySelectorAll("p")[copies]!;
  field()!.focus();
  getSelection()!.collapse(paragraph.firstChild, 1);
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
    await userEvent.keyboard("a");
    latencies.push(await latency);
  }
  await commands.throttleCPU(1);
  expect(last).toContain("a".repeat(presses));
  dispose();
  host.remove();
  const p95 = percentile(latencies, 0.95);
  await annotate(
    `${Math.round(longDocument.length / 1000)} KB, CPU slowed 4 times: p50 ${percentile(latencies, 0.5).toFixed(0)} ms, p95 ${p95.toFixed(0)} ms`,
  );
  expect(p95).toBeLessThan(200);
});
