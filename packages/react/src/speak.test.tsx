import { sharedAnnouncer } from "@culmen/core";
import { StrictMode, Suspense, use, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { AgentStatus } from "./agent-status/agent-status.tsx";
import { ApprovalRequest } from "./approval-request/approval-request.tsx";
import { CodeBlock } from "./code-block/code-block.tsx";
import { Conversation } from "./conversation/conversation.tsx";
import { Message } from "./message/message.tsx";
import { MessageActions } from "./message-actions/message-actions.tsx";
import { MessageVersions } from "./message-versions/message-versions.tsx";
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

test.each<[string, (changed: boolean, later: ReactNode) => ReactNode, string[]]>([
  [
    "AgentStatus",
    (failed, later) => (
      <>
        <AgentStatus status={failed ? "failed" : "running"} />
        {later}
      </>
    ),
    ["Stopped on an error"],
  ],
  [
    "MessageVersions",
    (changed, later) => (
      <>
        <MessageVersions total={3} value={changed ? 2 : 1} />
        {later}
      </>
    ),
    ["Version 2 of 3"],
  ],
  [
    "Conversation",
    (changed, later) => (
      <Conversation aria-label="Chat">
        {changed && <Message author="Agent">Here is the {later}</Message>}
      </Conversation>
    ),
    ["Agent: Here is the Report"],
  ],
  [
    "ApprovalRequest",
    (_changed, later) => (
      <ApprovalRequest title="Allow bash?" onApprove={() => {}} onDeny={() => {}}>
        {later}
      </ApprovalRequest>
    ),
    [],
  ],
])("%s says what changed while its boundary waited, and nothing twice", async (_, view, words) => {
  const later = Promise.withResolvers<string>();
  const Later = () => use(later.promise);
  const changing = mountWith(
    false,
    (changed) => (
      <Suspense>
        {view(changed, changed && <Later />)}
        <p>Shown</p>
      </Suspense>
    ),
    document.body,
  );
  dispose = changing.dispose;
  await new Promise((resolve) => setTimeout(resolve, 200));
  const before = heard().length;
  changing.set(true);
  await new Promise((resolve) => setTimeout(resolve, 50));
  later.resolve("Report");
  await expect.poll(() => document.querySelector("p")!.checkVisibility()).toBe(true);
  await expect.poll(() => heard().slice(before), { timeout: 5000 }).toEqual(words);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(heard().slice(before)).toEqual(words);
});
