import "@culmen/css/run-timeline.css";
import "@culmen/tokens/theme.css";
import type { RunTimelineRow } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { commands } from "vitest/browser";
import { RunTimeline } from "./run-timeline.tsx";

const samples = 10;
const warmUp = 5;

const calls = (run: number): RunTimelineRow[] =>
  Array.from({ length: 50 }, (_, call) => ({
    id: `${run}-${call}`,
    title: `call ${call}`,
    kind: "tool-call",
    status: "done",
    start: call * 1000,
    spans: [{ status: "working", start: call * 1000, end: call * 1000 + 900 }],
  }));

const items: RunTimelineRow[] = Array.from({ length: 10 }, (_, run) => ({
  id: String(run),
  title: `Run ${run}`,
  status: "working",
  start: 0,
  spans: [{ status: "working", start: 0 }],
  children: calls(run),
}));

const median = (values: readonly number[]) => values.toSorted((a, b) => a - b)[samples / 2]!;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

afterEach(() => commands.throttleCPU(1));

test.for([
  ["closed", 10],
  ["open", 510],
] as const)("moves through ten runs with their tool calls %s", async ([, count], { annotate }) => {
  const host = document.createElement("div");
  document.body.append(host);
  const [time, setTime] = createSignal(0);
  const [rows, setRows] = createSignal<readonly RunTimelineRow[]>(items);
  const [end, setEnd] = createSignal(60_000);
  const dispose = render(
    () => (
      <RunTimeline
        items={rows()}
        time={time()}
        end={end()}
        defaultExpanded={count > 10 ? items.map(({ id }) => id) : []}
      />
    ),
    host,
  );
  flush();
  expect(host.querySelectorAll("[role=row]")).toHaveLength(count);
  await commands.throttleCPU(4);
  const measure = async (change: (index: number) => void) => {
    const taken: number[] = [];
    for (let index = 1; index <= warmUp + samples; index += 1) {
      const start = performance.now();
      change(index);
      flush();
      void host.offsetHeight;
      if (index > warmUp) taken.push(performance.now() - start);
      await nextFrame();
    }
    return median(taken);
  };
  const seek = await measure((index) => setTime(index * 500));
  const grow = await measure((index) => setEnd(60_000 + index * 1000));
  const changeFirst = (change: (made: RunTimelineRow[], index: number) => RunTimelineRow[]) =>
    measure((index) =>
      setRows((all) => {
        const [first, ...others] = structuredClone(all) as RunTimelineRow[];
        return [{ ...first!, children: change([...first!.children!], index) }, ...others];
      }),
    );
  const finish = await changeFirst(([call, ...rest], index) => [
    { ...call!, spans: [{ status: "working", start: 0, end: 900 + index }] },
    ...rest,
  ]);
  const add = await changeFirst((made, index) => [...made, { ...made[0]!, id: `new-${index}` }]);
  await annotate(
    `moment: ${seek.toFixed(1)} ms, longer live run: ${grow.toFixed(1)} ms, one row changed: ${finish.toFixed(1)} ms, one row added: ${add.toFixed(1)} ms`,
  );
  expect(seek).toBeLessThan(8);
  dispose();
});
