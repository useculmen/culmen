import type { AgentStatusState } from "./agent-progress.ts";

export interface RunSpan {
  status: AgentStatusState;
  start: number;
  end?: number;
}

export interface RunTimelineRow {
  id: string;
  title: string;
  kind: "run" | "tool-call";
  status: AgentStatusState;
  start: number;
  spans: readonly RunSpan[];
  agent?: string;
  children?: readonly RunTimelineRow[];
}
