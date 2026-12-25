import type { ChangeDetails } from "@culmen/core";
import spec from "@culmen/core/specs/coachmark";
import { describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { describeStatic, type StaticContract } from "./static.ts";

type Change = (value: boolean, details: ChangeDetails) => void;

export interface CoachmarkContract extends StaticContract<typeof spec> {
  title: string;
  description: string;
  button?: string;
  action?: string;
  onAction?: () => void;
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: Change;
  seen?: boolean;
  defaultSeen?: boolean;
  onSeenChange?: Change;
  id?: string;
  "data-testid"?: string;
}

export type Render = (props: CoachmarkContract, container: HTMLElement) => () => void;

const fixture: CoachmarkContract = {
  children: "Reports",
  title: "Export to a file",
  description: "Send a report to people outside the app.",
};

const dot = (root: Element) => root.querySelector<HTMLElement>(".culmen-coachmark__trigger")!;
const card = () => document.querySelector<HTMLElement>(".culmen-coachmark__card");
const press = (name: string) => userEvent.click(page.getByRole("button", { name, exact: true }));
const button = (name: string) => page.getByRole("button", { name, exact: true }).element();

export function describeCoachmark(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, CoachmarkContract>(
    spec,
    render,
    fixture,
    ({ children, class: className }, container) =>
      renderMarkup(spec)({ children, ...(className && { class: className }) }, container),
  );

  test.runIf(scripted)("forwards an id and data attributes to the root", () => {
    const root = mount({ id: "export-mark", "data-testid": "part" });
    expect(root.id).toBe("export-mark");
    expect(root.dataset["testid"]).toBe("part");
  });

  const openByKeyboard = async (props: Partial<CoachmarkContract> = {}) => {
    const root = mount({ button: "Export", ...props });
    button("Export").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(dot(root));
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => document.activeElement?.textContent).toBe("Got it");
    return root;
  };

  describe("Coachmark at rest", () => {
    test("puts a target of 24 pixels on the corner of its part", () => {
      const root = mount();
      const part = root.getBoundingClientRect();
      const box = dot(root).getBoundingClientRect();
      expect([box.width, box.height]).toEqual([24, 24]);
      expect(box.left + 12).toBeCloseTo(part.right, 0);
      expect(box.top + 12).toBeCloseTo(part.top, 0);
    });

    test("pulses for less than five seconds", () => {
      const style = getComputedStyle(
        dot(mount()).querySelector(".culmen-coachmark__mark")!,
        "::before",
      );
      const seconds =
        parseFloat(style.animationDuration) * parseFloat(style.animationIterationCount);
      expect(seconds).toBeGreaterThan(0);
      expect(seconds).toBeLessThan(5);
    });
  });

  describe.runIf(scripted)("Coachmark behavior", () => {
    test("comes after its part, opens a named card and passes axe", async () => {
      const root = await openByKeyboard();
      expect(dot(root).getAttribute("aria-expanded")).toBe("true");
      expect(card()!.getAttribute("role")).toBe(spec.a11y.role);
      expect(card()).toHaveAccessibleName(fixture.title);
      expect(card()).toHaveAccessibleDescription(fixture.description);
      await expectNoAxeViolations();
      expect(card()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        root.getBoundingClientRect().bottom,
      );
    });

    test.each([
      ["close-press", () => userEvent.keyboard("{Enter}")],
      ["escape-key", () => userEvent.keyboard("{Escape}")],
      ["trigger-press", () => press(`New: ${fixture.title}`)],
    ] as const)("takes the dot away and gives its part the focus on %s", async (reason, close) => {
      const onOpenChange = vi.fn<Change>();
      const onSeenChange = vi.fn<Change>();
      const root = await openByKeyboard({ onOpenChange, onSeenChange });
      await close();
      await expect.poll(card).toBeNull();
      expect(root.hasAttribute("data-seen")).toBe(true);
      expect(dot(root)).not.toBeVisible();
      expect(document.activeElement).toBe(button("Export"));
      expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.reason])).toEqual([
        [true, "trigger-press"],
        [false, reason],
      ]);
      expect(onSeenChange.mock.calls.map(([seen, details]) => [seen, details.reason])).toEqual([
        [true, reason],
      ]);
    });

    test("leaves the focus on what a person presses outside the card", async () => {
      const onSeenChange = vi.fn<Change>();
      const other = document.createElement("button");
      other.textContent = "Other";
      other.style.cssText = "position: fixed; inset-block-end: 0; inset-inline-end: 0";
      await openByKeyboard({ onSeenChange });
      document.body.append(other);
      await userEvent.click(other);
      await expect.poll(card).toBeNull();
      expect(document.activeElement).toBe(other);
      expect(onSeenChange).toHaveBeenCalledOnce();
    });

    test("keeps the dot and gives it the focus when the app refuses", async () => {
      const root = await openByKeyboard({ onSeenChange: (_, { cancel }) => cancel() });
      await userEvent.keyboard("{Escape}");
      await expect.poll(card).toBeNull();
      expect(dot(root)).toBeVisible();
      expect(document.activeElement).toBe(dot(root));
    });

    test("stays open when the app refuses to close it", async () => {
      const onSeenChange = vi.fn<Change>();
      await openByKeyboard({
        onSeenChange,
        onOpenChange: (open, { cancel }) => {
          if (!open) cancel();
        },
      });
      await userEvent.keyboard("{Escape}");
      await userEvent.keyboard("{Enter}");
      expect(card()!.matches(":popover-open")).toBe(true);
      expect(onSeenChange).not.toHaveBeenCalled();
    });

    test("gives its part the focus before an action goes on, and closes", async () => {
      const onSeenChange = vi.fn<Change>();
      const onAction = vi.fn();
      const root = await openByKeyboard({ action: "Show me", onAction, onSeenChange });
      await press("Show me");
      await expect.poll(card).toBeNull();
      expect(onAction).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(button("Export"));
      expect(root.hasAttribute("data-seen")).toBe(true);
      expect(onSeenChange.mock.calls.map(([, { reason }]) => reason)).toEqual(["action-press"]);
    });

    test("leaves the focus in the card when the app refuses to close it for an action", async () => {
      await openByKeyboard({
        action: "Show me",
        onOpenChange: (open, { cancel }) => {
          if (!open) cancel();
        },
      });
      await press("Show me");
      expect(card()!.contains(document.activeElement)).toBe(true);
    });

    test("opens once when a person presses again while the card loads", async () => {
      const onSeenChange = vi.fn<Change>();
      const root = mount({ onSeenChange });
      dot(root).click();
      await Promise.resolve();
      dot(root).click();
      await expect.poll(card).not.toBeNull();
      expect(onSeenChange).not.toHaveBeenCalled();
    });

    test("gives the wrapper the focus when its part has no control", async () => {
      const root = mount();
      await press(`New: ${fixture.title}`);
      await expect.poll(card).not.toBeNull();
      await press("Got it");
      await expect.poll(card).toBeNull();
      expect(document.activeElement).toBe(root);
    });

    test("shows no dot and no card once seen, and takes another name for the dot", async () => {
      const seen = mount({ defaultSeen: true, defaultOpen: true });
      expect(dot(seen)).not.toBeVisible();
      expect(dot(mount({ label: "What is new here" }))).toHaveAccessibleName("What is new here");
      mount({ defaultOpen: true });
      await expect.poll(card).not.toBeNull();
      expect(document.querySelectorAll(".culmen-coachmark__card")).toHaveLength(1);
    });
  });
}
