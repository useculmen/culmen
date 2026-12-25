import "@culmen/css/button.css";
import "@culmen/css/dialog.css";
import { describeDialog } from "@culmen/conformance/dialog";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Dialog, type DialogRootProps } from "./dialog.tsx";

const own = (id: string | undefined) => (id === undefined ? {} : { id });

describeDialog((props, container) => {
  const dispose = render(
    () => (
      <Dialog.Root defaultOpen={props.defaultOpen ?? false}>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Content size={props.size ?? "md"} class={props.class ?? ""}>
          <Dialog.Title {...own(props.titleId)} data-testid="title">
            {props.title}
          </Dialog.Title>
          <Dialog.Description {...own(props.descriptionId)}>{props.description}</Dialog.Description>
          <Dialog.Body>{props.text}</Dialog.Body>
          <Dialog.Actions>
            <Dialog.Close variant="outline">Close</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog.Root>
    ),
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const input = () => document.querySelector<HTMLInputElement>(".culmen-dialog input");

const pressOutside = () => userEvent.click(document.documentElement, { position: { x: 4, y: 4 } });

const showForm = (
  props: Pick<DialogRootProps, "modal" | "onDismissAttempt"> & {
    closeOnOutsidePress?: DialogRootProps["closeOnOutsidePress"] | undefined;
  } = {},
) => {
  const [open, setOpen] = createSignal(true);
  dispose = render(
    () => (
      <Dialog.Root {...(props as DialogRootProps)} open={open()} onOpenChange={setOpen}>
        <Dialog.Content>
          <Dialog.Title>New issue</Dialog.Title>
          <input aria-label="Title" value="Untitled" />
        </Dialog.Content>
      </Dialog.Root>
    ),
    document.body,
  );
  flush();
  return { open, setOpen };
};

test("a press outside closes the dialog until someone changes a field in it", async () => {
  const onDismissAttempt = vi.fn();
  const { open, setOpen } = showForm({ onDismissAttempt });
  await pressOutside();
  await expect.poll(open).toBe(false);
  await expect.poll(input).toBeNull();
  setOpen(true);
  flush();
  await userEvent.fill(input()!, "Upload fails");
  await pressOutside();
  await expect.poll(() => onDismissAttempt.mock.calls.length).toBe(1);
  expect(open()).toBe(true);
  expect(input()!.value).toBe("Upload fails");
  await userEvent.keyboard("{Escape}");
  await expect.poll(open).toBe(false);
  await expect.poll(input).toBeNull();
  setOpen(true);
  flush();
  await expect.poll(input).not.toBeNull();
  await pressOutside();
  await expect.poll(open).toBe(false);
});

test("an undefined closeOnOutsidePress keeps a changed field safe", async () => {
  const onDismissAttempt = vi.fn();
  const { open } = showForm({ closeOnOutsidePress: undefined, onDismissAttempt });
  await userEvent.type(input()!, "!");
  await pressOutside();
  await expect.poll(() => onDismissAttempt.mock.calls.length).toBe(1);
  expect(open()).toBe(true);
});

test("closeOnOutsidePress decides when it is given", async () => {
  const { open } = showForm({ closeOnOutsidePress: true });
  await userEvent.type(input()!, "!");
  await pressOutside();
  await expect.poll(open).toBe(false);
});

test("a press outside leaves a dialog that is not modal open", async () => {
  const { open } = showForm({ modal: false });
  await pressOutside();
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(open()).toBe(true);
});

const dialogs = () => document.querySelectorAll(".culmen-dialog").length;

test("a change in a dialog inside it does not count", async () => {
  dispose = render(
    () => (
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Issue</Dialog.Title>
          <Dialog.Root defaultOpen>
            <Dialog.Content>
              <Dialog.Title>Label</Dialog.Title>
              <input aria-label="Name" />
            </Dialog.Content>
          </Dialog.Root>
        </Dialog.Content>
      </Dialog.Root>
    ),
    document.body,
  );
  flush();
  await userEvent.fill(input()!, "Bug");
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toBe(1);
  await pressOutside();
  await expect.poll(dialogs).toBe(0);
});

test("a body keeps the tabindex an app gives it", async () => {
  dispose = render(
    () => (
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Terms</Dialog.Title>
          <Dialog.Body tabindex={-1}>Short text</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    ),
    document.body,
  );
  flush();
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
  expect(document.querySelector(".culmen-dialog__body")!.getAttribute("tabindex")).toBe("-1");
});
