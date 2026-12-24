import "@culmen/css/approval-request.css";
import { describeApprovalRequest } from "@culmen/conformance/approval-request";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ApprovalRequest } from "./approval-request.tsx";

describeApprovalRequest(({ class: className, ...props }, container) =>
  mount(
    <ApprovalRequest
      onApprove={() => {}}
      onDeny={() => {}}
      {...(props.alwaysAllowLabel ? { onAlwaysAllow: () => {} } : {})}
      {...(props.reviseLabel ? { onRevise: () => {} } : {})}
      {...props}
      className={className}
    />,
    container,
  ),
);

const first = { title: "Delete branch a?", details: "Runs on db-1", used: 1 };

const show = (onApprove: () => void) => {
  const { dispose, set } = mountWith(
    first,
    ({ title, details, used }) => (
      <ApprovalRequest
        risk="high"
        title={title}
        onApprove={() => onApprove()}
        onDeny={() => {}}
        data-used={used}
      >
        {details}
      </ApprovalRequest>
    ),
    document.body,
  );
  const approve = document.querySelector<HTMLButtonElement>(".culmen-approval-request__approve")!;
  return { dispose, set, approve };
};

test.each([
  ["title", { ...first, title: "Drop the production table?" }],
  ["details", { ...first, details: "Runs on db-2" }],
])("asks again when the %s changes before the second press", async (_, next) => {
  const onApprove = vi.fn();
  const { dispose, set, approve } = show(onApprove);
  await userEvent.click(approve);
  await expect.poll(() => approve.textContent).toBe("Confirm: Allow");
  set(next);
  await expect.poll(() => approve.textContent).toBe("Allow");
  await userEvent.click(approve);
  expect(onApprove).not.toHaveBeenCalled();
  await userEvent.click(approve);
  expect(onApprove).toHaveBeenCalledOnce();
  dispose();
});

test("asks again when a press comes right after the details changed", async () => {
  const onApprove = vi.fn();
  const { dispose, set, approve } = show(onApprove);
  await userEvent.click(approve);
  set({ ...first, details: "Runs on db-2" });
  await Promise.resolve();
  approve.click();
  expect(onApprove).not.toHaveBeenCalled();
  dispose();
});

test("keeps the first press when the app renders the same request again", async () => {
  const onApprove = vi.fn();
  const { dispose, set, approve } = show(onApprove);
  await userEvent.click(approve);
  set({ ...first, used: 2 });
  await userEvent.click(approve);
  expect(onApprove).toHaveBeenCalledOnce();
  dispose();
});

const field = () => document.querySelector("textarea");

const press = (name: string) =>
  userEvent.click(
    [...document.querySelectorAll("button")].find(({ textContent }) => textContent === name)!,
  );

test("keeps an edit when the app passes an equal request, and drops it for another one", async () => {
  const onApprove = vi.fn();
  const { dispose, set } = mountWith(
    { title: "Allow run_command to run?", action: "ls" },
    (request) => <ApprovalRequest {...request} editable onApprove={onApprove} onDeny={() => {}} />,
    document.body,
  );
  await press("Edit");
  await userEvent.fill(field()!, "ls -a");
  set({ title: "Allow run_command to run?", action: "ls" });
  expect(field()!.value).toBe("ls -a");
  await press("Done");
  set({ title: "Allow another command to run?", action: "ls" });
  await press("Allow");
  expect(onApprove.mock.lastCall![0]).toBe("ls");
  dispose();
});

test("an answer that got a new label needs both presses again", async () => {
  const onApprove = vi.fn();
  const { dispose, set } = mountWith(
    "Push to a branch",
    (label) => (
      <ApprovalRequest
        risk="high"
        title="Allow git_push to run?"
        options={[{ id: "push", label, decision: "approve" }]}
        onApprove={onApprove}
        onDeny={() => {}}
      />
    ),
    document.body,
  );
  const approve = document.querySelector<HTMLButtonElement>(".culmen-approval-request__approve")!;
  await userEvent.click(approve);
  set("Push to main");
  await userEvent.click(approve);
  expect(approve.textContent).toBe("Confirm: Push to main");
  expect(onApprove).not.toHaveBeenCalled();
  dispose();
});

const part = (name: string) => document.querySelector(`.culmen-approval-request__${name}`);

test("does not send an answer again for an action that changed since", () => {
  const { dispose, set } = mountWith(
    { action: "rm a", status: "sending" as "sending" | "failed" },
    (request) => (
      <ApprovalRequest
        title="Allow run_command to run?"
        {...request}
        decision="approve"
        onApprove={() => {}}
        onDeny={() => {}}
        onRetry={() => {}}
      />
    ),
    document.body,
  );
  set({ action: "rm a", status: "failed" });
  expect(part("retry")).not.toBeNull();
  set({ action: "rm b", status: "failed" });
  expect([part("retry"), part("status")]).toEqual([null, null]);
  set({ action: "rm b", status: "sending" });
  set({ action: "rm c", status: "sending" });
  set({ action: "rm c", status: "failed" });
  expect([part("retry"), part("status")]).toEqual([null, null]);
  expect(part("approve")!.hasAttribute("aria-disabled")).toBe(false);
  dispose();
});
