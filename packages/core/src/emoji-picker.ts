import { fold } from "./matches.ts";

export interface Emoji {
  character: string;
  name: string;
  words?: string;
  tones?: boolean;
  image?: string;
}

export interface EmojiGroup {
  id: string;
  label: string;
  mark?: string;
  emoji: readonly Emoji[];
}

export type SkinTone = 0 | 1 | 2 | 3 | 4 | 5;

export const skinTones: readonly SkinTone[] = [0, 1, 2, 3, 4, 5];

export type EmojiRow =
  | { id: string; group: EmojiGroup; label: string }
  | { id: string; group: EmojiGroup; emoji: readonly Emoji[]; start: number };

export type EmojiMove = "ArrowDown" | "ArrowUp" | "ArrowLeft" | "ArrowRight";

const firstTone = 0x1f3fb;

export const toneEmoji = ({ character, tones }: Emoji, skinTone: SkinTone) =>
  tones && skinTone > 0
    ? character.replaceAll(
        /(?!🤝\u200d)(\p{Emoji_Modifier_Base})\ufe0f?/gu,
        `$1${String.fromCodePoint(firstTone + skinTone - 1)}`,
      )
    : character;

const withoutTone = (character: string) => character.replaceAll(/\p{Emoji_Modifier}|\ufe0f/gu, "");

export const recentEmoji = (
  groups: readonly EmojiGroup[],
  recent: readonly string[],
): readonly Emoji[] => {
  if (recent.length === 0) return [];
  const byCharacter = new Map(
    groups.flatMap(({ emoji }) => emoji.map((one) => [withoutTone(one.character), one])),
  );
  return [...new Set(recent.flatMap((character) => byCharacter.get(withoutTone(character)) ?? []))];
};

const wordsOf = (text: string) => fold(text).split(/[^\p{L}\p{N}]+/u);

const known = new WeakMap<Emoji, { name: readonly string[]; all: readonly string[] }>();

const wordsFor = (emoji: Emoji) => {
  const found = known.get(emoji);
  if (found) return found;
  const name = wordsOf(emoji.name);
  const words = { name, all: [...name, ...wordsOf(emoji.words ?? "")] };
  known.set(emoji, words);
  return words;
};

export const searchEmoji = (groups: readonly EmojiGroup[], query: string): readonly Emoji[] => {
  const wanted = wordsOf(query).filter(Boolean);
  if (wanted.length === 0) return [];
  const joined = wanted.join("");
  const ranked: [Emoji[], Emoji[], Emoji[], Emoji[], Emoji[]] = [[], [], [], [], []];
  const seen = new Set<string>();
  for (const emoji of groups.flatMap((group) => group.emoji)) {
    if (seen.has(emoji.character)) continue;
    const { name, all } = wordsFor(emoji);
    const whole = name.join("") === joined;
    if (!whole && !wanted.every((part) => all.some((word) => word.startsWith(part)))) continue;
    seen.add(emoji.character);
    const alone = wanted.length === 1;
    const named = wanted.every((part) => name.some((word) => word.startsWith(part)));
    const rank = whole
      ? 0
      : alone && name.length === 2 && name.includes(joined)
        ? 1
        : alone && all.includes(joined)
          ? 2
          : named
            ? 3
            : 4;
    ranked[rank].push(emoji);
  }
  return ranked.flat();
};

export const emojiRows = (
  groups: readonly EmojiGroup[],
  columns: number,
): { rows: readonly EmojiRow[]; count: number } => {
  let count = 0;
  const rows = groups.flatMap((group): EmojiRow[] => {
    if (group.emoji.length === 0) return [];
    const lines = Array.from(
      { length: Math.ceil(group.emoji.length / columns) },
      (_, line): EmojiRow => ({
        id: `${group.id} ${line}`,
        group,
        emoji: group.emoji.slice(line * columns, (line + 1) * columns),
        start: count + line * columns,
      }),
    );
    count += group.emoji.length;
    return [{ id: group.id, group, label: group.label }, ...lines];
  });
  return { rows, count };
};

export const emojiRowOf = (rows: readonly EmojiRow[], index: number) =>
  rows.findIndex(
    (row) => "emoji" in row && index >= row.start && index < row.start + row.emoji.length,
  );

export const moveEmoji = (
  { rows, count }: { rows: readonly EmojiRow[]; count: number },
  index: number,
  move: EmojiMove,
) => {
  if (index < 0) return count > 0 ? 0 : -1;
  if (move === "ArrowLeft") return Math.max(0, index - 1);
  if (move === "ArrowRight") return Math.min(count - 1, index + 1);
  const lines = rows.filter((row) => "emoji" in row);
  const at = lines.findIndex(({ start, emoji }) => index < start + emoji.length);
  const next = lines[at + (move === "ArrowDown" ? 1 : -1)];
  if (!next) return index;
  return next.start + Math.min(index - lines[at]!.start, next.emoji.length - 1);
};
