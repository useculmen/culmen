import { expect, test } from "vitest";
import { hasHidden, splitHidden, writeHidden } from "./hidden-text.ts";

test.each([
  ["a direction change", "if (admin\u202E) {", "if (admin[U+202E]) {"],
  ["an isolate", "a\u2066b\u2069", "a[U+2066]b[U+2069]"],
  ["a zero width space", "pay\u200Bpal", "pay[U+200B]pal"],
  ["a space that is not the usual one", "rm\u00A0-rf", "rm[U+00A0]-rf"],
  ["a control character", "ls\u001B[2K", "ls[U+001B][2K"],
  ["a return that hides the line before it", "rm -rf /\recho hi", "rm -rf /[U+000D]echo hi"],
  ["letters written as tags", "ok\u{E0068}\u{E0069}", "ok[U+E0068][U+E0069]"],
  ["a run of one character", "a\u200B\u200B\u200Bb", "a[U+200B ×3]b"],
])("writes out %s", (_, text, shown) => {
  expect(writeHidden(text)).toBe(shown);
  expect(hasHidden(text)).toBe(true);
  expect(
    splitHidden(text)
      .map((part) => part.text)
      .join(""),
  ).toBe(text);
});

test.each(["const a = 1;\n\treturn a;\r\n", "Ship it ❤️ 👩‍👩‍👧 🏴󠁧󠁢󠁳󠁣󠁴󠁿 1️⃣", "नमस्ते, שלום, 你好"])(
  "leaves ordinary text alone: %s",
  (text) => {
    expect(writeHidden(text)).toBe(text);
    expect(hasHidden(text)).toBe(false);
  },
);

test.each([
  "1.250,00\u00A0€ an Mona zahlen?",
  "Supprimer\u202F? Oui\u00A0!",
  "削除しますか\u3000はい",
  "می\u200Cخواهم",
  "क्\u200Dष",
])("leaves the spaces and joiners of a sentence alone, and shows them in code: %s", (text) => {
  expect(hasHidden(text, "prose")).toBe(false);
  expect(hasHidden(text)).toBe(true);
});

test.each([
  ["pay\u200Cpal", "pay[U+200C]pal"],
  ["Pay \u202E100", "Pay [U+202E]100"],
  ["می\u200C\u200Cخواهم", "می\u200C[U+200C]خواهم"],
])("still shows what hides or reorders the text of a sentence: %s", (text, shown) => {
  expect(writeHidden(text, "prose")).toBe(shown);
});
