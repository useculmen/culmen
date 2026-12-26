import { createCellReader } from "./cell.ts";
import type { ImportField } from "./fields.ts";

export type MatchedBy = "name" | "alias" | "values" | "saved" | "person" | "agent";

export interface ColumnMatch {
  readonly key: string;
  readonly header: string;
  readonly field?: string;
  readonly by?: MatchedBy;
}

export type SavedMatch = Readonly<Record<string, string>>;

const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replaceAll(/[\u0300-\u036f]|[^\p{L}\p{M}\p{N}]/gu, "");

export const columnKeys = (header: readonly string[], count = header.length): readonly string[] => {
  const names = Array.from({ length: count }, (_, index) => (header[index] ?? "").trim());
  const taken = new Set(names);
  const seen = new Set<string>();
  return names.map((name, index) => {
    if (name !== "" && !seen.has(name)) {
      seen.add(name);
      return name;
    }
    const base = name === "" ? "column" : name;
    let number = name === "" ? index + 1 : 2;
    while (taken.has(`${base} (${number})`)) number += 1;
    const key = `${base} (${number})`;
    taken.add(key);
    return key;
  });
};

const tellsItself = new Set<ImportField["type"]>(["email", "url", "date", "date-time", "choice"]);

const fits = (field: ImportField, texts: readonly string[]) => {
  const readers = (["dmy", "mdy"] as const).map((dateOrder) =>
    createCellReader(field, { format: { dateOrder, isAmbiguous: false }, timeZone: "UTC" }),
  );
  return readers.some((read) => texts.every((text) => "value" in read(text)));
};

export const matchColumns = (
  header: readonly string[],
  sampleRows: readonly (readonly string[])[],
  fields: readonly ImportField[],
  saved: SavedMatch = {},
): readonly ColumnMatch[] => {
  const count = Math.max(header.length, ...sampleRows.map(({ length }) => length));
  const keys = columnKeys(header, count);
  const matches = new Map<number, Pick<ColumnMatch, "field" | "by">>();
  const free = new Map(fields.map((field) => [field.name, field]));
  const take = (index: number, field: string, by: MatchedBy) => {
    if (matches.has(index) || !free.delete(field)) return;
    matches.set(index, { field, by });
  };
  for (const [index, key] of keys.entries()) {
    if (!Object.hasOwn(saved, key)) continue;
    if (saved[key] === "") matches.set(index, { by: "saved" });
    else take(index, saved[key]!, "saved");
  }
  const names = keys.map((_, index) => fold(header[index] ?? ""));
  const takeNamed = (by: MatchedBy, namesOf: (field: ImportField) => readonly string[]) => {
    for (const field of fields) {
      const known = new Set(namesOf(field).map(fold));
      known.delete("");
      const index = names.findIndex((name, at) => known.has(name) && !matches.has(at));
      if (index !== -1) take(index, field.name, by);
    }
  };
  takeNamed("name", ({ name, label }) => [name, label]);
  takeNamed("alias", ({ aliases = [] }) => aliases);
  const candidates = keys.flatMap((_, index) => {
    if (matches.has(index)) return [];
    const texts = sampleRows.map((row) => row[index] ?? "").filter((text) => text.trim() !== "");
    if (texts.length === 0) return [];
    const fitting = [...free.values()].filter(
      (field) => tellsItself.has(field.type) && fits(field, texts),
    );
    return fitting.length === 1 ? [{ index, field: fitting[0]!.name }] : [];
  });
  for (const { index, field } of candidates)
    if (candidates.filter((one) => one.field === field).length === 1) take(index, field, "values");
  return keys.map((key, index) => ({
    key,
    header: (header[index] ?? "").trim(),
    ...matches.get(index),
  }));
};
