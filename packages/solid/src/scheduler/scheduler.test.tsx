import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/scheduler.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { describeScheduler, schedulerFixture } from "@culmen/conformance/scheduler";
import { render } from "@solidjs/web";
import { createSignal, flush, onCleanup } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Scheduler, type ScheduledEvent, type SchedulerProps } from "./scheduler.tsx";

describeScheduler((props, container) => {
  const dispose = render(() => <Scheduler {...schedulerFixture} {...props} />, container);
  flush();
  return dispose;
});

const mount = (initial: readonly ScheduledEvent[]) => {
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  const [events, setEvents] = createSignal(initial);
  const removed = vi.fn<() => void>();
  const dispose = render(
    () => (
      <Scheduler defaultDate="2027-03-22" now="2027-03-22T10:00" events={events()}>
        {() => {
          onCleanup(removed);
          return <input aria-label="Note" />;
        }}
      </Scheduler>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return { host, setEvents, removed };
};

const { defaultEvents } = schedulerFixture;

const note = () => document.querySelector<HTMLInputElement>('[aria-label="Note"]');

test("text typed in an open event stays while its events change", async () => {
  const { host, setEvents, removed } = mount(defaultEvents);
  await userEvent.click(host.querySelector('[data-span-id="standup"]')!);
  await expect.poll(note).not.toBeNull();
  await userEvent.fill(note()!, "Bring slides");
  setEvents(defaultEvents.map((event) => ({ ...event, end: event.end.replace("09:30", "09:45") })));
  flush();
  expect(note()!.value).toBe("Bring slides");
  expect(removed).not.toHaveBeenCalled();
});

test("the last event can go while it is open or picked up", async () => {
  const { host, setEvents } = mount([defaultEvents[1]!]);
  host.querySelector<HTMLElement>('[data-span-id="standup"]')!.focus();
  await userEvent.keyboard(" {ArrowDown}");
  setEvents([]);
  flush();
  expect(host.querySelector(".culmen-scheduler__event")).toBeNull();
  setEvents([defaultEvents[1]!]);
  flush();
  await userEvent.click(host.querySelector('[data-span-id="standup"]')!);
  await expect.poll(() => document.querySelector('[role="dialog"]')).not.toBeNull();
  setEvents([]);
  flush();
  await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
});

test("moving one event leaves the elements of the others alone", async () => {
  const { host, setEvents } = mount(defaultEvents);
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
  flush();
  await Promise.resolve();
  expect(host.querySelector('[data-span-id="standup"]')).toBe(standup);
  expect(standup.getAttribute("aria-label")).toContain("Mar 24");
  expect(watcher).not.toHaveBeenCalled();
});

test("an event can be picked up while the app still saves another", async () => {
  const { host } = mount(defaultEvents);
  const part = (id: string) => host.querySelector<HTMLElement>(`[data-span-id="${id}"]`)!;
  part("standup").focus();
  await userEvent.keyboard(" {ArrowDown} ");
  await userEvent.keyboard(" ");
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  const drag = (id: string, end: string) => {
    const { x, y } = part(id).getBoundingClientRect();
    for (const [type, by] of [
      ["pointerdown", 0],
      ["pointermove", 10],
      ["pointermove", 60],
      [end, 60],
    ] as const)
      part(id).dispatchEvent(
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
  drag("standup", "pointerup");
  drag("lunch", "none");
  flush();
  expect(part("lunch").hasAttribute("data-moving")).toBe(true);
});

test("the agenda draws only the event that changed", async () => {
  const [events, setEvents] = createSignal<readonly ScheduledEvent[]>(defaultEvents);
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <Scheduler {...schedulerFixture} events={events()} view="agenda" />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const standup = host.querySelector('[data-span-id="standup"]')!;
  const watcher = vi.fn<MutationCallback>();
  const observer = new MutationObserver(watcher);
  observer.observe(host, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  onTestFinished(() => observer.disconnect());
  setEvents(
    defaultEvents.map((event) =>
      event.id === "standup" ? { ...event, title: "Daily" } : { ...event },
    ),
  );
  flush();
  await Promise.resolve();
  expect(standup.textContent).toBe("9:00 – 9:30 AM Daily");
  const changed = watcher.mock.calls.flatMap(([records]) => records);
  expect(changed.length).toBeGreaterThan(0);
  expect(changed.every(({ target }) => standup.contains(target))).toBe(true);
});

const { timeZone: _, ...ownFixture } = schedulerFixture;

const show = (
  props: Partial<SchedulerProps<ScheduledEvent>>,
  fixture: SchedulerProps<ScheduledEvent> = schedulerFixture,
) => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  const dispose = render(() => <Scheduler {...fixture} {...props} />, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const part = (id: string) => host.querySelector<HTMLElement>(`[data-span-id="${id}"]`)!;
  return { host, part };
};

test("times are on the clock of the browser unless the app names a zone", () => {
  const zone = vi
    .spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
    .mockReturnValue({ timeZone: "Asia/Kolkata" } as Intl.ResolvedDateTimeFormatOptions);
  onTestFinished(() => zone.mockRestore());
  expect(show({}, ownFixture).part("lunch").textContent).toContain("5:30");
  expect(show({}).part("lunch").textContent).toContain("12:00");
});

test("a drop says the times that the app gave the event", async () => {
  const [events, setEvents] = createSignal<readonly ScheduledEvent[]>(defaultEvents);
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  const dispose = render(
    () => (
      <Scheduler
        {...schedulerFixture}
        events={events()}
        onEventsChange={(next) =>
          setEvents(
            next.map((event) =>
              event.id === "standup"
                ? { ...event, start: "2027-03-22T14:00", end: "2027-03-22T14:30" }
                : event,
            ),
          )
        }
      />
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  host.querySelector<HTMLElement>('[data-span-id="standup"]')!.focus();
  await userEvent.keyboard(" {ArrowDown} ");
  await expect
    .poll(() => document.querySelector('[data-ui-sdk-announcer="assertive"]')?.textContent)
    .toContain("2:00 – 2:30 PM");
});

const dialog = () => document.querySelector('[role="dialog"]');

test("the app can show an event in its own way, or close what it added", async () => {
  const { part } = show({
    onEventPress: (event, details) => event.id === "lunch" && details.cancel(),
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
  const [events, setEvents] = createSignal<readonly ScheduledEvent[]>(repeating);
  const onEventsChange = vi.fn<(next: ScheduledEvent[]) => void>((next) => {
    setEvents(next);
  });
  const { host, part } = show({
    get events() {
      return events();
    },
    onEventsChange,
  });
  const button = (label: string) =>
    [...host.querySelectorAll("button")].find(({ textContent }) => textContent === label);
  part("standup@2027-03-22T09:00").focus();
  await userEvent.keyboard(" {ArrowDown} ");
  await expect.poll(() => button("All of them")).toBeTruthy();
  await userEvent.click(button("All of them")!);
  await expect.poll(() => part("standup@2027-03-22T09:15")).not.toBeNull();
  setEvents(repeating);
  flush();
  expect(part("standup@2027-03-22T09:00")).not.toBeNull();
  part("lunch").focus();
  await userEvent.keyboard(" {ArrowDown} ");
  expect(onEventsChange).toHaveBeenCalledTimes(2);
  expect(onEventsChange.mock.calls[1]![0][0]).toBe(repeating[0]);
  expect(part("standup@2027-03-22T09:00")).not.toBeNull();
});
