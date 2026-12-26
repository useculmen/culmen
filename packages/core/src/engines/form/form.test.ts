import { expect, expectTypeOf, test } from "vitest";
import {
  customType,
  defineFields,
  fieldText,
  readFormData,
  type FormSessionOptions,
  type FormStartOf,
  type FormValuesOf,
  type ReadFormData,
} from "./index.ts";

const teams = ["Design", "Platform"] as const;

const fields = defineFields([
  { name: "name", label: "Name", type: "text", required: true },
  { name: "email", label: "Email", type: "email", problems: { email: "Use your work email." } },
  { name: "team", label: "Team", type: "choice", options: teams, required: true },
  {
    name: "days",
    label: "Days",
    type: "choices",
    options: [
      { value: "mon", label: "Monday" },
      { value: "tue", label: "Tuesday" },
    ],
  },
  { name: "seats", label: "Seats", type: "integer", min: 1 },
  { name: "remote", label: "Remote", type: "boolean" },
  { name: "leave", label: "Leave", type: "date-range", required: true },
  { name: "meeting", label: "Meeting", type: "date-time" },
  { name: "secret", label: "Password", type: "password", min: 3 },
  {
    name: "stops",
    label: "Stops",
    type: "list",
    max: 2,
    fields: [
      { name: "city", label: "City", type: "text", required: true },
      { name: "night", label: "Overnight", type: "boolean" },
    ],
  },
  { name: "files", label: "Files", type: customType<readonly File[]>() },
  { name: "extra", label: "Extra", type: "custom" },
]);

type Values = FormValuesOf<typeof fields>;

const dataOf = (entries: Record<string, string | readonly string[] | Blob>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) {
    if (value instanceof Blob) data.append(name, value);
    else for (const one of [value].flat()) data.append(name, one);
  }
  return data;
};

const enough = {
  name: "Ada",
  team: "Design",
  "leave.start": "2026-10-14",
  "leave.end": "2026-10-22",
};

test("knows the type of every value, and which ones can be missing", () => {
  expectTypeOf<Values["name"]>().toEqualTypeOf<string>();
  expectTypeOf<Values["team"]>().toEqualTypeOf<"Design" | "Platform">();
  expectTypeOf<Values["leave"]>().toEqualTypeOf<readonly [string, string]>();
  expectTypeOf<Values["days"]>().toEqualTypeOf<readonly ("mon" | "tue")[] | undefined>();
  expectTypeOf<Values["seats"]>().toEqualTypeOf<number | undefined>();
  expectTypeOf<Values["remote"]>().toEqualTypeOf<boolean | undefined>();
  expectTypeOf<Values["files"]>().toEqualTypeOf<readonly File[] | undefined>();
  expectTypeOf<Values["extra"]>().toEqualTypeOf<unknown>();
  expectTypeOf<NonNullable<Values["stops"]>[number]>().toEqualTypeOf<{
    city: string;
    night?: boolean;
  }>();
  expectTypeOf<Pick<Values, "name" | "team" | "leave">>().toEqualTypeOf<{
    name: string;
    team: "Design" | "Platform";
    leave: readonly [string, string];
  }>();
  expectTypeOf<{ name: string }>().not.toExtend<Values>();
  expectTypeOf<{ team: "" }>().toExtend<FormStartOf<typeof fields>>();
  expectTypeOf<{ team: "Sales" }>().not.toExtend<FormStartOf<typeof fields>>();
});

test("refuses a mistake in a field before the app runs", () => {
  // @ts-expect-error
  defineFields([{ name: "team", label: "Team", type: "choice" }]);
  // @ts-expect-error
  defineFields([{ name: "on", label: "On", type: "boolean", control: "radio" }]);
});

test("refuses two fields with one name", () => {
  const twice = { name: "a", label: "A", type: "text" } as const;
  expect(() => defineFields([twice, twice])).toThrow('Two fields of this form have the name "a".');
  expect(() =>
    defineFields([{ name: "rows", label: "Rows", type: "list", fields: [twice, twice] }]),
  ).toThrow('Two fields in "rows" have the name "a".');
});

test("reads a posted form on a server, by the names in the page", () => {
  const { values, problems } = readFormData(
    fields,
    dataOf({
      ...enough,
      email: " ada@example.com ",
      days: ["tue", "mon"],
      seats: "4",
      remote: "on",
      meeting: "2026-10-14T09:30",
      secret: " a ",
      "stops.10.city": "Oslo",
      "stops.2.city": "Rome",
      "stops.2.night": "on",
      files: new File(["a"], "a.pdf"),
      admin: "true",
    }),
    { timeZone: "Asia/Kolkata" },
  );
  expect(problems).toBeNull();
  expect(values).toEqual({
    name: "Ada",
    team: "Design",
    leave: ["2026-10-14", "2026-10-22"],
    email: "ada@example.com",
    days: ["mon", "tue"],
    seats: 4,
    remote: true,
    meeting: "2026-10-14T04:00:00.000Z",
    secret: " a ",
    stops: [
      { city: "Rome", night: true },
      { city: "Oslo", night: false },
    ],
    files: [expect.any(File)],
  });
});

test("gives every problem its field, with the field's own words", () => {
  const { values, problems } = readFormData(
    fields,
    dataOf({
      name: "  ",
      email: "ada",
      team: "Sales",
      seats: "0",
      "leave.start": "2026-10-22",
      "leave.end": "2026-10-14",
      meeting: "2026-10-14T09:30",
      "stops.0.city": "",
      files: new File([], ""),
    }),
  );
  expect(problems).toEqual([
    { field: "name", message: "Enter an answer" },
    { field: "email", message: "Use your work email." },
    { field: "team", message: "Choose an answer" },
    { field: "seats", message: "Enter 1 or more" },
    { field: "leave", message: "Choose a last day that is not before the first" },
    { field: "meeting", message: "Enter a date and a time" },
    { field: "stops.0.city", message: "Enter an answer" },
  ]);
  expect(values).not.toHaveProperty("name");
  expect(values).not.toHaveProperty("files");
});

test("reads new lines as the page had them, so a server counts the same length", () => {
  const short = defineFields([{ name: "text", label: "Text", type: "text", max: 3 }]);
  expect(readFormData(short, dataOf({ text: "a\r\nb" }))).toEqual({
    values: { text: "a\nb" },
    problems: null,
  });
});

test("counts the rows of a list and the last day of half a range", () => {
  const { problems } = readFormData(
    fields,
    dataOf({
      ...enough,
      "leave.end": "",
      "stops.0.city": "a",
      "stops.1.city": "b",
      "stops.2.city": "c",
    }),
  );
  expect(problems).toEqual([
    { field: "leave", message: "Choose the first and the last day" },
    { field: "stops", message: "Keep at most 2 entries" },
  ]);
});

test.each([
  ["name", "Ada", "Ada"],
  ["name", undefined, ""],
  ["team", "Platform", "Platform"],
  ["days", ["tue", "mon"], "Monday, Tuesday"],
  ["seats", 1200, "1,200"],
  ["remote", undefined, "No"],
  ["leave", ["2026-10-14", "2026-10-22"], "Oct 14 – 22, 2026"],
  ["leave", ["2026-10-14", ""], "2026-10-14"],
  ["secret", "hunter2", "Not shown"],
  ["stops", [{ city: "Rome", night: true }, { city: "Oslo" }], "Rome, Yes; Oslo, No"],
  ["files", [{ name: "a.pdf" }, { name: "b.pdf" }], "a.pdf, b.pdf"],
])("%s with %o reads as %s", (name, value, text) => {
  const field = fields.find((one) => one.name === name)!;
  expect(fieldText(field, value, "en-US")).toBe(text);
});

test("shows a day as that day in every time zone, and in the reader's language", () => {
  const day = { name: "day", label: "Day", type: "date" } as const;
  expect(fieldText(day, "2026-10-14", "en-US")).toBe("Oct 14, 2026");
  expect(fieldText(day, "2026-10-14", "de")).toBe("14.10.2026");
});

const cityField = { name: "city", label: "City", type: "text", required: true } as const;

test("the problems of a form that was read fit what a save returns", () => {
  const typed = defineFields([
    { name: "email", label: "Email", type: "email", required: true },
    { name: "stops", label: "Stops", type: "list", fields: [cityField] },
  ]);
  const save: FormSessionOptions<typeof typed>["onSave"] = () => {
    const { problems } = readFormData(typed, new FormData());
    return problems ? { errors: problems } : undefined;
  };
  expect(save({ email: "" }, { changed: [], signal: new AbortController().signal })).toEqual({
    errors: [{ field: "email", message: "Enter an answer" }],
  });
  expectTypeOf<
    NonNullable<ReadFormData<typeof typed>["problems"]>[number]["field"]
  >().toEqualTypeOf<"email" | "stops" | `email.${string}` | `stops.${string}` | undefined>();
});

const inKolkata = (field: Parameters<typeof fieldText>[0], value: unknown) =>
  fieldText(field, value, "en-US", undefined, "Asia/Kolkata");

test("shows a time in the given zone, also in the rows of a list", () => {
  const at = { name: "at", label: "At", type: "date-time" } as const;
  expect(inKolkata(at, "2026-10-14T20:00:00Z")).toBe("Oct 15, 2026, 1:30 AM");
  expect(fieldText(at, "2026-10-14T20:00:00Z", "en-US", undefined, "UTC")).toBe(
    "Oct 14, 2026, 8:00 PM",
  );
  const stops = { name: "stops", label: "Stops", type: "list", fields: [at] } as const;
  expect(inKolkata(stops, [{ at: "2026-10-14T20:00:00Z" }])).toBe("Oct 15, 2026, 1:30 AM");
});
