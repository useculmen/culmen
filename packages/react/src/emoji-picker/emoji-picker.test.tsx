import "@culmen/css/emoji-picker.css";
import { describeEmojiPicker } from "@culmen/conformance/emoji-picker";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { EmojiPicker } from "./emoji-picker.tsx";

describeEmojiPicker(({ class: className, ...props }, container) =>
  mount(<EmojiPicker {...props} className={className} />, container),
);

const panel = () => document.querySelector(".culmen-emoji-picker__panel");

test("a second press of the button closes the panel", async () => {
  const main = document.body.appendChild(document.createElement("main"));
  const dispose = mount(<EmojiPicker onSelect={() => {}} />, main);
  onTestFinished(() => {
    dispose();
    main.remove();
  });
  const button = main.querySelector("button")!;
  await userEvent.click(button);
  await expect.poll(panel).not.toBeNull();
  expect(button).toHaveAttribute("aria-expanded", "true");
  await userEvent.click(button);
  await expect.poll(panel).toBeNull();
  expect(button).toHaveAttribute("aria-expanded", "false");
});
