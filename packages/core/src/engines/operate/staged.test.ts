import { expect, test, vi } from "vitest";
import { createMemoryRows } from "../grid/index.ts";
import type { Actor } from "../runs/events.ts";
import {
  createStagedChanges,
  isWaiting,
  type ChangeWrite,
  type ProposedChange,
  type StagedChange,
} from "./index.ts";

const ada: Actor = { kind: "person", id: "ada" };
const planner: Actor = { kind: "agent", id: "planner" };
const checker: Actor = { kind: "agent", id: "checker" };

const change = (by: Actor, before: unknown, after: unknown): ProposedChange => ({
  target: "project",
  key: "name",
  label: "Project name",
  before,
  after,
  by,
});

const setup = () => {
  const values = new Map<string, unknown>([["name", "Apollo"]]);
  const write = vi.fn(async (writes: readonly ChangeWrite[]) =>
    writes.map(({ key, value, expected }) => {
      const current = values.get(key);
      if (current !== expected) return { status: "conflict" as const, current };
      values.set(key, value);
      return { status: "saved" as const };
    }),
  );
  const staged = createStagedChanges({ write });
  const edit = (by: Actor, after: unknown) => {
    const before = values.get("name");
    values.set("name", after);
    return staged.record([change(by, before, after)])[0]!;
  };
  const stage = (by: Actor, after: unknown) =>
    staged.stage([change(by, values.get("name"), after)])[0]!;
  return { staged, write, values, edit, stage, name: () => values.get("name") };
};

const ids = (changes: readonly StagedChange[]) => changes.map(({ id }) => id);
const waiting = (changes: readonly StagedChange[]) => ids(changes.filter(isWaiting));

test("a staged change is written only when it is kept, and undo then puts the value back", async () => {
  const { staged, stage, name } = setup();
  const { id } = stage(planner, "Atlas");
  expect(staged.waitingAt("project", "name")).toMatchObject({ before: "Apollo", after: "Atlas" });
  expect(name()).toBe("Apollo");
  expect(await staged.keep([id])).toMatchObject([{ status: "kept", applied: true }]);
  expect(name()).toBe("Atlas");
  expect(staged.waitingAt("project", "name")).toBeUndefined();
  expect(await staged.undo([id])).toMatchObject([{ status: "undone", applied: false }]);
  expect(name()).toBe("Apollo");
});

test("undoing a staged change writes nothing", async () => {
  const { staged, stage, write } = setup();
  await staged.undo([stage(planner, "Atlas").id]);
  expect(write).not.toHaveBeenCalled();
  expect(waiting(staged.changes())).toEqual([]);
});

test("a change the agent already made waits for review, and keeping it writes nothing", async () => {
  const { staged, edit, write, name } = setup();
  const kept = edit(planner, "Atlas");
  expect(waiting(staged.changes())).toEqual([kept.id]);
  await staged.keep([kept.id]);
  expect(write).not.toHaveBeenCalled();
  await staged.undo([kept.id]);
  expect(name()).toBe("Apollo");
});

test("undoing the agent keeps what the person changed since", async () => {
  const { staged, edit, name } = setup();
  const agent = edit(planner, "Atlas");
  const person = edit(ada, "Artemis");
  expect(waiting(staged.changes())).toEqual([]);
  expect(await staged.undo([agent.id])).toMatchObject([{ status: "undone", covered: true }]);
  expect(name()).toBe("Artemis");
  await staged.undo([person.id]);
  expect(name()).toBe("Apollo");
});

test("a person's edit covers a staged change until that edit is undone", async () => {
  const { staged, edit, stage, name } = setup();
  const agent = stage(planner, "Atlas");
  const person = edit(ada, "Artemis");
  expect(waiting(staged.changes())).toEqual([]);
  await staged.undo([person.id]);
  expect(name()).toBe("Apollo");
  expect(waiting(staged.changes())).toEqual([agent.id]);
});

test("undoing one agent leaves the other agent's change in place", async () => {
  const { staged, edit, name } = setup();
  const first = edit(planner, "Atlas");
  const second = edit(checker, "Artemis");
  await staged.undo([first.id]);
  expect(name()).toBe("Artemis");
  expect(staged.changes().find(({ id }) => id === second.id)?.before).toBe("Apollo");
  await staged.undo([second.id]);
  expect(name()).toBe("Apollo");
});

test("the same agent changing its mind stays one change, within one batch", async () => {
  const { staged, stage } = setup();
  const first = stage(planner, "Atlas");
  const second = stage(planner, "Artemis");
  expect(ids(staged.changes())).toEqual([second.id]);
  expect(await staged.keep([first.id])).toEqual([]);
  const [later] = staged.stage([{ ...change(planner, "Apollo", "Orion"), batch: "2" }]);
  expect(later).toMatchObject({ before: "Artemis", batch: "2" });
  await staged.undo([later!.id]);
  stage(planner, "Apollo");
  expect(staged.waitingAt("project", "name")).toBeUndefined();
});

test("a value changed elsewhere is never overwritten without asking", async () => {
  const { staged, stage, values, name } = setup();
  const { id } = stage(planner, "Atlas");
  values.set("name", "Orion");
  expect(await staged.keep([id])).toMatchObject([
    { status: "open", before: "Orion", problem: { status: "conflict", current: "Orion" } },
  ]);
  expect(name()).toBe("Orion");
  expect(await staged.keep([id])).toMatchObject([{ status: "kept" }]);
  expect(name()).toBe("Atlas");
  values.set("name", "Vega");
  expect(await staged.undo([id])).toMatchObject([{ status: "undone", covered: true }]);
  expect(name()).toBe("Vega");
});

test("a change stays open when its write is refused or fails", async () => {
  const write = vi
    .fn()
    .mockResolvedValueOnce([{ status: "rejected", message: "Too long." }])
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce([{ status: "saved" }]);
  const staged = createStagedChanges({ write });
  const [added] = staged.stage([
    { target: "a", key: "name", label: "Name", before: "", after: "Atlas", by: planner },
  ]);
  const keep = () => staged.keep([added!.id]);
  expect(await keep()).toMatchObject([
    { status: "open", saving: false, problem: { status: "rejected", message: "Too long." } },
  ]);
  await expect(keep()).rejects.toThrow("offline");
  expect(staged.changes()).toMatchObject([{ status: "open", saving: false }]);
  const [kept] = await keep();
  expect(kept).toMatchObject({ status: "kept" });
  expect(kept).not.toHaveProperty("problem");
});

const held = () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  return { promise, release: resolve };
};

test.each(["before", "after"])(
  "a person's edit just %s the agent's change is saved can still be undone",
  async (when) => {
    const { staged, stage, edit, write, name } = setup();
    const save = write.getMockImplementation()!;
    const gate = held();
    write.mockImplementationOnce(async (writes) => {
      if (when === "before") await gate.promise;
      const results = await save(writes);
      await gate.promise;
      return results;
    });
    const agent = stage(planner, "Atlas");
    const keeping = staged.keep([agent.id]);
    await vi.waitFor(() => expect(write).toHaveBeenCalled());
    const person = edit(ada, "Artemis");
    gate.release();
    await keeping;
    expect(name()).toBe("Artemis");
    await staged.undo([agent.id]);
    expect(name()).toBe("Artemis");
    await staged.undo([person.id]);
    expect(name()).toBe("Apollo");
  },
);

test("a change asked for cannot be replaced or forgotten, and other values do not wait", async () => {
  const { staged, stage, write, name } = setup();
  const save = write.getMockImplementation()!;
  const gate = held();
  write.mockImplementationOnce(async (writes) => {
    await gate.promise;
    return save(writes);
  });
  const { id } = stage(planner, "Atlas");
  const keeping = staged.keep([id]);
  const undoing = staged.undo([id]);
  const later = stage(planner, "Orion");
  staged.clear();
  const [seats] = staged.stage([{ ...change(planner, undefined, 2), key: "seats" }]);
  expect(await staged.keep([seats!.id])).toMatchObject([{ status: "kept" }]);
  expect(staged.changes()[0]).toMatchObject({ id, saving: true });
  gate.release();
  await keeping;
  expect(await undoing).toMatchObject([{ status: "undone", saving: false }]);
  expect(name()).toBe("Apollo");
  expect(waiting(staged.changes())).toEqual([later.id]);
});

test("undo puts the value back when the reply to a save was lost", async () => {
  const { staged, stage, edit, write, values, name } = setup();
  const save = write.getMockImplementation()!;
  const loseReply = () =>
    write.mockImplementationOnce(async (writes) => {
      await save(writes);
      throw new Error("offline");
    });
  const { id } = stage(planner, "Atlas");
  loseReply();
  await expect(staged.keep([id])).rejects.toThrow("offline");
  expect(await staged.undo([id])).toMatchObject([{ status: "undone" }]);
  expect(name()).toBe("Apollo");

  write.mockRejectedValueOnce(new Error("offline"));
  await expect(staged.keep([id])).rejects.toThrow("offline");
  await staged.undo([id]);
  expect(name()).toBe("Apollo");
  expect(values.size).toBe(1);

  loseReply();
  await expect(staged.keep([id])).rejects.toThrow("offline");
  const person = edit(ada, "Artemis");
  await staged.undo([id, person.id]);
  expect(name()).toBe("Apollo");
});

test("a value that moved before a recorded change comes back when that change is undone", async () => {
  const { staged, edit, values, name } = setup();
  edit(ada, "Artemis");
  values.set("name", "Orion");
  const agent = edit(planner, "Atlas");
  await staged.undo([agent.id]);
  expect(name()).toBe("Orion");
});

test("clearing right after an undo does not drop the undo", async () => {
  const { staged, stage, name } = setup();
  const { id } = stage(planner, "Atlas");
  await staged.keep([id]);
  const undoing = staged.undo([id]);
  staged.clear();
  await undoing;
  expect(name()).toBe("Apollo");
});

test("a value changed elsewhere leaves another agent's proposal waiting", async () => {
  const { staged, stage, values } = setup();
  const first = stage(planner, "Atlas");
  const second = stage(checker, "Artemis");
  values.set("name", "Orion");
  await staged.keep([first.id]);
  expect(waiting(staged.changes())).toEqual([first.id, second.id]);
});

test("a proposal made from an old read does not stop a person's undo", async () => {
  const { staged, edit, name } = setup();
  const person = edit(ada, "Artemis");
  staged.stage([change(planner, "Vega", "Atlas")]);
  await staged.undo([person.id]);
  expect(name()).toBe("Apollo");
});

test("a server that gives a row a new version for each edit saves the whole batch", async () => {
  const row: Record<string, unknown> = { a: [1], b: [1], c: [1], d: [1], e: [1] };
  let version = 0;
  const staged = createStagedChanges({
    write: async (writes) =>
      writes.map((asked) => {
        if (asked.version !== String(version))
          return {
            status: "conflict",
            current: structuredClone(row[asked.key]),
            version: String(version),
          };
        row[asked.key] = asked.value;
        version += 1;
        return { status: "saved", version: String(version) };
      }),
  });
  const added = staged.stage(
    Object.keys(row).map((key) => ({ ...change(planner, [1], [2]), key, version: "0" })),
  );
  await staged.keep(ids(added));
  expect(Object.values(row)).toEqual([[2], [2], [2], [2], [2]]);
  await staged.undo(ids(added));
  expect(Object.values(row)).toEqual([[1], [1], [1], [1], [1]]);
});

test("an undo that never got through can be tried again", async () => {
  let isBusy = true;
  const staged = createStagedChanges({
    write: async (writes) =>
      writes.map(({ expected }) =>
        isBusy ? { status: "conflict", current: expected, version: "9" } : { status: "saved" },
      ),
  });
  const [added] = staged.record([change(planner, "Apollo", "Atlas")]);
  expect(await staged.undo([added!.id])).toMatchObject([
    { status: "open", applied: true, problem: { status: "conflict", current: "Atlas" } },
  ]);
  isBusy = false;
  expect(await staged.undo([added!.id])).toMatchObject([{ status: "undone" }]);
});

const cell = (key: string, before: unknown, after: unknown): ProposedChange => ({
  target: "a",
  key,
  label: key,
  before,
  after,
  by: planner,
  version: "0",
});

test("grid rows keep their versions, and an edit to another column is no conflict", async () => {
  const rows = createMemoryRows({
    rows: [{ id: "a", due: "Mon", owner: "Ada", total: 1 }],
    getRowId: ({ id }) => id,
  });
  const staged = createStagedChanges({
    write: (writes) =>
      rows.commit(
        writes.map(({ target, key, value, version = "" }) => ({
          rowId: target,
          key,
          value,
          version,
        })),
      ),
  });
  const batch = ids(staged.stage([cell("due", "Mon", "Tue"), cell("owner", "Ada", "Grace")]));
  await rows.commit([{ rowId: "a", key: "total", value: 2, version: "0" }]);
  expect(await staged.keep(batch)).toMatchObject([{ status: "kept" }, { status: "kept" }]);
  await staged.undo([batch[0]!]);
  const { rows: saved } = await rows.query(
    { filters: [], sorts: [], offset: 0, limit: 1 },
    AbortSignal.timeout(1000),
  );
  expect(saved[0]!.data).toEqual({ id: "a", due: "Mon", owner: "Grace", total: 2 });
});

test("tells listeners once per batch which cells changed, and clear forgets settled changes", async () => {
  const { staged, edit, name } = setup();
  const listener = vi.fn();
  staged.subscribe(listener);
  staged.stage([
    change(planner, "Apollo", "Atlas"),
    { ...change(planner, 1, 2), key: "seats", label: "Seats" },
  ]);
  expect(listener.mock.calls).toEqual([
    [
      [
        { target: "project", key: "name" },
        { target: "project", key: "seats" },
      ],
    ],
  ]);
  edit(ada, "Artemis");
  staged.clear();
  expect(staged.changes()).toMatchObject([{ key: "seats", before: 1 }]);
  const later = edit(planner, "Orion");
  await staged.undo([later.id]);
  expect(name()).toBe("Artemis");
});
