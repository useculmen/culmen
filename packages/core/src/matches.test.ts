import { describe, expect, it } from "vitest";
import { findMatches, markPassages } from "./matches.ts";

const found = (text: string, query: string | readonly string[]) =>
  findMatches(text, query).map(({ start, end }) => text.slice(start, end));

describe("findMatches", () => {
  it("finds each word of a query, in any case and any order", () => {
    expect(found("Retry the upload, then retry again", "UPLOAD retry")).toEqual([
      "Retry",
      "upload",
      "retry",
    ]);
  });

  it("finds a listed phrase as it is written", () => {
    expect(found("the upload and the retry", ["the retry"])).toEqual(["the retry"]);
  });

  it("ignores accents and keeps the place in the text as written", () => {
    expect(found("Zoë met Zoe\u0308 and ZOE", "zoe")).toEqual(["Zoë", "Zoe\u0308", "ZOE"]);
    expect(found("🎉 İstanbul café", "istanbul cafe")).toEqual(["İstanbul", "café"]);
    expect(found("Zoe", "ZOË")).toEqual(["Zoe"]);
    expect(found("Đà Nẵng", "da nang")).toEqual(["Đà", "Nẵng"]);
    expect(found("سَلام שָׁלוֹם", "سلام שלום")).toEqual(["سَلام", "שָׁלוֹם"]);
  });

  it("finds a Greek word in capitals and in small letters", () => {
    expect(found("ΟΔΟΣ, οδός", "οδος")).toEqual(["ΟΔΟΣ", "οδός"]);
    expect(found("ΟΔΟΣ, οδός", "ΟΔΟΣ")).toEqual(["ΟΔΟΣ", "οδός"]);
  });

  it("joins matches that overlap, touch or lie inside one another", () => {
    expect(found("uploading", "up loading")).toEqual(["uploading"]);
    expect(found("uploading", "uploading load")).toEqual(["uploading"]);
    expect(found("uploading", "upload loading")).toEqual(["uploading"]);
  });

  it("treats the query as text, not as a pattern", () => {
    expect(found("a.b and axb (1)", "a.b (1)")).toEqual(["a.b", "(1)"]);
  });

  it("finds nothing for an empty query", () => {
    expect(found("Retry", " ")).toEqual([]);
    expect(found("Retry", ["", " "])).toEqual([]);
  });
});

describe("markPassages", () => {
  it("splits the text around the passages and loses none of it", () => {
    expect(
      markPassages("Retry the upload", [
        { start: 10, end: 16 },
        { start: 0, end: 5 },
      ]),
    ).toEqual([
      { text: "Retry", marked: true },
      { text: " the ", marked: false },
      { text: "upload", marked: true },
    ]);
  });

  it("follows a quote that moved and leaves out a passage outside the text", () => {
    expect(
      markPassages("Now retry", [
        { start: 0, end: 5, quote: "retry" },
        { start: 40, end: 45 },
      ]),
    ).toEqual([
      { text: "Now ", marked: false },
      { text: "retry", marked: true },
    ]);
  });
});
