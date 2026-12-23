import "@culmen/css/run-timeline.css";
import { describeRunTimeline, runTimelineFixture } from "@culmen/conformance/run-timeline";
import type { RunTimelineRow } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, createStore, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { RunTimeline, type RunTimelineProps } from "./run-timeline.tsx";

describeRunTimeline((props, container) => {
  const stop = render(
    () => (
      <RunTimeline
        items={runTimelineFixture}
        end={600_000}
        defaultTime={150_000}
        defaultValue="release"
        {...props}
      />
    ),
    container,
  );
  flush();
  return stop;
});

let dispose = () => {};

const row = (title: string) =>
  [...document.querySelectorAll<HTMLElement>(".culmen-run-timeline__row")].find(
    (entry) => entry.querySelector(".culmen-run-timeline__title")!.textContent === title,
  );

const handle = () => document.querySelector<HTMLInputElement>(".culmen-run-timeline__seek");

const mount = (first: RunTimelineProps) => {
  const [props, setProps] = createSignal(first);
  dispose = render(() => <RunTimeline {...props()} />, document.body);
  flush();
  return (next: Partial<RunTimelineProps>) => {
    setProps((old) => ({ ...old, ...next }));
    flush();
  };
};

const moveTo = (value: number) => {
  handle()!.value = String(value);
  handle()!.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
};

const lead = runTimelineFixture[0]!;

const branch = (id: string): RunTimelineRow => ({
  ...lead,
  id,
  title: id,
  children: [{ ...lead, id: `in ${id}`, title: `in ${id}`, children: [] }],
});

const worked = (start: number, end: number): RunTimelineRow => ({
  ...lead,
  id: String(start),
  title: String(start),
  start,
  spans: [{ status: "working", start, end }],
  children: [],
});

describe("RunTimeline while runs change", () => {
  afterEach(() => {
    dispose();
    document.body.replaceChildren();
  });

  test("keeps focus and a closed branch while a live run grows", () => {
    const show = mount({ items: runTimelineFixture, end: 300_000 });
    row("Prepare release 2.4")!
      .querySelector<HTMLElement>(".culmen-run-timeline__indicator")!
      .click();
    flush();
    expect(row("Fix the upload test")).toBeUndefined();
    const focused = row("Prepare release 2.4")!;
    focused.focus();
    show({
      end: 600_000,
      items: [{ ...lead, spans: [...lead.spans, { status: "waiting", start: 500_000 }] }],
    });
    expect(row("Prepare release 2.4")).toBe(focused);
    expect(document.activeElement).toBe(focused);
    expect(row("Fix the upload test")).toBeUndefined();
    expect(focused.querySelectorAll(".culmen-run-timeline__span")).toHaveLength(4);
  });

  test("draws nothing again in the rows when only the moment changes", async () => {
    const show = mount({ items: runTimelineFixture, end: 600_000, time: 0 });
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => changes.push(...records));
    observer.observe(document.querySelector("[role=treegrid]")!, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    show({ time: 300_000 });
    await Promise.resolve();
    observer.disconnect();
    expect(changes).toEqual([]);
    expect(handle()!.valueAsNumber).toBe(300_000);
  });

  test("shows its last rows go, and an empty timeline", () => {
    const show = mount({ items: runTimelineFixture, defaultTime: 1000 });
    show({ items: [] });
    expect(document.querySelectorAll("[role=row]")).toHaveLength(0);
    expect(handle()!.valueAsNumber).toBe(1000);
  });

  test("counts the moment from the start of the runs", () => {
    const later = (item: RunTimelineRow): RunTimelineRow => ({
      ...item,
      start: item.start + 5000,
      spans: item.spans.map(({ status, start, end }) => ({
        status,
        start: start + 5000,
        ...(end === undefined ? {} : { end: end + 5000 }),
      })),
      ...(item.children ? { children: item.children.map(later) } : {}),
    });
    const onTimeChange = vi.fn();
    mount({ items: runTimelineFixture.map(later), end: 605_000, defaultTime: 0, onTimeChange });
    expect(handle()!.valueAsNumber).toBe(0);
    moveTo(60_000);
    expect(onTimeChange.mock.calls[0]![0]).toBe(65_000);
    expect(handle()!.getAttribute("aria-valuetext")).toBe("1 minute into the run");
  });

  test("a moment the app controls stays until the app moves it", () => {
    const show = mount({ items: runTimelineFixture, end: 600_000, time: 60_000 });
    moveTo(120_000);
    expect(handle()!.valueAsNumber).toBe(60_000);
    show({ time: 120_000 });
    expect(handle()!.valueAsNumber).toBe(120_000);
  });

  test("has no handle without a moment", () => {
    mount({ items: runTimelineFixture });
    expect(handle()).toBeNull();
    expect(document.querySelector(".culmen-run-timeline__playhead")).toBeNull();
  });

  test("opens the branches of defaultExpanded also when they come later", () => {
    const show = mount({ items: [], defaultExpanded: ["release", "tests"] });
    show({ items: runTimelineFixture });
    expect(row("run_tests")).toBeDefined();
    dispose();
    const showClosed = mount({ items: [], defaultExpanded: [] });
    showClosed({ items: runTimelineFixture });
    expect(row("Fix the upload test")).toBeUndefined();
  });

  test("follows a store that changes in place after it was filled again", () => {
    const start = 0;
    const child = (id: string): RunTimelineRow => ({
      id,
      title: id,
      status: "working",
      start,
      spans: [],
    });
    const tree = (): RunTimelineRow[] => [{ ...child("a"), children: [child("b")] }];
    const [store, setStore] = createStore<{ items: RunTimelineRow[]; open: string[] }>({
      items: tree(),
      open: ["a"],
    });
    dispose = render(
      () => <RunTimeline items={store.items} expanded={store.open} />,
      document.body,
    );
    flush();
    setStore((draft) => {
      draft.items = tree();
      draft.open = ["a"];
    });
    flush();
    setStore((draft) => {
      (draft.items[0]!.children as RunTimelineRow[]).push(child("c"));
      draft.items[0]!.status = "done";
    });
    flush();
    expect(row("c")!.getAttribute("aria-level")).toBe("2");
    expect(row("b")!.getAttribute("aria-setsize")).toBe("2");
    expect(row("a")!.textContent).toContain("Done");
    setStore((draft) => {
      draft.open.pop();
    });
    flush();
    expect(row("c")).toBeUndefined();
  });

  test("tells branches apart whose ids hold commas", () => {
    const show = mount({ items: ["a,b", "a", "b"].map(branch), expanded: ["a,b"] });
    show({ expanded: ["a", "b"] });
    expect(row("in a,b")).toBeUndefined();
    expect(row("in b")).toBeDefined();
  });

  test("keeps the moment when a form around it resets", () => {
    const form = document.createElement("form");
    document.body.append(form);
    dispose = render(() => <RunTimeline items={runTimelineFixture} defaultTime={100} />, form);
    flush();
    moveTo(200);
    form.reset();
    expect(handle()!.valueAsNumber).toBe(200);
  });

  test("draws nothing for a row outside the range, and says that it started earlier", () => {
    mount({ items: [worked(0, 200), worked(400, 400), worked(900, 950)], start: 300, end: 400 });
    const drawn = (title: string) => {
      const bar = row(title)!.querySelector(".culmen-run-timeline__bar")!;
      const [box, span] = [bar, bar.firstElementChild!].map((part) => part.getBoundingClientRect());
      return span!.right > box!.left && span!.left < box!.right - 0.5;
    };
    expect([drawn("0"), drawn("400"), drawn("900")]).toEqual([false, true, false]);
    expect(row("0")!.querySelector("[role=gridcell]")!.getAttribute("aria-label")).toContain(
      "Starts before this timeline",
    );
  });
});
