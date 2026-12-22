import "@culmen/css/timeline.css";
import { describeTimeline, timelineFixture } from "@culmen/conformance/timeline";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { Timeline, type TimelineEvent } from "./timeline.tsx";

describeTimeline((props, container) => {
  const dispose = render(() => <Timeline events={timelineFixture} {...props} />, container);
  flush();
  return dispose;
});

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  dispose = undefined;
});

test("dates follow the time zone and the locale", () => {
  const host = document.createElement("div");
  dispose = render(
    () => (
      <LocaleProvider locale="de">
        <Timeline
          events={[{ id: "1", time: "2026-08-19T23:30Z", title: "Bezahlt" }]}
          timeZone="Europe/Berlin"
        />
      </LocaleProvider>
    ),
    host,
  );
  flush();
  expect([...host.querySelectorAll("time")].map((time) => time.textContent)).toEqual([
    "Donnerstag, 20. August 2026",
    "01:30",
  ]);
});

test("a new event keeps the elements of the others", () => {
  const host = document.createElement("div");
  const [events, setEvents] = createSignal<readonly TimelineEvent[]>(timelineFixture);
  dispose = render(() => <Timeline events={events()} />, host);
  flush();
  const before = [...host.querySelectorAll("li")];
  setEvents((all) => [{ id: "rated", time: "2026-08-20", title: "Rated" }, ...all]);
  flush();
  const after = [...host.querySelectorAll("li")];
  expect(after).toHaveLength(before.length + 1);
  for (const [index, element] of before.entries()) expect(after[index + 1]).toBe(element);
  expect(after[0]!.querySelector("time")).toBeNull();
});
