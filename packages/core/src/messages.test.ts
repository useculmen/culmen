import { expect, test } from "vitest";
import { basename } from "node:path";
import { createTranslator, messages, translate } from "./messages.ts";
import { formatMessage } from "./translate.ts";

test("returns the English message when nothing overrides it", () => {
  expect(translate("codeBlock.copy")).toBe("Copy");
});

test("fills named placeholders", () => {
  expect(translate("attachments.remove", { name: "notes.md" })).toBe("Remove notes.md");
});

test("picks the plural form for the count", () => {
  expect(translate("sources.summary", { count: 1 })).toBe("Used 1 source");
  expect(translate("sources.summary", { count: 3 })).toBe("Used 3 sources");
});

test("uses an override and the plural rules and digits of its locale", () => {
  const t = createTranslator("ar-EG", {
    "codeBlock.copy": "نسخ",
    "sources.summary": { two: "مصدران", other: "{count} مصادر" },
  });
  expect(t("codeBlock.copy")).toBe("نسخ");
  expect(t("sources.summary", { count: 2 })).toBe("مصدران");
  expect(t("sources.summary", { count: 5 })).toBe("٥ مصادر");
  expect(t("codeBlock.copied")).toBe("Copied");
});

test("falls back to the other form when the locale's form is missing", () => {
  expect(formatMessage({ other: "{count} files" }, { count: 1 }, "en")).toBe("1 files");
});

test("leaves an unknown placeholder in place", () => {
  expect(formatMessage("Remove {name}")).toBe("Remove {name}");
});

test("the catalog holds every message file, and each key starts with its component", () => {
  const files = import.meta.glob<Record<string, Record<string, unknown>>>(
    ["./messages/*.ts", "!./messages/all.ts"],
    { eager: true },
  );
  const keys = Object.entries(files).flatMap(([file, module]) => {
    const component = basename(file, ".ts").replaceAll(/-(.)/g, (_, letter) =>
      letter.toUpperCase(),
    );
    const group = Object.keys(module[`${component}Messages`] ?? {});
    expect(group.length).toBeGreaterThan(0);
    expect(group.filter((key) => !key.startsWith(`${component}.`))).toEqual([]);
    return group;
  });
  expect(Object.keys(messages).toSorted()).toEqual(keys.toSorted());
});
