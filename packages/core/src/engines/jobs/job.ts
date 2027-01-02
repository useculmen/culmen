import { isSafeUrl } from "../../contract.ts";
import type { Actor } from "../runs/events.ts";

const active = ["pending", "running", "paused"] as const;

const ended = ["done", "failed", "canceled"] as const;

export type JobStatus = (typeof active)[number] | (typeof ended)[number];

export interface JobResult {
  label: string;
  href?: string;
  download?: string;
}

export interface Job {
  id: string;
  title: string;
  description?: string;
  status: JobStatus;
  done?: number;
  total?: number | null;
  unit?: "rows" | "bytes" | "items";
  startedAt: number;
  endedAt?: number;
  error?: string;
  by?: Actor;
  result?: JobResult;
  canCancel?: boolean;
  isCanceling?: boolean;
  canRetry?: boolean;
  leaves?: "lost" | "kept";
}

export const isActiveJob = ({ status }: Pick<Job, "status">): boolean =>
  active.some((one) => one === status);

export const jobProgress = ({ done, total }: Pick<Job, "done" | "total">): number | null =>
  done === undefined || !total ? null : Math.min(Math.max(done / total, 0), 1);

const atLeastZero = (value: number) => (value > 0 ? value : 0);

export const tidyJob = (job: Job): Job => {
  const { done, total } = job;
  const most = typeof total === "number" ? atLeastZero(total) : undefined;
  return {
    ...job,
    ...(most !== undefined && { total: most }),
    ...(done !== undefined && { done: Math.min(atLeastZero(done), most ?? Infinity) }),
  };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown) => typeof value === "string";
const isCount = (value: unknown) => typeof value === "number" && Number.isFinite(value);
const isOptional = (value: unknown, test: (value: unknown) => boolean) =>
  value === undefined || test(value);
const isOneOf = (value: unknown, values: readonly string[]) => values.some((one) => one === value);

const isResult = (value: unknown) =>
  isRecord(value) &&
  isText(value["label"]) &&
  isOptional(value["href"], (href) => typeof href === "string" && isSafeUrl(href)) &&
  isOptional(value["download"], isText);

const isActor = (value: unknown) =>
  isRecord(value) &&
  isOneOf(value["kind"], ["person", "agent", "app"]) &&
  isText(value["id"]) &&
  isOptional(value["name"], isText);

const isEndedJob = (value: unknown): value is Job =>
  isRecord(value) &&
  isText(value["id"]) &&
  isText(value["title"]) &&
  isOneOf(value["status"], ended) &&
  isCount(value["startedAt"]) &&
  isCount(value["endedAt"]) &&
  isOptional(value["description"], isText) &&
  isOptional(value["error"], isText) &&
  isOptional(value["done"], isCount) &&
  isOptional(value["total"], (total) => total === null || isCount(total)) &&
  isOptional(value["unit"], (unit) => isOneOf(unit, ["rows", "bytes", "items"])) &&
  isOptional(value["by"], isActor) &&
  isOptional(value["result"], isResult);

export const savedJobs = (saved: unknown): readonly Job[] =>
  Array.isArray(saved) ? saved.filter(isEndedJob) : [];

export const isJobs = (saved: unknown): saved is readonly Job[] =>
  Array.isArray(saved) && saved.every(isEndedJob);

export const jobToSave = (job: Job): Job => {
  const saved = { ...job };
  delete saved.canCancel;
  delete saved.isCanceling;
  delete saved.canRetry;
  delete saved.leaves;
  if (!isResult(saved.result)) delete saved.result;
  return saved;
};
