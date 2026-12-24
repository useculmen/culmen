import "@culmen/css/inline-edit.css";
import { describeInlineEdit } from "@culmen/conformance/inline-edit";
import { Activity, act, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Dialog } from "../dialog/index.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { InlineEdit } from "./inline-edit.tsx";
import type { InlineEditProps } from "./types.ts";

describeInlineEdit(({ class: className, ...props }, container) =>
  mount(<InlineEdit label="project name" {...props} className={className} />, container),
);

let host: HTMLElement;

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  return () => host.remove();
});

const show = (first: Partial<InlineEditProps> | null) => {
  const { dispose, set } = mountWith(
    first,
    (props) => <StrictMode>{props && <InlineEdit label="project name" {...props} />}</StrictMode>,
    host,
  );
  onTestFinished(dispose);
  return set;
};

const button = () => host.querySelector("button")!;
const input = () => host.querySelector("input")!;
const stop = (event: Event) => event.stopImmediatePropagation();

test("keeps what the person types when the app gives a new text meanwhile", async () => {
  const set = show({});
  const given = (value: string) => set({ value, onValueChange: given });
  given("Apollo");
  await userEvent.click(button());
  await userEvent.keyboard("Atl");
  given("Artemis");
  await userEvent.keyboard("as");
  expect(input().value).toBe("Atlas");
  await userEvent.keyboard("{Enter}");
  expect(button().textContent).toBe("Atlas");
});

test("opens and closes from outside", async () => {
  const set = show({});
  const given = (editing: boolean) =>
    set({ defaultValue: "Apollo", editing, onEditingChange: given });
  given(false);
  given(true);
  expect(document.activeElement).toBe(input());
  await userEvent.keyboard("Atlas{Enter}");
  expect(button().textContent).toBe("Atlas");
});

test("drops the typed text when the app closes, disables or removes the field", async () => {
  const changes: string[] = [];
  const props = {
    defaultValue: "Apollo",
    onValueChange: (value: string) => void changes.push(value),
  };
  const set = show({ ...props, editing: true });
  await userEvent.keyboard("Atlas");
  set({ ...props, editing: false });
  expect(document.activeElement).toBe(button());
  set({ ...props, editing: true });
  await userEvent.keyboard("Atlas");
  set({ ...props, editing: true, disabled: true });
  expect(button().textContent).toBe("Apollo");
  set({ ...props, editing: true });
  await userEvent.keyboard("Atlas");
  set(null);
  expect(changes).toEqual([]);
});

test("reports every text while the app keeps the field open", async () => {
  const changes: string[] = [];
  show({
    defaultValue: "Apollo ",
    editing: true,
    required: true,
    onValueChange: (value) => changes.push(value),
  });
  await userEvent.keyboard("{Enter}");
  await userEvent.fill(input(), "Atlas");
  await userEvent.keyboard("{Enter}");
  await userEvent.fill(input(), "Artemis");
  await userEvent.tab();
  expect(changes).toEqual(["Atlas", "Artemis"]);
  await userEvent.fill(input(), "");
  await userEvent.tab();
  expect(input().getAttribute("aria-invalid")).toBe("true");
});

test("leaves a rename that arrives while the typed text is back to what it was", async () => {
  const changes: string[] = [];
  const props = { defaultEditing: true, onValueChange: (value: string) => changes.push(value) };
  const set = show({ ...props, value: "Apollo" });
  await userEvent.keyboard("{End}x{Backspace}");
  set({ ...props, value: "Artemis" });
  await userEvent.tab();
  expect(changes).toEqual([]);
  expect(button().textContent).toBe("Artemis");
});

test("shows a rename that arrives before the person types, and leaves it", async () => {
  const changes: string[] = [];
  const props = { defaultEditing: true, onValueChange: (value: string) => changes.push(value) };
  const set = show({ ...props, value: "Apollo" });
  set({ ...props, value: "Artemis" });
  expect(input().value).toBe("Artemis");
  await userEvent.tab();
  expect(changes).toEqual([]);
  expect(button().textContent).toBe("Artemis");
});

test("returns focus where the browser sends no blur for a removed field", () => {
  const set = show({ editing: true });
  window.addEventListener("blur", stop, true);
  onTestFinished(() => window.removeEventListener("blur", stop, true));
  set({ editing: false });
  expect(document.activeElement).toBe(button());
});

test("leaves the focus where a person put it when they leave the field", async () => {
  show({ defaultValue: "Apollo", defaultEditing: true });
  const next = document.body.appendChild(document.createElement("button"));
  onTestFinished(() => next.remove());
  await userEvent.click(next);
  expect(button().textContent).toBe("Apollo");
  expect(document.activeElement).toBe(next);
});

test("reports a text once when the app moves the focus as it saves", async () => {
  const changes: string[] = [];
  const next = document.body.appendChild(document.createElement("button"));
  onTestFinished(() => next.remove());
  show({
    defaultValue: "Apollo",
    defaultEditing: true,
    onValueChange: (value) => {
      changes.push(value);
      next.focus();
    },
  });
  await userEvent.keyboard("Atlas{Enter}");
  expect(changes).toEqual(["Atlas"]);
  expect(document.activeElement).toBe(next);
});

test("keeps the old text when the app refuses, and stays open when it refuses to close", async () => {
  const set = show({ defaultValue: "Apollo", onValueChange: (_text, { cancel }) => cancel() });
  await userEvent.click(button());
  await userEvent.keyboard("Atlas{Enter}");
  expect(button().textContent).toBe("Apollo");
  set({ defaultValue: "Apollo", onEditingChange: (next, { cancel }) => next || cancel() });
  await userEvent.click(button());
  await userEvent.keyboard("Atlas{Escape}");
  expect(input().value).toBe("Atlas");
});

function InDialog() {
  const [open, setOpen] = useState(true);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Content>
        <Dialog.Title>Project</Dialog.Title>
        <InlineEdit label="project name" defaultValue="Apollo" />
      </Dialog.Content>
    </Dialog.Root>
  );
}

const dialogText = () => document.querySelector<HTMLElement>(".culmen-inline-edit__value");

test("Escape puts the text back and leaves the dialog around it open", async () => {
  onTestFinished(mount(<InDialog />, host));
  await expect.poll(dialogText).not.toBe(null);
  await userEvent.click(dialogText()!);
  await userEvent.keyboard("Atlas{Escape}");
  expect(dialogText()!.textContent).toBe("Apollo");
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(dialogText()?.checkVisibility()).toBe(true);
});

test("keeps what a person typed before React hydrates", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const changes: string[] = [];
  const view = (
    <InlineEdit
      label="project name"
      defaultValue="Apollo"
      defaultEditing
      onValueChange={(value) => changes.push(value)}
    />
  );
  host.innerHTML = renderToString(view);
  await userEvent.fill(input(), "Atlas");
  const root = await act(async () => hydrateRoot(host, view));
  expect(input().value).toBe("Atlas");
  await act(async () => userEvent.keyboard("{Enter}"));
  expect(changes).toEqual(["Atlas"]);
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

test("leaves the focus alone when an Activity shows an open edit again", async () => {
  const failed = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", failed);
  const { dispose, set } = mountWith<"visible" | "hidden">(
    "visible",
    (mode) => (
      <StrictMode>
        <button>Tab</button>
        <Activity mode={mode}>
          <InlineEdit label="project name" defaultEditing />
        </Activity>
      </StrictMode>
    ),
    host,
  );
  onTestFinished(() => {
    window.removeEventListener("error", failed);
    dispose();
  });
  await expect.poll(() => document.activeElement).toBe(input());
  await userEvent.keyboard("Bob");
  set("hidden");
  await new Promise(requestAnimationFrame);
  button().focus();
  set("visible");
  await new Promise(requestAnimationFrame);
  expect(document.activeElement).toBe(button());
  expect(input().value).toBe("Bob");
  expect(failed).not.toHaveBeenCalled();
});
