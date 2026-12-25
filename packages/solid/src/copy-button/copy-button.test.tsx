import "@culmen/css/code-block.css";
import "@culmen/css/copy-button.css";
import "@culmen/css/message-actions.css";
import { describeCopyButton } from "@culmen/conformance/copy-button";
import { drawnIcon } from "@culmen/conformance/markup";
import { sharedAnnouncer } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { CodeBlock } from "../code-block/code-block.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import { CopyButton } from "./copy-button.tsx";

describeCopyButton((props, container) => {
  const dispose = render(() => <CopyButton {...props} />, container);
  flush();
  return dispose;
});

test("goes back at once when the value changes, also while the write runs", async () => {
  const writes: (() => void)[] = [];
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(
    () => new Promise<void>((resolve) => writes.push(resolve)),
  );
  const finish = () => writes.shift()?.();
  const warn = vi.spyOn(console, "warn");
  const onCopied = vi.fn();
  const [value, setValue] = createSignal("first");
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = render(() => <CopyButton value={value()} onCopied={onCopied} />, host);
  flush();
  const button = host.querySelector("button")!;
  await userEvent.click(button);
  finish();
  await vi.waitFor(() => expect(drawnIcon(button)).toBe("copied"));
  setValue("second");
  flush();
  expect(drawnIcon(button)).toBe("copy");
  await userEvent.click(button);
  setValue("third");
  flush();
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
  const dispose = render(
    () => (
      <>
        <CodeBlock code="pnpm add @culmen/solid" language="sh" />
        <MessageActions aria-label="Message actions" copyText="The answer" />
      </>
    ),
    host,
  );
  flush();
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
  const [code, setCode] = createSignal("const a");
  const dispose = render(() => <CodeBlock code={code()} language="ts" />, host);
  flush();
  const button = host.querySelector<HTMLElement>(".culmen-code-block__copy")!;
  await userEvent.click(button);
  await vi.waitFor(() => expect(drawnIcon(button)).toBe("copied"));
  setCode("const a = 1;");
  flush();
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
  const [text, setText] = createSignal<string | undefined>("The answer");
  const dispose = render(
    () => <MessageActions aria-label="Message actions" copyText={text()} />,
    host,
  );
  flush();
  const status = () => host.querySelector('[role="status"]')!.textContent;
  await userEvent.click(host.querySelector(".culmen-message-actions__copy")!);
  await vi.waitFor(() => expect(status()).toBe("Copied"));
  setText(undefined);
  flush();
  await vi.waitFor(() => expect(status()).toBe(""));
  setText("Another answer");
  flush();
  await userEvent.click(host.querySelector(".culmen-message-actions__copy")!);
  await vi.waitFor(() => expect(status()).toBe("Copied"));
  dispose();
  host.remove();
  vi.restoreAllMocks();
});
