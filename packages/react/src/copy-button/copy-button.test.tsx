import "@culmen/css/code-block.css";
import "@culmen/css/copy-button.css";
import "@culmen/css/message-actions.css";
import { describeCopyButton } from "@culmen/conformance/copy-button";
import { drawnIcon } from "@culmen/conformance/markup";
import { sharedAnnouncer } from "@culmen/core";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { CodeBlock } from "../code-block/code-block.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import { mount, mountWith } from "../story-support/mount.tsx";
import { CopyButton } from "./copy-button.tsx";

describeCopyButton(({ class: className, ...props }, container) =>
  mount(<CopyButton {...props} className={className} />, container),
);

test("goes back at once when the value changes, also while the write runs", async () => {
  const writes: (() => void)[] = [];
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(
    () => new Promise<void>((resolve) => writes.push(resolve)),
  );
  const finish = () => writes.shift()?.();
  const warn = vi.spyOn(console, "warn");
  const onCopied = vi.fn();
  const host = document.body.appendChild(document.createElement("main"));
  const { set, dispose } = mountWith(
    "first",
    (value) => <CopyButton value={value} onCopied={onCopied} />,
    host,
  );
  const button = host.querySelector("button")!;
  await userEvent.click(button);
  finish();
  await vi.waitFor(() => expect(drawnIcon(button)).toBe("copied"));
  set("second");
  await vi.waitFor(() => expect(drawnIcon(button)).toBe("copy"));
  await userEvent.click(button);
  set("third");
  finish();
  await vi.waitFor(() => expect(onCopied).toHaveBeenLastCalledWith("second"));
  expect(drawnIcon(button)).toBe("copy");
  expect(warn).not.toHaveBeenCalled();
  dispose();
  host.remove();
  vi.restoreAllMocks();
});

test("says Not copied on a code block and a message when the browser refuses", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new DOMException("denied"));
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = mount(
    <>
      <CodeBlock code="pnpm add @culmen/react" language="sh" />
      <MessageActions aria-label="Message actions" copyText="The answer" />
    </>,
    host,
  );
  for (const name of ["code-block", "message-actions"]) {
    const button = host.querySelector<HTMLElement>(`.culmen-${name}__copy`)!;
    await userEvent.click(button);
    await vi.waitFor(() => expect(drawnIcon(button)).toBe("error"));
    expect(host.querySelector(`.culmen-${name}__status`)!.textContent).toBe("Not copied");
  }
  await vi.waitFor(
    () =>
      expect(sharedAnnouncer().history().at(-1)).toEqual({ text: "Not copied", priority: "now" }),
    {
      timeout: 5000,
    },
  );
  dispose();
  host.remove();
  vi.restoreAllMocks();
});

test("keeps the check on a code block while its code streams", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  const host = document.body.appendChild(document.createElement("main"));
  const { set, dispose } = mountWith(
    "const a",
    (code) => <CodeBlock code={code} language="ts" />,
    host,
  );
  const button = host.querySelector<HTMLElement>(".culmen-code-block__copy")!;
  await userEvent.click(button);
  await vi.waitFor(() => expect(drawnIcon(button)).toBe("copied"));
  set("const a = 1;");
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(drawnIcon(button)).toBe("copied");
  expect(host.querySelector('[role="status"]')!.textContent).toBe("Copied");
  dispose();
  host.remove();
  vi.restoreAllMocks();
});

test("forgets a copied message once its text is gone", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  const host = document.body.appendChild(document.createElement("main"));
  const { set, dispose } = mountWith<string | undefined>(
    "The answer",
    (text) => <MessageActions aria-label="Message actions" copyText={text} />,
    host,
  );
  const status = () => host.querySelector('[role="status"]')!.textContent;
  await userEvent.click(host.querySelector(".culmen-message-actions__copy")!);
  await vi.waitFor(() => expect(status()).toBe("Copied"));
  set(undefined);
  await vi.waitFor(() => expect(status()).toBe(""));
  set("Another answer");
  await userEvent.click(host.querySelector(".culmen-message-actions__copy")!);
  await vi.waitFor(() => expect(status()).toBe("Copied"));
  dispose();
  host.remove();
  vi.restoreAllMocks();
});
