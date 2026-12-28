import { sharedAnnouncer, type ChangeDetails, type LoadStatus } from "@culmen/core";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import type {
  LinkPressDetails,
  NotificationAnswer,
  NotificationItem,
} from "@culmen/core/engines/notifications";
import spec from "@culmen/core/specs/notification-center";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { manyNotifications, newNotifications, notifications } from "./samples/notifications.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export type NotificationCenterContract = Omit<StaticContract<typeof spec>, "children"> & {
  items: readonly NotificationItem[];
  unread?: number;
  status?: LoadStatus;
  onRetry?: () => void;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onOpen?: (id: string, details: LinkPressDetails) => void;
  onReadChange?: (id: string, isUnread: boolean, details: ChangeDetails) => NotificationAnswer;
  onReadAll?: (newest: string, details: ChangeDetails<"read-all-press">) => NotificationAnswer;
  onAction?: (
    id: string,
    action: string,
    details: ChangeDetails<"action-press">,
  ) => NotificationAnswer;
  settingsHref?: string;
  label?: string;
  timeZone?: string;
  headingLevel?: 2 | 3;
  defaultOpen?: boolean;
  operator?: Operator;
  actionNoun?: string;
};

export type RenderNotifications = (
  props: NotificationCenterContract,
  container: HTMLElement,
) => { dispose: () => void; set: (props: NotificationCenterContract) => void };

const ignore = () => {};

const button = (name: string) => page.getByRole("button", { name, exact: true });

const rows = () => [...document.querySelectorAll<HTMLElement>(".culmen-notification-center__item")];

const titles = () =>
  [...document.querySelectorAll(".culmen-notification-center__title")].map(
    ({ textContent }) => textContent,
  );

const unreadTitles = () =>
  rows()
    .filter((row) => row.matches("[data-unread]"))
    .map((row) => row.querySelector(".culmen-notification-center__title")!.textContent);

const trigger = () => document.querySelector<HTMLElement>(".culmen-notification-center__trigger")!;

const triggerName = () => trigger().querySelector(".culmen-visually-hidden")!.textContent;

const said = (pattern: RegExp) =>
  sharedAnnouncer()
    .history()
    .map(({ text }) => text)
    .filter((text) => pattern.test(text));

const days = () =>
  [...document.querySelectorAll(".culmen-notification-center__day time")].map((day) =>
    day.getAttribute("datetime"),
  );

const settled = () => new Promise<void>((resolve) => setTimeout(resolve, 30));

const plain = (id: string, more: Partial<NotificationItem> = {}): NotificationItem => ({
  id,
  title: `Title ${id}`,
  time: "2026-03-12T10:00:00Z",
  isUnread: true,
  href: `#${id}`,
  ...more,
});

const mute = () => vi.spyOn(globalThis, "reportError").mockImplementation(() => {});

export function describeNotificationCenter(
  render: RenderNotifications = () => ({ dispose: ignore, set: ignore }),
  renderCenter?: RenderNotifications,
) {
  const drawSpec = renderMarkup(spec);
  const expected = ({ class: className }: NotificationCenterContract, container: HTMLElement) =>
    drawSpec(className ? { class: className } : {}, container);
  const mount = describeStatic(
    spec,
    renderCenter
      ? (props: NotificationCenterContract, container) =>
          render(
            {
              onReadChange: ignore,
              onReadAll: ignore,
              onAction: ignore,
              onLoadMore: ignore,
              hasMore: true,
              settingsHref: "#settings",
              ...props,
            },
            container,
          ).dispose
      : expected,
    { items: notifications.slice(0, 3) },
    expected,
  );

  describe("NotificationCenter", () => {
    test("says in words what is unread", () => {
      const root = mount();
      expect(
        [...root.querySelectorAll(".culmen-notification-center__item[data-unread]")].map(
          (row) => row.querySelector(".culmen-visually-hidden")!.textContent,
        ),
      ).toEqual([", Unread", ", Unread"]);
    });

    test("keeps a long title and its buttons inside a phone screen", () => {
      const root = mount();
      root.style.inlineSize = "18rem";
      for (const title of root.querySelectorAll(".culmen-notification-center__title"))
        title.textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
  });

  if (!renderCenter) return;

  const drawn: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of drawn.splice(0)) dispose();
    vi.restoreAllMocks();
  });

  const show = (first: NotificationCenterContract, draw = render) => {
    document.body.classList.add("culmen");
    const host = document.body.appendChild(document.createElement("main"));
    const { dispose, set } = draw(first, host);
    drawn.push(dispose);
    let props = first;
    return (next: Partial<NotificationCenterContract>) => {
      props = { ...props, ...next };
      set(props);
    };
  };

  const serve = (
    first: readonly NotificationItem[],
    more: Partial<NotificationCenterContract> = {},
    draw = render,
  ) => {
    let items = first;
    const update = show(
      {
        items,
        onReadChange: (id, isUnread) =>
          setItems(items.map((item) => (item.id === id ? { ...item, isUnread } : item))),
        onReadAll: (newest) => {
          const at = items.findIndex(({ id }) => id === newest);
          setItems(items.map((item, index) => (index < at ? item : { ...item, isUnread: false })));
        },
        ...more,
      },
      draw,
    );
    const setItems = (next: readonly NotificationItem[]) => {
      items = next;
      update({ items });
    };
    return { setItems, update, read: () => items };
  };

  describe("NotificationCenter in the header", () => {
    test("counts what is unread, and opening it marks nothing", async () => {
      const onReadChange = vi.fn();
      const update = show({ items: notifications, onReadChange }, renderCenter);
      expect(triggerName()).toBe("Notifications: 2 unread");
      update({ unread: 140 });
      await expect.poll(triggerName).toBe("Notifications: 140 unread");
      expect(document.querySelector(".culmen-notification-center__count")!.textContent).toBe("99+");
      await userEvent.click(trigger());
      await expect.element(page.getByRole("dialog", { name: "Notifications" })).toBeVisible();
      await expectNoAxeViolations();
      expect(onReadChange).not.toHaveBeenCalled();
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(trigger());
      update({ unread: 0, items: notifications.slice(2) });
      await expect.poll(triggerName).toBe("Notifications");
      expect(document.querySelector(".culmen-notification-center__count")).toBeNull();
    });

    test("a link marks its notification as read and closes the list", async () => {
      const onOpen = vi.fn((_: string, { event }: LinkPressDetails) => event.preventDefault());
      const { read } = serve(notifications, { onOpen }, renderCenter);
      await userEvent.click(trigger());
      await userEvent.click(page.getByRole("link", { name: /Omar Haddad mentioned you/ }));
      expect(onOpen).toHaveBeenCalledExactlyOnceWith(
        "mention",
        expect.objectContaining({ reason: "link-press" }),
      );
      expect(read()[0]!.isUnread).toBe(false);
      await expect.poll(triggerName).toBe("Notifications: 1 unread");
      await expect.poll(() => document.querySelector(".culmen-notification-center")).toBeNull();
    });

    test("a bell and a list on one page say one arrival once, and several by how many", async () => {
      const bell = serve(notifications, {}, renderCenter);
      const list = serve(notifications, { label: "All notifications" });
      await settled();
      const one = [plain("solo", { title: "Solo arrival" }), ...notifications];
      bell.setItems(one);
      list.setItems(one);
      await expect.poll(() => said(/Solo arrival/), { timeout: 12_000 }).toHaveLength(1);
      const several = [plain("x1"), plain("x2"), plain("x3"), ...one];
      bell.setItems(several);
      list.setItems(several);
      await expect.poll(() => said(/3 new notifications/), { timeout: 12_000 }).toHaveLength(1);
    });
  });

  describe("NotificationCenter.List behavior", () => {
    test("what arrives waits behind a button that shows it and moves focus to it", async () => {
      const { setItems } = serve(notifications);
      await settled();
      const before = titles();
      setItems([...newNotifications, ...notifications]);
      await expect.element(button("Show 2 new")).toBeVisible();
      expect(titles()).toEqual(before);
      await userEvent.click(button("Show 2 new"));
      expect(titles()).toEqual([...newNotifications.map(({ title }) => title), ...before]);
      expect(document.activeElement).toBe(rows()[0]!.querySelector("a"));
      setItems([...newNotifications, ...notifications, plain("older", { time: "2026-03-01" })]);
      await expect.poll(() => titles().at(-1)).toBe("Title older");
      expect(document.querySelector(".culmen-notification-center__new")).toBeNull();
    });

    test("marks one as read and unread again with one button that keeps focus", async () => {
      serve([plain("a")]);
      const read = button("Mark as read: Title a");
      read.element().focus();
      const pressed = document.activeElement;
      await userEvent.keyboard("{Enter}");
      await expect.element(button("Mark as unread: Title a")).toBeVisible();
      expect(document.activeElement).toBe(pressed);
      expect(unreadTitles()).toEqual([]);
      await userEvent.keyboard("{Enter}");
      await expect.poll(unreadTitles).toEqual(["Title a"]);
    });

    test("shows a change while it runs, and takes it back with the reason", async () => {
      const { promise, resolve } = Promise.withResolvers<{ error: string }>();
      show({ items: [plain("a")], onReadChange: () => promise });
      await userEvent.click(button("Mark as read: Title a"));
      await expect.poll(unreadTitles).toEqual([]);
      expect(rows()[0]!.ariaBusy).toBe("true");
      const focused = document.activeElement;
      resolve({ error: "The server is closed." });
      await expect.poll(unreadTitles).toEqual(["Title a"]);
      expect(rows()[0]!.textContent).toContain("The server is closed.");
      expect(document.activeElement).toBe(focused);
      await expect.poll(() => said(/The server is closed/)).toHaveLength(1);
      await expectNoAxeViolations();
    });

    test("says that a change was not saved when the app throws", async () => {
      mute();
      show({
        items: [plain("a")],
        onReadChange: () => {
          throw new Error("broken");
        },
      });
      await userEvent.click(button("Mark as read: Title a"));
      await expect.poll(() => rows()[0]!.textContent).toContain("This was not saved. Try again.");
      expect(unreadTitles()).toEqual(["Title a"]);
    });

    test("marks all up to the newest that shows, and moves focus to the title", async () => {
      const onReadAll = vi.fn(async () => ({ error: "Not now." }));
      const { setItems, update } = serve([plain("b"), plain("a")], { onReadAll });
      await settled();
      setItems([plain("c"), plain("b"), plain("a")]);
      await userEvent.click(button("Mark all as read"));
      expect(onReadAll).toHaveBeenCalledExactlyOnceWith(
        "b",
        expect.objectContaining({ reason: "read-all-press" }),
      );
      await expect
        .poll(() => document.querySelector(".culmen-notification-center")!.textContent)
        .toContain("Not now.");
      expect(unreadTitles()).toEqual(["Title b", "Title a"]);
      update({
        onReadAll: () =>
          setItems([plain("b", { isUnread: false }), plain("a", { isUnread: false })]),
      });
      await userEvent.click(button("Mark all as read"));
      await expect.poll(unreadTitles).toEqual([]);
      expect(document.body.textContent).not.toContain("Not now.");
      await expect
        .poll(() => document.activeElement?.className)
        .toContain("culmen-notification-center__name");
    });

    test("cancel in onOpen stops the link and leaves the notification unread", async () => {
      const onReadChange = vi.fn();
      const before = location.hash;
      show({ items: [plain("away")], onReadChange, onOpen: (_, details) => details.cancel() });
      await userEvent.click(page.getByRole("link", { name: /Title away/ }));
      expect(location.hash).toBe(before);
      expect(onReadChange).not.toHaveBeenCalled();
    });

    test("runs an action once, and focus goes on when the row leaves", async () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      const onAction = vi.fn(() => promise);
      const actions = [
        { id: "join", label: "Join" },
        { id: "decline", label: "Decline" },
      ];
      const { setItems } = serve([plain("b", { actions }), plain("a")], { onAction });
      await userEvent.click(button("Join: Title b"));
      await userEvent.click(button("Join: Title b"), { force: true });
      expect(onAction).toHaveBeenCalledExactlyOnceWith(
        "b",
        "join",
        expect.objectContaining({ reason: "action-press" }),
      );
      setItems([plain("a")]);
      resolve();
      await expect.poll(() => document.activeElement?.closest("li")).toBe(rows()[0]);
      setItems([]);
      await expect
        .poll(() => document.activeElement?.className)
        .toContain("culmen-notification-center__name");
      expect(document.body.textContent).toContain("No notifications yet.");
    });

    test("leaves out each part whose callback is missing, and an address that runs a script", () => {
      show({
        items: [plain("a", { href: "javascript:alert(1)", actions: [{ id: "x", label: "X" }] })],
        hasMore: true,
        settingsHref: "javascript:alert(1)",
      });
      expect(document.querySelectorAll(".culmen-notification-center :is(a, button)")).toHaveLength(
        0,
      );
      expect(titles()).toEqual(["Title a"]);
    });

    test("groups by the day in the time zone", async () => {
      const items = [
        plain("late", { time: "2026-03-12T23:30:00Z" }),
        plain("early", { time: "2026-03-12T10:00:00Z" }),
      ];
      const update = show({ items });
      expect(days()).toEqual(["2026-03-12"]);
      update({ timeZone: "Europe/Berlin" });
      await expect.poll(days).toEqual(["2026-03-13", "2026-03-12"]);
    });

    test("keeps the rows and focus while older ones load, and offers to try again", async () => {
      const onLoadMore = vi.fn();
      const onRetry = vi.fn();
      const { update, setItems } = serve([plain("b")], { hasMore: true, onLoadMore, onRetry });
      const earlier = button("Show earlier notifications");
      await userEvent.click(earlier);
      expect(onLoadMore).toHaveBeenCalledOnce();
      update({ status: "running" });
      await settled();
      expect(titles()).toEqual(["Title b"]);
      setItems([plain("b"), plain("a")]);
      update({ status: "done", hasMore: false });
      await expect.poll(titles).toEqual(["Title b", "Title a"]);
      await expect.poll(() => document.activeElement).toBe(rows()[1]!.querySelector("a"));
      setItems([]);
      update({ status: "failed" });
      await userEvent.click(button("Try again"));
      expect(onRetry).toHaveBeenCalledOnce();
    });

    test("one change touches no other row of a long list", async () => {
      const items = Array.from({ length: 200 }, (_, index) => plain(String(index)));
      const { setItems } = serve(items);
      const changed = new Set<Element | null>();
      const observer = new MutationObserver((records) => {
        for (const { target } of records)
          changed.add((target instanceof Element ? target : target.parentElement)!.closest("li"));
      });
      observer.observe(document.querySelector(".culmen-notification-center__body")!, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
      setItems(items.map((item) => ({ ...item, isUnread: item.id !== "7" })));
      await expect.poll(() => unreadTitles().length).toBe(199);
      observer.disconnect();
      expect(rows().flatMap((row, index) => (changed.has(row) ? [index] : []))).toEqual([7]);
    });

    test("an agent marks two as read, one undo restores both, and it cannot press the rest", async () => {
      const operator = createOperator();
      onTestFinished(operator.destroy);
      const { read } = serve(
        notifications.map((item) => ({ ...item, isUnread: true })),
        { operator, onAction: ignore },
      );
      await settled();
      const tool = (name: string) =>
        operator
          .agent({ id: "helper" })
          .tools()
          .find((one) => one.name === name)!;
      expect(tool("readNotifications")).toBeDefined();
      const result = await tool("markNotificationsRead").run({ ids: ["mention", "reply"] });
      expect(result).toMatchObject({ ok: true });
      const unread = () => read().flatMap(({ id, isUnread }) => (isUnread ? [id] : []));
      expect(unread()).toEqual(["invitation", "report"]);
      const made = operator.changes.changes();
      expect(made).toHaveLength(1);
      const undone = await operator.changes.undo(made.map(({ id }) => id));
      expect(undone).toMatchObject([{ status: "undone" }]);
      await expect.poll(unread).toEqual(["mention", "invitation", "report", "reply"]);
      for (const part of ["action", "read", "read-all"])
        expect(
          document
            .querySelector(`.culmen-notification-center__${part}`)!
            .hasAttribute("data-agent-hidden"),
        ).toBe(true);
    });

    test("shows a long list", () => {
      show({ items: manyNotifications });
      expect(rows()).toHaveLength(manyNotifications.length);
    });
  });
}
