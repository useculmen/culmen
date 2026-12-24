import "@culmen/css/message.css";
import "@culmen/css/prompt-editor.css";
import type { PromptOption, PromptValue } from "@culmen/core";
import { useEffect, useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { Message } from "../message/message.tsx";
import { mount as mountIn, mountWith } from "../story-support/mount.tsx";
import { PromptEditor } from "./prompt-editor.tsx";
import type { PromptEditorProps } from "./types.ts";

const samples = 100;
const warmUp = 10;

const longPrompt: PromptValue = Array.from({ length: 20 }, (_, index) => [
  `${"Retry the upload with a longer wait between attempts. ".repeat(10).slice(0, 499)} `,
  { type: "mention", value: `file-${index}`, label: `file-${index}.ts` },
]).flat();

const manyOptions: PromptOption[] = Array.from({ length: 1000 }, (_, index) => ({
  value: `file-${index}`,
  label: `file-${index}.ts`,
  description: `src/file-${index}.ts`,
}));

const pasted = "A line of a long log that someone pasted.\n".repeat(2500).slice(0, 100_000);

const cases = [
  { name: "alone", streaming: false },
  { name: "beside a reply streaming 100 tokens a second", streaming: true },
];

const percentile = (values: readonly number[], share: number) =>
  values.toSorted((a, b) => a - b)[Math.ceil(share * values.length) - 1]!;

const key = (index: number) => (index % 8 === 7 ? " " : "a");

const options = () => document.querySelectorAll("[role=option]").length;

const report = (name: string, values: readonly number[]) =>
  `${name}: p50 ${percentile(values, 0.5).toFixed(1)} ms, p95 ${percentile(values, 0.95).toFixed(1)} ms, max ${Math.max(...values).toFixed(1)} ms`;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const press = (keys: string, painted: () => boolean = () => true) => {
  const latency = new Promise<number>((resolve) => {
    document.addEventListener(
      "keydown",
      (event) => {
        const wait = () =>
          void nextFrame().then(() =>
            painted() ? resolve(performance.now() - event.timeStamp) : wait(),
          );
        wait();
      },
      { capture: true, once: true },
    );
  });
  return userEvent.keyboard(keys).then(() => latency);
};

const watchEvents = () => {
  const keydowns: number[] = [];
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries())
      if (entry.name === "keydown") keydowns.push(entry.duration);
  });
  observer.observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
  return async (keys: number) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    observer.disconnect();
    return [...keydowns, ...Array<number>(Math.max(0, keys - keydowns.length)).fill(0)];
  };
};

let dispose: (() => void) | undefined;

function Reply() {
  const [reply, setReply] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setReply((text) => `${text}token `), 10);
    return () => clearInterval(timer);
  }, []);
  return (
    <Message author="Assistant" streaming>
      {reply}
    </Message>
  );
}

const mount = (props: Partial<PromptEditorProps> = {}, streaming = false) => {
  const host = document.createElement("div");
  host.style.inlineSize = "40rem";
  document.body.append(host);
  dispose = mountIn(
    <>
      {streaming && <Reply />}
      <PromptEditor aria-label="Prompt" {...props} />
    </>,
    host,
  );
  return host.querySelector<HTMLElement>(".culmen-prompt-editor__field")!;
};

const focusEnd = async (field: HTMLElement) => {
  field.focus();
  getSelection()!.selectAllChildren(field);
  getSelection()!.collapseToEnd();
  await nextFrame();
};

const typing = async () => {
  for (let index = 0; index < warmUp; index++) await press(key(index));
  const events = watchEvents();
  const latencies: number[] = [];
  for (let index = 0; index < samples; index++) latencies.push(await press(key(index)));
  return { latencies, events: await events(samples) };
};

describe("PromptEditor performance", () => {
  beforeAll(() => document.body.classList.add("culmen"));

  afterEach(async () => {
    await commands.throttleCPU(1);
    dispose?.();
    dispose = undefined;
    document.body.replaceChildren();
  });

  afterAll(() => commands.throttleCPU(1));

  test.for(cases)(
    "paints a keystroke in 10,000 characters and 20 tokens within 16 ms p50, $name",
    async ({ streaming }, { annotate }) => {
      const field = mount({ defaultValue: longPrompt }, streaming);
      await focusEnd(field);
      const { latencies, events } = await typing();
      const summary = `${report("next frame", latencies)}; ${report("event timing", events)}`;
      await annotate(summary);
      expect(percentile(latencies, 0.5), summary).toBeLessThanOrEqual(16);
      expect(percentile(events, 0.5), summary).toBeLessThanOrEqual(16);
    },
  );

  test.for(cases)(
    "measures a keystroke in 10,000 characters and 20 tokens at 4x CPU against 33 ms p95, $name",
    async ({ streaming }, { annotate }) => {
      const field = mount({ defaultValue: longPrompt }, streaming);
      await focusEnd(field);
      await commands.throttleCPU(4);
      const { latencies, events } = await typing();
      await annotate(`${report("next frame", latencies)}; ${report("event timing", events)}`);
    },
  );

  test.for([
    { check: "paints", rate: 1, as: "text", props: {} },
    { check: "measures", rate: 4, as: "text", props: {} },
    { check: "paints", rate: 4, as: "a file", props: { maxPasteLength: 2000 } },
  ])(
    "$check a paste of 100,000 characters as $as at $rate x CPU against 100 ms p95",
    async ({ check, rate, props }, { annotate }) => {
      const latencies: number[] = [];
      for (let index = 0; index < 12; index++) {
        const field = mount({ ...props, onAttach: () => {} });
        await focusEnd(field);
        await commands.throttleCPU(rate);
        const data = new DataTransfer();
        data.setData("text/plain", pasted);
        const start = performance.now();
        field.dispatchEvent(
          new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
        );
        await nextFrame();
        if (index >= 2) latencies.push(performance.now() - start);
        expect(field.textContent!.length).toBe("maxPasteLength" in props ? 0 : pasted.length);
        await commands.throttleCPU(1);
        dispose!();
        document.body.replaceChildren();
      }
      await annotate(report("paste", latencies));
      if (check === "paints") expect(percentile(latencies, 0.95)).toBeLessThanOrEqual(100);
    },
  );

  test("paints the first options of 1,000 within 50 ms p95, eight at most", async ({
    annotate,
  }) => {
    const field = mount({ mentions: manyOptions });
    await focusEnd(field);
    const latencies: number[] = [];
    for (let index = 0; index < warmUp + 30; index++) {
      const latency = await press("@", () => options() > 0);
      expect(options()).toBeLessThanOrEqual(8);
      if (index >= warmUp) latencies.push(latency);
      await userEvent.keyboard("{Backspace}");
      await nextFrame();
    }
    await annotate(report("options", latencies));
    expect(percentile(latencies, 0.95)).toBeLessThanOrEqual(50);
  });

  test("reads no layout while typing without a completion provider", async () => {
    const field = mount({ defaultValue: longPrompt, mentions: manyOptions });
    await focusEnd(field);
    const reads: string[] = [];
    const spies = [
      [Element.prototype, "getBoundingClientRect"],
      [Element.prototype, "getClientRects"],
      [Range.prototype, "getBoundingClientRect"],
      [Range.prototype, "getClientRects"],
      [window, "getComputedStyle"],
    ] as const;
    const originals = spies.map(([target, name]) => {
      const original = Reflect.get(target, name) as (...args: unknown[]) => unknown;
      Object.defineProperty(target, name, {
        configurable: true,
        value(this: unknown, ...args: unknown[]) {
          reads.push(name);
          return original.apply(this, args);
        },
      });
      return original;
    });
    try {
      for (let index = 0; index < 30; index++) await press(key(index));
    } finally {
      spies.forEach(([target, name], index) =>
        Object.defineProperty(target, name, { configurable: true, value: originals[index] }),
      );
    }
    expect(reads).toEqual([]);
  });

  test("leaves nothing behind after mounting and unmounting 100 times", async () => {
    const listening = new Set<string>();
    const ids = new WeakMap<object, number>();
    let count = 0;
    const id = (value: object) => {
      if (!ids.has(value)) ids.set(value, ++count);
      return ids.get(value);
    };
    const entry = (
      target: EventTarget,
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      settings?: boolean | EventListenerOptions,
    ) =>
      (target === document || target === window) && listener
        ? `${target === document ? "document" : "window"} ${type} ${id(listener)} ${typeof settings === "boolean" ? settings : !!settings?.capture}`
        : undefined;
    const { addEventListener, removeEventListener } = EventTarget.prototype;
    EventTarget.prototype.addEventListener = function (type, listener, settings) {
      const name = entry(this, type, listener, settings);
      if (name && !(typeof settings === "object" && settings.signal?.aborted)) {
        listening.add(name);
        if (typeof settings === "object")
          settings.signal?.addEventListener("abort", () => listening.delete(name), { once: true });
      }
      return addEventListener.call(this, type, listener, settings);
    };
    EventTarget.prototype.removeEventListener = function (type, listener, settings) {
      const name = entry(this, type, listener, settings);
      if (name) listening.delete(name);
      return removeEventListener.call(this, type, listener, settings);
    };
    const props: Partial<PromptEditorProps> = {
      defaultValue: longPrompt.slice(0, 4),
      mentions: manyOptions,
      commands: manyOptions,
      history: [longPrompt],
      suggestions: ["Summarize this thread"],
      onAttach: () => {},
      complete: async () => " and more",
      completionDelay: 0,
    };
    const host = document.body.appendChild(document.createElement("div"));
    const shown = mountWith(
      false,
      (isShown) => isShown && <PromptEditor aria-label="Prompt" {...props} />,
      host,
    );
    dispose = shown.dispose;
    const cycle = async () => {
      shown.set(true);
      await focusEnd(host.querySelector<HTMLElement>(".culmen-prompt-editor__field")!);
      await userEvent.keyboard("a");
      await vi.waitFor(() =>
        expect(document.querySelector(".culmen-prompt-editor__completion")).not.toBeNull(),
      );
      await userEvent.keyboard(" @");
      await vi.waitFor(() => expect(options()).toBeGreaterThan(0));
      shown.set(false);
    };
    try {
      for (let index = 0; index < 10; index++) await cycle();
      const listeners = [...listening];
      const before = await commands.countDOM();
      for (let index = 0; index < 100; index++) await cycle();
      await nextFrame();
      const after = await commands.countDOM();
      expect([...listening]).toEqual(listeners);
      expect(after.jsEventListeners - before.jsEventListeners).toBeLessThan(10);
      expect(after.nodes - before.nodes).toBeLessThan(100);
    } finally {
      EventTarget.prototype.addEventListener = addEventListener;
      EventTarget.prototype.removeEventListener = removeEventListener;
    }
  });
});
