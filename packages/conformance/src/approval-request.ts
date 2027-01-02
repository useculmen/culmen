import "@culmen/tokens/theme.css";
import type { ApprovalDecision, ApprovalOption } from "@culmen/core/engines/runs";
import spec from "@culmen/core/specs/approval-request";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { submitsAround } from "./command-enter.ts";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface ApprovalRequestContract extends SpecProps<typeof spec> {
  title: string;
  action?: string;
  actionLanguage?: string;
  approveLabel: string;
  denyLabel: string;
  undoLabel?: string;
  outsideContent?: readonly string[];
  targetLabel?: string;
  reviseLabel?: string;
  alwaysAllowLabel?: string;
  neverAllowLabel?: string;
  rule?: string;
  class?: string;
  options?: readonly ApprovalOption[];
  decision?: ApprovalDecision;
  onApprove?: (action: string | undefined, optionId?: string) => void;
  onDeny?: (optionId?: string) => void;
  onRevise?: (optionId?: string) => void;
  onAlwaysAllow?: () => void;
  onNeverAllow?: () => void;
  onRetry?: () => void;
  children: string;
}

export type Render = (props: ApprovalRequestContract, container: HTMLElement) => () => void;

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 24rem; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

const box = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
};

const partOf = (root: Element, part: string) =>
  root.querySelector<HTMLElement>(`.culmen-approval-request__${part}`);

const outsideText = (root: Element) =>
  root.querySelector(".culmen-approval-request__outside")?.textContent;

const targetLabels = {
  outdated:
    "You can't allow this, because what it is about has changed. Ask the agent to check it again.",
  missing: "You can't allow this, because what it is about is gone.",
  unknown: "What this is about can't be checked here. It may have changed.",
};

const statusLabels = {
  open: undefined,
  sending: "Sending your answer.",
  failed: "The agent did not get your answer.",
};

const defaults = (given: Partial<ApprovalRequestContract>): ApprovalRequestContract => ({
  title: "Allow write_file to run?",
  approveLabel: "Allow",
  denyLabel: "Deny",
  reviseLabel: "Request changes",
  ...(given.undo === "possible" ? { undoLabel: "This can be undone." } : {}),
  ...(given.undo === "impossible" ? { undoLabel: "This cannot be undone." } : {}),
  ...(given.targetStatus && given.targetStatus !== "current"
    ? { targetLabel: targetLabels[given.targetStatus] }
    : {}),
  children: "Writes src/tabs.tsx, replacing 42 lines.",
  ...(given.risk === "high" || (given.targetStatus ?? "current") !== "current"
    ? {}
    : { alwaysAllowLabel: "Always allow" }),
  ...given,
});

export function describeApprovalRequest(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<ApprovalRequestContract> = {}) => {
    const element = host();
    disposers.push(render(defaults(overrides), element));
    const root = element.querySelector<HTMLElement>(".culmen-approval-request")!;
    const button = (part: string) =>
      root.querySelector<HTMLButtonElement>(`.culmen-approval-request__${part}`)!;
    return {
      root,
      approve: button("approve"),
      deny: button("deny"),
      revise: button("revise"),
      always: button("always"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec);

  describe.each(["light", "dark"])("ApprovalRequest in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("ApprovalRequest spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderMarkup(spec)(
            {
              ...defaults(props),
              statusLabel: scripted ? statusLabels[props.status ?? "open"] : undefined,
            },
            expected,
          ),
        );
        root.querySelector(".culmen-approval-request__reserve")?.remove();
        for (const button of root.querySelectorAll("button"))
          button.removeAttribute("aria-disabled");
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("is a region named by its title, which announces itself", () => {
      const { root } = mount();
      const title = document.getElementById(root.getAttribute("aria-labelledby")!)!;
      expect(title.textContent).toBe("Allow write_file to run?");
      expect(title.getAttribute("role")).toBe("status");
      expect(root.dataset.risk).toBe(spec.props.risk.default);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-approval" });
      expect(root.classList.contains("culmen-approval-request")).toBe(true);
      expect(root.classList.contains("app-approval")).toBe(true);
    });

    test("never takes focus when it appears", () => {
      const field = document.createElement("textarea");
      field.setAttribute("aria-label", "Prompt");
      document.body.append(field);
      field.focus();
      mount();
      expect(document.activeElement).toBe(field);
    });

    test("marks a high-risk request with a shape as well as color", () => {
      const [low, high] = (["low", "high"] as const).map(
        (risk) =>
          getComputedStyle(mount({ risk }).root.querySelector(".culmen-approval-request__icon")!)
            .display,
      );
      expect(low).toBe("none");
      expect(high).not.toBe("none");
    });

    test("meets the 24 by 24 CSS pixel target size on every button", () => {
      const { approve, deny, revise, always } = mount();
      for (const button of [approve, deny, revise, always]) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe.runIf(scripted)("ApprovalRequest behavior", () => {
    test("reports allow, deny, request changes and always allow from their buttons", async () => {
      const onApprove = vi.fn();
      const onDeny = vi.fn();
      const onRevise = vi.fn();
      const onAlwaysAllow = vi.fn();
      const { approve, deny, revise, always } = mount({
        onApprove,
        onDeny,
        onRevise,
        onAlwaysAllow,
      });
      await userEvent.click(approve);
      await userEvent.click(deny);
      await userEvent.click(revise);
      await userEvent.click(always);
      expect(onApprove).toHaveBeenCalledOnce();
      expect(onDeny).toHaveBeenCalledOnce();
      expect(onRevise).toHaveBeenCalledOnce();
      expect(onAlwaysAllow).toHaveBeenCalledOnce();
    });

    test("asks for a second press before it allows a high-risk action", async () => {
      const onApprove = vi.fn();
      const { root, approve } = mount({ risk: "high", onApprove });
      await userEvent.click(approve);
      expect(onApprove).not.toHaveBeenCalled();
      await expect.poll(() => approve.textContent).toBe("Confirm: Allow");
      expect(root.hasAttribute("data-confirming")).toBe(true);
      expect(root.querySelector('[role="status"]')!.textContent).toBe(
        "Allow write_file to run? Check the details, then confirm.",
      );
      await userEvent.click(approve);
      expect(onApprove).toHaveBeenCalledOnce();
    });

    test("fills a high-risk Allow only while it asks for the second press", async () => {
      const { root, approve } = mount({ risk: "high" });
      const probe = document.createElement("span");
      probe.style.background = "var(--culmen-color-danger-bg)";
      root.append(probe);
      const filled = getComputedStyle(probe).backgroundColor;
      expect(getComputedStyle(approve).backgroundColor).not.toBe(filled);
      await userEvent.click(approve);
      await expect.poll(() => getComputedStyle(approve).backgroundColor).toBe(filled);
      approve.blur();
      await userEvent.unhover(approve);
      await expect.poll(() => getComputedStyle(approve).backgroundColor).not.toBe(filled);
    });

    test("does not take a double click or a held Enter as the second press", async () => {
      const onApprove = vi.fn();
      const { approve } = mount({ risk: "high", onApprove });
      await userEvent.dblClick(approve);
      await userEvent.keyboard("{Tab}");
      await expect.poll(() => approve.textContent).toBe("Allow");
      approve.focus();
      await userEvent.keyboard("{Enter>5/}");
      expect(onApprove).not.toHaveBeenCalled();
    });

    test("keeps the button in place while it waits for the second press", async () => {
      const { root, approve } = mount({ risk: "high" });
      root.parentElement!.style.inlineSize = "16rem";
      const before = [box(root), box(approve)];
      await userEvent.click(approve);
      await expect.poll(() => root.hasAttribute("data-confirming")).toBe(true);
      expect([box(root), box(approve)]).toEqual(before);
    });

    test("goes back to the first press when focus leaves the button", async () => {
      const { root, approve } = mount({ risk: "high" });
      await userEvent.click(approve);
      await expect.poll(() => root.hasAttribute("data-confirming")).toBe(true);
      await userEvent.keyboard("{Tab}");
      await expect.poll(() => approve.textContent).toBe("Allow");
      expect(root.hasAttribute("data-confirming")).toBe(false);
    });

    test("offers no standing permission for a high-risk request", () => {
      const { always } = mount({ risk: "high", alwaysAllowLabel: "Always allow" });
      expect(always).toBeNull();
    });

    test("lists what the agent read from outside on a high-risk request only", () => {
      const outsideContent = ["bill.pdf", "example.com"];
      expect(outsideText(mount({ risk: "high", outsideContent }).root)).toBe(
        "Since your last prompt, the agent read: bill.pdf and example.com",
      );
      expect(outsideText(mount({ risk: "high", outsideContent: [] }).root)).toBeUndefined();
      expect(outsideText(mount({ risk: "low", outsideContent }).root)).toBeUndefined();
    });

    test.each(["outdated", "missing"] as const)(
      "refuses to allow a request whose target is %s, and says why",
      async (targetStatus) => {
        const onApprove = vi.fn();
        const onDeny = vi.fn();
        const { approve, deny, always } = mount({
          targetStatus,
          onApprove,
          onDeny,
          alwaysAllowLabel: "Always allow",
        });
        approve.focus();
        expect(document.activeElement).toBe(approve);
        await userEvent.keyboard("{Enter}");
        await userEvent.keyboard("{Enter}");
        expect(onApprove).not.toHaveBeenCalled();
        expect(approve.getAttribute("aria-disabled")).toBe("true");
        const reason = document.getElementById(approve.getAttribute("aria-describedby")!)!;
        expect(reason.textContent).toBe(targetLabels[targetStatus]);
        expect(always).toBeNull();
        await userEvent.click(deny);
        expect(onDeny).toHaveBeenCalledOnce();
      },
    );

    test("asks for a second press when the target cannot be checked", async () => {
      const onApprove = vi.fn();
      const { approve, always } = mount({
        targetStatus: "unknown",
        onApprove,
        alwaysAllowLabel: "Always allow",
      });
      expect(always).toBeNull();
      await userEvent.click(approve);
      expect(onApprove).not.toHaveBeenCalled();
      await expect.poll(() => approve.textContent).toBe("Confirm: Allow");
      await userEvent.click(approve);
      expect(onApprove).toHaveBeenCalledOnce();
    });

    test("shows the exact action, and writes out what a person cannot see", async () => {
      const action = "rm -rf ./cache\u202E # \u2066only old files";
      const { root, approve, always } = mount({
        action,
        actionLanguage: "sh",
        title: "Allow r\u200Bun to run?",
        alwaysAllowLabel: "Always allow",
      });
      const code = root.querySelector(".culmen-approval-request__action code")!;
      expect(code.textContent).toBe(action);
      const shown = [...root.querySelectorAll<HTMLElement>("[data-code]")];
      expect(shown.map(({ dataset }) => dataset.code)).toEqual(["U+200B", "U+202E", "U+2066"]);
      for (const mark of shown) {
        expect(getComputedStyle(mark, "::before").content).toBe(`"${mark.dataset.code}"`);
        expect(getComputedStyle(mark).unicodeBidi).toBe("isolate");
      }
      const note = root.querySelector(".culmen-approval-request__hidden")!;
      expect(note.textContent).toContain("normally invisible");
      expect(approve.getAttribute("aria-describedby")).toBe(note.id);
      expect(always).toBeNull();
      expect((await axe.run(root)).violations).toEqual([]);
    });

    test("offers a lasting choice with the rule it covers", async () => {
      const onNeverAllow = vi.fn();
      const given = {
        rule: "git push to any branch",
        alwaysAllowLabel: "Always allow",
        onNeverAllow,
      };
      const { root, always } = mount(given);
      const rule = partOf(root, "rule")!;
      expect(rule.textContent).toBe("A lasting choice applies to: git push to any branch");
      expect(always.getAttribute("aria-describedby")).toBe(rule.id);
      expect(partOf(root, "never")!.getAttribute("aria-describedby")).toBe(rule.id);
      await userEvent.click(partOf(root, "never")!);
      expect(onNeverAllow).toHaveBeenCalledOnce();
      const risky = mount({ ...given, risk: "high" });
      expect(risky.always).toBeNull();
      expect(partOf(risky.root, "never")).not.toBeNull();
      const { onNeverAllow: _, ...withoutNever } = given;
      expect(partOf(mount({ ...withoutNever, risk: "high" }).root, "rule")).toBeNull();
    });

    test("lets the person change the action, and shows it exactly before it is allowed", async () => {
      const onApprove = vi.fn();
      const { root, approve } = mount({
        action: "rm -rf ./build",
        editable: true,
        alwaysAllowLabel: "Always allow",
        onApprove,
      });
      const press = async (name: string) => {
        const buttons = [...root.querySelectorAll("button")];
        await userEvent.click(buttons.find(({ textContent }) => textContent === name)!);
      };
      await press("Edit");
      const field = root.querySelector("textarea")!;
      expect(document.activeElement).toBe(field);
      await userEvent.fill(field, "rm -rf ./build/cache\u200B");
      expect((await axe.run(root)).violations).toEqual([]);
      expect(approve.getAttribute("aria-disabled")).toBe("true");
      approve.click();
      expect(onApprove).not.toHaveBeenCalled();
      await press("Done");
      await expect.poll(() => root.querySelector("textarea")).toBeNull();
      expect(document.activeElement!.textContent).toBe("Edit");
      expect(root.textContent).toContain("You changed this.");
      expect(root.querySelector("[data-code]")!.getAttribute("data-code")).toBe("U+200B");
      expect(partOf(root, "always")).toBeNull();
      await press("Allow");
      expect(onApprove.mock.lastCall![0]).toBe("rm -rf ./build/cache\u200B");
      await press("Use the original");
      await press("Allow");
      expect(onApprove.mock.lastCall![0]).toBe("rm -rf ./build");
    });

    test("neither allows nor submits a form around it from the field of the action", async () => {
      const onApprove = vi.fn();
      const { root } = mount({ action: "rm -rf ./build", editable: true, onApprove });
      const buttons = [...root.querySelectorAll("button")];
      await userEvent.click(buttons.find(({ textContent }) => textContent === "Edit")!);
      expect(await submitsAround(root, root.querySelector("textarea")!)).toBe(0);
      expect(onApprove).not.toHaveBeenCalled();
    });

    test("offers the agent's own answers, and says which one was pressed", async () => {
      const onApprove = vi.fn();
      const onDeny = vi.fn();
      const onRevise = vi.fn();
      const { root } = mount({
        action: "git push",
        rule: "git push to any branch",
        options: [
          { id: "always", label: "Always push", decision: "approve", lasting: true },
          { id: "main", label: "Push to main", decision: "approve" },
          { id: "branch", label: "Push to a branch", decision: "approve" },
          { id: "ask", label: "Change it", decision: "revise" },
          { id: "never", label: "Never push", decision: "deny", lasting: true },
        ],
        onApprove,
        onDeny,
        onRevise,
      });
      const buttons = [
        ...root.querySelectorAll<HTMLButtonElement>(".culmen-approval-request__actions button"),
      ];
      expect(buttons.map((button) => button.textContent)).toEqual([
        "Push to main",
        "Push to a branch",
        "Deny",
        "Change it",
        "Always push",
        "Never push",
      ]);
      for (const button of buttons) await userEvent.click(button);
      expect(onApprove.mock.calls).toEqual([
        ["git push", "main"],
        ["git push", "branch"],
        ["git push", "always"],
      ]);
      expect(onDeny.mock.calls.map(([id]) => id)).toEqual([undefined, "never"]);
      expect(onRevise.mock.calls).toEqual([["ask"]]);
    });

    test("confirms only the answer that was pressed first, and hides a lasting one", async () => {
      const onApprove = vi.fn();
      const { root } = mount({
        risk: "high",
        options: [
          { id: "main", label: "Push to main", decision: "approve" },
          { id: "branch", label: "Push to a branch", decision: "approve" },
          { id: "always", label: "Always push", decision: "approve", lasting: true },
        ],
        onApprove,
      });
      const [main, branch] = root.querySelectorAll<HTMLButtonElement>(
        ".culmen-approval-request__approve",
      );
      expect(partOf(root, "always")).toBeNull();
      await userEvent.click(main!);
      await expect.poll(() => main!.textContent).toBe("Confirm: Push to main");
      await userEvent.click(branch!);
      await expect.poll(() => branch!.textContent).toBe("Confirm: Push to a branch");
      expect(main!.textContent).toBe("Push to main");
      expect(onApprove).not.toHaveBeenCalled();
      await userEvent.click(branch!);
      expect(onApprove.mock.calls.map(([, id]) => id)).toEqual(["branch"]);
    });

    test("takes no second answer while the first is on its way", () => {
      const onApprove = vi.fn();
      const onDeny = vi.fn();
      const { root, approve, deny } = mount({ status: "sending", onApprove, onDeny });
      approve.click();
      deny.click();
      expect(partOf(root, "status")!.textContent).toBe("Sending your answer.");
      expect([onApprove.mock.calls, onDeny.mock.calls]).toEqual([[], []]);
    });

    test("sends an answer again that did not arrive, and no other", async () => {
      const onApprove = vi.fn();
      const onDeny = vi.fn();
      const onRetry = vi.fn();
      const { root, approve, deny } = mount({
        status: "failed",
        decision: "deny",
        onApprove,
        onDeny,
        onRetry,
      });
      expect(partOf(root, "status")!.textContent).toBe(
        "You denied this, but the agent did not get your answer.",
      );
      approve.click();
      deny.click();
      expect([onApprove.mock.calls, onDeny.mock.calls]).toEqual([[], []]);
      await userEvent.click(partOf(root, "retry")!);
      expect(onRetry).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(partOf(root, "status"));
    });

    test("an action cannot be edited while its answer can be sent again", () => {
      const failed = {
        status: "failed",
        decision: "approve",
        action: "rm a",
        editable: true,
      } as const;
      const { root } = mount({ ...failed, onRetry: () => {} });
      expect(partOf(root, "edit")).toBeNull();
      expect(partOf(mount({ ...failed, status: "sending" }).root, "edit")).toBeNull();
      expect(partOf(mount(failed).root, "edit")).not.toBeNull();
    });

    test("without a way to send it again, the person answers again", async () => {
      const onDeny = vi.fn();
      const { root, deny } = mount({ status: "failed", onDeny });
      expect(partOf(root, "retry")).toBeNull();
      await userEvent.click(deny);
      expect(onDeny).toHaveBeenCalledOnce();
    });

    test("does not send an approval again when its target changed", () => {
      const failed = { status: "failed", decision: "approve", onRetry: () => {} } as const;
      expect(partOf(mount(failed).root, "retry")).not.toBeNull();
      expect(partOf(mount({ ...failed, targetStatus: "outdated" }).root, "retry")).toBeNull();
    });

    test("leaves the spaces of a sentence alone in the title", () => {
      const title = "1.250,00\u00A0€ an Mona zahlen?";
      const { root, always } = mount({ title, alwaysAllowLabel: "Always allow" });
      expect(root.querySelector("[data-code]")).toBeNull();
      expect(always).not.toBeNull();
    });

    test("says nothing of hidden characters for ordinary text", () => {
      const { root, always } = mount({ action: "pnpm test", alwaysAllowLabel: "Always allow" });
      expect(root.querySelector(".culmen-approval-request__hidden")).toBeNull();
      expect(always).not.toBeNull();
    });

    test("reaches allow before deny with Tab", async () => {
      const { approve, deny } = mount();
      approve.focus();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(deny);
    });
  });

  describe("ApprovalRequest in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        const style = getComputedStyle(mount().root);
        expect(style.borderTopStyle).toBe("solid");
        expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
