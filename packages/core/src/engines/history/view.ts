import { changeHistoryMessages } from "../../messages/change-history.ts";
import type { TranslateGroup } from "../../translate.ts";
import { readTime } from "../time/calendar.ts";
import {
  timelineSections,
  type TimelineOptions,
  type TimelineRow,
  type TimelineSection,
} from "../time/timeline.ts";
import { formatDate } from "../../format.ts";
import {
  changeText,
  labelOf,
  shortText,
  showsNothing,
  valueText,
  type ChangePart,
  type ChangeText,
  type HistoryFields,
} from "./change-text.ts";
import type { HistoryActor, HistoryChange, HistoryEntry } from "./entry.ts";
import type { KeptField } from "./restore.ts";

export type HistoryTranslate = TranslateGroup<typeof changeHistoryMessages>;

export type HistoryRow = TimelineRow<HistoryEntry>;

export const mostChanges = 5;

export const historySections = (
  entries: readonly HistoryEntry[],
  options: TimelineOptions,
): TimelineSection<HistoryEntry>[] => {
  const uses = new Map<string, number>();
  return timelineSections(entries, options).map((section) => {
    const used = uses.get(section.key) ?? 0;
    uses.set(section.key, used + 1);
    return used === 0 ? section : { ...section, key: `${section.key}-${used}` };
  });
};

export const entryTime = (time: string, timeZone: string): string | number | undefined => {
  const read = readTime(time, { timeZone });
  return read === undefined || time.includes("T") ? read : time;
};

export const actorName = (by: HistoryActor, t: HistoryTranslate): string =>
  by.name || t(`changeHistory.${by.kind === "person" ? "someone" : by.kind}`);

export const entryChanges = (
  { changes = [] }: HistoryEntry,
  fields: HistoryFields,
  locale: string | undefined,
  timeZone: string,
): ChangeText[] =>
  changes
    .filter((change) => !showsNothing(change, fields))
    .map((change) => changeText(change, fields, locale, timeZone));

export const partsOf = (change: Extract<ChangeText, { kind: "words" }>, isOpen: boolean) =>
  (isOpen ? undefined : change.folded) ?? change.parts;

const sideOf = (parts: readonly ChangePart[], left: ChangePart["kind"]) =>
  parts
    .filter(({ kind }) => kind !== left)
    .map(({ text }) => text)
    .join("");

export const sidesOf = (change: ChangeText, isOpen: boolean) => {
  if (change.kind === "unknown") return { before: "", after: "" };
  if (change.kind !== "words") return (isOpen ? undefined : change.folded) ?? change;
  const parts = partsOf(change, isOpen);
  return { before: sideOf(parts, "added"), after: sideOf(parts, "removed") };
};

export const isLongChange = (change: ChangeText) =>
  change.kind === "values" && change.folded !== undefined && change.before !== "";

export const changeSentence = (
  change: ChangeText,
  isOpen: boolean,
  t: HistoryTranslate,
): string => {
  const { label } = change;
  const { before, after } = sidesOf(change, isOpen);
  if (change.kind === "unknown") return t("changeHistory.changedValue", { label });
  if (change.kind === "items") {
    if (!before) return t("changeHistory.added", { label, added: after });
    if (!after) return t("changeHistory.removed", { label, removed: before });
    return t("changeHistory.addedAndRemoved", { label, added: after, removed: before });
  }
  const blank = t("changeHistory.blank").toLowerCase();
  return t("changeHistory.fromTo", { label, before: before || blank, after: after || blank });
};

export const moreText = (
  changes: readonly ChangeText[],
  isOpen: boolean,
  t: HistoryTranslate,
): string | undefined => {
  const hidden = changes.length - mostChanges;
  const isFolded = changes.slice(0, mostChanges).some((change) => "folded" in change);
  if (hidden <= 0 && !isFolded) return undefined;
  if (isOpen) return t("changeHistory.less");
  return hidden > 0 ? t("changeHistory.more", { count: hidden }) : t("changeHistory.whole");
};

export const restoredText = (
  entries: readonly HistoryEntry[],
  { restoredFrom }: HistoryEntry,
  timeZone: string,
  locale: string | undefined,
  t: HistoryTranslate,
): string | undefined => {
  if (restoredFrom === undefined) return undefined;
  const source = entries.find(({ id }) => id === restoredFrom);
  const from = source && entryTime(source.time, timeZone);
  const time = from !== undefined && formatDate(from, "date-time", { timeZone, locale });
  return time ? t("changeHistory.restoredFrom", { time }) : t("changeHistory.restoredEarlier");
};

export const restoredFieldText = (
  change: HistoryChange,
  fields: HistoryFields,
  timeZone: string,
  locale: string | undefined,
  t: HistoryTranslate,
): string => {
  const label = labelOf(change, fields);
  const text = shortText(valueText(change, change.after, fields, locale, timeZone));
  return text
    ? t("changeHistory.goesBack", { label, value: text })
    : t("changeHistory.goesBlank", { label });
};

export const keptFieldText = ({ label, why }: KeptField, t: HistoryTranslate): string =>
  t(why === "later" ? "changeHistory.staysLater" : "changeHistory.staysUnknown", { label });
