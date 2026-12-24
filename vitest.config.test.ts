import { relative } from "node:path";
import { expect, test } from "vitest";
import { createVitest } from "vitest/node";

const testsAffectedBy = async (file: string, folder: string) => {
  const vitest = await createVitest("test", {
    watch: false,
    project: ["*stor* (chromium)", "*examples (chromium)"],
    related: [file],
  });
  try {
    const specifications = await vitest.getRelevantTestSpecifications([`${folder}/`]);
    return specifications
      .map(({ project, moduleId }) => `${project.name}: ${relative(folder, moduleId)}`)
      .toSorted();
  } finally {
    await vitest.close();
  }
};

test("a change to a component runs its stories and its example", async () => {
  const solid = `${import.meta.dirname}/packages/solid/src/spinner`;
  expect(await testsAffectedBy(`${solid}/spinner.tsx`, solid)).toEqual([
    "examples (chromium): example.tsx",
    "stories (chromium): spinner.stories.tsx",
    "story-hydration (chromium): spinner.stories.tsx",
  ]);
  const react = `${import.meta.dirname}/packages/react/src/button`;
  expect(await testsAffectedBy(`${react}/button.tsx`, react)).toEqual([
    "react-examples (chromium): example.tsx",
    "react-stories (chromium): button.stories.tsx",
  ]);
}, 60_000);
