import { describe, expect, onTestFinished, test, vi } from "vitest";
import { translateGroup } from "../../translate.ts";
import { createOffers } from "../bridge/offers.ts";
import {
  choiceKey,
  createChanges,
  createNotificationSession,
  describeArrivals,
  describeTrigger,
  notificationCenterMessages,
  notificationGroups,
  notificationOffers,
  notificationSettingsOffers,
  splitArrivals,
  topicGroups,
  type NotificationAnswer,
  type NotificationItem,
  type NotificationTopic,
} from "./index.ts";

const t = translateGroup(notificationCenterMessages, "en");

const item = (id: string, more: Partial<NotificationItem> = {}): NotificationItem => ({
  id,
  title: `Title ${id}`,
  time: "2026-03-12T11:05:00Z",
  isUnread: true,
  ...more,
});

const items = (...ids: string[]) => ids.map((id) => item(id));

const idsOf = (given: readonly NotificationItem[]) => given.map(({ id }) => id);

const later = () => Promise.withResolvers<void | { error: string }>();

const settled = () => new Promise<void>((resolve) => setTimeout(resolve));

const muteErrors = () => {
  const report = vi.fn();
  vi.stubGlobal("reportError", report);
  onTestFinished(() => void vi.unstubAllGlobals());
  return report;
};

describe("createChanges", () => {
  test("shows a change while it runs and leaves the rest to the app", async () => {
    const changes = createChanges<boolean>(() => {});
    const { promise, resolve } = later();
    const outcome = changes.run("a", true, () => promise);
    expect(changes.read().get("a")).toEqual({ value: true, isRunning: true });
    resolve();
    expect(await outcome).toBe("saved");
    expect(changes.read().size).toBe(0);
  });

  test("never shows a change that is answered at once", () => {
    const changes = createChanges<boolean>(() => {});
    const listener = vi.fn();
    changes.subscribe(listener);
    void changes.run("a", true, () => {});
    expect(listener).not.toHaveBeenCalled();
  });

  test.each([
    ["an error", () => ({ error: "Not allowed" }), { message: "Not allowed" }],
    ["a promise of an error", async () => ({ error: "Offline" }), { message: "Offline" }],
    ["a rejection", () => Promise.reject(new Error("500")), {}],
    [
      "a throw",
      () => {
        throw new Error("broken");
      },
      {},
    ],
  ])("takes back a change after %s, with the reason", async (_, send, refusal) => {
    muteErrors();
    const onRefused = vi.fn();
    const changes = createChanges<boolean>(onRefused);
    expect(await changes.run("a", true, send as () => NotificationAnswer)).toEqual(refusal);
    expect(changes.read().get("a")).toEqual({ refusal });
    expect(onRefused).toHaveBeenCalledExactlyOnceWith(refusal);
    await changes.run("a", true, () => {});
    expect(changes.read().size).toBe(0);
  });

  test("sends one change of a key at a time, and only the newest of those that wait", async () => {
    const changes = createChanges<number>(() => {});
    const first = later();
    const send = vi.fn(() => {});
    const skipped = vi.fn(() => {});
    void changes.run("a", 1, () => first.promise);
    const dropped = changes.run("a", 2, skipped);
    const last = changes.run("a", 3, send);
    expect(await dropped).toBe("canceled");
    expect(changes.read().get("a")).toEqual({ value: 3, isRunning: true });
    expect(send).not.toHaveBeenCalled();
    first.resolve({ error: "Too late" });
    expect(await last).toBe("saved");
    expect(skipped).not.toHaveBeenCalled();
    expect(changes.read().size).toBe(0);
  });

  test("keeps a running change of a row that left, and forgets its reason", async () => {
    const changes = createChanges<boolean>(() => {});
    const { promise, resolve } = later();
    const outcome = changes.run("a", true, () => promise);
    changes.keepOnly([]);
    expect(changes.read().get("a")?.isRunning).toBe(true);
    resolve({ error: "Gone" });
    await outcome;
    changes.keepOnly([]);
    expect(changes.read().size).toBe(0);
  });
});

describe("arrivals", () => {
  test("wait in front of the rows that show, while older ones join at the end", () => {
    const { waiting, shown } = splitArrivals(items("d", "c", "b", "a", "z"), new Set(["b", "a"]));
    expect([idsOf(waiting), idsOf(shown)]).toEqual([
      ["d", "c"],
      ["b", "a", "z"],
    ]);
  });

  test("show when nothing is held, when the list was empty and when every row left", () => {
    for (const known of [undefined, new Set<string>(), new Set(["gone"])])
      expect(splitArrivals(items("b", "a"), known).waiting).toEqual([]);
  });

  test("are told once and only when unread, and never on the first load", () => {
    const session = createNotificationSession(() => {});
    expect(session.follow([], "running")).toEqual([]);
    expect(session.follow(items("b", "a"))).toEqual([]);
    expect(idsOf(session.follow(items("d", "c", "b", "a", "z")))).toEqual(["d", "c"]);
    expect(session.follow(items("d", "c", "b", "a", "z"))).toEqual([]);
    expect(session.follow([item("e", { isUnread: false }), ...items("d")])).toEqual([]);
  });

  test("the first one in an empty list is told", () => {
    const session = createNotificationSession(() => {});
    session.follow([]);
    expect(idsOf(session.follow(items("a")))).toEqual(["a"]);
  });

  test("an older page that joined stays when the rows before it leave", () => {
    const session = createNotificationSession(() => {});
    session.hold(items("b"));
    session.follow(items("b", "a", "z"));
    expect(splitArrivals(items("a", "z"), session.read().held).waiting).toEqual([]);
    expect(idsOf(splitArrivals(items("c", "a", "z"), session.read().held).waiting)).toEqual(["c"]);
  });

  test("are told by title, or by how many", () => {
    expect(describeArrivals(items("a"), t)).toBe("Title a");
    expect(describeArrivals(items("a", "b"), t)).toBe("2 new notifications");
  });
});

describe("the count", () => {
  test("follows the app and the changes that run", async () => {
    const session = createNotificationSession(() => {});
    const given = [...items("b", "a"), item("read", { isUnread: false })];
    expect(session.unread(given)).toBe(2);
    expect(session.unread(given, 140)).toBe(140);
    const { promise, resolve } = later();
    const outcome = session.setUnread("a", false, () => promise);
    expect(session.unread(given, 140)).toBe(139);
    void session.setUnread("read", true, () => promise);
    expect(session.unread(given, 140)).toBe(140);
    resolve({ error: "No" });
    await outcome;
    expect(session.unread(given, 140)).toBe(140);
  });

  test("is never lower than the unread rows", () => {
    const session = createNotificationSession(() => {});
    expect(session.unread(items("b", "a"), 1)).toBe(2);
  });

  test("keeps what arrives while all are marked, and comes back when that is refused", async () => {
    const session = createNotificationSession(() => {});
    const { promise, resolve } = later();
    const outcome = session.readAll(items("b", "a"), () => promise);
    expect(session.readAll(items("b", "a"), () => {})).toBeUndefined();
    const now = items("c", "b", "a", "z");
    expect(session.unread(now, 141)).toBe(1);
    expect(session.itemStates(now).get("c")!.isUnread).toBe(true);
    expect(session.itemStates(now).get("z")!.isUnread).toBe(false);
    resolve({ error: "No" });
    await outcome;
    expect(session.unread(now, 141)).toBe(141);
    expect(session.read().readAll).toEqual({ refusal: { message: "No" } });
  });

  test("names the button with the exact number", () => {
    expect(describeTrigger("Notifications", 0, t)).toBe("Notifications");
    expect(describeTrigger("Notifications", 1400, t)).toBe("Notifications: 1,400 unread");
  });
});

describe("marking all beside other changes", () => {
  test("waits for a change that runs, drops one that waits, and goes before a later one", async () => {
    const session = createNotificationSession(() => {});
    const sent: string[] = [];
    const first = later();
    const all = later();
    const send = (what: string, answer?: Promise<void | { error: string }>) => () => {
      sent.push(what);
      return answer;
    };
    void session.setUnread("a", false, send("read a", first.promise));
    void session.setUnread("a", true, send("dropped"));
    void session.readAll(items("b", "a"), send("read all", all.promise));
    expect(session.unread(items("b", "a"))).toBe(0);
    await settled();
    expect(sent).toEqual(["read a"]);
    first.resolve();
    await settled();
    expect(sent).toEqual(["read a", "read all"]);
    void session.setUnread("b", true, send("unread b"));
    expect(session.unread(items("b", "a"))).toBe(1);
    await settled();
    expect(sent).toEqual(["read a", "read all"]);
    all.resolve();
    await settled();
    expect(sent).toEqual(["read a", "read all", "unread b"]);
  });

  test("clears the reasons that it settles", async () => {
    const session = createNotificationSession(() => {});
    await session.setUnread("a", false, () => ({ error: "Offline" }));
    session.act("a", "join", () => ({ error: "Full" }));
    expect(session.itemStates(items("a")).get("a")!.refusal).toEqual({ message: "Full" });
    await session.setUnread("a", false, () => ({ error: "Offline" }));
    expect(session.itemStates(items("a")).get("a")!.refusal).toEqual({ message: "Offline" });
    await session.readAll(items("a"), () => ({ error: "No" }));
    session.follow([item("a", { isUnread: false })]);
    expect(session.read().readAll).toBeUndefined();
    await session.readAll(items("a"), () => {});
    expect(session.itemStates(items("a")).get("a")!.refusal).toBeUndefined();
  });
});

test("one action of a row runs at a time, beside a change of its read state", async () => {
  const session = createNotificationSession(() => {});
  const { promise, resolve } = later();
  const again = vi.fn(() => {});
  session.act("a", "accept", () => promise);
  session.act("a", "decline", again);
  void session.setUnread("a", false, () => {});
  expect(again).not.toHaveBeenCalled();
  expect(session.itemStates(items("a")).get("a")).toMatchObject({
    isBusy: true,
    running: "accept",
  });
  resolve({ error: "Full" });
  await settled();
  expect(session.itemStates(items("a")).get("a")).toMatchObject({
    isBusy: false,
    refusal: { message: "Full" },
  });
});

test("groups by the day in the time zone, each group with its own key", () => {
  const given = [
    item("a", { time: "2026-03-12T23:30:00Z" }),
    item("b", { time: "2026-03-12T10:00:00Z" }),
    item("c", { time: "2026-03-13T10:00:00Z" }),
  ];
  const groups = (timeZone: string) =>
    notificationGroups(given, { timeZone, locale: "en" }).map(({ key, dateTime }) => [
      key,
      dateTime,
    ]);
  expect(groups("UTC").map(([, day]) => day)).toEqual(["2026-03-12", "2026-03-13"]);
  const berlin = groups("Europe/Berlin");
  expect(berlin.map(([, day]) => day)).toEqual(["2026-03-13", "2026-03-12", "2026-03-13"]);
  expect(new Set(berlin.map(([key]) => key)).size).toBe(3);
});

const topics: NotificationTopic[] = [
  { id: "mentions", label: "Mentions", group: "Chat", choices: [{ way: "email", isOn: true }] },
  { id: "news", label: "News", choices: [] },
  {
    id: "signin",
    label: "Sign-ins",
    group: "Chat",
    choices: [{ way: "email", isOn: true, fixed: "Always sent" }],
  },
];

test("groups topics by their group, in the order given", () => {
  expect(topicGroups(topics).map(({ label, topics: own }) => [label, own.length])).toEqual([
    ["Chat", 2],
    [undefined, 1],
  ]);
});

describe("agents", () => {
  const by = { kind: "agent", id: "helper" } as const;
  const setUp = (given: NotificationItem[], refuse?: string) => {
    let all = given;
    const session = createNotificationSession(() => {});
    const recorded: { target: string; key: string; before: unknown; after: unknown }[] = [];
    const offers = createOffers({ onWrite: () => {}, onChange: (made) => recorded.push(made) });
    const setUnread = vi.fn((id: string, isUnread: boolean) =>
      session.setUnread(id, isUnread, async () => {
        await settled();
        if (refuse === id) return { error: "Locked" };
        all = all.map((one) => (one.id === id ? { ...one, isUnread } : one));
      }),
    );
    offers.offer(
      notificationOffers(
        "Notifications",
        session,
        () => ({ items: all, unread: undefined, status: undefined, hasMore: false, setUnread }),
        { canMark: true },
      ),
    );
    const run = (name: string, input: Record<string, unknown> = {}) =>
      offers
        .tools(by, async () => {}, new AbortController().signal)
        .find((tool) => tool.name === name)!
        .run(input);
    const unread = () => idsOf(all.filter((one) => one.isUnread));
    return { offers, recorded, run, setUnread, unread };
  };

  test("read what is unread, with the exact count", async () => {
    const { run } = setUp([
      ...Array.from({ length: 60 }, (_, index) => item(String(index))),
      item("old", { isUnread: false }),
    ]);
    const { result } = (await run("readNotifications", { unreadOnly: true })) as unknown as {
      result: { unread: number; hasMore: boolean; notifications: unknown[] };
    };
    expect([result.unread, result.notifications.length, result.hasMore]).toEqual([60, 50, true]);
  });

  test("mark several as one change, which one undo takes back", async () => {
    const { offers, recorded, run, unread } = setUp(items("c", "b", "a"));
    expect(await run("markNotificationsRead", { ids: ["c", "a"] })).toMatchObject({ ok: true });
    await settled();
    expect(unread()).toEqual(["b"]);
    expect(recorded).toHaveLength(1);
    const [{ target, key, before, after }] = recorded as [(typeof recorded)[number]];
    expect(
      await offers.restore({ target, key, value: before, expected: after, reason: "undo", by }),
    ).toEqual({
      status: "saved",
    });
    await settled();
    expect(unread()).toEqual(["c", "b", "a"]);
  });

  test("mark at most 50 at a time", async () => {
    const ids = Array.from({ length: 51 }, (_, index) => `n${index}`);
    const { run, unread } = setUp(items(...ids));
    expect(await run("markNotificationsRead", { ids })).toMatchObject({
      ok: false,
      error: "Mark at most 50 at a time.",
    });
    expect(unread()).toHaveLength(51);
    expect(await run("markNotificationsRead", { ids: ids.slice(1) })).toMatchObject({ ok: true });
  });

  test("hear why the app refused, and which ids are not there", async () => {
    const { run, setUnread, unread } = setUp(items("b", "a"), "a");
    expect(await run("markNotificationsRead", { ids: ["a"] })).toMatchObject({
      ok: false,
      error: "Locked",
    });
    expect(unread()).toEqual(["b", "a"]);
    expect(await run("markNotificationsRead", { ids: ["b", "a"] })).toMatchObject({ ok: false });
    await settled();
    expect(unread()).toEqual(["b", "a"]);
    setUnread.mockClear();
    expect(await run("markNotificationsRead", { ids: ["a", "x"] })).toMatchObject({
      ok: false,
      error: "There is no x in the list.",
    });
    expect(setUnread).not.toHaveBeenCalled();
  });

  test("read the settings as the person sees them", async () => {
    const offers = createOffers({ onWrite: () => {}, onChange: () => {} });
    offers.offer(
      notificationSettingsOffers("Notifications", () => ({
        ways: [{ value: "email", label: "Email" }],
        topics,
        status: undefined,
        changes: new Map([[choiceKey("mentions", "email"), { value: false, isRunning: true }]]),
      })),
    );
    const [tool, ...rest] = offers.tools(by, async () => {}, new AbortController().signal);
    expect([tool!.name, tool!.effect, rest.length]).toEqual([
      "readNotificationSettings",
      "read",
      0,
    ]);
    expect(await tool!.run({})).toMatchObject({
      result: {
        topics: [
          { id: "mentions", ways: [{ way: "email", label: "Email", isOn: false }] },
          { id: "news", ways: [] },
          { id: "signin", ways: [{ isOn: true, fixed: "Always sent" }] },
        ],
      },
    });
  });
});
