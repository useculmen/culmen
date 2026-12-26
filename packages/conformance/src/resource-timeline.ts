import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  ScheduleView,
} from "@culmen/core/engines/time";
import spec from "@culmen/core/specs/resource-timeline";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const resourceTimelineFixture = {
  "aria-label": "Shifts",
  resourceLabel: "Team",
  defaultDate: "2027-03-22",
  now: "2027-03-23T10:20",
  resources: [
    { id: "ana", label: "Ana" },
    { id: "ben", label: "Ben" },
    { id: "chi", label: "Chi" },
  ],
  defaultEvents: [
    { id: "desk", title: "Desk", start: "2027-03-22T09:00", end: "2027-03-22T12:00" },
    {
      id: "early",
      title: "Early",
      start: "2027-03-22T06:00",
      end: "2027-03-22T14:00",
      resource: "ana",
    },
    {
      id: "call",
      title: "Call",
      start: "2027-03-22T10:00",
      end: "2027-03-22T11:00",
      resource: "ana",
    },
    { id: "leave", title: "Leave", start: "2027-03-24", end: "2027-03-26", resource: "ben" },
  ] as ScheduledEvent[],
};

export interface ResourceTimelineContract {
  class?: string;
  defaultEvents?: ScheduledEvent[];
  defaultView?: ScheduleView;
  editable?: boolean;
  repeatable?: boolean;
  onEventsChange?: (events: ScheduledEvent[], details: ScheduleChangeDetails) => void;
  onSlotSelect?: (slot: { start: string; end: string; resource: string }) => void;
}

export type Render = (props: ResourceTimelineContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const watch = () => vi.fn<NonNullable<ResourceTimelineContract["onEventsChange"]>>();

const heard = () =>
  [
    ...document.querySelectorAll(
      '[aria-live="assertive"], [role="alert"], [data-ui-sdk-announcer="assertive"]',
    ),
  ]
    .map((region) => region.textContent)
    .join(" ");

const focused = () => (document.activeElement as HTMLElement | null)?.dataset["spanId"];

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

const drag = (target: HTMLElement, x: number, y: number, pointerType = "mouse") => {
  const box = target.getBoundingClientRect();
  const send = (type: string, part: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerType,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX: box.x + 12 + x * part,
        clientY: box.y + box.height / 2 + y * part,
        bubbles: true,
        cancelable: true,
      }),
    );
  send("pointerdown", 0);
  for (const part of [0.25, 0.5, 1]) send("pointermove", part);
  send("pointerup", 1);
};

export function describeResourceTimeline(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ResourceTimelineContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText =
      "inline-size: 70rem; block-size: 40rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-resource-timeline")!;
    const event = (id: string) => root.querySelector<HTMLElement>(`[data-span-id="${id}"]`)!;
    const label = (id: string) => event(id).getAttribute("aria-label");
    const names = () =>
      [...root.querySelectorAll(".culmen-resource-timeline__name")].map((name) => name.textContent);
    const track = (index: number) =>
      root.querySelectorAll<HTMLElement>(".culmen-resource-timeline__track")[index]!;
    return { root, event, label, names, track };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test.each(["light", "dark"])("ResourceTimeline passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    mount();
    const { violations } = await axe.run(document.body);
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });

  describe("ResourceTimeline spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("every booking says when it is and whose, and one of them is a tab stop", () => {
      const { root, label, names } = mount();
      expect(names()).toEqual(["Not assigned", "Ana", "Ben", "Chi"]);
      expect(label("leave")).toBe("Leave, Wed, Mar 24 – Fri, Mar 26, Ben");
      expect(label("desk")).toMatch(/^Desk 9:00\sAM, Mon, Mar 22.*Not assigned$/);
      expect(root.querySelectorAll('[data-span-id][tabindex="0"]')).toHaveLength(1);
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-shifts" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-shifts")).toBe(true);
    });
  });

  describe.runIf(scripted)("ResourceTimeline behavior", () => {
    test("bookings of one row at the same time sit below each other", () => {
      const { event, track } = mount();
      const [early, call] = [event("early"), event("call")].map((entry) =>
        entry.getBoundingClientRect(),
      );
      const row = track(1).getBoundingClientRect();
      expect(call!.top).toBeGreaterThanOrEqual(early!.bottom);
      expect(call!.bottom).toBeLessThanOrEqual(row.bottom);
      expect(early!.top).toBeGreaterThanOrEqual(row.top);
    });

    test("the keyboard gives a booking to someone and moves it in one change", async () => {
      const onEventsChange = watch();
      const { event, names } = mount({ onEventsChange });
      event("desk").focus();
      await userEvent.keyboard(" ");
      await expect.poll(heard).toContain("Picked up Desk, Mon, Mar 22");
      await userEvent.keyboard("{ArrowDown>2/}{ArrowRight}");
      await expect.poll(heard).toContain("PM, Ben.");
      expect(names()[0]).toBe("Not assigned");
      await userEvent.keyboard(" ");
      expect(onEventsChange).toHaveBeenCalledOnce();
      const [, details] = onEventsChange.mock.calls[0]!;
      expect(details.reason).toBe("move-key");
      expect(changedBy(details)).toBe("person");
      expect(details.move.to).toEqual({
        start: "2027-03-23T09:00",
        end: "2027-03-23T12:00",
        resource: "ben",
      });
      expect(names()).toEqual(["Ana", "Ben", "Chi"]);
      await expect.poll(focused).toBe("desk");
    });

    test("a booking does not leave the rows, or go back to the row without an owner", async () => {
      const onEventsChange = watch();
      const { event } = mount({ onEventsChange });
      event("early").focus();
      await userEvent.keyboard(" {ArrowUp} ");
      event("leave").focus();
      await userEvent.keyboard(" {ArrowDown>4/} ");
      expect(onEventsChange).toHaveBeenCalledOnce();
      expect(onEventsChange.mock.calls[0]![1].move.to.resource).toBe("chi");
    });

    test("a day has hours, where whole days only change their row", async () => {
      const onEventsChange = watch();
      const { event } = mount({
        onEventsChange,
        defaultView: "day",
        defaultEvents: [
          ...resourceTimelineFixture.defaultEvents.slice(1, 3),
          { id: "leave", title: "Leave", start: "2027-03-22", end: "2027-03-23", resource: "ben" },
        ],
      });
      event("call").focus();
      await userEvent.keyboard(" {ArrowRight}{Shift>}{ArrowRight}{/Shift} ");
      expect(onEventsChange.mock.calls[0]![1].move.to).toEqual({
        start: "2027-03-22T10:15",
        end: "2027-03-22T11:30",
        resource: "ana",
      });
      event("leave").focus();
      await userEvent.keyboard(" {ArrowRight}");
      await expect.poll(heard).toContain("The times of Leave cannot change here.");
      await userEvent.keyboard("{ArrowDown} ");
      expect(onEventsChange.mock.calls[1]![1].move.to).toEqual({
        start: "2027-03-22",
        end: "2027-03-23",
        resource: "chi",
      });
    });

    test("dragging moves a booking, its edge changes its end, and a finger scrolls", async () => {
      const onEventsChange = watch();
      const { event, track, label } = mount({ onEventsChange });
      const day = track(0).getBoundingClientRect().width / 7;
      const row = track(3).getBoundingClientRect().top - track(2).getBoundingClientRect().top;
      drag(event("leave"), day, row, "touch");
      expect(onEventsChange).not.toHaveBeenCalled();
      drag(event("leave"), day, row);
      expect(onEventsChange.mock.calls[0]![1]).toMatchObject({
        reason: "drag",
        move: { to: { start: "2027-03-25", end: "2027-03-27", resource: "chi" } },
      });
      await expect.poll(() => label("leave")).toContain("Chi");
      drag(event("leave").querySelector('[data-span-edge="end"]')!, -day, -row);
      await expect.poll(() => onEventsChange.mock.calls.length).toBe(2);
      expect(onEventsChange.mock.calls[1]![1].move.to).toEqual({
        start: "2027-03-25",
        end: "2027-03-26",
        resource: "chi",
      });
    });

    test("the arrow keys go along a row and to the nearest booking of the next", async () => {
      const { event } = mount();
      event("early").focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(focused).toBe("call");
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(focused).toBe("leave");
      await userEvent.keyboard("{ArrowUp>2/}");
      await expect.poll(focused).toBe("desk");
    });

    test("a booking opens with a form that changes its row", async () => {
      const onEventsChange = watch();
      const { event } = mount({ onEventsChange });
      await userEvent.click(event("desk"));
      await expect.poll(dialog).not.toBeNull();
      const select = dialog()!.querySelector("select")!;
      expect(select.selectedOptions[0]!.textContent).toBe("Not assigned");
      await userEvent.selectOptions(select, "Chi");
      await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
      expect(onEventsChange.mock.calls[0]![1].move).toMatchObject({
        from: { start: "2027-03-22T09:00" },
        to: { start: "2027-03-22T09:00", resource: "chi" },
      });
      await expect.poll(dialog).toBeNull();
      await expect.poll(focused).toBe("desk");
    });

    test("a refused change leaves the booking where it was", async () => {
      const onEventsChange = watch().mockImplementation((_events, details) => details.cancel());
      const { event, label } = mount({ onEventsChange });
      const before = label("leave");
      event("leave").focus();
      await userEvent.keyboard(" {ArrowUp} ");
      expect(onEventsChange).toHaveBeenCalledOnce();
      expect(label("leave")).toBe(before);
    });

    test("a press on empty time gives the app the time and the row", async () => {
      const onSlotSelect = vi.fn<NonNullable<ResourceTimelineContract["onSlotSelect"]>>();
      const { track } = mount({ onSlotSelect });
      const { width } = track(3).getBoundingClientRect();
      await userEvent.click(track(3), { position: { x: (width * 2.5) / 7, y: 10 } });
      expect(onSlotSelect.mock.calls[0]![0]).toEqual({
        start: "2027-03-24",
        end: "2027-03-24",
        resource: "chi",
      });
    });

    test("a timeline that is only read does not pick up bookings", async () => {
      const { root, event } = mount({ editable: false });
      event("leave").focus();
      await userEvent.keyboard(" ");
      expect(root.querySelector("[data-moving], [data-span-edge]")).toBeNull();
    });

    test("a booking that repeats asks which ones go to another row", async () => {
      const onEventsChange = watch();
      const { root } = mount({
        defaultView: "week",
        onEventsChange,
        defaultEvents: [
          {
            id: "shift",
            title: "Shift",
            start: "2027-03-02T09:00",
            end: "2027-03-02T12:00",
            repeat: "FREQ=WEEKLY;BYDAY=TU,TH",
            resource: "ana",
          },
        ],
      });
      const labels = () =>
        [...root.querySelectorAll(".culmen-scheduler__event")].map((entry) =>
          entry.getAttribute("aria-label"),
        );
      expect(labels()).toHaveLength(2);
      expect(labels()[0]).toMatch(/Tue, Mar 23.*, Ana, repeats$/);
      root.querySelector<HTMLElement>(".culmen-scheduler__event")!.focus();
      await userEvent.keyboard(" {ArrowDown} ");
      const question = () => root.querySelector(".culmen-scheduler__question");
      await expect.poll(question).not.toBeNull();
      expect(onEventsChange).not.toHaveBeenCalled();
      await expect.poll(() => document.activeElement).toBe(question()!.querySelector("button"));
      await userEvent.keyboard("{Enter}");
      await expect.poll(question).toBeNull();
      expect(onEventsChange).toHaveBeenCalledOnce();
      expect(onEventsChange.mock.calls[0]![0].map(({ resource }) => resource)).toEqual([
        "ana",
        "ben",
      ]);
      await expect.poll(heard).toContain("Mar 23, 9:00 AM – 12:00 PM, Ben.");
      await expect
        .poll(() => document.activeElement?.getAttribute("aria-label"))
        .toMatch(/Mar 23.*, Ben$/);
    });
  });
}
