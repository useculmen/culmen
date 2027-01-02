import { sharedAnnouncer, type ChangeDetails, type LoadStatus } from "@culmen/core";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import type { Field } from "@culmen/core/engines/form";
import {
  restorePreview,
  type HistoryChange,
  type HistoryEntry,
  type RestoreAnswer,
} from "@culmen/core/engines/history";
import spec from "@culmen/core/specs/change-history";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { ada, noteAt, orderFields, orderHistory, planner } from "./samples/history.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export type ChangeHistoryContract = Omit<StaticContract<typeof spec>, "children"> & {
  label: string;
  entries: readonly HistoryEntry[];
  fields?: readonly Field[];
  timeZone?: string;
  status?: LoadStatus;
  onRetry?: () => void;
  hasMore?: boolean;
  onLoadMore?: () => void;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: readonly string[], details: ChangeDetails) => void;
  onRestore?: (id: string, details: ChangeDetails) => RestoreAnswer;
  operator?: Operator;
  actionNoun?: string;
  headingLevel?: 2 | 3;
};

export type Render = (
  props: ChangeHistoryContract,
  container: HTMLElement,
) => { set: (next: Partial<ChangeHistoryContract>) => void; dispose: () => void };

const base: ChangeHistoryContract = {
  label: "Order history",
  entries: orderHistory,
  fields: orderFields,
  onRestore: () => {},
};

const wholeDates = ["Mar 12, 2026, 11:05 AM", "Mar 11, 2026, 2:20 PM", "Mar 11, 2026, 9:43 AM"];

export const renderChangeHistoryMarkup: Render = (props, container) => {
  const { class: name, groupBy = "day" } = props;
  const dispose = renderMarkup(spec)({ ...(name && { class: name }) }, container);
  const root = container.lastElementChild!;
  if (groupBy !== "day") {
    const [first, second] = root.querySelectorAll(".culmen-change-history__group");
    const list = first!.querySelector("ol")!;
    list.append(...second!.querySelectorAll("li.culmen-change-history__entry"));
    second!.remove();
    root.querySelectorAll("li time").forEach((time, index) => {
      time.textContent = wholeDates[index]!;
    });
    const heading = first!.querySelector("h3")!;
    if (groupBy === "none") {
      heading.remove();
      list.removeAttribute("aria-labelledby");
    } else heading.innerHTML = '<time datetime="2026-03">March 2026</time>';
  }
  return { set: () => {}, dispose };
};

const heard = () =>
  sharedAnnouncer()
    .history()
    .map(({ text, priority }) => `${priority}: ${text}`);

const speech = { timeout: 5000 };

const entryOf = (id: string) => document.querySelector<HTMLElement>(`[data-entry="${id}"]`)!;

const part = (id: string, name: string) =>
  entryOf(id).querySelector<HTMLElement>(`.culmen-change-history__${name}`);

const restoreOf = (id: string) => part(id, "restore")!;

const dialog = () => page.getByRole("alertdialog");

const confirm = () => dialog().getByRole("button", { name: "Restore" });

const said = (id: string) =>
  [...entryOf(id).querySelectorAll(".culmen-visually-hidden")].map((text) => text.textContent);

const seen = (id: string) =>
  [...entryOf(id).querySelectorAll<HTMLElement>(".culmen-change-history__values")].map((values) =>
    [...values.children].map((child) => child.textContent).filter(Boolean),
  );

const one = (...changes: HistoryChange[]): HistoryEntry[] => [
  { id: "one", time: "2026-03-01T10:00Z", by: ada, changes },
];

const status = (id: string, day: number, before: string, after: string): HistoryEntry => ({
  id,
  time: `2026-03-0${day}T10:00Z`,
  by: ada,
  changes: [{ field: "status", before, after }],
});

const copy = <T>(value: T): T => structuredClone(value);

export function describeChangeHistory(render: Render, { scripted = true } = {}) {
  const drawn = (props: Partial<ChangeHistoryContract>, container: HTMLElement) =>
    render({ ...base, ...props }, container).dispose;
  describeStatic<typeof spec, StaticContract<typeof spec>>(
    spec,
    drawn,
    {},
    (props, container) => renderChangeHistoryMarkup({ ...base, ...props }, container).dispose,
  );

  describe.runIf(scripted)("ChangeHistory behavior", () => {
    let current: ReturnType<Render> | undefined;

    const mount = (props: Partial<ChangeHistoryContract> = {}) => {
      const host = document.body.appendChild(document.createElement("main"));
      host.style.inlineSize = "min(34rem, 100%)";
      document.body.classList.add("culmen");
      current = render({ ...base, ...props }, host);
      return {
        root: host.querySelector<HTMLElement>(".culmen-change-history")!,
        set: current.set,
      };
    };

    afterEach(async () => {
      current?.dispose();
      current = undefined;
      document.body.replaceChildren();
      Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
      await userEvent.unhover(document.body);
    });

    test("says who, when and what changed, with the values in words", () => {
      mount();
      expect(part("sent", "header")!.textContent).toBe("Ada Okafor 11:05 AM");
      expect(said("sent")).toEqual(["Status changed from Packed to Shipped"]);
      expect(restoreOf("sent").getAttribute("aria-labelledby")!.split(" ").at(-1)).toBe(
        part("sent", "header")!.id,
      );
    });

    test("shows undefined, null and an empty text as the same empty value", () => {
      mount({
        entries: one(
          { field: "packer", after: "Ada" },
          { field: "packer", before: null, after: "Ada" },
          { field: "packer", before: "Ada", after: "" },
          { field: "packer", before: null, after: "" },
        ),
      });
      expect(seen("one")).toEqual([
        ["Empty", "Ada"],
        ["Empty", "Ada"],
        ["Ada", "Empty"],
      ]);
      expect(said("one")[0]).toBe("Packer changed from empty to Ada");
    });

    test("shows what a list lost and gained", () => {
      mount();
      expect(seen("address")[1]).toEqual(["Late", "Fragile"]);
      expect(said("address")[1]).toBe("Tags changed: removed Late, added Fragile");
    });

    test("shows HTML in a value as text", () => {
      const html = '<img src="x" onerror="document.title = 1"><b>bold</b>';
      mount({ entries: one({ field: "packer", before: html, after: "Ada" }) });
      expect(entryOf("one").querySelector("img, b")).toBeNull();
      expect(part("one", "before")!.textContent).toBe(html);
    });

    test("names a field that left the fields by the label of its change", () => {
      mount({
        entries: one(
          { field: "carrier", label: "Carrier", before: "Sea", after: "Air" },
          { field: "zone", before: 1, after: 2 },
        ),
      });
      expect(said("one")).toEqual(["Carrier changed from Sea to Air", "zone changed from 1 to 2"]);
    });

    test("puts an entry in the day of the time zone", () => {
      const { root, set } = mount({
        entries: [{ id: "late", time: "2026-03-11T23:30Z", summary: "Paid" }],
        timeZone: "Europe/Berlin",
      });
      const dates = () => [...root.querySelectorAll("time")].map((time) => time.textContent);
      expect(dates()).toEqual(["Thursday, March 12, 2026", "12:30 AM"]);
      set({ timeZone: "UTC" });
      expect(dates()).toEqual(["Wednesday, March 11, 2026", "11:30 PM"]);
    });

    test("shows, says and gives an agent the times of values in the time zone", async () => {
      const operator = createOperator();
      onTestFinished(() => operator.destroy());
      const { set } = mount({
        operator,
        timeZone: "Asia/Kolkata",
        fields: [{ name: "due", label: "Due", type: "date-time" }],
        entries: one({
          field: "due",
          before: "2026-03-01T20:00:00Z",
          after: "2026-03-02T20:00:00Z",
        }),
      });
      expect(seen("one")).toEqual([["Mar 2, 2026, 1:30 AM", "Mar 3, 2026, 1:30 AM"]]);
      expect(said("one")).toEqual([
        "Due changed from Mar 2, 2026, 1:30 AM to Mar 3, 2026, 1:30 AM",
      ]);
      restoreOf("one").click();
      await expect
        .element(dialog().getByText("Due goes back to Mar 2, 2026, 1:30 AM."))
        .toBeVisible();
      const tools = operator.agent({ id: "helper" }).tools();
      expect(await tools.find(({ name }) => name === "readHistory")!.run({})).toMatchObject({
        ok: true,
        result: {
          entries: [
            { changes: [{ before: "Mar 2, 2026, 1:30 AM", after: "Mar 3, 2026, 1:30 AM" }] },
          ],
        },
      });
      set({ timeZone: "UTC" });
      expect(seen("one")).toEqual([["Mar 1, 2026, 8:00 PM", "Mar 2, 2026, 8:00 PM"]]);
    });

    test("shows no clock for a date alone, and text that is no date as it is", () => {
      mount({
        entries: [
          { id: "day", time: "2026-03-11", summary: "Paid" },
          { id: "text", time: "Last spring", summary: "Asked" },
        ],
      });
      expect(part("day", "time")).toBeNull();
      expect(part("text", "time")!.textContent).toBe("Last spring");
    });

    test("tells an agent from a person", () => {
      mount({
        entries: [
          { id: "named", time: "2026-03-11", by: planner, summary: "Read the mail" },
          { id: "nameless", time: "2026-03-11", by: { kind: "agent", id: "x" }, summary: "Sent" },
        ],
      });
      expect(part("named", "header")!.textContent.trim()).toBe("Planner Agent");
      expect(part("nameless", "header")!.textContent.trim()).toBe("Agent");
    });

    test("never shows, says or gives an agent the value of a secret", async () => {
      const operator = createOperator();
      onTestFinished(() => operator.destroy());
      const { root } = mount({
        operator,
        defaultExpanded: ["one"],
        entries: one(
          { field: "doorCode", before: "hunter1", after: "hunter2" },
          { field: "token", label: "Token", isSecret: true, before: "hunter3", after: "hunter4" },
          { field: "packer", before: "Ada", after: "Grace" },
        ),
      });
      expect(said("one").slice(0, 2)).toEqual(["Door code changed", "Token changed"]);
      restoreOf("one").click();
      await expect.element(dialog()).toBeVisible();
      await expect
        .element(
          dialog()
            .getByText(/Token stays as it is, because its earlier value is not kept here/)
            .last(),
        )
        .toBeVisible();
      const agent = operator.agent({ id: "helper" });
      const tool = agent.tools().find(({ name }) => name === "readHistory")!;
      const read = await tool.run({});
      expect(read).toMatchObject({ ok: true });
      expect(JSON.stringify(read)).toContain("Grace");
      expect(JSON.stringify([read, agent.snapshot(), document.body.outerHTML])).not.toContain(
        "hunter",
      );
      expect(root.isConnected).toBe(true);
    });

    test("an agent reads the history, and finds no way to restore", async () => {
      const operator = createOperator();
      onTestFinished(() => operator.destroy());
      mount({ operator, actionNoun: "Order history" });
      const agent = operator.agent({ id: "helper" });
      const tool = agent.tools().find(({ name }) => name === "readOrderHistory")!;
      expect(await tool.run({ field: "status", by: "Ada Okafor" })).toMatchObject({
        ok: true,
        result: { found: 1 },
      });
      expect(agent.tools().filter(({ name }) => /restore/i.test(name))).toEqual([]);
      await expect.poll(() => restoreOf("sent").hasAttribute("data-agent-hidden")).toBe(true);
      const labels = agent.snapshot().map(({ label }) => label ?? "");
      expect(labels.filter((label) => label.includes("Restore"))).toEqual([]);
    });

    test("offers no restore without a handler, or when nothing would change", () => {
      const { set } = mount({
        entries: [
          status("newest", 3, "Packed", "Shipped"),
          status("older", 2, "To pack", "Packed"),
          { ...status("locked", 1, "", "To pack"), canRestore: false },
          { id: "paid", time: "2026-03-01", summary: "Paid" },
        ],
      });
      const offered = () =>
        ["newest", "older", "locked", "paid"].filter((id) => part(id, "restore"));
      expect(offered()).toEqual(["newest"]);
      set({ entries: [status("older", 2, "To pack", "Packed")] });
      expect(part("older", "restore")).not.toBeNull();
      set({ onRestore: undefined as never });
      expect(part("older", "restore")).toBeNull();
    });

    test("asks first, and says what goes back and what was changed again later", async () => {
      const onRestore = vi.fn();
      mount({
        onRestore,
        entries: [
          { id: "note", time: "2026-03-03", changes: [{ field: "note", before: "b", after: "c" }] },
          {
            id: "both",
            time: "2026-03-02",
            changes: [
              { field: "status", before: "Packed", after: "Shipped" },
              { field: "note", before: "a", after: "b" },
              { field: "packer", after: "Ada" },
            ],
          },
        ],
      });
      restoreOf("both").focus();
      await userEvent.keyboard("{Enter}");
      await expect.element(dialog()).toBeVisible();
      await expect
        .poll(() =>
          [...document.querySelectorAll(".culmen-change-history__line")].map((line) =>
            line.textContent.trim(),
          ),
        )
        .toEqual([
          "Status goes back to Packed.",
          "Packer becomes empty again.",
          "Note stays as it is, because it was changed again later.",
        ]);
      await expectNoAxeViolations();
      expect(onRestore).not.toHaveBeenCalled();
      await userEvent.keyboard("{Escape}");
      await expect.element(dialog()).not.toBeInTheDocument();
      expect(document.activeElement).toBe(restoreOf("both"));
      expect(onRestore).not.toHaveBeenCalled();
    });

    test("restores once for two presses, says so, and keeps the focus in the row", async () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      const onRestore = vi.fn(() => promise);
      const { set } = mount({ onRestore });
      restoreOf("sent").click();
      restoreOf("sent").click();
      await expect.element(dialog()).toBeVisible();
      const button = confirm().element() as HTMLElement;
      button.click();
      button.click();
      await expect.poll(() => entryOf("sent").ariaBusy).toBe("true");
      await expect.element(dialog()).not.toBeInTheDocument();
      restoreOf("sent").focus();
      restoreOf("sent").click();
      await new Promise((wait) => setTimeout(wait, 50));
      expect(document.querySelector('[role="alertdialog"]')).toBeNull();
      expect(onRestore.mock.calls).toEqual([
        ["sent", expect.objectContaining({ reason: "restore-press" })],
      ]);
      const { back } = restorePreview(orderHistory, "sent", orderFields);
      set({
        entries: [
          { id: "back", time: "2026-03-13T08:00Z", by: ada, changes: back, restoredFrom: "sent" },
          ...orderHistory,
        ],
      });
      resolve();
      await expect.poll(() => entryOf("sent").ariaBusy).toBe(null);
      expect(said("back")).toEqual(["Status changed from Shipped to Packed"]);
      expect(part("back", "note")!.textContent).toBe(
        "Went back on the change of Mar 12, 2026, 11:05 AM",
      );
      expect(part("sent", "restore")).toBeNull();
      await expect.poll(() => document.activeElement).toBe(entryOf("sent"));
      await expect.poll(heard, speech).toEqual(["next: Restored"]);
    });

    test("keeps the focus in the row when the app takes the change back at once", async () => {
      const { set } = mount({
        onRestore: () => {
          const { back } = restorePreview(orderHistory, "sent", orderFields);
          set({
            entries: [{ id: "back", time: "2026-03-13", changes: back }, ...orderHistory],
          });
        },
      });
      await userEvent.click(restoreOf("sent"));
      await expect.element(confirm()).toBeVisible();
      await userEvent.click(confirm());
      await expect.element(dialog()).not.toBeInTheDocument();
      expect(part("sent", "restore")).toBeNull();
      await expect.poll(() => document.activeElement).toBe(entryOf("sent"));
    });

    test.each<[string, () => RestoreAnswer, string]>([
      ["a refusal", () => ({ error: "The parcel has left." }), "The parcel has left."],
      ["a late refusal", async () => ({ error: "The parcel has left." }), "The parcel has left."],
      ["a failure", () => Promise.reject(new Error("offline")), "Not restored. Try again."],
      [
        "an error in the handler",
        () => {
          throw new Error("offline");
        },
        "Not restored. Try again.",
      ],
    ])("shows and says %s at once, and can try again", async (_, onRestore, reason) => {
      const { set } = mount({ onRestore });
      restoreOf("sent").click();
      await confirm().click();
      await expect.poll(() => part("sent", "note")?.textContent).toBe(reason);
      expect(entryOf("sent").ariaBusy).toBeNull();
      expect(said("sent")).toEqual(["Status changed from Packed to Shipped"]);
      await expect.poll(() => document.activeElement).toBe(restoreOf("sent"));
      await expect.poll(heard, speech).toEqual([`now: ${reason}`]);
      set({ onRestore: () => {} });
      restoreOf("sent").click();
      await confirm().click();
      await expect.poll(() => part("sent", "note")).toBeNull();
    });

    test("a canceled restore changes and says nothing", async () => {
      mount({ onRestore: (_, details) => details.cancel() });
      restoreOf("sent").click();
      await confirm().click();
      await expect.element(dialog()).not.toBeInTheDocument();
      await new Promise((wait) => setTimeout(wait, 200));
      expect(heard()).toEqual([]);
      expect(part("sent", "note")).toBeNull();
    });

    test("entries that join keep the elements and the focus, and are not announced", async () => {
      const { root, set } = mount();
      const before = [...root.querySelectorAll("[data-entry]")];
      restoreOf("address").focus();
      set({
        entries: [
          status("new", 1, "", "To pack"),
          { ...status("today", 1, "Shipped", "Delivered"), time: "2026-03-12T12:00Z" },
          ...copy(orderHistory),
        ],
      });
      expect(before.every((entry) => entry.isConnected)).toBe(true);
      expect(document.activeElement).toBe(restoreOf("address"));
      await new Promise((wait) => setTimeout(wait, 300));
      expect(heard()).toEqual([]);
    });

    test("equal copies of the entries and fields replace no element", () => {
      const { root, set } = mount({ defaultExpanded: ["address"] });
      const before = [...root.querySelectorAll("*")];
      set({ entries: copy(orderHistory), fields: copy(orderFields) });
      expect(before.filter((element) => !element.isConnected)).toEqual([]);
    });

    test("folds a long text to its changed words until it is opened", async () => {
      const onExpandedChange = vi.fn();
      mount({ onExpandedChange });
      const text = entryOf("address").querySelector(".culmen-change-history__values")!;
      expect(text.textContent).toBe(
        "…the parcel at the front deskside door, and take a picture of…",
      );
      const more = part("address", "more")!;
      expect(more.ariaExpanded).toBe("false");
      await userEvent.click(more);
      expect(onExpandedChange.mock.calls[0]![0]).toEqual(["address"]);
      expect(part("address", "more")).toBe(more);
      expect(more.ariaExpanded).toBe("true");
      expect(more.textContent).toBe("Show less");
      expect(said("address")[0]).toBe(
        `Note changed from ${noteAt("front desk")} to ${noteAt("side door")}`,
      );
    });

    test("shows five changes and how many more there are, as the app says", async () => {
      const refuse = vi.fn((_: readonly string[], details: ChangeDetails) => details.cancel());
      const changes = ["a", "b", "c", "d", "e", "f", "g"].map((field) => ({
        field,
        before: 1,
        after: 2,
      }));
      const { set } = mount({ entries: one(...changes), onExpandedChange: refuse });
      expect(said("one")).toHaveLength(5);
      expect(part("one", "more")!.textContent).toBe("and 2 more");
      await userEvent.click(part("one", "more")!);
      expect(refuse).toHaveBeenCalledTimes(1);
      expect(said("one")).toHaveLength(5);
      set({ expanded: ["one"] });
      expect(said("one")).toHaveLength(7);
    });

    test("loads earlier entries, and keeps what is there with the focus", async () => {
      const onLoadMore = vi.fn();
      const { root, set } = mount({ hasMore: true, onLoadMore });
      const more = root.querySelector<HTMLElement>(".culmen-change-history__load-more")!;
      expect(root.querySelector(".culmen-load-state__content")!.lastElementChild).toBe(more);
      await userEvent.click(more);
      expect(onLoadMore).toHaveBeenCalledTimes(1);
      set({ status: "running" });
      expect(entryOf("sent")).not.toBeNull();
      more.click();
      expect(onLoadMore).toHaveBeenCalledTimes(1);
      set({
        status: "done",
        hasMore: false,
        entries: [...orderHistory, status("first", 1, "", "To pack")],
      });
      await expect.poll(() => document.activeElement).toBe(root);
    });

    test("puts the button for earlier entries above a list that starts with the oldest", () => {
      const { root } = mount({
        hasMore: true,
        onLoadMore: () => {},
        entries: orderHistory.toReversed(),
      });
      expect(
        root
          .querySelector(".culmen-load-state__content")!
          .firstElementChild!.matches(".culmen-change-history__load-more"),
      ).toBe(true);
    });

    test("says that it is empty, loading or not loaded", async () => {
      const onRetry = vi.fn();
      const { root, set } = mount({ entries: [] });
      expect(root.textContent).toBe("No changes yet.");
      set({ status: "running" });
      expect(root.ariaBusy).toBe("true");
      set({ status: "failed", onRetry });
      await userEvent.click(root.querySelector("button")!);
      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });
}
