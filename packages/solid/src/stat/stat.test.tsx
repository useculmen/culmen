import "@culmen/css/stat.css";
import { drawnIcon } from "@culmen/conformance/markup";
import { describeStat, statFixture } from "@culmen/conformance/stat";
import { render } from "@solidjs/web";
import { flush, omit } from "solid-js";
import { describe, expect, test } from "vitest";
import { Stat } from "./stat.tsx";

describe("whole", () => {
  describeStat((props, container) => {
    const dispose = render(() => <Stat {...props} {...statFixture} />, container);
    flush();
    return dispose;
  });
});

describe("parts", () => {
  describeStat((props, container) => {
    const rest = omit(props, "href");
    const dispose = render(
      () => (
        <Stat.Root {...rest}>
          <Stat.Label href={props.href}>{statFixture.label}</Stat.Label>
          <Stat.Value>{statFixture.value}</Stat.Value>
          <Stat.Change>{statFixture.change}</Stat.Change>
        </Stat.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

test("draws a whole stat without a change, and with its trend", () => {
  const dispose = render(
    () => (
      <>
        <Stat label="Orders" value={312} />
        <Stat label="Refunds" value="$1,120" change="Up 3.1%" trend="up" />
      </>
    ),
    document.body,
  );
  flush();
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
  const dispose = render(
    () => (
      <Stat.Root tone="negative">
        <Stat.Change trend={trend}>{statFixture.change}</Stat.Change>
      </Stat.Root>
    ),
    document.body,
  );
  flush();
  const change = document.querySelector(".culmen-stat__change")!;
  expect(change.textContent).toBe(statFixture.change);
  expect(change.querySelector(".culmen-stat__icon")).toHaveAttribute("aria-hidden", "true");
  expect(drawnIcon(change)).toBe(icon);
  dispose();
});
