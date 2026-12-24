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
