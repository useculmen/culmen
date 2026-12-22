import "@culmen/css/button.css";
import "@culmen/css/toast.css";
import { describeToast } from "@culmen/conformance/toast";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Toaster, createToaster, toast, undoAction } from "./toast.tsx";

describeToast((props, container) => {
  const queue = createToaster(
    props.toastDuration === undefined ? {} : { duration: props.toastDuration },
  );
  const duration = props.toastDuration === undefined ? Infinity : props.duration;
  const dispose = render(
    () => (
      <Toaster
        toaster={queue}
        side={props.side ?? "bottom"}
        align={props.align ?? "end"}
        class={props.class ?? ""}
        expanded={props.expanded ?? false}
      />
    ),
    container,
  );
  flush();
  for (let index = 0; index < (props.count ?? 1); index++)
    queue({
      title: index === 0 ? props.title : `${props.title} ${index + 1}`,
      description: props.description,
      type: props.type ?? "default",
      ...(duration !== undefined && { duration }),
      ...(props.action && { action: props.action }),
    });
  return () => {
    queue.dismiss();
    dispose();
  };
});

const durations = (queue: typeof toast) => queue.toasts().map((item) => item.duration);

describe("Toast durations", () => {
  const action = { label: "Undo" };

  test.each([
    ["the shared queue", () => toast],
    ["a queue of its own", () => createToaster()],
  ])("times out after 5 s on %s, except errors and actions", (_, create) => {
    const queue = create();
    queue("Saved");
    queue.error("Upload failed");
    queue("Archived", { action });
    expect(durations(queue)).toEqual([Infinity, Infinity, 5000]);
    queue.dismiss();
  });

  test("follows a toast as updates change its type or give it an action", () => {
    const queue = createToaster();
    const saving = queue.loading("Saving");
    expect(durations(queue)).toEqual([Infinity]);
    queue.update(saving, { type: "success" });
    expect(durations(queue)).toEqual([5000]);
    queue.update(saving, { action });
    expect(durations(queue)).toEqual([Infinity]);
    queue.update(saving, { type: "error" });
    expect(durations(queue)).toEqual([Infinity]);
  });

  test("keeps a duration the app gives, through later updates", () => {
    const queue = createToaster();
    const failed = queue.error("Upload failed", { duration: 8000 });
    queue.update(failed, { title: "Upload failed again" });
    expect(durations(queue)).toEqual([8000]);
  });
});

const mount = () => {
  const queue = createToaster();
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <>
        <input aria-label="Name" />
        <Toaster toaster={queue} />
      </>
    ),
    host,
  );
  flush();
  return {
    queue,
    input: host.querySelector("input")!,
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
};
const press = () => userEvent.keyboard("{Control>}z{/Control}");

describe("Undo from the keyboard", () => {
  test("runs the latest undo once, and leaves other actions alone", async () => {
    using view = mount();
    const calls: string[] = [];
    const undo = (name: string) =>
      undoAction({ label: "Undo", onAction: () => void calls.push(name) });
    view.queue("First", { action: undo("first") });
    view.queue("Second", { action: undo("second") });
    view.queue("Report", { action: { label: "Open", onAction: () => void calls.push("open") } });
    await press();
    await expect
      .poll(() => view.queue.toasts().map(({ title }) => title))
      .toEqual(["Report", "First"]);
    await press();
    await press();
    expect(calls).toEqual(["second", "first"]);
  });

  test("leaves the keys to a text field that has focus", async () => {
    using view = mount();
    const onAction = vi.fn();
    view.queue("Archived", { action: undoAction({ label: "Undo", onAction }) });
    await userEvent.click(view.input);
    await press();
    expect(onAction).not.toHaveBeenCalled();
    view.input.blur();
    await press();
    expect(onAction).toHaveBeenCalledOnce();
    expect(onAction.mock.lastCall![1]).toEqual({ source: "keyboard" });
  });

  test("keeps the toast while the undo runs", async () => {
    using view = mount();
    const { promise, resolve } = Promise.withResolvers<void>();
    const onAction = vi.fn(() => promise);
    view.queue("Archived", { action: undoAction({ label: "Undo", onAction }) });
    await press();
    await press();
    expect(onAction).toHaveBeenCalledOnce();
    expect(view.queue.toasts()).toHaveLength(1);
    resolve();
    await expect.poll(() => view.queue.toasts()).toEqual([]);
  });

  test("runs an undo once when the button and the keys are both used", async () => {
    using view = mount();
    const { promise, resolve } = Promise.withResolvers<void>();
    const onAction = vi.fn(() => promise);
    view.queue("Archived", { action: undoAction({ label: "Undo", onAction }) });
    await userEvent.click(page.getByRole("button", { name: "Undo" }));
    await press();
    expect(onAction).toHaveBeenCalledOnce();
    resolve();
    await expect.poll(() => view.queue.toasts()).toEqual([]);
  });

  test("does not start an undo again from the button while the keys run it", async () => {
    using view = mount();
    const { promise, resolve } = Promise.withResolvers<void>();
    const onAction = vi.fn(() => promise);
    view.queue("Archived", { action: undoAction({ label: "Undo", onAction }) });
    await press();
    await userEvent.click(page.getByRole("button", { name: "Undo" }));
    expect(onAction).toHaveBeenCalledOnce();
    resolve();
    await expect.poll(() => view.queue.toasts()).toEqual([]);
  });

  test("runs the undo of a toast that stays once, also when toasts share the action", async () => {
    using view = mount();
    const onAction = vi.fn();
    const action = undoAction({ label: "Undo", onAction, dismiss: false });
    view.queue("Archived", { action });
    await press();
    await press();
    expect(onAction).toHaveBeenCalledOnce();
    view.queue("Archived again", { action });
    await press();
    expect(onAction).toHaveBeenCalledTimes(2);
  });

  test("does not undo again from the button or the keys once the button did it", async () => {
    using view = mount();
    const onAction = vi.fn();
    view.queue("Archived", { action: undoAction({ label: "Undo", onAction, dismiss: false }) });
    const button = page.getByRole("button", { name: "Undo" });
    await userEvent.click(button);
    await press();
    await userEvent.click(button);
    expect(onAction).toHaveBeenCalledOnce();
    expect(view.queue.toasts()).toHaveLength(1);
  });

  test("finds the latest undo across toasters and on other keyboard layouts", () => {
    using older = mount();
    using newer = mount();
    const calls: string[] = [];
    const undo = (name: string) =>
      undoAction({ label: "Undo", onAction: () => void calls.push(name) });
    older.queue("Older", { action: undo("older") });
    newer.queue("Newer", { action: undo("newer") });
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true, cancelable: true }),
    );
    expect(calls).toEqual(["newer"]);
  });
});
