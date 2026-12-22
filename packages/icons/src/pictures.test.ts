import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import stamps from "../pictures/stamps.json" with { type: "json" };
import { shots, stamp } from "../scripts/stamp.ts";

test("every icon has a 3D picture of its current drawing", () => {
  const pictures = readdirSync(new URL("../pictures", import.meta.url));
  expect(pictures.toSorted()).toEqual(
    [...Object.keys(shots).map((name) => `${name}.webp`), "stamps.json"].toSorted(),
  );
  expect(
    Object.entries(shots).filter(
      ([name, shot]) => stamp(shot) !== (stamps as Record<string, string>)[name],
    ),
    "run pnpm --filter @culmen/icons pictures",
  ).toEqual([]);
});
