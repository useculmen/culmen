import spec from "@culmen/core/specs/plan-review";
import type { ChangeDetails, PlanAnswer, PlanComment, PlanVersion } from "@culmen/core";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { submitsAround } from "./command-enter.ts";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export const planVersionsFixture: readonly PlanVersion[] = [
  {
    version: 1,
    steps: [
      { id: "backup", label: "Back up the table" },
      { id: "fill", label: "Fill the column" },
      { id: "mail", label: "Tell the team by email" },
    ],
  },
  {
    version: 2,
    steps: [
      { id: "backup", label: "Back up the table" },
      { id: "fill", label: "Fill the column in batches" },
      { id: "check", label: "Compare the row counts" },
    ],
  },
];

export const planCommentsFixture: readonly PlanComment[] = [
  { id: "night", stepId: "fill", author: "Maya", body: "Can this run at night?" },
  {
    id: "alert",
    author: "Review agent",
    agent: true,
    body: "Nothing tells the team when it fails.",
  },
];

export type PlanReviewContract = StaticContract<typeof spec> & {
  onAnswer?: (answer: PlanAnswer, details: ChangeDetails) => void;
};

export type Render = (props: PlanReviewContract, container: HTMLElement) => () => void;

const part = <E extends HTMLElement = HTMLElement>(root: Element, name: string) =>
  root.querySelector<E>(`.culmen-plan-review__${name}`)!;

const parts = (root: Element, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`.culmen-plan-review__${name}`),
];

const statuses = {
  open: "",
  sending: "Sending your answer.",
  failed: "The agent did not get your answer.",
  answered: "Answered",
  withdrawn: "Withdrawn. The agent no longer waits for this answer.",
  expired: "Expired. The agent no longer waits for this answer.",
};

const renderState = (props: PlanReviewContract, container: HTMLElement) => {
  const stop = renderMarkup(spec)(props, container);
  const status = props.status ?? spec.props.status.default;
  const root = container.lastElementChild!;
  part(root, "status").textContent = statuses[status];
  if (status === "sending")
    for (const choice of parts(root, "choice")) choice.setAttribute("aria-disabled", "true");
  else if (status !== "open" && status !== "failed") part(root, "answer").remove();
  return stop;
};

export function describePlanReview(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {}, scripted ? renderState : renderMarkup(spec));

  describe("PlanReview", () => {
    test("is a region named by its title", () => {
      const root = mount();
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "Add a region to every order",
      );
    });

    test("says in words what changed in each step, and in all of them", () => {
      const root = mount();
      expect(parts(root, "step").map((step) => part(step, "changes")?.textContent ?? null)).toEqual(
        [null, "Reworded", "Removed", "Added"],
      );
      expect(part(root, "before").textContent).toBe("Before: Fill the column");
      expect(part(root, "summary").textContent).toBe(
        "Changes since version 1: 1 added, 1 removed, 1 reworded",
      );
      expect(root.querySelector("del")!.textContent).toBe("Tell the team by email");
    });

    test("counts the open comments beside the answers", () => {
      const root = mount();
      const revise = parts(root, "choice")[1]!;
      expect(document.getElementById(revise.getAttribute("aria-describedby")!)).toBe(
        part(root, "count"),
      );
      expect(part(root, "count").textContent).toContain("2 open comments");
    });

    test("names the step in each comment button", () => {
      expect(parts(mount(), "comment").map((button) => button.getAttribute("aria-label"))).toEqual([
        "Comment on step 1: Back up the table",
        "Comment on step 2: Fill the column in batches",
        "Comment on step 3: Compare the row counts",
        "Comment on the whole plan",
      ]);
    });

    test("draws a border around each comment", () => {
      const item = mount().querySelector(".culmen-annotations__item")!;
      expect(getComputedStyle(item).borderTopStyle).toBe("solid");
    });

    test("wraps long words inside a narrow container", () => {
      const root = mount();
      root.style.inlineSize = "16rem";
      root.style.boxSizing = "border-box";
      for (const name of ["title", "label", "before"])
        part(root, name).textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
  });

  describe.runIf(scripted)("PlanReview behavior", () => {
    test("answers with the version on screen, the note and the open comments", async () => {
      const onAnswer = vi.fn();
      const root = mount({ onAnswer });
      const [approve, revise, deny] = parts(root, "choice");
      await userEvent.click(approve!);
      await userEvent.fill(root.querySelector("textarea")!, " Slower, please ");
      revise!.focus();
      await userEvent.keyboard("{Enter}");
      await userEvent.click(deny!);
      expect(onAnswer.mock.calls.map(([answer]) => answer)).toEqual([
        { version: 2, decision: "approve" },
        {
          version: 2,
          decision: "revise",
          note: "Slower, please",
          comments: ["night", "alert"],
        },
        { version: 2, decision: "deny", note: "Slower, please" },
      ]);
      expect(onAnswer.mock.calls[1]![1]).toMatchObject({
        reason: "revise-press",
        source: "keyboard",
      });
    });

    test("neither answers nor submits a form around it from the note", async () => {
      const onAnswer = vi.fn();
      const root = mount({ onAnswer });
      expect(await submitsAround(root, root.querySelector("textarea")!)).toBe(0);
      expect(onAnswer).not.toHaveBeenCalled();
    });

    test("takes no answer while one is on its way", async () => {
      const onAnswer = vi.fn();
      const root = mount({ status: "sending", onAnswer });
      for (const choice of parts(root, "choice")) choice.click();
      expect(onAnswer).not.toHaveBeenCalled();
    });
  });
}
