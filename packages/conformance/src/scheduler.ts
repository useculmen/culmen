import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  SchedulerView,
} from "@culmen/core/engines/time";
import spec from "@culmen/core/specs/scheduler";
import axe from "axe-core";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const schedulerFixture = {
  "aria-label": "Team calendar",
  timeZone: "UTC",
  defaultDate: "2027-03-22",
  now: "2027-03-23T10:20",
  defaultEvents: [
    { id: "offsite", title: "Offsite", start: "2027-03-25", end: "2027-03-26" },
    { id: "standup", title: "Standup", start: "2027-03-22T09:00", end: "2027-03-22T09:30" },
    { id: "review", title: "Review", start: "2027-03-22T09:15", end: "2027-03-22T11:00" },
    { id: "lunch", title: "Lunch", start: "2027-03-23T12:00Z", end: "2027-03-23T13:00Z" },
  ] as ScheduledEvent[],
};

export interface SchedulerContract {
  class?: string;
  defaultEvents?: ScheduledEvent[];
  defaultView?: SchedulerView;
  defaultDate?: string;
  agendaDays?: number;
  editable?: boolean;
  repeatable?: boolean;
  onEventsChange?: (events: ScheduledEvent[], details: ScheduleChangeDetails) => void;
  onSlotSelect?: (slot: { start: string; end: string }) => void;
}

export type Render = (props: SchedulerContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const watch = () => vi.fn<NonNullable<SchedulerContract["onEventsChange"]>>();

const heard = () =>
  [
    ...document.querySelectorAll(
      '[aria-live="assertive"], [role="alert"], [data-ui-sdk-announcer="assertive"]',
    ),
  ]
    .map((region) => region.textContent)
    .join(" ");

const focused = () =>
  document.activeElement?.querySelector(".culmen-scheduler__title")?.textContent;

const dragBy = async (target: HTMLElement, x: number, y: number, touch = false) => {
  const box = target.getBoundingClientRect();
  const from = { x: box.x + box.width / 2, y: box.y + Math.min(box.height / 2, 14) };
  const send = (type: string, part: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerType: touch ? "touch" : "mouse",
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX: from.x + x * part,
        clientY: from.y + y * part,
        bubbles: true,
        cancelable: true,
      }),
    );
  send("pointerdown", 0);
  for (const part of [0.25, 0.5, 1]) send("pointermove", part);
  send("pointerup", 1);
};

const agendaOf = (root: HTMLElement) =>
  [...root.querySelectorAll(".culmen-scheduler__day")].map((day) => [
    day.querySelector("time")!.textContent,
    ...[...day.querySelectorAll("button, p")].map(({ textContent }) => textContent),
  ]);

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

const weekly = (rest: Partial<ScheduledEvent> = {}): ScheduledEvent[] => [
  {
    id: "sync",
    title: "Sync",
    start: "2027-03-08T09:00",
    end: "2027-03-08T09:30",
    repeat: "FREQ=WEEKLY",
    ...rest,
  },
  { id: "lunch", title: "Lunch", start: "2027-03-23T12:00", end: "2027-03-23T13:00" },
];

const question = () => document.querySelector<HTMLElement>(".culmen-scheduler__question");

const answers = () => [...question()!.querySelectorAll("button")];

const answer = (label: string) =>
  userEvent.click(answers().find(({ textContent }) => textContent === label)!);

const names = (entries: HTMLElement[]) => entries.map((entry) => entry.getAttribute("aria-label"));

const saveForm = () =>
  userEvent.click([...dialog()!.querySelectorAll('button[type="submit"]')].at(-1)!);

export function describeScheduler(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: SchedulerContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText =
      "inline-size: 64rem; block-size: 40rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-scheduler")!;
    const events = () => [...root.querySelectorAll<HTMLElement>(".culmen-scheduler__event")];
    const event = (title: string) =>
      events().find(
        (entry) => entry.querySelector(".culmen-scheduler__title")!.textContent === title,
      )!;
    const press = (label: string) =>
      userEvent.click(
        [...root.querySelectorAll<HTMLElement>(".culmen-scheduler__toolbar button")].find(
          (button) => (button.getAttribute("aria-label") ?? button.textContent) === label,
        )!,
      );
    const period = () => root.querySelector(".culmen-scheduler__period")!.textContent;
    return { root, event, events, press, period };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test.each(["light", "dark"])("Scheduler passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    mount();
    const { violations } = await axe.run(document.body);
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });

  describe("Scheduler spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("every event says when it is, and one of them is a tab stop", () => {
      const { events } = mount();
      expect(events().map((entry) => entry.getAttribute("aria-label"))).toEqual([
        "Offsite, Thu, Mar 25 – Fri, Mar 26",
        "Standup 9:00 – 9:30 AM, Mon, Mar 22",
        "Review 9:15 – 11:00 AM, Mon, Mar 22",
        "Lunch 12:00 – 1:00 PM, Tue, Mar 23",
      ]);
      expect(events().filter((entry) => entry.tabIndex === 0)).toHaveLength(1);
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-calendar" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-calendar")).toBe(true);
    });
  });

  describe.runIf(scripted)("Scheduler behavior", () => {
    test("events that overlap sit beside each other", () => {
      const { event } = mount();
      const [standup, review] = [event("Standup"), event("Review")].map((entry) =>
        entry.getBoundingClientRect(),
      );
      expect(review!.left).toBeGreaterThanOrEqual(standup!.right);
      expect(review!.height).toBeGreaterThan(standup!.height * 2);
    });

    test("shows a day, a week or a month and steps through them", async () => {
      const { press, period, events } = mount();
      expect(period()).toBe("March 22 – 28, 2027");
      await press("Next");
      expect(period()).toBe("March 29 – April 4, 2027");
      expect(events()).toHaveLength(0);
      await press("Today");
      await press("Month");
      expect(period()).toBe("March 2027");
      expect(events()).toHaveLength(4);
      await press("Day");
      expect(period()).toBe("Tuesday, March 23, 2027");
      expect(events()).toHaveLength(1);
    });

    test("the arrow keys go to the events beside", async () => {
      const { event } = mount();
      event("Standup").focus();
      const visited: (string | null | undefined)[] = [];
      for (const key of ["ArrowDown", "ArrowRight", "ArrowRight", "ArrowLeft", "ArrowUp"]) {
        await userEvent.keyboard(`{${key}}`);
        visited.push(focused());
      }
      expect(visited).toEqual(["Review", "Lunch", "Offsite", "Lunch", "Lunch"]);
    });

    test("the keyboard moves an event to another day and time in one change", async () => {
      const onEventsChange = watch();
      const { event } = mount({ onEventsChange });
      event("Lunch").focus();
      await userEvent.keyboard(" ");
      await expect.poll(heard).toContain("Picked up Lunch, Tue, Mar 23, 12:00 – 1:00 PM.");
      await userEvent.keyboard("{ArrowRight}{ArrowDown}{ArrowDown}");
      await expect.poll(heard).toContain("Wed, Mar 24, 12:30 – 1:30 PM.");
      expect(onEventsChange).not.toHaveBeenCalled();
      await userEvent.keyboard(" ");
      expect(onEventsChange).toHaveBeenCalledOnce();
      const [events, details] = onEventsChange.mock.calls[0]!;
      expect(events[3]).toMatchObject({ start: "2027-03-24T12:30Z", end: "2027-03-24T13:30Z" });
      expect(details).toMatchObject({
        reason: "move-key",
        source: "keyboard",
        move: { event: "lunch", to: { start: "2027-03-24T12:30Z" } },
      });
      expect(changedBy(details)).toBe("person");
      expect(focused()).toBe("Lunch");
    });

    test("Shift with an arrow key changes when an event ends", async () => {
      const onEventsChange = watch();
      const { event } = mount({ onEventsChange });
      event("Standup").focus();
      await userEvent.keyboard(" {Shift>}{ArrowDown}{/Shift} ");
      expect(onEventsChange.mock.calls[0]![1].move.to).toEqual({
        start: "2027-03-22T09:00",
        end: "2027-03-22T09:45",
      });
      event("Offsite").focus();
      await userEvent.keyboard(" {Shift>}{ArrowRight}{/Shift} ");
      expect(onEventsChange.mock.calls[1]![1].move.to.end).toBe("2027-03-27");
    });

    test("an event that keeps its length moves, by keyboard and with its form", async () => {
      const onEventsChange = watch();
      const defaultEvents = schedulerFixture.defaultEvents.map((event) =>
        event.id === "standup" ? { ...event, keepsLength: true } : event,
      );
      const { event } = mount({ defaultEvents, onEventsChange });
      expect(event("Standup").querySelector(".culmen-scheduler__edge")).toBeNull();
      event("Standup").focus();
      await userEvent.keyboard(" {Shift>}{ArrowDown}{/Shift}{Escape}");
      await expect.poll(heard).toContain("Standup");
      expect(onEventsChange).not.toHaveBeenCalled();
      await userEvent.keyboard("{Enter}");
      await expect.poll(dialog).not.toBeNull();
      const dates = dialog()!.querySelectorAll<HTMLInputElement>(".culmen-date-picker__input");
      expect(dates).toHaveLength(1);
      await userEvent.fill(dates[0]!, "3/24/2027");
      await userEvent.keyboard("{Tab}");
      await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(1);
      expect(onEventsChange.mock.calls[0]![1].move.to).toEqual({
        start: "2027-03-24T09:00",
        end: "2027-03-24T09:30",
      });
    });

    test("one pick up can move an event and change its length", async () => {
      const onEventsChange = watch();
      const { event } = mount({ onEventsChange });
      event("Standup").focus();
      await userEvent.keyboard(" {Shift>}{ArrowDown}{/Shift}{ArrowRight}{ArrowDown} ");
      expect(onEventsChange.mock.calls[0]![1].move.to).toEqual({
        start: "2027-03-23T09:15",
        end: "2027-03-23T10:00",
      });
    });

    test("an event past midnight moves as one, from either day", async () => {
      const onEventsChange = watch();
      const { root, events } = mount({
        onEventsChange,
        defaultEvents: [
          { id: "night", title: "Night", start: "2027-03-22T22:00", end: "2027-03-23T06:00" },
        ],
      });
      expect(events()).toHaveLength(2);
      events()[1]!.focus();
      await userEvent.keyboard(" {ArrowUp}{Shift>}{ArrowUp}{/Shift} ");
      expect(onEventsChange.mock.calls[0]![1].move.to).toEqual({
        start: "2027-03-22T21:45",
        end: "2027-03-23T05:30",
      });
      const day = root.querySelector(".culmen-scheduler__times .culmen-scheduler__track")!;
      await dragBy(events()[0]!, 0, day.getBoundingClientRect().height / 24);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(2);
      expect(onEventsChange.mock.calls[1]![1].move.to.start).toBe("2027-03-22T22:45");
    });

    test("focus stays with an event that loses the part that had it", async () => {
      const { events } = mount({
        defaultEvents: [
          { id: "night", title: "Night", start: "2027-03-22T22:00", end: "2027-03-23T00:15" },
        ],
      });
      events()[1]!.focus();
      await userEvent.keyboard(" {ArrowUp} ");
      await expect.poll(() => events().length).toBe(1);
      await expect.poll(focused).toBe("Night");
    });

    test("focus follows an event into a full day of the month", async () => {
      const { root, event } = mount({
        defaultView: "month",
        defaultEvents: ["a", "b", "c", "d"].map((id) => ({
          id,
          title: id,
          start: id === "d" ? "2027-03-09T18:00" : "2027-03-10T09:00",
          end: id === "d" ? "2027-03-09T19:00" : "2027-03-10T10:00",
        })),
      });
      event("d").focus();
      await userEvent.keyboard(" {ArrowRight} ");
      const more = () => root.querySelector(".culmen-scheduler__more");
      await expect.poll(more).not.toBeNull();
      await expect.poll(() => document.activeElement).toBe(more());
      await userEvent.keyboard(" ");
      await expect.poll(focused).toBe("a");
    });

    test("Escape and a lost focus put the event back", async () => {
      const onEventsChange = watch();
      const { event, press } = mount({ onEventsChange });
      event("Lunch").focus();
      await userEvent.keyboard(" {ArrowDown}{Escape}");
      expect(event("Lunch").hasAttribute("data-moving")).toBe(false);
      await userEvent.keyboard(" {ArrowDown}");
      await press("Today");
      expect(event("Lunch").hasAttribute("data-moving")).toBe(false);
      expect(onEventsChange).not.toHaveBeenCalled();
    });

    test("dragging moves an event, and its edge changes when it ends", async () => {
      const onEventsChange = watch();
      const { root, event } = mount({ onEventsChange });
      const day = root.querySelector(".culmen-scheduler__times .culmen-scheduler__track")!;
      const { width, height } = day.getBoundingClientRect();
      await dragBy(event("Lunch"), width, height / 24);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(1);
      expect(onEventsChange.mock.calls[0]![1]).toMatchObject({
        reason: "drag",
        move: { to: { start: "2027-03-24T13:00Z", end: "2027-03-24T14:00Z" } },
      });
      await dragBy(event("Review").querySelector('[data-span-edge="end"]')!, 0, height / 24);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(2);
      expect(onEventsChange.mock.calls[1]![1].move.to).toEqual({
        start: "2027-03-22T09:15",
        end: "2027-03-22T12:00",
      });
    });

    test("a drag in the month keeps the clock time, and a finger does not drag", async () => {
      const onEventsChange = watch();
      const { root, event } = mount({ onEventsChange, defaultView: "month" });
      const { width, height } = root
        .querySelector(".culmen-scheduler__track")!
        .getBoundingClientRect();
      await dragBy(event("Lunch"), width / 7, -height, true);
      expect(onEventsChange).not.toHaveBeenCalled();
      await dragBy(event("Lunch"), width / 7, -height);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(1);
      expect(onEventsChange.mock.calls[0]![1].move.to.start).toBe("2027-03-17T12:00Z");
    });

    test("an event opens with its times, which a form changes without dragging", async () => {
      const onEventsChange = watch();
      const { event } = mount({ onEventsChange });
      event("Standup").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(dialog).not.toBeNull();
      expect(dialog()!.textContent).toContain("Mon, Mar 22, 9:00 – 9:30 AM");
      const date = dialog()!.querySelector<HTMLInputElement>("input")!;
      await userEvent.fill(date, "3/24/2027");
      await userEvent.keyboard("{Enter}");
      const save = [...dialog()!.querySelectorAll("button")].at(-1)!;
      await userEvent.click(save);
      await expect
        .poll(() => dialog()!.textContent)
        .toContain("The end has to be after the start.");
      expect(onEventsChange).not.toHaveBeenCalled();
      const end = dialog()!.querySelectorAll<HTMLInputElement>(".culmen-date-picker__input")[1]!;
      await userEvent.fill(end, "3/24/2027");
      await userEvent.keyboard("{Tab}");
      await userEvent.click(save);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(1);
      expect(onEventsChange.mock.calls[0]![1]).toMatchObject({
        reason: "submit",
        move: { to: { start: "2027-03-24T09:00", end: "2027-03-24T09:30" } },
      });
      await expect.poll(dialog).toBeNull();
      await expect.poll(focused).toBe("Standup");
    });

    test("a refused form stays open, and a press outside closes it", async () => {
      const onEventsChange = watch().mockImplementation((_events, details) => details.cancel());
      const { root, event } = mount({ onEventsChange });
      await userEvent.click(event("Standup"));
      await expect.poll(dialog).not.toBeNull();
      const end = dialog()!.querySelectorAll<HTMLInputElement>(".culmen-date-picker__input")[1]!;
      await userEvent.fill(end, "3/24/2027");
      await userEvent.keyboard("{Tab}");
      await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
      await expect.poll(() => dialog()?.textContent).toContain("cannot move to these times");
      await userEvent.click(root.querySelector(".culmen-scheduler__period")!);
      await expect.poll(dialog).toBeNull();
    });

    test("a day with many events opens from the month", async () => {
      const { root, period, events } = mount({
        defaultView: "month",
        defaultEvents: Array.from({ length: 5 }, (_, index) => ({
          id: String(index),
          title: `Call ${index}`,
          start: `2027-03-10T${10 + index}:00`,
          end: `2027-03-10T${10 + index}:30`,
        })),
      });
      expect(events()).toHaveLength(3);
      const more = root.querySelector<HTMLElement>(".culmen-scheduler__more")!;
      expect(more.getAttribute("aria-label")).toBe("2 more on Wed, Mar 10");
      await userEvent.click(more);
      expect(period()).toBe("Wednesday, March 10, 2027");
      expect(events()).toHaveLength(5);
    });

    test("the agenda lists the days that have events, each under its heading", () => {
      const { root, period } = mount({ defaultView: "agenda" });
      expect(period()).toBe("March 22 – 28, 2027");
      expect(agendaOf(root)).toEqual([
        ["Monday, March 22", "9:00 – 9:30 AM Standup", "9:15 – 11:00 AM Review"],
        ["Today, Tuesday, March 23", "12:00 – 1:00 PM Lunch"],
        ["Thursday, March 25", "All day Offsite"],
        ["Friday, March 26", "All day Offsite"],
      ]);
      for (const list of root.querySelectorAll("ul"))
        expect(document.getElementById(list.getAttribute("aria-labelledby")!)).toBe(
          list.previousElementSibling,
        );
      expect(root.querySelector('[role="application"]')).toBeNull();
      expect(root.textContent).not.toContain("Press Space");
    });

    test("the agenda shows today when it is empty, and one line when all of it is", async () => {
      const { root, press, period } = mount({
        defaultView: "agenda",
        agendaDays: 3,
        defaultEvents: [schedulerFixture.defaultEvents[1]!],
      });
      expect(agendaOf(root)).toEqual([
        ["Monday, March 22", "9:00 – 9:30 AM Standup"],
        ["Today, Tuesday, March 23", "Nothing is planned."],
      ]);
      await press("Next");
      expect(period()).toBe("March 25 – 27, 2027");
      expect(agendaOf(root)).toEqual([]);
      expect(root.querySelector(".culmen-scheduler__agenda")!.textContent).toBe(
        "Nothing is planned.",
      );
      await press("Previous");
      expect(period()).toBe("March 22 – 24, 2027");
      await press("Today");
      expect(period()).toBe("March 23 – 25, 2027");
      await press("Week");
      expect(period()).toBe("March 22 – 28, 2027");
    });

    test.each(["light", "dark"])("the agenda passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const tones = ["neutral", "success", "danger"] as const;
      mount({
        defaultView: "agenda",
        defaultEvents: schedulerFixture.defaultEvents.map((event, index) => ({
          ...event,
          tone: tones[index % 3]!,
        })),
      });
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });

    test("Tab and Enter open an event of the agenda, and its form moves it to another day", async () => {
      const onEventsChange = watch();
      const { root, event, events } = mount({ defaultView: "agenda", onEventsChange });
      event("Standup").focus();
      await userEvent.keyboard("{Tab}");
      expect(focused()).toBe("Review");
      await userEvent.keyboard("{Shift>}{Tab}{/Shift} ");
      await expect.poll(dialog).not.toBeNull();
      await userEvent.keyboard("{Escape}");
      await expect.poll(dialog).toBeNull();
      await expect.poll(focused).toBe("Standup");
      expect(onEventsChange).not.toHaveBeenCalled();
      await userEvent.keyboard("{Enter}");
      await expect.poll(dialog).not.toBeNull();
      const dates = dialog()!.querySelectorAll<HTMLInputElement>(".culmen-date-picker__input");
      for (const date of [dates[1]!, dates[0]!]) {
        await userEvent.fill(date, "3/24/2027");
        await userEvent.keyboard("{Tab}");
      }
      await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
      await expect.poll(dialog).toBeNull();
      expect(onEventsChange).toHaveBeenCalledOnce();
      expect(agendaOf(root)[2]).toEqual(["Wednesday, March 24", "9:00 – 9:30 AM Standup"]);
      await expect.poll(focused).toBe("Standup");
      expect(events()).toHaveLength(5);
    });

    test("the agenda does not scroll sideways on a phone", () => {
      const { root } = mount({
        defaultView: "agenda",
        defaultEvents: [
          { id: "a", title: "a".repeat(80), start: "2027-03-22T11:00", end: "2027-03-22T12:30" },
          { id: "b", title: "Trip", start: "2027-03-23T22:30", end: "2027-03-25T10:30" },
        ],
      });
      root.parentElement!.style.inlineSize = "18rem";
      const agenda = root.querySelector(".culmen-scheduler__agenda")!;
      expect(agenda.scrollWidth).toBeLessThanOrEqual(agenda.clientWidth);
      for (const part of agenda.querySelectorAll("button, button > span"))
        expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth || part.scrollWidth);
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    });

    test("a week that follows the agenda starts at the working day", async () => {
      const { root, press } = mount({ defaultView: "agenda" });
      await press("Week");
      expect(root.querySelector(".culmen-scheduler__viewport")!.scrollTop).toBeGreaterThan(0);
    });

    test("a refused change leaves the event where it was", async () => {
      const onEventsChange = watch().mockImplementation((_events, details) => details.cancel());
      const { event } = mount({ onEventsChange });
      const before = event("Lunch").getBoundingClientRect().top;
      event("Lunch").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      expect(onEventsChange).toHaveBeenCalledOnce();
      await expect.poll(heard).toContain("Put Lunch back");
      await expect.poll(() => event("Lunch").getBoundingClientRect().top).toBe(before);
    });

    test("an app that asks first gets the event put back without a word, and the form closed", async () => {
      const onEventsChange = watch().mockImplementation((_events, details) => details.ask());
      const { event } = mount({ onEventsChange });
      const before = event("Lunch").getBoundingClientRect().top;
      event("Lunch").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      expect(onEventsChange).toHaveBeenCalledOnce();
      await expect.poll(() => event("Lunch").getBoundingClientRect().top).toBe(before);
      expect(heard()).not.toContain("Put Lunch back");
      await userEvent.click(event("Standup"));
      await expect.poll(dialog).not.toBeNull();
      const end = dialog()!.querySelectorAll<HTMLInputElement>(".culmen-date-picker__input")[1]!;
      await userEvent.fill(end, "3/24/2027");
      await userEvent.keyboard("{Tab}");
      await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(2);
      await expect.poll(dialog).toBeNull();
    });

    test("a calendar that is only read does not pick up events", async () => {
      const { root, event } = mount({ editable: false });
      event("Lunch").focus();
      await userEvent.keyboard(" ");
      expect(event("Lunch").hasAttribute("data-moving")).toBe(false);
      expect(root.querySelector("[data-span-edge]")).toBeNull();
      await expect.poll(dialog).not.toBeNull();
    });

    test("a press on empty time gives the app a slot", async () => {
      const onSlotSelect = vi.fn<NonNullable<SchedulerContract["onSlotSelect"]>>();
      const { root } = mount({ onSlotSelect });
      const day = root.querySelectorAll<HTMLElement>(
        ".culmen-scheduler__times .culmen-scheduler__track",
      )[2]!;
      const { height } = day.getBoundingClientRect();
      await userEvent.click(day, { position: { x: 20, y: (height * 14) / 24 + 1 } });
      expect(onSlotSelect.mock.calls[0]![0]).toEqual({
        start: "2027-03-24T14:00",
        end: "2027-03-24T14:15",
      });
      root.querySelector<HTMLElement>('[data-span-id="standup"]')!.click();
      await expect.poll(dialog).not.toBeNull();
      await userEvent.click(day, { position: { x: 20, y: (height * 18) / 24 + 1 } });
      await expect.poll(dialog).toBeNull();
      expect(onSlotSelect).toHaveBeenCalledOnce();
    });

    test("a held Space picks an event up once, and the month says when a length stays", async () => {
      const onEventsChange = watch();
      const { event, press } = mount({ onEventsChange });
      await press("Month");
      await expect.poll(() => event("Standup")).toBeTruthy();
      event("Standup").focus();
      await userEvent.keyboard("{ >4}");
      expect(event("Standup").hasAttribute("data-moving")).toBe(true);
      await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
      await expect.poll(heard).toContain("The length of Standup cannot change here.");
      expect(onEventsChange).not.toHaveBeenCalled();
    });

    test("right-to-left turns the arrow keys around", async () => {
      document.documentElement.dir = "rtl";
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      const onEventsChange = watch();
      const { event } = mount({ onEventsChange });
      event("Lunch").focus();
      await userEvent.keyboard("{ArrowLeft}");
      expect(focused()).toBe("Offsite");
      event("Lunch").focus();
      await userEvent.keyboard(" {ArrowLeft} ");
      expect(onEventsChange.mock.calls[0]![1].move.to.start).toBe("2027-03-24T12:00Z");
    });

    test("a move of one occurrence asks which ones change, and Escape puts it back", async () => {
      const onEventsChange = watch();
      const { event, events } = mount({ defaultEvents: weekly(), onEventsChange });
      expect(names(events())).toEqual([
        "Sync 9:00 – 9:30 AM, Mon, Mar 22, repeats",
        "Lunch 12:00 – 1:00 PM, Tue, Mar 23",
      ]);
      event("Sync").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      await expect.poll(question).not.toBeNull();
      expect(question()!.getAttribute("role")).toBe("group");
      expect(question()!.getAttribute("aria-label")).toBe("Sync repeats. Which events change?");
      expect(answers().map(({ textContent }) => textContent)).toEqual([
        "Only this one",
        "This and later ones",
        "All of them",
        "Cancel",
      ]);
      await expect.poll(() => document.activeElement).toBe(answers()[0]);
      expect(names(events())[0]).toContain("9:00 – 9:30 AM");
      await userEvent.keyboard("{Escape}");
      await expect.poll(question).toBeNull();
      await expect.poll(focused).toBe("Sync");
      await expect.poll(heard).toContain("Put Sync back, Mon, Mar 22, 9:00 – 9:30 AM.");
      expect(onEventsChange).not.toHaveBeenCalled();
    });

    test("only this one moves, in one change, and has the focus", async () => {
      const onEventsChange = watch();
      const defaultEvents = weekly();
      const { event, events, press } = mount({ defaultEvents, onEventsChange });
      event("Sync").focus();
      await userEvent.keyboard(" {ArrowRight} ");
      await expect.poll(question).not.toBeNull();
      expect(answers().map(({ textContent }) => textContent)).not.toContain("All of them");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(1);
      const [next, details] = onEventsChange.mock.calls[0]!;
      expect(next[0]).toBe(defaultEvents[0]);
      expect(details).toMatchObject({
        reason: "press",
        source: "keyboard",
        move: {
          event: "sync",
          occurrence: "2027-03-22T09:00",
          scope: "one",
          added: next[1]!.id,
          to: { start: "2027-03-23T09:00", end: "2027-03-23T09:30" },
        },
      });
      await expect.poll(question).toBeNull();
      expect(names(events())[0]).toBe("Sync 9:00 – 9:30 AM, Tue, Mar 23");
      await expect.poll(focused).toBe("Sync");
      await expect.poll(heard).toContain("Sync, Tue, Mar 23, 9:00 – 9:30 AM.");
      await press("Next");
      expect(names(events())).toEqual(["Sync 9:00 – 9:30 AM, Mon, Mar 29, repeats"]);
      await press("Today");
      event("Sync").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      expect(question()).toBeNull();
      expect(onEventsChange).toHaveBeenCalledTimes(2);
    });

    test("later ones and all of them follow the one that moved", async () => {
      const { root, event, events, press } = mount({ defaultEvents: weekly() });
      const day = root.querySelector(".culmen-scheduler__times .culmen-scheduler__track")!;
      const { width, height } = day.getBoundingClientRect();
      await dragBy(event("Sync"), width, height / 24);
      await expect.poll(question).not.toBeNull();
      await answer("This and later ones");
      await expect
        .poll(() => names(events())[0])
        .toBe("Sync 10:00 – 10:30 AM, Tue, Mar 23, repeats");
      await expect.poll(focused).toBe("Sync");
      await press("Next");
      expect(names(events())).toEqual(["Sync 10:00 – 10:30 AM, Tue, Mar 30, repeats"]);
      event("Sync").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      await expect.poll(question).not.toBeNull();
      await answer("All of them");
      await expect
        .poll(() => names(events()))
        .toEqual(["Sync 10:15 – 10:45 AM, Tue, Mar 30, repeats"]);
      await press("Previous");
      expect(names(events())[0]).toBe("Sync 10:15 – 10:45 AM, Tue, Mar 23, repeats");
      await press("Previous");
      expect(names(events())).toEqual(["Sync 9:00 – 9:30 AM, Mon, Mar 15, repeats"]);
    });

    test("the app can refuse the answer, or ask in turn", async () => {
      const onEventsChange = watch().mockImplementationOnce((_events, details) => details.cancel());
      onEventsChange.mockImplementationOnce((_events, details) => details.ask());
      const { event, events } = mount({ defaultEvents: weekly(), onEventsChange });
      for (const calls of [1, 2]) {
        event("Sync").focus();
        await userEvent.keyboard(" {ArrowDown} ");
        await expect.poll(question).not.toBeNull();
        await answer("All of them");
        await expect.poll(question).toBeNull();
        expect(onEventsChange).toHaveBeenCalledTimes(calls);
        await expect.poll(focused).toBe("Sync");
        expect(names(events())[0]).toBe("Sync 9:00 – 9:30 AM, Mon, Mar 22, repeats");
      }
    });

    test("another move takes the place of the question", async () => {
      const onEventsChange = watch();
      const { event } = mount({ defaultEvents: weekly(), onEventsChange });
      event("Sync").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      await expect.poll(question).not.toBeNull();
      event("Lunch").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      await expect.poll(question).toBeNull();
      expect(onEventsChange).toHaveBeenCalledOnce();
      expect(onEventsChange.mock.calls[0]![1].move.event).toBe("lunch");
    });

    test.each([
      ["a rule", { repeat: "FREQ=HOURLY" }],
      ["a zone", { repeat: "FREQ=WEEKLY", timeZone: "W. Europe Standard Time" }],
    ])("%s that cannot be read shows once, says so and does not move", async (_, repeating) => {
      const onEventsChange = watch();
      const { event, events, press } = mount({
        defaultEvents: weekly({
          start: "2027-03-22T09:00",
          end: "2027-03-22T09:30",
          ...repeating,
        }),
        repeatable: true,
        onEventsChange,
      });
      event("Sync").focus();
      expect(names(events())[0]).toContain("repeats");
      await userEvent.keyboard(" ");
      expect(event("Sync").hasAttribute("data-moving")).toBe(false);
      await expect.poll(dialog).not.toBeNull();
      expect(dialog()!.textContent).toContain("It repeats by a rule that cannot be shown here.");
      expect(dialog()!.querySelector("form")).toBeNull();
      await userEvent.keyboard("{Escape}");
      await press("Next");
      expect(events()).toHaveLength(0);
    });

    test("a form that changes one occurrence closes, and the question has the focus", async () => {
      const onEventsChange = watch();
      const { event } = mount({ defaultEvents: weekly(), onEventsChange });
      await userEvent.click(event("Sync"));
      await expect.poll(dialog).not.toBeNull();
      expect(dialog()!.textContent).toContain("Every week on Monday");
      expect(dialog()!.querySelector("select")).toBeNull();
      const end = dialog()!.querySelectorAll<HTMLInputElement>(".culmen-date-picker__input")[1]!;
      await userEvent.fill(end, "3/23/2027");
      await userEvent.keyboard("{Tab}");
      await saveForm();
      await expect.poll(dialog).toBeNull();
      await expect.poll(() => document.activeElement).toBe(answers()[0]);
      expect(onEventsChange).not.toHaveBeenCalled();
      await answer("Only this one");
      expect(onEventsChange.mock.calls[0]![1].move.to.end).toBe("2027-03-23T09:30");
      await expect.poll(focused).toBe("Sync");
    });

    test("the form sets, changes and stops a repeat when the app allows it", async () => {
      const onEventsChange = watch();
      const { event, events } = mount({
        defaultEvents: weekly(),
        repeatable: true,
        onEventsChange,
      });
      const pick = async (title: string, unit: string) => {
        await userEvent.click(event(title));
        await expect.poll(dialog).not.toBeNull();
        await userEvent.selectOptions(dialog()!.querySelector("select")!, unit);
        await saveForm();
        await expect.poll(dialog).toBeNull();
      };
      await pick("Lunch", "day");
      expect(onEventsChange.mock.calls[0]![0][1]).toMatchObject({ repeat: "FREQ=DAILY" });
      expect(question()).toBeNull();
      expect(events()).toHaveLength(7);
      await pick("Sync", "month");
      expect(answers().map(({ textContent }) => textContent)).toEqual([
        "This and later ones",
        "All of them",
        "Cancel",
      ]);
      await answer("This and later ones");
      const next = onEventsChange.mock.calls[1]![0];
      expect(next.map(({ repeat }) => repeat)).toEqual([
        "FREQ=WEEKLY;UNTIL=20270321",
        "FREQ=MONTHLY",
        "FREQ=DAILY",
      ]);
      await pick("Sync", "");
      expect(question()).toBeNull();
      expect(onEventsChange.mock.calls[2]![0][1]).not.toHaveProperty("repeat");
    });

    test("the agenda shows each occurrence and says that it repeats", () => {
      const { root } = mount({ defaultView: "agenda", agendaDays: 14, defaultEvents: weekly() });
      expect(agendaOf(root).map(([, first]) => first)).toEqual([
        "9:00 – 9:30 AM Sync ",
        "12:00 – 1:00 PM Lunch",
        "9:00 – 9:30 AM Sync ",
      ]);
      const mark = root.querySelector('.culmen-scheduler__event [role="img"]')!;
      expect(mark.getAttribute("aria-label")).toBe("repeats");
    });

    test.each(["light", "dark"])("the question passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const { event } = mount({ defaultEvents: weekly() });
      event("Sync").focus();
      await userEvent.keyboard(" {ArrowDown} ");
      await expect.poll(question).not.toBeNull();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });
}
