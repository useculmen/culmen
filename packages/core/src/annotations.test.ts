import { describe, expect, test, vi } from "vitest";
import {
  createAnnotationDrafts,
  markedPassages,
  passageAt,
  placeAnnotations,
  placeByPassage,
  settleDrafts,
  type Annotation,
  type AnnotationDraft,
} from "./annotations.ts";

const note = (id: string, body: string, rest: Partial<Annotation> = {}): Annotation => ({
  id,
  author: "Maya",
  body,
  ...rest,
});

const isSameStart = (item: Annotation, about: { start?: number }) => item.start === about.start;

const sent = (body: string, seen: string[] = [], shown?: string): AnnotationDraft => ({
  key: 1,
  about: {},
  body,
  sent: { body: body.trim(), seen: new Set(seen), ...(shown === undefined ? {} : { shown }) },
});

const settle = (drafts: AnnotationDraft[], ...items: Annotation[]) =>
  settleDrafts(drafts, items, isSameStart);

describe("settleDrafts", () => {
  test("keeps a draft that was not sent, whatever arrives", () => {
    const drafts = [{ key: 1, about: {}, body: "Why?" }];
    expect(settle(drafts, note("a", "Why?")).drafts).toBe(drafts);
  });

  test("drops a sent draft once its comment is saved, and says where it landed", () => {
    const { drafts, landed } = settle([sent("Why? ")], note("a", "Why?"));
    expect(drafts).toEqual([]);
    expect([...landed]).toEqual([[1, "a"]]);
  });

  test("does not take an older or another comment for the sent one", () => {
    const drafts = [sent("Why?", ["old"])];
    const others = [note("old", "Why?"), note("b", "Why not?"), note("c", "Why?", { start: 3 })];
    expect(settle(drafts, ...others).drafts).toBe(drafts);
  });

  test("brings the draft back when its comment goes before it is saved", () => {
    const { drafts } = settle([sent("Why?")], note("a", "Why?", { saving: true }));
    expect(drafts[0]!.sent!.shown).toBe("a");
    expect(settle([...drafts]).drafts).toEqual([
      { key: 1, about: {}, body: "Why?", hasFailed: true },
    ]);
  });

  test("follows a comment that gets another id when it is saved", () => {
    expect(settle([sent("Why?", [], "temporary")], note("saved", "Why?")).drafts).toEqual([]);
  });

  test("keeps what was typed after the comment was sent", () => {
    const edited = { ...sent("Why?"), body: "Why? And when?" };
    expect(settle([edited], note("a", "Why?")).drafts).toEqual([
      { key: 1, about: {}, body: "Why? And when?" },
    ]);
  });

  test("gives two equal drafts a comment each", () => {
    const drafts = [sent("Yes"), { ...sent("Yes"), key: 2 }];
    expect(settle(drafts, note("a", "Yes")).drafts.map(({ key }) => key)).toEqual([2]);
    expect(settle(drafts, note("a", "Yes"), note("b", "Yes")).drafts).toEqual([]);
  });
});

test("finds the passage under a point, the last one where several overlap", () => {
  const passages = [
    { id: "a", boxes: [{ x: 0, y: 0, width: 50, height: 10 }] },
    { id: "b", boxes: [{ x: 40, y: 0, width: 20, height: 10 }] },
  ];
  expect(passageAt(passages, { x: 10, y: 5 })?.id).toBe("a");
  expect(passageAt(passages, { x: 45, y: 5 })?.id).toBe("b");
  expect(passageAt(passages, { x: 10, y: 15 })).toBeUndefined();
});

const line = (top: number, left = 100, right = 200) => ({ left, top, right, bottom: top + 20 });

describe("placeByPassage", () => {
  const view = { left: 0, top: 0, right: 300, bottom: 600 };
  const place = (first: number, last: number, rest: Partial<ReturnType<typeof line>> = {}) =>
    placeByPassage({
      first: line(first),
      last: { ...line(last), ...rest },
      view,
      width: 80,
      height: 32,
      gap: 48,
    });

  test("stands below the last line, clear of the handles", () => {
    expect(place(100, 200)).toEqual({ x: 110, y: 268 });
  });

  test("moves above the first line, then between the two, when there is no room below", () => {
    expect(place(300, 550)).toEqual({ x: 110, y: 220 });
    expect(place(10, 550)).toEqual({ x: 110, y: 470 });
    expect(place(-400, 900)).toEqual({ x: 110, y: 568 });
  });

  test("gives no place rather than one over a handle", () => {
    expect(
      placeByPassage({
        first: line(60),
        last: line(100),
        view: { ...view, bottom: 180 },
        width: 80,
        height: 32,
        gap: 48,
      }),
    ).toBeNull();
  });

  test("stays inside the view sideways", () => {
    expect(place(100, 200, { left: 0, right: 10 })!.x).toBe(0);
    expect(place(100, 200, { left: 290, right: 300 })!.x).toBe(220);
  });
});

describe("createAnnotationDrafts", () => {
  type About = { step?: string };
  const start = (items: Annotation[] = []) => {
    const drafts = createAnnotationDrafts<About>({
      items,
      isSameTarget: (target, about) => (target as About).step === about.step,
      draw: (change) => change(),
    });
    const listener = vi.fn();
    drafts.subscribe(listener);
    return { drafts, listener };
  };
  const bodies = ({ all }: ReturnType<typeof start>["drafts"]) =>
    all().map(({ about, body }) => [about.step, body]);

  test("opens one draft for each target, and moves an empty one", () => {
    const { drafts } = start();
    drafts.open({ step: "a" }, null);
    drafts.open({ step: "b" }, null);
    expect(bodies(drafts)).toEqual([["b", ""]]);
    drafts.write(1, "Slower");
    drafts.open({ step: "b" }, null);
    drafts.open({ step: "a" }, null);
    expect(bodies(drafts)).toEqual([
      ["b", "Slower"],
      ["a", ""],
    ]);
  });

  test("keeps the same places while a person writes", () => {
    const { drafts, listener } = start();
    drafts.open({ step: "a" }, null);
    const places = drafts.places();
    expect(places).toEqual([{ key: 1, about: { step: "a" }, isOpen: true }]);
    drafts.write(1, "S");
    drafts.write(1, "Sl");
    expect(drafts.places()).toBe(places);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  test("says nothing when new items change no draft", () => {
    const { drafts, listener } = start();
    drafts.open({}, null);
    listener.mockClear();
    drafts.settle([note("a", "Other")]);
    expect(listener).not.toHaveBeenCalled();
  });

  test("keeps a refused comment, sends one that is waiting only once, and lands it", () => {
    const { drafts } = start([note("old", "Why?")]);
    drafts.open({}, null);
    drafts.send(1, () => true);
    expect(drafts.get(1)!.sent).toBeUndefined();
    drafts.write(1, " Why? ");
    drafts.send(1, () => false);
    expect(drafts.get(1)).toMatchObject({ body: " Why? ", about: {} });
    expect(drafts.get(1)!.sent).toBeUndefined();
    const add = vi.fn(() => true);
    drafts.send(1, add);
    drafts.send(1, add);
    expect(add).toHaveBeenCalledExactlyOnceWith({ body: "Why?" });
    drafts.settle([note("old", "Why?")]);
    expect(drafts.all()).toHaveLength(1);
    drafts.settle([note("old", "Why?"), note("new", "Why?")]);
    expect(drafts.all()).toEqual([]);
    expect(drafts.landedAs(1)).toBe("new");
  });

  test("lands a comment that arrives while the app is adding it", () => {
    const { drafts } = start();
    drafts.open({}, null);
    drafts.write(1, "Why?");
    drafts.send(1, () => {
      drafts.settle([note("new", "Why?")]);
      return true;
    });
    expect(drafts.all()).toEqual([]);
  });

  test("forgets a discarded draft", () => {
    const { drafts } = start();
    drafts.open({}, null);
    drafts.discard(1);
    expect(drafts.places()).toEqual([]);
  });
});

test("calls a comment outdated when its words are gone, and marks the others", () => {
  const items = [
    note("a", "Which?", { start: 0, end: 3, quote: "two" }),
    note("b", "Gone", { start: 0, end: 3, quote: "six" }),
    note("c", "Done", { start: 0, end: 3, resolved: true }),
  ];
  expect(placeAnnotations(items, undefined).items).toBe(items);
  const placed = placeAnnotations(items, "one two");
  expect(placed.items.map(({ outdated }) => outdated)).toEqual([undefined, true, undefined]);
  expect(placed.items[0]).toBe(items[0]);
  const marked = (current: string | null) =>
    markedPassages("one two", items, placed.found, current, [{ about: { start: 0, end: 7 } }]).map(
      ({ id, passage }) => [id, passage.start, passage.end],
    );
  expect(marked(null)).toEqual([
    ["a", 4, 7],
    [undefined, 0, 7],
  ]);
  expect(marked("c").map(([id]) => id)).toEqual(["a", "c", undefined]);
});
