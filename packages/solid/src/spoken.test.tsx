import "@culmen/css/a2ui-surface.css";
import "@culmen/css/conversation.css";
import "@culmen/css/media-viewer.css";
import "@culmen/css/message.css";
import { documentChanges, documentText } from "@culmen/conformance/samples/document";
import { groupedCalls } from "@culmen/conformance/samples/tool-call-group";
import { sharedAnnouncer, type ToolCallStatus } from "@culmen/core";
import {
  a2uiBasicCatalogId,
  applyA2uiMessage,
  type A2uiSurfaces,
} from "@culmen/core/adapters/a2ui";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush, For, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRunLog } from "@culmen/core/engines/runs";
import { A2uiSurface } from "./a2ui-surface/a2ui-surface.tsx";
import { ActivityLog } from "./activity-log/activity-log.tsx";
import { DataTable } from "./data-table/data-table.tsx";
import { DocumentEditor } from "./document-editor/document-editor.tsx";
import { FileUpload } from "./file-upload/file-upload.tsx";
import { FileViewer } from "./file-viewer/file-viewer.tsx";
import { PdfViewer } from "./pdf-viewer/pdf-viewer.tsx";
import { agreement, loadPdfLibrary } from "@culmen/conformance/samples/pdf";
import { FilterBar } from "./filter-bar/filter-bar.tsx";
import { MediaViewer } from "./media-viewer/media-viewer.tsx";
import { Spinner } from "./spinner/spinner.tsx";
import { Tour } from "./tour/tour.tsx";
import { AgentPresence } from "./agent-presence/agent-presence.tsx";
import { MessageVersions } from "./message-versions/message-versions.tsx";
import { AgentStatus } from "./agent-status/agent-status.tsx";
import {
  ApprovalRequest,
  type ApprovalTargetStatus,
} from "./approval-request/approval-request.tsx";
import { Conversation } from "./conversation/conversation.tsx";
import { Message } from "./message/message.tsx";
import { RequestInbox } from "./request-inbox/request-inbox.tsx";
import { VoiceSession } from "./voice-session/voice-session.tsx";
import { ToolCall } from "./tool-call/tool-call.tsx";
import { ToolCallGroup } from "./tool-call-group/tool-call-group.tsx";

let dispose: (() => void) | undefined;
let before = 0;

beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }));

afterEach(() => {
  dispose?.();
  vi.advanceTimersByTime(60_000);
  Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
  vi.useRealTimers();
  document.body.replaceChildren();
});

const show = (view: () => JSX.Element) => {
  dispose = render(view, document.body);
  flush();
  vi.advanceTimersByTime(60_000);
  before = heard().length;
};

const heard = () => sharedAnnouncer().history();

const hear = async (change: () => unknown) => {
  await change();
  flush();
  await Promise.resolve();
  vi.advanceTimersByTime(60_000);
  return heard()
    .slice(before)
    .map(({ text, priority }) => `${priority}: ${text}`);
};

const answer =
  "The totals match for every month. I compared the invoices in the new table with the old one, month by month and customer by customer. Three invoices from March had a different rounding, so I read them again. None is missing.";

test("an approval goes first, and once, when everything changes together", async () => {
  const [finished, setFinished] = createSignal(false);
  const title = "Allow drop_table to run?";
  show(() => (
    <>
      <Conversation aria-label="Conversation">
        <Message author="Agent" streaming={!finished()}>
          <p>{answer}</p>
          <ToolCall tool="compare_totals" status={finished() ? "done" : "running"} />
        </Message>
      </Conversation>
      <AgentStatus status={finished() ? "waiting" : "running"} />
      <AgentStatus status={finished() ? "waiting" : "running"} />
      <RequestInbox items={finished() ? [{ id: "1", title, kind: "approval" }] : []} />
      <Show when={finished()}>
        <ApprovalRequest title={title} risk="high" onApprove={() => {}} onDeny={() => {}} />
      </Show>
    </>
  ));
  const words = await hear(() => setFinished(true));
  expect(words.filter((line) => line.includes(title))).toHaveLength(1);
  expect(words[0]).toMatch(/^now: .*Allow drop_table to run\?$/);
  expect(words.filter((line) => line.includes("Waiting for you"))).toHaveLength(1);
  expect(words).toContainEqual(
    expect.stringMatching(/^next: Agent: The totals match .* customer\. \d+ more words\.$/),
  );
  expect(words).toHaveLength(3);
});

test("an approval says its request, then once why it can no longer be allowed", async () => {
  const [status, setStatus] = createSignal<ApprovalTargetStatus>("outdated");
  const [open, setOpen] = createSignal(false);
  show(() => (
    <Show when={open()}>
      <ApprovalRequest
        title="Allow update_order to run?"
        targetStatus={status()}
        onApprove={() => {}}
        onDeny={() => {}}
      />
    </Show>
  ));
  const appeared = await hear(() => setOpen(true));
  expect(appeared).toEqual([
    "now: Allow update_order to run?",
    expect.stringMatching(/^next: You can't allow this, because what it is about has changed\./),
  ]);
  const target = document.querySelector(".culmen-approval-request__target")!;
  expect(target.getAttribute("aria-live")).toBe("off");
  const both = await hear(() => setStatus("missing"));
  expect(both.slice(appeared.length)).toEqual([
    "next: You can't allow this, because what it is about is gone.",
  ]);
  expect(await hear(() => setStatus("current"))).toEqual(both);
});

test("a response is silent while it streams, and read in full at the level full", async () => {
  const [text, setText] = createSignal("The totals");
  const [streaming, setStreaming] = createSignal(true);
  show(() => (
    <Conversation aria-label="Conversation">
      <Message author="Agent" streaming={streaming()}>
        <p>{text()}</p>
        <For each={[1]}>{() => <button type="button">Copy</button>}</For>
      </Message>
    </Conversation>
  ));
  expect(await hear(() => setText(answer))).toEqual([]);
  sharedAnnouncer().setLevel("full");
  expect(await hear(() => setStreaming(false))).toEqual([`next: Agent: ${answer}`]);
});

test("every response is read when several finish or a prompt waits below", async () => {
  const [done, setDone] = createSignal(false);
  show(() => (
    <Conversation aria-label="Conversation">
      <Message author="Ada" streaming={!done()}>
        First
      </Message>
      <Message author="Ben" streaming={!done()}>
        <pre>let a</pre>
      </Message>
      <Message author="You" from="user">
        Next prompt
      </Message>
      <Show when={done()}>
        <Message author="Cal" streaming>
          Third
        </Message>
      </Show>
    </Conversation>
  ));
  expect(await hear(() => setDone(true))).toEqual(["next: Ada: First", "next: Ben: Code"]);
});

test("a second request with the same title is read, and two agents that fail", async () => {
  const [request, setRequest] = createSignal({ id: 1 });
  const [status, setStatus] = createSignal<"running" | "failed">("running");
  show(() => (
    <>
      <Show when={request()} keyed>
        {(item) => (
          <ApprovalRequest
            id={`request-${item.id}`}
            title="Allow bash?"
            onApprove={() => {}}
            onDeny={() => {}}
          />
        )}
      </Show>
      <AgentStatus status={status()} label={`Billing ${status()}`} />
      <AgentStatus status={status()} label={`Search ${status()}`} />
    </>
  ));
  expect(
    await hear(() => {
      setRequest({ id: 2 });
      setStatus("failed");
    }),
  ).toEqual(["now: Allow bash?", "next: Billing failed", "next: Search failed"]);
});

test("a message from someone else is read, and the person's own is not", async () => {
  const [messages, setMessages] = createSignal<{ from: "user" | "person"; text: string }[]>([]);
  show(() => (
    <Conversation aria-label="Conversation">
      <For each={messages()}>
        {(message) => (
          <Message author="Ada" from={message.from}>
            {message.text}
          </Message>
        )}
      </For>
    </Conversation>
  ));
  const own = { from: "user", text: "Compare them" } as const;
  expect(await hear(() => setMessages([own]))).toEqual([]);
  expect(await hear(() => setMessages([own, { from: "person", text: "On it" }]))).toEqual([
    "next: Ada: On it",
  ]);
  expect(
    await hear(() => setMessages((all) => [{ from: "person", text: "Older" }, ...all])),
  ).toEqual(["next: Ada: On it"]);
});

test("a tool reports only trouble, and every step at the level full", async () => {
  const [status, setStatus] = createSignal<"preparing" | "running" | "done" | "failed">(
    "preparing",
  );
  show(() => <ToolCall tool="search" status={status()} />);
  expect(await hear(() => setStatus("running"))).toEqual([]);
  expect(await hear(() => setStatus("failed"))).toEqual(["next: search: Failed"]);
  sharedAnnouncer().setLevel("full");
  expect(await hear(() => setStatus("done"))).toContain("next: search: Done");
});

const showCalls = (open: boolean, ...statuses: ToolCallStatus[]) => {
  const [calls, setCalls] = createSignal(groupedCalls(...statuses));
  show(() => (
    <ToolCallGroup calls={calls()} duration={12} defaultOpen={open}>
      {(call) => <ToolCall tool={call().tool} status={call().status} />}
    </ToolCallGroup>
  ));
  return (...next: ToolCallStatus[]) => setCalls(groupedCalls(...next));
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
    flush();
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

test("the newest of several entries is read, and each failure", async () => {
  const [entries, setEntries] = createSignal([{ title: "Read the test" }]);
  show(() => <ActivityLog entries={entries()} />);
  expect(
    await hear(() =>
      setEntries((all) => [
        ...all,
        { title: "Fixed the loop" },
        { title: "Tests failed", description: "3 of 128", tone: "danger" },
        { title: "Trying again" },
      ]),
    ),
  ).toEqual(["next: Tests failed, 3 of 128", "whenever: Trying again"]);
  const now = await hear(() => setEntries((all) => [{ title: "Old", tone: "danger" }, ...all]));
  expect(now).toHaveLength(2);
});

test("a high-risk action says that it needs a second press, even when quiet", async () => {
  show(() => (
    <ApprovalRequest title="Delete it?" risk="high" onApprove={() => {}} onDeny={() => {}} />
  ));
  sharedAnnouncer().setLevel("quiet");
  const words = await hear(() => document.querySelector("button")!.click());
  expect(words).toHaveLength(1);
  expect(words[0]).toMatch(/^now: /);
});

test("a status that is over before its turn is not read", async () => {
  const [status, setStatus] = createSignal<"running" | "waiting">("running");
  show(() => <AgentStatus status={status()} />);
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow drop_table to run?", { priority: "now" });
    setStatus("waiting");
    flush();
    await Promise.resolve();
    setStatus("running");
  });
  expect(words).toEqual(["now: Allow drop_table to run?"]);
});

test("a long response without full stops is cut at a word", async () => {
  const [streaming, setStreaming] = createSignal(true);
  const items = Array.from({ length: 200 }, (_, index) => `invoice ${index}`);
  show(() => (
    <Conversation aria-label="Conversation">
      <Message author="Agent" streaming={streaming()}>
        <p>{items.join(" ")}</p>
      </Message>
    </Conversation>
  ));
  const [line] = await hear(() => setStreaming(false));
  expect(line!.length).toBeLessThan(260);
  expect(line).toMatch(/invoice( \d+)? \d+ more words\.$/);
});

test("an agent that uses the page is read, and at the level quiet only what the person did", async () => {
  const target = document.body.appendChild(document.createElement("button"));
  const [using, setUsing] = createSignal(false);
  show(() => (
    <>
      <AgentPresence
        agents={
          using()
            ? [
                {
                  agent: { kind: "agent", id: "a", name: "Order agent" },
                  element: target,
                  status: "running",
                },
              ]
            : []
        }
      />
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

const people = [{ name: "Ada" }];

test("a table says that it loads, and nothing old when it has loaded", async () => {
  const [loading, setLoading] = createSignal(false);
  show(() => (
    <DataTable
      caption="People"
      data={people}
      getRowId={({ name }) => name}
      columns={[{ key: "name", header: "Name", sortable: true }]}
      loading={loading()}
    />
  ));
  await hear(() => document.querySelector<HTMLElement>("th button")!.click());
  await hear(() => setLoading(true));
  const words = await hear(() => setLoading(false));
  expect(words).toHaveLength(2);
  expect(words[0]).toMatch(/^next: .*Name/);
  expect(words[1]).toBe("next: Loading rows");
});

test("a number of results that shows up late joins the queue", async () => {
  const [count, setCount] = createSignal<number>();
  show(() => <FilterBar fields={[]} resultCount={count()} />);
  await hear(() => setCount(3));
  const words = await hear(() => setCount(4));
  expect(words.at(-1)).toBe("next: 4 results");
});

test("an agent that stopped waiting is not read", async () => {
  const target = document.body.appendChild(document.createElement("button"));
  const [waits, setWaits] = createSignal(false);
  const agent = { kind: "agent", id: "a", name: "Buyer" } as const;
  show(() => (
    <AgentPresence agents={waits() ? [{ agent, element: target, status: "waiting" }] : []} />
  ));
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    setWaits(true);
    flush();
    await Promise.resolve();
    setWaits(false);
  });
  expect(words).toEqual(["now: Allow bash?"]);
});

test("a table counts the selected rows after each choice", async () => {
  show(() => (
    <DataTable
      caption="People"
      data={people}
      getRowId={({ name }) => name}
      columns={[{ key: "name", header: "Name" }]}
      selectable
    />
  ));
  const box = document.querySelector<HTMLElement>("tbody input")!;
  expect(await hear(() => box.click())).toEqual(["next: 1 selected"]);
});

test("an error that appears is read once, and not when it is gone before its turn", async () => {
  const [error, setError] = createSignal<string>();
  const file = new File(["a"], "lease.pdf");
  show(() => (
    <FileUpload
      label="Files"
      value={[file]}
      status={() => (error() ? { error: error()! } : undefined)}
    />
  ));
  expect(await hear(() => setError("The connection was lost."))).toEqual([
    "next: lease.pdf: The connection was lost.",
  ]);
  setError(undefined);
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    setError("The connection was lost.");
    flush();
    await Promise.resolve();
    setError(undefined);
  });
  expect(words.slice(1)).toEqual(["now: Allow bash?"]);
});

test("a long wait is read once for all spinners, and a short one is not", async () => {
  const [loading, setLoading] = createSignal(false);
  show(() => (
    <Show when={loading()}>
      <Spinner label="Loading results" />
      <Spinner label="Loading results" />
    </Show>
  ));
  const short = await hear(() => {
    setLoading(true);
    flush();
    vi.advanceTimersByTime(200);
    setLoading(false);
  });
  expect(short).toEqual([]);
  expect(await hear(() => setLoading(true))).toEqual(["whenever: Loading results"]);
});

test("the next picture is read with its place", async () => {
  const [value, setValue] = createSignal("1");
  const items = ["Lisbon", "Porto"].map((alt, index) => ({
    id: `${index + 1}`,
    src: "data:,",
    alt,
  }));
  show(() => <MediaViewer aria-label="Pictures" items={items} value={value()} />);
  expect(await hear(() => setValue("2"))).toEqual(["next: Porto 2 of 2"]);
});

test("each step of a tour is read, and not when the tour closed before its turn", async () => {
  const [open, setOpen] = createSignal(true);
  const steps = ["First", "Second"].map((title) => ({ title, description: `${title} step.` }));
  show(() => <Tour open={open()} onOpenChange={setOpen} steps={steps} />);
  const words = await hear(() => userEvent.click(page.getByRole("button", { name: "Next" })));
  expect(words).toEqual(["next: Second Second step."]);
  setOpen(false);
  flush();
  setOpen(true);
  flush();
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
  const next = page.getByRole("button", { name: "Next" }).element() as HTMLElement;
  const later = await hear(() => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    next.click();
    flush();
    setOpen(false);
  });
  expect(later.slice(1)).toEqual(["now: Allow bash?"]);
});

const requests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `${index}`,
    title: `Allow step ${index}?`,
    kind: "approval" as const,
  }));

test("a second group of requests is read, also when its text is the same", async () => {
  const [items, setItems] = createSignal(requests(1));
  show(() => <RequestInbox items={items()} />);
  await hear(() => setItems(requests(3)));
  expect(await hear(() => setItems(requests(5)))).toEqual([
    "now: 2 new requests",
    "now: 2 new requests",
  ]);
});

test("a file that cannot be shown is said after one that can", async () => {
  const [name, setName] = createSignal("notes.txt");
  show(() => <FileViewer fileName={name()} src="data:text/plain,Hello" />);
  await vi.waitFor(() =>
    expect(document.querySelector(".culmen-file-viewer")!.getAttribute("data-state")).toBe("ready"),
  );
  expect(await hear(() => setName("lease.docx"))).toEqual([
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
  const [mark, setMark] = createSignal<string | null>("notice");
  show(() => <PdfViewer {...agreementFile} marks={passages} mark={mark()} />);
  await said("next: The passage is on page 4.");
  setMark("gone");
  flush();
  await said("next: The passage was not found in this file.");
  document.querySelector<HTMLElement>(".culmen-pdf-viewer__find")!.click();
  flush();
  const query = document.querySelector<HTMLInputElement>(".culmen-pdf-viewer__query")!;
  query.value = "notice period";
  query.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
  await said(expect.stringMatching(/^next: 1 of \d+$/));
});

test("a PDF that does not load says so", async () => {
  show(() => <PdfViewer {...agreementFile} src={new Blob(["no PDF"])} />);
  await said("next: agreement.pdf did not load.");
});

test("a spinner in a part that is hidden from screen readers is silent", async () => {
  const [loading, setLoading] = createSignal(false);
  show(() => (
    <div aria-hidden="true">
      <Show when={loading()}>
        <Spinner label="Loading results" />
      </Show>
    </div>
  ));
  expect(await hear(() => setLoading(true))).toEqual([]);
});

const pressCall = () =>
  document.querySelector<HTMLElement>(".culmen-voice-session__toggle")!.click();

test("a canceled call does not say that it connects", async () => {
  const transport = { connect: () => new Promise<never>(() => {}) };
  show(() => <VoiceSession transport={transport} log={createRunLog()} runId="1" />);
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    pressCall();
    flush();
    await Promise.resolve();
    pressCall();
  });
  expect(words).toEqual(["now: Allow bash?"]);
});

const withTotal = (surfaces: A2uiSurfaces, total: string) =>
  applyA2uiMessage(surfaces, {
    version: "1.0",
    updateDataModel: { surfaceId: "order", path: "/", value: { total, unit: "euros" } },
  });

test("a live part of an agent's screen is read when its text changes, and never first", async () => {
  const texts = ["total", "unit"].map((name) => ({
    id: name,
    component: "Text",
    text: { "@path": `/${name}` },
  }));
  const [surfaces, setSurfaces] = createSignal(
    withTotal(
      applyA2uiMessage(
        applyA2uiMessage(
          {},
          {
            version: "1.0",
            createSurface: { surfaceId: "order", catalogId: a2uiBasicCatalogId },
          },
        ),
        {
          version: "1.0",
          updateComponents: {
            surfaceId: "order",
            components: [
              {
                id: "root",
                component: "Row",
                children: ["order"],
              },
              {
                id: "order",
                component: "Row",
                children: ["total", "unit"],
                "@accessibility": { live: "assertive" },
              },
              ...texts,
            ],
          },
        },
      ),
      "5",
    ),
  );
  show(() => <A2uiSurface surface={surfaces()["order"]!} />);
  const words = await hear(() => {
    sharedAnnouncer().say("Allow bash?", { priority: "now" });
    setSurfaces((all) => withTotal(all, "6"));
  });
  expect(words).toEqual(["now: Allow bash?", "next: 6 euros"]);
});

test("the review bar of a document says the change that a person moves to", async () => {
  show(() => (
    <DocumentEditor
      aria-label="Report"
      value={documentText}
      onValueChange={() => {}}
      changes={documentChanges}
      onKeep={() => {}}
      onUndo={() => {}}
    />
  ));
  const next = await vi.waitFor(() => {
    vi.advanceTimersByTime(1000);
    const button = document.querySelectorAll<HTMLElement>(
      ".culmen-document-editor__steps button",
    )[1];
    expect(button).toBeDefined();
    return button!;
  });
  before = heard().length;
  const words = await hear(() => next.click());
  expect(words).toEqual([expect.stringMatching(/^next: .*Add a week at half of the customers/)]);
});
