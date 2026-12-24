import "@culmen/css/reactions.css";
import { describeReactions, reactionsFixture } from "@culmen/conformance/reactions";
import { render } from "@solidjs/web";
import type { EmojiGroup } from "@culmen/core";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Dialog } from "../dialog/index.ts";
import { Reactions } from "./reactions.tsx";

describeReactions(
  (props, container) => {
    const dispose = render(() => <Reactions reactions={reactionsFixture} {...props} />, container);
    flush();
    return dispose;
  },
  (props, container) => {
    const [reactions, setReactions] = createSignal(props.reactions);
    const dispose = render(() => <Reactions {...props} reactions={reactions()} />, container);
    flush();
    return {
      update: (next) => {
        setReactions(next);
        flush();
      },
      dispose,
    };
  },
);

const dialog = () => document.querySelector('[role="dialog"], dialog[open]');
const search = () => document.querySelector(".culmen-emoji-picker__search");
const choices = () => document.querySelector(".culmen-reactions__choices");

test("Escape closes the choices before the dialog around them", async () => {
  const container = document.body.appendChild(document.createElement("main"));
  const dispose = render(
    () => (
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Message</Dialog.Title>
          <Reactions reactions={reactionsFixture} onReact={() => {}} />
        </Dialog.Content>
      </Dialog.Root>
    ),
    container,
  );
  flush();
  await expect.poll(dialog).not.toBeNull();
  await userEvent.click(document.querySelector(".culmen-reactions__add")!);
  expect(choices()).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  expect(choices()).toBeNull();
  expect(dialog()).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialog).toBeNull();
  dispose();
  container.remove();
});

test("reacts with any emoji from the whole picker", async () => {
  const onReact = vi.fn();
  const container = document.body.appendChild(document.createElement("main"));
  const dispose = render(
    () => <Reactions reactions={reactionsFixture} anyEmoji onReact={onReact} />,
    container,
  );
  flush();
  const add = document.querySelector<HTMLElement>(".culmen-reactions__add")!;
  await userEvent.click(add);
  await userEvent.click(document.querySelector(".culmen-reactions__any")!);
  expect(choices()).toBeNull();
  await expect.poll(() => document.activeElement === search()).toBe(true);
  await userEvent.keyboard("pizza{Enter}");
  expect(onReact.mock.lastCall![0]).toEqual({ emoji: "🍕", label: "pizza", reacted: true });
  await expect.poll(() => document.activeElement).toBe(add);
  await userEvent.click(add);
  await userEvent.click(document.querySelector(".culmen-reactions__any")!);
  await expect.poll(() => document.activeElement === search()).toBe(true);
  await userEvent.keyboard("thumbs up{Enter}");
  expect(onReact.mock.lastCall![0]).toMatchObject({ emoji: "👍", reacted: false });
  dispose();
  container.remove();
});

test("does not open the picker over what the person moved on to while it loaded", async () => {
  const loading = Promise.withResolvers<readonly EmojiGroup[]>();
  const container = document.body.appendChild(document.createElement("main"));
  const dispose = render(
    () => (
      <>
        <Reactions
          reactions={reactionsFixture}
          anyEmoji={() => loading.promise}
          onReact={() => {}}
        />
        <input aria-label="Prompt" />
      </>
    ),
    container,
  );
  flush();
  await userEvent.click(document.querySelector(".culmen-reactions__add")!);
  await userEvent.click(document.querySelector(".culmen-reactions__any")!);
  const prompt = container.querySelector("input")!;
  await userEvent.click(prompt);
  loading.resolve([]);
  await loading.promise;
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(document.activeElement).toBe(prompt);
  dispose();
  container.remove();
});
