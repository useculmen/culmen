import type { ActivityEntry } from "@culmen/core";
import type { ApprovalDecision, RunEvent, RunStatus } from "@culmen/core/engines/runs";
import { showTime } from "../fleet/format.ts";

const decisions: Record<ApprovalDecision, string> = {
  approve: "You approved",
  revise: "You asked for changes",
  deny: "You denied",
};

const endings: Partial<Record<RunStatus, Pick<ActivityEntry, "title" | "tone">>> = {
  paused: { title: "Paused" },
  done: { title: "Finished", tone: "success" },
  failed: { title: "Stopped with a problem", tone: "danger" },
  canceled: { title: "Canceled" },
};

const describe = (event: RunEvent): ActivityEntry | undefined => {
  switch (event.type) {
    case "run.started":
      return { title: "Started" };
    case "run.status":
      return endings[event.status];
    case "artifact":
      return { title: "Changed a file", description: event.artifact.title };
    case "request":
      return { title: "Asked you", description: event.request.title };
    case "comment":
      return { title: "You commented", description: event.body };
    case "request.closed":
      if (event.how !== "answered") return undefined;
      return {
        title: event.answer.kind === "approval" ? decisions[event.answer.decision] : "You answered",
      };
    default:
      return undefined;
  }
};

export const activityOf = (events: readonly RunEvent[], runId: string): ActivityEntry[] =>
  events.flatMap((event) => {
    const entry = event.runId === runId ? describe(event) : undefined;
    return entry ? [{ ...entry, time: showTime(event.at) }] : [];
  });
