import { expect, test } from "vitest";
import {
  readUrlParam,
  urlFlag,
  urlInteger,
  urlList,
  urlRange,
  urlSort,
  urlText,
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
