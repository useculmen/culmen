import {
  urlFilters,
  urlInteger,
  urlList,
  urlSort,
  urlText,
  urlWidths,
  type UrlCodec,
} from "../../url-state.ts";
import {
  filledFilters,
  isSameIn,
  recordView,
  type RecordArrangement,
  type RecordView,
  type SavedRecordView,
} from "./view.ts";

interface Section {
  key: keyof RecordView;
  read: (text: string) => Partial<RecordView> | null;
  write: (view: RecordView) => string;
}

const decoded = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

const section = <K extends keyof RecordView>(
  key: K,
  { parse, serialize }: UrlCodec<RecordView[K]>,
): Section => ({
  key,
  read: (text) => {
    const value = parse(text === "" ? null : text);
    return decoded(serialize(value) ?? "") === decoded(text) ? { [key]: value } : null;
  },
  write: (view) => serialize(view[key]) ?? "",
});

const urlNames: UrlCodec<readonly string[]> = {
  parse: urlList.parse,
  serialize: (names) => urlList.serialize([...names]),
};

const urlCount: UrlCodec<number> = {
  parse: (raw) => {
    const count = urlInteger(0).parse(raw);
    return count > 0 ? count : Number.NaN;
  },
  serialize: String,
};

const sections: Readonly<Record<string, Section>> = {
  q: section("query", { parse: (raw) => raw ?? "", serialize: (query) => query }),
  f: section("filters", {
    parse: urlFilters.parse,
    serialize: (filters) => urlFilters.serialize([...filledFilters(filters)]),
  }),
  s: section("sorts", {
    parse: (raw) => urlList.parse(raw).flatMap((sort) => urlSort.parse(sort) ?? []),
    serialize: (sorts) => urlList.serialize(sorts.map((sort) => urlSort.serialize(sort)!)),
  }),
  g: section("groupBy", urlText()),
  h: section("hiddenColumns", urlNames),
  o: section("columnOrder", urlNames),
  w: section("columnWidths", {
    parse: urlWidths.parse,
    serialize: (widths) => urlWidths.serialize({ ...widths }),
  }),
  n: section("pageSize", urlCount),
  p: section("page", urlCount),
};

const text = String.raw`((?:[^*]|\*\*)*)`;

const wholeParam = new RegExp(String.raw`^${text}((?:\*[a-z]${text})*)$`);

const eachSection = new RegExp(String.raw`\*([a-z])${text}`, "g");

const escaped = (value: string) => value.replaceAll("*", "**");

const unescaped = (value: string) => value.replaceAll("**", "*");

export const urlRecordView = (
  given: readonly SavedRecordView[] | (() => readonly SavedRecordView[]),
  base?: Partial<RecordArrangement>,
): UrlCodec<RecordView> => {
  const viewsNow = typeof given === "function" ? given : () => given;
  return {
    parse: (raw) => {
      const views = viewsNow();
      const first = recordView(views, undefined, base);
      const [, name, rest] = (raw !== null && wholeParam.exec(raw)) || [];
      if (name === undefined || rest === undefined) return first;
      const view = recordView(views, unescaped(name) || null, base);
      if ((view.view ?? "") !== unescaped(name)) return first;
      const parts = [...rest.matchAll(eachSection)].map(
        ([, letter = "", value = ""]) => sections[letter]?.read(unescaped(value)) ?? null,
      );
      return parts.includes(null) ? first : Object.assign(view, ...parts);
    },
    serialize: (view) => {
      const views = viewsNow();
      const saved = recordView(views, view.view, base);
      const changed = Object.entries(sections)
        .filter(([, { key }]) => !isSameIn(key, view, saved))
        .map(([letter, { write }]) => `*${letter}${escaped(write(view))}`)
        .join("");
      return changed === "" && saved.view === recordView(views).view
        ? null
        : `${escaped(saved.view ?? "")}${changed}`;
    },
  };
};
