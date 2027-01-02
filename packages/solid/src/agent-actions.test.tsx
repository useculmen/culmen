import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import {
  createOperator,
  defineAction,
  type Operator,
  type OperatorOptions,
} from "@culmen/core/engines/bridge";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { Button } from "./button/button.tsx";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { TextField } from "./text-field/text-field.tsx";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0).toReversed()) cleanup();
});

const mount = (element: () => JSX.Element, options?: OperatorOptions) => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(element, container);
  flush();
  const operator = createOperator(options);
  cleanups.push(() => {
    operator.destroy();
    dispose();
    container.remove();
  });
  return operator;
};

const run = (operator: Operator, name: string, input: Record<string, unknown> = {}) =>
  operator
    .agent({ id: "planner" })
    .tools()
    .find((tool) => tool.name === name)!
    .run(input);

const title = { type: "string", required: true, holds: "The new title" } as const;

const withTitle = (options?: OperatorOptions) => {
  const [value, setValue] = createSignal("Apollo");
  const send = vi.fn();
  const operator = mount(() => <p>{value()}</p>, options);
  const state = {
    key: "title",
    label: "Title",
    read: value,
    write: (next: string) => setValue(next),
  };
  const withdraw = operator.offer({
    rename: defineAction(
      { summary: "Rename it", inputs: { title }, effect: "change" },
      (inputs, { change }) => change(state, inputs.title),
    ),
    peek: defineAction({ summary: "Look", inputs: {}, effect: "read" }, (_, { change }) =>
      change(state, "Changed by a read"),
    ),
    send: defineAction({ summary: "Send it", inputs: {}, effect: "consequential" }, send),
  });
  return { operator, value, setValue, send, withdraw, state };
};

describe("an action of the app", () => {
  test("changes the app, and a person can undo it", async () => {
    const { operator, value } = withTitle();
    expect(await run(operator, "rename", { title: "Atlas" })).toEqual({
      ok: true,
      changed: [{ label: "Title", before: "Apollo", after: "Atlas" }],
    });
    const [change] = operator.changes.changes();
    expect(change).toMatchObject({ by: { kind: "agent", id: "planner" }, status: "open" });
    await operator.changes.undo([change!.id]);
    expect(value()).toBe("Apollo");
  });

  test("keeps what the person wrote since when its change is undone", async () => {
    const { operator, value, setValue } = withTitle();
    await run(operator, "rename", { title: "Atlas" });
    setValue("Mine");
    flush();
    await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
    expect(value()).toBe("Mine");
  });

  test("reports a change that the app refuses", async () => {
    const { operator, state } = withTitle();
    operator.offer({
      ignored: defineAction({ summary: "Try", inputs: {}, effect: "change" }, (_, { change }) =>
        change({ ...state, write: () => {} }, "Atlas"),
      ),
    });
    expect(await run(operator, "ignored")).toMatchObject({ ok: false });
    expect(operator.changes.changes()).toEqual([]);
  });

  test("checks its inputs, and changes nothing when it only reads", async () => {
    const { operator, value } = withTitle();
    expect((await run(operator, "rename", { name: "Atlas" })).error).toMatch(/title is required/);
    expect((await run(operator, "peek")).error).toBe("peek only reads.");
    expect(value()).toBe("Apollo");
  });

  test("waits for a person when it is consequential, and is refused when nobody can answer", async () => {
    const alone = withTitle();
    expect((await run(alone.operator, "send")).error).toMatch(/Needs a person/);
    expect(alone.send).not.toHaveBeenCalled();
    const allow = vi.fn(({ confirm }: { confirm?: string }) => confirm !== "Send it");
    const refused = withTitle({ allow });
    expect((await run(refused.operator, "send")).error).toMatch(/refused/);
    expect(refused.send).not.toHaveBeenCalled();
    allow.mockReturnValue(true);
    expect(await run(refused.operator, "send")).toEqual({ ok: true });
    expect(refused.send).toHaveBeenCalledOnce();
  });

  test("does not count an approval when an agent changes the app in the meantime", async () => {
    const answer = Promise.withResolvers<boolean>();
    const { operator, send } = withTitle({
      allow: ({ confirm }) => (confirm === undefined ? true : answer.promise),
    });
    const sending = run(operator, "send");
    await run(operator, "rename", { title: "Atlas" });
    answer.resolve(true);
    expect((await sending).error).toMatch(/while the person decided/);
    expect(send).not.toHaveBeenCalled();
  });

  test("does not count an approval while an agent's change is still being saved", async () => {
    const answer = Promise.withResolvers<boolean>();
    const saved = Promise.withResolvers<void>();
    const { operator, send, state } = withTitle({
      allow: ({ confirm }) => (confirm === undefined ? true : answer.promise),
    });
    const write = (next: string) => {
      state.write(next);
      return saved.promise;
    };
    operator.offer({
      save: defineAction({ summary: "Save", inputs: {}, effect: "change" }, (_, { change }) =>
        change({ ...state, write }, "Atlas"),
      ),
    });
    const sending = run(operator, "send");
    const saving = run(operator, "save");
    await expect.poll(state.read).toBe("Atlas");
    answer.resolve(true);
    expect((await sending).error).toMatch(/while the person decided/);
    saved.resolve();
    expect((await saving).ok).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });

  test("does not run once the app withdraws it, even when the person agrees", async () => {
    const answer = Promise.withResolvers<boolean>();
    const { operator, send, withdraw } = withTitle({ allow: () => answer.promise });
    const sending = run(operator, "send");
    withdraw();
    answer.resolve(true);
    expect((await sending).error).toMatch(/no longer offered/);
    expect(send).not.toHaveBeenCalled();
  });

  test("records a change to a value that the app edits in place", async () => {
    const { operator } = withTitle();
    const project = { title: "Apollo" };
    operator.offer({
      edit: defineAction({ summary: "Edit", inputs: {}, effect: "change" }, (_, { change }) =>
        change(
          {
            key: "project",
            label: "Project",
            read: () => project,
            write: (next) => Object.assign(project, next),
          },
          { title: "Atlas" },
        ),
      ),
    });
    expect(await run(operator, "edit")).toMatchObject({
      changed: [{ before: { title: "Apollo" }, after: { title: "Atlas" } }],
    });
    await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
    expect(project).toEqual({ title: "Apollo" });
  });

  test("says why when a change cannot be saved or undone", async () => {
    const { operator, state, value } = withTitle();
    let isOffline = false;
    const write = async (next: string) => {
      if (isOffline) throw new Error("You are offline.");
      state.write(next);
    };
    operator.offer({
      save: defineAction(
        { summary: "Save", inputs: { title }, effect: "change" },
        (inputs, { change }) => change({ ...state, write }, inputs.title),
      ),
    });
    await run(operator, "save", { title: "Atlas" });
    isOffline = true;
    expect((await run(operator, "save", { title: "Zeus" })).error).toBe("You are offline.");
    const [undone] = await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
    expect(undone!.problem).toEqual({ status: "rejected", message: "You are offline." });
    expect(value()).toBe("Atlas");
  });

  test.each([["Zeus "], ["Hera"]])(
    "lists the late save of a stopped call, %s, and lets others through meanwhile",
    async (late) => {
      const { operator, state, value } = withTitle();
      const saved = Promise.withResolvers<void>();
      const write = vi.fn(async (next: string) => {
        await saved.promise;
        state.write(` ${next}`.trim());
        if (next === "Hera") await new Promise(() => {});
      });
      operator.offer({
        save: defineAction(
          { summary: "Save", inputs: { title }, effect: "change" },
          (inputs, { change }) => change({ ...state, write }, inputs.title),
        ),
      });
      const stop = new AbortController();
      const save = operator
        .agent({ id: "planner" })
        .tools()
        .find(({ name }) => name === "save")!;
      const saving = save.run({ title: late }, { signal: stop.signal });
      const renaming = run(operator, "rename", { title: "Atlas" });
      await expect.poll(() => write.mock.calls.length).toBe(1);
      stop.abort();
      expect(await saving).toMatchObject({ ok: false });
      expect(await renaming).toMatchObject({ ok: true });
      expect(value()).toBe("Atlas");
      saved.resolve();
      const listed = () => operator.changes.changes().map(({ before, after }) => [before, after]);
      await expect.poll(listed).toEqual([["Apollo", late.trim()]]);
    },
  );

  test("cannot run or be undone after the app withdraws it", async () => {
    const { operator, value, withdraw } = withTitle();
    const rename = operator.agent({ id: "planner" }).tools()[0]!;
    await rename.run({ title: "Atlas" });
    withdraw();
    expect(await rename.run({ title: "Later" })).toMatchObject({ ok: false });
    await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
    expect(value()).toBe("Atlas");
  });

  test("cannot take the name of a control tool or of another action", () => {
    const { operator } = withTitle();
    const look = defineAction({ summary: "Look", inputs: {}, effect: "read" }, () => undefined);
    expect(() => operator.offer({ press: look })).toThrow("press");
    expect(() => operator.offer({ peek: look })).toThrow("peek");
  });

  test("needs a name that models and browsers accept", () => {
    const { operator } = withTitle();
    const look = defineAction({ summary: "Look", inputs: {}, effect: "read" }, () => undefined);
    for (const name of ["", "look up", "app.look", "ansehen_ü", "2look", "a".repeat(65)])
      expect(() => operator.offer({ [name]: look })).toThrow(`named "${name}"`);
    expect(() => operator.offer({ "look-up_2": look, ["a".repeat(64)]: look })).not.toThrow();
  });
});

const form = (onSend: () => void) => (
  <form
    onSubmit={(event) => {
      event.preventDefault();
      onSend();
    }}
  >
    <TextField label="Name" />
    <Checkbox>Public</Checkbox>
    <Button type="submit">Send</Button>
  </form>
);

describe("the tools for controls", () => {
  test("set several controls in one call, and empty one", async () => {
    const operator = mount(() => form(() => {}));
    const controls = [
      { control: "Name", value: "Atlas" },
      { control: "Public", value: true },
    ];
    expect(await run(operator, "setControls", { controls })).toMatchObject({
      ok: true,
      changed: [
        { label: "Name", value: "Atlas" },
        { label: "Public", value: true },
      ],
    });
    expect((await run(operator, "setControls", {})).error).toMatch(/controls is required/);
    expect((await run(operator, "press", {})).error).toMatch(/control is required/);
  });

  test("send a form only through the tool that a person answers", async () => {
    const send = vi.fn();
    const operator = mount(() => form(send), { allow: () => true });
    expect((await run(operator, "press", { control: "Send" })).error).toMatch(/pressConsequential/);
    expect(send).not.toHaveBeenCalled();
    expect(await run(operator, "pressConsequential", { control: "Send" })).toMatchObject({
      ok: true,
    });
    expect(send).toHaveBeenCalledOnce();
  });
});

interface Registered {
  name: string;
  annotations?: Record<string, unknown>;
  naturalLanguageProperties?: { annotations: Record<string, unknown> };
  signal?: AbortSignal;
  execute: (input: object) => Promise<unknown>;
}

const host = (signalOf = (_: Registered, options?: { signal: AbortSignal }) => options?.signal) => {
  const tools = new Map<string, Registered>();
  const registerTool = async (tool: Registered, options?: { signal: AbortSignal }) => {
    if (tools.has(tool.name)) throw new DOMException(tool.name, "InvalidStateError");
    tools.set(tool.name, tool);
    signalOf(tool, options)?.addEventListener("abort", () => tools.delete(tool.name));
  };
  return { tools, api: { registerTool } };
};

const place = (holder: object, key: string, value: unknown) => {
  Object.defineProperty(holder, key, { value, configurable: true });
  cleanups.push(() => Reflect.deleteProperty(holder, key));
};

const places = {
  "window.toolManager": () => [window, "toolManager"],
  "document.modelContext": () => [document, "modelContext"],
  "navigator.modelContext": () => [navigator, "modelContext"],
} as const satisfies Record<string, () => readonly [object, string]>;

describe("WebMCP", () => {
  test.each(Object.entries(places))("offers the same list through %s", async (name, where) => {
    const { tools, api } = name === "window.toolManager" ? host(({ signal }) => signal) : host();
    const [holder, key] = where();
    place(holder, key, api);
    const { operator, value, withdraw } = withTitle();
    const disconnect = connectWebMcp(operator);
    const hints = (tool: string) => {
      const { annotations, naturalLanguageProperties } = tools.get(tool)!;
      return annotations ?? naturalLanguageProperties!.annotations;
    };
    expect("annotations" in tools.get("send")!).toBe(name !== "window.toolManager");
    expect(hints("peek")).toMatchObject({ effectHint: "none", readOnlyHint: true });
    expect(hints("rename")).toMatchObject({ effectHint: "modifies", readOnlyHint: false });
    expect(hints("send")).toMatchObject({
      effectHint: "consequential",
      consequentialHint: true,
      outputTrustHint: "untrusted",
      untrustedContentHint: true,
    });
    await tools.get("rename")!.execute({ title: "Atlas" });
    expect(value()).toBe("Atlas");
    expect(operator.changes.changes()[0]!.by.id).toBe("browser");
    withdraw();
    expect([...tools.keys()]).toEqual(["readScreen", "setControls", "press", "pressConsequential"]);
    disconnect();
    expect(tools.size).toBe(0);
  });

  test("leaves a tool registered when another one comes or goes", () => {
    const { tools, api } = host();
    place(document, "modelContext", api);
    const { operator } = withTitle();
    connectWebMcp(operator);
    const before = tools.get("rename");
    operator.offer({
      look: defineAction({ summary: "Look", inputs: {}, effect: "read" }, () => undefined),
    });
    expect(tools.has("look")).toBe(true);
    expect(tools.get("rename")).toBe(before);
  });

  test("refuses a call through a registration that was replaced or withdrawn", async () => {
    const { tools, api } = host();
    place(document, "modelContext", api);
    const { operator } = withTitle();
    connectWebMcp(operator);
    const offer = (summary: string, act: () => void) =>
      operator.offer({ archive: defineAction({ summary, inputs: {}, effect: "read" }, act) });
    const [first, second] = [vi.fn(), vi.fn()];
    const withdraw = offer("Archive the draft", first);
    const old = tools.get("archive")!;
    withdraw();
    expect(await old.execute({})).toMatchObject({ ok: false });
    offer("Archive everything", second);
    expect(await old.execute({})).toMatchObject({ ok: false });
    expect([first, second].map(({ mock }) => mock.calls.length)).toEqual([0, 0]);
    expect(await tools.get("archive")!.execute({})).toMatchObject({ ok: true });
    expect(second).toHaveBeenCalledOnce();
  });

  test("stops a call that waits when the app disconnects, and disconnects with the operator", async () => {
    const { tools, api } = host();
    place(document, "modelContext", api);
    const answer = Promise.withResolvers<boolean>();
    const { operator, send } = withTitle({ allow: () => answer.promise });
    const disconnect = connectWebMcp(operator);
    const sending = tools.get("send")!.execute({});
    disconnect();
    answer.resolve(true);
    expect(await sending).toMatchObject({ ok: false });
    expect(send).not.toHaveBeenCalled();
    connectWebMcp(operator);
    expect(tools.size).toBe(7);
    operator.destroy();
    expect(tools.size).toBe(0);
  });

  test("reports a tool that the browser refuses, and does nothing without WebMCP", async () => {
    const { operator } = withTitle();
    expect(connectWebMcp(operator)).not.toThrow();
    place(document, "modelContext", {
      registerTool: () => Promise.reject(new DOMException("No", "NotAllowedError")),
    });
    const onError = vi.fn();
    connectWebMcp(operator, { onError });
    await expect.poll(() => onError.mock.calls.length).toBe(7);
  });
});
