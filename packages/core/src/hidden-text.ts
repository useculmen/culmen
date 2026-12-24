export interface TextPart {
  text: string;
  code: string | null;
}

export type TextKind = "code" | "prose";

const invisible =
  "[\\p{Cc}\\p{Zl}\\p{Zp}\\p{Default_Ignorable_Code_Point}\\u2800\\uFFF9-\\uFFFB]--[ \\t\\n\\r]";

const joiningScripts = "Arab Beng Deva Gujr Guru Khmr Knda Mlym Mong Mymr Orya Sinh Syrc Taml Telu"
  .split(" ")
  .map((script) => `\\p{Script_Extensions=${script}}`)
  .join("");

const joiner = `(?<=[${joiningScripts}])[\\u200C\\u200D]`;

const patterns: Record<TextKind, string> = {
  code: `[[${invisible}][\\p{Zs}--[ ]]]|\\r(?!\\n)`,
  prose: `(?!${joiner})[${invisible}]|\\r(?!\\n)`,
};

const hidden = {
  code: new RegExp(patterns.code, "v"),
  prose: new RegExp(patterns.prose, "v"),
};

const emojiOrHidden = {
  code: new RegExp(`(\\p{RGI_Emoji})|${patterns.code}`, "gv"),
  prose: new RegExp(`(\\p{RGI_Emoji})|${patterns.prose}`, "gv"),
};

const codeOf = (character: string) =>
  `U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;

const split = (text: string, kind: TextKind): TextPart[] => {
  const parts: TextPart[] = [];
  let from = 0;
  let last = "";
  let count = 0;
  for (const { 0: found, 1: emoji, index } of text.matchAll(emojiOrHidden[kind])) {
    if (emoji) continue;
    if (index > from) parts.push({ text: text.slice(from, index), code: null });
    const before = parts.at(-1);
    if (index === from && before?.code && last === found) {
      count += 1;
      before.text += found;
      before.code = `${codeOf(found)} ×${count}`;
    } else {
      count = 1;
      parts.push({ text: found, code: codeOf(found) });
    }
    last = found;
    from = index + found.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), code: null });
  return parts;
};

export const splitHidden = (text: string, kind: TextKind = "code"): readonly TextPart[] =>
  hidden[kind].test(text) ? split(text, kind) : [{ text, code: null }];

export const hasHidden = (text: string, kind: TextKind = "code"): boolean =>
  hidden[kind].test(text) && split(text, kind).some(({ code }) => code !== null);

export const writeHidden = (text: string, kind: TextKind = "code"): string =>
  splitHidden(text, kind)
    .map((part) => (part.code === null ? part.text : `[${part.code}]`))
    .join("");
