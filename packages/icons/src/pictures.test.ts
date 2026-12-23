import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import stamps from "../pictures/stamps.json" with { type: "json" };
import { pictureNames, shots, stamp } from "../scripts/stamp.ts";

test("every icon has straight and tilted 3D pictures of its current drawing", () => {
  const pictures = readdirSync(new URL("../pictures", import.meta.url));
  expect(pictures.toSorted()).toEqual(
    [
      ...Object.keys(shots).flatMap((name) => Object.values(pictureNames(name))),
      "stamps.json",
    ].toSorted(),
  );
  expect(
    Object.entries(shots).filter(
      ([name, shot]) => stamp(shot) !== (stamps as Record<string, string>)[name],
    ),
    "run pnpm --filter @culmen/icons pictures",
  ).toEqual([]);
});
