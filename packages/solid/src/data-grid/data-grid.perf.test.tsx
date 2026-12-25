import "@culmen/css/data-grid.css";
import "@culmen/tokens/theme.css";
import { connectRows, createMemoryRows, type GridColumn } from "@culmen/core/engines/grid";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { DataGrid } from "./data-grid.tsx";

const samples = 100;
const warmUp = 20;

type Row = Record<string, string | number>;

const columns: GridColumn<Row>[] = Array.from({ length: 12 }, (_, at): GridColumn<Row> => {
  const column = { key: `c${at}`, header: `Column ${at + 1}`, width: 8, editable: true };
  if (at === 0) return { ...column, pin: "start" };
  if (at % 4 === 1) return { ...column, type: "number" };
  return at % 4 === 2 ? { ...column, type: "date" } : column;
});

const rows: Row[] = Array.from({ length: 100_000 }, (_, row) => ({
  id: String(row),
  ...Object.fromEntries(
    columns.map(({ key, type }, at) => [
      key,
      type === "number"
        ? (row * 7919 + at) % 100_000
        : type === "date"
          ? `2026-${String(1 + (row % 12)).padStart(2, "0")}-15`
          : `Value ${row} ${at}`,
    ]),
  ),
}));

const percentile = (values: readonly number[], share: number) =>
  values.toSorted((a, b) => a - b)[Math.ceil(share * values.length) - 1]!;

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const report = (name: string, values: readonly number[]) =>
  `${name}: mean ${mean(values).toFixed(1)} ms, p50 ${percentile(values, 0.5).toFixed(1)} ms, p95 ${percentile(values, 0.95).toFixed(1)} ms, max ${Math.max(...values).toFixed(1)} ms`;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

let dispose: (() => void) | undefined;

const mount = async (columnResize = false) => {
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 75rem; block-size: 40rem";
  document.body.append(host);
  const source = createMemoryRows({ rows, getRowId: ({ id }) => String(id) });
  dispose = render(
    () => (
      <DataGrid
        aria-label="Records"
        source={source}
        columns={columns}
        columnResize={columnResize}
      />
    ),
    host,
  );
  await nextFrame();
  return host.querySelector<HTMLElement>(".culmen-data-grid__viewport")!;
};

const scrolling = async (viewport: HTMLElement, distance: number) => {
  const scripts: number[] = [];
  for (let index = 0; index < warmUp + samples; index += 1) {
    viewport.scrollTop += distance;
    const start = performance.now();
    viewport.dispatchEvent(new Event("scroll"));
    flush();
    if (index >= warmUp) scripts.push(performance.now() - start);
    await nextFrame();
  }
  return scripts;
};

describe("DataGrid performance with 100,000 rows and 12 columns", () => {
  beforeAll(() => document.body.classList.add("culmen"));

  afterEach(async () => {
    await commands.throttleCPU(1);
    dispose?.();
    dispose = undefined;
    document.body.replaceChildren();
  });

  afterAll(() => commands.throttleCPU(1));

  test("measures the script time of a scroll frame at 4x CPU against 4 ms", async ({
    annotate,
  }) => {
    const viewport = await mount();
    await commands.throttleCPU(4);
    const slow = await scrolling(viewport, 40);
    const fast = await scrolling(viewport, 700);
    expect(viewport.querySelectorAll('[role="row"]').length).toBeLessThan(40);
    await annotate(
      `${report("40 px a frame", slow)}; ${report("a full screen of new rows a frame", fast)}`,
    );
  });

  test("paints a step of a column resize within 100 ms p95 at 4x CPU", async ({ annotate }) => {
    const viewport = await mount(true);
    const [handle] = viewport.querySelectorAll<HTMLElement>(".culmen-data-grid__resize");
    const point = (type: string, clientX: number) =>
      handle!.dispatchEvent(
        new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 1, clientX }),
      );
    await commands.throttleCPU(4);
    point("pointerdown", 100);
    const steps: number[] = [];
    for (let index = 1; index <= samples; index += 1) {
      const start = performance.now();
      point("pointermove", 100 + index * 4);
      await nextFrame();
      steps.push(performance.now() - start);
    }
    point("pointerup", 100 + samples * 4);
    const summary = report("resize", steps);
    await annotate(summary);
    expect(percentile(steps, 0.95), summary).toBeLessThanOrEqual(100);
  });

  test("paints an edit within 100 ms p95 at 4x CPU", async ({ annotate }) => {
    const viewport = await mount();
    viewport.querySelector<HTMLElement>('[role="gridcell"]')!.focus();
    await userEvent.keyboard("{F2}{Enter}{F2}{Enter}");
    await commands.throttleCPU(4);
    const latencies: number[] = [];
    for (let index = 0; index < 30; index += 1) {
      await userEvent.keyboard(`{ArrowUp}{ArrowDown}edit ${index}`);
      const cell = viewport.querySelector('[role="gridcell"][tabindex="0"]')!;
      const painted = new Promise<number>((resolve) =>
        document.addEventListener(
          "keydown",
          (event) => {
            void nextFrame().then(() => resolve(performance.now() - event.timeStamp));
          },
          { capture: true, once: true },
        ),
      );
      const row = cell.parentElement!.ariaRowIndex;
      await userEvent.keyboard("{Enter}");
      latencies.push(await painted);
      const edited = viewport.querySelector(`[aria-rowindex="${row}"] > [role="gridcell"]`)!;
      expect(edited.textContent).toBe(`edit ${index}`);
    }
    const summary = report("edit", latencies);
    await annotate(summary);
    expect(percentile(latencies, 0.95), summary).toBeLessThanOrEqual(100);
  });

  test("keeps the page free while a worker sorts the rows", async ({ annotate }) => {
    const worker = new Worker(new URL("./data-grid.perf.worker.ts", import.meta.url), {
      type: "module",
    });
    const host = document.createElement("div");
    host.style.cssText = "inline-size: 40rem; block-size: 40rem";
    document.body.append(host);
    dispose = render(
      () => (
        <DataGrid
          aria-label="Records"
          source={connectRows<Row>(worker)}
          columns={[{ key: "name", header: "Name", sortable: true }]}
        />
      ),
      host,
    );
    const first = () => host.querySelector('[role="gridcell"]')?.textContent;
    await expect.poll(first, { timeout: 10_000 }).toBe("Value 0");
    await userEvent.keyboard("{Tab}{ArrowUp}{Enter}");
    await expect.poll(first).toBe("Value 0");
    await commands.throttleCPU(4);
    let longest = 0;
    let last = performance.now();
    const started = last;
    const timer = setInterval(() => {
      longest = Math.max(longest, performance.now() - last);
      last = performance.now();
    });
    await userEvent.keyboard("{Enter}");
    await expect.poll(first, { timeout: 10_000 }).toBe("Value 99999");
    clearInterval(timer);
    worker.terminate();
    await annotate(
      `sorted after ${(performance.now() - started).toFixed(0)} ms, longest block ${longest.toFixed(0)} ms`,
    );
    expect(longest).toBeLessThan(200);
  });
});
