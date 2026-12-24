import "@culmen/css/reactions.css";
import { describeReactions, reactionsFixture } from "@culmen/conformance/reactions";
import type { EmojiGroup } from "@culmen/core";
import type { ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Dialog } from "../dialog/index.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Reactions } from "./reactions.tsx";

describeReactions(
  ({ class: className, ...props }, container) =>
    mount(<Reactions reactions={reactionsFixture} {...props} className={className} />, container),
  ({ class: className, reactions, ...props }, container) => {
    const { dispose, set } = mountWith(
      reactions,
      (shown) => <Reactions {...props} className={className} reactions={shown} />,
      container,
    );
    return { dispose, update: set };
  },
);

const dialog = () => document.querySelector('[role="dialog"], dialog[open]');
const search = () => document.querySelector(".culmen-emoji-picker__search");
const choices = () => document.querySelector(".culmen-reactions__choices");
const press = (part: string) =>
  userEvent.click(document.querySelector(`.culmen-reactions__${part}`)!);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const openPicker = async () => {
  await press("add");
  await press("any");
  await expect.poll(() => document.activeElement === search()).toBe(true);
};

const show = (element: ReactNode) => {
  dispose = mount(element, document.body.appendChild(document.createElement("main")));
};

test("Escape closes the choices before the dialog around them", async () => {
  show(
    <Dialog.Root defaultOpen>
      <Dialog.Content>
        <Dialog.Title>Message</Dialog.Title>
        <Reactions reactions={reactionsFixture} onReact={() => {}} />
      </Dialog.Content>
    </Dialog.Root>,
  );
  await expect.poll(dialog).not.toBeNull();
  await press("add");
  expect(choices()).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  expect(choices()).toBeNull();
  expect(dialog()).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialog).toBeNull();
});

test("reacts with any emoji from the whole picker", async () => {
  const onReact = vi.fn();
  show(<Reactions reactions={reactionsFixture} anyEmoji onReact={onReact} />);
  await press("add");
  await press("any");
  expect(choices()).toBeNull();
  await expect.poll(() => document.activeElement === search()).toBe(true);
  await userEvent.keyboard("pizza{Enter}");
  expect(onReact.mock.lastCall![0]).toEqual({ emoji: "🍕", label: "pizza", reacted: true });
  await expect
    .poll(() => document.activeElement)
    .toBe(document.querySelector(".culmen-reactions__add"));
  await press("add");
  await press("any");
  await expect.poll(() => document.activeElement === search()).toBe(true);
  await userEvent.keyboard("thumbs up{Enter}");
  expect(onReact.mock.lastCall![0]).toMatchObject({ emoji: "👍", reacted: false });
});

test("does not open the picker over what the person moved on to while it loaded", async () => {
  const loading = Promise.withResolvers<readonly EmojiGroup[]>();
  show(
    <>
      <Reactions reactions={reactionsFixture} anyEmoji={() => loading.promise} onReact={() => {}} />
      <input aria-label="Prompt" />
    </>,
  );
  await press("add");
  await press("any");
  const prompt = document.querySelector("input")!;
  await userEvent.click(prompt);
  loading.resolve([]);
  await loading.promise;
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(document.activeElement).toBe(prompt);
});

test("moves the focus to the add button when a reaction leaves while the window is in the background", async () => {
  const { dispose: stop, set } = mountWith(
    reactionsFixture,
    (reactions) => <Reactions reactions={reactions} onReact={() => {}} />,
    document.body,
  );
  dispose = stop;
  const seen = [...document.querySelectorAll<HTMLElement>(".culmen-reactions__reaction")].at(-1)!;
  seen.focus();
  seen.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  set(reactionsFixture.slice(0, 1));
  expect(document.activeElement).toBe(document.querySelector(".culmen-reactions__add"));
});

test("opens the picker at the add button that shows now", async () => {
  const { dispose: stop, set } = mountWith(
    true,
    (connected) => (
      <div style={{ padding: "10rem" }}>
        <Reactions
          reactions={reactionsFixture}
          anyEmoji
          onReact={connected ? () => {} : undefined}
        />
      </div>
    ),
    document.body,
  );
  dispose = stop;
  await openPicker();
  await userEvent.keyboard("{Escape}");
  set(false);
  set(true);
  await openPicker();
  const panel = document.querySelector(".culmen-emoji-picker__panel")!;
  await expect.poll(() => panel.getBoundingClientRect().top).toBeGreaterThan(100);
});
