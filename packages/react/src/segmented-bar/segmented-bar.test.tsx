import "@culmen/css/segmented-bar.css";
import { describeSegmentedBar, segmentedBarFixture } from "@culmen/conformance/segmented-bar";
import { expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { SegmentedBar } from "./segmented-bar.tsx";

describeSegmentedBar(({ class: className, ...props }, container) =>
  mount(<SegmentedBar {...segmentedBarFixture} {...props} className={className} />, container),
);

test("fills the bar when the parts pass max, and skips a value that is not a number", () => {
  const dispose = mount(
    <SegmentedBar
      aria-label="Budget"
      max={10}
      remainderLabel="Left"
      segments={[
        { label: "Spent", value: 15 },
        { label: "Planned", value: 5 },
        { label: "Rent", value: Number.NaN },
      ]}
    />,
    document.body,
  );
  const segments = [...document.querySelectorAll<HTMLElement>(".culmen-segmented-bar__segment")];
  expect(segments.map((segment) => segment.style.inlineSize)).toEqual(["75%", "25%"]);
  expect(document.querySelector("[data-remainder]")!.textContent).toBe("Left0");
  expect(document.querySelectorAll("li")[2]!.textContent).toBe("RentUnknown");
  dispose();
});

test("fills the whole track without max and leaves out a part that is zero", () => {
  const dispose = mount(
    <SegmentedBar
      aria-label="Plan"
      segments={[
        { label: "Used", value: 3 },
        { label: "Reserved", value: 0 },
        { label: "Free", value: 1 },
      ]}
    />,
    document.body,
  );
  const segments = [...document.querySelectorAll<HTMLElement>(".culmen-segmented-bar__segment")];
  expect(segments.map((segment) => [segment.dataset["series"], segment.style.inlineSize])).toEqual([
    ["1", "75%"],
    ["3", "25%"],
  ]);
  expect(document.querySelectorAll("li")).toHaveLength(3);
  dispose();
});
