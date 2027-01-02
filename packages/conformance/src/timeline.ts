import type { TimelineEvent } from "@culmen/core/engines/time";
import spec from "@culmen/core/specs/timeline";
import { describe, expect, test } from "vitest";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const timelineFixture: readonly TimelineEvent[] = [
  {
    id: "delivered",
    time: "2026-08-20T14:05Z",
    title: "Delivered",
    description: "Signed for at the front desk",
    tone: "success",
  },
  {
    id: "failed",
    time: "2026-08-20T09:40Z",
    title: "Delivery failed",
    description: "Nobody was at the address",
    tone: "danger",
  },
  { id: "placed", time: "2026-08-19T16:30Z", title: "Order placed" },
];

const eventDates = {
  month: ["Aug 20, 2:05 PM", "Aug 20, 9:40 AM", "Aug 19, 4:30 PM"],
  none: ["Aug 20, 2026, 2:05 PM", "Aug 20, 2026, 9:40 AM", "Aug 19, 2026, 4:30 PM"],
};

export const renderTimelineMarkup = (
  props: StaticContract<typeof spec>,
  container: HTMLElement,
) => {
  const dispose = renderMarkup(spec)(props, container);
  const { groupBy = "day" } = props;
  if (groupBy === "day") return dispose;
  const root = container.lastElementChild!;
  const [first, second] = root.querySelectorAll(".culmen-timeline__group");
  const list = first!.querySelector("ol")!;
  list.append(...second!.querySelectorAll("li"));
  second!.remove();
  root.querySelectorAll("li time").forEach((time, index) => {
    time.textContent = eventDates[groupBy][index]!;
  });
  const heading = root.querySelector(".culmen-timeline__heading")!;
  if (groupBy === "none") {
    heading.remove();
    list.removeAttribute("aria-labelledby");
  } else {
    heading.textContent = "August 2026";
    heading.setAttribute("datetime", "2026-08");
  }
  return dispose;
};

export function describeTimeline(render: Render) {
  const mount = describeStatic(spec, render, {}, renderTimelineMarkup);

  describe("Timeline", () => {
    test("names the list of each day after its date and keeps the order of events", () => {
      const lists = [...mount().querySelectorAll("ol")].map((list) => [
        document.getElementById(list.getAttribute("aria-labelledby")!)!.textContent,
        [...list.querySelectorAll(".culmen-timeline__title")].map((title) => title.textContent),
      ]);
      expect(lists).toEqual([
        ["Thursday, August 20, 2026", ["Delivered", "Delivery failed"]],
        ["Wednesday, August 19, 2026", ["Order placed"]],
      ]);
    });

    test("gives every tone its own marker shape", () => {
      const shapes = [...mount().querySelectorAll(".culmen-timeline__marker")].map((marker) => {
        const { borderRadius, backgroundColor } = getComputedStyle(marker);
        return `${borderRadius} ${backgroundColor === "rgba(0, 0, 0, 0)"}`;
      });
      expect(new Set(shapes).size).toBe(3);
    });

    test("adds no tab stop", () => {
      const root = mount();
      expect(root.querySelectorAll("a, button, [tabindex]")).toHaveLength(0);
    });
  });
}
