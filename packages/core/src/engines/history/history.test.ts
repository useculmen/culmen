import { expect, test } from "vitest";
import { translateGroup } from "../../translate.ts";
import { changeHistoryMessages } from "../../messages/change-history.ts";
import { defineFields } from "../form/fields.ts";
import {
  actorName,
  changeSentence,
  changeText,
  entryChanges,
  historyActions,
  historySections,
  isOldestFirst,
  keptFieldText,
  moreText,
  restorableEntries,
  restoredFieldText,
  restoredText,
  restorePreview,
  settleRestore,
  type HistoryChange,
  type HistoryEntry,
} from "./index.ts";

const t = translateGroup(changeHistoryMessages, "en-US");

const fields = defineFields([
  {
    name: "status",
    label: "Status",
    type: "choice",
    options: [
      { value: "packed", label: "Packed" },
      { value: "sent", label: "Shipped" },
    ],
  },
  { name: "tags", label: "Tags", type: "choices", options: ["Gift", "Late", "Fragile"] },
  { name: "active", label: "Active", type: "boolean" },
  { name: "secret", label: "Webhook key", type: "password" },
  {
    name: "people",
    label: "People",
    type: "list",
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "pin", label: "PIN", type: "password" },
    ],
  },
]);

const sentence = (change: HistoryChange, isOpen = false) =>
  changeSentence(changeText(change, fields, "en-US"), isOpen, t);

const entry = (id: string, time: string, ...changes: HistoryChange[]): HistoryEntry => ({
  id,
  time,
  changes,
});

const longNote = (place: string) =>
  `Call the customer before you leave the depot, because the gate is locked. Leave the parcel at the ${place}, and take a picture of the label.`;

test.each<[string, HistoryChange, string]>([
  [
    "the label of an option",
    { field: "status", before: "packed", after: "sent" },
    "Status changed from Packed to Shipped",
  ],
  [
    "undefined as empty",
    { field: "status", after: "sent" },
    "Status changed from empty to Shipped",
  ],
  [
    "null as empty",
    { field: "status", before: "sent", after: null },
    "Status changed from Shipped to empty",
  ],
  [
    "an empty text as empty",
    { field: "note", before: "Gift", after: "" },
    "note changed from Gift to empty",
  ],
  [
    "a boolean that was not set as empty",
    { field: "active", after: true },
    "Active changed from empty to Yes",
  ],
  [
    "a boolean that no field describes",
    { field: "paid", label: "Paid", before: false, after: true },
    "Paid changed from No to Yes",
  ],
  ["a zero", { field: "stock", before: 1200, after: 0 }, "stock changed from 1,200 to 0"],
  [
    "an option that left the field",
    { field: "status", before: "lost", after: "sent" },
    "Status changed from lost to Shipped",
  ],
  [
    "what a list gained and lost",
    { field: "tags", before: ["Gift", "Late"], after: ["Late", "Fragile"] },
    "Tags changed: removed Gift, added Fragile",
  ],
  [
    "a list that was empty",
    { field: "tags", before: null, after: ["Late", "Gift"] },
    "Tags changed: added Late, Gift",
  ],
  [
    "a list of rows",
    { field: "people", before: [{ name: "Ada" }, { name: "Bo" }], after: [{ name: "Ada" }] },
    "People changed: removed Bo",
  ],
  [
    "the new order of a plain list",
    { field: "route", before: ["A", "B"], after: ["B", "A"] },
    "route changed from A, B to B, A",
  ],
  [
    "HTML as text",
    { field: "note", before: "<b>1</b>", after: "<img src=x>" },
    "note changed from <b>1</b> to <img src=x>",
  ],
  [
    "an object without a name as changed",
    { field: "place", before: { x: 1 }, after: { x: 2 } },
    "place changed",
  ],
  ["only spaces as changed", { field: "note", before: "a  b", after: "a b" }, "note changed"],
  ["values that the server left out", { field: "note" }, "note changed"],
])("says %s", (_, change, expected) => {
  expect(sentence(change)).toBe(expected);
});

test.each<[string, HistoryChange]>([
  ["marked as secret", { field: "token", isSecret: true, before: "hunter1", after: "hunter2" }],
  ["of a password field", { field: "secret", before: "hunter1", after: "hunter2" }],
  [
    "in a row of a list",
    {
      field: "people",
      before: [{ name: "Ada", pin: "hunter1" }],
      after: [{ name: "Ada", pin: "hunter2" }],
    },
  ],
  ["in a new row", { field: "people", before: [], after: [{ name: "Ada", pin: "hunter2" }] }],
])("never gives the value of a secret %s", (_, change) => {
  const entries = [
    { ...entry("a", "2026-03-01", change), by: { kind: "person", id: "ada" } as const },
  ];
  const read = historyActions("Order", () => ({
    entries,
    fields,
    locale: "en-US",
    timeZone: "UTC",
  }));
  const given = [
    changeText(change, fields),
    sentence(change, true),
    read["readHistory"]!.run({}, undefined as never),
    restorePreview(entries, "a", fields).back.map((one) =>
      restoredFieldText(one, fields, "UTC", "en-US", t),
    ),
  ];
  expect(JSON.stringify(given)).not.toContain("hunter");
  expect(sentence(change)).toMatch(/changed/);
});

test("a label that the change carries names a field that is gone", () => {
  expect(sentence({ field: "carrier", label: "Carrier", before: "Sea", after: "Air" })).toBe(
    "Carrier changed from Sea to Air",
  );
});

test("folds a long text to its changed words and gives it whole when open", () => {
  const change = { field: "note", before: longNote("front desk"), after: longNote("side door") };
  const text = changeText(change);
  if (text.kind !== "words") throw new Error(text.kind);
  expect(text.folded).toEqual([
    { kind: "same", text: "…the parcel at the " },
    { kind: "removed", text: "front desk" },
    { kind: "added", text: "side door" },
    { kind: "same", text: ", and take a picture of…" },
  ]);
  expect(sentence(change, true)).toBe(
    `note changed from ${longNote("front desk")} to ${longNote("side door")}`,
  );
});

const manyWords = (end: string) => `${"one two three ".repeat(150)}${end}`;

test("marks no words in a text that is over 2,000 characters or all new", () => {
  const text = changeText({ field: "note", before: manyWords("north"), after: manyWords("south") });
  expect(text).toMatchObject({
    kind: "values",
    before: manyWords("north"),
    folded: { before: "…north", after: "…south" },
  });
  const other =
    "Nothing here is like the text that stood in this field before, not one part of it at all.";
  expect(changeText({ field: "note", before: longNote("desk"), after: other }).kind).toBe("values");
});

test("folds a long text next to an empty one, and never cuts a character in two", () => {
  const text = changeText({ field: "note", after: `${"x".repeat(79)}😀${"y".repeat(40)}` });
  if (text.kind !== "values") throw new Error(text.kind);
  expect(text.before).toBe("");
  expect(text.folded!.after).toBe(`${"x".repeat(79)}…`);
});

const threeHundredWords = (end: string) => `${"one two three ".repeat(100)}${end}`;

test("finds the changed words near the end of a text of many words", () => {
  const text = changeText({
    field: "note",
    before: threeHundredWords("by sea today"),
    after: threeHundredWords("by air today"),
  });
  if (text.kind !== "words") throw new Error(text.kind);
  expect(text.parts.filter(({ kind }) => kind !== "same").map((part) => part.text)).toEqual([
    "sea",
    "air",
  ]);
});

test("leaves out what did not change, and says how many more there are", () => {
  const changes = ["a", "b", "c", "d", "e", "f", "g"].map((field) => ({
    field,
    before: 1,
    after: 2,
  }));
  const shown = entryChanges(
    { id: "1", time: "", changes: [{ field: "z", before: null, after: "" }, ...changes] },
    fields,
    "en-US",
    "UTC",
  );
  expect(shown.map(({ field }) => field)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
  expect(moreText(shown, false, t)).toBe("and 2 more");
  expect(moreText(shown, true, t)).toBe("Show less");
  expect(moreText(shown.slice(0, 5), false, t)).toBeUndefined();
});

test("groups by the day of the time zone, and gives a day that comes twice its own key", () => {
  const entries = [
    entry("1", "2026-08-19T23:30Z"),
    entry("2", "2026-08-19T21:30Z"),
    entry("3", "2026-08-20T08:00Z"),
  ];
  const shown = (timeZone: string) =>
    historySections(entries, { timeZone, locale: "en-US" }).map(({ label, rows }) => [
      label,
      rows.map(({ event }) => event.id).join(""),
    ]);
  expect(shown("Europe/Berlin")).toEqual([
    ["Thursday, August 20, 2026", "1"],
    ["Wednesday, August 19, 2026", "2"],
    ["Thursday, August 20, 2026", "3"],
  ]);
  expect(shown("UTC")[0]).toEqual(["Wednesday, August 19, 2026", "12"]);
  const keys = historySections(entries, { timeZone: "Europe/Berlin" }).map(({ key }) => key);
  expect(new Set(keys).size).toBe(3);
});

test.each([
  ["newest first", (all: HistoryEntry[]) => all.toReversed()],
  ["oldest first", (all: HistoryEntry[]) => all],
])("restores a field that is still as the entry left it, with entries %s", (_, order) => {
  const entries = order([
    entry("made", "2026-03-01", { field: "status", before: "new", after: "packed" }),
    entry(
      "note",
      "2026-03-02",
      { field: "note", after: "Gift" },
      { field: "status", before: "packed", after: "sent" },
    ),
    entry("later", "2026-03-03", { field: "note", before: "Gift", after: "Call first" }),
  ]);
  expect(restorePreview(entries, "note", fields)).toMatchObject({
    back: [{ field: "status", before: "sent", after: "packed" }],
    stays: [{ field: "note", why: "later" }],
  });
  expect([...restorableEntries(entries)].toSorted()).toEqual(["later", "note"]);
});

test("restores to an empty field, and says so", () => {
  const { back } = restorePreview(
    [entry("a", "2026-03-01", { field: "note", after: "Gift" })],
    "a",
  );
  expect(back).toEqual([{ field: "note", before: "Gift", after: undefined }]);
  expect(restoredFieldText(back[0]!, undefined, "UTC", "en-US", t)).toBe(
    "note becomes empty again.",
  );
});

const restorable = (one: HistoryEntry) => [...restorableEntries([one], fields)];

test("offers no restore when nothing would change or the app says no", () => {
  const change = { field: "status", before: "packed", after: "sent" };
  expect(restorable(entry("a", "2026-03-01", change))).toEqual(["a"]);
  expect(restorable({ ...entry("a", "2026-03-01", change), canRestore: false })).toEqual([]);
  expect(restorable(entry("a", "2026-03-01", { ...change, after: "packed" }))).toEqual([]);
  expect(
    restorable(entry("a", "2026-03-01", { field: "status", before: null, after: "" })),
  ).toEqual([]);
  expect(
    restorable(entry("a", "2026-03-01", { field: "secret", before: "x", after: "y" })),
  ).toEqual([]);
  expect(restorable({ id: "a", time: "2026-03-01", summary: "Paid" })).toEqual([]);
  expect(restorePreview([], "gone")).toEqual({ back: [], stays: [] });
});

test("restores the value from before an entry that changes a field twice", () => {
  const twice = entry(
    "a",
    "2026-03-01",
    { field: "n", before: 1, after: 2 },
    { field: "n", before: 2, after: 3 },
  );
  expect(restorePreview([twice], "a").back).toEqual([{ field: "n", before: 3, after: 1 }]);
});

test("keeps a field whose newest value is not known", () => {
  const first = entry("a", "2026-03-01", { field: "n", before: 1, after: 2 });
  const hidden = entry("b", "2026-03-02", { field: "n", before: 2, after: 2, isSecret: true });
  const { back, stays } = restorePreview([hidden, first], "a");
  expect(back).toEqual([]);
  expect(stays).toMatchObject([{ field: "n", why: "later" }]);
});

test("a secret beside another field stays, with the reason", () => {
  const { back, stays } = restorePreview(
    [
      entry(
        "a",
        "2026-03-01",
        { field: "secret", before: "x", after: "y" },
        { field: "n", before: 1, after: 2 },
      ),
    ],
    "a",
    fields,
  );
  expect(back.map(({ field }) => field)).toEqual(["n"]);
  expect(stays.map((one) => keptFieldText(one, t))).toEqual([
    "Webhook key stays as it is, because its earlier value is not kept here.",
  ]);
});

test("keeps the time order of entries that share a time, as they are given", () => {
  const same = "2026-03-01T10:00Z";
  const entries = [
    entry("second", same, { field: "n", before: 2, after: 3 }),
    entry("first", same, { field: "n", before: 1, after: 2 }),
  ];
  expect([...restorableEntries(entries)]).toEqual(["second"]);
});

test("names an actor, and says which change was taken back", () => {
  expect(actorName({ kind: "agent", id: "p" }, t)).toBe("Agent");
  expect(actorName({ kind: "person", id: "p" }, t)).toBe("Someone");
  const old = entry("old", "2026-03-01T22:30Z");
  const said = (restoredFrom: string) =>
    restoredText([old], { id: "new", time: "", restoredFrom }, "Europe/Berlin", "en-US", t);
  expect(said("old")?.replaceAll(/\s/g, " ")).toBe(
    "Went back on the change of Mar 1, 2026, 11:30 PM",
  );
  expect(said("unloaded")).toBe("Went back to an earlier value");
});

test("tells a refused restore from one that failed", async () => {
  expect(await settleRestore(() => {})).toEqual({ status: "done" });
  expect(await settleRestore(async () => ({ error: "It has left." }))).toEqual({
    status: "failed",
    error: "It has left.",
  });
  expect(await settleRestore(() => Promise.reject(new Error("offline")))).toEqual({
    status: "failed",
  });
  expect(
    await settleRestore(() => {
      throw new Error("offline");
    }),
  ).toEqual({ status: "failed" });
});

test("an agent reads the newest 50, by field, by who and since when", () => {
  const entries: HistoryEntry[] = Array.from({ length: 60 }, (_, at) => ({
    id: `${at}`,
    time: new Date(Date.UTC(2026, 2, 1, at)).toISOString(),
    by: at % 2 ? { kind: "agent", id: "planner", name: "Planner" } : { kind: "person", id: "ada" },
    changes: [{ field: at % 3 ? "status" : "note", before: "packed", after: "sent" }],
  }));
  const actions = historyActions(
    "Order",
    () => ({ entries, fields, locale: "en-US", timeZone: "UTC" }),
    "OrderHistory",
  );
  const { run, spec } = actions["readOrderHistory"]!;
  const read = (inputs: Record<string, unknown>) =>
    run(inputs, undefined as never) as { entries: HistoryEntry[]; found: number };
  expect(spec.effect).toBe("read");
  expect(read({}).entries).toHaveLength(50);
  expect(read({}).entries[0]).toEqual({
    id: "59",
    time: "2026-03-03T11:00:00.000Z",
    by: { kind: "agent", id: "planner", name: "Planner" },
    changes: [{ field: "status", label: "Status", before: "Packed", after: "Shipped" }],
  });
  expect(read({ by: "planner", field: "Status" })).toMatchObject({ found: 20 });
  expect(read({ since: "2026-03-03" }).found).toBe(12);
  expect(() => read({ since: "yesterday" })).toThrow("is not a date");
});

test("shows a time of a value in the zone of the history, to people and to an agent", () => {
  const timed = defineFields([
    { name: "due", label: "Due", type: "date-time" },
    { name: "day", label: "Day", type: "date" },
  ]);
  const change = {
    field: "due",
    before: "2026-03-01T20:00:00Z",
    after: new Date("2026-03-02T20:00:00Z"),
  };
  const day = { field: "day", before: "2026-03-01", after: new Date("2026-03-02T00:00:00Z") };
  const one = entry("a", "2026-03-01", change, day);
  const zone = "Asia/Kolkata";
  const wanted = { before: "Mar 2, 2026, 1:30 AM", after: "Mar 3, 2026, 1:30 AM" };
  expect(entryChanges(one, timed, "en-US", zone)).toMatchObject([
    wanted,
    { before: "Mar 1, 2026", after: "Mar 2, 2026" },
  ]);
  expect(restoredFieldText({ ...change, after: change.before }, timed, zone, "en-US", t)).toBe(
    "Due goes back to Mar 2, 2026, 1:30 AM.",
  );
  const { readHistory } = historyActions("Order", () => ({
    entries: [one],
    fields: timed,
    locale: "en-US",
    timeZone: zone,
  }));
  expect(readHistory!.run({ field: "due" }, undefined as never)).toMatchObject({
    entries: [{ changes: [wanted] }],
  });
  expect(readHistory!.run({ since: "2026-03-02" }, undefined as never)).toMatchObject({ found: 0 });
});

const moved = (id: string, before: unknown, after: unknown, field = "status") =>
  entry(id, "2026-03-01", { field, before, after });

test.each([
  ["a chain", [moved("a", "new", "packed"), moved("b", "packed", "sent")]],
  ["a loop with one way out", [moved("a", "x", "y"), moved("b", "y", "x"), moved("c", "x", "z")]],
  [
    "another field in between",
    [moved("a", null, "x"), moved("n", 1, 2, "n"), moved("b", "x", "y")],
  ],
  ["an emptied value", [moved("a", "q", ""), moved("b", null, "x"), moved("c", "x", "y")]],
])("entries of one day are put in order by %s, whichever way they are given", (_, entries) => {
  const newest = entries.at(-1)!.id;
  for (const given of [entries, entries.toReversed()]) {
    expect(isOldestFirst(given)).toBe(given === entries);
    const { back, stays } = restorePreview(given, "a");
    expect(back).toEqual([]);
    expect(stays).toMatchObject([{ why: "later" }]);
    expect(restorePreview(given, newest).back).toHaveLength(1);
  }
});
