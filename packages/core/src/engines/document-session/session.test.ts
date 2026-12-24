import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { documentEditorMessages } from "../../messages/document-editor.ts";
import { translateGroup } from "../../translate.ts";
import type {
  DocumentChange,
  DocumentEditorHandle,
  DocumentEditorOptions,
  DocumentState,
} from "../document/contract.ts";
import * as engine from "../document/index.ts";
import {
  createDocumentSession,
  createImageUpload,
  documentInserts,
  type DocumentSessionOptions,
} from "./index.ts";

vi.mock("../document/index.ts", () => ({ createDocumentEditor: vi.fn() }));

const t = translateGroup(documentEditorMessages);

const change = (id: string): DocumentChange => ({
  id,
  before: id,
  after: `${id}!`,
  by: { kind: "agent", id: "planner" },
});

const textWith = (placed: readonly string[]) =>
  ({ placed: [...placed] }) as unknown as DocumentState;

const field = {} as HTMLElement;

let given: DocumentEditorOptions;

const handle = {
  setContent: vi.fn(),
  setReadOnly: vi.fn(),
  setChanges: vi.fn(),
  run: vi.fn<DocumentEditorHandle["run"]>(() => true),
  showChange: vi.fn(),
  focus: vi.fn(),
  destroy: vi.fn(),
  restore: vi.fn(),
  keep: vi.fn((ids, _event, accept) => {
    accept(ids, {});
    return true;
  }),
} satisfies Partial<DocumentEditorHandle>;

beforeEach(() => {
  vi.stubGlobal("document", { activeElement: null });
  vi.mocked(engine.createDocumentEditor).mockImplementation((options) => {
    given = options;
    return handle as unknown as DocumentEditorHandle;
  });
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const start = async (options: DocumentSessionOptions) => {
  const session = createDocumentSession({ options: () => options, t });
  session.load();
  await vi.waitFor(() => expect(session.read().isLoaded).toBe(true));
  return session;
};

test("runs commands given before the editor shows, in order", async () => {
  const session = createDocumentSession({ options: () => ({}), t });
  session.run({ type: "rule" }, undefined);
  session.run({ type: "table" }, undefined);
  await vi.waitFor(() => expect(session.read().isLoaded).toBe(true));
  expect(handle.run).not.toHaveBeenCalled();
  session.mount(field);
  expect(handle.run.mock.calls.map(([command]) => command)).toEqual([
    { type: "rule" },
    { type: "table" },
  ]);
});

test("shows the same editor again after it was hidden", async () => {
  const session = await start({ value: "a" });
  session.mount(field)();
  session.applyLink("https://example.com", {} as Event);
  expect(handle.run).not.toHaveBeenCalled();
  session.mount(field);
  expect(engine.createDocumentEditor).toHaveBeenCalledTimes(1);
  expect(handle.destroy).toHaveBeenCalledTimes(1);
  expect(handle.restore).toHaveBeenCalledTimes(1);
});

test("orders changes by their place, and goes to the next one after a keep", async () => {
  const changes = [change("last"), change("lost"), change("first")];
  const onKeep = vi.fn();
  const session = await start({ changes, onKeep });
  session.mount(field);
  given.onState(textWith(["first", "last"]));
  session.step(1);
  expect(session.read().review).toMatchObject({
    change: { id: "lost" },
    index: 2,
    isPlaced: false,
  });
  session.step(1);
  session.arrive("first");
  expect(handle.showChange).toHaveBeenLastCalledWith("first");
  session.keep(false, {} as Event);
  expect(onKeep).toHaveBeenCalledWith(["first"], expect.anything());
  session.follow({ changes: [change("last"), change("lost")] });
  expect(session.read().review).toMatchObject({ change: { id: "last" }, index: 0, total: 2 });
});

test("tells its listeners nothing when equal changes and an equal state come again", async () => {
  const session = await start({ changes: [change("a")] });
  session.mount(field);
  given.onState(textWith(["a"]));
  const heard = vi.fn();
  session.subscribe(heard);
  given.onState(textWith(["a"]));
  session.follow({ changes: [change("a")] });
  expect(heard).not.toHaveBeenCalled();
});

test("offers only an image inside a table", () => {
  expect(documentInserts(true, t).map(({ value }) => value)).toEqual(["image"]);
  expect(documentInserts(false, t)).toHaveLength(12);
});

test("drops an upload that was left, and says when one failed", async () => {
  const upload = createImageUpload();
  const file = new File([], "a.png");
  const { promise, resolve } = Promise.withResolvers<string>();
  const sent = upload.send(file, () => promise);
  upload.leave();
  resolve("/a.png");
  expect(await sent).toBeUndefined();
  expect(await upload.send(file, () => Promise.reject(new Error("offline")))).toEqual({
    src: null,
  });
});
