import "@culmen/tokens/theme.css";
import "./alert-dialog.css";
import "./dialog.css";
import "./drawer.css";
import "./popover.css";
import type { ComponentSpec } from "@culmen/core";
import { animationsDone, expectNoAxeViolations } from "@culmen/conformance/overlay";
import alertDialog from "@culmen/core/specs/alert-dialog";
import dialog from "@culmen/core/specs/dialog";
import drawer from "@culmen/core/specs/drawer";
import popover from "@culmen/core/specs/popover";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

beforeEach(async () => {
  document.body.classList.add("culmen");
  await page.viewport(1280, 800);
});

afterEach(async () => {
  document.body.replaceChildren();
  delete document.body.dataset.mode;
  await page.viewport(414, 896);
});

const open = async (
  { markup }: ComponentSpec,
  place = "",
  change?: (panel: HTMLElement) => void,
) => {
  const host = document.createElement("main");
  host.style.cssText = place;
  host.innerHTML = markup.withoutScript!;
  const [trigger, panel] = host.children as unknown as [HTMLButtonElement, HTMLElement];
  change?.(panel);
  document.body.append(host);
  await userEvent.click(trigger);
  await animationsDone();
  return { trigger, panel };
};

const isShown = (panel: HTMLElement) => panel.matches(":modal, :popover-open");

describe.each([dialog, alertDialog, drawer] as ComponentSpec[])(
  "$name without a script",
  (spec) => {
    test.each(["light", "dark"])("opens as a modal and passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const { panel } = await open(spec);
      expect(panel.matches(":modal")).toBe(true);
      expect(panel.contains(document.activeElement)).toBe(true);
      await expectNoAxeViolations();
    });

    test("closes with Escape and gives the focus back", async () => {
      const { trigger, panel } = await open(spec);
      await userEvent.keyboard("{Escape}");
      expect(isShown(panel)).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    test("closes with its own button", async () => {
      const { panel } = await open(spec);
      await userEvent.click(panel.querySelector("[command='close']")!);
      expect(isShown(panel)).toBe(false);
    });

    test(`${spec === alertDialog ? "stays open" : "closes"} on a press outside`, async () => {
      const { panel } = await open(spec);
      await userEvent.click(document.documentElement, { position: { x: 5, y: 5 } });
      expect(isShown(panel)).toBe(spec === alertDialog);
    });
  },
);

test("a Dialog without a script sits in the middle of the screen", async () => {
  const { panel } = await open(dialog);
  const { left, right, top, bottom } = panel.getBoundingClientRect();
  expect(left).toBeCloseTo(document.documentElement.clientWidth - right, 0);
  expect(top).toBeCloseTo(document.documentElement.clientHeight - bottom, 0);
});

test.each(drawer.props.side.type)("a Drawer without a script sits at the %s", async (side) => {
  const { panel } = await open(drawer, "", (element) => {
    element.dataset.side = side;
  });
  const { left, right, top, bottom } = panel.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const space = { left, top, right: clientWidth - right, bottom: clientHeight - bottom };
  expect(space[side]).toBeLessThan(10);
  expect(Math.max(...Object.values(space))).toBeGreaterThan(100);
});

const middle = "position: fixed; inset: 50% auto auto 50%";

describe("Popover without a script", () => {
  test("opens beside its button, closes on a press outside and passes axe", async () => {
    const { panel } = await open(popover, middle);
    expect(isShown(panel)).toBe(true);
    await expectNoAxeViolations();
    await userEvent.click(document.documentElement, { position: { x: 5, y: 5 } });
    expect(isShown(panel)).toBe(false);
  });

  test.each(
    popover.props.side.type.flatMap((side) =>
      popover.props.align.type.map((align) => [side, align] as const),
    ),
  )("sits at the %s, aligned to the %s", async (side, align) => {
    const { trigger, panel } = await open(popover, middle, (element) => {
      element.dataset.side = side;
      element.dataset.align = align;
    });
    const [near, own] = [trigger, panel].map((element) => element.getBoundingClientRect());
    const gap = {
      bottom: own!.top - near!.bottom,
      top: near!.top - own!.bottom,
      left: near!.left - own!.right,
      right: own!.left - near!.right,
    };
    expect(gap[side]).toBeCloseTo(4, 0);
    const [from, to] =
      side === "top" || side === "bottom"
        ? (["left", "right"] as const)
        : (["top", "bottom"] as const);
    const off = {
      start: own![from] - near![from],
      end: own![to] - near![to],
      center: (own![from] + own![to] - near![from] - near![to]) / 2,
    };
    expect(off[align]).toBeCloseTo(0, 0);
  });

  test("moves to the other side where there is no room", async () => {
    const { trigger, panel } = await open(popover, "position: fixed; inset: auto 0 0 auto");
    const [near, own] = [trigger, panel].map((element) => element.getBoundingClientRect());
    expect(own!.bottom).toBeLessThanOrEqual(near!.top);
    expect(own!.right).toBeCloseTo(near!.right, 0);
  });
});
