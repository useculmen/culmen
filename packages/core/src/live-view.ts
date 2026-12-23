export const liveViewStatuses = ["preparing", "running", "paused", "done", "failed"] as const;

export type LiveViewStatus = (typeof liveViewStatuses)[number];

export type LiveViewControl = "agent" | "person";

export interface ScreenPoint {
  x: number;
  y: number;
}

export const canControl = (status: LiveViewStatus) => status === "running" || status === "paused";
