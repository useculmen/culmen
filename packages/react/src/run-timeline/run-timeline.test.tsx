import "@culmen/css/run-timeline.css";
import { describeRunTimeline, runTimelineFixture } from "@culmen/conformance/run-timeline";
import type { RunTimelineRow } from "@culmen/core";
import { flushSync } from "react-dom";
import { afterEach, describe, expect, test, vi } from "vitest";
import { mount as mountView, mountWith } from "../story-support/mount.tsx";
import { RunTimeline } from "./run-timeline.tsx";
import type { RunTimelineProps } from "./types.ts";

describeRunTimeline(({ class: className, ...props }, container) =>
  mountView(
    <RunTimeline
      items={runTimelineFixture}
      end={600_000}
      defaultTime={150_000}
      defaultValue="release"
      {...props}
      className={className}
    />,
    container,
  ),
);

let dispose = () => {};

const row = (title: string) =>
  [...document.querySelectorAll<HTMLElement>(".culmen-run-timeline__row")].find(
    (entry) => entry.querySelector(".culmen-run-timeline__title")!.textContent === title,
  );

const handle = () => document.querySelector<HTMLInputElement>(".culmen-run-timeline__seek");

const mount = (first: RunTimelineProps) => {
  let props = first;
  const changing = mountWith(first, (given) => <RunTimeline {...given} />, document.body);
  dispose = changing.dispose;
  return (next: Partial<RunTimelineProps>) => {
    props = { ...props, ...next };
    changing.set(props);
  };
};

const moveTo = (value: number) => {
  const input = handle()!;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
    input,
    String(value),
  );
  flushSync(() => input.dispatchEvent(new InputEvent("input", { bubbles: true })));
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
  spans: [{ status: "running", start, end }],
  children: [],
});

describe("RunTimeline while runs change", () => {
  afterEach(() => {
    dispose();
    document.body.replaceChildren();
  });

  test("keeps focus and a closed branch while a live run grows", () => {
    const show = mount({ items: runTimelineFixture, end: 300_000 });
    flushSync(() =>
      row("Prepare release 2.4")!
        .querySelector<HTMLElement>(".culmen-run-timeline__indicator")!
        .click(),
    );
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

  test("renders no row again when the moment moves or the app passes equal runs", () => {
    let rendered = 0;
    const counted = (item: RunTimelineRow): RunTimelineRow => {
      const spans = item.spans.map((span) => ({ ...span }));
      const map = spans.map.bind(spans);
      spans.map = ((change: Parameters<typeof map>[0]) => {
        rendered += 1;
        return map(change);
      }) as typeof spans.map;
      return {
        ...item,
        spans,
        ...(item.children ? { children: item.children.map(counted) } : {}),
      };
    };
    const show = mount({ items: runTimelineFixture.map(counted), end: 600_000, time: 0 });
    expect(rendered).toBeGreaterThan(0);
    rendered = 0;
    show({ time: 300_000 });
    show({ items: runTimelineFixture.map(counted) });
    expect(rendered).toBe(0);
    show({ end: 700_000 });
    expect(rendered).toBeGreaterThan(0);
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

  test("tells branches apart whose ids hold commas", () => {
    const show = mount({ items: ["a,b", "a", "b"].map(branch), expanded: ["a,b"] });
    show({ expanded: ["a", "b"] });
    expect(row("in a,b")).toBeUndefined();
    expect(row("in b")).toBeDefined();
  });

  test("keeps the moment when a form around it resets", () => {
    const form = document.createElement("form");
    document.body.append(form);
    dispose = mountView(<RunTimeline items={runTimelineFixture} defaultTime={100} />, form);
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
