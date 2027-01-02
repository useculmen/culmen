import { expect, test } from "vitest";
import { withoutAnsi } from "./ansi.ts";
import type { GridFilter } from "./filter.ts";
import { createLogReader } from "./log-reader.ts";
import { logLevels, type LogLine } from "./log-viewer.ts";
import { fold } from "./matches.ts";

const words = [
  "Timeout",
  "café",
  "\u001B[31mred\u001B[0m",
  "a\nb",
  "İstanbul",
  "job 4",
  "done\r\n",
];

const errors: GridFilter = { key: "level", operator: "is", values: ["error"] };

const filterChoices: readonly (readonly GridFilter[])[] = [[], [errors]];

const queries = [
  "",
  "time",
  "cafe",
  "red",
  "b",
  "a",
  "\n",
  "job 4 t",
  "4\ndone",
  "i",
  "é",
  "nowhere",
];

const textOf = ({ text }: LogLine) => fold(withoutAnsi(text).replace(/\r?\n$/, ""));

test("a log that slides reads as it does from the start", () => {
  let seed = 5;
  const random = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  let made = 0;
  const line = (): LogLine => {
    made += 1;
    return {
      id: `${made}`,
      text: Array.from({ length: 1 + random(3) }, () => words[random(words.length)]).join(" "),
      level: logLevels[random(logLevels.length)],
      ...(random(3) > 0 && { time: made * 1000, source: `source ${random(4)}` }),
    };
  };
  const linesOf = (count: number) => Array.from({ length: count }, line);
  const read = createLogReader();
  let lines: readonly LogLine[] = linesOf(1300);
  for (let step = 0; step < 300; step += 1) {
    const change = random(20);
    if (change === 0) lines = [...linesOf(random(600)), ...lines];
    else if (change === 1) lines = lines.slice(0, 1 + random(lines.length));
    else if (change === 2) lines = [...lines.slice(0, -1), line()];
    else if (change === 3) lines = lines.toSpliced(random(lines.length), 1, line());
    else lines = [...lines.slice(random(200)), ...linesOf(random(200))];
    if (lines.length === 0) lines = linesOf(3);
    const filters = filterChoices[random(2)]!;
    const query = queries[random(queries.length)]!;
    const reading = read(lines, filters, query);
    const filtered = filters.length > 0 ? lines.filter(({ level }) => level === "error") : lines;
    const wanted = fold(query.trim());
    expect(reading.filtered).toEqual(filtered);
    expect(reading.matches).toEqual(
      wanted === "" ? [] : filtered.filter((one) => textOf(one).includes(wanted)),
    );
    expect(reading.levels).toEqual(new Set(lines.map(({ level }) => level)));
    expect(reading.sources).toEqual(new Set(lines.flatMap(({ source }) => source ?? [])));
    expect(reading.firstTime).toBe(lines.find(({ time }) => time)?.time);
    expect(reading.lastTime).toBe(lines.findLast(({ time }) => time)?.time);
  }
});
