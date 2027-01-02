import "@culmen/css/timeline.css";
import { describeTimeline, timelineFixture } from "@culmen/conformance/timeline";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, onTestFinished, test, vi } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Timeline } from "./timeline.tsx";
import type { TimelineEvent } from "./types.ts";

describeTimeline(({ class: className, ...props }, container) =>
  mount(<Timeline events={timelineFixture} {...props} className={className} />, container),
);

const texts = (host: Element) => [...host.querySelectorAll("time")].map((time) => time.textContent);

const showEvents = (first: readonly TimelineEvent[]) => {
  const host = document.createElement("div");
  const { dispose, set } = mountWith(first, (events) => <Timeline events={events} />, host);
  onTestFinished(dispose);
  return { host, set };
};

test("dates follow the time zone and the locale", () => {
  const host = document.createElement("div");
  onTestFinished(
    mount(
      <LocaleProvider locale="de">
        <Timeline
          events={[{ id: "1", time: "2026-08-19T23:30Z", title: "Bezahlt" }]}
          timeZone="Europe/Berlin"
        />
      </LocaleProvider>,
      host,
    ),
  );
  expect(texts(host)).toEqual(["Donnerstag, 20. August 2026", "01:30"]);
});

test("a new event keeps the elements of the others", () => {
  const { host, set } = showEvents(timelineFixture);
  const before = [...host.querySelectorAll("li")];
  set([{ id: "rated", time: "2026-08-20", title: "Rated" }, ...timelineFixture]);
  const after = [...host.querySelectorAll("li")];
  expect(after).toHaveLength(before.length + 1);
  for (const [index, element] of before.entries()) expect(after[index + 1]).toBe(element);
  expect(after[0]!.querySelector("time")).toBeNull();
});

test("a changed event draws its own row and no other", () => {
  const draws: string[] = [];
  const Title = ({ name }: { name: string }) => {
    draws.push(name);
    return name;
  };
  const events = ["one", "two"].map((id) => ({
    id,
    time: "2026-08-20T10:00Z",
    title: <Title name={id} />,
  }));
  const { set } = showEvents(events);
  expect(draws).toEqual(["one", "two"]);
  set(
    events.map((event) =>
      event.id === "two" ? { ...event, description: "Changed" } : { ...event },
    ),
  );
  expect(draws).toEqual(["one", "two"]);
  set([events[0]!, { ...events[1]!, title: <Title name="new" /> }]);
  expect(draws).toEqual(["one", "two", "new"]);
});

test("gives a day that comes back its own heading", () => {
  const report = vi.spyOn(console, "error");
  const { host } = showEvents([
    { id: "1", time: "2026-08-20", title: "First" },
    { id: "2", time: "2026-08-19", title: "Second" },
    { id: "3", time: "2026-08-20", title: "Third" },
  ]);
  const ids = [...host.querySelectorAll("ol")].map((list) => list.getAttribute("aria-labelledby"));
  expect(new Set(ids).size).toBe(3);
  expect(report).not.toHaveBeenCalled();
  report.mockRestore();
});

test("shows the reader's own language after a server render in another one", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const Format = Intl.DateTimeFormat;
  const server = vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function (locale, options) {
    return new Format(locale ?? "de", options);
  } as typeof Format);
  const element = <Timeline events={timelineFixture.slice(0, 1)} />;
  const host = document.createElement("div");
  host.innerHTML = renderToString(element);
  server.mockRestore();
  expect(texts(host)[0]).toBe("Donnerstag, 20. August 2026");
  const report = vi.spyOn(console, "error");
  const recovered = vi.fn();
  const root = await act(async () => hydrateRoot(host, element, { onRecoverableError: recovered }));
  expect(texts(host)[0]).toBe("Thursday, August 20, 2026");
  expect(report).not.toHaveBeenCalled();
  expect(recovered).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  report.mockRestore();
  vi.unstubAllGlobals();
});
