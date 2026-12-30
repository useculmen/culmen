import "@culmen/tokens/theme.css";
import { sharedAnnouncer, type ChangeDetails } from "@culmen/core";
import { createMemoryRows, type GridPage, type RowSource } from "@culmen/core/engines/grid";
import {
  recordView,
  type RecordAction,
  type RecordFailure,
  type RecordView,
  type SavedRecordView,
} from "@culmen/core/engines/records";
import type { FilterField } from "@culmen/core/filter";
import spec from "@culmen/core/specs/record-list";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import {
  orderColumns,
  orderFields,
  orderGroupings,
  orderId,
  orders,
  orderSearchKeys,
  orderSource,
  orderViews,
  type Order,
} from "./samples/record-list.ts";

export interface RecordListContract {
  label: string;
  columns: typeof orderColumns;
  getRowId: (order: Order) => string;
  grid?: boolean;
  rows?: readonly Order[];
  source?: RowSource<Order>;
  views?: readonly SavedRecordView[];
  onViewsChange?: (views: SavedRecordView[], details: ChangeDetails) => void;
  view?: RecordView;
  defaultView?: RecordView;
  onViewChange?: (view: RecordView, details: ChangeDetails) => void;
  fields?: readonly FilterField[];
  searchKeys?: readonly string[];
  groupings?: readonly string[];
  empty?: string;
  loading?: boolean;
  loadFailed?: boolean;
  outdated?: boolean;
  onRetry?: () => void;
  selection?: readonly string[];
  defaultSelection?: readonly string[];
  onSelectionChange?: (ids: string[], details: ChangeDetails) => void;
  actions?: readonly RecordAction[];
  selectAllRows?: boolean;
  class?: string;
  id?: string;
  "data-testid"?: string;
}

export type Render = (
  props: RecordListContract,
  container: HTMLElement,
) => { set: (next: Partial<RecordListContract>) => void; dispose: () => void };

const heard = () =>
  sharedAnnouncer()
    .history()
    .map(({ text }) => text);

const speech = { timeout: 8000 };

const pause = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

const manualSource = () => {
  const memory = createMemoryRows({ rows: orders, getRowId: orderId });
  const asked: { answer: () => void; refuse: () => void }[] = [];
  const query = vi.fn<RowSource<Order>["query"]>((wanted) => {
    const page = Promise.withResolvers<GridPage<Order>>();
    asked.push({
      answer: () => page.resolve(memory.query(wanted)),
      refuse: () => page.reject(new Error("Offline")),
    });
    return page.promise;
  });
  return { source: { query } satisfies RowSource<Order>, query, asked };
};

const actionOf = (over: Partial<RecordAction> = {}) => {
  const answers: PromiseWithResolvers<readonly RecordFailure[] | void>[] = [];
  const run = vi.fn<RecordAction["run"]>(() => {
    const answer = Promise.withResolvers<readonly RecordFailure[] | void>();
    answers.push(answer);
    return answer.promise;
  });
  return { action: { id: "archive", label: "Archive", run, ...over }, answers, run };
};

export function describeRecordList(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<RecordListContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 48rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    const { set, dispose } = render(
      {
        label: "Orders",
        columns: orderColumns,
        getRowId: orderId,
        views: orderViews,
        fields: orderFields,
        searchKeys: orderSearchKeys,
        groupings: orderGroupings,
        ...(props.source ? {} : { rows: orders.slice(0, 3) }),
        ...props,
      },
      host,
    );
    disposers.push(dispose);
    const root = host.querySelector<HTMLElement>(".culmen-record-list")!;
    const find = <E extends HTMLElement = HTMLElement>(selector: string) =>
      root.querySelector<E>(selector);
    return {
      root,
      set,
      dispose,
      find,
      region: () => find(".culmen-load-state")!,
      search: () => find<HTMLInputElement>('input[type="search"]')!,
      groups: () => find<HTMLSelectElement>(".culmen-record-list__groups select")!,
      button: (text: string) =>
        [...root.querySelectorAll("button")].find(
          (entry) => (entry.ariaLabel ?? entry.textContent!.trim()) === text,
        ),
      ids: () =>
        [...root.querySelectorAll("tbody tr")].flatMap(
          (row) => row.textContent!.match(/SO-\d+/)?.[0] ?? [],
        ),
      caption: () => find("caption")?.textContent,
      count: () => find(".culmen-filter-bar__count")?.textContent,
      check: (at: number) =>
        root.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')[at]!,
      notice: () => find(".culmen-record-list__notice"),
      bulk: () => find(".culmen-data-table__bulk"),
      progress: () => find(".culmen-record-list__progress")?.textContent,
    };
  };

  const mountWithView = (props: Partial<RecordListContract> = {}) => {
    let view = props.view ?? recordView(orderViews);
    const onViewChange = vi.fn((next: RecordView) => {
      view = next;
      queueMicrotask(() => list.set({ view }));
    });
    const list = mount({ rows: orders, ...props, view, onViewChange });
    return { ...list, onViewChange, view: () => view };
  };

  const mountWithLateView = (props: Partial<RecordListContract> = {}) => {
    const onViewChange = vi.fn(
      (view: RecordView) => void setTimeout(() => list.set({ view }), 120),
    );
    const list = mount({ rows: orders, ...props, view: recordView(orderViews), onViewChange });
    return { ...list, onViewChange, view: () => onViewChange.mock.lastCall![0] };
  };

  const mountRunOnEveryRow = async () => {
    const { action, answers, run } = actionOf();
    const list = mount({
      source: orderSource(),
      defaultView: recordView(orderViews, "large"),
      actions: [action],
      selectAllRows: true,
    });
    await vi.waitFor(() => expect(list.count()).toBe("18 results"));
    await userEvent.click(list.find('thead input[type="checkbox"]')!);
    await userEvent.click(list.button("Select all 18 rows")!);
    await userEvent.click(list.button("Archive")!);
    expect(run.mock.lastCall![1].allRows).toBe(true);
    return { ...list, answers, run };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
    Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
  });

  describe.each(["light", "dark"])("RecordList in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      await expectNoAxeViolations();
    });

    test.runIf(scripted)("passes axe while a run goes on and after it failed", async () => {
      document.body.dataset.mode = mode;
      const { action, answers } = actionOf();
      const { button, notice } = mount({ actions: [action], defaultSelection: ["SO-4120"] });
      await userEvent.click(button("Archive")!);
      await expectNoAxeViolations();
      answers[0]!.resolve([{ id: "SO-4120", message: "Locked" }]);
      await vi.waitFor(() => expect(notice()).not.toBeNull());
      await expectNoAxeViolations();
    });
  });

  describe("RecordList spec conformance", () => {
    test("renders the markup in the spec part for part", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(root, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test.runIf(scripted)("forwards an id and data attributes to the root", () => {
      const { root } = mount({ id: "app-part", "data-testid": "part" });
      expect([root.id, root.dataset["testid"]]).toEqual(["app-part", "part"]);
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-orders" });
      expect(root.classList.contains("app-orders")).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const button of mount().root.querySelectorAll("button, select")) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe.runIf(scripted)("RecordList views", () => {
    test("opens a saved view, names the table after it and clears the search", async () => {
      const { button, caption, ids, search, count } = mount({ rows: orders });
      await userEvent.type(search(), "ruiz");
      expect(count()).toBe("9 results");
      await userEvent.click(button("Large")!);
      expect(button("Large")!.ariaPressed).toBe("true");
      expect(caption()).toBe("Orders, Large");
      expect(search().value).toBe("");
      expect(ids()[0]).toBe("SO-4077");
    });

    test("shows a change, resets it, and keeps focus on the open view", async () => {
      const { button, groups, find } = mount({ rows: orders });
      expect(find(".culmen-record-list__changed")).toBeNull();
      await userEvent.selectOptions(groups(), "status");
      expect(find(".culmen-record-list__changed")!.textContent).toContain("View changed");
      expect(button("Save view")).toBeUndefined();
      await userEvent.click(button("Reset view")!);
      expect(groups().value).toBe("");
      expect(find(".culmen-record-list__changed")).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(button("All")));
    });

    test("gives the app the views with the change in the open one", async () => {
      const onViewsChange = vi.fn((views: SavedRecordView[]) => list.set({ views }));
      const list = mount({ rows: orders, onViewsChange });
      await userEvent.type(list.search(), "ruiz");
      await userEvent.selectOptions(list.groups(), "status");
      await userEvent.click(list.button("Save view")!);
      expect(onViewsChange.mock.lastCall![0][0]).toMatchObject({ id: "all", groupBy: "status" });
      expect(list.button("Save view")).toBeUndefined();
      expect(list.search().value).toBe("ruiz");
      await vi.waitFor(() => expect(document.activeElement).toBe(list.button("All")));
    });

    test("a query is no change to a view", async () => {
      const { search, find } = mount({ rows: orders });
      await userEvent.type(search(), "ruiz");
      expect(find(".culmen-record-list__changed")).toBeNull();
    });

    test("a column that is moved and moved back leaves the view as it was", async () => {
      const list = mountWithView();
      const move = async (column: string, item: string) => {
        await userEvent.click(list.button(`Column options, ${column}`)!);
        await vi.waitFor(() =>
          expect(document.querySelector('[role="menu"][data-open]')).not.toBeNull(),
        );
        const items = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
        await userEvent.click(items.find((entry) => entry.textContent!.trim() === item)!);
        await settle();
      };
      await move("Customer", "Move right");
      expect(list.view().columnOrder).toEqual(["id", "status", "customer", "shipBy", "total"]);
      expect(list.find(".culmen-record-list__changed")).not.toBeNull();
      await move("Customer", "Move left");
      expect(list.view().columnOrder).toEqual([]);
      expect(list.find(".culmen-record-list__changed")).toBeNull();
    });

    test("shows any view it is given and asks for no other", async () => {
      const onViewChange = vi.fn();
      const view: RecordView = {
        ...recordView(orderViews),
        view: "gone",
        query: "SO-41",
        groupBy: "unknown",
        hiddenColumns: ["unknown"],
      };
      const list = mount({ rows: orders, view: recordView(orderViews), onViewChange });
      list.set({ view });
      await settle();
      expect(list.search().value).toBe("SO-41");
      expect(list.caption()).toBe("Orders");
      expect(list.root.querySelector('[aria-pressed="true"]')).toBeNull();
      expect(onViewChange).not.toHaveBeenCalled();
    });

    test("asks for the last page when a page no longer exists, once the rows are there", async () => {
      const list = mountWithView({
        rows: [],
        loading: true,
        view: { ...recordView(orderViews), page: 5 },
      });
      await settle();
      expect(list.onViewChange).not.toHaveBeenCalled();
      list.set({ rows: orders, loading: false });
      expect(list.onViewChange).not.toHaveBeenCalled();
      expect(list.find('[aria-current="page"]')!.textContent).toBe("5");
      list.set({ rows: orders.slice(0, 22) });
      await vi.waitFor(() => expect(list.view().page).toBe(3));
      expect(list.onViewChange).toHaveBeenCalledOnce();
      await vi.waitFor(() => expect(list.ids()).toEqual(["SO-4100", "SO-4099"]));
    });

    test("sorts, turns pages and changes their size through the view", async () => {
      const list = mountWithView();
      await userEvent.click(list.button("Next")!);
      expect(list.view().page).toBe(2);
      await vi.waitFor(() => expect(list.ids()[0]).toBe("SO-4110"));
      await userEvent.click(list.button("Total")!);
      expect(list.onViewChange).toHaveBeenCalledTimes(2);
      expect(list.view()).toMatchObject({
        page: 1,
        sorts: [{ key: "total", direction: "ascending" }],
      });
      const size = list.find<HTMLSelectElement>(".culmen-data-table__page-size select")!;
      await userEvent.selectOptions(size, "25");
      expect(list.view()).toMatchObject({ pageSize: 25, page: 1 });
      await vi.waitFor(() => expect(list.ids()).toHaveLength(25));
    });

    test("builds a change on the one before it that the app has not applied yet", async () => {
      const list = mountWithLateView();
      await userEvent.type(list.search(), "a");
      await userEvent.click(list.button("Total")!);
      await userEvent.selectOptions(list.groups(), "status");
      const both = { query: "a", sorts: [{ key: "total" }], groupBy: "status" };
      expect(list.view()).toMatchObject(both);
      await vi.waitFor(() => expect(list.groups().value).toBe("status"));
      expect(list.search().value).toBe("a");
    });

    test("builds a change on the view that the app set instead of the one it was sent", async () => {
      const onViewChange = vi.fn<(view: RecordView) => void>();
      const list = mount({ rows: orders, view: recordView(orderViews), onViewChange });
      await userEvent.selectOptions(list.groups(), "status");
      list.set({ view: recordView(orderViews, "large") });
      await userEvent.type(list.search(), "a");
      expect(onViewChange.mock.lastCall![0]).toMatchObject({
        view: "large",
        query: "a",
        groupBy: null,
      });
    });
  });

  describe.runIf(scripted)("RecordList search", () => {
    test("finds rows in memory with every letter", async () => {
      const { onViewChange, search, ids, count } = mountWithView();
      await userEvent.type(search(), "ada");
      expect(onViewChange.mock.calls.map(([{ query }]) => query)).toEqual(["a", "ad", "ada"]);
      await vi.waitFor(() => expect(count()).toBe("10 results"));
      expect(ids()[0]).toBe("SO-4119");
      expect(search().value).toBe("ada");
    });

    test("puts the text back when the app refuses it", async () => {
      const { search } = mount({ onViewChange: (_view, details) => details.cancel() });
      await userEvent.type(search(), "a");
      expect(search().value).toBe("");
    });

    test("follows a query from outside, also while a person's text still waits", async () => {
      const { source } = manualSource();
      const list = mountWithView({ source });
      await userEvent.type(list.search(), "ada");
      list.set({ view: { ...recordView(orderViews, "large"), query: "reed" } });
      await vi.waitFor(() => expect(list.search().value).toBe("reed"));
      await pause(400);
      expect(list.onViewChange).not.toHaveBeenCalled();
    });

    test("keeps every letter when the app applies the view late", async () => {
      const list = mountWithLateView();
      list.search().focus();
      for (const letter of "carla") {
        await userEvent.keyboard(letter);
        await pause(50);
      }
      await vi.waitFor(() => expect(list.count()).toBe("9 results"));
      expect(list.search().value).toBe("carla");
      expect(list.view().query).toBe("carla");
    });

    test("goes back to the last text the app took when it refuses a later one", async () => {
      const taken = vi.fn((view: RecordView, details: ChangeDetails) => {
        if (view.query === "ad") details.cancel();
        else setTimeout(() => list.set({ view }), 50);
      });
      const list = mount({ view: recordView(orderViews), onViewChange: taken });
      await userEvent.type(list.search(), "ad");
      expect(list.search().value).toBe("a");
      await pause(100);
      expect(list.search().value).toBe("a");
    });
  });

  describe.runIf(scripted)("RecordList empty states", () => {
    test("offers only the buttons that do something", async () => {
      const list = mountWithView({
        rows: orders.slice(0, 1),
        view: recordView(orderViews, "large"),
      });
      expect(list.region().dataset["view"]).toBe("no-match");
      expect(list.button("Clear search")).toBeUndefined();
      expect(list.button("Reset view")).toBeUndefined();
      await userEvent.type(list.search(), "x");
      await vi.waitFor(() => expect(list.button("Clear search")).toBeDefined());
      expect(list.button("Reset view")).toBeUndefined();
      await userEvent.selectOptions(list.groups(), "status");
      const reset = () => list.find(".culmen-record-list__no-match")!.lastElementChild!;
      await vi.waitFor(() => expect(reset().textContent).toBe("Reset view"));
      await userEvent.click(reset());
      expect(list.view()).toMatchObject({ groupBy: null, query: "x" });
      await vi.waitFor(() => expect(document.activeElement).toBe(list.region()));
      await userEvent.click(list.button("Clear search")!);
      expect(list.view().query).toBe("");
      expect(document.activeElement).toBe(list.search());
      await vi.waitFor(() => expect(list.search().value).toBe(""));
      await vi.waitFor(() => expect(heard()).toContain("Nothing matches"), speech);
    });

    test("shows empty only when nothing narrows the rows", async () => {
      const list = mountWithView({ rows: [], empty: "No orders yet" });
      expect(list.region().textContent).toBe("No orders yet");
      list.set({ view: recordView(orderViews, "large") });
      expect(list.region().textContent).toContain("Nothing matches");
      list.set({ rows: orders });
      expect(list.ids()).not.toEqual([]);
    });

    test("moves focus to the region when the rows leave with it", async () => {
      const list = mount({ rows: orders, defaultView: { ...recordView(orderViews), query: "a" } });
      list.button("Total")!.focus();
      list.set({ rows: orders.filter(({ customer }) => customer === "Priya Nobody") });
      await vi.waitFor(() => expect(document.activeElement).toBe(list.region()));
    });
  });

  describe.runIf(scripted)("RecordList with rows of the app", () => {
    test("shows the first load, a failure and rows that are old", async () => {
      const onRetry = vi.fn();
      const list = mount({ rows: [], loading: true, onRetry });
      expect(list.find(".culmen-data-table__skeleton-row")).not.toBeNull();
      expect(list.count()).toBeUndefined();
      list.set({ loading: false, loadFailed: true });
      expect(list.region().textContent).toContain("Orders did not load");
      await userEvent.click(list.button("Try again")!);
      expect(onRetry).toHaveBeenCalledOnce();
      list.set({ rows: orders, loadFailed: false });
      expect(list.ids()).toHaveLength(10);
      list.set({ outdated: true });
      expect(list.region().textContent).toContain("Orders may be out of date");
      expect(list.ids()).toHaveLength(10);
    });

    test("forgets the selection of a row that is gone", async () => {
      const onSelectionChange = vi.fn();
      const { action } = actionOf();
      const list = mount({ rows: orders, actions: [action], onSelectionChange });
      await userEvent.click(list.check(0));
      await userEvent.click(list.check(1));
      list.set({ rows: orders.slice(1) });
      await vi.waitFor(() => expect(onSelectionChange.mock.lastCall![0]).toEqual(["SO-4119"]));
      expect(list.bulk()!.textContent).toContain("1 selected");
    });
  });

  describe.runIf(scripted)("RecordList with a source", () => {
    test("asks for one page, and waits with a search until the typing stops", async () => {
      const { source, query, asked } = manualSource();
      const list = mount({ source });
      expect(list.find(".culmen-data-table__skeleton-row")).not.toBeNull();
      expect(query.mock.lastCall![0]).toMatchObject({ offset: 0, limit: 10, filters: [] });
      asked[0]!.answer();
      await vi.waitFor(() => expect(list.ids()).toHaveLength(10));
      expect(list.count()).toBe("48 results");
      list.search().focus();
      for (const letter of "ruiz") document.execCommand("insertText", false, letter);
      expect(list.search().value).toBe("ruiz");
      expect(query).toHaveBeenCalledOnce();
      await vi.waitFor(() => expect(query).toHaveBeenCalledTimes(2));
      expect(query.mock.lastCall![0].filters).toMatchObject([
        { match: "any", rules: [{ key: "id", values: ["ruiz"] }, { key: "customer" }] },
      ]);
      expect(list.ids()).toHaveLength(10);
      asked[1]!.answer();
      await vi.waitFor(() => expect(list.count()).toBe("9 results"));
    });

    test("says that it failed, tries again and keeps rows that are old", async () => {
      const { source, query, asked } = manualSource();
      const list = mount({ source });
      asked[0]!.refuse();
      await vi.waitFor(() => expect(list.region().textContent).toContain("Orders did not load"));
      await userEvent.click(list.button("Try again")!);
      asked[1]!.answer();
      await vi.waitFor(() => expect(list.ids()).toHaveLength(10));
      await userEvent.click(list.button("Next")!);
      asked[2]!.refuse();
      await vi.waitFor(() =>
        expect(list.region().textContent).toContain("Orders may be out of date"),
      );
      expect(list.ids()).toHaveLength(10);
      expect(query).toHaveBeenCalledTimes(3);
    });

    test("goes to the last page when the source has fewer", async () => {
      const list = mountWithView({
        source: orderSource(),
        view: { ...recordView(orderViews), page: 9 },
      });
      await vi.waitFor(() => expect(list.view().page).toBe(5));
      expect(list.onViewChange).toHaveBeenCalledOnce();
      await vi.waitFor(() => expect(list.ids()).toHaveLength(8));
    });
  });

  describe.runIf(scripted)("RecordList actions", () => {
    const chosen = ["SO-4120", "SO-4119", "SO-4118"];

    test("runs in parts, says how far it is once, and clears the selection", async () => {
      const { action, answers, run } = actionOf({ batch: 2 });
      const list = mount({ rows: orders, actions: [action], defaultSelection: chosen });
      const pressed = list.button("Archive")!;
      await userEvent.click(pressed);
      expect(run.mock.lastCall![0]).toEqual(["SO-4120", "SO-4119"]);
      expect(list.progress()).toBe("0 of 3");
      expect(document.activeElement).toBe(pressed);
      await userEvent.click(list.check(4));
      expect(list.check(4).checked).toBe(false);
      answers[0]!.resolve();
      await vi.waitFor(() => expect(list.progress()).toBe("2 of 3"));
      await vi.waitFor(() => expect(heard()).toContain("2 of 3"), speech);
      pressed.focus();
      answers[1]!.resolve();
      await vi.waitFor(() => expect(list.bulk()).toBeNull());
      expect(list.notice()).toBeNull();
      const everyRow = list.find('thead input[type="checkbox"]');
      await vi.waitFor(() => expect(document.activeElement).toBe(everyRow));
      await vi.waitFor(() => expect(heard()).toContain("Archive finished. Rows: 3"), speech);
      expect(new Set(heard()).size).toBe(heard().length);
    });

    test("keeps the rows that failed and says why, with words when there are none", async () => {
      const { action, answers } = actionOf();
      const onSelectionChange = vi.fn();
      const list = mount({
        rows: orders,
        actions: [action],
        defaultSelection: chosen,
        onSelectionChange,
      });
      const pressed = list.button("Archive")!;
      await userEvent.click(pressed);
      answers[0]!.resolve([
        { id: "SO-4119", message: "Locked by Ada" },
        { id: "SO-4118", message: "" },
      ]);
      await vi.waitFor(() => expect(list.notice()).not.toBeNull());
      expect(onSelectionChange.mock.lastCall![0]).toEqual(["SO-4119", "SO-4118"]);
      expect(list.notice()!.textContent).toContain("Archive failed. Rows not changed: 2");
      expect([...list.notice()!.querySelectorAll("li")].map((item) => item.textContent)).toEqual([
        "SO-4119: Locked by Ada",
        "SO-4118: This row could not be changed.",
      ]);
      expect(document.activeElement).toBe(pressed);
      await vi.waitFor(
        () => expect(heard()).toContain("Archive failed. Rows not changed: 2"),
        speech,
      );
      await userEvent.click(list.button("Dismiss")!);
      expect(list.notice()).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(pressed));
    });

    test("cancels at once, tells the action and gives focus back to its button", async () => {
      const { action, answers, run } = actionOf({ batch: 1 });
      const list = mount({ rows: orders, actions: [action], defaultSelection: chosen });
      await userEvent.click(list.button("Archive")!);
      answers[0]!.resolve();
      await vi.waitFor(() => expect(list.progress()).toBe("1 of 3"));
      await userEvent.click(list.button("Cancel")!);
      expect(run.mock.lastCall![1].signal.aborted).toBe(true);
      expect(list.notice()!.textContent).toContain("Archive canceled after 1 of 3");
      expect(list.bulk()!.textContent).toContain("2 selected");
      await vi.waitFor(() => expect(document.activeElement).toBe(list.button("Archive")));
    });

    test("tells nobody anything after the list has left", async () => {
      const { action, run } = actionOf();
      const onSelectionChange = vi.fn();
      const list = mount({
        rows: orders,
        actions: [action],
        defaultSelection: chosen,
        onSelectionChange,
      });
      await userEvent.click(list.button("Archive")!);
      list.dispose();
      disposers.pop();
      expect(run.mock.lastCall![1].signal.aborted).toBe(true);
      expect(onSelectionChange).not.toHaveBeenCalled();
    });

    test("keeps a failed row selected that the app took away early and put back", async () => {
      const { action, answers } = actionOf();
      const list = mount({ rows: orders, actions: [action], defaultSelection: chosen });
      await userEvent.click(list.button("Archive")!);
      list.set({ rows: orders.slice(3) });
      await settle();
      list.set({ rows: orders.filter(({ id }) => id !== "SO-4118") });
      await settle();
      answers[0]!.resolve(chosen.map((id) => ({ id, message: "Locked" })));
      await vi.waitFor(() => expect(list.notice()).not.toBeNull());
      expect(list.bulk()!.textContent).toContain("2 selected");
    });

    test("never claims every row of a view that opened during a run on every row", async () => {
      const list = await mountRunOnEveryRow();
      await userEvent.click(list.button("All")!);
      await vi.waitFor(() => expect(list.count()).toBe("48 results"));
      await userEvent.click(list.button("Cancel")!);
      expect(list.bulk()!.textContent).toContain("10 selected");
      await userEvent.click(list.button("Archive")!);
      expect(list.run.mock.lastCall![1].allRows).toBe(false);
    });

    test("counts every row when a run on every row throws", async () => {
      const list = await mountRunOnEveryRow();
      list.answers[0]!.reject(new Error("Offline"));
      await vi.waitFor(() => expect(list.notice()).not.toBeNull());
      expect(list.notice()!.textContent).toContain("Rows not changed: 18");
      expect(list.notice()!.textContent).toContain("Offline");
    });

    test("loads a source without subscribe again after a run, also during a query", async () => {
      const { source, query, asked } = manualSource();
      const { action, answers } = actionOf();
      const list = mount({ source, actions: [action] });
      asked[0]!.answer();
      await vi.waitFor(() => expect(list.ids()).toHaveLength(10));
      await userEvent.click(list.check(0));
      await userEvent.click(list.button("Archive")!);
      await userEvent.click(list.button("Next")!);
      expect(query).toHaveBeenCalledTimes(2);
      answers[0]!.resolve();
      await vi.waitFor(() => expect(list.bulk()).toBeNull());
      asked[1]!.answer();
      await vi.waitFor(() => expect(query).toHaveBeenCalledTimes(3));
      expect(query.mock.lastCall![0]).toEqual(query.mock.calls[1]![0]);
      asked[2]!.answer();
      await vi.waitFor(() => expect(list.region().dataset["loading"]).toBeUndefined());
      expect(query).toHaveBeenCalledTimes(3);
    });

    test("does not lose focus when the run takes the last rows away", async () => {
      const { action, answers } = actionOf();
      const list = mount({
        rows: orders.slice(0, 1),
        defaultView: recordView(orderViews, "to-ship"),
        actions: [action],
        defaultSelection: ["SO-4120"],
      });
      await userEvent.click(list.button("Archive")!);
      list.set({ rows: [] });
      expect(list.button("Cancel")).toBeDefined();
      answers[0]!.resolve();
      await vi.waitFor(() => expect(list.region().dataset["view"]).toBe("no-match"));
      await vi.waitFor(() => expect(document.activeElement).toBe(list.region()));
    });
  });

  describe.runIf(scripted)("RecordList with a grid", () => {
    test("names the grid, counts its rows and hides a column", async () => {
      const source = orderSource();
      const query = vi.spyOn(source, "query");
      const list = mount({ grid: true, source, defaultView: recordView(orderViews, "to-ship") });
      await vi.waitFor(() => expect(list.count()).toBe("21 results"));
      expect(query.mock.calls.map(([{ limit }]) => limit)).toContain(0);
      const grid = () => list.find('[role="grid"]')!;
      expect(grid().ariaLabel).toBe("Orders, To ship");
      const headers = () =>
        [...grid().querySelectorAll('[role="columnheader"]')].map((entry) => entry.textContent);
      expect(headers()).toEqual(["Order", "Customer", "Status", "Ship by", "Total"]);
      await userEvent.click(list.button("Columns")!);
      const item = await vi.waitFor(() => {
        const found = [...document.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')];
        expect(found.map((entry) => entry.textContent!.trim())).toEqual([
          "Customer",
          "Status",
          "Ship by",
          "Total",
        ]);
        return found[1]!;
      });
      await userEvent.click(item);
      expect(headers()).toEqual(["Order", "Customer", "Ship by", "Total"]);
      expect(list.find(".culmen-record-list__changed")).not.toBeNull();
    });

    test("keeps the grid inside a parent with a height", async () => {
      const list = mount({ grid: true, source: orderSource() });
      const host = list.root.parentElement!;
      host.style.cssText += "; display: flex; flex-direction: column; block-size: 30rem";
      await vi.waitFor(() => expect(list.find('[role="grid"]')).not.toBeNull());
      expect(list.region().getBoundingClientRect().bottom).toBeCloseTo(
        host.getBoundingClientRect().bottom,
        0,
      );
    });

    test("says that nothing matches and shows the grid again after it", async () => {
      const list = mount({
        grid: true,
        source: orderSource(),
        defaultView: { ...recordView(orderViews), query: "nobody" },
      });
      await vi.waitFor(() => expect(list.region().dataset["view"]).toBe("no-match"));
      await userEvent.click(list.button("Clear search")!);
      await vi.waitFor(() => expect(list.find('[role="grid"]')).not.toBeNull());
    });
  });
}
