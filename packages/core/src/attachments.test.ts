import { describe, expect, it } from "vitest";
import {
  checkAttachments,
  describeRejections,
  formatFileSize,
  pastePolicy,
} from "./attachments.ts";
import { createTranslator, translate } from "./messages.ts";

const file = (name: string, type = "", size = 1) => ({ name, type, size });

const reasons = (result: ReturnType<typeof checkAttachments>) => [
  result.accepted.map((accepted) => accepted.name),
  result.rejected.map((rejected) => [rejected.file.name, rejected.reason]),
];

describe("pastePolicy", () => {
  it("keeps every paste as text without a limit", () => {
    expect(pastePolicy("x".repeat(1_000_000))).toBe("text");
    expect(pastePolicy("x".repeat(1_000_000), {})).toBe("text");
  });

  it("turns text longer than the limit into an attachment", () => {
    expect(pastePolicy("x".repeat(10), { maxPasteLength: 10 })).toBe("text");
    expect(pastePolicy("x".repeat(11), { maxPasteLength: 10 })).toBe("attachment");
    expect(pastePolicy("", { maxPasteLength: 0 })).toBe("text");
    expect(pastePolicy("x", { maxPasteLength: 0 })).toBe("attachment");
  });
});

describe("checkAttachments", () => {
  it("matches accept by extension, exact type and wildcard, ignoring case", () => {
    const files = [
      file("Notes.PDF", "application/pdf"),
      file("chart.png", "IMAGE/PNG"),
      file("data.json", "application/json"),
      file("trace.log", "text/plain; charset=utf-8"),
      file("archive.zip", "application/zip"),
    ];
    expect(
      reasons(checkAttachments(files, 0, { accept: ".pdf, image/*,Application/JSON" })),
    ).toEqual([
      ["Notes.PDF", "chart.png", "data.json"],
      [
        ["trace.log", "type"],
        ["archive.zip", "type"],
      ],
    ]);
    expect(checkAttachments(files, 0, { accept: ["text/plain"] }).accepted).toEqual([files[3]]);
  });

  it("matches a file with no type only by its extension", () => {
    expect(reasons(checkAttachments([file("main.rs")], 0, { accept: ".rs,text/*" }))).toEqual([
      ["main.rs"],
      [],
    ]);
    expect(reasons(checkAttachments([file("Makefile")], 0, { accept: "text/*" }))).toEqual([
      [],
      [["Makefile", "type"]],
    ]);
  });

  it("accepts every type when accept is empty", () => {
    expect(checkAttachments([file("a.bin")], 0, { accept: "" }).accepted).toHaveLength(1);
  });

  it("checks type, then size, then the count of files already attached and accepted", () => {
    const files = [
      file("a.txt", "text/plain", 10),
      file("big.txt", "text/plain", 11),
      file("b.exe", "application/x-msdownload", 99),
      file("c.txt", "text/plain", 5),
      file("d.txt", "text/plain", 5),
    ];
    expect(
      reasons(checkAttachments(files, 1, { accept: "text/plain", maxFileSize: 10, maxFiles: 3 })),
    ).toEqual([
      ["a.txt", "c.txt"],
      [
        ["big.txt", "size"],
        ["b.exe", "type"],
        ["d.txt", "count"],
      ],
    ]);
  });
});

describe("formatFileSize", () => {
  it("counts in powers of 1000 with one decimal under ten", () => {
    expect(
      [0, 1, 999, 1536, 184_000, 999_999, 2_500_000_000].map((bytes) =>
        formatFileSize(bytes, "en-US"),
      ),
    ).toEqual(["0 bytes", "1 byte", "999 bytes", "1.5 kB", "184 kB", "1 MB", "2.5 GB"]);
  });

  it("uses the locale's decimal sign and unit names", () => {
    expect([12, 1536].map((bytes) => formatFileSize(bytes, "de-DE"))).toEqual([
      "12 Byte",
      "1,5 kB",
    ]);
  });
});

describe("describeRejections", () => {
  const limits = { maxFileSize: 2000, maxFiles: 2 };

  it("says why each file was turned away, once per message", () => {
    expect(
      describeRejections(
        [
          { file: file("run.exe"), reason: "type" },
          { file: file("big.png"), reason: "size" },
          { file: file("c.txt"), reason: "count" },
          { file: file("d.txt"), reason: "count" },
        ],
        limits,
        translate,
      ),
    ).toBe(
      "run.exe is not a file type that can be attached. big.png is larger than 2 kB. Only 2 files can be attached.",
    );
  });

  it("writes the size limit in the locale", () => {
    const t = createTranslator("de-DE", {
      "attachments.rejectedSize": "{name} ist größer als {max}.",
    });
    expect(
      describeRejections(
        [{ file: file("a.png"), reason: "size" }],
        { maxFileSize: 1500 },
        t,
        "de-DE",
      ),
    ).toBe("a.png ist größer als 1,5 kB.");
  });
});
