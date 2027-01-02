import "@culmen/css/media-viewer.css";
import { cropperPicture } from "@culmen/conformance/image-cropper-fixture";
import { groupedCalls } from "@culmen/conformance/samples/tool-call-group";
import {
  sharedAnnouncer,
  type ActivityEntry,
  type ArtifactStatus,
  type LiveViewStatus,
  type ToolCallStatus,
} from "@culmen/core";
import { useLayoutEffect, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ActivityLog } from "./activity-log/activity-log.tsx";
import { FilterBar } from "./filter-bar/filter-bar.tsx";
import { AgentStatus } from "./agent-status/agent-status.tsx";
import { AgentPresence } from "./agent-presence/agent-presence.tsx";
import { ApprovalRequest } from "./approval-request/approval-request.tsx";
import { ArtifactPanel } from "./artifact-panel/artifact-panel.tsx";
import type { ApprovalTargetStatus } from "./approval-request/types.ts";
import { Chart } from "./chart/chart.tsx";
import { Conversation } from "./conversation/conversation.tsx";
import { ImageCropper } from "./image-cropper/image-cropper.tsx";
import { Message } from "./message/message.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { MessageVersions } from "./message-versions/message-versions.tsx";

import { createRunLog } from "@culmen/core/engines/runs";
import { VoiceSession } from "./voice-session/voice-session.tsx";
import { DataTable } from "./data-table/data-table.tsx";
import { FileUpload } from "./file-upload/file-upload.tsx";
import { Spinner } from "./spinner/spinner.tsx";
import { documentChanges, documentText } from "@culmen/conformance/samples/document";
import { DocumentEditor } from "./document-editor/document-editor.tsx";
import { FileViewer } from "./file-viewer/file-viewer.tsx";
import { PdfViewer } from "./pdf-viewer/pdf-viewer.tsx";
import { agreement, loadPdfLibrary } from "@culmen/conformance/samples/pdf";
import { LiveView } from "./live-view/live-view.tsx";
import { MediaViewer } from "./media-viewer/media-viewer.tsx";
import { RequestInbox } from "./request-inbox/request-inbox.tsx";
import { mountWith } from "./story-support/mount.tsx";
import { ToolCallGroup } from "./tool-call-group/tool-call-group.tsx";
import { ToolCall } from "./tool-call/tool-call.tsx";
import { Tour } from "./tour/tour.tsx";

let dispose = () => {};

beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }));

afterEach(() => {
  dispose();
  vi.advanceTimersByTime(60_000);
  Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
  vi.useRealTimers();
  document.body.replaceChildren();
});

function show<T>(first: T, view: (given: T) => ReactNode) {
  const changing = mountWith(first, view, document.body);
  dispose = changing.dispose;
  return changing.set;
}

const hear = async (change: () => unknown) => {
  await change();
  await Promise.resolve();
  vi.advanceTimersByTime(60_000);
  return sharedAnnouncer()
    .history()
    .map(({ text, priority }) => `${priority}: ${text}`);
};

test("a live region is off before the browser first draws it", () => {
  const regions: (string | null)[] = [];
  const Page = () => {
    useLayoutEffect(() => {
      for (const region of document.querySelectorAll(
        "[role='log'], [role='status']:not([data-culmen-announcer])",
      ))
        regions.push(region.getAttribute("aria-live"));
    }, []);
    return (
      <>
        <Conversation aria-label="Chat">
          <Message author="Agent" streaming>
            One
          </Message>
        </Conversation>
        <Spinner label="Loading" />
        <FileViewer fileName="lease.docx" />
      </>
    );
  };
  show(undefined, () => <Page />);
  expect(regions).toEqual(["off", "off", "off"]);
});

test("a tool reports only trouble, and every step at the level full", async () => {
  const set = show<"preparing" | "running" | "done" | "failed">("preparing", (status) => (
    <ToolCall tool="search" status={status} />
  ));
  expect(await hear(() => set("running"))).toEqual([]);
  expect(await hear(() => set("failed"))).toEqual(["next: search: Failed"]);
  sharedAnnouncer().setLevel("full");
  expect(await hear(() => set("done"))).toContain("next: search: Done");
});

const showCalls = (open: boolean, ...statuses: ToolCallStatus[]) => {
  const set = show(groupedCalls(...statuses), (calls) => (
    <ToolCallGroup calls={calls} duration={12} defaultOpen={open}>
      {(call) => <ToolCall tool={call.tool} status={call.status} />}
    </ToolCallGroup>
  ));
  return (...next: ToolCallStatus[]) => set(groupedCalls(...next));
};

test.each([false, true])(
  "six calls that fail are read as one, with the line open: %s",
  async (open) => {
    const change = showCalls(
      open,
      "running",
      "running",
      "running",
      "running",
      "running",
      "running",
    );
    expect(
      await hear(() => change("failed", "failed", "done", "failed", "denied", "failed")),
    ).toEqual(["next: 4 failed, 1 denied"]);
  },
);

test("a group of calls reads each problem once, and one that waits by itself", async () => {
  const change = showCalls(false, "running");
  expect(await hear(() => change("done", "running"))).toEqual([]);
  expect(await hear(() => change("done", "waiting"))).toEqual([
    "next: search_docs: Waiting for you",
  ]);
  expect(await hear(() => change("done", "denied"))).toHaveLength(2);
  expect(await hear(() => change("done", "denied", "running"))).toHaveLength(2);
  expect((await hear(() => change("done", "denied", "done"))).slice(1)).toEqual([
    "next: search_docs: Denied",
  ]);
});

test("a call that failed alone is not read again when another joins", async () => {
  const change = showCalls(false, "running");
  expect(await hear(() => change("failed"))).toEqual(["next: read_file: Failed"]);
  expect(await hear(() => change("failed", "running"))).toHaveLength(1);
});

test("a problem is still read when the next call starts right after it", async () => {
  const change = showCalls(false, "done", "running");
  const words = await hear(async () => {
    change("done", "failed");
    await Promise.resolve();
    change("done", "failed", "running");
  });
  expect(words).toEqual(["next: search_docs: Failed"]);
});

test("at the level full a group reads what runs and how long it took", async () => {
  const change = showCalls(false, "done", "running");
  sharedAnnouncer().setLevel("full");
  expect(await hear(() => change("done", "done", "running"))).toEqual([
    "next: 3 steps, Running edit_file",
  ]);
  expect((await hear(() => change("done", "done", "done"))).slice(1)).toEqual([
    "next: 3 steps, 12 seconds",
  ]);
});

test("two agents with the same status are read once, and two that differ each", async () => {
  const set = show<"running" | "waiting" | "failed">("running", (status) => (
    <>
      <AgentStatus status={status} label={status === "failed" ? "Billing failed" : undefined} />
      <AgentStatus status={status} label={status === "failed" ? "Search failed" : undefined} />
    </>
  ));
  const waiting = await hear(() => set("waiting"));
  expect(waiting).toHaveLength(1);
  expect((await hear(() => set("failed"))).slice(1)).toEqual([
    "next: Billing failed",
    "next: Search failed",
  ]);
});

test("a status that is over before its turn is not read", async () => {
  const set = show<"running" | "waiting">("running", (status) => <AgentStatus status={status} />);
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow drop_table to run?", { priority: "now" });
    set("waiting");
    await Promise.resolve();
    set("running");
  });
  expect(words).toEqual(["now: Allow drop_table to run?"]);
});

const answer =
  "The totals match for every month. I compared the invoices in the new table with the old one, month by month and customer by customer. Three invoices from March had a different rounding, so I read them again. None is missing.";

const decide = { onApprove: () => {}, onDeny: () => {} };

test("an approval goes first, and once, when everything changes together", async () => {
  const title = "Allow drop_table to run?";
  const set = show(false, (finished) => (
    <>
      <Conversation aria-label="Conversation">
        <Message author="Agent" streaming={!finished}>
          <p>{answer}</p>
          <ToolCall tool="compare_totals" status={finished ? "done" : "running"} />
        </Message>
      </Conversation>
      <AgentStatus status={finished ? "waiting" : "running"} />
      <AgentStatus status={finished ? "waiting" : "running"} />
      <RequestInbox items={finished ? [{ id: "1", title, kind: "approval" }] : []} />
      {finished && <ApprovalRequest title="Allow drop_table to run?" risk="high" {...decide} />}
    </>
  ));
  const words = await hear(() => set(true));
  expect(words[0]).toMatch(/^now: .*Allow drop_table to run\?$/);
  expect(words.filter((line) => line.includes("Waiting for you"))).toHaveLength(1);
  expect(words).toContainEqual(
    expect.stringMatching(/^next: Agent: The totals match .* customer\. \d+ more words\.$/),
  );
  expect(words).toHaveLength(3);
});

test("an approval says its request, then once why it can no longer be allowed", async () => {
  const set = show<ApprovalTargetStatus | undefined>(
    undefined,
    (status) =>
      status && (
        <ApprovalRequest title="Allow update_order to run?" targetStatus={status} {...decide} />
      ),
  );
  const appeared = await hear(() => set("outdated"));
  expect(appeared).toEqual([
    "now: Allow update_order to run?",
    expect.stringMatching(/^next: You can't allow this, because what it is about has changed\./),
  ]);
  const target = document.querySelector(".culmen-approval-request__target")!;
  expect(target.getAttribute("aria-live")).toBe("off");
  const both = await hear(() => set("missing"));
  expect(both.slice(appeared.length)).toEqual([
    "next: You can't allow this, because what it is about is gone.",
  ]);
  expect(await hear(() => set("current"))).toEqual(both);
});

test("a second request with the same title is read", async () => {
  const set = show(1, (id) => <ApprovalRequest key={id} title="Allow bash?" {...decide} />);
  await hear(() => {});
  expect(await hear(() => set(2))).toEqual(["now: Allow bash?", "now: Allow bash?"]);
});

test("a response is silent while it streams, and read in full at the level full", async () => {
  const set = show({ text: "The totals", streaming: true }, ({ text, streaming }) => (
    <Conversation aria-label="Conversation">
      <Message author="Agent" streaming={streaming}>
        <p>{text}</p>
        <button type="button">Copy</button>
      </Message>
    </Conversation>
  ));
  expect(await hear(() => set({ text: answer, streaming: true }))).toEqual([]);
  sharedAnnouncer().setLevel("full");
  expect(await hear(() => set({ text: answer, streaming: false }))).toEqual([
    `next: Agent: ${answer}`,
  ]);
});

test("every response is read when several finish or a prompt waits below", async () => {
  const set = show(false, (done) => (
    <Conversation aria-label="Conversation">
      <Message author="Ada" streaming={!done}>
        First
      </Message>
      <Message author="Ben" streaming={!done}>
        <pre>let a</pre>
      </Message>
      <Message author="You" from="user">
        Next prompt
      </Message>
      {done && (
        <Message author="Cal" streaming>
          Third
        </Message>
      )}
    </Conversation>
  ));
  expect(await hear(() => set(true))).toEqual(["next: Ada: First", "next: Ben: Code"]);
});

test("a message from someone else is read, and the person's own is not", async () => {
  const own = { from: "user", text: "Compare them" } as const;
  const other = { from: "person", text: "On it" } as const;
  const older = { from: "person", text: "Older" } as const;
  const set = show<readonly { from: "user" | "person"; text: string }[]>([], (messages) => (
    <Conversation aria-label="Conversation">
      {messages.map(({ from, text }) => (
        <Message key={text} author="Ada" from={from}>
          {text}
        </Message>
      ))}
    </Conversation>
  ));
  expect(await hear(() => set([own]))).toEqual([]);
  expect(await hear(() => set([own, other]))).toEqual(["next: Ada: On it"]);
  expect(await hear(() => set([older, own, other]))).toEqual(["next: Ada: On it"]);
});

const attach = (...names: string[]) => {
  const files = new DataTransfer();
  for (const name of names) files.items.add(new File(["a"], name));
  const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
  input.files = files.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

test("a refused file is read once, and not when the notice goes before its turn", async () => {
  show(null, () => (
    <PromptInput aria-label="Prompt" accept=".txt" attachable onSubmit={() => {}} />
  ));
  const refusal = "next: run.exe is not a file type that can be attached.";
  expect(await hear(() => attach("run.exe"))).toEqual([refusal]);
  await hear(() => attach("a.txt"));
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    attach("run.exe");
    await Promise.resolve();
    attach("b.txt");
  });
  expect(words).toEqual([refusal, "now: Allow bash?"]);
});

test("a chart reads the point that a person moves to with the keys", async () => {
  show(null, () => (
    <Chart
      aria-label="Visitors"
      data={[
        { month: "January", visitors: 186 },
        { month: "February", visitors: 305 },
      ]}
      x="month"
      series={[{ key: "visitors", label: "Visitors" }]}
    />
  ));
  const plot = document.querySelector(".culmen-chart__plot")!;
  const press = (key: string) =>
    flushSync(() => plot.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
  expect(await hear(() => press("ArrowRight"))).toEqual(["next: January: Visitors 186"]);
  expect(await hear(() => press("Home"))).toHaveLength(1);
  expect((await hear(() => press("End"))).slice(1)).toEqual(["next: February: Visitors 305"]);
});

test("each step of a tour is read, and not when the tour closed before its turn", async () => {
  const steps = ["First", "Second"].map((title) => ({ title, description: `${title} step.` }));
  const set = show(true, (open) => <Tour open={open} steps={steps} />);
  const words = await hear(() => userEvent.click(page.getByRole("button", { name: "Next" })));
  expect(words).toEqual(["next: Second Second step."]);
  set(false);
  set(true);
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
  const next = page.getByRole("button", { name: "Next" }).element() as HTMLElement;
  const later = await hear(() => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    flushSync(() => next.click());
    set(false);
  });
  expect(later.slice(1)).toEqual(["now: Allow bash?"]);
});

test("an agent that uses the page is read, and at the level quiet only what the person did", async () => {
  const element = document.body.appendChild(document.createElement("button"));
  const agent = { kind: "agent", id: "a", name: "Order agent" } as const;
  const setUsing = show(false, (using) => (
    <>
      <AgentPresence agents={using ? [{ agent, element, status: "running" }] : []} />
      <MessageVersions total={3} />
    </>
  ));
  expect(await hear(() => setUsing(true))).toEqual(["whenever: Order agent is using this page"]);
  setUsing(false);
  sharedAnnouncer().setLevel("quiet");
  const words = await hear(() => {
    setUsing(true);
    document.querySelector<HTMLElement>(".culmen-message-versions__next")!.click();
  });
  expect(words.slice(1)).toEqual(["next: Version 2 of 3"]);
});

test("an agent that stopped waiting is not read", async () => {
  const element = document.body.appendChild(document.createElement("button"));
  const agent = { kind: "agent", id: "a", name: "Buyer" } as const;
  const setWaits = show(false, (waits) => (
    <AgentPresence agents={waits ? [{ agent, element, status: "waiting" }] : []} />
  ));
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    setWaits(true);
    await Promise.resolve();
    setWaits(false);
  });
  expect(words).toEqual(["now: Allow bash?"]);
});

test("an artifact says each time that a version ends, also when it ends the same way again", async () => {
  const set = show<ArtifactStatus>("running", (status) => (
    <ArtifactPanel
      items={[
        {
          id: "plan",
          title: "Plan",
          kind: "document",
          versions: [{ version: 1 }, { version: 2, status }],
        },
      ]}
    >
      Text
    </ArtifactPanel>
  ));
  let heard: string[] = [];
  for (const status of ["failed", "failed", "done", "done"] as const) {
    await hear(() => set("running"));
    heard = await hear(() => set(status));
  }
  const texts = heard.map((line) => line.slice(line.indexOf(" ") + 1));
  const failed = "Version 2 of Plan could not be finished";
  const ready = "Version 2 of Plan is ready";
  expect(texts).toEqual([failed, failed, ready, ready]);
});

test("a picture that cannot be read is said once", async () => {
  const set = show(cropperPicture, (src) => <ImageCropper label="Photo" src={src} alt="Photo" />);
  expect(await hear(() => {})).toEqual([]);
  const words = await hear(async () => {
    set("data:image/png,x");
    await expect.poll(() => document.querySelector(".culmen-image-cropper__error")).not.toBeNull();
  });
  expect(words).toEqual(["next: The image did not load"]);
});

const pressCall = () =>
  document.querySelector<HTMLElement>(".culmen-voice-session__toggle")!.click();

test("a canceled call does not say that it connects", async () => {
  const transport = { connect: () => new Promise<never>(() => {}) };
  show(null, () => <VoiceSession transport={transport} log={createRunLog()} runId="1" />);
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    flushSync(pressCall);
    await Promise.resolve();
    flushSync(pressCall);
  });
  expect(words).toEqual(["now: Allow bash?"]);
});

test("a table says that it loads, and nothing old when it has loaded", async () => {
  const set = show(false, (loading) => (
    <DataTable
      caption="People"
      data={[{ name: "Ada" }]}
      columns={[{ key: "name", header: "Name", sortable: true }]}
      loading={loading}
    />
  ));
  await hear(() => document.querySelector<HTMLElement>("th button")!.click());
  await hear(() => set(true));
  const words = await hear(() => set(false));
  expect(words).toHaveLength(2);
  expect(words[0]).toMatch(/^next: .*Name/);
  expect(words[1]).toBe("next: Loading rows");
});

test("a table counts the selected rows after each choice", async () => {
  show(null, () => (
    <DataTable
      caption="People"
      data={[{ name: "Ada" }]}
      columns={[{ key: "name", header: "Name" }]}
      selectable
    />
  ));
  const box = document.querySelector<HTMLElement>("tbody input")!;
  expect(await hear(() => box.click())).toEqual(["next: 1 selected"]);
});

test("a failed upload is read once, and not when it is retried before its turn", async () => {
  const file = new File(["a"], "lease.pdf");
  const set = show<string | undefined>(undefined, (error) => (
    <FileUpload label="Files" value={[file]} status={() => (error ? { error } : undefined)} />
  ));
  const problem = "next: lease.pdf: The connection was lost.";
  expect(await hear(() => set("The connection was lost."))).toEqual([problem]);
  set(undefined);
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    set("The connection was lost.");
    await Promise.resolve();
    set(undefined);
  });
  expect(words).toEqual([problem, "now: Allow bash?"]);
});

test.each([false, true])(
  "a long wait is read once for all spinners, unless it is hidden: %s",
  async (isHidden) => {
    const set = show(false, (loading) => (
      <div aria-hidden={isHidden}>
        {loading && <Spinner label="Loading results" />}
        {loading && <Spinner label="Loading results" />}
      </div>
    ));
    const short = await hear(() => {
      set(true);
      vi.advanceTimersByTime(200);
      set(false);
    });
    expect(short).toEqual([]);
    expect(await hear(() => set(true))).toEqual(isHidden ? [] : ["whenever: Loading results"]);
  },
);

test("the newest of several entries is read, and each failure", async () => {
  const first: ActivityEntry[] = [{ title: "Read the test" }];
  const more: ActivityEntry[] = [
    ...first,
    { title: "Fixed the loop" },
    { title: "Tests failed", description: "3 of 128", tone: "danger" },
    { title: "Trying again" },
  ];
  const set = show(first, (entries) => <ActivityLog entries={entries} />);
  expect(await hear(() => set(structuredClone(more)))).toEqual([
    "next: Tests failed, 3 of 128",
    "whenever: Trying again",
  ]);
  const now = await hear(() => set([{ title: "Old", tone: "danger" }, ...more]));
  expect(now).toHaveLength(2);
});

test("a number of results that shows up late joins the queue", async () => {
  const set = show<number | undefined>(undefined, (count) => (
    <FilterBar fields={[]} resultCount={count} />
  ));
  await hear(() => set(3));
  const words = await hear(() => set(4));
  expect(words.at(-1)).toBe("next: 4 results");
});

test("a screen that pauses is read next, and what the agent does there when there is time", async () => {
  const set = show<{ status: LiveViewStatus; activity: string }>(
    { status: "running", activity: "Opening the order" },
    (props) => <LiveView title="Browser" {...props} />,
  );
  expect(await hear(() => set({ status: "running", activity: "Filling in the form" }))).toEqual([
    "whenever: Filling in the form",
  ]);
  expect(await hear(() => set({ status: "paused", activity: "" }))).toContain(
    "next: The agent is paused",
  );
});

test("the next picture is read with its place", async () => {
  const items = ["Lisbon", "Porto"].map((alt, index) => ({
    id: `${index + 1}`,
    src: "data:,",
    alt,
  }));
  const set = show("1", (value) => (
    <MediaViewer aria-label="Pictures" items={items} value={value} />
  ));
  expect(await hear(() => set("2"))).toEqual(["next: Porto 2 of 2"]);
});

test("a file that cannot be shown is said after one that can", async () => {
  const set = show("notes.txt", (name) => (
    <FileViewer fileName={name} src="data:text/plain,Hello" />
  ));
  await vi.waitFor(() =>
    expect(document.querySelector(".culmen-file-viewer")!.getAttribute("data-state")).toBe("ready"),
  );
  expect(await hear(() => set("lease.docx"))).toEqual([
    expect.stringMatching(/^next: .*lease\.docx/),
  ]);
});

const agreementFile = { fileName: "agreement.pdf", src: agreement(), library: loadPdfLibrary };

const passages = [
  { id: "notice", quote: "a notice period of 90 days" },
  { id: "gone", quote: "These words are in no file." },
];

const said = (words: unknown) =>
  vi.waitFor(
    async () => {
      expect(await hear(() => {})).toContainEqual(words);
    },
    { timeout: 10_000 },
  );

test("a PDF says where a passage is, that one is missing, and what a search found", async () => {
  const set = show("notice", (mark) => (
    <PdfViewer {...agreementFile} marks={passages} mark={mark} />
  ));
  await said("next: The passage is on page 4.");
  set("gone");
  await said("next: The passage was not found in this file.");
  flushSync(() => document.querySelector<HTMLElement>(".culmen-pdf-viewer__find")!.click());
  document.execCommand("insertText", false, "notice period");
  await said(expect.stringMatching(/^next: 1 of \d+$/));
});

test("a PDF that does not load says so", async () => {
  show(null, () => <PdfViewer {...agreementFile} src={new Blob(["no PDF"])} />);
  await said("next: agreement.pdf did not load.");
});

test("the review bar of a document says the change that a person moves to", async () => {
  show(null, () => (
    <DocumentEditor
      aria-label="Report"
      value={documentText}
      onValueChange={() => {}}
      changes={documentChanges}
      onKeep={() => {}}
      onUndo={() => {}}
    />
  ));
  await vi.waitFor(() => expect(document.querySelector("[contenteditable]")).not.toBeNull());
  await hear(() => {});
  const before = sharedAnnouncer().history().length;
  const words = await hear(() =>
    document.querySelectorAll<HTMLElement>(".culmen-document-editor__steps button")[1]!.click(),
  );
  expect(words.slice(before)).toEqual([
    expect.stringMatching(/^next: .*Add a week at half of the customers/),
  ]);
});

const requests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `${index}`,
    title: `Allow step ${index}?`,
    kind: "approval" as const,
  }));

test("a second group of requests is read, also when its text is the same", async () => {
  const set = show(requests(1), (items) => <RequestInbox items={items} />);
  await hear(() => set(requests(3)));
  expect(await hear(() => set(requests(5)))).toEqual([
    "now: 2 new requests",
    "now: 2 new requests",
  ]);
});
