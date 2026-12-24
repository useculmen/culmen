import "@culmen/css/plan-review.css";
import {
  describePlanReview,
  planCommentsFixture,
  planVersionsFixture,
} from "@culmen/conformance/plan-review";
import type { PlanComment, PlanVersion } from "@culmen/core";
import { planReviewRow, createRunLog } from "@culmen/core/engines/runs";
import spec from "@culmen/core/specs/plan-review";
import { flushSync } from "react-dom";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import * as lists from "../annotations/threads.tsx";
import * as buttons from "../button/button.tsx";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount as mountView, mountWith } from "../story-support/mount.tsx";
import * as areas from "../text-area/text-area.tsx";
import { PlanReview } from "./plan-review.tsx";
import type { PlanReviewProps } from "./types.ts";

vi.mock(import("../annotations/threads.tsx"), { spy: true });
vi.mock(import("../button/button.tsx"), { spy: true });
vi.mock(import("../text-area/text-area.tsx"), { spy: true });

describePlanReview(({ class: className, ...props }, container) =>
  mountView(
    <PlanReview
      title="Add a region to every order"
      versions={planVersionsFixture}
      comments={planCommentsFixture}
      seen={1}
      onAnswer={() => {}}
      onAdd={() => {}}
      onResolve={() => {}}
      onReopen={() => {}}
      {...props}
      className={className}
    />,
    container,
  ),
);

const plan = (version: number, ...labels: string[]): PlanVersion => ({
  version,
  steps: labels.map((label) => ({ id: label[0]!, label })),
});

const note = (id: string, body: string, rest: Partial<PlanComment> = {}): PlanComment => ({
  id,
  author: "Maya",
  body,
  ...rest,
});

const all = <E extends HTMLElement>(name: string) => [
  ...document.querySelectorAll<E>(`.culmen-plan-review__${name}`),
];
const text = (name: string) => all(name).map((element) => element.textContent);
const fields = () => [...document.querySelectorAll("textarea")];
const press = (element: HTMLElement | undefined) => {
  flushSync(() => element!.click());
};

let dispose = () => {};

const mount = (given: Partial<PlanReviewProps> = {}) => {
  const onAnswer = vi.fn<NonNullable<PlanReviewProps["onAnswer"]>>();
  const onAdd = vi.fn<NonNullable<PlanReviewProps["onAdd"]>>();
  let props: PlanReviewProps = {
    title: "Plan",
    versions: [plan(1, "a", "b")],
    onAnswer,
    onAdd,
    ...given,
  };
  const changing = mountWith(props, (shown) => <PlanReview {...shown} />, document.body);
  dispose = changing.dispose;
  return {
    onAnswer,
    onAdd,
    set: async (next: Partial<PlanReviewProps>) => {
      props = { ...props, ...next };
      changing.set(props);
      await Promise.resolve();
    },
  };
};

const rendered = () => {
  const names = vi.mocked(buttons.Button).mock.calls.map(([{ className }]) => className);
  return {
    steps: names.filter((name) => name?.endsWith("__comment")).length,
    threads: names.filter((name) => name?.endsWith("__settle")).length,
    choices: names.filter((name) => name?.endsWith("__choice")).length,
    lists: vi.mocked(lists.Threads).mock.calls.length,
    fields: [...new Set(vi.mocked(areas.TextArea).mock.calls.map(([{ label }]) => label))],
  };
};

const partsDrawn = async (change: () => unknown) => {
  const drawn = await componentsDrawn(change);
  return ["Step", "ThreadItem", "ChoiceButtons"].filter((name) => drawn.includes(name));
};

const forget = () => {
  vi.mocked(buttons.Button).mockClear();
  vi.mocked(areas.TextArea).mockClear();
  vi.mocked(lists.Threads).mockClear();
};

describe("PlanReview while the agent works on", () => {
  afterEach(() => {
    dispose();
    document.body.replaceChildren();
  });

  test("keeps the version on screen, the draft and the caret when a newer one arrives", async () => {
    const { set, onAnswer, onAdd } = mount();
    press(all("comment")[1]);
    await userEvent.keyboard("Not yet");
    const [draft] = fields();
    draft!.setSelectionRange(3, 3);
    await set({ versions: [plan(1, "a", "b"), plan(2, "a", "c")] });
    expect(text("label").slice(0, 2)).toEqual(["a", "b"]);
    expect(document.activeElement).toBe(draft);
    expect([draft!.value, draft!.selectionStart]).toEqual(["Not yet", 3]);
    expect(text("notice")[0]).toContain("Version 2 is ready");
    press(all("choice")[0]);
    expect(onAnswer).not.toHaveBeenCalled();
    expect(all("choice")[0]!.getAttribute("aria-disabled")).toBe("true");
    press(all("choice")[2]);
    expect(onAnswer.mock.calls[0]![0]).toEqual({ version: 1, decision: "deny" });
    press(all("show")[0]);
    expect(document.activeElement).toBe(all("summary")[0]);
    expect(text("summary")).toEqual(["Changes since version 1: 1 added, 1 removed"]);
    expect(fields()[0]!.value).toBe("Not yet");
    press(all("choice")[0]);
    expect(onAnswer.mock.calls[1]![0]).toEqual({ version: 2, decision: "approve" });
    fields()[0]!.focus();
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    expect(onAdd.mock.calls[0]![0]).toEqual({ body: "Not yet", version: 1, stepId: "b" });
  });

  test("keeps a draft whose step is gone from two versions", async () => {
    const { set } = mount();
    press(all("comment")[1]);
    await userEvent.keyboard("Not yet");
    for (const version of [2, 3]) {
      await set({ versions: [plan(1, "a", "b"), plan(2, "a"), plan(3, "a")].slice(0, version) });
      press(all("show")[0]);
    }
    expect(text("label")).toEqual(["a", "The whole plan"]);
    expect(all("whole")[0]!.querySelector("textarea")!.value).toBe("Not yet");
    expect(all("whole")[0]!.textContent).toContain("b");
  });

  test("shows a comment on a step that is gone with the whole plan", () => {
    mount({ comments: [note("1", "Why?", { stepId: "z", quote: "Old step", outdated: true })] });
    expect(all("whole")[0]!.textContent).toContain("Old step");
    expect(all("whole")[0]!.textContent).toContain("Outdated");
  });

  test("stays on its version when showing the newer one is refused", () => {
    mount({
      versions: [plan(1, "a"), plan(2, "b")],
      defaultShown: 1,
      onShownChange: (_, details) => details.cancel(),
    });
    press(all("show")[0]);
    expect(text("version")).toEqual(["Version 1"]);
    press(all("choice")[0]);
    expect(all("notice")).toHaveLength(1);
  });

  test("follows a controlled version, and counts changes from the one before it", async () => {
    const versions = [plan(1, "a"), plan(2, "a", "b"), plan(3, "a", "b", "c")];
    const { set } = mount({ versions, shown: 1 });
    await set({ shown: 3 });
    expect(text("summary")).toEqual(["Changes since version 1: 2 added"]);
  });

  test("keeps its steps when the app drops the version on screen", async () => {
    const { set } = mount({ versions: [plan(1, "a", "b")] });
    await set({ versions: [plan(2, "c")] });
    expect(text("label").slice(0, 2)).toEqual(["a", "b"]);
  });

  test("asks for a note when there is nothing to change by", async () => {
    const { onAnswer } = mount({ comments: [note("1", "Done", { resolved: true })] });
    press(all("choice")[1]);
    expect(onAnswer).not.toHaveBeenCalled();
    const [field] = fields();
    expect(document.activeElement).toBe(field);
    expect(field!.getAttribute("aria-invalid")).toBe("true");
    await userEvent.keyboard("Slower");
    expect(field!.getAttribute("aria-invalid")).toBeNull();
    press(all("choice")[1]);
    expect(onAnswer.mock.calls[0]![0]).toEqual({ version: 1, decision: "revise", note: "Slower" });
  });

  test("stops asking for a note once there is a comment to change by", async () => {
    const { set } = mount();
    press(all("choice")[1]);
    expect(fields()[0]!.getAttribute("aria-invalid")).toBe("true");
    await set({ comments: [note("1", "Slower")] });
    expect(fields()[0]!.getAttribute("aria-invalid")).toBeNull();
    await set({ comments: [note("1", "Slower", { resolved: true })] });
    expect(fields()[0]!.getAttribute("aria-invalid")).toBeNull();
  });

  test("shows the first version when it arrives late, and stays on it", async () => {
    const { set, onAnswer } = mount({ versions: [] });
    expect(all("version")).toHaveLength(0);
    press(all("choice")[0]);
    expect(onAnswer).not.toHaveBeenCalled();
    await set({ versions: [plan(1, "a", "b")] });
    expect(text("version")).toEqual(["Version 1"]);
    expect(all("notice")).toHaveLength(0);
    expect(text("summary")).toEqual([""]);
    await set({ versions: [plan(1, "a", "b"), plan(2, "a")] });
    expect(text("version")).toEqual(["Version 1"]);
    expect(text("notice")[0]).toContain("Version 2 is ready");
    await set({ versions: [plan(1, "a", "b")] });
    press(all("choice")[0]);
    expect(onAnswer.mock.calls[0]![0]).toEqual({ version: 1, decision: "approve" });
  });

  test("leaves out comments that are resolved or still being saved", () => {
    const { onAnswer } = mount({
      comments: [
        note("1", "One"),
        note("2", "Two", { saving: true }),
        note("3", "Three", { resolved: true }),
      ],
    });
    expect(text("count")[0]).toContain("1 open comment ");
    press(all("choice")[1]);
    expect(onAnswer.mock.calls[0]![0].comments).toEqual(["1"]);
  });

  test("says when a comment was started but not added", async () => {
    mount();
    press(all("comment")[0]);
    expect(all("unsent")).toHaveLength(0);
    await userEvent.keyboard("Wait");
    expect(text("unsent")[0]).toContain("1 comment you started");
  });

  test("keeps the note through a failed answer and a withdrawn request, until one is taken", async () => {
    const { set } = mount();
    await userEvent.fill(fields()[0]!, "Slower");
    all("choice")[1]!.focus();
    await set({ status: "sending" });
    expect(document.activeElement).toBe(all("choice")[1]);
    await set({ status: "open" });
    await set({ status: "withdrawn" });
    expect(fields()[0]!.value).toBe("Slower");
    expect(all("choice")).toHaveLength(0);
    await set({ status: "open" });
    all("choice")[1]!.focus();
    await set({ status: "answered", decision: "revise" });
    expect(text("status")).toEqual(["Changes requested"]);
    expect(document.activeElement).toBe(all("status")[0]);
    expect(fields()).toEqual([]);
    await set({ status: "open" });
    expect(fields()[0]!.value).toBe("");
  });

  test("answers with the request's own options, and marks a lasting one in words", () => {
    const { onAnswer } = mount({
      options: [
        { id: "once", label: "Run it", decision: "approve" },
        { id: "always", label: "Run all", decision: "approve", lasting: true },
      ],
    });
    expect(text("choice")).toEqual(["Run it", "Run all from now on", "Reject"]);
    press(all("choice")[1]);
    press(all("choice")[2]);
    expect(onAnswer.mock.calls.map(([answer]) => answer)).toEqual([
      { version: 1, decision: "approve", optionId: "always" },
      { version: 1, decision: "deny" },
    ]);
  });

  test("shows the plan of a run and answers its request", () => {
    const log = createRunLog({ now: () => 1 });
    const steps = [{ id: "a", label: "Look", status: "pending" as const }];
    log.report({ id: "1", runId: "r", type: "plan", version: 1, steps });
    log.report({
      id: "2",
      runId: "r",
      type: "request",
      request: {
        kind: "approval",
        id: "ask",
        title: "Run this plan?",
        effect: "change",
        about: { type: "plan", version: 1 },
      },
    });
    const { requestId, ...row } = planReviewRow(log.state(), "r", 1)!;
    const { onAnswer } = mount(row);
    onAnswer.mockImplementation(({ decision }) => {
      log.decide(
        { kind: "person", id: "u" },
        {
          runId: "r",
          type: "request.closed",
          requestId,
          how: "answered",
          answer: { kind: "approval", decision },
        },
      );
    });
    press(all("choice")[0]);
    expect(planReviewRow(log.state(), "r", 1)).toMatchObject({
      status: "answered",
      decision: "approve",
    });
  });

  test("gives an agent no way to answer", () => {
    expect(Object.keys(spec.actions)).toEqual(["comment"]);
  });

  test("renders only the field that a person writes in", async () => {
    mount({ comments: [note("1", "Why?", { stepId: "a" })], onResolve: () => {} });
    press(all("comment")[1]);
    await userEvent.keyboard("N");
    forget();
    await userEvent.keyboard("ot yet");
    expect(rendered()).toEqual({
      steps: 0,
      threads: 0,
      choices: 0,
      lists: 0,
      fields: ["Your comment"],
    });
    fields().at(-1)!.focus();
    forget();
    await userEvent.keyboard("Slower");
    expect(rendered()).toEqual({
      steps: 0,
      threads: 0,
      choices: 0,
      lists: 0,
      fields: ["Note to the agent"],
    });
  });

  test("renders no step for equal data in new objects, and keeps a draft", async () => {
    const given = () => ({
      versions: [plan(1, "a", "b")],
      comments: [note("1", "Why?", { stepId: "a" }), note("2", "When?")],
      options: [{ id: "once", label: "Run it", decision: "approve" as const }],
    });
    const { set } = mount({ ...given(), onResolve: () => {} });
    press(all("comment")[1]);
    await userEvent.keyboard("Not yet");
    const [draft] = fields();
    expect(await partsDrawn(() => set(given()))).toEqual([]);
    expect([fields()[0], draft!.value, document.activeElement]).toEqual([draft, "Not yet", draft]);
    const answered = {
      ...given(),
      comments: [note("1", "Why now?", { stepId: "a" }), note("2", "When?")],
    };
    expect(await partsDrawn(() => set(answered))).toEqual(["Step", "ThreadItem"]);
  });

  test("keeps a comment and an answer that the app refuses", async () => {
    const { onAdd } = mount({ onAnswer: (_, details) => details.cancel() });
    onAdd.mockImplementation((_, details) => details.cancel());
    press(all("comment")[0]);
    await userEvent.keyboard("Wait{Control>}{Enter}{/Control}");
    expect(onAdd).toHaveBeenCalledOnce();
    expect(fields()[0]!.value).toBe("Wait");
    press(all("choice")[0]);
    expect(all("choice")).toHaveLength(3);
  });
});

test("sends an answer again that did not arrive, and offers no other", async () => {
  const onRetry = vi.fn();
  const container = document.body.appendChild(document.createElement("div"));
  const stop = mountView(
    <PlanReview
      title="Move the orders"
      versions={planVersionsFixture}
      status="failed"
      decision="approve"
      onAnswer={() => {}}
      onRetry={onRetry}
    />,
    container,
  );
  const status = container.querySelector(".culmen-plan-review__status")!;
  expect(status.textContent).toBe("You approved this, but the agent did not get your answer.");
  expect(container.querySelector(".culmen-plan-review__choices")).toBeNull();
  await userEvent.click(container.querySelector(".culmen-plan-review__retry")!);
  expect(onRetry).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(status);
  stop();
  container.remove();
});
