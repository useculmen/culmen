import { fuzzyScore } from "@ui-sdk/core/text-match";
import type { IconSource } from "@culmen/icons";

export interface CommandPaletteItem {
  value: string;
  label: string;
  keywords?: string[];
  shortcut?: string;
  icon?: IconSource;
  disabled?: boolean;
  items?: CommandPaletteData;
}

export interface CommandPaletteGroup {
  type: "group";
  label: string;
  items: CommandPaletteData;
}

export interface CommandPaletteSeparator {
  type: "separator";
}

export type CommandPaletteData = readonly (
  | string
  | CommandPaletteItem
  | CommandPaletteGroup
  | CommandPaletteSeparator
)[];

export interface PaletteCommand {
  value: string;
  label: string;
  keywords?: string[];
  disabled?: boolean;
  shortcut?: string;
  items?: PaletteEntry[];
  item: CommandPaletteItem;
  isPlain?: boolean;
}

export interface PaletteGroupEntry {
  type: "group";
  label: string;
  items: PaletteCommand[];
}

export type PaletteEntry = PaletteCommand | PaletteGroupEntry | CommandPaletteSeparator;

const askKey = "culmen-ask";

const lowestScore = 0.001;

const toEntries = (items: CommandPaletteData, unique: (value: string) => string): PaletteEntry[] =>
  items.flatMap((entry): PaletteEntry[] => {
    if (typeof entry === "string")
      return [{ value: unique(entry), label: entry, item: { value: entry, label: entry } }];
    if (!("type" in entry)) {
      const { value, items: page, icon: _icon, ...rest } = entry;
      return [
        {
          ...rest,
          value: unique(value),
          item: entry,
          ...(page === undefined ? {} : { items: toEntries(page, unique) }),
        },
      ];
    }
    if (entry.type === "separator") return [entry];
    const runs: PaletteEntry[] = [];
    for (const child of toEntries(entry.items, unique)) {
      const last = runs.at(-1);
      if ("type" in child) runs.push(child);
      else if (last && "type" in last && last.type === "group" && last.label === entry.label)
        last.items.push(child);
      else runs.push({ type: "group", label: entry.label, items: [child] });
    }
    return runs;
  });

export const paletteCommands = (items: CommandPaletteData, results: CommandPaletteData) => {
  const values = new Map<string, string>();
  const unique = (value: string) => {
    let key = value;
    for (let copy = 2; values.has(key); copy++) key = `${value} (${copy})`;
    values.set(key, value);
    return key;
  };
  const own = toEntries(items, unique);
  const ownKeys = new Set(values.keys());
  return {
    entries: [...own, ...toEntries(results, unique)],
    valueOf: (key: string) => values.get(key) ?? key,
    isOwn: (key: string) => ownKeys.has(key),
    askKey: unique(askKey),
  };
};

const paletteScore = (item: { label: string; keywords?: string[] }, query: string) =>
  Math.max(
    fuzzyScore(item.label, query),
    ...(item.keywords ?? []).map((keyword) => 0.9 * fuzzyScore(keyword, query)),
  );

export type PaletteRow =
  | { type: "item"; key: string; command: PaletteCommand; index: number }
  | { type: "group"; key: string; label: string; heading: boolean; rows: PaletteRow[] }
  | { type: "separator"; key: string };

export const takePaletteRows = (
  entries: readonly PaletteEntry[],
  limit: number,
  taken = { count: 0 },
): PaletteRow[] => {
  const rows: PaletteRow[] = [];
  let heading: string | undefined;
  for (const [at, entry] of entries.entries()) {
    if (taken.count >= limit) break;
    if (!("type" in entry)) {
      rows.push({ type: "item", key: `item-${entry.value}`, command: entry, index: taken.count++ });
      continue;
    }
    const key = `${entry.type}-${at}`;
    if (entry.type === "separator") {
      rows.push({ type: "separator", key });
      continue;
    }
    rows.push({
      type: "group",
      key,
      label: entry.label,
      heading: entry.label !== heading,
      rows: takePaletteRows(entry.items, limit, taken),
    });
    heading = entry.label;
  }
  return rows;
};

export const countPaletteCommands = (entries: readonly PaletteEntry[]) =>
  entries.reduce(
    (count, entry) =>
      count + ("type" in entry ? (entry.type === "group" ? entry.items.length : 0) : 1),
    0,
  );

export const paletteFilter =
  ({ askKey: asking, isOwn }: ReturnType<typeof paletteCommands>, keepsResults: boolean) =>
  (item: { value: string; label: string; keywords?: string[] }, query: string) => {
    if (item.value === asking) return lowestScore / 2;
    return keepsResults && !isOwn(item.value) ? lowestScore : paletteScore(item, query);
  };
