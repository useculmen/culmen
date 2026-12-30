import { expect, test } from "vitest";
import { compareValues } from "../grid/value-order.ts";
import { rankEntries, rankMore } from "./text-order.ts";

const pieces = [
  ..."abcxyzABCXYZ0123456789 -_.,'@/&()#éÉüÅåøßæñłŁ中\u0301",
  "10",
  "007",
  "ch",
  "the same long beginning",
  "123456789012345678901234567890123",
];

test("ranks texts exactly as the collator orders them", () => {
  let state = 7;
  const next = (below: number) => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
    return Math.floor(((state >>> 8) / 2 ** 24) * below);
  };
  for (const start of ["", "Order 10"]) {
    const texts = Array.from(
      { length: 6000 },
      () => start + Array.from({ length: next(9) }, () => pieces[next(pieces.length)]).join(""),
    );
    const { ranks } = rankEntries(texts);
    expect(rankMore(texts, rankEntries(texts.slice(0, 5500))).ranks).toEqual(ranks);
    const order = texts
      .map((_, at) => at)
      .filter((at) => texts[at] !== "")
      .toSorted((a, b) => ranks[a]! - ranks[b]!);
    const wrong = order.flatMap((entry, at) => {
      if (at === 0) return [];
      const before = order[at - 1]!;
      const wanted = Math.sign(compareValues(texts[before], texts[entry]));
      return Math.sign(ranks[before]! - ranks[entry]!) === wanted
        ? []
        : [[texts[before], texts[entry]]];
    });
    expect(wrong).toEqual([]);
  }
});
