import { sharedAnnouncer } from "@culmen/core";
import { StrictMode, Suspense, use, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { AgentStatus } from "./agent-status/agent-status.tsx";
import { CodeBlock } from "./code-block/code-block.tsx";
import { MessageActions } from "./message-actions/message-actions.tsx";
import { mount, mountWith } from "./story-support/mount.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { ToolCall } from "./tool-call/tool-call.tsx";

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

test.each<[string, (status: "running" | "failed") => ReactNode, string]>([
  ["AgentStatus", (status) => <AgentStatus status={status} />, "Stopped on an error"],
  ["ToolCall", (status) => <ToolCall tool="search_docs" status={status} />, "search_docs: Failed"],
])("%s speaks the status it changes to", async (_name, view, words) => {
  const changing = mountWith<"running" | "failed">(
    "running",
    (status) => <StrictMode>{view(status)}</StrictMode>,
    document.body,
  );
  dispose = changing.dispose;
  const before = heard().length;
  changing.set("failed");
  await expect.poll(() => heard().slice(before), { timeout: 5000 }).toEqual([words]);
});

test("a status that changes while its boundary waits is spoken when it returns", async () => {
  const later = Promise.withResolvers<string>();
  const Later = () => use(later.promise);
  const changing = mountWith(
    false,
    (failed) => (
      <Suspense>
        <AgentStatus status={failed ? "failed" : "running"} />
        {failed && <Later />}
      </Suspense>
    ),
    document.body,
  );
  dispose = changing.dispose;
  const before = heard().length;
  changing.set(true);
  later.resolve("Report");
  await expect
    .poll(() => heard().slice(before), { timeout: 5000 })
    .toEqual(["Stopped on an error"]);
});
