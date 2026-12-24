import "@culmen/css/approval-request.css";
import { describeApprovalRequest } from "@culmen/conformance/approval-request";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { ApprovalRequest } from "./approval-request.tsx";

describeApprovalRequest((props, container) => {
  const dispose = render(
    () => (
      <ApprovalRequest
        onApprove={() => {}}
        onDeny={() => {}}
        {...(props.alwaysAllowLabel ? { onAlwaysAllow: () => {} } : {})}
        {...(props.reviseLabel ? { onRevise: () => {} } : {})}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

test.each([
  ["title", "Drop the production table?", "Runs on db-1"],
  ["details", "Delete branch a?", "Runs on db-2"],
])("asks again when the %s changes before the second press", async (_, nextTitle, nextDetails) => {
  const onApprove = vi.fn();
  const [title, setTitle] = createSignal("Delete branch a?");
  const [details, setDetails] = createSignal("Runs on db-1");
  const dispose = render(
    () => (
      <ApprovalRequest risk="high" title={title()} onApprove={onApprove} onDeny={() => {}}>
        {details()}
      </ApprovalRequest>
    ),
    document.body,
  );
  flush();
  const approve = document.querySelector<HTMLButtonElement>(".culmen-approval-request__approve")!;
  await userEvent.click(approve);
  await expect.poll(() => approve.textContent).toBe("Confirm: Allow");
  setTitle(nextTitle);
  setDetails(nextDetails);
  await expect.poll(() => approve.textContent).toBe("Allow");
  await userEvent.click(approve);
  expect(onApprove).not.toHaveBeenCalled();
  await userEvent.click(approve);
  expect(onApprove).toHaveBeenCalledOnce();
  dispose();
});

test("asks again when the action changes before the second press", async () => {
  const onApprove = vi.fn();
  const [action, setAction] = createSignal("ls");
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <ApprovalRequest
        risk="high"
        title="Allow run_command to run?"
        action={action()}
        onApprove={onApprove}
        onDeny={() => {}}
      />
    ),
    container,
  );
  flush();
  const approve = container.querySelector<HTMLButtonElement>(".culmen-approval-request__approve")!;
  await userEvent.click(approve);
  setAction("rm -rf /");
  flush();
  await userEvent.click(approve);
  expect(onApprove).not.toHaveBeenCalled();
  dispose();
  container.remove();
});

test("keeps an edit when the app passes an equal request, and drops it for another one", async () => {
  const onApprove = vi.fn();
  const [request, setRequest] = createSignal({ title: "Allow run_command to run?", action: "ls" });
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <ApprovalRequest {...request()} editable onApprove={onApprove} onDeny={() => {}} />,
    container,
  );
  flush();
  const field = () => container.querySelector("textarea");
  const press = async (name: string) => {
    await userEvent.click(
      [...container.querySelectorAll("button")].find(({ textContent }) => textContent === name)!,
    );
    flush();
  };
  await press("Edit");
  await userEvent.fill(field()!, "ls -a");
  setRequest((same) => ({ ...same }));
  flush();
  expect(field()!.value).toBe("ls -a");
  await press("Done");
  setRequest((same) => ({ ...same, title: "Allow another command to run?" }));
  flush();
  await press("Allow");
  expect(onApprove.mock.lastCall![0]).toBe("ls");
  await press("Edit");
  await userEvent.fill(field()!, " ");
  await press("Done");
  await press("Allow");
  expect(onApprove.mock.lastCall![0]).toBe("ls");
  dispose();
  container.remove();
});

test("an answer that got a new label needs both presses again", async () => {
  const onApprove = vi.fn();
  const [label, setLabel] = createSignal("Push to a branch");
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <ApprovalRequest
        risk="high"
        title="Allow git_push to run?"
        options={[{ id: "push", label: label(), decision: "approve" }]}
        onApprove={onApprove}
        onDeny={() => {}}
      />
    ),
    container,
  );
  flush();
  const approve = container.querySelector<HTMLButtonElement>(".culmen-approval-request__approve")!;
  await userEvent.click(approve);
  setLabel("Push to main");
  flush();
  await userEvent.click(approve);
  expect(approve.textContent).toBe("Confirm: Push to main");
  expect(onApprove).not.toHaveBeenCalled();
  dispose();
  container.remove();
});

test("does not send an answer again for an action that changed since", () => {
  const [action, setAction] = createSignal("rm a");
  const [status, setStatus] = createSignal<"sending" | "failed">("sending");
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <ApprovalRequest
        title="Allow run_command to run?"
        action={action()}
        status={status()}
        decision="approve"
        onApprove={() => {}}
        onDeny={() => {}}
        onRetry={() => {}}
      />
    ),
    container,
  );
  flush();
  const part = (name: string) => container.querySelector(`.culmen-approval-request__${name}`);
  setStatus("failed");
  flush();
  expect(part("retry")).not.toBeNull();
  setAction("rm b");
  flush();
  expect([part("retry"), part("status")]).toEqual([null, null]);
  setStatus("sending");
  flush();
  setAction("rm c");
  flush();
  setStatus("failed");
  flush();
  expect([part("retry"), part("status")]).toEqual([null, null]);
  expect(part("approve")!.hasAttribute("aria-disabled")).toBe(false);
  dispose();
  container.remove();
});
