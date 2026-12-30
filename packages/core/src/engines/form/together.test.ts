import { expect, test, vi } from "vitest";
import * as Y from "yjs";
import { yjsRecords } from "../../adapters/yjs.ts";
import { createRecordSteps } from "../together/index.ts";
import { defineFields, type FormStartOf } from "./fields.ts";
import { shareForm, type FormRecord } from "./together.ts";

const fields = defineFields([
  { name: "title", label: "Title", type: "text" },
  { name: "seats", label: "Seats", type: "integer" },
  { name: "vip", label: "VIP", type: "boolean" },
  {
    name: "guests",
    label: "Guests",
    type: "list",
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "child", label: "Child", type: "boolean" },
    ],
  },
  { name: "code", label: "Code", type: "password" },
]);

const open = (groupWithin = 0) => {
  const docs = [new Y.Doc(), new Y.Doc()];
  const { textFields, start, patches } = shareForm(fields);
  const [you, tom] = docs.map((doc) => {
    const forms = yjsRecords<FormRecord<typeof fields>>(doc.getMap("forms"), { textFields });
    const steps = createRecordSteps(forms, { textFields, groupWithin });
    const read = () => forms.records()[0]!;
    return {
      forms,
      steps,
      read,
      answer: (values: FormStartOf<typeof fields>) =>
        steps.change(patches(read(), { ...read(), ...values })),
    };
  });
  const meet = () => {
    for (const doc of docs)
      for (const other of docs) if (doc !== other) Y.applyUpdate(other, Y.encodeStateAsUpdate(doc));
  };
  you!.forms.change([start("one", { title: "Dinner" })]);
  meet();
  return { you: you!, tom: tom!, meet, patches };
};

test("both changes of one text stay, and undo takes back only a person's own", () => {
  const { you, tom, meet } = open();
  you.answer({ title: "Summer Dinner" });
  tom.answer({ title: "Dinner at eight" });
  meet();
  expect(you.read().title).toBe("Summer Dinner at eight");
  expect(tom.read()).toEqual(you.read());
  you.steps.undo();
  expect(you.read().title).toBe("Dinner at eight");
  you.steps.redo();
  expect(you.read().title).toBe("Summer Dinner at eight");
});

test("a text that was empty at the start keeps what two people write in it", () => {
  const { you, tom, meet, patches } = open();
  you.steps.change(patches(you.read(), {}));
  meet();
  you.answer({ title: "One. " });
  tom.answer({ title: "Two. " });
  meet();
  expect(["One. Two. ", "Two. One. "]).toContain(you.read().title);
});

test("an answer that is taken away leaves the record, and undo brings it back", () => {
  const { you, patches } = open();
  you.answer({ seats: 8 });
  you.steps.change(patches(you.read(), { title: "Dinner" }));
  expect(you.read()).toEqual({ id: "one", title: "Dinner", vip: false });
  you.steps.undo();
  expect(you.read().seats).toBe(8);
});

test("quick changes are one step when the app groups them", () => {
  const { you } = open(1000);
  for (const title of ["Dinner a", "Dinner at", "Dinner at 8"]) you.answer({ title });
  you.steps.undo();
  expect(you.read().title).toBe("Dinner");
  expect(you.steps.canUndo()).toBe(false);
  you.steps.redo();
  expect(you.read().title).toBe("Dinner at 8");
});

test("undo takes back both of a person's words when another word came between them", () => {
  const { you, tom, meet } = open();
  you.answer({ title: "Dinner at" });
  you.answer({ title: "Dinner at eight" });
  meet();
  tom.answer({ title: "Dinner at about eight" });
  meet();
  you.steps.undo();
  expect(you.read().title).toBe("Dinner at about");
  you.steps.undo();
  expect(you.read().title).toBe("Dinner about");
});

test("letters typed in one step are taken back as one change", () => {
  const { you } = open(60_000);
  for (const title of ["Dinner ", "Dinner f", "Dinner fo", "Dinner for", "Dinner for 6"])
    you.answer({ title });
  const change = vi.spyOn(you.forms, "change");
  you.steps.undo();
  expect(you.read().title).toBe("Dinner");
  expect(change.mock.calls.flatMap(([patches]) => patches)).toHaveLength(1);
});

test("a change writes only the answers that changed", () => {
  const { you, patches } = open();
  const now = { id: "one", title: "Dinner", guests: [{ name: "Ada" }], color: "red" };
  const next = { title: "Lunch", vip: false, guests: [{ name: "Ada", child: false }] };
  expect(patches(now, next)).toEqual([
    { type: "changed", id: "one", before: { title: "Dinner" }, after: { title: "Lunch" } },
  ]);
  expect(patches(you.read(), you.read())).toEqual([]);
});

test("a password never gets into the record", () => {
  const { you, tom, meet } = open();
  you.answer({ code: "hunter2", seats: 2 });
  meet();
  expect(tom.read()).toEqual({ id: "one", title: "Dinner", vip: false, seats: 2 });
  expect(shareForm(fields).start("two", { code: "hunter2" })).toMatchObject({
    after: { id: "two", title: "" },
  });
  expect(shareForm(fields).start("two", { code: "hunter2" })).not.toHaveProperty("after.code");
});

test("undo brings back an answer that was cleared and given again in one step", () => {
  const { you, patches } = open(1000);
  you.forms.change(patches(you.read(), { title: "Dinner", seats: 4 }));
  you.steps.change(patches(you.read(), { title: "Dinner" }));
  you.answer({ seats: 5 });
  you.steps.undo();
  expect(you.read().seats).toBe(4);
});

test("a listener of the records hears the newest canUndo and canRedo", () => {
  const { you } = open();
  const heard: boolean[][] = [];
  you.forms.subscribe(() => heard.push([you.steps.canUndo(), you.steps.canRedo()]));
  you.answer({ title: "Lunch" });
  you.steps.undo();
  you.steps.redo();
  expect(heard).toEqual([
    [true, false],
    [false, true],
    [true, false],
  ]);
});
