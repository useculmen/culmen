import "@culmen/css/emoji-picker.css";
import type { EmojiGroup } from "@culmen/core";
import { Suspense, use } from "react";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { EmojiPicker } from "./emoji-picker/emoji-picker.tsx";
import { mountWith } from "./story-support/mount.tsx";

test("a popup that loads while its boundary waits still opens", async () => {
  const later = Promise.withResolvers<string>();
  const emoji = Promise.withResolvers<readonly EmojiGroup[]>();
  const Later = () => use(later.promise);
  const { dispose, set } = mountWith(
    false,
    (waits) => (
      <Suspense>
        <EmojiPicker load={() => emoji.promise} />
        {waits && <Later />}
      </Suspense>
    ),
    document.body.appendChild(document.createElement("main")),
  );
  onTestFinished(() => document.body.replaceChildren());
  const button = document.querySelector<HTMLElement>("button")!;
  await userEvent.hover(button);
  set(true);
  emoji.resolve([{ id: "a", label: "A", emoji: [{ character: "🍕", name: "pizza" }] }]);
  await new Promise((resolve) => setTimeout(resolve, 200));
  later.resolve("Report");
  await expect.poll(() => button.checkVisibility()).toBe(true);
  await userEvent.click(button);
  await expect.poll(() => document.querySelector("[role=gridcell]")).not.toBeNull();
  dispose();
});
