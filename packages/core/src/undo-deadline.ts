import { announceChanges, readableText } from "./announce.ts";
import { dateFormat } from "./date-format.ts";
import type { undoDeadlineMessages } from "./messages/undo-deadline.ts";
import { isSameDay } from "./message-feed.ts";
import type { TranslateGroup } from "./translate.ts";

export const undoStatuses = ["idle", "running", "done", "failed", "impossible"] as const;

export type UndoStatus = (typeof undoStatuses)[number];

export type UndoTime = "open" | "soon" | "closed";

export interface UndoState {
  status?: UndoStatus;
  until?: number;
  detail?: string;
}

interface UndoMoment {
  status: UndoStatus;
  until: number | undefined;
  now: number | undefined;
}

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;

const isOffered = (status: UndoStatus) => status === "idle" || status === "failed";

export const undoTime = ({ status, until, now }: UndoMoment): UndoTime | undefined => {
  if (!isOffered(status) || until === undefined || now === undefined) return undefined;
  if (until <= now) return "closed";
  return until - now <= minute ? "soon" : "open";
};

export const canUndo = (moment: UndoMoment) =>
  isOffered(moment.status) && undoTime(moment) !== "closed";

export const undoRefresh = (moment: UndoMoment): number | undefined => {
  const time = undoTime(moment);
  if (time === undefined || time === "closed") return undefined;
  const left = moment.until! - moment.now!;
  return time === "soon" ? left % second || second : (left % minute) + 1;
};

const formatTime = (time: number, now: number, locale: string | undefined) =>
  dateFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    ...(!isSameDay(time, now) && { month: "short", day: "numeric" }),
  }).format(time);

export const undoText = (
  moment: UndoMoment,
  t: TranslateGroup<typeof undoDeadlineMessages>,
  locale: string | undefined,
): string => {
  const { status, until, now } = moment;
  if (!isOffered(status)) return t(`undoDeadline.${status as "running" | "done" | "impossible"}`);
  const time = undoTime(moment);
  const deadline = () => {
    if (time === undefined) return status === "failed" ? "" : t("undoDeadline.possible");
    const left = until! - now!;
    if (time === "closed")
      return t("undoDeadline.closed", { time: formatTime(until!, now!, locale) });
    if (time === "soon") return t("undoDeadline.seconds", { count: Math.ceil(left / second) });
    if (left < hour) return t("undoDeadline.minutes", { count: Math.floor(left / minute) });
    return t("undoDeadline.until", { time: formatTime(until!, now!, locale) });
  };
  if (status !== "failed") return deadline();
  return [t("undoDeadline.failed"), deadline()].filter(Boolean).join(" · ");
};

export const speakUndo = (root: HTMLElement, line: HTMLElement) => {
  const timeNews = () => {
    const { time } = root.dataset;
    if (time === "closed" && root.contains(document.activeElement)) return time;
    if (time === "soon" && root.querySelector(".culmen-undo-deadline__extend")) return time;
    return undefined;
  };
  let lastStatus = root.dataset.status;
  let lastTime = timeNews();
  return announceChanges(
    line,
    () => ({ level: "quiet" }),
    () => {
      const { status } = root.dataset;
      const time = timeNews();
      const isNews =
        (status !== lastStatus && status !== "idle") || (time !== lastTime && time !== undefined);
      lastStatus = status;
      lastTime = time;
      return isNews ? readableText(line) : undefined;
    },
  );
};
