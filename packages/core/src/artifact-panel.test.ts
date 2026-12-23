import { expect, test } from "vitest";
import {
  artifactKey,
  artifactNews,
  newestVersion,
  versionBeside,
  versionToShow,
  type ArtifactRow,
  type ArtifactStatus,
} from "./artifact-panel.ts";

const row = (id: string, ...versions: (number | [number, ArtifactStatus])[]): ArtifactRow => ({
  id,
  title: `Title ${id}`,
  kind: "code",
  versions: versions.map((entry) =>
    typeof entry === "number" ? { version: entry } : { version: entry[0], status: entry[1] },
  ),
});

test("takes the highest number as the newest, in whatever order versions come", () => {
  expect(newestVersion(row("a", 3, 10, 2))).toEqual({ version: 10 });
  expect(newestVersion(row("a"))).toBeUndefined();
});

test("steps over numbers that are missing and stops at both ends", () => {
  const artifact = row("a", 7, 2, 4);
  expect(versionBeside(artifact, 4, -1)).toBe(2);
  expect(versionBeside(artifact, 4, 1)).toBe(7);
  expect(versionBeside(artifact, 2, -1)).toBeUndefined();
  expect(versionBeside(artifact, 7, 1)).toBeUndefined();
  expect(versionBeside(artifact, 3, 1)).toBeUndefined();
  expect(versionBeside(row("a"), null, 1)).toBeUndefined();
});

test("shows the newest version at first and follows it from the newest", () => {
  expect(versionToShow(row("a", 1, 2))).toBe(2);
  expect(versionToShow(row("a", 1, 2, 3), { version: 2, newest: 2, reading: false })).toBe(3);
  expect(versionToShow(row("a"))).toBeNull();
});

test("stays with a person who reads, or who chose an older version", () => {
  const artifact = row("a", 1, 2, 3);
  expect(versionToShow(artifact, { version: 2, newest: 2, reading: true })).toBe(2);
  expect(versionToShow(artifact, { version: 1, newest: 2, reading: false })).toBe(1);
});

test("shows the newest version when the one a person read is gone", () => {
  expect(versionToShow(row("a", 2, 3), { version: 1, newest: 2, reading: true })).toBe(3);
});

test("reports a version once, when the agent has finished it or gave up", () => {
  const before = [row("a", 1)];
  const writing = [row("a", 1, [2, "writing"])];
  expect(artifactNews(before, writing)).toEqual([]);
  expect(artifactNews(writing, [row("a", 1, [2, "ready"])])).toEqual([
    { id: "a", title: "Title a", version: 2, versions: 2, status: "ready" },
  ]);
  expect(artifactNews(writing, [row("a", 1, [2, "failed"])])).toMatchObject([{ status: "failed" }]);
  expect(artifactNews([row("a", 1, 2)], [row("a", 1, [2, "ready"])])).toEqual([]);
});

test("reports a new artifact, but no older version that is added later", () => {
  expect(artifactNews([row("a", 3)], [row("a", 1, 2, 3), row("b", 1)])).toMatchObject([
    { id: "b", version: 1, status: "ready" },
  ]);
  expect(artifactNews([row("a", 1)], [])).toEqual([]);
});

test("tells apart every artifact, version and view", () => {
  const keys = [
    artifactKey({ id: "a", version: 1, view: null }),
    artifactKey({ id: "a", version: 1, view: "null" }),
    artifactKey({ id: "a", version: null, view: "1" }),
    artifactKey({ id: 'a",1', version: 1, view: null }),
  ];
  expect(new Set(keys).size).toBe(keys.length);
});
