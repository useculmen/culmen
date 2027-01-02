import { expect, test, vi } from "vitest";
import {
  customerFields,
  importSamples,
  mixedCustomers,
  sampleFile,
} from "../../../../conformance/src/samples/import.ts";
import { translateGroup } from "../../translate.ts";
import { createJobList } from "../jobs/index.ts";
import {
  createImportSession,
  createImportSpeech,
  describeCounts,
  describeFile,
  describeImport,
  importedRows,
  importRowColumns,
  importRowKeys,
  importTexts,
  replacementsOf,
  type ImportField,
} from "./index.ts";

const t = translateGroup(importTexts);

const fields: readonly ImportField[] = customerFields;

const fixing = async (file = sampleFile(mixedCustomers)) => {
  const session = createImportSession(() => ({
    label: "Customers",
    fields: customerFields,
    onImport: vi.fn(),
  }));
  await session.choose(file);
  await session.next();
  return session;
};

test("a row is skipped and taken back through the rows, and its version changes each time", async () => {
  const session = await fixing();
  const source = session.rows();
  const skip = (value: string, version: string) =>
    source.commit!([{ rowId: "5", key: importRowKeys.skipped, value, version }]);
  expect(await skip("true", "0")).toEqual([{ status: "saved", version: "1" }]);
  expect(session.read().counts).toMatchObject({ wrong: 3, skipped: 1 });
  expect(await skip("false", "0")).toMatchObject([{ status: "conflict", version: "1" }]);
  expect(await skip("false", "1")).toEqual([{ status: "saved", version: "2" }]);
  expect(session.read().counts).toMatchObject({ wrong: 4, skipped: 0 });
});

test("a failed read names its problem, so a screen can offer what helps", async () => {
  const session = await fixing(sampleFile(importSamples.openQuote));
  expect(session.read().reading.code).toBe("openQuote");
  await session.choose(sampleFile(importSamples.headerOnly));
  expect(session.read().reading.code).toBe("noRows");
});

test("a value is replaced everywhere only where that can solve the problem", async () => {
  const { problems, columns } = (await fixing()).read();
  expect(problems.flatMap((problem) => replacementsOf(problem, columns, fields))).toEqual([
    { field: "country", text: "Bharat", options: ["Germany", "India", "Nigeria"] },
    { field: "country", text: "Deutschland", options: ["Germany", "India", "Nigeria"] },
  ]);
  const unclear = (await fixing(sampleFile(importSamples.unclear))).read();
  expect(
    unclear.problems.flatMap((problem) => replacementsOf(problem, unclear.columns, fields)),
  ).toEqual([]);
});

test("no column of the rows is sortable, and problems have a column only while there are some", async () => {
  const { columns } = (await fixing()).read();
  const keys = (hasProblems: boolean) =>
    importRowColumns(columns, fields, t, { isWide: true, hasProblems }).map(({ key }) => key);
  expect(keys(true)).toContain(importRowKeys.problem);
  expect(keys(false)).not.toContain(importRowKeys.problem);
  expect(
    importRowColumns(columns, fields, t, { isWide: true, hasProblems: true }).filter(
      ({ sortable }) => sortable,
    ),
  ).toEqual([]);
});

test("says each state once, and says it again for the next file", async () => {
  const session = await fixing();
  const speech = createImportSpeech();
  const say = () => speech(session.read(), t, false)?.text;
  expect(say()).toBe("4 rows have a problem. 2 rows are ready.");
  expect(say()).toBeUndefined();
  session.skipRows("wrong");
  await vi.waitFor(() => expect(session.read().checking.status).toBe("done"));
  expect(say()).toBe("2 rows are ready.");
  await session.start();
  expect(speech(session.read(), t, true)).toBeUndefined();
  expect(say()).toBe("2 rows imported. 4 rows skipped.");
});

test("names what the file needs and its limits", () => {
  expect(describeFile(fields, { maxRows: 500 }, t, "en")).toBe(
    "The file needs a column for Name and Email. At most 500 rows and 20 MB.",
  );
});

test("a row that is refused for two reasons is one row", async () => {
  const list = createJobList();
  const session = createImportSession(() => ({
    label: "Customers",
    fields: customerFields,
    list,
    onImport: () => ({
      refused: [
        { row: 0, message: "Known." },
        { row: 0, message: "Blocked." },
        { row: 9, message: "Which?" },
      ],
    }),
  }));
  await session.choose(
    sampleFile({
      name: "three.csv",
      content: "Name,Email\nA,a@x.example\nB,b@x.example\nC,c@x.example",
    }),
  );
  await session.next();
  await session.start();
  const state = session.read();
  expect(importedRows(state.result!)).toBe(1);
  expect(describeCounts(state, t)).toEqual(["2 rows refused"]);
  expect(describeImport(state, t)?.text).toBe("1 row imported. 2 rows refused.");
  expect(list.read()[0]!.description).toBe("3 of 3 rows imported. 2 rows refused");
});
