import { expect, test } from "vitest";
import { createTranslator, formatMessage, translate } from "./messages.ts";

test("returns the English message when nothing overrides it", () => {
  expect(translate("codeBlock.copy")).toBe("Copy");
});

test("fills named placeholders", () => {
  expect(translate("promptInput.removeFile", { name: "notes.md" })).toBe("Remove notes.md");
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
