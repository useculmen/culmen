import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Reasoning } from "./reasoning/reasoning.tsx";
import { mount, mountWith } from "./story-support/mount.tsx";

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const details = () => document.querySelector("details")!;
const press = () => userEvent.click(document.querySelector("summary")!);

test("a press that the app refuses leaves it closed", async () => {
  const onOpenChange = vi.fn((_, change: { cancel: () => void }) => change.cancel());
  dispose = mount(<Reasoning onOpenChange={onOpenChange}>Thinking</Reasoning>, document.body);
  await press();
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  expect(details().open).toBe(false);
});

test("the app controls whether it is open", async () => {
  const onOpenChange = vi.fn();
  const view = mountWith(
    false,
    (open) => (
      <Reasoning
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next);
          if (onOpenChange.mock.calls.length > 1) view.set(next);
        }}
      >
        Thinking
      </Reasoning>
    ),
    document.body,
  );
  dispose = view.dispose;
  await press();
  await expect.poll(() => onOpenChange.mock.calls).toEqual([[true]]);
  expect(details().open).toBe(false);
  await press();
  await expect.poll(() => details().open).toBe(true);
  await new Promise((done) => setTimeout(done, 50));
  expect(onOpenChange).toHaveBeenCalledTimes(2);
  view.set(false);
  expect(details().open).toBe(false);
});

test("a press that a controlling app ignores is forgotten when it gives up control", async () => {
  const onOpenChange = vi.fn();
  const view = mountWith<boolean | undefined>(
    true,
    (open) => (
      <Reasoning defaultOpen open={open} onOpenChange={onOpenChange}>
        Thinking
      </Reasoning>
    ),
    document.body,
  );
  dispose = view.dispose;
  await press();
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  view.set(undefined);
  expect(details().open).toBe(true);
});
