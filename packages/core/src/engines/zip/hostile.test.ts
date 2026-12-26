import { expect, test } from "vitest";
import { createZip, openZip, readStoredText, ZipError, zipText, type ZipEntry } from "./index.ts";

const local = 0x04_03_4b_50;
const listing = 0x02_01_4b_50;
const end = 0x06_05_4b_50;

const pack = async (...entries: (readonly [name: string, text: string])[]) =>
  createZip(await Promise.all(entries.map(([name, text]) => zipText(name, text))));

const find = (view: DataView, signature: number, nth = 0) => {
  let left = nth;
  for (let at = 0; at <= view.byteLength - 4; at += 1)
    if (view.getUint32(at, true) === signature && left-- === 0) return at;
  throw new Error("There is no such record.");
};

const change = async (file: Blob, edit: (view: DataView<ArrayBuffer>) => void) => {
  const view = new DataView(await file.arrayBuffer());
  edit(view);
  return new Blob([view]);
};

const problemOf = async (work: Promise<unknown>) => {
  const cause = await work.then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(cause).toBeInstanceOf(ZipError);
  return (cause as ZipError).problem;
};

const read = async (file: Blob, limits?: Parameters<typeof openZip>[1]) => {
  const parts = await openZip(file, limits);
  for (const part of parts.values()) await part();
};

test("a bomb is stopped while it unpacks, whatever size it claims", async () => {
  const bomb = await pack(["a.txt", "0".repeat(20_000_000)]);
  expect(bomb.size).toBeLessThan(30_000);
  expect(await problemOf(read(bomb, { maxUnpacked: 1_000_000 }))).toBe("large");
  const liar = await change(bomb, (view) => {
    view.setUint32(find(view, listing) + 24, 10, true);
  });
  let unpacked = 0;
  const part = (await openZip(liar, { maxUnpacked: 1_000_000 })).get("a.txt")!;
  const count = async () => {
    for await (const slice of part.bytes()) unpacked += slice.length;
  };
  expect(await problemOf(count())).toBe("broken");
  expect(unpacked).toBe(0);
});

test("the limit holds for all parts together", async () => {
  const file = await pack(["a", "x".repeat(600)], ["b", "y".repeat(600)]);
  await read(file, { maxUnpacked: 1200 });
  expect(await problemOf(read(file, { maxUnpacked: 1199 }))).toBe("large");
});

test("a huge claimed size is refused without unpacking", async () => {
  const file = await change(await pack(["a", "small"]), (view) => {
    view.setUint32(find(view, listing) + 24, 0xf0_00_00_00, true);
  });
  expect(await problemOf(read(file))).toBe("large");
  expect(await problemOf(read(file, { maxUnpacked: 0xff_ff_ff_ff }))).toBe("broken");
});

test("more entries than the limit are refused before the list is read", async () => {
  const file = await pack(["a", "1"], ["b", "2"], ["c", "3"]);
  expect((await openZip(file, { maxEntries: 3 })).size).toBe(3);
  expect(await problemOf(openZip(file, { maxEntries: 2 }))).toBe("large");
});

test.each<[string, string, (view: DataView) => void]>([
  ["a wrong checksum", "broken", (view) => view.setUint32(find(view, listing) + 16, 1, true)],
  ["an encrypted entry", "encrypted", (view) => view.setUint16(find(view, listing) + 8, 1, true)],
  [
    "an entry encrypted only in its own header",
    "encrypted",
    (view) => view.setUint16(find(view, local) + 6, 1, true),
  ],
  [
    "a zip64 size",
    "unsupported",
    (view) => view.setUint32(find(view, listing) + 20, 0xff_ff_ff_ff, true),
  ],
  [
    "a zip64 count",
    "unsupported",
    (view) => {
      view.setUint16(find(view, end) + 8, 0xff_ff, true);
      view.setUint16(find(view, end) + 10, 0xff_ff, true);
    },
  ],
  [
    "an unknown packing",
    "unsupported",
    (view) => {
      view.setUint16(find(view, listing) + 10, 12, true);
      view.setUint16(find(view, local) + 8, 12, true);
    },
  ],
  ["a second disk", "broken", (view) => view.setUint16(find(view, end) + 4, 1, true)],
  ["a list that is cut", "broken", (view) => view.setUint32(find(view, end) + 12, 60, true)],
  ["a list outside the file", "broken", (view) => view.setUint32(find(view, end) + 16, 9999, true)],
  ["another name in its header", "broken", (view) => view.setUint8(find(view, local) + 30, 90)],
  [
    "two entries in one place",
    "broken",
    (view) => view.setUint32(find(view, listing, 1) + 42, 0, true),
  ],
  [
    "an entry that runs into the next",
    "broken",
    (view) => view.setUint32(find(view, listing) + 20, 60, true),
  ],
  ["damaged data", "broken", (view) => view.setUint32(find(view, local) + 32, 0xff_ff_ff_ff, true)],
])("refuses %s", async (_, problem, edit) => {
  const file = await change(await pack(["a", "first part"], ["b", "second part"]), edit);
  expect(await problemOf(read(file))).toBe(problem);
});

test("refuses the same name twice, and a file that ends too early", async () => {
  expect(await problemOf(openZip(await pack(["a", "1"], ["a", "2"])))).toBe("broken");
  const file = await pack(["a", "1"]);
  expect(await problemOf(openZip(file.slice(0, file.size - 5)))).toBe("notZip");
});

test("refuses a zip64 locator beside plain numbers", async () => {
  const file = await pack(["a", "1"]);
  const locator = new Uint8Array(20);
  new DataView(locator.buffer).setUint32(0, 0x07_06_4b_50, true);
  const at = find(new DataView(await file.arrayBuffer()), end);
  const odd = new Blob([file.slice(0, at), locator, file.slice(at)]);
  expect(await problemOf(openZip(odd))).toBe("unsupported");
});

test("reads an entry that is stored without packing", async () => {
  const text = "stored as it is";
  const [packed] = [await zipText("a", text)];
  const entry: ZipEntry = { ...packed, compressed: new Blob([text]) };
  const file = await change(createZip([entry]), (view) => {
    view.setUint16(find(view, listing) + 10, 0, true);
    view.setUint16(find(view, local) + 8, 0, true);
  });
  expect(await (await openZip(file)).get("a")!()).toBe(text);
});

test("reading stops when it is canceled", async () => {
  const part = (await openZip(await pack(["a", "x".repeat(500_000)]))).get("a")!;
  const controller = new AbortController();
  const all = async () => {
    for await (const _ of part.bytes(controller.signal)) controller.abort();
  };
  await expect(all()).rejects.toMatchObject({ name: "AbortError" });
});

test("reads what stored text stands for, each mark once", () => {
  expect(readStoredText("a_x000D_\nb")).toBe("a\r\nb");
  expect(readStoredText("_x005F_x0041_ _x0041_ _x41_")).toBe("_x0041_ A _x41_");
  expect(readStoredText("&lt;&amp;lt; &#x1F381;&#65;\r\n\r")).toBe("<&lt; 🎁A\n\n");
  for (const wrong of ["a & b", "&secret;", "&#0;", "&#x110000;", "&#xD800;"])
    expect(() => readStoredText(wrong)).toThrow("This XML is damaged");
});
