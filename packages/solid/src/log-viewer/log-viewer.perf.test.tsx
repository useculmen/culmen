import "@culmen/css/log-viewer.css";
import "@culmen/tokens/theme.css";
import { logLines } from "@culmen/conformance/samples/log";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test } from "vitest";
import { commands } from "vitest/browser";
import { LogViewer } from "./log-viewer.tsx";

const samples = 40;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const p95 = (values: readonly number[]) =>
  values.toSorted((a, b) => a - b)[Math.ceil(0.95 * values.length) - 1]!;

const measure = async (step: (index: number) => void) => {
  const times: number[] = [];
  for (let index = 0; index < samples; index += 1) {
    const start = performance.now();
    step(index);
    flush();
    times.push(performance.now() - start);
    await nextFrame();
  }
  return p95(times);
};

let dispose: (() => void) | undefined;

describe("LogViewer performance with 50,000 lines", () => {
  afterEach(async () => {
    await commands.throttleCPU(1);
    dispose?.();
    document.body.replaceChildren();
  });

  test("scrolls 300 px within 50 ms at 4x CPU", async ({ annotate }) => {
    const [lines, setLines] = createSignal(logLines(0, 50_000));
    const [query, setQuery] = createSignal("");
    dispose = render(
      () => (
        <LogViewer
          live
          aria-label="Shop server"
          lines={lines()}
          query={query()}
          onQueryChange={setQuery}
        />
      ),
      document.body,
    );
    await nextFrame();
    const list = document.querySelector<HTMLElement>(".culmen-log-viewer__lines")!;
    await commands.throttleCPU(4);
    const arrive = await measure(() =>
      setLines((shown) => [...shown.slice(20), ...logLines(Number(shown.at(-1)!.id) + 1, 20)]),
    );
    const scroll = await measure(() => {
      list.scrollTop -= 300;
      list.dispatchEvent(new Event("scroll"));
    });
    const start = performance.now();
    setQuery("t");
    flush();
    const firstKey = performance.now() - start;
    await nextFrame();
    const key = await measure((index) => setQuery("timeout job 4".slice(0, 2 + (index % 11))));
    const { nodes } = await commands.countDOM();
    const summary = `scroll 300 px: p95 ${scroll.toFixed(1)} ms; 20 new lines: p95 ${arrive.toFixed(1)} ms; first key of a search: ${firstKey.toFixed(1)} ms, later keys: p95 ${key.toFixed(1)} ms; ${nodes} nodes`;
    await annotate(summary);
    expect(list.querySelectorAll("[aria-posinset]").length).toBeLessThan(50);
    expect(scroll, summary).toBeLessThanOrEqual(50);
  });
});
