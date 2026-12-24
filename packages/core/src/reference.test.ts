import { describe, expect, test, vi } from "vitest";
import {
  createReferences,
  isSameReference,
  referenceToken,
  referenceToUri,
  tokenReference,
  uriToReference,
  type Reference,
  type ReferenceSurface,
} from "./reference.ts";

const cells: Reference = {
  surface: "invoices",
  kind: "cells",
  rows: ["INV-1", "a&row=b"],
  columns: ["due"],
  label: "Invoices, Due date, 2 cells",
};

describe("a reference as an address", () => {
  test.each<Reference>([
    { surface: "sales/2026 ?#", kind: "surface", label: "Sales 100%" },
    { surface: "plan", kind: "items", items: ["a", "b"], label: "2 steps", version: "3" },
    cells,
    { surface: "memo", kind: "passage", item: "p", start: 0, end: 4, quote: "Ünï", label: "Ünï" },
    { surface: "run", kind: "time", from: "1200", label: "At 1.2 s" },
    { surface: "run", kind: "time", item: "agent", from: "1", to: "2", label: "1 to 2" },
  ])("keeps every field of $surface $kind", (reference) => {
    expect(uriToReference(referenceToUri(reference))).toEqual(reference);
    expect(tokenReference(referenceToken(reference))).toEqual(reference);
  });

  test.each([
    "https://example.com/items?item=a&label=A",
    "culmen-reference:plan/items?label=None",
    "culmen-reference:plan/items?item=a",
    "culmen-reference:plan/cells?row=a&label=No+column",
    "culmen-reference:memo/passage?item=a&start=4&end=2&label=Backwards",
    "culmen-reference:memo/passage?item=a&start=-1&end=2&label=Before",
    "culmen-reference:plan/unknown?item=a&label=A",
    "culmen-reference:%E0%A4%A/items?item=a&label=A",
  ])("refuses %s", (uri) => {
    expect(uriToReference(uri)).toBeUndefined();
  });
});

test("an address fits in a Markdown link when the surface name has brackets", () => {
  const uri = referenceToUri({ surface: "Q1 (draft)", kind: "surface", label: "(a)" });
  expect(uri).not.toMatch(/[()\s]/);
  expect(uriToReference(uri)?.surface).toBe("Q1 (draft)");
});

test("the same cells in another order are the same reference", () => {
  const turned: Reference = { ...cells, rows: ["a&row=b", "INV-1"], label: "Other words" };
  expect(isSameReference(cells, turned)).toBe(true);
  expect(isSameReference(cells, { ...turned, columns: ["total"] })).toBe(false);
});

describe("the surfaces on screen", () => {
  test("answer for their own references until they leave", async () => {
    const references = createReferences();
    const reveal = vi.fn();
    const remove = references.add("invoices", { statusOf: () => "outdated", reveal });
    expect(await references.reveal(cells)).toBe("outdated");
    expect(reveal).toHaveBeenCalledExactlyOnceWith(cells);
    remove();
    expect(await references.reveal(cells)).toBe("unknown");
    expect(reveal).toHaveBeenCalledTimes(1);
  });

  test("do not reveal what is gone", async () => {
    const references = createReferences();
    const reveal = vi.fn();
    references.add("invoices", { statusOf: () => "missing", reveal });
    expect(await references.reveal(cells)).toBe("missing");
    expect(reveal).not.toHaveBeenCalled();
  });

  test("have one name each", () => {
    const references = createReferences();
    const surface: ReferenceSurface = { statusOf: () => "current", reveal: () => {} };
    references.add("invoices", surface);
    expect(() => references.add("invoices", surface)).toThrow('Two surfaces are named "invoices".');
  });
});
