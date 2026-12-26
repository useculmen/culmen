import "@culmen/css/button.css";
import "@culmen/css/dialog.css";
import { describeDialog } from "@culmen/conformance/dialog";
import { useState, type Dispatch, type SetStateAction } from "react";
import { flushSync } from "react-dom";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { Dialog } from "./index.ts";
import type { DialogRootProps } from "./types.ts";

const own = (id: string | undefined) => (id === undefined ? {} : { id });

describeDialog((props, container) =>
  mount(
    <Dialog.Root defaultOpen={props.defaultOpen ?? false}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Content size={props.size ?? "md"} className={props.class ?? ""}>
        <Dialog.Title {...own(props.titleId)} data-testid="title">
          {props.title}
        </Dialog.Title>
        <Dialog.Description {...own(props.descriptionId)}>{props.description}</Dialog.Description>
        <Dialog.Body>{props.text}</Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close variant="outline">Close</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const input = () => document.querySelector<HTMLInputElement>(".culmen-dialog input");

const pressOutside = () => userEvent.click(document.documentElement, { position: { x: 4, y: 4 } });

const showForm = (
  props: Pick<DialogRootProps, "closeOnOutsidePress" | "modal" | "onDismissAttempt"> = {},
) => {
  let shown = true;
  let show: Dispatch<SetStateAction<boolean>> | undefined;
  const Form = () => {
    const [open, setOpen] = useState(true);
    shown = open;
    show = setOpen;
    return (
      <Dialog.Root {...props} open={open} onOpenChange={setOpen}>
        <Dialog.Content>
          <Dialog.Title>New issue</Dialog.Title>
          <input aria-label="Title" defaultValue="Untitled" />
        </Dialog.Content>
      </Dialog.Root>
    );
  };
  const host = document.body.appendChild(document.createElement("div"));
  dispose = mount(<Form />, host);
  return { open: () => shown, setOpen: (open: boolean) => flushSync(() => show?.(open)) };
};

test("a press outside closes the dialog until someone changes a field in it", async () => {
  const onDismissAttempt = vi.fn();
  const { open, setOpen } = showForm({ onDismissAttempt });
  await pressOutside();
  await expect.poll(open).toBe(false);
  await expect.poll(input).toBeNull();
  setOpen(true);
  await userEvent.fill(input()!, "Upload fails");
  await pressOutside();
  await expect.poll(() => onDismissAttempt.mock.calls.length).toBe(1);
  expect(open()).toBe(true);
  expect(input()!.value).toBe("Upload fails");
  await userEvent.keyboard("{Escape}");
  await expect.poll(open).toBe(false);
  await expect.poll(input).toBeNull();
  setOpen(true);
  await expect.poll(input).not.toBeNull();
  await pressOutside();
  await expect.poll(open).toBe(false);
});

test("closeOnOutsidePress decides when it is given", async () => {
  const { open } = showForm({ closeOnOutsidePress: true });
  await userEvent.type(input()!, "!");
  await pressOutside();
  await expect.poll(open).toBe(false);
});

test("an undefined closeOnOutsidePress keeps typed text", async () => {
  const onDismissAttempt = vi.fn();
  const { open } = showForm({
    onDismissAttempt,
    ...({ closeOnOutsidePress: undefined } as object),
  });
  await userEvent.fill(input()!, "Upload fails");
  await pressOutside();
  await expect.poll(() => onDismissAttempt.mock.calls.length).toBe(1);
  expect(open()).toBe(true);
});

test("a press outside leaves a dialog that is not modal open", async () => {
  const { open } = showForm({ modal: false });
  await pressOutside();
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(open()).toBe(true);
});

const dialogs = () => document.querySelectorAll(".culmen-dialog").length;

test("a change in a dialog inside it does not count", async () => {
  dispose = mount(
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
    </Dialog.Root>,
    document.body.appendChild(document.createElement("div")),
  );
  await userEvent.fill(input()!, "Bug");
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toBe(1);
  await pressOutside();
  await expect.poll(dialogs).toBe(0);
});

test("calls the app's own onInput on the content", async () => {
  const onInput = vi.fn();
  dispose = mount(
    <Dialog.Root defaultOpen>
      <Dialog.Content onInput={onInput}>
        <Dialog.Title>Issue</Dialog.Title>
        <input aria-label="Name" />
      </Dialog.Content>
    </Dialog.Root>,
    document.body,
  );
  await userEvent.type(input()!, "B");
  expect(onInput).toHaveBeenCalledOnce();
});

test("a body keeps the tabindex an app gives it", async () => {
  dispose = mount(
    <Dialog.Root defaultOpen>
      <Dialog.Content>
        <Dialog.Title>Terms</Dialog.Title>
        <Dialog.Body tabIndex={-1}>Short text</Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>,
    document.body,
  );
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
  expect(document.querySelector(".culmen-dialog__body")!.getAttribute("tabindex")).toBe("-1");
});
