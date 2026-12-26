import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/scheduler.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { describeScheduler, schedulerFixture } from "@culmen/conformance/scheduler";
import { Activity, StrictMode, useEffect } from "react";
import { flushSync } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Scheduler } from "./scheduler.tsx";
import type { ScheduledEvent, SchedulerProps } from "./types.ts";

describeScheduler(({ class: className, ...props }, container) =>
  mount(<Scheduler {...schedulerFixture} {...props} className={className} />, container),
);

const removed = vi.fn<() => void>();

function Note() {
  useEffect(() => removed, []);
  return <input aria-label="Note" />;
}

const show = (
  initial: readonly ScheduledEvent[],
  onEventsChange?: SchedulerProps<ScheduledEvent>["onEventsChange"],
  onSlotSelect?: SchedulerProps<ScheduledEvent>["onSlotSelect"],
) => {
  removed.mockClear();
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  const { dispose, set } = mountWith(
    initial,
    (events) => (
      <Scheduler
        defaultDate="2027-03-22"
        now="2027-03-22T10:00"
        events={events}
        onEventsChange={onEventsChange}
        onSlotSelect={onSlotSelect}
      >
        {() => <Note />}
      </Scheduler>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const part = (id: string) => host.querySelector<HTMLElement>(`[data-span-id="${id}"]`)!;
  return { host, part, setEvents: set };
};

const drag = (target: HTMLElement, end?: "pointerup") => {
  const { x, y } = target.getBoundingClientRect();
  for (const [type, by] of [
    ["pointerdown", 0],
    ["pointermove", 10],
    ["pointermove", 60],
    ...(end ? ([[end, 60]] as const) : []),
  ] as const)
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: 1,
        clientX: x + 5,
        clientY: y + 3 + by,
        bubbles: true,
      }),
    );
};

const { defaultEvents } = schedulerFixture;

const note = () => document.querySelector<HTMLInputElement>('[aria-label="Note"]');

test("text typed in an open event stays while its events change", async () => {
  const { host, setEvents } = show(defaultEvents);
  await userEvent.click(host.querySelector('[data-span-id="standup"]')!);
  await expect.poll(note).not.toBeNull();
  await userEvent.fill(note()!, "Bring slides");
  setEvents(defaultEvents.map((event) => ({ ...event, end: event.end.replace("09:30", "09:45") })));
  expect(note()!.value).toBe("Bring slides");
  expect(removed).not.toHaveBeenCalled();
});

test("the last event can go while it is open or picked up", async () => {
  const { host, setEvents } = show([defaultEvents[1]!]);
  host.querySelector<HTMLElement>('[data-span-id="standup"]')!.focus();
  await userEvent.keyboard(" {ArrowDown}");
  setEvents([]);
  expect(host.querySelector(".culmen-scheduler__event")).toBeNull();
  setEvents([defaultEvents[1]!]);
  await userEvent.click(host.querySelector('[data-span-id="standup"]')!);
  await expect.poll(() => document.querySelector('[role="dialog"]')).not.toBeNull();
  setEvents([]);
  await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
});

test("moving one event leaves the elements of the others alone", async () => {
  const { host, setEvents } = show(defaultEvents);
  const lunch = host.querySelector('[data-span-id="lunch"]')!;
  const standup = host.querySelector('[data-span-id="standup"]')!;
  const watcher = vi.fn<MutationCallback>();
  const observer = new MutationObserver(watcher);
  observer.observe(lunch.parentElement!, { attributes: true, childList: true, subtree: true });
  onTestFinished(() => observer.disconnect());
  setEvents(
    defaultEvents.map((event) =>
      event.id === "standup"
        ? { ...event, start: "2027-03-24T09:00", end: "2027-03-24T09:30" }
        : { ...event },
    ),
  );
  await Promise.resolve();
  expect(host.querySelector('[data-span-id="standup"]')).toBe(standup);
  expect(standup.getAttribute("aria-label")).toContain("Mar 24");
  expect(watcher).not.toHaveBeenCalled();
});

test("an event can be picked up while the app still saves another", async () => {
  const { part } = show(defaultEvents);
  part("standup").focus();
  await userEvent.keyboard(" {ArrowDown} ");
  await userEvent.keyboard(" ");
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  drag(part("standup"), "pointerup");
  drag(part("lunch"));
  await expect.poll(() => part("lunch").hasAttribute("data-moving")).toBe(true);
});

const eventsDrawn = async (change: () => unknown) =>
  (await componentsDrawn(change)).filter((name) => ["Item", "EventButton", "Head"].includes(name));

test("a move draws only the moved event, with the pointer and with the keys", async () => {
  const { part, setEvents } = show(defaultEvents, (events) =>
    queueMicrotask(() => setEvents(events.map((event) => ({ ...event })))),
  );
  const label = () => part("lunch").getAttribute("aria-label");
  part("lunch").focus();
  await userEvent.keyboard(" ");
  for (const key of ["{ArrowDown}", "{ArrowRight}"])
    expect(await eventsDrawn(() => userEvent.keyboard(key))).toEqual(["Item", "EventButton"]);
  const stored = await eventsDrawn(() => userEvent.keyboard(" "));
  expect(label()).toContain("Mar 24");
  expect(stored).toEqual([]);
  expect(document.activeElement).toBe(part("lunch"));
  const dragged = await eventsDrawn(() => drag(part("lunch")));
  expect(label()).not.toContain("12:15");
  expect(dragged).toEqual(["Item", "EventButton"]);
});

test("drawing on empty time draws only the preview", async () => {
  const { host } = show(defaultEvents, undefined, vi.fn<() => void>());
  const track = host.querySelectorAll<HTMLElement>(
    ".culmen-scheduler__times .culmen-scheduler__track",
  )[4]!;
  expect(await componentsDrawn(() => drag(track))).toEqual(["Drawn"]);
  expect(host.querySelector(".culmen-scheduler__drawn")).not.toBeNull();
});

test("a minute that passes draws only the line of the time", async () => {
  vi.useFakeTimers({ now: Date.parse("2027-03-22T10:00Z"), toFake: ["Date", "setInterval"] });
  onTestFinished(() => void vi.useRealTimers());
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(mount(<Scheduler defaultEvents={defaultEvents} />, host));
  const start = () =>
    host.querySelector<HTMLElement>(".culmen-scheduler__now")!.style.getPropertyValue("--start");
  const before = start();
  const drawn = await componentsDrawn(() => flushSync(() => vi.advanceTimersByTime(60_000)));
  expect(start()).not.toBe(before);
  expect(drawn).toEqual(["Now"]);
});

test("an event that is hidden while it is held goes back", async () => {
  const quiet = new AbortController();
  onTestFinished(() => quiet.abort());
  addEventListener("focusout", (event) => event.stopPropagation(), {
    capture: true,
    signal: quiet.signal,
  });
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    false,
    (isHidden) => (
      <Activity mode={isHidden ? "hidden" : "visible"}>
        <Scheduler {...schedulerFixture} />
      </Activity>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const lunch = () => host.querySelector<HTMLElement>('[data-span-id="lunch"]')!;
  const before = lunch().getAttribute("aria-label");
  lunch().focus();
  await userEvent.keyboard(" {ArrowRight}");
  await expect.poll(() => lunch().getAttribute("aria-label")).not.toBe(before);
  set(true);
  set(false);
  await expect.poll(() => lunch().getAttribute("aria-label")).toBe(before);
});

test("a page made on another day shows the week of the reader without a warning", async () => {
  vi.useFakeTimers({ now: Date.parse("2027-03-08T10:00Z"), toFake: ["Date"] });
  onTestFinished(() => void vi.useRealTimers());
  const host = document.body.appendChild(document.createElement("div"));
  const view = <Scheduler defaultEvents={defaultEvents} />;
  host.innerHTML = renderToString(view);
  vi.setSystemTime(Date.parse("2027-03-22T10:00Z"));
  const recovered = vi.fn<(error: unknown) => void>();
  const root = hydrateRoot(host, view, { onRecoverableError: recovered });
  onTestFinished(() => {
    root.unmount();
    host.remove();
  });
  await expect
    .poll(() => host.querySelector(".culmen-scheduler__period")!.textContent)
    .toBe("March 22 – 28, 2027");
  expect(recovered).not.toHaveBeenCalled();
  expect(host.querySelectorAll(".culmen-scheduler__event")).toHaveLength(4);
});

test("an event opens in strict mode", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(
    mount(
      <StrictMode>
        <Scheduler defaultDate="2027-03-22" defaultEvents={defaultEvents} />
      </StrictMode>,
      host,
    ),
  );
  await userEvent.click(host.querySelector('[data-span-id="offsite"]')!);
  await expect.poll(() => document.querySelector('[role="dialog"]')).not.toBeNull();
});

test("an event goes back when the app takes a move but never stores it", async () => {
  const { part } = show(defaultEvents);
  const label = () => part("lunch").getAttribute("aria-label");
  part("lunch").focus();
  await userEvent.keyboard(" {ArrowRight} ");
  expect(label()).toContain("Mar 24");
  await expect.poll(label, { timeout: 3000 }).toContain("Mar 23");
});

test("the agenda draws only the event that changed", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    defaultEvents,
    (events) => <Scheduler {...schedulerFixture} events={events} view="agenda" />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const part = (id: string) => host.querySelector(`[data-span-id="${id}"]`)!;
  const [standup, lunch] = [part("standup"), part("lunch")];
  const drawn = await componentsDrawn(() =>
    set(
      defaultEvents.map((event) =>
        event.id === "standup" ? { ...event, title: "Daily" } : { ...event },
      ),
    ),
  );
  expect(drawn.filter((name) => name === "AgendaItem")).toHaveLength(1);
  expect(part("standup")).toBe(standup);
  expect(standup.textContent).toBe("9:00 – 9:30 AM Daily");
  expect(part("lunch")).toBe(lunch);
});

const { timeZone: _, ...ownFixture } = schedulerFixture;

const showFixture = (
  props: Partial<SchedulerProps<ScheduledEvent>>,
  fixture: SchedulerProps<ScheduledEvent> = schedulerFixture,
) => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  const dispose = mount(<Scheduler {...fixture} {...props} />, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return (id: string) => host.querySelector<HTMLElement>(`[data-span-id="${id}"]`)!;
};

test("times are on the clock of the browser unless the app names a zone", () => {
  const zone = vi
    .spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
    .mockReturnValue({ timeZone: "Asia/Kolkata" } as Intl.ResolvedDateTimeFormatOptions);
  onTestFinished(() => zone.mockRestore());
  expect(showFixture({}, ownFixture)("lunch").textContent).toContain("5:30");
  expect(showFixture({})("lunch").textContent).toContain("12:00");
});

test("a drop says the times that the app gave the event", async () => {
  const { part, setEvents } = show(defaultEvents, (events) =>
    setEvents(
      events.map((event) =>
        event.id === "standup"
          ? { ...event, start: "2027-03-22T14:00", end: "2027-03-22T14:30" }
          : event,
      ),
    ),
  );
  part("standup").focus();
  await userEvent.keyboard(" {ArrowDown} ");
  await expect
    .poll(() => document.querySelector('[data-ui-sdk-announcer="assertive"]')?.textContent)
    .toContain("2:00 – 2:30 PM");
});

const dialog = () => document.querySelector('[role="dialog"]');

test("the app can show an event in its own way, or close what it added", async () => {
  const part = showFixture({
    onEventPress: (event, details) => {
      if (event.id === "lunch") details.cancel();
    },
    children: (event, { close }) => <button onClick={close}>Leave {event.title}</button>,
  });
  await userEvent.click(part("standup"));
  await expect.poll(dialog).not.toBeNull();
  await userEvent.click(dialog()!.querySelector("button")!);
  await expect.poll(dialog).toBeNull();
  await userEvent.click(part("lunch"));
  expect(dialog()).toBeNull();
});
const repeating: ScheduledEvent[] = [
  { ...defaultEvents[1]!, repeat: "FREQ=WEEKLY" },
  defaultEvents[3]!,
];

test("a change that the app took back stays out of the next one", async () => {
  const onEventsChange = vi.fn<(next: ScheduledEvent[]) => void>((next) => setEvents(next));
  const { host, part, setEvents } = show(repeating, onEventsChange);
  const button = (label: string) =>
    [...host.querySelectorAll("button")].find(({ textContent }) => textContent === label);
  part("standup@2027-03-22T09:00").focus();
  await userEvent.keyboard(" {ArrowDown} ");
  await expect.poll(() => button("All of them")).toBeTruthy();
  await userEvent.click(button("All of them")!);
  await expect.poll(() => part("standup@2027-03-22T09:15")).not.toBeNull();
  setEvents(repeating);
  await expect.poll(() => part("standup@2027-03-22T09:00")).not.toBeNull();
  part("lunch").focus();
  await userEvent.keyboard(" {ArrowDown} ");
  expect(onEventsChange).toHaveBeenCalledTimes(2);
  expect(onEventsChange.mock.calls[1]![0][0]).toBe(repeating[0]);
  expect(part("standup@2027-03-22T09:00")).not.toBeNull();
});
