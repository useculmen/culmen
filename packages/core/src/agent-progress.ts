import {
  circleIcon,
  errorIcon,
  loadingIcon,
  pauseIcon,
  pendingIcon,
  stopIcon,
  successIcon,
  type IconDrawing,
} from "@culmen/icons";
import type { UndoState } from "./undo-deadline.ts";

export interface QuestionOption {
  value: string;
  label: string;
  description?: string;
}

export interface QuestionAnswer {
  values: string[];
  other?: string;
  note?: string;
}

export const activityTones = ["neutral", "success", "danger"] as const;

export type ActivityTone = (typeof activityTones)[number];

export interface ActivityEntry {
  id?: string;
  title: string;
  description?: string;
  time?: string;
  tone?: ActivityTone;
  undo?: UndoState;
}

export const runStatuses = [
  "idle",
  "running",
  "waiting",
  "done",
  "failed",
  "paused",
  "canceled",
] as const;

export type RunStatus = (typeof runStatuses)[number];

export const agentStatusIcons = {
  idle: circleIcon,
  running: loadingIcon,
  waiting: pendingIcon,
  done: successIcon,
  failed: errorIcon,
  paused: pauseIcon,
  canceled: stopIcon,
} as const satisfies Record<RunStatus, IconDrawing>;
