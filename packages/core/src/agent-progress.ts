export interface QuestionOption {
  value: string;
  label: string;
  detail?: string;
}

export interface QuestionAnswer {
  values: string[];
  other?: string;
  note?: string;
}

export const activityTones = ["neutral", "success", "danger"] as const;

export type ActivityTone = (typeof activityTones)[number];

export interface ActivityEntry {
  title: string;
  detail?: string;
  time?: string;
  tone?: ActivityTone;
}

export const agentStatusStates = [
  "idle",
  "working",
  "waiting",
  "done",
  "error",
  "paused",
  "canceled",
] as const;

export type AgentStatusState = (typeof agentStatusStates)[number];

export const agentStatusIcons = {
  idle: "circle",
  working: "loading",
  waiting: "pending",
  done: "success",
  error: "error",
  paused: "pause",
  canceled: "stop",
} as const satisfies Record<AgentStatusState, string>;
