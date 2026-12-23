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
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { ResourceTimeline } from "./resource-timeline.tsx";

describeResourceTimeline((props, container) => {
  const dispose = render(
    () => <ResourceTimeline {...resourceTimelineFixture} {...props} />,
    container,
  );
  flush();
  return dispose;
});

const { defaultEvents, resources: team } = resourceTimelineFixture;

const note = () => document.querySelector<HTMLInputElement>('[aria-label="Note"]');

const dialog = () => document.querySelector('[role="dialog"]');

const mount = () => {
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  const [events, setEvents] = createSignal<readonly ScheduledEvent[]>(defaultEvents);
  const [resources, setResources] = createSignal<readonly { id: string; label: string }[]>(team);
  const dispose = render(
    () => (
      <ResourceTimeline {...resourceTimelineFixture} resources={resources()} events={events()}>
        {() => <input aria-label="Note" />}
      </ResourceTimeline>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const event = (id: string) => host.querySelector<HTMLElement>(`[data-span-id="${id}"]`);
  return { host, event, setEvents, setResources };
};

test("text typed in an open booking stays while its times change", async () => {
  const { event, setEvents } = mount();
  await userEvent.click(event("desk")!);
  await expect.poll(note).not.toBeNull();
  await userEvent.fill(note()!, "Bring keys");
  setEvents(defaultEvents.map((entry) => ({ ...entry, title: `${entry.title}!` })));
  flush();
  expect(note()!.value).toBe("Bring keys");
});

test("every booking and row can go, and bookings of a row that goes lose their owner", async () => {
  const { host, event, setEvents, setResources } = mount();
  const names = () =>
    [...host.querySelectorAll(".culmen-resource-timeline__name")].map((name) => name.textContent);
  event("leave")!.focus();
  await userEvent.keyboard(" {ArrowRight}");
  setResources(team.slice(0, 1));
  flush();
  expect(names()).toEqual(["Not assigned", "Ana"]);
  expect(event("leave")!.getAttribute("aria-label")).toContain("Not assigned");
  setEvents([]);
  setResources([]);
  flush();
  expect(names()).toEqual([]);
  expect(host.querySelector("[data-span-id]")).toBeNull();
});

test("a change to one booking leaves the others alone", async () => {
  const { event, setEvents } = mount();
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
  flush();
  await Promise.resolve();
  expect(event("leave")!.getAttribute("aria-label")).toContain("Mar 27");
  expect(watcher).not.toHaveBeenCalled();
});

test("a move stops when the rows change under it", async () => {
  const { event, setResources } = mount();
  event("early")!.focus();
  await userEvent.keyboard(" {ArrowDown}");
  setResources([team[0]!, team[2]!, team[1]!]);
  flush();
  await expect.poll(() => event("early")!.hasAttribute("data-moving")).toBe(false);
  expect(event("early")!.getAttribute("aria-label")).toContain("Ana");
});

test("the form does not save a resource that is gone", async () => {
  const { event, setResources } = mount();
  await userEvent.click(event("leave")!);
  await expect.poll(dialog).not.toBeNull();
  const select = dialog()!.querySelector("select")!;
  await userEvent.selectOptions(select, "Chi");
  setResources(team.slice(0, 1));
  flush();
  expect(select.selectedOptions[0]!.textContent).toBe("Not assigned");
  await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
  await expect.poll(dialog).toBeNull();
  expect(event("leave")!.getAttribute("aria-label")).toContain("Not assigned");
});
