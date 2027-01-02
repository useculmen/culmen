import {
  errorIcon,
  loadingIcon,
  pauseIcon,
  pendingIcon,
  stopIcon,
  successIcon,
  type IconDrawing,
} from "@culmen/icons";
import { formatFileSize } from "../../attachments.ts";
import { formatNumber } from "../../format.ts";
import { jobTrayMessages } from "../../messages/job-tray.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { Job, JobStatus } from "./job.ts";
import type { JobSummary } from "./list.ts";

export const jobTexts = jobTrayMessages;

export type JobTranslate = TranslateGroup<typeof jobTexts>;

export const jobIcons = {
  pending: pendingIcon,
  running: loadingIcon,
  paused: pauseIcon,
  done: successIcon,
  failed: errorIcon,
  canceled: stopIcon,
} as const satisfies Record<JobStatus, IconDrawing>;

export const jobWord = (
  { status, isCanceling }: Pick<Job, "status" | "isCanceling">,
  t: JobTranslate,
): string | undefined => {
  if (isCanceling) return t("jobTray.canceling");
  return status === "running" ? undefined : t(`jobTray.${status}`);
};

export const jobCounts = ({
  running,
  failed,
  unseen,
}: JobSummary): readonly { status: "running" | "failed" | "done"; count: number }[] => [
  ...(running > 0 ? [{ status: "running", count: running } as const] : []),
  ...(failed > 0 ? [{ status: "failed", count: failed } as const] : []),
  ...(running + failed === 0 && unseen > 0 ? [{ status: "done", count: unseen } as const] : []),
];

const sentence = (text: string) => (/[.!?…]$/u.test(text) ? text : `${text}.`);

export const jobAmount = (
  { done, total, unit }: Pick<Job, "done" | "total" | "unit">,
  t: JobTranslate,
  locale?: string,
): string | undefined => {
  if (done === undefined) return undefined;
  const plain = (count: number) =>
    unit === "bytes" ? formatFileSize(count, locale) : formatNumber(count, undefined, locale);
  const counted = (count: number) =>
    unit === "rows" || unit === "items" ? t(`jobTray.${unit}`, { count }) : plain(count);
  return total && done < total
    ? t("jobTray.progress", { done: plain(done), total: counted(total) })
    : counted(done);
};

export const describeSummary = (
  { running, failed, unseen }: JobSummary,
  title: string,
  t: JobTranslate,
  locale?: string,
): string => {
  const parts = [
    ...(running > 0 ? [t("jobTray.running", { count: running })] : []),
    ...(failed > 0 ? [t("jobTray.failedCount", { count: failed })] : []),
    ...(unseen > 0 ? [t("jobTray.unseen", { count: unseen })] : []),
  ];
  if (parts.length === 0) return title;
  return t("jobTray.trigger", {
    title,
    summary: new Intl.ListFormat(locale, { type: "unit" }).format(parts),
  });
};

export const describeEnded = (ended: readonly Job[], t: JobTranslate): string => {
  const [only] = ended;
  if (only && ended.length === 1) {
    const { status, title, description, error } = only;
    const more = status === "failed" ? error : description;
    const text = t(status === "failed" ? "jobTray.stopped" : "jobTray.finished", { title });
    return more ? `${sentence(text)} ${more}` : text;
  }
  const failed = ended.filter(({ status }) => status === "failed").length;
  const text = t("jobTray.ended", { count: ended.length });
  return failed > 0 ? `${sentence(text)} ${t("jobTray.failedCount", { count: failed })}` : text;
};
