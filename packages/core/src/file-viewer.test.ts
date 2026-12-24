import { expect, test } from "vitest";
import { fileKind, filePage, readTable } from "./file-viewer.ts";

test("reads the kind of a file from its type, or its name when the type says little", () => {
  expect(fileKind("notes", "text/markdown; charset=utf-8")).toBe("markdown");
  expect(fileKind("notes.md", "text/plain")).toBe("markdown");
  expect(fileKind("retry.ts", "video/mp2t")).toBe("text");
  expect(fileKind("report.pdf", "application/octet-stream")).toBe("pdf");
  expect(fileKind("photo.txt", "image/png")).toBe("image");
  expect(fileKind("feed", "application/atom+xml")).toBe("text");
  expect(fileKind("Makefile")).toBe("text");
  expect(fileKind("uploads.csv", "application/vnd.ms-excel")).toBe("table");
  expect(fileKind("report.pdf", "application/zip")).toBe("other");
  expect(fileKind("report.docx")).toBe("other");
  expect(fileKind("a.constructor", "constructor")).toBe("other");
});

test("reads quotes, line breaks and empty cells in a table", () => {
  const { header, rows, numeric, more } = readTable(
    '\uFEFFName,Said,Cost\r\nAda,"One ""two"",\nthree",$4.50\r\n\r\nBo,\r\n',
  );
  expect(header).toEqual(["Name", "Said", "Cost"]);
  expect(rows).toEqual([
    ["Ada", 'One "two",\nthree', "$4.50"],
    ["Bo", "", ""],
  ]);
  expect(numeric).toEqual([false, false, true]);
  expect(more).toBe(false);
});

test("finds the separator, and stops reading a long or wide table", () => {
  expect(readTable("a;b\n1,5;2").rows).toEqual([["1,5", "2"]]);
  expect(readTable("City, State\tPop\nA, B\t5", true).rows).toEqual([["A, B", "5"]]);
  expect(readTable('"Foo" Inc,5').header).toEqual(["Foo Inc", "5"]);
  expect(readTable("a\tb\n1\t2").header).toEqual(["a", "b"]);
  const long = readTable("a,b\n" + "1,2\n".repeat(5000));
  expect([long.rows.length, long.more]).toEqual([1000, true]);
  const wide = readTable("1,".repeat(50_000));
  expect([wide.header.length, wide.more]).toEqual([100, true]);
});

test("puts a page inside its frame and drops domains that are not web addresses", () => {
  const page = filePage('</iframe><p title="a">&amp;', 'A "b"', [
    "https://cdn.example.com",
    "https://x.example; script-src *",
    "http://plain.example",
  ]);
  expect(page).toContain('</iframe><p title=&quot;a&quot;>&amp;amp;"');
  expect(page).toContain('title="A &quot;b&quot;"');
  expect(page).toContain("script-src 'unsafe-inline' https://cdn.example.com;");
  expect(page).not.toMatch(/x\.example|plain\.example/);
});
