import type { ChatMessage, MessagePart, PlanStepStatus, ToolCallStatus } from "@culmen/core";
import { createRunLog, type Actor, type ReportedEvent } from "@culmen/core/engines/runs";

export const minute = 60_000;
const day = Date.UTC(2026, 7, 20, 10, 24);
const maya: Actor = { kind: "person", id: "maya", name: "Maya" };

type Unsent<T> = T extends unknown ? Omit<T, "id" | "runId" | "at"> : never;

export const recordRun = () => {
  const log = createRunLog();
  let count = 0;
  const base = (runId: string, minutes: number) => ({
    id: String((count += 1)),
    runId,
    at: day + minutes * minute,
  });
  const report = (minutes: number, runId: string, event: Unsent<ReportedEvent>) =>
    log.report({ ...event, ...base(runId, minutes) } as ReportedEvent);

  const part = (minutes: number, runId: string, messageId: string, given: MessagePart) =>
    report(minutes, runId, { type: "message", change: { type: "part", messageId, part: given } });
  const message = (minutes: number, runId: string, from: ChatMessage["from"], id: string) =>
    report(minutes, runId, {
      type: "message",
      change: { type: "message", message: { id, from, parts: [] } },
    });
  const say = (minutes: number, runId: string, id: string, text: string) => {
    message(minutes, runId, "assistant", id);
    const words = text.match(/\S+\s*/g)!;
    part(minutes, runId, id, { type: "text", id: "text", text: "", streaming: true });
    for (const [index, delta] of words.entries())
      report(minutes + index * 0.02, runId, {
        type: "message",
        change: {
          type: "delta",
          messageId: id,
          partId: "text",
          delta,
          done: index === words.length - 1,
        },
      });
  };
  const call =
    (runId: string, messageId: string, id: string, tool: string, input: string) =>
    (minutes: number, status: ToolCallStatus, output?: string) =>
      part(minutes, runId, messageId, {
        type: "tool-call",
        id,
        tool,
        status,
        input,
        ...(output === undefined ? {} : { output }),
      });
  const plan = (minutes: number, ...statuses: PlanStepStatus[]) =>
    report(minutes, "billing", {
      type: "plan",
      version: 1,
      steps: ["Copy the invoice table", "Compare the totals", "Switch reads to the new API"].map(
        (label, index) => ({ id: String(index), label, status: statuses[index]! }),
      ),
    });

  report(0, "billing", {
    type: "run.started",
    agentId: "Billing agent",
    title: "Move billing to the new API",
  });
  message(0, "billing", "user", "ask");
  part(0, "billing", "ask", {
    type: "text",
    id: "text",
    text: "Move billing to the new API. Do not lose an invoice.",
    streaming: false,
  });
  say(0.5, "billing", "start", "I will copy the invoices first, then compare the totals.");
  plan(1.5, "running", "pending", "pending");

  report(3, "schema", {
    type: "run.started",
    parentId: "billing",
    agentId: "Schema helper",
    title: "Copy the invoice table",
  });
  say(3, "schema", "read", "Reading the table before I copy it.");
  const read = call("schema", "read", "read-schema", "read_schema", "table: invoices");
  read(3.6, "running");
  read(4.1, "done", "14 columns, 48,210 rows");
  const copy = call("schema", "read", "copy-rows", "copy_rows", "rows: all");
  copy(4.4, "running");
  copy(8, "failed", "The connection closed after 31,000 rows");
  report(8, "schema", { type: "run.status", status: "failed", reason: "The connection closed" });
  report(8.8, "schema", {
    type: "run.started",
    parentId: "billing",
    agentId: "Schema helper",
    title: "Copy the invoice table",
  });
  say(8.8, "schema", "again", "The connection closed, so I go on in batches of 5,000 rows.");
  const batches = call("schema", "again", "copy-batches", "copy_rows", "rows: 31,001 to 48,210");
  batches(9.4, "running");

  say(9, "billing", "ask-first", "The new API needs a key for live data. May I create one?");
  const key = call("billing", "ask-first", "create-key", "create_api_key", "scope: billing");
  key(9.5, "waiting");
  report(9.5, "billing", {
    type: "request",
    request: {
      kind: "approval",
      id: "key",
      title: "Create an API key for billing",
      effect: "consequential",
      toolCallId: "create-key",
    },
  });
  report(9.5, "billing", { type: "run.status", status: "waiting" });
  log.decide(maya, {
    ...base("billing", 12.2),
    type: "request.closed",
    requestId: "key",
    how: "answered",
    answer: { kind: "approval", decision: "approve" },
  });
  report(12.2, "billing", { type: "run.status", status: "running" });
  key(12.2, "running");
  key(12.6, "done", "Created");

  batches(14.6, "done", "17,210 rows");
  report(14.6, "schema", { type: "run.status", status: "done" });
  plan(14.6, "done", "running", "pending");
  report(15, "tests", {
    type: "run.started",
    parentId: "billing",
    agentId: "Test helper",
    title: "Compare the totals",
  });
  say(15, "tests", "compare", "I compare the totals of each month in both tables.");
  const compare = call("tests", "compare", "sum", "compare_totals", "months: 14");
  compare(15.6, "running");
  compare(19.4, "done", "All 14 months match");
  report(19.4, "tests", { type: "run.status", status: "done" });
  plan(19.4, "done", "done", "running");
  say(19.8, "billing", "switch", "All totals match. I switch the reads to the new API.");
  plan(22, "done", "done", "done");
  say(22, "billing", "end", "Billing now reads from the new API. All 48,210 invoices are there.");
  report(24, "billing", { type: "run.status", status: "done" });
  return log;
};
