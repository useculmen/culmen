export interface TextPart {
  text: string;
  code: string | null;
}

const hidden =
  /[[\p{Cc}\p{Zl}\p{Zp}\p{Zs}\p{Default_Ignorable_Code_Point}\u2800\uFFF9-\uFFFB]--[ \t\n\r]]|\r(?!\n)/v;

const emojiOrHidden = new RegExp(`(\\p{RGI_Emoji})|${hidden.source}`, "gv");

const codeOf = (character: string) =>
  `U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;

const split = (text: string): TextPart[] => {
  const parts: TextPart[] = [];
  let from = 0;
  let last = "";
  let count = 0;
  for (const { 0: found, 1: emoji, index } of text.matchAll(emojiOrHidden)) {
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

export const splitHidden = (text: string): readonly TextPart[] =>
  hidden.test(text) ? split(text) : [{ text, code: null }];

export const hasHidden = (text: string): boolean =>
  hidden.test(text) && split(text).some(({ code }) => code !== null);

export const writeHidden = (text: string): string =>
  splitHidden(text)
    .map((part) => (part.code === null ? part.text : `[${part.code}]`))
    .join("");
