import { expect, test } from "vitest";
import { createOffers } from "../bridge/offers.ts";
import { createStagedChanges, type WriteResult } from "../operate/index.ts";
import type { WhiteboardContent, WhiteboardItem } from "./contract.ts";
import { agentsOnBoard, offerWhiteboard } from "./offers.ts";
import { areasTouch, freeArea } from "./place.ts";

const start: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    {
      id: "plan",
      kind: "frame",
      order: "a0",
      x: 0,
      y: 0,
      width: 480,
      height: 320,
      text: "Plan",
    },
    {
      id: "ship",
      kind: "note",
      order: "a0",
      parent: "plan",
      x: 24,
      y: 24,
      width: 192,
      height: 192,
      text: "Ship",
      color: "yellow",
    },
    {
      id: "ready",
      kind: "shape",
      form: "diamond",
      order: "a1",
      x: 600,
      y: 0,
      width: 160,
      height: 160,
    },
    {
      id: "line",
      kind: "connector",
      order: "a2",
      from: { object: "ship", x: 120, y: 120 },
      to: { object: "ready", x: 680, y: 80 },
    },
  ],
};

const setUp = (canWrite: (board: WhiteboardContent<WhiteboardItem>) => boolean = () => true) => {
  let board = start;
  const offers = createOffers({
    onWrite: () => {},
    onChange: (change) => void staged.record([change]),
  });
  const staged = createStagedChanges({
    text: offers.text,
    write: async (writes) => {
      const results: WriteResult[] = [];
      for (const write of writes) results.push((await offers.restore(write))!);
      return results;
    },
  });
  offers.offer(
    offerWhiteboard({
      read: () => board,
      write: (next) => {
        if (canWrite(next)) board = next;
      },
    }),
  );
  const tools = offers.tools(
    { kind: "agent", id: "planner" },
    () => Promise.resolve(),
    new AbortController().signal,
  );
  const run = (name: string, input: Record<string, unknown>) =>
    tools.find((tool) => tool.name === name)!.run(input);
  const find = (id: string) => board.objects.find((object) => object.id === id);
  return {
    run,
    staged,
    find,
    board: () => board,
    set: (next: typeof board) => {
      board = next;
    },
  };
};

const addedIds = (result: unknown) =>
  (result as { result: { added: { id: string }[] } }).result.added.map(({ id }) => id);

test("reads the board in reading order, all of it or one frame", async () => {
  const { run } = setUp();
  expect(await run("readBoard", { limit: 2 })).toMatchObject({
    result: {
      total: 4,
      objects: [
        { id: "plan", kind: "frame", text: "Plan", x: 0, y: 0, width: 480, height: 320 },
        { id: "ship", kind: "note", text: "Ship", color: "yellow", frame: "plan" },
      ],
    },
  });
  const { result } = await run("readBoard", { offset: 2, limit: 10 });
  expect(result).toMatchObject({
    objects: expect.arrayContaining([
      { id: "line", kind: "connector", from: "ship", to: "ready" },
      expect.objectContaining({ id: "ready", kind: "diamond" }),
    ]),
  });
  expect(await run("readBoard", { frame: "plan", limit: 10 })).toMatchObject({
    result: { total: 1, objects: [{ id: "ship" }] },
  });
});

test("adds a frame with notes and a connector in one call, where there is room", async () => {
  const { run, find, board } = setUp();
  const made = await run("addObjects", {
    objects: [
      { kind: "frame", name: "risks", text: "Risks" },
      { kind: "note", name: "late", text: "We are late", color: "pink", frame: "risks" },
      ...Array.from({ length: 4 }, (_, index) => ({
        kind: "note",
        text: `Risk ${index}`,
        frame: "risks",
      })),
      { kind: "connector", from: "late", to: "ready", text: "blocks" },
    ],
  });
  expect(made.ok).toBe(true);
  const [risks, late, , , , last, line] = addedIds(made).map(find);
  expect(late).toMatchObject({ parent: risks!.id, color: "pink", text: "We are late" });
  expect(line).toMatchObject({ from: { object: late!.id }, to: { object: "ready" } });
  const frame = risks as Extract<WhiteboardItem, { kind: "frame" }>;
  const lowest = last as typeof frame;
  expect(frame.height).toBeGreaterThan(320);
  expect(lowest.y + lowest.height).toBeLessThan(frame.y + frame.height);
  const boxes = board().objects.filter((item) => item.kind === "note");
  for (const one of boxes)
    for (const other of boxes) if (one !== other) expect(areasTouch(one, other)).toBe(false);
});

test("a frame that is on the board grows for what comes into it", async () => {
  const { run, find } = setUp();
  await run("addObjects", {
    objects: Array.from({ length: 3 }, () => ({ kind: "note", frame: "plan" })),
  });
  expect(find("plan")).toMatchObject({ height: 24 + 192 + 32 + 192 + 24 });
});

test("a place inside a frame puts the object into it", async () => {
  const { run, find } = setUp();
  const [id] = addedIds(
    await run("addObjects", { objects: [{ kind: "ellipse", x: 280, y: 100 }] }),
  );
  expect(find(id!)).toMatchObject({ kind: "shape", form: "ellipse", parent: "plan", x: 280 });
});

test("changes only what the agent names, and a frame takes its objects along", async () => {
  const { run, find } = setUp();
  await run("changeObjects", {
    objects: [
      { id: "plan", x: 100, y: 50 },
      { id: "ready", color: "green", text: "Go?" },
    ],
  });
  expect(find("plan")).toMatchObject({ x: 100, y: 50, text: "Plan" });
  expect(find("ship")).toMatchObject({ x: 124, y: 74 });
  expect(find("ready")).toMatchObject({ color: "green", text: "Go?", x: 600, form: "diamond" });
  await run("changeObjects", { objects: [{ id: "ship", frame: "" }] });
  expect(find("ship")).not.toHaveProperty("parent");
});

test("a person keeps or undoes each object, and undoing all brings the board back", async () => {
  const { run, staged, board, find } = setUp();
  await run("changeObjects", { objects: [{ id: "ready", color: "green" }] });
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "note", text: "New" }] }));
  await run("removeObjects", { ids: ["plan"] });
  expect(find("ship")).toBeUndefined();
  const [agent, ...others] = agentsOnBoard(staged);
  expect(others).toEqual([]);
  expect(agent!.selection!.toSorted()).toEqual([id, "line", "plan", "ready", "ship"].toSorted());
  const change = staged.changes().find(({ key }) => key.endsWith("color.ready"))!;
  expect(change.label).toBe("Color of Diamond, empty");
  expect(staged.text(change.before, change)).toBe("Default color");
  expect(staged.text(change.after, change)).toBe("Green");
  const added = staged.changes().find(({ key }) => key.endsWith(id!))!;
  expect(staged.text(added.after, added)).toBe("On the board");
  expect(staged.text(added.before, added)).toBe("Not on the board");
  await staged.keep([change.id]);
  await staged.undo(staged.changes().flatMap((each) => (each.status === "open" ? [each.id] : [])));
  expect(agentsOnBoard(staged)).toEqual([]);
  expect(board().objects.toSorted((a, b) => (a.id < b.id ? -1 : 1))).toEqual(
    start.objects
      .map((object) => (object.id === "ready" ? { ...object, color: "green" } : object))
      .toSorted((a, b) => (a.id < b.id ? -1 : 1)),
  );
});

test("a frame that moves is one change, and undoing it brings its objects back", async () => {
  const { run, staged, board } = setUp();
  await run("changeObjects", { objects: [{ id: "plan", x: 100, y: 50 }] });
  expect(staged.changes().map(({ label }) => label)).toEqual(["Place of Frame: Plan"]);
  await staged.undo(staged.changes().map(({ id }) => id));
  expect(board()).toEqual(start);
});

test("an object that the agent added and then changed can be undone in one press", async () => {
  const { run, staged, board } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "note", text: "New" }] }));
  await run("changeObjects", { objects: [{ id, color: "blue", x: 40 }] });
  const added = staged.changes().find(({ key }) => key.includes(".object."))!;
  await staged.undo([added.id]);
  expect(board()).toEqual(start);
});

test("undoing one field keeps what a person changed since in another", async () => {
  const { run, staged, find, board, set } = setUp();
  await run("changeObjects", { objects: [{ id: "ready", color: "green" }] });
  set({
    ...board(),
    objects: board().objects.map((object) =>
      object.id === "ready" ? { ...object, text: "Mine" } : object,
    ) as WhiteboardItem[],
  });
  await staged.undo(staged.changes().map(({ id }) => id));
  expect(find("ready")).toMatchObject({ text: "Mine" });
  expect(find("ready")).not.toHaveProperty("color");
});

const byId = (one: WhiteboardItem, other: WhiteboardItem) => (one.id < other.id ? -1 : 1);

const openIds = (staged: ReturnType<typeof setUp>["staged"], part = "") =>
  staged
    .changes()
    .flatMap(({ id, key, status }) => (status === "open" && key.includes(part) ? [id] : []));

test("a place is the one that the agent gives, also when the frame moves in the same call", async () => {
  const { run, find } = setUp();
  await run("changeObjects", {
    objects: [
      { id: "ship", x: 200 },
      { id: "plan", x: 100 },
      { id: "ready", x: 420, frame: "plan" },
    ],
  });
  expect(find("ship")).toMatchObject({ x: 200, y: 24 });
  expect(find("ready")).toMatchObject({ x: 420, y: 0, parent: "plan" });
});

test("a place can be undone after the frame has moved, in any order", async () => {
  const { run, staged, find, board } = setUp();
  await run("changeObjects", { objects: [{ id: "ship", x: 200 }] });
  await run("changeObjects", { objects: [{ id: "plan", x: 100 }] });
  await staged.undo(openIds(staged, ".place.ship"));
  expect(find("ship")).toMatchObject({ x: 124 });
  await staged.undo(openIds(staged));
  expect(board()).toEqual(start);
});

test("undoing a place takes an object out of its frame, below what it was below", async () => {
  const { run, staged, board, find } = setUp();
  await run("changeObjects", { objects: [{ id: "ready", frame: "plan" }] });
  expect(find("ready")).toMatchObject({ parent: "plan", x: 248, y: 24 });
  expect(staged.changes().map(({ label }) => label)).toEqual(["Place of Diamond, empty"]);
  const [change] = staged.changes();
  expect(staged.text(change!.after, change!)).toBe("248, 24 in Frame: Plan");
  await staged.undo(openIds(staged));
  expect(board()).toEqual(start);
});

test("undoing an added note keeps what a person wrote in it", async () => {
  const { run, staged, find, board, set } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "note", text: "New" }] }));
  set({
    ...board(),
    objects: board().objects.map((object) =>
      object.id === id ? { ...object, text: "Mine" } : object,
    ) as WhiteboardItem[],
  });
  await run("changeObjects", { objects: [{ id, color: "blue" }] });
  await staged.undo(openIds(staged));
  expect(find(id!)).toMatchObject({ text: "Mine" });
});

test("undoing an added note keeps a person's words that the agent wrote over", async () => {
  const { run, staged, find, board, set } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "note", text: "New" }] }));
  set({
    ...board(),
    objects: board().objects.map((object) =>
      object.id === id ? { ...object, text: "Mine" } : object,
    ) as WhiteboardItem[],
  });
  await run("changeObjects", { objects: [{ id, text: "Better" }] });
  await staged.undo(openIds(staged));
  expect(find(id!)).toMatchObject({ text: "Mine" });
});

test("undoing a new frame first still lets what went into it go back", async () => {
  const { run, staged, board } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "frame" }] }));
  await run("changeObjects", { objects: [{ id: "ready", frame: id }] });
  await staged.undo(openIds(staged, ".object."));
  await staged.undo(openIds(staged, ".place."));
  expect(board()).toEqual(start);
});

test("undoing from the top of the list down brings back what went into a moved new frame", async () => {
  const { run, staged, board } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "frame" }] }));
  await run("changeObjects", { objects: [{ id, x: 347 }] });
  await run("changeObjects", { objects: [{ id: "ready", frame: id }] });
  for (const change of openIds(staged)) await staged.undo([change]);
  expect(board()).toEqual(start);
});

test("what was in a frame that is gone moves along with the frame around it", async () => {
  const { run, staged, board } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "frame", frame: "plan" }] }));
  await run("changeObjects", { objects: [{ id: "ship", frame: id }] });
  await run("changeObjects", { objects: [{ id: "plan", x: 300 }] });
  await staged.undo(openIds(staged, ".object."));
  await staged.undo(openIds(staged, ".place.plan"));
  await staged.undo(openIds(staged, ".place.ship"));
  await staged.undo(openIds(staged));
  expect(board()).toEqual(start);
});

test("two removed frames never end up in each other", async () => {
  const { run, staged, board, set } = setUp();
  const [plan] = start.objects as [WhiteboardItem];
  const frames = {
    version: 1,
    objects: [
      { ...plan, id: "b" },
      { ...plan, id: "a", parent: "b" },
    ] as WhiteboardItem[],
  } as const;
  set(frames);
  await run("changeObjects", { objects: [{ id: "a", frame: "" }] });
  await run("changeObjects", { objects: [{ id: "b", frame: "a" }] });
  await run("removeObjects", { ids: ["a"] });
  await staged.undo(openIds(staged, ".place.a"));
  expect(staged.changes().find(({ key }) => key.endsWith(".place.a"))!.problem).toMatchObject({
    message: "A frame cannot go into itself.",
  });
  await staged.undo(openIds(staged, ".object."));
  await staged.undo(openIds(staged, ".place.b"));
  await staged.undo(openIds(staged));
  expect(board().objects.toSorted(byId)).toEqual(frames.objects.toSorted(byId));
});

test("a removed object comes back where it was in its frame, with what was undone meanwhile", async () => {
  const { run, staged, board, find } = setUp();
  await run("changeObjects", { objects: [{ id: "ship", x: 200, color: "blue" }] });
  await run("removeObjects", { ids: ["ship"] });
  await run("changeObjects", { objects: [{ id: "plan", x: 300 }] });
  await staged.undo([...openIds(staged, ".place.ship"), ...openIds(staged, ".color.ship")]);
  await staged.undo(openIds(staged, ".object.ship"));
  expect(find("ship")).toMatchObject({ x: 324, y: 24, color: "yellow" });
  await staged.undo(openIds(staged));
  expect(board().objects.toSorted(byId)).toEqual(start.objects.toSorted(byId));
});

test("a board with two frames in each other does not hold the page", async () => {
  const { run, board, set } = setUp();
  const [plan] = start.objects as [WhiteboardItem];
  set({
    ...board(),
    objects: [
      { ...plan, id: "a", parent: "b" },
      { ...plan, id: "b", parent: "a" },
    ] as WhiteboardItem[],
  });
  const made = await run("addObjects", { objects: [{ kind: "note", height: 400, frame: "a" }] });
  expect(made.ok).toBe(true);
});

test("undoing all after the agent removed its own note leaves the board as it was", async () => {
  const { run, staged, board } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "note", text: "New" }] }));
  await run("changeObjects", { objects: [{ id, color: "blue" }] });
  await run("removeObjects", { ids: [id] });
  await staged.undo(openIds(staged));
  expect(board()).toEqual(start);
});

test("undoing an added frame keeps what a person put in it and joined to it", async () => {
  const { run, staged, find, board, set } = setUp();
  const [id] = addedIds(await run("addObjects", { objects: [{ kind: "frame" }] }));
  set({
    ...board(),
    objects: board().objects.map((object) => {
      if (object.id === "ready") return { ...object, parent: id };
      if (object.kind !== "connector") return object;
      return { ...object, to: { object: id, x: 0, y: 0 } };
    }) as WhiteboardItem[],
  });
  await staged.undo(openIds(staged));
  expect(find("ready")).toMatchObject({ x: 600, y: 0 });
  expect(JSON.stringify(await run("readBoard", { limit: 9 }))).not.toContain(`"frame":"${id}"`);
  expect(find("line")).toMatchObject({ to: { x: expect.any(Number) } });
  expect((find("line") as { to: object }).to).not.toHaveProperty("object");
});

test("undoing one place never puts two frames in each other", async () => {
  const { run, staged, find } = setUp();
  const [inner] = addedIds(
    await run("addObjects", { objects: [{ kind: "frame", frame: "plan" }] }),
  );
  await staged.keep(openIds(staged));
  await run("changeObjects", { objects: [{ id: inner, frame: "" }] });
  await run("changeObjects", { objects: [{ id: "plan", frame: inner }] });
  await staged.undo(openIds(staged, `.place.${inner}`));
  expect(find(inner!)).not.toHaveProperty("parent");
  expect(find("plan")).toMatchObject({ parent: inner });
});

test("undoing an added note can be tried again when the app refused it", async () => {
  let isFrozen = false;
  const { run, staged, board } = setUp(() => !isFrozen);
  await run("addObjects", { objects: [{ kind: "note" }] });
  isFrozen = true;
  await staged.undo(openIds(staged));
  expect(openIds(staged)).toHaveLength(1);
  isFrozen = false;
  await staged.undo(openIds(staged));
  expect(board()).toEqual(start);
});

test("objects added at the same time do not cover each other", async () => {
  const { run, find } = setUp();
  const add = () => run("addObjects", { objects: [{ kind: "note" }] });
  const [one, other] = (await Promise.all([add(), add()])).map(
    (made) => find(addedIds(made)[0]!) as Extract<WhiteboardItem, { kind: "note" }>,
  );
  expect(areasTouch(one!, other!)).toBe(false);
});

test("a frame grows for a frame in it that grows", async () => {
  const { run, find } = setUp();
  const [outer, inner] = addedIds(
    await run("addObjects", {
      objects: [
        { kind: "frame", name: "outer" },
        { kind: "frame", name: "inner", frame: "outer" },
        ...Array.from({ length: 8 }, () => ({ kind: "note", frame: "inner" })),
      ],
    }),
  ).map((id) => find(id) as Extract<WhiteboardItem, { kind: "frame" }>);
  expect(inner!.y + inner!.height).toBeLessThan(outer!.y + outer!.height);
});

test("finds room beside a very large object at once", () => {
  const large = { x: 0, y: 0, width: 9_000_000, height: 9_000_000 };
  const area = freeArea({ width: 192, height: 192 }, large, [large]);
  expect(area).toMatchObject({ x: 0, y: 9_000_032 });
});

test("an image keeps its shape, and a text grows for longer text", async () => {
  const { run, find, board, set } = setUp();
  set({
    ...board(),
    objects: [
      ...board().objects,
      {
        id: "photo",
        kind: "image",
        src: "a.png",
        order: "a3",
        x: 0,
        y: 900,
        width: 400,
        height: 200,
      },
      { id: "title", kind: "text", order: "a4", x: 0, y: 600, width: 192, height: 32, text: "Go" },
    ],
  });
  await run("changeObjects", {
    objects: [
      { id: "photo", width: 100 },
      { id: "title", text: "A title that is much longer than before" },
    ],
  });
  expect(find("photo")).toMatchObject({ width: 100, height: 50 });
  expect((find("title") as { width: number }).width).toBeGreaterThan(192);
  await run("changeObjects", { objects: [{ id: "photo", height: 100 }] });
  expect(find("photo")).toMatchObject({ width: 200, height: 100 });
});

test("a frame grows for an object that moves into it", async () => {
  const { run, find } = setUp();
  await run("changeObjects", { objects: [{ id: "ready", height: 400, frame: "plan" }] });
  expect(find("plan")).toMatchObject({ height: 24 + 400 + 24 });
});

test("only agents whose changes wait are on the board", () => {
  const staged = createStagedChanges({ write: async () => [] });
  const change = { target: "app", label: "Color", before: "blue", after: "pink" };
  staged.stage([
    { ...change, key: "whiteboard.color.ready", by: { kind: "person", id: "mira" } },
    { ...change, key: "whiteboard.color.ship", by: { kind: "agent", id: "planner" } },
  ]);
  expect(agentsOnBoard(staged)).toEqual([{ id: "planner", name: "planner", selection: ["ship"] }]);
});

test("reads no more than it may, and says when a frame is not one", async () => {
  const { run, board, set } = setUp();
  const [, ship] = start.objects;
  set({
    ...board(),
    objects: [
      ...board().objects,
      ...Array.from({ length: 300 }, (_, index) => ({ ...ship!, id: `note-${index}` })),
    ],
  });
  const { result } = await run("readBoard", { limit: 1000 });
  expect((result as { objects: object[] }).objects).toHaveLength(200);
  expect(await run("readBoard", { limit: -1 })).toMatchObject({ result: { objects: [] } });
  expect(await run("readBoard", { limit: 5, frame: "gone" })).toMatchObject({
    ok: false,
    error: "gone is not a frame.",
  });
});

test.each([
  ["addObjects", [{ kind: "note", x: 1 }], "Give x and y together."],
  ["addObjects", [{ kind: "note", width: 0 }], "A size must be more than 0."],
  ["addObjects", [{ kind: "note", x: 1e300, y: 0 }], "That is too far away or too large."],
  ["addObjects", [{ kind: "connector", from: "ship" }], "A connector needs from and to."],
  [
    "addObjects",
    [{ kind: "connector", from: "ship", to: "line" }],
    "A connector joins two objects that are not connectors.",
  ],
  ["addObjects", [{ kind: "note", frame: "ready" }], "ready is not a frame."],
  ["addObjects", [{ kind: "note", frame: "gone" }], "There is no object gone."],
  ["addObjects", [{ kind: "note", name: "ship" }], "The name ship is taken."],
  ["addObjects", [{ kind: "frame", color: "blue" }], "A frame has no color."],
  [
    "addObjects",
    [
      { kind: "frame", name: "a", frame: "b" },
      { kind: "frame", name: "b", frame: "a" },
    ],
    "A frame cannot go into itself.",
  ],
  ["changeObjects", [{ id: "gone", text: "a" }], "There is no object gone."],
  ["changeObjects", [{ id: "plan", color: "blue" }], "plan has no color."],
  ["changeObjects", [{ id: "plan", frame: "plan" }], "A frame cannot go into itself."],
  [
    "changeObjects",
    [{ id: "line", x: 3 }],
    "line is a connector, so it follows the objects it joins.",
  ],
])("%s with %j changes nothing and says why", async (name, objects, error) => {
  const { run, board } = setUp();
  expect(await run(name, { objects })).toEqual({ ok: false, error });
  expect(board()).toBe(start);
});

test("says when the app refuses a change", async () => {
  const { run } = setUp(() => false);
  expect(await run("removeObjects", { ids: ["line"] })).toMatchObject({
    ok: false,
    error: "The app refused this change: Connector from Ship to Diamond.",
  });
});
