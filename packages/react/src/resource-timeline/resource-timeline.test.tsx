import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/resource-timeline.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import {
  describeResourceTimeline,
  resourceTimelineFixture,
} from "@culmen/conformance/resource-timeline";
import type { ScheduledEvent } from "@culmen/core/engines/time";
import { jsxDEV } from "react/jsx-dev-runtime";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ResourceTimeline } from "./resource-timeline.tsx";
import type { ResourceTimelineProps, ScheduleResource } from "./types.ts";

vi.mock("react/jsx-dev-runtime", { spy: true });

describeResourceTimeline(({ class: className, ...props }, container) =>
  mount(
    <ResourceTimeline {...resourceTimelineFixture} {...props} className={className} />,
    container,
  ),
);

const { defaultEvents, resources: team } = resourceTimelineFixture;

interface Given {
  events: readonly ScheduledEvent[];
  resources: readonly { id: string; label: string }[];
}

const note = () => document.querySelector<HTMLInputElement>('[aria-label="Note"]');

const dialog = () => document.querySelector('[role="dialog"]');

const show = (props: Partial<ResourceTimelineProps<ScheduledEvent, ScheduleResource>> = {}) => {
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  let given: Given = { events: defaultEvents, resources: team };
  const { dispose, set } = mountWith(
    given,
    (current) => (
      <ResourceTimeline {...resourceTimelineFixture} {...current} {...props}>
        {() => <input aria-label="Note" />}
      </ResourceTimeline>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const change = (next: Partial<Given>) => {
    given = { ...given, ...next };
    set(given);
  };
  const event = (id: string) => host.querySelector<HTMLElement>(`[data-span-id="${id}"]`);
  return {
    host,
    event,
    setEvents: (events: Given["events"]) => change({ events }),
    setResources: (resources: Given["resources"]) => change({ resources }),
  };
};

test("text typed in an open booking stays while its times change", async () => {
  const { event, setEvents } = show();
  await userEvent.click(event("desk")!);
  await expect.poll(note).not.toBeNull();
  await userEvent.fill(note()!, "Bring keys");
  setEvents(defaultEvents.map((entry) => ({ ...entry, title: `${entry.title}!` })));
  expect(note()!.value).toBe("Bring keys");
});

test("every booking and row can go, and bookings of a row that goes lose their owner", async () => {
  const { host, event, setEvents, setResources } = show();
  const names = () =>
    [...host.querySelectorAll(".culmen-resource-timeline__name")].map((name) => name.textContent);
  event("leave")!.focus();
  await userEvent.keyboard(" {ArrowRight}");
  setResources(team.slice(0, 1));
  expect(names()).toEqual(["Not assigned", "Ana"]);
  expect(event("leave")!.getAttribute("aria-label")).toContain("Not assigned");
  setEvents([]);
  setResources([]);
  expect(names()).toEqual([]);
  expect(host.querySelector("[data-span-id]")).toBeNull();
});

test("a change to one booking leaves the others alone", async () => {
  const { event, setEvents } = show();
  const watcher = vi.fn<MutationCallback>();
  const observer = new MutationObserver(watcher);
  observer.observe(event("early")!.parentElement!, {
    attributes: true,
    childList: true,
    subtree: true,
  });
  onTestFinished(() => observer.disconnect());
  setEvents(
    defaultEvents.map((entry) =>
      entry.id === "leave" ? { ...entry, end: "2027-03-27" } : { ...entry },
    ),
  );
  await Promise.resolve();
  expect(event("leave")!.getAttribute("aria-label")).toContain("Mar 27");
  expect(watcher).not.toHaveBeenCalled();
});

test("a move stops when the rows change under it", async () => {
  const { event, setResources } = show();
  event("early")!.focus();
  await userEvent.keyboard(" {ArrowDown}");
  setResources([team[0]!, team[2]!, team[1]!]);
  await expect.poll(() => event("early")!.hasAttribute("data-moving")).toBe(false);
  expect(event("early")!.getAttribute("aria-label")).toContain("Ana");
});

test("the form does not save a resource that is gone", async () => {
  const { event, setResources } = show();
  await userEvent.click(event("leave")!);
  await expect.poll(dialog).not.toBeNull();
  const select = dialog()!.querySelector("select")!;
  await userEvent.selectOptions(select, "Chi");
  setResources(team.slice(0, 1));
  expect(select.selectedOptions[0]!.textContent).toBe("Not assigned");
  await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
  await expect.poll(dialog).toBeNull();
  expect(event("leave")!.getAttribute("aria-label")).toContain("Not assigned");
});

const drawn = () => {
  const calls = vi
    .mocked(jsxDEV)
    .mock.calls.map(([, props]) => props as { className?: string; children?: unknown });
  vi.mocked(jsxDEV).mockClear();
  const names = calls.flatMap(({ className }) => className?.replace(/^culmen-[a-z-]+__/, "") ?? []);
  return {
    parts: [...new Set(names)].toSorted(),
    titles: calls
      .filter(({ className }) => className === "culmen-scheduler__title")
      .map(({ children }) => children),
  };
};

const eventParts = ["edge", "event", "events", "item", "title"];

const press = (target: HTMLElement, x: number, y: number, type: string) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerId: 1,
      isPrimary: true,
      button: 0,
      buttons: 1,
      clientX: x,
      clientY: y,
      bubbles: true,
    }),
  );

test("a move draws only the moved booking, with the pointer and with the keys", async () => {
  const named = vi.fn<(id: string) => void>();
  const resourceContent = ({ id, label }: ScheduleResource) => {
    named(id);
    return label;
  };
  const { host, event, setEvents } = show({
    resourceContent,
    onEventsChange: (events) =>
      queueMicrotask(() => setEvents(events.map((entry) => ({ ...entry })))),
  });
  const label = () => event("leave")!.getAttribute("aria-label");
  named.mockClear();
  event("leave")!.focus();
  await userEvent.keyboard(" ");
  drawn();
  await userEvent.keyboard("{ArrowRight}");
  expect(drawn()).toEqual({ parts: eventParts, titles: ["Leave"] });
  await userEvent.keyboard("{ArrowDown}");
  expect(drawn()).toEqual({ parts: eventParts, titles: ["Leave"] });
  await userEvent.keyboard(" ");
  await expect.poll(label).toContain("Chi");
  expect(drawn().titles).toEqual([]);
  const { x, y } = event("leave")!.getBoundingClientRect();
  const day = host.querySelector(".culmen-resource-timeline__track")!.clientWidth / 7;
  press(event("leave")!, x + 5, y + 5, "pointerdown");
  press(event("leave")!, x + 15, y + 5, "pointermove");
  press(event("leave")!, x + 5 - day, y + 5, "pointermove");
  await expect.poll(label).toContain("Wed, Mar 24");
  expect(drawn()).toEqual({ parts: eventParts, titles: ["Leave"] });
  expect(named).not.toHaveBeenCalled();
});

test("drawing on empty time draws only the preview", async () => {
  const { host } = show({ onSlotSelect: vi.fn<() => void>() });
  const track = host.querySelectorAll<HTMLElement>(".culmen-resource-timeline__track")[3]!;
  const { x, y } = track.getBoundingClientRect();
  drawn();
  for (const [type, by] of [
    ["pointerdown", 0],
    ["pointermove", 10],
    ["pointermove", 20],
  ] as const)
    press(track, x + 5 + by, y + 5, type);
  await expect.poll(() => host.querySelector(".culmen-resource-timeline__drawn")).not.toBeNull();
  expect(drawn()).toEqual({ parts: ["drawn"], titles: [] });
});
