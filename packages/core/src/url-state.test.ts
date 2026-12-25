import { expect, test, vi } from "vitest";
import type { GridFilter } from "./filter.ts";
import {
  browserStorage,
  readUrlParam,
  urlFilters,
  urlFlag,
  urlInteger,
  urlList,
  urlRange,
  urlSort,
  urlText,
  urlWidths,
  writeUrlParam,
  type UrlCodec,
  type UrlHistory,
  type UrlSource,
} from "./url-state.ts";

const memoryUrl = (initial: string) => {
  let search = initial;
  const writes: [string, UrlHistory][] = [];
  const source: UrlSource = {
    read: () => search,
    write: (next, history) => {
      search = next;
      writes.push([next, history]);
    },
    subscribe: () => () => {},
  };
  return { source, writes };
};

const roundTrip = <T>(codec: UrlCodec<T>, value: NoInfer<T>) => {
  const { source } = memoryUrl("");
  writeUrlParam(source, "key", codec, value);
  return readUrlParam(source, "key", codec);
};

test("codecs round-trip their values", () => {
  expect(roundTrip(urlText(), "a b&c")).toBe("a b&c");
  expect(roundTrip(urlInteger(1), -42)).toBe(-42);
  expect(roundTrip(urlFlag, true)).toBe(true);
  expect(roundTrip(urlList, ["a,b", "c d", "%"])).toEqual(["a,b", "c d", "%"]);
  expect(roundTrip(urlSort, { key: "name", direction: "descending" })).toEqual({
    key: "name",
    direction: "descending",
  });
  expect(roundTrip(urlSort, { key: "name", direction: "ascending" })).toEqual({
    key: "name",
    direction: "ascending",
  });
  expect(roundTrip(urlRange, ["2026-01-01", "2026-01-31"])).toEqual(["2026-01-01", "2026-01-31"]);
});

test("codecs fall back on absent or malformed values", () => {
  expect(urlText("account").parse(null)).toBe("account");
  expect(urlInteger(1).parse("2.5")).toBe(1);
  expect(urlInteger(1).parse("abc")).toBe(1);
  expect(urlInteger(1).parse("99999999999999999999")).toBe(1);
  expect(urlFlag.parse("yes")).toBe(false);
  expect(urlList.parse(null)).toEqual([]);
  expect(urlSort.parse("-")).toBeNull();
  expect(urlRange.parse("2026-01-01")).toBeNull();
  expect(urlRange.parse("a..b..c")).toBeNull();
});

test("filters round-trip as readable clauses", () => {
  const filters: GridFilter[] = [
    { key: "status", operator: "is", values: ["In progress", "a,b;c:d", "%"] },
    { key: "due:date", operator: "between", values: ["2026-01-01", "2026-01-31"] },
    { key: "assignee", operator: "empty", values: [] },
  ];
  expect(roundTrip(urlFilters, filters)).toEqual(filters);
  expect(urlFilters.serialize([{ key: "status", operator: "is", values: ["Todo", "Done"] }])).toBe(
    "status:is:Todo,Done",
  );
  expect(urlFilters.serialize([{ key: "status", operator: "is", values: [] }])).toBeNull();
});

test("filters drop clauses they cannot read and keep the rest", () => {
  const todo = { key: "status", operator: "is", values: ["Todo"] };
  expect(urlFilters.parse("status:is:Todo;status:like:x;:is:x;due:between:2026;;junk")).toEqual([
    todo,
  ]);
  expect(urlFilters.parse("status:toString:x")).toEqual([]);
  expect(urlFilters.parse(null)).toEqual([]);
});

test("writeUrlParam keeps other params and removes the param on its default", () => {
  const { source, writes } = memoryUrl("?q=shoes&page=2");
  writeUrlParam(source, "page", urlInteger(1), 3, "push");
  expect(source.read()).toBe("q=shoes&page=3");
  writeUrlParam(source, "page", urlInteger(1), 1);
  expect(source.read()).toBe("q=shoes");
  writeUrlParam(source, "page", urlInteger(1), 1);
  expect(writes).toEqual([
    ["q=shoes&page=3", "push"],
    ["q=shoes", "replace"],
  ]);
});

test("browserStorage keeps several settings under one key and tells its readers", () => {
  const items = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  });
  const source = browserStorage("app");
  const heard = vi.fn();
  const stop = browserStorage("app").subscribe(heard);
  writeUrlParam(source, "collapsed", urlFlag, true);
  writeUrlParam(source, "columns", urlList, ["email"]);
  expect(readUrlParam(source, "collapsed", urlFlag)).toBe(true);
  expect(readUrlParam(source, "columns", urlList)).toEqual(["email"]);
  expect(heard).toHaveBeenCalledTimes(2);
  stop();
  writeUrlParam(source, "collapsed", urlFlag, false);
  expect(heard).toHaveBeenCalledTimes(2);
  expect(items.get("app")).toBe("columns=email");
  vi.unstubAllGlobals();
});

const blocked = () => {
  throw new Error("blocked");
};

test("browserStorage falls back when storage is missing or blocked", () => {
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  const source = browserStorage("app");
  writeUrlParam(source, "collapsed", urlFlag, true);
  expect(readUrlParam(source, "collapsed", urlFlag)).toBe(false);
  vi.stubGlobal("localStorage", undefined);
  expect(readUrlParam(source, "collapsed", urlFlag)).toBe(false);
  vi.unstubAllGlobals();
});

test("column widths round-trip, and a width that is no size is left out", () => {
  expect(roundTrip(urlWidths, { name: 12.5, "a:b,c": 8 })).toEqual({ name: 12.5, "a:b,c": 8 });
  expect(urlWidths.serialize({})).toBeNull();
  expect(urlWidths.parse("name:0,role:wide,:4,age:6")).toEqual({ age: 6 });
});
