import { createOffers } from "../bridge/offers.ts";
import { describe, expect, test, vi } from "vitest";
import {
  accessGroups,
  accessOffers,
  checkEmails,
  checkInvitation,
  createAccessSession,
  entryState,
  needsConfirm,
  onlyOwner,
  readEmails,
  roleChoices,
  type AccessEntry,
  type AccessOutcome,
} from "./index.ts";

const roles = ["owner", "editor", "viewer"].map((value) => ({ value, label: value }));

const person = (name: string, role = "editor", more: Partial<AccessEntry> = {}): AccessEntry => ({
  id: name,
  kind: "person",
  name,
  email: `${name}@acme.io`,
  role,
  ...more,
});

describe("readEmails", () => {
  test.each([
    [
      "a@b.co, c@d.co;e@f.co\tg@h.co\ni@j.co k@l.co",
      ["a@b.co", "c@d.co", "e@f.co", "g@h.co", "i@j.co", "k@l.co"],
    ],
    ['"Reed, Silas" <silas@b.co>, Okafor, Ada <ada@b.co>', ["silas@b.co", "ada@b.co"]],
    ["Ada ada@b.co", ["ada@b.co"]],
    ["Ada@b.co ada@B.co", ["Ada@b.co"]],
    ["nobody, <>, ", ["nobody"]],
  ])("%j", (text, emails) => {
    expect(readEmails(text)).toEqual(emails);
  });

  test("reads fifty pasted addresses", () => {
    const text = Array.from({ length: 50 }, (_, index) => `Person ${index} <p${index}@b.co>`);
    expect(readEmails(text.join("; "))).toHaveLength(50);
  });
});

test("checkEmails names what cannot be sent, what is outside and how many are too many", () => {
  const entries = [person("ada"), person("omar", "viewer", { kind: "invitation" })];
  const emails = [
    "ADA@acme.io",
    "omar@acme.io",
    "x@y",
    "mi\u200Ba@acme.io",
    "kim@eu.acme.io",
    "jo@Acme.io",
  ];
  const { problems, outside, over } = checkEmails(emails, {
    entries,
    domains: ["acme.io"],
    most: 4,
  });
  expect(problems.map(({ reason }) => reason)).toEqual([
    "has-access",
    "invited",
    "invalid",
    "invalid",
  ]);
  expect(outside).toEqual(["kim@eu.acme.io"]);
  expect(over).toBe(2);
});

test("accessGroups puts you first, then people by name, and the newest invitation first", () => {
  const invited = (name: string, sentAt: string) =>
    person(name, "viewer", { kind: "invitation", sentAt });
  const { people, invitations } = accessGroups([
    invited("old", "2026-01-01"),
    person("zoe"),
    invited("new", "2026-02-01"),
    person("bo"),
    person("you", "viewer", { isYou: true }),
  ]);
  expect(people.map(({ id }) => id)).toEqual(["you", "bo", "zoe"]);
  expect(invitations.map(({ id }) => id)).toEqual(["new", "old"]);
});

const values = (entry: AccessEntry, isOnlyOwner = false) =>
  roleChoices(entry, roles, { ownerRole: "owner", isOnlyOwner }).map(({ value }) => value);

test("roleChoices leaves out what this person may not give", () => {
  expect(values(person("ada"))).toEqual(["owner", "editor", "viewer"]);
  expect(values(person("ada", "owner"), true)).toEqual([]);
  expect(values(person("ada", "owner", { roles: ["viewer"] }))).toEqual(["owner", "viewer"]);
  expect(values(person("ada", "owner", { roles: [] }))).toEqual([]);
  expect(values(person("ada", "editor", { setBy: "Acme" }))).toEqual([]);
  expect(values(person("ada", "editor", { kind: "invitation" }))).toEqual(["editor", "viewer"]);
});

test("an invitation does not count as an owner", () => {
  const owners = [person("ada", "owner"), person("bo", "owner", { kind: "invitation" })];
  expect(onlyOwner(owners, "owner")).toBe("ada");
  expect(onlyOwner([...owners, person("cy", "owner")], "owner")).toBeUndefined();
  expect(onlyOwner([person("ada")], undefined)).toBeUndefined();
});

test("an owner on the way out, or a role not yet saved, does not count as an owner", () => {
  const owners = [person("ada", "owner"), person("bo", "owner"), person("cy")];
  const running = (id: string, value: { value?: string; isLeaving?: boolean }) =>
    onlyOwner(owners, "owner", new Map([[id, value]]));
  expect(running("ada", { value: "editor" })).toBe("bo");
  expect(running("ada", { isLeaving: true })).toBe("bo");
  expect(running("ada", {})).toBeUndefined();
  expect(onlyOwner(owners.slice(1), "owner", new Map([["cy", { value: "owner" }]]))).toBe("bo");
});

test("asks only before you lower or remove yourself", () => {
  const you = person("you", "editor", { isYou: true });
  expect(needsConfirm(you, { kind: "remove" }, roles)).toBe(true);
  expect(needsConfirm(you, { kind: "role", role: "viewer" }, roles)).toBe(true);
  expect(needsConfirm(you, { kind: "role", role: "owner" }, roles)).toBe(false);
  expect(needsConfirm(person("ada"), { kind: "remove" }, roles)).toBe(false);
});

test("a removal that waits is not replaced by a later change", async () => {
  const outcomes: AccessOutcome[] = [];
  const session = createAccessSession((outcome) => outcomes.push(outcome));
  const sent = vi.fn();
  const step = (kind: "set" | "remove") => ({
    kind,
    name: "Ada",
    send: () => {
      sent(kind);
      return Promise.resolve();
    },
  });
  session.change("ada", step("set"));
  session.change("ada", step("remove"));
  session.change("ada", step("set"));
  await vi.waitFor(() => expect(outcomes).toEqual([{ kind: "removed", name: "Ada" }]));
  expect(sent.mock.calls.flat()).toEqual(["set", "remove"]);
  expect(entryState(session.read(), "ada")).toEqual({});
});

test("a refusal goes with its entry, and a resend does not replace a waiting change", async () => {
  const session = createAccessSession(() => {});
  const onKept = vi.fn();
  session.change("ada", {
    kind: "remove",
    name: "Ada",
    send: () => ({ error: "No" }),
    onKept,
  });
  expect(onKept).toHaveBeenCalledOnce();
  expect(entryState(session.read(), "ada").refusal).toEqual({ message: "No" });
  session.keepOnly([]);
  expect(entryState(session.read(), "ada")).toEqual({});
  const sent: string[] = [];
  const step = (kind: "set" | "resend", value: string) => ({
    kind,
    name: "Bo",
    send: () => {
      sent.push(value);
      return Promise.resolve();
    },
  });
  session.change("bo", step("set", "editor"));
  session.change("bo", step("set", "viewer"));
  session.change("bo", step("resend", "resend"));
  await vi.waitFor(() => expect(entryState(session.read(), "bo")).toEqual({}));
  expect(sent).toEqual(["editor", "viewer"]);
});

test("two agent drafts at once keep both addresses, and a list that loads says so", async () => {
  const session = createAccessSession(() => {});
  session.follow({ entries: [], roles, status: "running" });
  const offers = createOffers({ onWrite: () => {}, onChange: () => {} });
  offers.offer(accessOffers(session, { label: "Team", canInvite: true }));
  const tools = offers.tools(
    { kind: "agent", id: "planner" },
    () => Promise.resolve(),
    new AbortController().signal,
  );
  const run = (name: string, input = {}) => tools.find((tool) => tool.name === name)!.run(input);
  await Promise.all(["a@x.io", "b@x.io"].map((email) => run("draftInvite", { emails: [email] })));
  expect(session.read().emails).toEqual(["a@x.io", "b@x.io"]);
  expect(await run("readAccess")).toMatchObject({ result: { status: "running", entries: [] } });
});

test("a refused resend is said while a role change waits behind it", async () => {
  const outcomes: AccessOutcome[] = [];
  const session = createAccessSession((outcome) => outcomes.push(outcome));
  session.change("omar", {
    kind: "resend",
    name: "Omar",
    send: () => Promise.resolve({ error: "Too soon" }),
  });
  session.change("omar", { kind: "set", name: "Omar", value: "editor", send: async () => {} });
  await vi.waitFor(() => expect(entryState(session.read(), "omar")).toEqual({}));
  expect(outcomes).toEqual([{ kind: "refused", refusal: { message: "Too soon" } }]);
});

test("a second invitation waits for the first, and a running change outlives its entry", async () => {
  const session = createAccessSession(() => {}, ["mia@acme.io"]);
  let answer!: () => void;
  const running = new Promise<void>((resolve) => {
    answer = resolve;
  });
  const send = vi.fn(() => running);
  expect(session.invite(send)).toBe("sending");
  expect(session.invite(send)).toBe("busy");
  expect(send).toHaveBeenCalledOnce();
  session.follow({ entries: [person("mia")], roles });
  expect(checkInvitation(session.read(), session.given()).problems).toEqual([]);
  session.change("ada", { kind: "remove", name: "Ada", send });
  session.keepOnly([]);
  expect(entryState(session.read(), "ada").isLeaving).toBe(true);
  answer();
  await vi.waitFor(() => expect(session.read().isSending).toBe(false));
  expect(entryState(session.read(), "ada")).toEqual({});
});

test("edited addresses replace the old ones, and added text is read as a list", () => {
  const session = createAccessSession(() => {}, ["a@x.io", "b@x.io"]);
  session.write(["a@x.io", "b@x.io", "Cy <c@x.io>; d@x.io"]);
  expect(session.read().emails).toEqual(["a@x.io", "b@x.io", "c@x.io", "d@x.io"]);
  session.write(["b@x.io", "d@x.io"]);
  expect(session.read().emails).toEqual(["b@x.io", "d@x.io"]);
});
