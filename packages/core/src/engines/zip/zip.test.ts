import { crc32 } from "node:zlib";
import { expect, test } from "vitest";
import { createZip, createZipEntry, escapeXml, openZip, zipText } from "./index.ts";

test("reads back what it packed, with the head written last", async () => {
  const entry = createZipEntry("folder/größe.txt");
  const lines = Array.from({ length: 5000 }, (_, at) => `line ${at} 🎁\n`);
  for (const line of lines) await entry.write(line);
  const head = "ü".repeat(70_000);
  const packed = await entry.finish(head);
  const whole = head + lines.join("");
  expect(packed.size).toBe(Buffer.byteLength(whole));
  expect(packed.checksum).toBe(crc32(whole));
  const texts = await openZip(createZip([await zipText("empty.txt", ""), packed]));
  expect([...texts.keys()]).toEqual(["empty.txt", "folder/größe.txt"]);
  expect(await texts.get("empty.txt")!()).toBe("");
  expect(await texts.get("folder/größe.txt")!()).toBe(whole);
});

test("refuses a file that is not a zip file", async () => {
  await expect(openZip(new Blob(["Order,Amount"]))).rejects.toThrow("not a zip file");
});

test("escapes markup and drops what XML cannot hold", () => {
  expect(escapeXml('a & <b> "c" 🎁\t\n')).toBe("a &amp; &lt;b&gt; &quot;c&quot; 🎁\t\n");
  expect(escapeXml("\0a\u000B\u001F\uFFFE\uFFFF\uD83Db\uDC00")).toBe("ab");
});
