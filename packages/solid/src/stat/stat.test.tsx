import "@culmen/css/stat.css";
import { drawnIcon } from "@culmen/conformance/markup";
import { describeStat, statFixture } from "@culmen/conformance/stat";
import { render } from "@solidjs/web";
import { flush, omit } from "solid-js";
import { expect, test } from "vitest";
import { Stat } from "./stat.tsx";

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
