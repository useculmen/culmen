import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

interface Source {
  emoji: string;
  label: string;
  tags?: readonly string[];
  group?: number;
  version: number;
  skins?: readonly unknown[];
}

const newestDrawnEverywhere = 15.1;

const groups = [
  ["smileys", "Smileys", "😀"],
  ["people", "People", "👋"],
  null,
  ["nature", "Animals and nature", "🐻"],
  ["food", "Food and drink", "🍎"],
  ["travel", "Travel and places", "🚗"],
  ["activities", "Activities", "⚽"],
  ["objects", "Objects", "💡"],
  ["symbols", "Symbols", "✅"],
  ["flags", "Flags", "🏁"],
] as const;

const packageFile = (path: string) => new URL(import.meta.resolve(`emojibase-data/${path}`));

const line = ({ emoji, label, tags = [], skins }: Source) => {
  const named = new Set(label.toLowerCase().split(/[^\p{L}\p{N}]+/u));
  const words = tags.filter((tag) => !named.has(tag)).join(" ");
  return [emoji, label, words, skins ? "tones" : ""].join("|").replace(/\|+$/, "");
};

export const emojiModule = () => {
  const source: readonly Source[] = JSON.parse(readFileSync(packageFile("en/data.json"), "utf8"));
  const lists = groups.flatMap((group, at) => {
    if (!group) return [];
    const lines = source
      .filter((entry) => entry.group === at && entry.version <= newestDrawnEverywhere)
      .map(line);
    return [{ id: group[0], label: group[1], mark: group[2], lines: lines.join("\n") }];
  });
  return `export const emojiLists = ${JSON.stringify(lists)} as const;\n`;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  writeFileSync(new URL("../src/emoji-lists.ts", import.meta.url), emojiModule());
  const dist = new URL("../dist/", import.meta.url);
  mkdirSync(dist, { recursive: true });
  copyFileSync(packageFile("LICENSE"), new URL("LICENSE-emojibase-data", dist));
}
