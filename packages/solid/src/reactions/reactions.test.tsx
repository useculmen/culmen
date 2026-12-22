import "@culmen/css/reactions.css";
import { describeReactions, reactionsFixture } from "@culmen/conformance/reactions";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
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
