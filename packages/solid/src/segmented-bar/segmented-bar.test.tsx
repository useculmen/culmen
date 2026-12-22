import "@culmen/css/segmented-bar.css";
import { describeSegmentedBar, segmentedBarFixture } from "@culmen/conformance/segmented-bar";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { SegmentedBar } from "./segmented-bar.tsx";

describeSegmentedBar((props, container) => {
  const dispose = render(() => <SegmentedBar {...segmentedBarFixture} {...props} />, container);
  flush();
  return dispose;
});

test("fills the bar when the parts pass max, and skips a value that is not a number", () => {
  const dispose = render(
    () => (
      <SegmentedBar
        aria-label="Budget"
        max={10}
        remainderLabel="Left"
        segments={[
          { label: "Spent", value: 15 },
          { label: "Planned", value: 5 },
          { label: "Rent", value: Number.NaN },
        ]}
      />
    ),
    document.body,
  );
  flush();
  const segments = [...document.querySelectorAll<HTMLElement>(".culmen-segmented-bar__segment")];
  expect(segments.map((segment) => segment.style.inlineSize)).toEqual(["75%", "25%"]);
  expect(document.querySelector("[data-remainder]")!.textContent).toBe("Left0");
  expect(document.querySelectorAll("li")[2]!.textContent).toBe("RentUnknown");
  dispose();
});

test("fills the whole track without max and leaves out a part that is zero", () => {
  const dispose = render(
    () => (
      <SegmentedBar
        aria-label="Plan"
        segments={[
          { label: "Used", value: 3 },
          { label: "Reserved", value: 0 },
          { label: "Free", value: 1 },
        ]}
      />
    ),
    document.body,
  );
  flush();
  const segments = [...document.querySelectorAll<HTMLElement>(".culmen-segmented-bar__segment")];
  expect(segments.map((segment) => [segment.dataset["series"], segment.style.inlineSize])).toEqual([
    ["1", "75%"],
    ["3", "25%"],
  ]);
  expect(document.querySelectorAll("li")).toHaveLength(3);
  dispose();
});
