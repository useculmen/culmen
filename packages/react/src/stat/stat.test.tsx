import "@culmen/css/stat.css";
import { drawnIcon } from "@culmen/conformance/markup";
import { describeStat, statFixture } from "@culmen/conformance/stat";
import { describe, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Stat } from "./index.ts";

describe("whole", () => {
  describeStat(({ class: className, ...props }, container) =>
    mount(<Stat {...props} className={className} {...statFixture} />, container),
  );
});

describe("parts", () => {
  describeStat(({ class: className, href, ...props }, container) =>
    mount(
      <Stat.Root {...props} className={className}>
        <Stat.Label href={href}>{statFixture.label}</Stat.Label>
        <Stat.Value>{statFixture.value}</Stat.Value>
        <Stat.Change>{statFixture.change}</Stat.Change>
      </Stat.Root>,
      container,
    ),
  );
});

test("draws a whole stat without a change, and with its trend", () => {
  const dispose = mount(
    <>
      <Stat label="Orders" value={312} />
      <Stat label="Refunds" value="$1,120" change="Up 3.1%" trend="up" />
    </>,
    document.body,
  );
  const [orders, refunds] = document.querySelectorAll(".culmen-stat");
  expect(orders!.textContent).toBe("Orders312");
  expect(orders!.querySelector(".culmen-stat__change")).toBeNull();
  expect(drawnIcon(refunds!)).toBe("trending-up");
  dispose();
});

test.each([
  ["up", "trending-up"],
  ["down", "trending-down"],
] as const)("leads a change with trend %s by its icon, whatever the tone", (trend, icon) => {
  const dispose = mount(
    <Stat.Root tone="negative">
      <Stat.Change trend={trend}>{statFixture.change}</Stat.Change>
    </Stat.Root>,
    document.body,
  );
  const change = document.querySelector(".culmen-stat__change")!;
  expect(change.textContent).toBe(statFixture.change);
  expect(change.querySelector(".culmen-stat__icon")).toHaveAttribute("aria-hidden", "true");
  expect(drawnIcon(change)).toBe(icon);
  dispose();
});
