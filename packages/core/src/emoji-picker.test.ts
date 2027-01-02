import { expect, test } from "vitest";
import { emojiModule } from "../scripts/emoji.ts";
import { emojiLists } from "./emoji-lists.ts";
import {
  emojiRowOf,
  emojiRows,
  skinTones,
  moveEmoji,
  recentEmoji,
  searchEmoji,
  toneEmoji,
  type EmojiGroup,
} from "./emoji-picker.ts";
import { englishEmoji } from "./emoji.ts";

const all = englishEmoji.flatMap(({ emoji }) => emoji);
const named = (name: string) => all.find((emoji) => emoji.name === name)!;
const found = (query: string) => searchEmoji(englishEmoji, query).map(({ name }) => name);

const small: readonly EmojiGroup[] = [
  {
    id: "a",
    label: "A",
    emoji: ["1", "2", "3", "4", "5"].map((name) => ({ character: name, name })),
  },
  { id: "none", label: "None", emoji: [] },
  { id: "b", label: "B", emoji: [{ character: "6", name: "6" }] },
];

test("the committed list is what the script writes from the package", () => {
  const written = JSON.parse(
    emojiModule().replace("export const emojiLists = ", "").replace(" as const;", ""),
  );
  expect(emojiLists).toEqual(written);
});

test("finds each recent emoji in any skin tone, and shows it once", () => {
  const toned = all.filter(({ tones }) => tones);
  expect(toned.length).toBeGreaterThan(200);
  for (const skinTone of skinTones)
    expect(
      recentEmoji(
        englishEmoji,
        all.map((emoji) => toneEmoji(emoji, skinTone)),
      ),
    ).toEqual(all);
  expect(recentEmoji(englishEmoji, ["👋🏽", "🎉", "👋", "unknown"]).map(({ name }) => name)).toEqual([
    "waving hand",
    "party popper",
  ]);
});

test("every emoji has a name and appears once", () => {
  expect(all.length).toBeGreaterThan(1800);
  expect(new Set(all.map(({ character }) => character)).size).toBe(all.length);
  expect(all.filter(({ name }) => name === "")).toEqual([]);
});

test("puts a skin tone on every person in an emoji", () => {
  expect(toneEmoji(named("waving hand"), 3)).toBe("👋🏽");
  expect(toneEmoji(named("index pointing up"), 1)).toBe("☝🏻");
  expect(toneEmoji(named("woman and man holding hands"), 5)).toBe("👫🏿");
  expect(toneEmoji(named("people holding hands"), 5)).toBe("🧑🏿‍🤝‍🧑🏿");
  expect(toneEmoji(named("waving hand"), 0)).toBe("👋");
  expect(toneEmoji(named("grinning face"), 3)).toBe("😀");
});

test("finds emoji by the start of each word, with the name before other words", () => {
  expect(found("thumbs u")).toEqual(["thumbs up"]);
  expect(found("tada")).toContain("party popper");
  expect(found("PIÑAT")).toEqual(["piñata"]);
  expect(found("pinat")).toEqual(["piñata"]);
  expect(found("heart")[0]).toContain("heart");
  expect(found("rocket")[0]).toBe("rocket");
  expect(found("pizza")[0]).toBe("pizza");
  expect(found("thumbsup")).toEqual(["thumbs up"]);
  expect(found("heart").slice(0, 8)).toContain("red heart");
  expect(found("  ")).toEqual([]);
  expect(found("nothing like this")).toEqual([]);
});

test("lays emoji out in rows under their groups and moves between them", () => {
  const grid = emojiRows(small, 2);
  expect(grid.count).toBe(6);
  expect(grid.rows.map(({ id }) => id)).toEqual(["a", "a 0", "a 1", "a 2", "b", "b 0"]);
  expect(emojiRowOf(grid.rows, 4)).toBe(3);
  expect(moveEmoji(grid, -1, "ArrowDown")).toBe(0);
  expect(moveEmoji(grid, 1, "ArrowDown")).toBe(3);
  expect(moveEmoji(grid, 3, "ArrowDown")).toBe(4);
  expect(moveEmoji(grid, 4, "ArrowDown")).toBe(5);
  expect(moveEmoji(grid, 5, "ArrowDown")).toBe(5);
  expect(moveEmoji(grid, 5, "ArrowUp")).toBe(4);
  expect(moveEmoji(grid, 5, "ArrowRight")).toBe(5);
  expect(moveEmoji(grid, 0, "ArrowLeft")).toBe(0);
});
