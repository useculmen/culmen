import type { ActionSpec } from "../../contract.ts";
import type { OfferedAction } from "../bridge/offers.ts";
import { toolNoun } from "../bridge/tool-noun.ts";
import { readTime } from "../time/calendar.ts";
import { changeText, showsNothing, type HistoryFields } from "./change-text.ts";
import { oldestToNewest, type HistoryChange, type HistoryEntry } from "./entry.ts";
import { sidesOf } from "./view.ts";

const mostEntries = 50;
const longestValue = 2000;

export interface HistoryAccess {
  entries: readonly HistoryEntry[];
  fields: HistoryFields;
  locale: string | undefined;
  timeZone: string;
}

const cut = (text: string) =>
  text.length > longestValue ? `${text.slice(0, longestValue)}…` : text;

const readable = (change: HistoryChange, { fields, locale, timeZone }: HistoryAccess) => {
  const text = changeText(change, fields, locale, timeZone);
  const named = { field: text.field, label: text.label };
  if (text.kind === "unknown") return { ...named, changed: true };
  const { before, after } = sidesOf(text, true);
  return text.kind === "items"
    ? { ...named, removed: cut(before), added: cut(after) }
    : { ...named, before: cut(before), after: cut(after) };
};

const matches = (wanted: string, ...given: (string | undefined)[]) =>
  given.some((one) => one?.toLowerCase() === wanted.trim().toLowerCase());

export const historyActions = (
  label: string,
  read: () => HistoryAccess,
  noun = "History",
): Record<string, OfferedAction> => ({
  [`read${toolNoun(noun)}`]: {
    spec: {
      summary: `Read who changed what in "${label}", and when, newest first. It gives at most ${mostEntries} entries`,
      inputs: {
        field: { type: "string", holds: "Only changes of this field, by its name or its label" },
        by: { type: "string", holds: "Only changes by this person or agent, by name or id" },
        since: {
          type: "string",
          holds: "Only changes from this time on, as YYYY-MM-DD or an ISO date and time",
        },
      },
      effect: "read",
    } satisfies ActionSpec,
    run: ({ field, by, since }) => {
      const access = read();
      const from = since === undefined ? undefined : readTime(String(since), access);
      if (since !== undefined && from === undefined)
        throw new Error(`"${String(since)}" is not a date. Write it as YYYY-MM-DD.`);
      const found = oldestToNewest(access.entries)
        .toReversed()
        .filter((entry) => by === undefined || matches(String(by), entry.by?.id, entry.by?.name))
        .filter(({ time }) => from === undefined || (readTime(time, access) ?? -Infinity) >= from)
        .map(({ id, time, by: actor, summary, changes = [], restoredFrom }) => ({
          id,
          time,
          ...(actor && {
            by: { kind: actor.kind, id: actor.id, ...(actor.name && { name: actor.name }) },
          }),
          ...(summary !== undefined && { summary }),
          ...(restoredFrom !== undefined && { restoredFrom }),
          changes: changes
            .filter((change) => !showsNothing(change, access.fields))
            .map((change) => readable(change, access))
            .filter(
              (change) => field === undefined || matches(String(field), change.field, change.label),
            ),
        }))
        .filter(({ changes }) => field === undefined || changes.length > 0);
      return {
        entries: found.slice(0, mostEntries),
        found: found.length,
      };
    },
  },
});
