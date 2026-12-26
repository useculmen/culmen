import { afterEach, expect, expectTypeOf, test, vi } from "vitest";
import {
  createFormSession,
  defineFields,
  type FormSessionOptions,
  type FormTranslate,
  type SaveResult,
} from "./index.ts";

const fields = defineFields([
  { name: "name", label: "Name", type: "text", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "news", label: "News", type: "boolean" },
  { name: "size", label: "Size", type: "choice", options: ["s", "m", "l"] },
  { name: "seats", label: "Seats", type: "number" },
]);

type Fields = typeof fields;
type Options = FormSessionOptions<Fields>;

const start = { name: "Ada", email: "ada@example.com" };

const open = (given: Partial<Options> = {}) => {
  const onSave = vi.fn<Options["onSave"]>();
  let options: Options = { fields, defaultValues: start, onSave, ...given };
  const session = createFormSession<Fields>(() => options);
  return {
    session,
    onSave,
    follow: (next: Partial<Options>) => {
      options = { ...options, ...next };
      session.follow(options);
    },
  };
};

const settled = () => new Promise<void>((resolve) => setTimeout(resolve));

const savesLater = () => {
  const saves: {
    values: unknown;
    changed: readonly string[];
    signal: AbortSignal;
    done: (result?: SaveResult<Fields>) => Promise<void>;
    fail: (cause: unknown) => Promise<void>;
  }[] = [];
  const onSave: Options["onSave"] = (values, { changed, signal }) => {
    const { promise, resolve, reject } = Promise.withResolvers<SaveResult<Fields> | void>();
    saves.push({
      values,
      changed,
      signal,
      done: (result) => (resolve(result), settled()),
      fail: (cause) => (reject(cause), settled()),
    });
    return promise;
  };
  return { saves, onSave };
};

const errors = ({ session }: ReturnType<typeof open>) =>
  Object.fromEntries(
    session.read().fields.flatMap(({ key, error }) => (error === undefined ? [] : [[key, error]])),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

test("one keystroke changes one field and tells who listens once", () => {
  const { session } = open();
  const heard = vi.fn();
  session.subscribe(heard);
  const before = session.read();
  const email = session.field("email");
  session.type("name", "Ada L");
  const after = session.read();
  expect(heard).toHaveBeenCalledTimes(1);
  expect(session.field("email")).toBe(email);
  expect(after.fields.filter((field, index) => field !== before.fields[index])).toEqual([
    expect.objectContaining({ key: "name", text: "Ada L" }),
  ]);
  expect(after.steps).toBe(before.steps);
  expect(after.problems).toBe(before.problems);
});

test("stays quiet when equal options come again", () => {
  const { session, follow } = open({ errors: [{ field: "name", message: "Taken" }] });
  const before = session.read();
  const heard = vi.fn();
  session.subscribe(heard);
  follow({
    fields: structuredClone(fields),
    defaultValues: { ...start },
    errors: [{ field: "name", message: "Taken" }],
  });
  expect(heard).not.toHaveBeenCalled();
  expect(session.read()).toBe(before);
});

test("is changed only while a value differs from the saved one", () => {
  const onDirtyChange = vi.fn();
  const { session } = open({ onDirtyChange });
  session.type("name", "Bo");
  session.type("name", "Ada");
  session.type("email", "ada@example.com ");
  expect(session.read()).toMatchObject({ isDirty: false, changed: [] });
  expect(onDirtyChange.mock.calls).toEqual([[true], [false]]);
});

test("gives the app typed values and the names that changed, and is then unchanged", () => {
  const { session, onSave } = open();
  session.type("email", " ada@b.co ");
  session.type("seats", "4");
  session.change("size", "m");
  session.submit();
  expect(onSave).toHaveBeenCalledWith(
    { name: "Ada", email: "ada@b.co", news: false, size: "m", seats: 4 },
    { changed: ["email", "size", "seats"], signal: expect.any(AbortSignal) },
  );
  expect(session.read()).toMatchObject({ isDirty: false, status: "done" });
  session.type("name", "Bo");
  expect(session.read().status).toBe("idle");
});

test("leaves an emptied field out of the values and names it as changed", () => {
  const { session, onSave } = open();
  session.type("email", "  ");
  session.submit();
  expect(onSave.mock.calls[0]![0]).not.toHaveProperty("email");
  expect(onSave.mock.calls[0]![1].changed).toEqual(["email"]);
});

test("takes empty start values as no answer", () => {
  const { session } = open({ defaultValues: { name: "", size: "", email: null } });
  expect(session.read()).toMatchObject({ isDirty: false, values: { news: false } });
  expect(session.field("size")!.value).toBeNull();
  expect(session.field("email")!.value).toBe("");
});

test("shows problems on submit, counts each failed try, and clears a problem once it is fixed", () => {
  const form = open();
  const { session, onSave } = form;
  session.type("name", "");
  session.type("email", "ada");
  expect(errors(form)).toEqual({});
  session.submit();
  expect(session.read().problems).toEqual([
    { field: "name", message: "Enter an answer" },
    { field: "email", message: "Enter an email address, like name@example.com" },
  ]);
  session.submit();
  expect(session.read().attempt).toBe(2);
  session.type("email", "ada@");
  expect(errors(form)).toHaveProperty("email");
  session.type("email", "ada@b.co");
  expect(Object.keys(errors(form))).toEqual(["name"]);
  session.type("email", "ada");
  expect(Object.keys(errors(form))).toEqual(["name"]);
  expect(onSave).not.toHaveBeenCalled();
});

test("keeps a number the browser cannot read out of a save", () => {
  const form = open();
  const { session, onSave } = form;
  session.type("seats", "", true);
  expect(session.read().isDirty).toBe(true);
  session.submit();
  expect(errors(form)).toEqual({ seats: "Enter a number" });
  expect(onSave).not.toHaveBeenCalled();
  session.type("seats", "12");
  session.submit();
  expect(onSave.mock.calls[0]![0].seats).toBe(12);
});

test("keeps typed text as it is, and drops it when another value comes", () => {
  const { session } = open();
  session.type("seats", "1.0");
  expect(session.field("seats")).toMatchObject({ text: "1.0", value: 1 });
  session.change("seats", 2);
  expect(session.field("seats")).toMatchObject({ text: "2", value: 2 });
});

test("runs the app's check only on valid values, and again when either field changes", () => {
  const check = vi.fn<NonNullable<Options["check"]>>(({ name, email }) =>
    email?.startsWith(name) ? undefined : { email: "The email starts with the name." },
  );
  const form = open({ check });
  const { session, onSave } = form;
  session.type("name", "");
  session.submit();
  expect(check).not.toHaveBeenCalled();
  session.type("name", "Bo");
  session.submit();
  expect(errors(form)).toEqual({ email: "The email starts with the name." });
  session.type("name", "Bob");
  expect(errors(form)).toHaveProperty("email");
  session.type("name", "ada");
  expect(errors(form)).toEqual({});
  session.submit();
  expect(onSave).toHaveBeenCalledTimes(1);
});

test("shows a problem when the person leaves the field, when asked to", () => {
  const form = open({ showErrors: "blur" });
  form.session.type("email", "ada");
  form.session.blur("email");
  expect(Object.keys(errors(form))).toEqual(["email"]);
  const quiet = open();
  quiet.session.type("email", "ada");
  quiet.session.blur("email");
  expect(errors(quiet)).toEqual({});
});

test("ignores a second submit while the first one is saved", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  session.submit();
  session.submit();
  expect(session.read().status).toBe("running");
  await saves[0]!.done();
  expect(saves).toHaveLength(1);
  expect(session.read().status).toBe("done");
});

test("keeps what was typed during a save, and still calls it unsaved", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  session.type("name", "Bo");
  session.submit();
  session.type("name", "Bob");
  await saves[0]!.done({ values: { name: "BO", email: "new@b.co" } });
  expect(session.read()).toMatchObject({
    values: { name: "Bob", email: "new@b.co" },
    changed: ["name"],
  });
});

test("takes what the server saved", () => {
  const { session } = open({ onSave: () => ({ values: { name: "Ada Lovelace", email: null } }) });
  session.submit();
  expect(session.read()).toMatchObject({
    values: { name: "Ada Lovelace", news: false },
    isDirty: false,
  });
  expect(session.read().values).not.toHaveProperty("email");
});

test("puts server errors on their fields and the rest in an alert, and keeps the values", async () => {
  const { saves, onSave } = savesLater();
  const form = open({ onSave });
  const { session } = form;
  session.type("email", "taken@b.co");
  session.submit();
  await saves[0]!.done({
    errors: [
      { field: "email", message: "This email is taken." },
      { field: "gone" as "email", message: "Pick a plan first." },
      { message: "Try again tomorrow." },
    ],
  });
  expect(errors(form)).toEqual({ email: "This email is taken." });
  expect(session.read()).toMatchObject({
    alerts: ["Pick a plan first.", "Try again tomorrow."],
    status: "failed",
    attempt: 1,
    isDirty: true,
  });
  session.type("name", "Bo");
  expect(errors(form)).toHaveProperty("email");
  session.type("email", "free@b.co");
  expect(errors(form)).toEqual({});
  session.submit();
  expect(session.read().alerts).toEqual([]);
});

test("shows an alert and reports the error when a save throws, now or later", async () => {
  const report = vi.fn();
  vi.stubGlobal("reportError", report);
  const { saves, onSave } = savesLater();
  const { session, follow } = open({ onSave });
  session.type("name", "Bo");
  session.submit();
  await saves[0]!.fail(new Error("offline"));
  const failed = {
    status: "failed",
    alerts: ["This was not saved. Check your connection, then try again."],
    values: { name: "Bo" },
    attempt: 0,
  };
  expect(session.read()).toMatchObject(failed);
  follow({
    onSave: () => {
      throw new Error("broken");
    },
  });
  session.submit();
  expect(session.read()).toMatchObject(failed);
  expect(report.mock.calls.map(([error]) => (error as Error).message)).toEqual([
    "offline",
    "broken",
  ]);
});

test("ends the save when the form goes away, and hears nothing of it later", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  const leave = session.connect();
  session.type("name", "Bo");
  session.submit();
  leave();
  expect(saves[0]!.signal.aborted).toBe(true);
  const heard = vi.fn();
  session.subscribe(heard);
  await saves[0]!.done({ values: { name: "Late" } });
  expect(heard).not.toHaveBeenCalled();
  session.connect();
  session.submit();
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ status: "done", values: { name: "Bo" } });
});

test("shows errors that are known at first draw, and follows new ones", () => {
  const form = open({ errors: [{ field: "email", message: "Taken" }, { message: "Not sent." }] });
  expect(errors(form)).toEqual({ email: "Taken" });
  expect(form.session.read()).toMatchObject({ alerts: ["Not sent."], attempt: 0 });
  form.follow({ errors: [{ field: "name", message: "Too short" }] });
  expect(errors(form)).toEqual({ name: "Too short" });
  form.follow({ errors: undefined });
  expect(form.session.read()).toMatchObject({ problems: [], alerts: [] });
});

test("does nothing while it is disabled", () => {
  const { session, onSave } = open({ disabled: true });
  session.submit();
  expect(onSave).not.toHaveBeenCalled();
});

test("goes back to the last saved values", () => {
  const form = open();
  const { session } = form;
  session.type("name", "Bo");
  session.submit();
  session.type("name", "");
  session.submit();
  session.reset();
  expect(session.read()).toMatchObject({ values: { name: "Bo" }, isDirty: false, problems: [] });
});

test("autosave saves a choice at once and text when the person leaves it", () => {
  const { session, onSave } = open({ saveOn: "change" });
  session.change("news", true);
  session.type("name", "Bo");
  expect(onSave).toHaveBeenCalledTimes(1);
  session.blur("name");
  session.blur("name");
  expect(onSave.mock.calls.map(([values, { changed }]) => [values.name, changed])).toEqual([
    ["Ada", ["news"]],
    ["Bo", ["name"]],
  ]);
  session.type("name", "Bob");
  session.submit();
  expect(onSave).toHaveBeenCalledTimes(3);
  expect(session.read()).toMatchObject({ status: "done", isDirty: false });
});

test("autosave runs one save at a time and ends with the newest values", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("size", "s");
  session.change("size", "m");
  session.change("news", true);
  session.change("size", "l");
  expect(saves).toHaveLength(1);
  await saves[0]!.done();
  expect(session.read().status).toBe("running");
  expect(saves).toHaveLength(2);
  expect(saves[1]).toMatchObject({
    values: { size: "l", news: true },
    changed: ["size", "news"],
  });
  await saves[1]!.done();
  expect(saves).toHaveLength(2);
  expect(session.read()).toMatchObject({ status: "done", isDirty: false });
});

test("autosave saves a value that went back while another one was on its way", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("news", true);
  session.change("news", false);
  await saves[0]!.done();
  expect(saves[1]).toMatchObject({ values: { news: false }, changed: ["news"] });
});

test("autosave does not send text the person is still typing", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.type("name", "Bo");
  session.blur("name");
  session.change("news", true);
  session.type("name", "Bo and a h");
  await saves[0]!.done();
  expect(saves[1]).toMatchObject({ values: { name: "Bo", news: true }, changed: ["news"] });
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ changed: ["name"], values: { name: "Bo and a h" } });
});

test("autosave keeps a wrong value out and saves the rest", () => {
  const form = open({ saveOn: "change" });
  const { session, onSave } = form;
  session.type("email", "ada");
  session.blur("email");
  expect(Object.keys(errors(form))).toEqual(["email"]);
  session.change("news", true);
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave.mock.calls[0]).toMatchObject([
    { email: "ada@example.com", news: true },
    { changed: ["news"] },
  ]);
  expect(session.read()).toMatchObject({ status: "failed", attempt: 0 });
});

test("autosave waits until every required field has an answer, and Enter says which", () => {
  const form = open({ saveOn: "change", defaultValues: {} });
  const { session, onSave } = form;
  session.change("news", true);
  expect(onSave).not.toHaveBeenCalled();
  expect(errors(form)).toEqual({});
  session.submit();
  expect(session.read()).toMatchObject({ attempt: 1, isDirty: true });
  expect(Object.keys(errors(form))).toEqual(["name"]);
  session.type("name", "Ada");
  session.blur("name");
  expect(onSave.mock.calls[0]![1].changed).toEqual(["news", "name"]);
});

test("autosave holds back a save that the app's check refuses until it is fixed", () => {
  const form = open({
    saveOn: "change",
    check: ({ news, email }) => (news && !email ? { email: "We need an address." } : undefined),
  });
  const { session, onSave } = form;
  session.type("email", "");
  session.blur("email");
  session.change("news", true);
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(errors(form)).toEqual({ email: "We need an address." });
  session.type("email", "a@b.co");
  session.blur("email");
  expect(onSave.mock.calls[1]).toMatchObject([
    { email: "a@b.co", news: true },
    { changed: ["news", "email"] },
  ]);
});

test("autosave tries a failed value again with the next one", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("news", true);
  await saves[0]!.fail(new Error("offline"));
  expect(saves).toHaveLength(1);
  expect(session.read()).toMatchObject({ status: "failed", isDirty: true });
  session.change("size", "m");
  expect(saves[1]!.changed).toEqual(["size", "news"].toSorted());
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ status: "done", isDirty: false, alerts: [] });
});

test("autosave saves a newer value although the one before it failed", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("size", "s");
  session.change("size", "m");
  session.change("news", true);
  await saves[0]!.fail(new Error("offline"));
  expect(saves[1]).toMatchObject({ values: { size: "m", news: true } });
});

test("autosave leaves out only the field the server refused", async () => {
  const { saves, onSave } = savesLater();
  const form = open({ onSave, saveOn: "change" });
  const { session } = form;
  session.change("size", "s");
  session.change("news", true);
  session.type("email", "taken@b.co");
  session.blur("email");
  await saves[0]!.done();
  await saves[1]!.done({ errors: [{ field: "email", message: "Taken" }] });
  expect(saves[2]).toMatchObject({
    values: { news: true, email: "ada@example.com" },
    changed: ["news"],
  });
  await saves[2]!.done();
  expect(saves).toHaveLength(3);
  expect(errors(form)).toEqual({ email: "Taken" });
  expect(session.read()).toMatchObject({ status: "failed", changed: ["email"], attempt: 0 });
});

test("autosave does not ask forever when the server blames a field that was not sent", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("news", true);
  await saves[0]!.done({ errors: [{ field: "name", message: "Locked" }] });
  expect(saves).toHaveLength(1);
  expect(session.read()).toMatchObject({ status: "failed", changed: ["news"] });
});

test("autosave says nothing about a refused value while the person types a new one", async () => {
  const { saves, onSave } = savesLater();
  const form = open({ onSave, saveOn: "change" });
  form.session.type("email", "taken@b.co");
  form.session.blur("email");
  form.session.type("email", "fr");
  await saves[0]!.done({ errors: [{ field: "email", message: "Taken" }] });
  expect(errors(form)).toEqual({});
});

test("autosave finishes when the form goes away, with the text that was still being typed", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  const leave = session.connect();
  session.change("news", true);
  session.change("size", "m");
  session.type("name", "Bo");
  leave();
  expect(saves[0]!.signal.aborted).toBe(false);
  await saves[0]!.done();
  expect(saves[1]!.changed.toSorted()).toEqual(["name", "size"]);
  await saves[1]!.done();
  session.connect();
  expect(saves).toHaveLength(2);
  expect(session.read()).toMatchObject({ status: "done", isDirty: false });
});

test("autosave names the required answers it waits for", () => {
  const { session, onSave } = open({ saveOn: "change", defaultValues: {} });
  expect(session.read()).toMatchObject({ status: "idle", missing: [] });
  session.change("news", true);
  expect(session.read()).toMatchObject({ status: "waiting", missing: ["Name"] });
  session.change("news", false);
  expect(session.read()).toMatchObject({ status: "idle", missing: [] });
  session.change("news", true);
  session.type("name", "Ada");
  session.blur("name");
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(session.read()).toMatchObject({ status: "done", missing: [] });
});

test("the app can leave the page from its own save, and is stopped again when that fails", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const heard: unknown[] = [];
  const { session } = open({
    onDirtyChange: (isDirty) => heard.push(isDirty),
    onSave: (values, context) => {
      heard.push("save");
      return onSave(values, context);
    },
  });
  session.type("name", "Bo");
  session.submit();
  expect(heard).toEqual([true, false, "save"]);
  expect(session.read().isDirty).toBe(true);
  session.type("name", "Bob");
  expect(heard.at(-1)).toBe(true);
  session.type("name", "Bo");
  expect(heard.at(-1)).toBe(false);
  await saves[0]!.fail(new Error("offline"));
  expect(heard.at(-1)).toBe(true);
});

test("autosave drops an error about a value that has changed since", async () => {
  const { saves, onSave } = savesLater();
  const form = open({ onSave, saveOn: "change" });
  form.session.change("size", "s");
  form.session.change("size", "m");
  await saves[0]!.done({ errors: [{ field: "size", message: "None left" }] });
  expect(errors(form)).toEqual({});
  expect(saves[1]!.values).toMatchObject({ size: "m" });
});

test("a conflict takes what only the server changed and keeps what both changed", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  session.type("name", "Mine");
  session.change("size", "m");
  session.submit();
  await saves[0]!.done({
    conflict: {
      values: { name: "Theirs", email: "new@b.co", size: "m", news: false },
      by: "Grace",
    },
  });
  expect(session.read()).toMatchObject({
    values: { name: "Mine", email: "new@b.co", size: "m" },
    changed: ["name"],
    conflict: { by: "Grace", names: ["name"] },
    status: "failed",
    alerts: [],
    attempt: 0,
  });
  expect(session.field("name")!.theirs).toBe("Theirs");
  expect(session.field("email")!.theirs).toBeUndefined();
  session.submit();
  expect(saves[1]).toMatchObject({ values: { name: "Mine" }, changed: ["name"] });
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ conflict: undefined, status: "done" });
  expect(session.field("name")!.theirs).toBeUndefined();
});

test("a conflict keeps an edit made during the save", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  session.submit();
  session.type("name", "Mine");
  await saves[0]!.done({ conflict: { values: { name: "Theirs" } } });
  expect(session.field("name")).toMatchObject({ text: "Mine", theirs: "Theirs" });
});

test("uses their value on a press, and then nothing is unsaved", () => {
  const { session } = open({ onSave: () => ({ conflict: { values: { name: "Theirs" } } }) });
  session.type("name", "Mine");
  session.submit();
  session.takeTheirs("name");
  expect(session.read()).toMatchObject({
    values: { name: "Theirs" },
    isDirty: false,
    conflict: undefined,
    status: "idle",
  });
});

test("autosave saves again after a conflict, unless both changed the field", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("news", true);
  await saves[0]!.done({ conflict: { values: { name: "Theirs" } } });
  expect(saves[1]).toMatchObject({ values: { name: "Theirs", news: true }, changed: ["news"] });
  expect(session.read().conflict).toBeUndefined();
  await saves[1]!.done({ conflict: { values: { news: true, size: "l" } } });
  expect(session.read()).toMatchObject({ isDirty: false, values: { size: "l" } });

  session.change("size", "s");
  await saves[2]!.done({ conflict: { values: { size: "m" } } });
  expect(saves).toHaveLength(3);
  expect(session.read()).toMatchObject({ conflict: { names: ["size"] }, status: "failed" });
  session.submit();
  expect(saves[3]).toMatchObject({ values: { size: "s" } });
});

test("autosave keeps a conflict in view until it is decided, and then forgets my value", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("size", "s");
  await saves[0]!.done({ conflict: { values: { size: "m" } } });
  session.change("news", true);
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ conflict: { names: ["size"] }, status: "failed" });
  session.change("news", false);
  session.change("size", "l");
  session.takeTheirs("size");
  await saves[2]!.done();
  expect(saves).toHaveLength(3);
  expect(session.read()).toMatchObject({ isDirty: false, conflict: undefined });
});

test("tells the app which values the server changed", () => {
  const onValuesChange = vi.fn<NonNullable<Options["onValuesChange"]>>();
  const { session, follow } = open({ onValuesChange, onSave: () => ({ values: { name: "A" } }) });
  session.submit();
  follow({ onSave: () => ({ conflict: { values: { name: "B" } } }) });
  session.submit();
  expect(onValuesChange.mock.calls.map(([{ name }, { reason }]) => [name, reason])).toEqual([
    ["A", "save"],
    ["B", "save"],
  ]);
});

test("autosave stops when the server repeats the same conflict", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  const again = { conflict: { values: { name: "Theirs" } } };
  session.change("news", true);
  await saves[0]!.done(again);
  await saves[1]!.done(again);
  expect(saves).toHaveLength(2);
  expect(session.read()).toMatchObject({ conflict: { names: [] }, changed: ["news"] });
});

test("keeps the other fields when the fields change while the person types", () => {
  const { session, follow, onSave } = open();
  session.type("name", "Bo");
  session.type("email", "ada");
  session.submit();
  const name = session.field("name");
  follow({
    fields: [
      { name: "phone", label: "Phone", type: "text", value: "1" },
      ...fields.filter((field) => field.name !== "email"),
    ] as unknown as Fields,
  });
  expect(session.field("name")).toBe(name);
  expect(session.read()).toMatchObject({ problems: [], changed: ["name"] });
  session.submit();
  expect(onSave.mock.calls[0]![0]).toEqual({ phone: "1", name: "Bo", news: false });
  follow({ fields });
  expect(session.field("email")!.text).toBe("ada");
});

test("starts a field over when its type changes, and checks new rules at once", () => {
  const form = open();
  const { session, follow } = form;
  session.type("name", "");
  session.submit();
  follow({
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "email", label: "Email", type: "boolean" },
    ] as unknown as Fields,
    defaultValues: {},
  });
  expect(errors(form)).toEqual({});
  expect(session.field("email")!.value).toBe(false);
});

test("a server error for a field that left while it was saved goes in the alert", async () => {
  const { saves, onSave } = savesLater();
  const { session, follow } = open({ onSave });
  session.submit();
  follow({ fields: [fields[0]] as unknown as Fields });
  await saves[0]!.done({ errors: [{ field: "email", message: "Taken" }] });
  expect(session.read()).toMatchObject({ alerts: ["Taken"], problems: [] });
});

test("a field starts with its own value, unless the app holds the values", () => {
  const phone = [{ name: "phone", label: "Phone", type: "text", value: "1" }] as unknown as Fields;
  expect(open({ fields: phone }).session.read().values).toEqual({ phone: "1" });
  expect(open({ fields: phone, values: {} }).session.read().values).toEqual({});
});

test("follows values that the app holds, and undoes a change that the app refuses", () => {
  vi.useFakeTimers();
  let values: Options["values"] = start;
  const onValuesChange = vi.fn<NonNullable<Options["onValuesChange"]>>((next) => {
    if (next.name !== "no") form.follow({ values: (values = next) });
  });
  const form = open({ values, onValuesChange });
  form.session.type("seats", "1.0");
  form.session.type("name", "no");
  vi.runAllTimers();
  vi.useRealTimers();
  expect(form.session.read().values).toEqual({ ...values });
  expect(form.session.field("name")!.text).toBe("Ada");
  expect(form.session.field("seats")!.text).toBe("1.0");
  form.follow({ values: { name: "From the app" } });
  expect(form.session.field("name")!.text).toBe("From the app");
  expect(form.session.field("seats")!.text).toBe("");
});

test("undoes a change that a handler cancels", () => {
  const { session } = open({ onValuesChange: (_, { cancel }) => cancel() });
  expect(session.change("news", true)).toBe(false);
  expect(session.read().isDirty).toBe(false);
});

const steps = [
  { label: "You", fields: ["name", "email"] },
  { label: "Plan", fields: ["size"] },
  { label: "Review", title: "Check your answers", review: true },
] as const;

test("a step checks only its own fields, and the last one sends all", () => {
  const { session, onSave } = open({ steps, defaultValues: { email: "ada" } });
  expect(session.read().steps.map(({ names }) => names)).toEqual([
    ["name", "email"],
    ["news", "size", "seats"],
    [],
  ]);
  session.submit();
  expect(session.read()).toMatchObject({ step: 0, attempt: 1 });
  expect(session.read().problems).toHaveLength(2);
  session.type("name", "Ada");
  session.type("email", "");
  session.submit();
  expect(session.read()).toMatchObject({ step: 1, isLastStep: false, problems: [] });
  session.back();
  session.goTo(2);
  expect(session.read()).toMatchObject({ step: 2, isLastStep: true });
  expect(onSave).not.toHaveBeenCalled();
  session.submit();
  expect(onSave).toHaveBeenCalledTimes(1);
});

test("lists only the problems of the open step", () => {
  const { session } = open({
    steps,
    defaultStep: 0,
    errors: [
      { field: "name", message: "Too short" },
      { field: "size", message: "None left" },
    ],
  });
  expect(session.read().problems).toEqual([{ field: "name", message: "Too short" }]);
  session.goTo(1);
  expect(session.read().problems).toEqual([{ field: "size", message: "None left" }]);
});

test("cannot jump over a step with a problem", () => {
  const { session } = open({ steps });
  session.type("seats", "", true);
  session.goTo(2);
  expect(session.read()).toMatchObject({ step: 1, attempt: 1 });
});

test("a server error opens the step of its field", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, steps, defaultStep: 2 });
  session.submit();
  await saves[0]!.done({ errors: [{ field: "size", message: "None left" }] });
  expect(session.read()).toMatchObject({
    step: 1,
    attempt: 1,
    problems: [{ field: "size", message: "None left" }],
  });
  expect(
    open({ steps, errors: [{ field: "size", message: "None left" }] }).session.read().step,
  ).toBe(1);
});

test("a step that the app holds moves only when the app moves it", () => {
  const onStepChange = vi.fn();
  const { session, follow } = open({ steps, step: 0, onStepChange });
  session.submit();
  expect(onStepChange).toHaveBeenCalledExactlyOnceWith(1, expect.anything());
  expect(session.read().step).toBe(0);
  follow({ step: 1 });
  expect(session.read().step).toBe(1);
  follow({ steps: steps.slice(0, 1), step: undefined });
  expect(session.read().step).toBe(0);
});

test("adopts what was typed before the script ran", () => {
  const { session } = open({ defaultValues: { ...start, news: true, size: "s" } });
  const data = new FormData();
  data.set("name", "Bo");
  data.set("email", "ada@example.com");
  data.set("seats", "");
  const email = session.field("email");
  session.adopt(data, ["name", "email", "news", "seats"], ["seats"]);
  expect(session.read()).toMatchObject({
    values: { name: "Bo", email: "ada@example.com", news: false, size: "s" },
    changed: ["name", "news", "seats"],
  });
  expect(session.field("email")).toBe(email);
  expect(session.field("seats")!.isUnreadable).toBe(true);
});

const trip = defineFields([
  {
    name: "stops",
    label: "Stops",
    type: "list",
    required: true,
    max: 3,
    fields: [
      { name: "city", label: "City", type: "text", required: true },
      { name: "night", label: "Overnight", type: "boolean" },
    ],
  },
]);

type Trip = FormSessionOptions<typeof trip>;

const plan = (given: Partial<Trip> = {}) => {
  const onSave = vi.fn<Trip["onSave"]>();
  const options: Trip = {
    fields: trip,
    defaultValues: { stops: [{ city: "Rome" }, { city: "Oslo" }] },
    onSave,
    ...given,
  };
  const session = createFormSession<typeof trip>(() => options);
  const rows = () => session.field("stops")!.rows!;
  return {
    session,
    onSave,
    rows,
    follow: (next: Partial<Trip>) => session.follow({ ...options, ...next }),
  };
};

test("a row keeps its id, its text and its error when it moves", () => {
  const { session, rows } = plan();
  const [rome, oslo] = rows();
  session.type(oslo!.fields[0]!.key, "");
  session.submit();
  expect(session.read().problems).toEqual([{ field: "stops.1.city", message: "Enter an answer" }]);
  expect(rows()[0]).toBe(rome);
  session.moveRow("stops", oslo!.id, 0);
  expect(rows().map(({ id }) => id)).toEqual([oslo!.id, rome!.id]);
  expect(rows()[0]!.fields[0]).toMatchObject({
    inputName: "stops.0.city",
    error: "Enter an answer",
  });
  session.removeRow("stops", oslo!.id);
  expect(session.read()).toMatchObject({ problems: [], values: { stops: [{ city: "Rome" }] } });
});

test("adds rows, asks for one when the list is required, and says when there are too many", () => {
  const { session, rows, onSave } = plan({ defaultValues: {} });
  session.submit();
  expect(session.read().problems).toEqual([{ field: "stops", message: "Add at least 1 entry" }]);
  const id = session.addRow("stops", { city: "Rome" });
  expect(rows().map((row) => row.id)).toEqual([id]);
  for (const city of ["Oslo", "Bern", "Riga"]) session.addRow("stops", { city });
  session.submit();
  expect(session.read().problems[0]!.message).toBe("Keep at most 3 entries");
  session.removeRow("stops", rows()[3]!.id);
  session.submit();
  expect(onSave.mock.calls[0]![0].stops.map(({ city }) => city)).toEqual(["Rome", "Oslo", "Bern"]);
  expectTypeOf(onSave.mock.calls[0]![0].stops[0]!.city).toEqualTypeOf<string>();
});

test("an edit in a row clears what the server said about the whole list", () => {
  const { session, rows } = plan({ errors: [{ field: "stops", message: "Too far apart" }] });
  expect(session.field("stops")!.error).toBe("Too far apart");
  session.type(rows()[0]!.fields[0]!.key, "Paris");
  expect(session.field("stops")!.error).toBeUndefined();
});

test("typing in one row redraws only that row", () => {
  const { session, rows } = plan();
  const [rome, oslo] = rows();
  session.type(rome!.fields[0]!.key, "Paris");
  expect(rows()[1]).toBe(oslo);
  expect(rows()[0]!.fields[1]).toBe(rome!.fields[1]);
});

test("a server error finds its row although the rows moved during the save", async () => {
  const { promise, resolve } = Promise.withResolvers<SaveResult<typeof trip>>();
  const { session, rows } = plan({ onSave: () => promise });
  const [, oslo] = rows();
  session.submit();
  session.moveRow("stops", oslo!.id, 0);
  resolve({ errors: [{ field: "stops.1.city", message: "Closed" }] });
  await promise;
  await vi.waitFor(() => expect(session.read().status).toBe("failed"));
  expect(session.read().problems).toEqual([{ field: "stops.0.city", message: "Closed" }]);
});

test("rows keep their ids when the server or the app sends the list again", () => {
  const { session, rows, follow } = plan();
  const [rome, oslo] = rows();
  follow({ values: { stops: [{ city: "Bern" }, { city: "Oslo" }, { city: "Rome" }] } });
  expect(rows().map(({ id }) => id)).toEqual([expect.any(String), oslo!.id, rome!.id]);
  expect(session.read().values["stops"]).toHaveLength(3);
});

test("two forms that start alike give rows the same ids, so a server page fits", () => {
  expect(plan().rows()).toEqual(plan().rows());
});

test("autosave saves a new row once it is complete", () => {
  const { session, rows, onSave } = plan({ saveOn: "change" });
  session.addRow("stops");
  expect(onSave).not.toHaveBeenCalled();
  expect(session.read().problems).toEqual([]);
  const city = rows()[2]!.fields[0]!.key;
  session.type(city, "Bern");
  session.blur(city);
  expect(onSave).toHaveBeenCalledTimes(1);
  session.removeRow("stops", rows()[0]!.id);
  expect(onSave.mock.calls[1]![0].stops.map((stop) => stop.city)).toEqual(["Oslo", "Bern"]);
});

test("speaks the app's language, also when it changes", () => {
  const { session, follow } = open({ defaultValues: {} });
  session.submit();
  follow({ t: ((key: string) => `<${key}>`) as FormTranslate });
  expect(session.read().problems).toEqual([
    { field: "name", message: "<requestForm.problem.missing>" },
  ]);
});

const optional = { name: "Ada" };

test("autosave never sends an answer that the person took back while it waited", () => {
  const { session, onSave } = open({ saveOn: "change", defaultValues: {} });
  session.type("email", "secret@b.co");
  session.blur("email");
  expect(session.read().status).toBe("waiting");
  session.type("email", "");
  session.blur("email");
  session.type("name", "Ada");
  session.blur("name");
  expect(onSave.mock.calls.map(([values]) => values)).toEqual([{ name: "Ada", news: false }]);
});

test("autosave forgets an answer that waited when Enter sends the form without it", () => {
  const { session, onSave } = open({ saveOn: "change", defaultValues: {} });
  session.type("email", "secret@b.co");
  session.blur("email");
  session.type("email", "");
  session.type("name", "Ada");
  session.submit("name");
  expect(onSave.mock.calls.map(([values]) => values)).toEqual([{ name: "Ada", news: false }]);
});

test("autosave sends the old answer when the person takes back one that a failed save had", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const onDirtyChange = vi.fn();
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, onDirtyChange, saveOn: "change", defaultValues: optional });
  session.type("email", "secret@b.co");
  session.blur("email");
  await saves[0]!.fail(new Error("offline"));
  session.type("email", "");
  expect(session.read()).toMatchObject({ status: "failed", isDirty: true });
  expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  session.blur("email");
  expect(saves[1]).toMatchObject({ values: { name: "Ada", news: false }, changed: ["email"] });
  expect(saves[1]!.values).not.toHaveProperty("email");
  expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ status: "done", isDirty: false, alerts: [] });
  session.change("news", true);
  expect(saves[2]!.changed).toEqual(["news"]);
});

test("autosave sends the old answer that came back while the save which failed was on its way", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change", defaultValues: { ...start, size: "s" } });
  session.change("size", "m");
  session.change("size", "s");
  await saves[0]!.fail(new Error("offline"));
  expect(saves[1]).toMatchObject({ values: { size: "s" }, changed: ["size"] });
});

test("autosave keeps sending an answer until a save that has it succeeds", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.type("name", "Bo");
  session.blur("name");
  await saves[0]!.fail(new Error("offline"));
  session.type("name", "");
  session.blur("name");
  session.change("news", true);
  expect(saves[1]!.changed).toEqual(["news"]);
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ isDirty: true, status: "failed" });
  session.type("name", "Ada");
  session.blur("name");
  expect(saves[2]).toMatchObject({ values: { name: "Ada" }, changed: ["name"] });
  await saves[2]!.fail(new Error("offline"));
  session.submit();
  expect(saves[3]!.changed).toEqual(["name"]);
  await saves[3]!.done({ errors: [{ field: "name", message: "Taken" }] });
  expect(session.read()).toMatchObject({ isDirty: true, status: "failed" });
  session.submit("name");
  await saves[4]!.done();
  expect(session.read()).toMatchObject({ isDirty: false, status: "done" });
});

test("autosave sends nothing for an answer taken back once the server has said what it holds", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const refused = savesLater();
  const first = open({ onSave: refused.onSave, saveOn: "change" }).session;
  first.type("name", "Bo");
  first.blur("name");
  await refused.saves[0]!.done({ errors: [{ field: "name", message: "Taken" }] });
  first.type("name", "Ada");
  first.blur("name");
  expect(refused.saves).toHaveLength(1);
  expect(first.read()).toMatchObject({ status: "done", isDirty: false });

  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change", defaultValues: { ...start, size: "s" } });
  session.change("size", "m");
  await saves[0]!.fail(new Error("offline"));
  session.change("news", true);
  await saves[1]!.done({ conflict: { values: { ...start, size: "s", news: false } } });
  session.change("size", "s");
  expect(saves.slice(2).flatMap(({ changed }) => changed)).not.toContain("size");
});

test("a reset sends the last saved answer again after an autosave that failed", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change", defaultValues: { ...start, size: "s" } });
  session.change("size", "m");
  await saves[0]!.fail(new Error("offline"));
  session.reset();
  expect(saves[1]).toMatchObject({ values: { size: "s" }, changed: ["size"] });
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ status: "done", isDirty: false, alerts: [] });
});

test("names an answer as changed that went back after a submit failed or was ended", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  session.type("name", "Bo");
  session.submit();
  await saves[0]!.fail(new Error("offline"));
  session.type("name", "Ada");
  session.submit();
  expect(saves[1]).toMatchObject({ values: start, changed: ["name"] });
  await saves[1]!.done();
  const leave = session.connect();
  session.change("size", "m");
  session.submit();
  leave();
  expect(saves[2]!.signal.aborted).toBe(true);
  session.change("size", undefined);
  session.submit();
  expect(saves[3]!.changed).toEqual(["size"]);
  await saves[3]!.done();
  session.submit();
  expect(saves[4]!.changed).toEqual([]);
});

test("autosave takes back an answer that is on its way or next in line", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change", defaultValues: optional });
  session.type("email", "secret@b.co");
  session.blur("email");
  session.type("seats", "4");
  session.blur("seats");
  session.type("email", "");
  session.blur("email");
  session.type("seats", "");
  session.blur("seats");
  expect(session.read().isDirty).toBe(true);
  await saves[0]!.done();
  expect(saves[1]).toMatchObject({ changed: ["email"] });
  expect(saves[1]!.values).toEqual({ name: "Ada", news: false });
  await saves[1]!.done();
  expect(saves).toHaveLength(2);
  expect(session.read()).toMatchObject({ status: "done", isDirty: false });
});

test("autosave holds back an answer that waited when it is wrong now", () => {
  const { session, onSave } = open({ saveOn: "change", defaultValues: {} });
  session.type("email", "a@b.co");
  session.blur("email");
  session.type("email", "a@");
  session.blur("email");
  session.type("name", "Ada");
  session.blur("name");
  expect(onSave.mock.calls[0]![0]).not.toHaveProperty("email");
});

test("autosave keeps the text of an app's own control when the form goes away", () => {
  const { session, onSave } = open({ saveOn: "change" });
  const leave = session.connect();
  session.change("name", "Bo");
  session.change("name", "Bob");
  expect(onSave).not.toHaveBeenCalled();
  leave();
  expect(onSave.mock.calls.map(([{ name }]) => name)).toEqual(["Bob"]);
});

test("autosave saves a number at once when it changed without the focus", () => {
  const { session, onSave } = open({ saveOn: "change" });
  session.change("seats", 4, true);
  expect(onSave.mock.calls.map(([{ seats }]) => seats)).toEqual([4]);
});

test("autosave checks only the open step on Continue, and moves one step on", () => {
  const onStepChange = vi.fn();
  const form = open({ saveOn: "change", steps, defaultValues: { name: "Ada" }, onStepChange });
  const { session, onSave } = form;
  session.type("seats", "", true);
  session.type("email", "ada@b.co");
  session.submit();
  expect(session.read()).toMatchObject({ step: 1, attempt: 0 });
  expect(errors(form)).toEqual({});
  expect(onSave.mock.calls.map(([, { changed }]) => changed)).toEqual([["email"]]);
  session.submit();
  expect(session.read()).toMatchObject({ step: 1, attempt: 1 });
  session.type("seats", "4");
  session.submit();
  expect(session.read().step).toBe(2);
  expect(onStepChange.mock.calls.map(([step]) => step)).toEqual([1, 2]);
});

test("autosave checks every step on the last one and opens the first wrong one", () => {
  const { session } = open({ saveOn: "change", steps, defaultStep: 2, defaultValues: {} });
  session.submit();
  expect(session.read()).toMatchObject({ step: 0, attempt: 1 });
});

const inConflict = async (given: Partial<Options> = {}) => {
  const { saves, onSave } = savesLater();
  const form = open({ onSave, saveOn: "change", ...given });
  form.session.type("name", "Mine");
  form.session.blur("name");
  await saves[0]!.done({ conflict: { values: { name: "Theirs" } } });
  expect(form.session.field("name")).toMatchObject({ text: "Mine", theirs: "Theirs" });
  return { ...form, saves };
};

test("autosave does not save over their answer when the person only passes the field", async () => {
  const { session, saves } = await inConflict();
  session.blur("name");
  session.type("email", "new@b.co");
  session.submit("email");
  expect(saves).toHaveLength(2);
  expect(saves[1]).toMatchObject({ values: { name: "Theirs" }, changed: ["email"] });
  await saves[1]!.done();
  session.connect()();
  expect(saves).toHaveLength(2);
  expect(session.read()).toMatchObject({ conflict: { names: ["name"] }, status: "failed" });
});

test.each<[string, (session: ReturnType<typeof open>["session"]) => void, string]>([
  ["an edit", (session) => (session.type("name", "Mine too"), session.blur("name")), "Mine too"],
  ["Enter in the field", (session) => session.submit("name"), "Mine"],
  ["Keep mine", (session) => session.keepMine("name"), "Mine"],
])("autosave saves over their answer after %s", async (_, decide, name) => {
  const { session, saves } = await inConflict();
  decide(session);
  expect(saves[1]).toMatchObject({ values: { name }, changed: ["name"] });
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ conflict: undefined, isDirty: false, status: "done" });
  expect(session.field("name")!.theirs).toBeUndefined();
});

test("a second conflict asks again after the person decided the first one", async () => {
  const { session, saves } = await inConflict();
  session.keepMine("name");
  await saves[1]!.done({ conflict: { values: { name: "Theirs again" } } });
  expect(session.field("name")!.theirs).toBe("Theirs again");
  session.blur("name");
  expect(saves).toHaveLength(2);
});

test("a conflict is over once both answers are the same", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  session.type("name", "Mine");
  session.change("news", true);
  session.submit();
  await saves[0]!.done({ conflict: { values: { name: "Theirs" } } });
  session.type("name", "Theirs");
  expect(session.field("name")!.theirs).toBeUndefined();
  session.submit();
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ conflict: undefined, status: "done", isDirty: false });
});

test("autosave is done when both chose the same answer", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("size", "m");
  await saves[0]!.done({ conflict: { values: { size: "m" } } });
  expect(saves).toHaveLength(1);
  expect(session.read()).toMatchObject({ status: "done", isDirty: false, conflict: undefined });
});

test("a reset during an autosave saves the old answers again", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("size", "m");
  session.reset();
  expect(session.read()).toMatchObject({ status: "running", isDirty: true });
  await saves[0]!.done();
  expect(saves[1]).toMatchObject({ values: start, changed: ["size"] });
  expect(saves[1]!.values).not.toHaveProperty("size");
  await saves[1]!.done();
  expect(session.read()).toMatchObject({ status: "done", isDirty: false });
});

test("does not call the app unsaved once the form is gone, and says it when it comes back", () => {
  const { onSave } = savesLater();
  const onDirtyChange = vi.fn();
  const { session } = open({ onSave, onDirtyChange });
  const leave = session.connect();
  session.type("name", "Bo");
  session.submit();
  leave();
  expect(onDirtyChange.mock.calls).toEqual([[true], [false]]);
  session.connect();
  expect(onDirtyChange.mock.calls).toEqual([[true], [false], [true]]);
});

test("a failed autosave does not call the app unsaved once the form is gone", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const onDirtyChange = vi.fn();
  const { session } = open({ onSave, onDirtyChange, saveOn: "change" });
  const leave = session.connect();
  session.change("news", true);
  leave();
  await saves[0]!.fail(new Error("offline"));
  expect(onDirtyChange.mock.calls).toEqual([[true], [false]]);
});

const leaves = defineFields([{ name: "leave", label: "Leave", type: "date-range" }]);

test("autosave saves two typed days once the person leaves them, and picked days at once", () => {
  const onSave = vi.fn();
  const session = createFormSession(() => ({ fields: leaves, onSave, saveOn: "change" }));
  session.type("leave", ["0002-10-15", ""]);
  session.type("leave", ["2026-10-15", "0202-10-16"]);
  session.type("leave", ["2026-10-15", "2026-10-16"]);
  expect(onSave).not.toHaveBeenCalled();
  session.blur("leave");
  session.change("leave", ["2026-10-20", "2026-10-21"]);
  expect(onSave.mock.calls.map(([{ leave }]) => leave)).toEqual([
    ["2026-10-15", "2026-10-16"],
    ["2026-10-20", "2026-10-21"],
  ]);
});

test("autosave saves what was chosen before the script ran, but not a text with the focus", () => {
  const { session, onSave } = open({ saveOn: "change" });
  const data = new FormData();
  data.set("news", "on");
  data.set("name", "Bo");
  session.adopt(data, ["name", "news"], [], { focused: "name" });
  expect(onSave.mock.calls.map(([, { changed }]) => changed)).toEqual([["news"]]);
  session.blur("name");
  expect(onSave.mock.calls.map(([, { changed }]) => changed)).toEqual([["news"], ["name"]]);
});

test("adopts the cells of a list, except those that the app draws", () => {
  const { session } = plan({ defaultValues: { stops: [{ city: "Rome", night: true }] } });
  const data = new FormData();
  data.set("stops.0.city", "Bern");
  session.adopt(data, ["stops"], [], { drawnByApp: ["stops.night"] });
  expect(session.read().values).toEqual({ stops: [{ city: "Bern", night: true }] });
});

test("adopts text typed into a control that the app draws, and leaves out what it cannot know", () => {
  const { session } = open({ defaultValues: { ...start, news: true, seats: 4 } });
  const data = new FormData();
  data.set("name", "Bo");
  data.set("seats", "1,200");
  session.adopt(data, ["name", "email", "news", "seats"], [], {
    drawnByApp: ["name", "email", "news", "seats"],
  });
  expect(session.read()).toMatchObject({
    values: { name: "Bo", email: "ada@example.com", news: true, seats: 4 },
    changed: ["name"],
  });
});

test("adopts the text of a cell that the app draws", () => {
  const { session } = plan({ defaultValues: { stops: [{ city: "Rome", night: true }] } });
  const data = new FormData();
  data.set("stops.0.city", "Bern");
  session.adopt(data, ["stops"], [], { drawnByApp: ["stops.city", "stops.night"] });
  expect(session.read().values).toEqual({ stops: [{ city: "Bern", night: true }] });
});

test("autosave saves what an app's own control said before the form adopted it", () => {
  const { session, onSave } = open({ saveOn: "change" });
  session.enter("name", "Bo");
  session.settle("name", false);
  expect(onSave).not.toHaveBeenCalled();
  const data = new FormData();
  data.set("name", "Bo");
  session.adopt(data, ["name"], [], { drawnByApp: ["name"] });
  expect(onSave.mock.calls.map(([, { changed }]) => changed)).toEqual([["name"]]);
});

test("autosave saves text with the focus that it adopted when the form goes away", () => {
  const { session, onSave } = open({ saveOn: "change" });
  const data = new FormData();
  data.set("name", "Bo");
  const leave = session.connect();
  session.adopt(data, ["name"], [], { focused: "name" });
  expect(onSave).not.toHaveBeenCalled();
  leave();
  expect(onSave.mock.calls.map(([{ name }]) => name)).toEqual(["Bo"]);
});

const meeting = defineFields([
  { name: "at", label: "Start", type: "date-time" },
  { name: "day", label: "Day", type: "date" },
  { name: "size", label: "Size", type: "choice", options: ["s", "m"] },
  { name: "days", label: "Days", type: "choices", options: ["Mon", "Tue"] },
]);

type Meeting = FormSessionOptions<typeof meeting>;

const first = { at: "2026-10-14T13:30:00.000Z", day: "2026-10-14" };

const meet = (given: Partial<Meeting> = {}) => {
  const onSave = vi.fn<Meeting["onSave"]>();
  const session = createFormSession<typeof meeting>(() => ({
    fields: meeting,
    defaultValues: first,
    onSave,
    ...given,
  }));
  return { session, onSave };
};

const refusal = (key: string, text?: string) =>
  new Map([[key, text === undefined ? {} : { text }]]);
const accepted = (key: string) => new Map([[key, undefined]]);

test.each(["submit", "change"] as const)(
  "holds back a field while its control refuses the text, when saving on %s",
  (saveOn) => {
    const { session, onSave } = meet({ saveOn });
    session.enter("at", null);
    session.refuse(refusal("at", "Choose a later day."));
    session.settle("at", false);
    session.blur("at");
    session.submit();
    expect(onSave).not.toHaveBeenCalled();
    expect(session.read().problems).toEqual([{ field: "at", message: "Choose a later day." }]);
    session.refuse(refusal("at"));
    expect(session.field("at")!.error).toBe("Enter a date and a time");
    session.refuse(accepted("at"));
    expect(session.field("at")!.error).toBeUndefined();
    session.submit();
    expect(onSave.mock.calls).toMatchObject([[{ day: "2026-10-14" }, { changed: ["at"] }]]);
    expect(onSave.mock.calls[0]![0]).not.toHaveProperty("at");
  },
);

test("autosave holds back a day at once when its control refuses it", () => {
  const { session, onSave } = meet({ saveOn: "change" });
  session.enter("day", null);
  session.refuse(refusal("day"));
  session.settle("day", true);
  expect(onSave).not.toHaveBeenCalled();
  session.enter("day", "2026-10-20");
  session.settle("day", true);
  expect(onSave.mock.calls[0]![0]).toMatchObject({ day: "2026-10-20" });
});

test("autosave does not save an empty answer that nobody has checked when the form goes", () => {
  const { session, onSave } = meet({ saveOn: "change" });
  const leave = session.connect();
  session.enter("day", null);
  leave();
  expect(onSave).not.toHaveBeenCalled();
  session.connect();
  session.enter("day", "2026-10-20");
  session.connect()();
  expect(onSave).toHaveBeenCalledTimes(1);
});

test("autosave waits for the person to leave a date and time", () => {
  const { session, onSave } = meet({ saveOn: "change" });
  session.change("at", null);
  session.change("at", "2026-10-14T14:30:00.000Z");
  session.change("at", "2026-10-14T14:45:00.000Z");
  expect(onSave).not.toHaveBeenCalled();
  session.blur("at");
  session.change("at", "2026-10-20T14:45:00.000Z", true);
  expect(onSave.mock.calls.map(([{ at }]) => at)).toEqual([
    "2026-10-14T14:45:00.000Z",
    "2026-10-20T14:45:00.000Z",
  ]);
});

test("keeps an answer that is no longer offered, and refuses a new one", () => {
  const values = { size: "xl", days: ["Sun", "Mon"] } as unknown as Meeting["defaultValues"];
  const { session, onSave } = meet({ defaultValues: values });
  session.submit();
  expect(onSave.mock.calls[0]![0]).toEqual({ size: "xl", days: ["Mon", "Sun"] });
  const options = (key: string) =>
    (session.field(key)!.field as { options?: readonly unknown[] }).options;
  expect(options("size")).toEqual(["s", "m", "xl"]);
  session.change("days", ["Tue", "Sun"]);
  session.change("size", "xxl");
  session.submit();
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(session.read().problems).toEqual([{ field: "size", message: "Choose an answer" }]);
  session.change("size", "xl");
  session.submit();
  expect(onSave.mock.calls[1]![0]).toEqual({ size: "xl", days: ["Tue", "Sun"] });
});

test("an answer that is no longer offered stays when equal fields come again", () => {
  const values = { size: "xl" } as unknown as Meeting["defaultValues"];
  const options: Meeting = { fields: meeting, defaultValues: values, onSave: () => {} };
  const session = createFormSession<typeof meeting>(() => options);
  const before = session.read();
  session.follow({ ...options, fields: structuredClone(meeting) });
  expect(session.read()).toBe(before);
});

test("autosave decides a conflict only for the open step when no input has the focus", async () => {
  const { session, saves } = await inConflict({ steps, defaultStep: 0 });
  session.goTo(1);
  session.change("size", "m");
  await saves[1]!.done();
  session.goTo(2);
  expect(session.read()).toMatchObject({ step: 2, isLastStep: true });
  session.submit();
  expect(saves).toHaveLength(2);
  expect(session.field("name")!.theirs).toBe("Theirs");
});

test("autosave on the last step decides the conflicts of that step", async () => {
  const { session, saves } = await inConflict({ steps: steps.slice(0, 1) });
  session.submit();
  expect(saves[1]).toMatchObject({ values: { name: "Mine" } });
});

test("a conflict in which both chose the same answer is over at once", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave });
  session.type("name", "Same");
  session.submit();
  await saves[0]!.done({ conflict: { values: { name: "Same" } } });
  expect(session.read()).toMatchObject({ status: "idle", conflict: undefined, isDirty: false });
  session.type("name", "Mine");
  session.submit();
  await saves[1]!.done({ conflict: { values: { email: "new@b.co" } } });
  expect(session.read()).toMatchObject({ status: "failed", conflict: { names: [] } });
});

test("asks again when the server repeats a conflict after Keep mine", async () => {
  const { session, saves } = await inConflict();
  session.keepMine("name");
  await saves[1]!.done({ conflict: { values: { name: "Theirs" } } });
  expect(saves).toHaveLength(2);
  expect(session.field("name")!.theirs).toBe("Theirs");
  expect(session.read()).toMatchObject({ status: "failed", conflict: { names: ["name"] } });
  session.blur("name");
  expect(saves).toHaveLength(2);
  session.keepMine("name");
  await saves[2]!.done();
  expect(session.read()).toMatchObject({ status: "done", conflict: undefined, isDirty: false });
});

test("autosave leaves a field in conflict alone when the form goes while it is typed in", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  const leave = session.connect();
  session.type("name", "Mine");
  session.blur("name");
  session.type("name", "Mine too");
  await saves[0]!.done({ conflict: { values: { name: "Theirs" } } });
  leave();
  expect(saves).toHaveLength(1);
});

test("autosave does not queue a refused save again for a value that is typed over", async () => {
  vi.stubGlobal("reportError", vi.fn());
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.type("name", "Bo");
  session.blur("name");
  session.type("name", "Bobb");
  await saves[0]!.fail(new Error("offline"));
  session.change("news", true);
  expect(saves[1]).toMatchObject({ values: { name: "Ada", news: true }, changed: ["news"] });
});

test("autosave sends their answer again when it was taken during a save of the same field", async () => {
  const { session, saves } = await inConflict();
  session.type("name", "Mine too");
  session.blur("name");
  expect(saves).toHaveLength(2);
  session.takeTheirs("name");
  await saves[1]!.done();
  expect(saves[2]).toMatchObject({ values: { name: "Theirs" }, changed: ["name"] });
  await saves[2]!.done();
  expect(session.read()).toMatchObject({ status: "done", isDirty: false });
});

test("autosave holds a newer answer that waited once a conflict arrives", async () => {
  const { saves, onSave } = savesLater();
  const { session } = open({ onSave, saveOn: "change" });
  session.change("size", "s");
  session.change("size", "l");
  await saves[0]!.done({ conflict: { values: { size: "m" } } });
  expect(saves).toHaveLength(1);
  expect(session.field("size")!.theirs).toBe("m");
});

test("autosave holds back a wrong pick that replaced one that waited", () => {
  const { session, onSave } = open({ saveOn: "change", defaultValues: {} });
  session.change("size", "m");
  session.change("size", "xxl");
  session.type("name", "Ada");
  session.blur("name");
  expect(onSave.mock.calls.map(([values]) => values)).toEqual([{ name: "Ada", news: false }]);
});

test("autosave forgets an answer that waited when Enter finds it wrong", () => {
  const { session, onSave } = open({ saveOn: "change", defaultValues: {} });
  session.type("email", "a@b.co");
  session.blur("email");
  session.type("email", "a@");
  session.type("name", "Ada");
  session.submit("name");
  expect(onSave.mock.calls.map(([values]) => values)).toEqual([{ name: "Ada", news: false }]);
});

test("Keep mine does not save a wrong answer, and keeps the other one in view", async () => {
  const form = await inConflict();
  const { session, saves } = form;
  session.type("name", "");
  session.keepMine("name");
  expect(saves).toHaveLength(1);
  expect(session.field("name")).toMatchObject({ theirs: "Theirs", error: "Enter an answer" });
});
