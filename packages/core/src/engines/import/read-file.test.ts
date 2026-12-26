import { afterEach, expect, test, vi } from "vitest";
import { ImportReadError, importLimits, readTextTable, withHeader } from "./index.ts";

afterEach(() => vi.unstubAllGlobals());

const encode = (text: string) => new TextEncoder().encode(text);

const utf16 = (text: string, isBig = false) =>
  Uint8Array.from(
    Array.from(text, (one) => one.charCodeAt(0)).flatMap((unit) =>
      isBig ? [unit >> 8, unit & 0xff] : [unit & 0xff, unit >> 8],
    ),
  );

const inChunks = (chunks: readonly Uint8Array[]): Blob => {
  const whole = new Blob(chunks as Uint8Array<ArrayBuffer>[]);
  return Object.assign(whole, {
    stream: () =>
      new ReadableStream({
        start: (controller) => {
          for (const chunk of chunks) controller.enqueue(chunk);
          controller.close();
        },
      }),
  });
};

const problemOf = async (reading: Promise<unknown>) => {
  const cause = await reading.then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(cause).toBeInstanceOf(ImportReadError);
  return cause as ImportReadError;
};

const longCell = (row: number) => `${"é".repeat(row % 50)}"" ${row}\r\n`;

const columnLine = (count: number) => Array.from({ length: count }, (_, at) => `c${at}`).join(",");

test("reads the same table however the bytes are split", async () => {
  const text =
    'Näme,"Ci""ty"\r\n"Zoë\r\n😀",Łódź\r\n0012,"a,b"\n\nlast,"x" \rmac,"" \r\n"tail",दिल्ली';
  const bytes = encode(text);
  const whole = await readTextTable(new Blob([bytes]));
  expect(whole.header).toEqual(["Näme", 'Ci"ty']);
  expect(whole.rows).toEqual([
    ["Zoë\r\n😀", "Łódź"],
    ["0012", "a,b"],
    ["last", "x"],
    ["mac"],
    ["tail", "दिल्ली"],
  ]);
  expect(whole.numbers).toEqual([2, 3, 5, 6, 7]);
  for (const size of [1, 2, 3, 5, 7]) {
    const chunks = Array.from({ length: Math.ceil(bytes.length / size) }, (_, at) =>
      bytes.subarray(at * size, (at + 1) * size),
    );
    expect(await readTextTable(inChunks(chunks))).toEqual(whole);
  }
});

test("reads across the slices of a long file as in one piece", async () => {
  const text = `a,b\r\n${Array.from({ length: 20_000 }, (_, row) => `"${longCell(row)}",${row}`).join("\r\n")}`;
  const { rows, header } = await readTextTable(new Blob([text]));
  expect(header).toEqual(["a", "b"]);
  expect(rows).toHaveLength(20_000);
  const wrong = rows.findIndex(
    ([first, second], row) => first !== longCell(row).replace('""', '"') || second !== String(row),
  );
  expect(wrong).toBe(-1);
});

test.each([
  ["a UTF-8 mark", new Uint8Array([0xef, 0xbb, 0xbf, ...encode("Name\nZoë")]), "utf-8", false],
  ["a UTF-16 mark", new Uint8Array([0xff, 0xfe, ...utf16("Name\nZoë")]), "utf-16le", false],
  [
    "a big UTF-16 mark",
    new Uint8Array([0xfe, 0xff, ...utf16("Name\nZoë", true)]),
    "utf-16be",
    false,
  ],
  ["no mark", encode("Name\nZoë"), "utf-8", false],
  ["Windows letters", new Uint8Array([...encode("Name\nZo"), 0xeb]), "windows-1252", true],
])("finds the encoding from %s", async (_, bytes, encoding, isEncodingGuess) => {
  expect(await readTextTable(new Blob([bytes]))).toMatchObject({
    header: ["Name"],
    rows: [["Zoë"]],
    encoding,
    isEncodingGuess,
  });
});

test("guesses again from the start when a wrong byte comes late", async () => {
  const bytes = new Uint8Array([...encode(`Name\n${"plain\n".repeat(30_000)}`), 0xeb]);
  const { rows, encoding } = await readTextTable(new Blob([bytes]));
  expect(encoding).toBe("windows-1252");
  expect(rows).toHaveLength(30_001);
  expect(rows.at(-1)).toEqual(["ë"]);
});

test("refuses UTF-16 without a mark and reads it once the encoding is chosen", async () => {
  const file = new Blob([utf16("Name,City\nAda,Lagos")]);
  expect((await problemOf(readTextTable(file))).problem).toEqual({ code: "binary" });
  expect(await readTextTable(file, { encoding: "utf-16le" })).toMatchObject({
    rows: [["Ada", "Lagos"]],
    isEncodingGuess: false,
  });
});

test("refuses a chosen encoding that does not fit instead of putting in other letters", async () => {
  const file = new Blob([new Uint8Array([...encode("Name\nZo"), 0xeb])]);
  expect((await problemOf(readTextTable(file, { encoding: "utf-8" }))).problem).toEqual({
    code: "encoding",
  });
});

test("tells a spreadsheet from a text file", async () => {
  const zip = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0])]);
  expect((await problemOf(readTextTable(zip))).problem).toEqual({ code: "spreadsheet" });
});

test.each([
  ["a;b\n1,5;2", ";", [["1,5", "2"]]],
  ["a\tb\n1,5\t2", "\t", [["1,5", "2"]]],
  ["sep=;\r\na;b\n1;2", ";", [["1", "2"]]],
  ['"sep=|"\na|b\n1|2', "|", [["1", "2"]]],
  ['"x;y;z",b\n1,2', ",", [["1", "2"]]],
  ['"Full\nname; first; last";b\n1;2', ";", [["1", "2"]]],
  ["\n\na;b\n1;2", ";", [["1", "2"]]],
])("finds the separator of %j", async (text, separator, rows) => {
  expect(await readTextTable(new Blob([text]))).toMatchObject({ separator, rows });
});

test("a TSV file is split at tabs even when its first line has more commas", async () => {
  const file = new File(["Name, first, last\tCity\nAda\tLagos"], "people.tsv");
  expect((await readTextTable(file)).header).toEqual(["Name, first, last", "City"]);
});

test("a chosen separator still leaves out the separator line", async () => {
  const file = new Blob(["sep=;\na,b\n1,2"]);
  expect((await readTextTable(file, { separator: "," })).header).toEqual(["a", "b"]);
  await expect(readTextTable(file, { separator: '"' })).rejects.toThrow("one character");
});

test.each([
  ["a,b\n1,2", true],
  ["0012,Ada\n0013,Grace", false],
  ["Ada,ada@example.com\nGrace,grace@example.com", false],
  ["2026-01-02,x\n2026-01-03,y", false],
  ["Q1 2024,Name\n1,Ada", true],
])("guesses whether %j starts with a header", async (text, hasHeader) => {
  expect(await readTextTable(new Blob([text]))).toMatchObject({ hasHeader, isHeaderGuess: true });
});

test("a header is put back as a row without losing its number or the others", async () => {
  const table = await readTextTable(new Blob(["\na,b\n1,2"]));
  expect(table).toMatchObject({ headerNumber: 2, numbers: [3] });
  const plain = withHeader(table, false);
  expect(plain).toMatchObject({
    header: [],
    rows: [
      ["a", "b"],
      ["1", "2"],
    ],
    numbers: [2, 3],
  });
  expect(withHeader(plain, true)).toEqual(table);
});

test("keeps the blank end of a header, so a value under it is no extra cell", async () => {
  expect((await readTextTable(new Blob(["a,b,\n1,2,3"]))).header).toEqual(["a", "b", ""]);
  expect((await readTextTable(new Blob(["a,b,\n1,2,"]))).columnCount).toBe(2);
});

test("an empty file has no rows", async () => {
  expect(await readTextTable(new Blob([""]))).toMatchObject({ header: [], rows: [] });
});

test("a file over the size limit is refused before a byte is read", async () => {
  const file = new Blob(["Name\nAda"]);
  const read = vi.fn(() => {
    throw new Error("read");
  });
  Object.defineProperty(file, "size", { value: 25 * 1024 * 1024 });
  Object.assign(file, { stream: read, slice: read, arrayBuffer: read, text: read });
  const cause = await problemOf(readTextTable(file));
  expect(cause.problem).toEqual({ code: "size", limit: 20_000_000, found: 26_214_400 });
  expect(cause.message).toBe("This file has 26.3 MB. The most is 20 MB.");
  expect(read).not.toHaveBeenCalled();
});

test("takes 100,000 rows and refuses one more with the number of the file", async () => {
  const most = `Name\n${"Ada\n".repeat(importLimits.maxRows)}`;
  expect((await readTextTable(new Blob([most]))).rows).toHaveLength(100_000);
  const cause = await problemOf(readTextTable(new Blob([`${most}Ada\nAda\nAda`])));
  expect(cause.message).toBe("This file has 100,003 rows. The most is 100,000.");
  expect(
    (await problemOf(readTextTable(new Blob([`${most}Ada`]), { hasHeader: true }))).problem,
  ).toEqual({ code: "rows", limit: 100_000, found: 100_001 });
});

test("takes 200 columns and refuses 201, but not blank ones after the end", async () => {
  expect((await readTextTable(new Blob([`${columnLine(200)},,,\n1`]))).columnCount).toBe(200);
  const cause = await problemOf(readTextTable(new Blob([`a\n${columnLine(201)}`])));
  expect(cause.message).toBe("Row 2 has 201 columns. The most is 200.");
});

test.each(["", '"'])("refuses a cell of 40,000 characters and says where", async (quote) => {
  const cell = (size: number) => `${quote}${"x".repeat(size)}${quote}`;
  const { rows } = await readTextTable(new Blob([`a\n${cell(32_767)}`]));
  expect(rows[0]![0]).toHaveLength(32_767);
  const cause = await problemOf(readTextTable(new Blob([`a\n1\n${cell(40_000)}\n2`])));
  expect(cause.message).toBe("A cell in row 3 has 40,000 characters. The most is 32,767.");
});

test("a quote that is never closed names the row where it opens, not what follows", async () => {
  const secret = "secret@example.com";
  const text = `a,b\n1,2\n3,"${secret}\n${"4,5\n".repeat(20_000)}`;
  const cause = await problemOf(readTextTable(new Blob([text])));
  expect(cause.problem).toEqual({ code: "openQuote", row: 3 });
  expect(JSON.stringify([cause.message, cause.stack, cause.cause])).not.toContain(secret);
});

test("text after a closed quote is refused, because the rows around it would run together", async () => {
  const text = 'a,b\n"Acme, 1\n"Beta", 2\n';
  expect((await problemOf(readTextTable(new Blob([text])))).problem).toEqual({
    code: "brokenQuote",
    row: 2,
  });
  expect((await readTextTable(new Blob(['a\n5" pipe']))).rows).toEqual([['5" pipe']]);
});

test("a file that the browser cannot read says so and keeps the cause", async () => {
  const cause = new DOMException("gone", "NotReadableError");
  const file = Object.assign(new Blob(["a\n1"]), {
    stream: () =>
      new ReadableStream({
        pull: (controller) => controller.error(cause),
      }),
  });
  const found = await problemOf(readTextTable(file));
  expect(found.problem).toEqual({ code: "unreadable" });
  expect(found.cause).toBe(cause);
});

test("cancel stops a read, also one that waits for bytes that never come", async () => {
  const controller = new AbortController();
  const cancel = vi.fn();
  const file = Object.assign(new Blob(["a\n1"]), {
    stream: () => new ReadableStream({ pull: () => new Promise<void>(() => undefined), cancel }),
  });
  const reading = readTextTable(file, { signal: controller.signal });
  await new Promise((resolve) => setTimeout(resolve, 5));
  controller.abort();
  await expect(reading).rejects.toMatchObject({ name: "AbortError" });
  expect(cancel).toHaveBeenCalledOnce();
  await expect(readTextTable(file, { signal: controller.signal })).rejects.toMatchObject({
    name: "AbortError",
  });
});

const large = () =>
  `${Array.from({ length: 10 }, (_, at) => `Column ${at}`).join(",")}\n${Array.from(
    { length: 100_000 },
    (_, row) => `${row},Ada Okafor ${row},ada${row}@example.com,Lagos,2026-01-02,12.50,yes,x,y,z`,
  ).join("\n")}`;

test("yields with the scheduler when there is one and without it when there is none", async () => {
  const file = new Blob([large()]);
  const yields = vi.fn(() => Promise.resolve());
  vi.stubGlobal("scheduler", { yield: yields });
  expect((await readTextTable(file)).rows).toHaveLength(100_000);
  expect(yields).toHaveBeenCalled();
  yields.mockClear();
  vi.stubGlobal("scheduler", {});
  const progress = vi.fn();
  expect((await readTextTable(file, { onProgress: progress })).rows).toHaveLength(100_000);
  expect(yields).not.toHaveBeenCalled();
  expect(progress.mock.calls.length).toBeGreaterThan(1);
  expect(progress).toHaveBeenLastCalledWith({ done: file.size, total: file.size });
});
