import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import areas from "../drawings/index.ts";
import stamps from "../pictures/stamps.json" with { type: "json" };
import type { Drawings } from "../scripts/draw.ts";
import { stamp } from "../scripts/stamp.ts";
import { iconNames } from "./names.ts";

test("every icon has a 3D picture of its current drawing", () => {
  const drawings: Drawings = Object.assign({}, ...Object.values(areas));
  const pictures = readdirSync(new URL("../pictures", import.meta.url));
  expect(pictures.toSorted()).toEqual(
    [...iconNames.map((name) => `${name}.webp`), "stamps.json"].toSorted(),
  );
  expect(
    Object.entries(drawings).filter(
      ([name, drawing]) => stamp(drawing) !== (stamps as Record<string, string>)[name],
    ),
    "run pnpm --filter @culmen/icons pictures",
  ).toEqual([]);
});
