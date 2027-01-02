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
  description?: string;
}

export interface UndoItem {
  id: string;
  status?: UndoStatus;
  until?: number;
}

interface UndoMoment {
  status: UndoStatus;
  until: number | undefined;
  now: number | undefined;
}

export interface UndoSum extends UndoMoment {
  count: number;
  done: number;
  ids: readonly string[];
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

export const undoItem = (
  status: UndoStatus | undefined,
  until: number | undefined,
): readonly UndoItem[] => [
  { id: "", ...(status !== undefined && { status }), ...(until !== undefined && { until }) },
];

export const undoSum = (items: readonly UndoItem[], now: number | undefined): UndoSum => {
  const moments = items.map(({ id, status = "idle", until }) => ({ id, status, until, now }));
  const has = (status: UndoStatus) => moments.some((moment) => moment.status === status);
  const deadlines = (time: (moment: UndoMoment) => boolean) =>
    moments.filter(time).flatMap(({ until }) => until ?? []);
  const open = moments.filter(canUndo);
  const passed = deadlines((moment) => undoTime(moment) === "closed");
  const done = moments.filter(({ status }) => status === "done").length;
  const sumStatus = (): UndoStatus => {
    if (has("running") && open.length === 0) return "running";
    if (has("failed")) return "failed";
    if (open.length > 0 || passed.length > 0) return "idle";
    return done > 0 && done === items.length ? "done" : "impossible";
  };
  const until = open.length > 0 ? Math.min(...deadlines(canUndo)) : Math.max(...passed);
  return {
    status: sumStatus(),
    until: Number.isFinite(until) ? until : undefined,
    now,
    count: items.length,
    done,
    ids: open.map(({ id }) => id),
  };
};

const formatTime = (time: number, now: number, locale: string | undefined) =>
  dateFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    ...(!isSameDay(time, now) && { month: "short", day: "numeric" }),
  }).format(time);

export const undoText = (
  sum: UndoSum,
  t: TranslateGroup<typeof undoDeadlineMessages>,
  locale: string | undefined,
  isSteady = false,
): string => {
  const { status, until, now, count, done, ids } = sum;
  const time = undoTime(sum);
  const result = () => {
    if (done > 0 && (status === "failed" || ids.length === 0))
      return t("undoDeadline.part", { done, count });
    return status === "failed" && t("undoDeadline.failed");
  };
  const offer = () => {
    if (ids.length === 0) return undefined;
    if (count > 1)
      return ids.length === count
        ? t("undoDeadline.all", { count })
        : t("undoDeadline.some", { open: ids.length, count });
    return status === "idle" && time === undefined && t("undoDeadline.possible");
  };
  const deadline = () => {
    if (time === undefined) return undefined;
    const left = until! - now!;
    if (time === "closed")
      return t("undoDeadline.closed", { time: formatTime(until!, now!, locale) });
    if (isSteady && time === "soon") return t("undoDeadline.lastMinute");
    if (time === "soon") return t("undoDeadline.seconds", { count: Math.ceil(left / second) });
    if (!isSteady && left < hour)
      return t("undoDeadline.minutes", { count: Math.floor(left / minute) });
    return t("undoDeadline.until", { time: formatTime(until!, now!, locale) });
  };
  if (status === "running" || status === "done") return t(`undoDeadline.${status}`);
  if (status === "impossible" && done === 0) return t("undoDeadline.impossible");
  return [result(), offer(), deadline()].filter(Boolean).join(" · ");
};

export const speakUndo = (root: HTMLElement, line: HTMLElement) => {
  const timeNews = () => {
    const { time } = root.dataset;
    if (time === "closed" && root.contains(document.activeElement)) return time;
    if (time === "soon" && root.querySelector(".culmen-undo-deadline__extend")) return time;
    return undefined;
  };
  const openCount = () => Number(root.dataset.open ?? 0);
  let lastStatus = root.dataset.status;
  let lastOpen = openCount();
  let lastTime = timeNews();
  return announceChanges(
    line,
    () => ({ level: "quiet" }),
    () => {
      const { status } = root.dataset;
      const time = timeNews();
      const open = openCount();
      const isNews =
        (status !== lastStatus && (status !== "idle" || lastStatus === "running")) ||
        (time !== lastTime && time !== undefined) ||
        (open < lastOpen && root.contains(document.activeElement));
      lastStatus = status;
      lastTime = time;
      lastOpen = open;
      return isNews ? readableText(line) : undefined;
    },
  );
};
