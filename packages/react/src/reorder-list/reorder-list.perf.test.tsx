import "@culmen/css/reorder-list.css";
import "@culmen/css/text-field.css";
import "@culmen/tokens/theme.css";
import { useState } from "react";
import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { ReorderList } from "./reorder-list.tsx";
import type { ReorderListItem } from "./types.ts";

const questions = Array.from({ length: 500 }, (_, index) => ({
  id: `${index}`,
  label: `Question ${index}`,
}));

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const percentile = (values: readonly number[], share: number) =>
  values.toSorted((a, b) => a - b)[Math.ceil(share * values.length) - 1]!;

const report = (name: string, values: readonly number[]) =>
  `${name}: p50 ${percentile(values, 0.5).toFixed(1)} ms, p95 ${percentile(values, 0.95).toFixed(1)} ms`;

const drawField = ({ label }: ReorderListItem) => <TextField label={label} />;

function Form() {
  const [items, setItems] = useState<readonly ReorderListItem[]>(questions);
  return (
    <ReorderList items={items} onItemsChange={setItems}>
      {drawField}
    </ReorderList>
  );
}

let dispose: (() => void) | undefined;

const show = () => {
  dispose = mount(<Form />, document.body.appendChild(document.createElement("div")));
};

const hide = () => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
};

afterEach(async () => {
  await commands.throttleCPU(1);
  hide();
});

test("measures a move among 500 rows of fields at 4x CPU", async ({ annotate }) => {
  show();
  await nextFrame();
  const handle = document.querySelector<HTMLElement>('[aria-label="Move Question 250"]')!;
  handle.focus();
  await commands.throttleCPU(4);
  const times: Record<"script" | "frame" | "drag", number[]> = { script: [], frame: [], drag: [] };
  for (let move = 0; move < 40; move++) {
    const start = performance.now();
    handle.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: move % 20 < 10 ? "ArrowDown" : "ArrowUp",
        altKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await Promise.resolve();
    times.script.push(performance.now() - start);
    await nextFrame();
    times.frame.push(performance.now() - start);
  }
  const { x, y } = handle.getBoundingClientRect();
  const point = (type: string, down: number) =>
    handle.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        pointerType: "mouse",
        buttons: 1,
        clientX: x + 5,
        clientY: y + 5 + down,
      }),
    );
  point("pointerdown", 0);
  point("pointermove", 10);
  await nextFrame();
  for (let move = 0; move < 20; move++) {
    const start = performance.now();
    point("pointermove", move % 2 === 0 ? 120 : 10);
    await nextFrame();
    times.drag.push(performance.now() - start);
  }
  point("pointerup", 10);
  await annotate(
    [
      report("a move by key, script", times.script),
      report("to the next frame", times.frame),
      report("a step of a drag", times.drag),
    ].join("; "),
  );
});

const cycle = async () => {
  show();
  await nextFrame();
  document.querySelector<HTMLElement>('[aria-label="Move Question 1"]')!.focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  hide();
  await nextFrame();
};

test("leaves nothing behind after 500 rows go", async () => {
  await cycle();
  await cycle();
  const before = await commands.countDOM();
  for (let times = 0; times < 5; times++) await cycle();
  const added = async () => {
    const after = await commands.countDOM();
    return {
      nodes: Math.max(0, after.nodes - before.nodes - 100),
      listeners: Math.max(0, after.jsEventListeners - before.jsEventListeners - 10),
    };
  };
  await expect.poll(added).toEqual({ nodes: 0, listeners: 0 });
});
