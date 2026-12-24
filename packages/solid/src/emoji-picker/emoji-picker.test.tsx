import "@culmen/css/emoji-picker.css";
import { describeEmojiPicker } from "@culmen/conformance/emoji-picker";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { EmojiPicker } from "./emoji-picker.tsx";

describeEmojiPicker((props, container) => {
  const dispose = render(() => <EmojiPicker {...props} />, container);
  flush();
  return dispose;
});

const panel = () => document.querySelector(".culmen-emoji-picker__panel");

test("a second press of the button closes the panel", async () => {
  const main = document.body.appendChild(document.createElement("main"));
  const dispose = render(() => <EmojiPicker onSelect={() => {}} />, main);
  onTestFinished(() => {
    dispose();
    main.remove();
  });
  const button = main.querySelector("button")!;
  await userEvent.click(button);
  await expect.poll(panel).not.toBeNull();
  expect(button.getAttribute("aria-expanded")).toBe("true");
  await userEvent.click(button);
  await expect.poll(panel).toBeNull();
  expect(button.getAttribute("aria-expanded")).toBe("false");
});
