import { describe, expect, test, vi } from "vitest";
import { createChange } from "./change.ts";
import {
  createReferences,
  isSameReference,
  referenceToken,
  referenceVersion,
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

test("a version follows the values and not the order of their fields", () => {
  const version = referenceVersion([{ a: 1, b: null }, "x"]);
  expect(referenceVersion([{ b: null, a: 1 }, "x"])).toBe(version);
  expect(referenceVersion([{ a: 1, b: null }, "y"])).not.toBe(version);
});

const surface = (version: string | null | undefined) => {
  const reveal = vi.fn<ReferenceSurface["reveal"]>();
  return { versionOf: () => version, reveal };
};

describe("the surfaces on screen", () => {
  test("answer for their own references until they leave", async () => {
    const references = createReferences();
    const invoices = surface("2");
    expect(references.statusOf(cells)).toBe("unknown");
    const remove = references.add("invoices", invoices);
    expect(references.statusOf(cells)).toBe("current");
    expect(references.statusOf({ ...cells, version: "1" })).toBe("outdated");
    expect(await references.reveal({ ...cells, version: "1" })).toEqual({ status: "outdated" });
    remove();
    expect(await references.reveal(cells)).toEqual({ status: "unknown" });
    expect(invoices.reveal).toHaveBeenCalledTimes(1);
  });

  test("do not reveal what is gone, and look further when they cannot tell", async () => {
    const references = createReferences();
    const invoices = surface(undefined);
    const loadVersion = vi.fn(async () => null as string | null);
    references.add("invoices", { ...invoices, loadVersion });
    expect(references.statusOf(cells)).toBe("unknown");
    expect(await references.reveal(cells)).toEqual({ status: "missing" });
    expect(invoices.reveal).not.toHaveBeenCalled();
    loadVersion.mockResolvedValue("7");
    expect(await references.check(cells)).toEqual({ status: "current", version: "7" });
  });

  test("move the focus for a person's press only, and drop the last target", async () => {
    const references = createReferences();
    const invoices = surface("1");
    references.add("invoices", invoices);
    await references.reveal(cells, createChange("reference-press", { source: "agent" }));
    await references.reveal(cells, createChange("reference-press", { source: "keyboard" }));
    const [byAgent, byPerson] = invoices.reveal.mock.calls.map(([, options]) => options);
    expect(byAgent).toMatchObject({ focus: false, signal: { aborted: true } });
    expect(byPerson).toMatchObject({ focus: true, signal: { aborted: false } });
  });

  test("have one name each", () => {
    const references = createReferences();
    references.add("invoices", surface("1"));
    expect(() => references.add("invoices", surface("1"))).toThrow(
      'Two surfaces are named "invoices".',
    );
  });
});
