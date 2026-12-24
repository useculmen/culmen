import { sharedAnnouncer } from "@culmen/core";
import { StrictMode, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { CodeBlock } from "./code-block/code-block.tsx";
import { MessageActions } from "./message-actions/message-actions.tsx";
import { mount } from "./story-support/mount.tsx";
import { TextArea } from "./text-area/text-area.tsx";

let dispose = () => {};

beforeEach(() => void vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue());

afterEach(() => {
  dispose();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const heard = () =>
  sharedAnnouncer()
    .history()
    .map(({ text }) => text);

const pressCopy = () => userEvent.click(document.querySelector("button")!);

test.each<[string, () => ReactNode, () => Promise<void>, string]>([
  ["CodeBlock", () => <CodeBlock code="pnpm test" />, pressCopy, "Copied"],
  [
    "MessageActions",
    () => <MessageActions aria-label="Message" copyText="Hello" />,
    pressCopy,
    "Copied",
  ],
  [
    "TextArea",
    () => <TextArea label="Note" characterLimit={5} />,
    () => userEvent.type(document.querySelector("textarea")!, "Hiya"),
    "1 character left",
  ],
])("%s speaks its status once, through the shared queue", async (_name, view, act, words) => {
  dispose = mount(<StrictMode>{view()}</StrictMode>, document.body);
  const before = heard().length;
  await act();
  await expect.poll(() => heard().slice(before), { timeout: 5000 }).toEqual([words]);
});
