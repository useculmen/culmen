import { fileTypes } from "@culmen/icons";
import { iconMeanings } from "@culmen/icons/meanings";

const filler = new Set(
  "a an and are as for from in is it of on or the this to with your".split(" "),
);

const words = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

const alike = (a: string, b: string) =>
  a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)));

const icons = Object.entries(iconMeanings).map(([name, { area, means, words: synonyms }]) => ({
  name,
  area,
  means,
  phrases: [name, ...synonyms].map((phrase) => words(phrase).join(" ")),
  named: words(name),
  synonyms: synonyms.flatMap(words),
  meant: words(means),
}));

const importName = (name: string) =>
  `${name.replaceAll(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase())}Icon`;

const known = new Set([
  ...icons.flatMap(({ name }) => [name, importName(name)]),
  ...fileTypes.flatMap((type) =>
    ["", "-line", "-filled"].map((ending) => `file-type-${type}${ending}`),
  ),
]);

export const isIcon = (name: string) => known.has(name) || name.startsWith("fileTypeIcon(");

export const searchIcons = (query: string, limit = 5) => {
  const all = words(query).filter((term) => term !== "icon");
  const useful = all.filter((term) => !filler.has(term));
  const terms = useful.length > 0 ? useful : all;
  const phrase = all.join(" ");
  const score = (icon: (typeof icons)[number]) => {
    const exact = icon.phrases.indexOf(phrase);
    const best = terms.map((term) =>
      icon.named.some((word) => alike(word, term))
        ? 10
        : icon.synonyms.some((word) => alike(word, term))
          ? 8
          : icon.meant.some((word) => alike(word, term))
            ? 4
            : 0,
    );
    const total = best.reduce<number>((sum, value) => sum + value, 0);
    return total && total + (exact === 0 ? 100 : exact > 0 ? 50 : 0) - icon.named.length;
  };
  return icons
    .map((icon) => ({ icon, score: score(icon) }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ icon: { name, area, means } }) => ({
      name,
      import: importName(name),
      means,
      area,
    }));
};
