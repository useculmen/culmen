import { expect, onTestFinished, test, vi } from "vitest";
import type { Operator } from "../bridge/index.ts";
import { createOffers } from "../bridge/offers.ts";
import { createStagedChanges, type WriteResult } from "../operate/staged.ts";
import { createFormSession, defineFields, type FormSessionOptions } from "./index.ts";

const fields = defineFields([
  {
    name: "email",
    label: "Work email",
    type: "email",
    required: true,
    description: "For the answer.",
  },
  { name: "team", label: "Team", type: "choice", options: ["Design", "Platform"], required: true },
  { name: "days", label: "Days", type: "choices", options: ["mon", "tue"] },
  { name: "leave", label: "Leave", type: "date-range" },
  { name: "secret", label: "Password", type: "password" },
  { name: "files", label: "Files", type: "custom" },
  {
    name: "stops",
    label: "Stops",
    type: "list",
    fields: [{ name: "city", label: "City", type: "text", required: true }],
  },
]);

type Fields = typeof fields;
type Options = FormSessionOptions<Fields>;

const createOperator = () => {
  const changes = createStagedChanges({
    write: async (writes) => {
      const results: WriteResult[] = [];
      for (const write of writes) results.push((await offers.restore(write))!);
      return results;
    },
  });
  const offers = createOffers({
    onWrite: () => undefined,
    onChange: (change) => changes.record([change]),
  });
  const by = { kind: "agent", id: "helper" } as const;
  const { signal } = new AbortController();
  return {
    changes,
    offer: offers.offer,
    tools: () => offers.tools(by, () => Promise.resolve(), signal),
  };
};

const open = async (given: Partial<Options> = {}) => {
  const onSave = vi.fn<Options["onSave"]>();
  let options: Options = { fields, onSave, ...given };
  const session = createFormSession<Fields>(() => options);
  const operator = createOperator();
  const withdraw = session.offer(operator, { noun: "LeaveRequest" });
  await vi.waitFor(() => expect(operator.tools().length).toBeGreaterThan(0));
  const call = (name: string, input: Record<string, unknown> = {}) => {
    const tool = operator.tools().find((one) => one.name === name);
    if (!tool) throw new Error(`${name} is not offered.`);
    return tool.run(input);
  };
  return {
    session,
    onSave,
    operator,
    withdraw,
    call,
    tools: operator.tools,
    follow: (next: Partial<Options>) => {
      options = { ...options, ...next };
      session.follow(options);
    },
  };
};

test("offers read, fill and send, without passwords and custom fields", async () => {
  const { tools } = await open();
  expect(tools().map(({ name, effect }) => [name, effect])).toEqual([
    ["readLeaveRequest", "read"],
    ["fillLeaveRequest", "change"],
    ["sendLeaveRequest", "consequential"],
  ]);
  const { properties } = tools()[1]!.inputSchema as { properties: Record<string, object> };
  expect(Object.keys(properties)).toEqual(["email", "team", "days", "leave", "stops"]);
  expect(properties["team"]).toMatchObject({ enum: ["Design", "Platform"] });
  expect(properties["email"]).toMatchObject({
    description: "Work email. For the answer. An email address. Required before it is sent",
  });
});

test("fills each field as the agent's change, which the person can undo", async () => {
  const onValuesChange = vi.fn<NonNullable<Options["onValuesChange"]>>();
  const { session, operator, call } = await open({ onValuesChange });
  const result = await call("fillLeaveRequest", {
    team: "Platform",
    leave: ["2026-10-14", "2026-10-22"],
    stops: [{ city: "Rome" }],
  });
  expect(result).toMatchObject({
    ok: true,
    result: { problems: ["Work email: Enter an answer"] },
    changed: [{ label: "Team" }, { label: "Leave" }, { label: "Stops" }],
  });
  expect(onValuesChange.mock.calls[0]![1]).toMatchObject({ source: "agent", agentId: "helper" });
  expect(session.read().values).toMatchObject({ team: "Platform", stops: [{ city: "Rome" }] });
  await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
  expect(session.read().isDirty).toBe(false);
});

test("fills nothing in when one value is wrong, and says why", async () => {
  const { session, call } = await open();
  const result = await call("fillLeaveRequest", {
    team: "Design",
    email: "ada",
    days: ["wed"],
    leave: ["2026-10-22"],
    stops: [{ city: "" }],
  });
  expect(result).toMatchObject({ ok: false });
  expect(result.error).toBe(
    "Nothing was filled in. email: Enter an email address, like name@example.com. days: Choose an answer. leave: Choose the first and the last day. stops.0.city: Enter an answer",
  );
  expect(session.read().isDirty).toBe(false);
});

test("leaves the field alone that a person is typing in", async () => {
  const { session, call } = await open();
  session.type("email", "ad");
  const fill = { email: "bot@b.co", team: "Design" };
  expect(await call("fillLeaveRequest", fill)).toMatchObject({
    ok: true,
    result: { refused: ["A person is typing in Work email."] },
  });
  expect(session.read().values).toMatchObject({ email: "ad", team: "Design" });
  session.blur("email");
  await call("fillLeaveRequest", fill);
  expect(session.field("email")!.text).toBe("bot@b.co");
});

test("leaves the field alone that a person fills in an app's own control", async () => {
  const { session, call } = await open();
  session.change("email", "ad");
  await call("fillLeaveRequest", { email: "bot@b.co" });
  expect(session.field("email")!.text).toBe("ad");
});

test("reads the answers, and names what is left to the person", async () => {
  const { session, call } = await open({ defaultValues: { email: "ada@b.co" } });
  session.type("secret", "hunter2");
  const { result } = await call("readLeaveRequest");
  expect(result).toEqual({
    answers: { email: "ada@b.co" },
    problems: ["Team: Choose an answer"],
    unsaved: ["secret"],
    status: "idle",
    onlyThePersonFills: ["Password", "Files"],
  });
});

test("sends only a complete form, and does not mark the person's fields", async () => {
  const { session, onSave, call } = await open({ defaultValues: { email: "ada@b.co" } });
  expect(await call("sendLeaveRequest")).toMatchObject({
    ok: false,
    error: "Team: Choose an answer",
  });
  expect(session.read()).toMatchObject({ problems: [], attempt: 0 });
  session.change("team", "Design");
  expect(await call("sendLeaveRequest")).toMatchObject({ ok: true });
  expect(onSave).toHaveBeenCalledTimes(1);
});

test("tells the agent what the server refused", async () => {
  const { session, call, follow } = await open({
    defaultValues: { email: "ada@b.co", team: "Design" },
    onSave: () => Promise.resolve({ errors: [{ field: "email", message: "Taken" }] }),
  });
  expect(await call("sendLeaveRequest")).toMatchObject({ ok: false, error: "Taken" });
  expect(session.read()).toMatchObject({ attempt: 0, problems: [{ field: "email" }] });
  follow({ check: () => ({ team: "Full" }) });
  expect(await call("sendLeaveRequest")).toMatchObject({ ok: false, error: "Full" });
  follow({ disabled: true });
  expect(await call("sendLeaveRequest")).toMatchObject({ error: "The form is disabled." });
});

test("saves what the agent fills in when the form saves by itself, and offers no send", async () => {
  const { tools, onSave, call } = await open({
    saveOn: "change",
    defaultValues: { email: "ada@b.co", team: "Design" },
  });
  expect(tools().map(({ name }) => name)).not.toContain("sendLeaveRequest");
  await call("fillLeaveRequest", { email: "bo@b.co" });
  expect(onSave.mock.calls[0]).toMatchObject([{ email: "bo@b.co" }, { changed: ["email"] }]);
});

test("offers the new fields when they change, and nothing once it is over", async () => {
  const { tools, follow, withdraw } = await open();
  follow({ fields: [fields[0]] as unknown as Fields });
  expect(Object.keys((tools()[1]!.inputSchema as { properties: object }).properties)).toEqual([
    "email",
  ]);
  withdraw();
  expect(tools()).toEqual([]);
});

test("offers nothing when the form closed before the tools were ready", async () => {
  const session = createFormSession<Fields>(() => ({ fields, onSave: () => undefined }));
  const offer = vi.fn<Operator["offer"]>(() => () => undefined);
  session.offer({ offer })();
  await import("./agent.ts");
  await Promise.resolve();
  expect(offer).not.toHaveBeenCalled();
});

test("says how to tell two forms on one screen apart", async () => {
  const report = vi.fn();
  vi.stubGlobal("reportError", report);
  onTestFinished(() => void vi.unstubAllGlobals());
  const { operator } = await open();
  createFormSession<Fields>(() => ({ fields, onSave: () => undefined })).offer(operator, {
    noun: "LeaveRequest",
  });
  await vi.waitFor(() => expect(report).toHaveBeenCalled());
  expect(String(report.mock.calls[0]![0])).toContain("Give each form its own short actionNoun.");
});
