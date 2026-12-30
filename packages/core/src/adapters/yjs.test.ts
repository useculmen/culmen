import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as Y from "yjs";
import type { Actor } from "../engines/runs/events.ts";
import { yjsPeople, yjsRecords, yjsText, type YjsAwareness } from "./yjs.ts";

interface Task {
  id: string;
  label: string;
  order: string;
  done?: boolean;
}

const agent: Actor = { kind: "agent", id: "planner" };

const join = (...docs: Y.Doc[]) => {
  const updates = docs.map((doc) => Y.encodeStateAsUpdate(doc));
  for (const doc of docs) for (const update of updates) Y.applyUpdate(doc, update, "network");
};

const twoTexts = (start: string) => {
  const docs = [new Y.Doc(), new Y.Doc()] as const;
  docs[0].getText("text").insert(0, start);
  join(...docs);
  const [ann, ben] = docs.map((doc) => yjsText(doc.getText("text"), { groupWithin: 0 }));
  return { ann: ann!, ben: ben!, meet: () => join(...docs) };
};

const twoLists = (start: readonly Task[]) => {
  const docs = [new Y.Doc(), new Y.Doc()] as const;
  const [ann, ben] = docs.map((doc) =>
    yjsRecords<Task>(doc.getMap("tasks"), { textFields: ["label"], orderBy: "order" }),
  );
  ann!.change(start.map((after) => ({ type: "added", id: after.id, after })));
  join(...docs);
  return { ann: ann!, ben: ben!, meet: () => join(...docs) };
};

const relabel = (from: string, to: string) =>
  [{ type: "changed", id: "a", before: { label: from }, after: { label: to } }] as const;

const tasks: readonly Task[] = [
  { id: "b", label: "Book the room", order: "a0" },
  { id: "a", label: "Write notes", order: "a1" },
];

test("a place in a text stays beside its words", () => {
  const { ann, ben, meet } = twoTexts("Pack the box");
  const place = ann.placeAt("Pack".length);
  ben.write("Please pack Pack the box");
  meet();
  expect(ann.offsetOf(place)).toBe("Please pack Pack".length);
  expect(ben.offsetOf(place)).toBe("Please pack Pack".length);
  expect(["", "{}", "null", "[1]", "nonsense"].map(ann.offsetOf)).toEqual(Array(5).fill(null));
});

test("Undo takes back only a person's own words, not another person's or an agent's", () => {
  const { ann, ben, meet } = twoTexts("Go on Tuesday.");
  ann.write("Go early on Tuesday.");
  ben.write("Go on Tuesday at noon.");
  meet();
  ann.write(`${ann.read()} Bring notes.`, { by: agent });
  expect(ann.undo()).toBe(true);
  meet();
  expect(ben.read()).toBe("Go on Tuesday at noon. Bring notes.");
  expect(ann.read()).toBe(ben.read());
  expect(ann.canUndo()).toBe(false);
  expect(ann.undo()).toBe(false);
  expect(ann.redo()).toBe(true);
  expect(ann.read()).toBe("Go early on Tuesday at noon. Bring notes.");
});

test("a listener hears when Undo becomes possible and when nothing is left to undo", () => {
  const { ann, ben, meet } = twoTexts("");
  const heard: boolean[] = [];
  ann.subscribe(() => heard.push(ann.canUndo()));
  ann.write("Go", { by: { kind: "person", id: "ann" } });
  expect(heard.at(-1)).toBe(true);
  meet();
  ben.write("");
  meet();
  expect(ann.undo()).toBe(false);
  expect(heard.at(-1)).toBe(false);
});

test("text that was started before another person's words arrived keeps them", () => {
  const { ann, ben, meet } = twoTexts("Go");
  ben.write("Go now");
  meet();
  ann.write("Please Go", { from: "Go" });
  expect(ann.read()).toBe("Please Go now");
  ben.write("Now, Go now");
  meet();
  ann.write("Please Go now!", { from: "Please Go now" });
  expect(ann.read()).toBe(ben.read().replace("Go now", "Go now!"));
});

test("two people change one record and both changes stay", () => {
  const { ann, ben, meet } = twoLists(tasks);
  ann.change([
    {
      type: "changed",
      id: "a",
      before: { label: "Write notes" },
      after: { label: "Write all notes" },
    },
  ]);
  ben.change([
    {
      type: "changed",
      id: "a",
      before: { label: "Write notes" },
      after: { label: "Write notes today", done: true },
    },
  ]);
  meet();
  expect(ann.records()[1]).toEqual({
    id: "a",
    label: "Write all notes today",
    order: "a1",
    done: true,
  });
  expect(ben.records()).toEqual(ann.records());
});

test("a field that was opened before another person's change keeps that change", () => {
  const { ann, ben, meet } = twoLists(tasks);
  ben.change(relabel("Write notes", "Write notes today"));
  meet();
  ann.change(relabel("Write notes", "Write all notes"));
  expect(ann.records()[1]!.label).toBe("Write all notes today");
  ann.change(relabel("Write all notes", "Write notes"));
  expect(ann.records()[1]!.label).toBe("Write notes today");
});

test("records follow their order and keep the ones that did not change", () => {
  const { ann, ben, meet } = twoLists(tasks);
  const [first] = ann.records();
  const heard: (readonly string[])[] = [];
  ann.subscribe((ids) => heard.push(ids));
  expect(ann.records()).toBe(ann.records());
  ben.change([{ type: "changed", id: "a", before: { order: "a1" }, after: { order: "Zz" } }]);
  meet();
  expect(ann.records().map(({ id }) => id)).toEqual(["a", "b"]);
  expect(ann.records()[1]).toBe(first);
  expect(heard).toEqual([["a"]]);
});

test("a field left out after a change is gone, and a removed record takes no change", () => {
  const { ann } = twoLists([{ ...tasks[0]!, done: true }]);
  ann.change([{ type: "changed", id: "b", before: { done: true }, after: {} }]);
  expect(ann.records()[0]).not.toHaveProperty("done");
  ann.change([
    { type: "removed", id: "b", before: tasks[0]! },
    { type: "changed", id: "b", before: {}, after: { done: true } },
  ]);
  expect(ann.records()).toEqual([]);
});

const createAwareness = () => {
  const states = new Map<number, Record<string, unknown>>();
  const listeners = new Set<() => void>();
  const tell = () => {
    for (const listener of listeners) listener();
  };
  const open = (clientID: number): YjsAwareness => ({
    clientID,
    getStates: () => states,
    setLocalStateField: (name, value) => {
      states.set(clientID, { ...states.get(clientID), [name]: value });
      tell();
    },
    on: (_, listener) => void listeners.add(listener),
    off: (_, listener) => void listeners.delete(listener),
  });
  return { states, open };
};

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test("people see where the others are, and one person in two tabs is there twice", () => {
  const { states, open } = createAwareness();
  const ann = yjsPeople<string>(open(1), { kind: "person", id: "ann", name: "Ann" });
  const ben = yjsPeople<string>(open(2), { kind: "person", id: "ben" });
  yjsPeople<string>(open(3), { kind: "person", id: "ben" });
  states.set(4, { person: { id: 5 }, place: "x" });
  vi.runAllTimers();
  let count = 0;
  ann.subscribe(() => (count += 1));
  for (const place of ["a", "b", "c"]) ben.moveTo(place);
  vi.runAllTimers();
  expect(ann.others()).toEqual([
    { kind: "person", id: "ben", key: "2", place: "c" },
    { kind: "person", id: "ben", key: "3", place: null },
  ]);
  expect(count).toBe(1);
  ben.destroy();
  vi.runAllTimers();
  expect(ann.others().map(({ key }) => key)).toEqual(["3"]);
});

test("one person in two editors leaves each on its own, and comes back after a break", () => {
  const { states, open } = createAwareness();
  const ann = open(1);
  const me = { kind: "person", id: "ann" } as const;
  const [text, board] = ["text", "board"].map((field) => yjsPeople<string>(ann, me, { field }));
  const [readers, movers] = ["text", "board"].map((field) =>
    yjsPeople<string>(open(2), { kind: "person", id: "ben" }, { field }),
  );
  text!.destroy();
  board!.moveTo("card");
  vi.runAllTimers();
  expect(readers!.others()).toEqual([]);
  expect(movers!.others()).toEqual([{ ...me, key: "1", place: "card" }]);
  states.set(1, {});
  board!.moveTo("other card");
  vi.runAllTimers();
  expect(movers!.others()).toEqual([{ ...me, key: "1", place: "other card" }]);
});

test("a change that is about something else leaves the list of people as it is", () => {
  const { open } = createAwareness();
  const ann = yjsPeople<string>(open(1), { kind: "person", id: "ann" });
  yjsPeople<string>(open(2), { kind: "person", id: "ben" });
  vi.runAllTimers();
  const before = ann.others();
  open(2).setLocalStateField("color", "red");
  vi.runAllTimers();
  expect(before).toHaveLength(1);
  expect(ann.others()).toBe(before);
});

test("records with a number as their place follow it as a number", () => {
  const list = yjsRecords<{ id: string; at: number }>(new Y.Doc().getMap("list"), {
    orderBy: "at",
  });
  list.change(
    [10, 2, 1].map((at) => ({ type: "added", id: `n${at}`, after: { id: `n${at}`, at } })),
  );
  expect(list.records().map(({ at }) => at)).toEqual([1, 2, 10]);
});
