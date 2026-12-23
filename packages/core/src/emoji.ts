import type { Emoji, EmojiGroup } from "./emoji-picker.ts";
import { emojiLists } from "./emoji-lists.ts";

export type { Emoji, EmojiGroup } from "./emoji-picker.ts";

const readLine = (line: string): Emoji => {
  const [character = "", name = "", words = "", tones] = line.split("|");
  return { character, name, words, tones: tones !== undefined };
};

export const englishEmoji: readonly EmojiGroup[] = emojiLists.map(({ id, label, mark, lines }) => ({
  id,
  label,
  mark,
  emoji: lines.split("\n").map(readLine),
}));
