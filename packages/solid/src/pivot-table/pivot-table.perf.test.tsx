import "@culmen/css/pivot-table.css";
import "@culmen/tokens/theme.css";
import { startOrders } from "@culmen/conformance/samples/start-ten-million";
import { orderFields, orderLayout } from "@culmen/conformance/samples/ten-million";
import { createMemoryPivot, type PivotField } from "@culmen/core/engines/pivot";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { PivotTable } from "./pivot-table.tsx";

const rows = Array.from({ length: 100_000 }, (_, at) => ({
  id: `Order ${at}`,
  city: `City ${at % 50}`,
  team: `Team ${at % 7}`,
  year: 2020 + (at % 6),
  total: at % 1000,
}));

const fields: PivotField[] = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "team", label: "Team" },
  { key: "year", label: "Year", type: "number", format: String },
  { key: "total", label: "Total", type: "number" },
];

let dispose: (() => void) | undefined;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const watchBlocks = () => {
  let longest = 0;
  let last = performance.now();
  const started = last;
  const timer = setInterval(() => {
    longest = Math.max(longest, performance.now() - last);
    last = performance.now();
  });
  return () => {
    clearInterval(timer);
    return { longest, took: performance.now() - started };
  };
};

const mount = () => {
  document.body.classList.add("culmen");
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  const source = createMemoryPivot({ rows });
  dispose = render(
    () => (
      <PivotTable
        aria-label="Orders"
        source={source}
        fields={fields}
        defaultLayout={{
          rows: ["city", "team"],
          columns: ["year"],
          measures: [{ key: "total", summary: "sum" }],
        }}
      />
    ),
    host,
  );
  return host;
};

afterEach(async () => {
  await commands.throttleCPU(1);
  dispose?.();
  document.body.replaceChildren();
});

test("keeps the page free while it groups 100,000 rows at 4x CPU", async ({ annotate }) => {
  await commands.throttleCPU(4);
  const begun = performance.now();
  const host = mount();
  flush();
  const mounted = performance.now() - begun;
  const stop = watchBlocks();
  const first = () => host.querySelector('[role="gridcell"]')?.textContent;
  await expect.poll(first, { timeout: 20_000 }).toBe("City 0");
  const { longest, took } = stop();
  await annotate(
    `mounted in ${mounted.toFixed(0)} ms, grouped after ${took.toFixed(0)} ms, longest block ${longest.toFixed(0)} ms`,
  );
  expect(longest).toBeLessThan(200);
});

test("closes a group within 100 ms at 4x CPU", async ({ annotate }) => {
  const host = mount();
  const cells = () => host.querySelectorAll('[role="gridcell"][aria-colindex="1"]');
  await expect.poll(() => cells()[1]?.textContent, { timeout: 20_000 }).toBe("Team 0");
  (cells()[0] as HTMLElement).focus();
  await userEvent.keyboard("{Enter}{Enter}");
  await commands.throttleCPU(4);
  const times: number[] = [];
  for (let index = 0; index < 20; index += 1) {
    const painted = new Promise<number>((resolve) =>
      document.addEventListener(
        "keydown",
        (event) => {
          void nextFrame().then(() => resolve(performance.now() - event.timeStamp));
        },
        { capture: true, once: true },
      ),
    );
    await userEvent.keyboard("{Enter}");
    times.push(await painted);
    expect(cells()[1]!.textContent).toBe(index % 2 === 0 ? "City 1" : "Team 0");
  }
  const slowest = times.toSorted((a, b) => a - b)[18]!;
  await annotate(`p95 ${slowest.toFixed(0)} ms`);
  expect(slowest).toBeLessThanOrEqual(100);
});

test("groups ten million rows in a worker without holding up the page", async ({ annotate }) => {
  document.body.classList.add("culmen");
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  const orders = startOrders();
  dispose = render(
    () => (
      <PivotTable
        aria-label="Orders"
        source={orders.pivot}
        fields={orderFields}
        defaultLayout={orderLayout}
      />
    ),
    host,
  );
  const stop = watchBlocks();
  await expect
    .poll(() => host.querySelector('[role="gridcell"]')?.textContent, { timeout: 30_000 })
    .toBe("Central");
  const { longest, took } = stop();
  orders.stop();
  await annotate(
    `made and grouped after ${took.toFixed(0)} ms, longest block ${longest.toFixed(0)} ms`,
  );
  expect(longest).toBeLessThan(200);
}, 60_000);
