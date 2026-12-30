import "@culmen/tokens/theme.css";
import {
  createChange,
  createReferences,
  propCases,
  type ChangeDetails,
  type Reference,
  type ReferenceProps,
  type SpecProps,
} from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import type { ExportFormat, ExportRequest } from "@culmen/core/engines/export";
import {
  createMemoryRows,
  type CellChange,
  type GridColumn,
  type GridPage,
  type RowSource,
  writeToRows,
} from "@culmen/core/engines/grid";
import { createStagedChanges, type StagedChanges } from "@culmen/core/engines/operate";
import { openZip } from "@culmen/core/engines/zip";
import type { GridFilter } from "@culmen/core/filter";
import spec from "@culmen/core/specs/data-grid";
import type { UrlLink } from "@culmen/core/url-state";
import { afterAll, afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { clipboardEvent } from "./clipboard.ts";
import { renderMarkup, structure } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { openGrid } from "./samples/shared-grid.ts";

export interface GridTask {
  id: string;
  title: string;
  points: number | null;
  due: string;
  status: string;
  team: string;
}

export const dataGridColumns: readonly GridColumn<GridTask>[] = [
  { key: "id", header: "Id", width: 5, pin: "start" },
  { key: "title", header: "Title", width: 12, sortable: true, editable: true },
  {
    key: "points",
    header: "Points",
    type: "number",
    width: 8,
    sortable: true,
    editable: true,
  },
  { key: "due", header: "Due", type: "date", width: 10, editable: true },
  {
    key: "status",
    header: "Status",
    width: 8,
    options: [
      { value: "todo", label: "To do" },
      { value: "done", label: "Done" },
    ],
    editable: true,
  },
  { key: "team", header: "Team", width: 12 },
];

const tasks = (count: number): GridTask[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `T-${at + 1}`,
    title: `Task ${at + 1}`,
    points: (at * 7) % 13,
    due: "2026-12-01",
    status: at % 2 === 0 ? "todo" : "done",
    team: "Platform",
  }));

const memory = (count = 1000) =>
  createMemoryRows({
    rows: tasks(count),
    getRowId: ({ id }) => id,
    validate: ({ key, value }) =>
      key === "points" && Number(value) < 0 ? "Points cannot be negative." : undefined,
  });

const manyTasks = (size: () => number): RowSource<GridTask> => ({
  query: ({ offset, limit }) => ({
    total: size(),
    rows: Array.from({ length: Math.max(0, Math.min(limit, size() - offset)) }, (_, at) => {
      const row = offset + at + 1;
      const data = { title: `Task ${row}`, points: 1, due: "", status: "todo", team: "Platform" };
      return { id: `T-${row}`, version: "0", data: { ...data, id: `T-${row}` } };
    }),
  }),
});

interface LinkedColumn extends GridColumn<GridTask> {
  href?: (row: GridTask) => string | UrlLink | undefined;
}

export interface DataGridContract extends SpecProps<typeof spec>, ReferenceProps {
  class?: string;
  id?: string;
  "data-testid"?: string;
  source: RowSource<GridTask>;
  columns?: readonly LinkedColumn[];
  sort?: DataTableSort | null;
  filters?: readonly GridFilter[];
  staged?: StagedChanges;
  defaultCollapsedGroups?: readonly string[];
  groupBy?: string | null;
  collapsedGroups?: readonly string[];
  columnOrder?: readonly string[];
  defaultColumnOrder?: readonly string[];
  onColumnOrderChange?: (order: string[], details: ChangeDetails) => void;
  columnWidths?: Readonly<Record<string, number>>;
  defaultColumnWidths?: Readonly<Record<string, number>>;
  onColumnWidthsChange?: (widths: Record<string, number>, details: ChangeDetails) => void;
  onCollapsedGroupsChange?: (keys: readonly string[], details: ChangeDetails) => void;
  onSortChange?: (sort: DataTableSort | null, details: ChangeDetails) => void;
  onCellsChange?: (changes: readonly CellChange[], details: ChangeDetails) => void;
  toolbar?: string;
  exportFormats?: readonly ExportFormat[];
  exportName?: string;
  exportLimit?: number;
  onExport?: (request: ExportRequest, details: ChangeDetails) => void;
}

export type Render = (
  props: DataGridContract,
  container: HTMLElement,
) => { setProps: (props: Partial<DataGridContract>) => void; dispose: () => void };

export const renderDataGridMarkup: Render = (
  { source: _source, density, class: className },
  container,
) => ({
  dispose: renderMarkup(spec)(
    { ...(density && { density }), ...(className && { class: className }) },
    container,
  ),
  setProps: () => {},
});

const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const settle = async () => {
  for (let index = 0; index < 3; index += 1) await frame();
};

const addButton = () => {
  const button = document.body.appendChild(document.createElement("button"));
  button.textContent = "Outside";
  return button;
};

const focused = () => {
  const { activeElement } = document;
  return `${activeElement?.parentElement?.ariaRowIndex}/${activeElement?.ariaColIndex}`;
};

const clipboard = (
  type: "copy" | "cut" | "paste",
  text = "",
  target: Element = document.activeElement!,
) => {
  const data = new DataTransfer();
  if (type === "paste") data.setData("text/plain", text);
  target.dispatchEvent(clipboardEvent(type, data));
  return data.getData("text/plain");
};

const pointAt = (target: Element) => {
  const box = target.getBoundingClientRect();
  return { clientX: box.left + 8, clientY: box.top + 8, bubbles: true };
};

const pointer = (target: EventTarget, type: string, clientX: number, pointerType = "mouse") => {
  const box = target instanceof Element ? target.getBoundingClientRect() : { top: 0, height: 0 };
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      pointerType,
      buttons: type === "pointerup" ? 0 : 1,
      clientX,
      clientY: box.top + box.height / 2,
    }),
  );
};

const middle = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
};

const hold = async (target: Element, by: number, pointerType?: string) => {
  const from = middle(target);
  pointer(target, "pointerdown", from, pointerType);
  pointer(target, "pointermove", from + by, pointerType);
  await settle();
  return async () => {
    pointer(target, "pointerup", from + by, pointerType);
    await settle();
  };
};

const dragMouse = async (from: Element, to: Element, x: number, targetPosition?: number) => {
  const y = from.getBoundingClientRect().height / 2;
  await userEvent.dragAndDrop(from, to, {
    sourcePosition: { x, y },
    targetPosition: { x: targetPosition ?? to.getBoundingClientRect().width - 6, y },
    steps: 8,
  } as object);
  await settle();
};

const unsized = <C extends { width?: number }>(column: C): C => {
  const copy = { ...column };
  delete copy.width;
  return copy;
};

const refuse = (_: unknown, details: ChangeDetails) => details.cancel();

const bandedColumns = dataGridColumns.map((column) =>
  ["points", "due"].includes(column.key) ? { ...column, bands: ["Plan"] } : column,
);

const suggestAs = (rowId: string, key: string, before: unknown, after: unknown) => ({
  target: rowId,
  key,
  label: key,
  before,
  after,
  by: { kind: "agent", id: "a1", name: "Triage" } as const,
});

const focusedText = () => document.activeElement!.textContent;

const inView = (cell: Element, grid: Element) => {
  const box = cell.getBoundingClientRect();
  const edges = grid.getBoundingClientRect();
  const head = grid.querySelector(".culmen-data-grid__head")!.getBoundingClientRect();
  const pinned = grid.querySelector('[data-pin="start"]')!.getBoundingClientRect();
  return (
    box.top >= head.bottom - 1 &&
    box.bottom <= edges.top + grid.clientHeight + 1 &&
    box.left >= pinned.right - 1 &&
    box.right <= edges.left + grid.clientWidth + 1
  );
};

const pressed = () => createChange("reference-press", { source: "mouse" });
const referTo = (rows: readonly string[], columns: readonly string[]): Reference => ({
  surface: "tasks",
  kind: "cells",
  rows,
  columns,
  label: "The target",
});
const referred = (root: Element) =>
  [...root.querySelectorAll("[data-referred]")].map(({ textContent }) => textContent);

const referenceSurface = () => {
  const picked: Reference[] = [];
  return {
    picked,
    props: {
      surface: "tasks",
      references: createReferences(),
      onRefer: (reference: Reference) => void picked.push(reference),
    },
  };
};

const watchSaves = () => {
  const saved: { name: string; file: Blob }[] = [];
  const files: Blob[] = [];
  const create = vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
    files.push(file as Blob);
    return "blob:saved";
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, file: files.at(-1)! });
  });
  return {
    saved,
    stop: () => {
      create.mockRestore();
      click.mockRestore();
    },
    lines: async () => {
      await expect.poll(() => saved.length, { timeout: 5000 }).toBeGreaterThan(0);
      const text = await saved.at(-1)!.file.text();
      return text.replace("\uFEFF", "").trimEnd().split("\r\n");
    },
  };
};

const linked = (href: LinkedColumn["href"]) =>
  dataGridColumns.map((column) =>
    column.key === "title" ? Object.assign({ ...column }, { href }) : column,
  );

export function describeDataGrid(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<DataGridContract> = {}, style = "") => {
    const host = document.createElement("main");
    host.style.cssText = `block-size: 20rem; inline-size: 30rem; ${style}`;
    document.body.append(host);
    const { dispose, setProps } = render({ source: memory(), ...overrides }, host);
    disposers.push(dispose);
    await settle();
    const root = host.querySelector<HTMLElement>(".culmen-data-grid")!;
    const grid = root.querySelector<HTMLElement>('[role="grid"]')!;
    const cell = (row: number, column: number) =>
      root.querySelector<HTMLElement>(
        `.culmen-data-grid__row[aria-rowindex="${row + 1}"] > [aria-colindex="${column}"]`,
      )!;
    return {
      host,
      root,
      grid,
      cell,
      setProps,
      dispose,
      header: (column: number) => cell(0, column),
      drawn: () => [...root.querySelectorAll<HTMLElement>(".culmen-data-grid__rows > *")],
      field: () => root.querySelector<HTMLInputElement>(".culmen-data-grid__editor"),
      problem: () => root.querySelector<HTMLElement>(".culmen-data-grid__problem"),
      choice: (label: string) =>
        [...root.querySelectorAll("button")].find((button) => button.textContent === label)!,
      said: () => root.querySelector(".culmen-data-grid__status")!.textContent,
      titles: (count = 3) => Array.from({ length: count }, (_, at) => cell(at + 1, 2).textContent),
      scrollTo: async (top: number) => {
        grid.scrollTop = top;
        await settle();
      },
      press: async (keys: string) => {
        await userEvent.keyboard(keys);
        await settle();
      },
      click: async (element: Element) => {
        await userEvent.click(element);
        await settle();
      },
    };
  };

  const arranged = async (props: Partial<DataGridContract> = {}, style = "") => {
    const orders: string[][] = [];
    const widths: Record<string, number>[] = [];
    const mounted = await mount(
      {
        columnMove: true,
        columnResize: true,
        onColumnOrderChange: (order) => void orders.push(order),
        onColumnWidthsChange: (next) => void widths.push(next),
        ...props,
      },
      `inline-size: 60rem; ${style}`,
    );
    const { root } = mounted;
    const headers = () => [...root.querySelectorAll<HTMLElement>(".culmen-data-grid__header")];
    const header = (name: string) => headers().find(({ ariaLabel }) => ariaLabel === name)!;
    const part = (name: string, of: "menu" | "resize") =>
      header(name).querySelector<HTMLElement>(`.culmen-data-grid__${of}`)!;
    return {
      ...mounted,
      orders,
      widths,
      headerOf: header,
      part,
      names: () => headers().map(({ ariaLabel }) => ariaLabel!),
      cells: (row: number) =>
        mounted.drawn()[row]!.querySelectorAll<HTMLElement>('[role="gridcell"]'),
      size: (name: string) => header(name).getBoundingClientRect().width / 16,
      choose: async (name: string) => {
        await userEvent.click(page.getByRole("menuitem", { name, exact: true }));
        await settle();
        await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
        await settle();
      },
      disabled: () =>
        [...document.querySelectorAll('[role="menuitem"][aria-disabled="true"]')].map(
          ({ textContent }) => textContent,
        ),
      open: async (name: string) => {
        await mounted.click(part(name, "menu"));
        await expect.element(page.getByRole("menu")).toBeVisible();
      },
    };
  };

  const exporting = async (props: Partial<DataGridContract> = {}) => {
    const saves = watchSaves();
    disposers.push(saves.stop);
    const mounted = await mount({ exportFormats: ["csv"], ...props });
    const button = page.getByRole("button", { name: "Export", exact: true });
    const status = () => mounted.root.querySelector(".culmen-data-grid__export-status");
    return {
      ...mounted,
      ...saves,
      button,
      status,
      start: async (rows?: string | RegExp, format = "CSV") => {
        await userEvent.click(button);
        if (rows === undefined) return;
        const group = page.getByRole("group", { name: rows });
        await userEvent.click(group.getByRole("menuitem", { name: format }));
      },
    };
  };

  const watchLinks = () => {
    const followed: string[] = [];
    const follow = (event: Event) => {
      const link = (event.target as Element).closest("a");
      if (!link) return;
      event.preventDefault();
      followed.push(link.getAttribute("href")!);
    };
    window.addEventListener("click", follow);
    disposers.push(() => window.removeEventListener("click", follow));
    return followed;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
    document.body.removeAttribute("dir");
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("DataGrid in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount(props);
      await expectNoAxeViolations();
    });
  });

  describe.runIf(scripted)("DataGrid links", () => {
    test("opens a row with Enter, still edits with F2, and adds no tab stop", async () => {
      const followed = watchLinks();
      const { cell, field, press, click, root } = await mount({
        columns: linked(({ id }) => `/tasks/${id}`),
      });
      await click(cell(1, 1));
      await press("{ArrowRight}{Enter}");
      expect(followed).toEqual(["/tasks/T-1"]);
      expect(field()).toBeNull();
      expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      await press("{F2}");
      expect(field()!.value).toBe("Task 1");
      await expectNoAxeViolations();
    });

    test("keeps the keyboard in the grid after a click on a link", async () => {
      const followed = watchLinks();
      const { cell, click, press } = await mount({ columns: linked(({ id }) => `/tasks/${id}`) });
      await click(cell(2, 2).querySelector("a")!);
      expect(followed).toEqual(["/tasks/T-2"]);
      expect(document.activeElement).toBe(cell(2, 2));
      await press("{ArrowDown}{Enter}");
      expect(followed).toEqual(["/tasks/T-2", "/tasks/T-3"]);
    });

    test("lets the app change the page itself, by mouse and keyboard", async () => {
      const opened: string[] = [];
      const linkTo = (id: string): UrlLink => ({
        href: `?task=${id}`,
        onClick: (event) => {
          event.preventDefault();
          opened.push(id);
        },
      });
      const { cell, click, press } = await mount({ columns: linked(({ id }) => linkTo(id)) });
      const link = cell(2, 2).querySelector("a")!;
      expect(link.getAttribute("href")).toBe("?task=T-2");
      await click(link);
      expect(document.activeElement).toBe(cell(2, 2));
      await press("{ArrowDown}{Enter}");
      expect(opened).toEqual(["T-2", "T-3"]);
    });

    test("shows an unsafe address as text", async () => {
      const { cell } = await mount({ columns: linked(() => "javascript:alert(1)") });
      expect(cell(1, 2).querySelector("a")).toBeNull();
      expect(cell(1, 2).textContent).toBe("Task 1");
    });
  });

  describe("DataGrid spec conformance", () => {
    test("renders the markup in the spec", async () => {
      const { root } = await mount({ source: memory(2) });
      const rendered = root.cloneNode(true) as Element;
      for (const element of [rendered, ...rendered.querySelectorAll("[style]")])
        element.removeAttribute("style");
      const expected = document.createElement("div");
      disposers.push(renderDataGridMarkup({ source: memory(2) }, expected).dispose);
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle((await mount()).root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test.runIf(scripted)("forwards an id and data attributes to the root", async () => {
      const { root } = await mount({ id: "app-part", "data-testid": "part" });
      expect([root.id, root.dataset["testid"]]).toEqual(["app-part", "part"]);
    });

    test("forwards class to the root", async () => {
      const { root } = await mount({ class: "app-tasks" });
      expect(root.classList.contains("app-tasks")).toBe(true);
    });

    test("draws rows at least 24 CSS pixels high, less in compact density", async () => {
      const heights = [];
      for (const density of spec.props.density.type)
        heights.push((await mount({ density })).cell(1, 1).parentElement!.offsetHeight);
      expect(heights[1]).toBeGreaterThanOrEqual(24);
      expect(heights[0]).toBeGreaterThan(heights[1]!);
    });
  });

  describe.runIf(scripted)("DataGrid rows", () => {
    test("keeps the focus and the picked choice when it gets new column objects", async () => {
      const { cell, click, press, setProps, field } = await mount();
      const copies = () => dataGridColumns.map((column) => ({ ...column }));
      await click(cell(1, 2));
      setProps({ columns: copies() });
      await settle();
      expect(document.activeElement).toBe(cell(1, 2));
      const choice = dataGridColumns.findIndex(({ options }) => options) + 1;
      await click(cell(1, choice));
      await press("{F2}");
      const other = [...(field() as unknown as HTMLSelectElement).options].at(-1)!.value;
      await userEvent.selectOptions(field()!, other);
      setProps({ columns: copies() });
      await settle();
      expect(field()!.value).toBe(other);
    });

    test("keeps only rows near the view in the page and says where each one is", async () => {
      const { grid, drawn, cell, header, scrollTo } = await mount();
      expect(grid.ariaRowCount).toBe("1001");
      const [slot] = drawn();
      const count = drawn().length;
      expect(count).toBeLessThan(30);
      await scrollTo(18_000);
      expect(drawn()).toHaveLength(count);
      expect(drawn()[0]).toBe(slot);
      expect(cell(501, 1).textContent).toBe("T-501");
      const top = header(1).getBoundingClientRect().bottom;
      expect(cell(501, 1).getBoundingClientRect().top).toBeCloseTo(top, 0);
      await scrollTo(1_000_000);
      expect(drawn().at(-1)!.ariaRowIndex).toBe("1001");
      expect(cell(1000, 1).getBoundingClientRect().bottom).toBeCloseTo(
        grid.getBoundingClientRect().top + grid.clientHeight,
        0,
      );
    });

    test("keeps a pinned column in view while the others scroll under it", async () => {
      const { grid, cell, header } = await mount();
      const left = cell(1, 1).getBoundingClientRect().left;
      const second = cell(1, 2).getBoundingClientRect().left;
      grid.scrollLeft = 120;
      await settle();
      expect(cell(1, 1).getBoundingClientRect().left).toBeCloseTo(left, 0);
      expect(header(1).getBoundingClientRect().left).toBeCloseTo(left, 0);
      expect(cell(1, 2).getBoundingClientRect().left).toBeCloseTo(second - 120, 0);
      expect(header(2).getBoundingClientRect().left).toBeCloseTo(second - 120, 0);
    });

    test("is busy and shows a bar in each cell until its row is loaded", async () => {
      const rows = memory();
      const answers: (() => void)[] = [];
      const { grid, cell, scrollTo } = await mount({
        source: {
          query: (query, signal) =>
            new Promise<GridPage<GridTask>>((resolve) => {
              answers.push(() => resolve(rows.query(query, signal)));
            }),
        },
      });
      const bar = (at: number) => getComputedStyle(cell(at, 2), "::before").content;
      expect(grid.ariaBusy).toBe("true");
      expect(cell(1, 2).textContent).toBe("");
      expect(bar(1)).toBe('""');
      answers.shift()!();
      await settle();
      expect(grid.ariaBusy).toBeNull();
      expect(cell(1, 2).textContent).toBe("Task 1");
      expect(bar(1)).toBe("none");
      await scrollTo(18_000);
      expect(grid.ariaBusy).toBe("true");
      expect(cell(505, 2).textContent).toBe("");
      expect(bar(505)).toBe('""');
      expect(cell(505, 2).hasAttribute("aria-readonly")).toBe(false);
    });

    test("says that rows could not load and loads them again when asked", async () => {
      const rows = memory();
      let offline = true;
      const { root, choice, click, titles, said } = await mount({
        source: {
          query: async (query, signal) => {
            if (offline) throw new Error("offline");
            return rows.query(query, signal);
          },
        },
      });
      expect(said()).toBe("The rows could not be loaded.");
      await expectNoAxeViolations();
      offline = false;
      await click(choice("Try again"));
      expect(titles(1)).toEqual(["Task 1"]);
      expect(root.querySelector(".culmen-data-grid__failure")).toBeNull();
    });

    test("says when no row matches, and goes back to the top for new filters", async () => {
      const { root, grid, setProps, scrollTo, titles } = await mount();
      await scrollTo(9000);
      setProps({ filters: [{ key: "status", operator: "is", values: ["done"] }] });
      await settle();
      expect(grid.scrollTop).toBe(0);
      expect(titles()).toEqual(["Task 2", "Task 4", "Task 6"]);
      setProps({ filters: [{ key: "status", operator: "is", values: ["none"] }] });
      await settle();
      expect(root.querySelector(".culmen-data-grid__empty")!.textContent).toBe("No results.");
      await expectNoAxeViolations();
    });

    test("holds its place while it is hidden and when the density changes", async () => {
      const { host, drawn, cell, setProps, scrollTo, header } = await mount({}, "display: none");
      expect(drawn()).toHaveLength(0);
      host.style.display = "";
      await settle();
      await scrollTo(3600);
      const atTop = () =>
        cell(101, 1).getBoundingClientRect().top - header(1).getBoundingClientRect().bottom;
      expect(atTop()).toBeCloseTo(0, 0);
      host.style.display = "none";
      await settle();
      host.style.display = "";
      await settle();
      expect(atTop()).toBeCloseTo(0, 0);
      setProps({ density: "compact" });
      await settle();
      expect(atTop()).toBeCloseTo(0, 0);
    });

    test("shows every row of a short list in a container without a height", async () => {
      const { grid, drawn } = await mount({ source: memory(5) }, "block-size: auto");
      expect(drawn()).toHaveLength(5);
      expect(grid.scrollHeight).toBe(grid.clientHeight);
    });
  });

  describe.runIf(scripted)("DataGrid keyboard", () => {
    test("has one tab stop, and moves the focus with the keys", async () => {
      const { root, press } = await mount();
      const after = addButton();
      await press("{Tab}");
      expect(focused()).toBe("2/1");
      await press("{ArrowDown}{ArrowRight}{ArrowRight}");
      expect(focused()).toBe("3/3");
      expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      await press("{ArrowUp}{ArrowUp}{Home}{ArrowUp}");
      expect(focused()).toBe("1/1");
      await press("{Tab}");
      expect(document.activeElement).toBe(after);
      await press("{Shift>}{Tab}{/Shift}");
      expect(focused()).toBe("1/1");
    });

    test("shows the whole active cell, clear of the header and the pinned column", async () => {
      const { grid, cell, press, click } = await mount();
      await click(cell(1, 2));
      for (const keys of [
        "{End}",
        "{PageDown}",
        "{PageDown}",
        "{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}",
        "{PageUp}",
        "{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}",
        "{Control>}{End}{/Control}",
      ]) {
        await press(keys);
        expect(document.activeElement!.role).toBe("gridcell");
        expect(inView(document.activeElement!, grid), keys).toBe(true);
      }
      expect(focused()).toBe("1001/6");
      await press("{Control>}{Home}{/Control}");
      expect(focused()).toBe("2/1");
      expect(grid.scrollTop).toBe(0);
    });

    test("reaches every one of ten million rows by scrollbar, wheel and keyboard", async () => {
      let size = 10_000_000;
      let tell: ((ids: readonly string[]) => void) | undefined;
      const { grid, cell, press, click, scrollTo, header } = await mount({
        source: {
          ...manyTasks(() => size),
          subscribe: (listener) => {
            tell = listener;
            return () => {};
          },
        },
      });
      expect(grid.ariaRowCount).toBe("10000001");
      const shown = () => {
        const { bottom } = header(1).getBoundingClientRect();
        const end = grid.getBoundingClientRect().top + grid.clientHeight;
        return [...grid.querySelectorAll('[role="row"] > [aria-colindex="1"][role="gridcell"]')]
          .filter((entry) => {
            const box = entry.getBoundingClientRect();
            return box.top >= bottom - 1 && box.bottom <= end + 1;
          })
          .map((entry) => {
            const row = Number(entry.parentElement!.ariaRowIndex) - 1;
            expect(entry.textContent).toBe(`T-${row}`);
            return row;
          });
      };
      await scrollTo(grid.scrollHeight);
      expect(shown().at(-1)).toBe(10_000_000);
      size -= 1000;
      tell!([]);
      await settle();
      expect(shown().at(-1)).toBe(size);
      size += 1000;
      tell!([]);
      await settle();
      await scrollTo(grid.scrollHeight / 2);
      const [half] = shown();
      expect(half! / 10_000_000).toBeCloseTo(0.5, 2);
      await scrollTo(grid.scrollTop + 36 * 3);
      expect(shown()[0]).toBe(half! + 3);
      await click(cell(half! + 4, 2));
      await press("{PageDown}");
      expect(focused()).not.toBe(`${half! + 5}/2`);
      expect(inView(document.activeElement!, grid)).toBe(true);
      await press("{PageUp}{ArrowUp}");
      expect(focused()).toBe(`${half! + 4}/2`);
      await scrollTo(200);
      await press("{ArrowDown}");
      expect(focused()).toBe(`${half! + 5}/2`);
      expect(inView(document.activeElement!, grid)).toBe(true);
      await press("{Control>}{End}{/Control}");
      expect(focused()).toBe("10000001/6");
      expect(inView(document.activeElement!, grid)).toBe(true);
      await press("{ArrowUp}");
      expect(focused()).toBe("10000000/6");
      await press("{Control>}{Home}{/Control}");
      expect(focused()).toBe("2/1");
      expect(grid.scrollTop).toBe(0);
    });

    test("keeps to the same rows on a long way by wheel through ten million", async () => {
      const { grid, header, scrollTo } = await mount({ source: manyTasks(() => 10_000_000) });
      const firstShown = () => {
        const { bottom } = header(1).getBoundingClientRect();
        const first = [
          ...grid.querySelectorAll('[role="row"] > [aria-colindex="1"][role="gridcell"]'),
        ].find((entry) => entry.getBoundingClientRect().top >= bottom - 1);
        return Number(first?.parentElement!.ariaRowIndex) - 1;
      };
      await scrollTo(grid.scrollHeight / 2);
      const start = firstShown();
      let shifts = 0;
      for (let step = 1; step <= 80; step++) {
        const wanted = grid.scrollTop + 36 * 100;
        await scrollTo(wanted);
        if (Math.abs(grid.scrollTop - wanted) > 36) shifts++;
        expect(firstShown()).toBe(start + step * 100);
      }
      expect(shifts).toBeGreaterThan(0);
    });

    test("holds the focus itself while the active cell is away, and goes back at the next key", async () => {
      const { grid, cell, press, click, scrollTo } = await mount();
      await click(cell(3, 2));
      await scrollTo(60);
      expect(focused()).toBe("4/2");
      await scrollTo(9000);
      expect(document.activeElement).toBe(grid);
      expect(grid.tabIndex).toBe(0);
      expect(grid.scrollTop).toBe(9000);
      await press("{ArrowDown}");
      expect(focused()).toBe("5/2");
      await scrollTo(9000);
      await press("New name{Enter}");
      expect(cell(4, 2).textContent).toBe("New name");
    });

    test("moves the other way with the arrows in right-to-left text", async () => {
      document.body.dir = "rtl";
      const { cell, click, press, grid } = await mount();
      await click(cell(1, 2));
      await press("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
      expect(focused()).toBe("2/5");
      const box = document.activeElement!.getBoundingClientRect();
      expect(box.left).toBeGreaterThanOrEqual(grid.getBoundingClientRect().left - 1);
    });

    test("sorts with Enter and with a click, says so, and marks the header", async () => {
      const onSortChange = vi.fn();
      const { header, click, press, titles, said, grid, scrollTo } = await mount({ onSortChange });
      await scrollTo(9000);
      await click(header(3));
      expect(header(3).ariaSort).toBe("ascending");
      expect(header(2).ariaSort).toBe("none");
      expect(header(1).ariaSort).toBeNull();
      expect(said()).toBe("Sorted by Points, ascending");
      expect(grid.scrollTop).toBe(0);
      expect(titles()).toEqual(["Task 1", "Task 14", "Task 27"]);
      await press("{Enter}");
      expect(header(3).ariaSort).toBe("descending");
      expect(focused()).toBe("1/3");
      expect(onSortChange).toHaveBeenLastCalledWith(
        { key: "points", direction: "descending" },
        expect.objectContaining({ reason: "sort-press", source: "keyboard" }),
      );
      await press("{Enter}");
      expect(onSortChange.mock.lastCall![0]).toBeNull();
      expect(titles()).toEqual(["Task 1", "Task 2", "Task 3"]);
    });

    test("keeps a controlled or refused sort as it was", async () => {
      const { header, click, setProps } = await mount({ sort: null });
      await click(header(2));
      expect(header(2).ariaSort).toBe("none");
      setProps({ sort: { key: "title", direction: "descending" } });
      await settle();
      expect(header(2).ariaSort).toBe("descending");
    });
  });

  describe.runIf(scripted)("DataGrid editing", () => {
    test("replaces a value by typing, saves it with Enter and moves down", async () => {
      const onCellsChange = vi.fn();
      const { cell, click, press, field } = await mount({ onCellsChange });
      await click(cell(1, 2));
      await press("Plan");
      expect(document.activeElement).toBe(field());
      expect(field()!.value).toBe("Plan");
      await expectNoAxeViolations();
      await press("{Enter}");
      expect(field()).toBeNull();
      expect(cell(1, 2).textContent).toBe("Plan");
      expect(focused()).toBe("3/2");
      expect(onCellsChange).toHaveBeenCalledExactlyOnceWith(
        [{ rowId: "T-1", key: "title", value: "Plan", before: "Task 1", version: "0" }],
        expect.objectContaining({ reason: "cell-edit", source: "keyboard" }),
      );
    });

    test("edits the value with F2 or a double click, and gives up with Escape", async () => {
      const { cell, click, press, field } = await mount();
      await click(cell(1, 2));
      await press("{F2} b{Escape}");
      expect(cell(1, 2).textContent).toBe("Task 1");
      expect(document.activeElement).toBe(cell(1, 2));
      await userEvent.dblClick(cell(2, 2));
      await settle();
      expect(document.activeElement).toBe(field());
      const box = field()!.getBoundingClientRect();
      const under = cell(2, 2).getBoundingClientRect();
      expect(box.left).toBeCloseTo(under.left, 0);
      expect(box.top).toBeCloseTo(under.top, 0);
      expect(box.width).toBeCloseTo(under.width, 0);
      await press(" b");
      await click(cell(5, 3));
      expect(cell(2, 2).textContent).toBe("Task 2 b");
      expect(focused()).toBe("6/3");
    });

    test("saves with Tab and moves right through a number, a date and a choice", async () => {
      const { cell, click, press, field } = await mount();
      await click(cell(1, 3));
      await press("42{Tab}");
      expect(cell(1, 3).textContent).toBe("42");
      await press("{F2}");
      expect(field()!.type).toBe("date");
      await userEvent.fill(field()!, "2026-03-09");
      await press("{Tab}{Enter}");
      expect(cell(1, 4).textContent).toContain("2026");
      expect(cell(1, 4).textContent).toContain("9");
      await userEvent.selectOptions(field()!, "Done");
      await press("{Tab}");
      expect(cell(1, 5).textContent).toBe("Done");
      expect(focused()).toBe("2/6");
      expect(cell(1, 6).ariaReadOnly).toBe("true");
      expect(cell(1, 5).ariaReadOnly).toBeNull();
      await press("x{F2}{Enter}{Delete}");
      expect(field()).toBeNull();
      expect(cell(1, 6).textContent).toBe("Platform");
    });

    test("starts a choice or a date with the typed key", async () => {
      const { cell, click, press, field, problem } = await mount();
      await click(cell(1, 5));
      await press("d");
      expect(field()!.value).toBe("done");
      await press("{Enter}");
      expect(cell(1, 5).textContent).toBe("Done");
      await click(cell(1, 4));
      await press("x{Enter}");
      expect(cell(1, 4).dataset.status).toBeUndefined();
      await press("{F2}{Backspace}{Enter}");
      expect(problem()!.textContent).toBe("Enter a full date.");
      await press("{Escape}");
      expect(cell(2, 4).textContent).toBe(cell(1, 4).textContent);
    });

    test("keeps a value it cannot read, says why, and does not let go of it", async () => {
      const { cell, click, press, field, problem, said } = await mount();
      const outside = addButton();
      await click(cell(1, 3));
      await press("lots{Enter}");
      expect(field()!.value).toBe("lots");
      expect(field()!.ariaInvalid).toBe("true");
      expect(field()!.getAttribute("aria-describedby")).toBe(problem()!.querySelector("[id]")!.id);
      expect(problem()!.textContent).toBe("Enter a number.");
      expect(said()).toBe("Enter a number.");
      await expectNoAxeViolations();
      await click(cell(5, 5));
      expect(document.activeElement).toBe(field());
      await click(outside);
      expect(field()!.value).toBe("lots");
      await userEvent.fill(field()!, "8");
      await settle();
      expect(problem()).toBeNull();
      await press("{Enter}");
      expect(cell(1, 3).textContent).toBe("8");
    });

    test("saves when the focus leaves the grid", async () => {
      const { cell, click, press, field } = await mount();
      const outside = addButton();
      await click(cell(1, 2));
      await press("Left");
      await click(outside);
      expect(field()).toBeNull();
      expect(cell(1, 2).textContent).toBe("Left");
      expect(document.activeElement).toBe(outside);
    });

    test.for([
      ["saves typed text", "Left", [["Left"]]],
      ["saves nothing when nothing was typed", "{F2}", []],
    ] as const)("%s when the grid is removed", async ([, keys, saved]) => {
      const onCellsChange = vi.fn();
      const { cell, click, press, field, dispose } = await mount({ onCellsChange });
      await click(cell(1, 2));
      await press(keys);
      expect(field()).not.toBeNull();
      dispose();
      expect(
        onCellsChange.mock.calls.map(([changes]) => changes.map(({ value }: CellChange) => value)),
      ).toEqual(saved);
    });

    test("keeps typed text and the focus when the open editor scrolls away", async () => {
      const { cell, click, press, field, scrollTo } = await mount();
      await click(cell(2, 2));
      await press("Half a na");
      const input = field();
      await scrollTo(9000);
      expect(field()).toBe(input);
      expect(document.activeElement).toBe(input);
      await press("me{Enter}");
      expect(focused()).toBe("4/2");
      expect(cell(2, 2).textContent).toBe("Half a name");
    });

    test("clears a cell with Delete, and keeps an edited row in its place", async () => {
      const { cell, click, press, titles } = await mount({
        sort: { key: "points", direction: "ascending" },
      });
      await click(cell(1, 3));
      await press("99{Enter}{Delete}");
      expect([cell(1, 3).textContent, cell(2, 3).textContent]).toEqual(["99", ""]);
      expect(titles()).toEqual(["Task 1", "Task 14", "Task 27"]);
    });

    test("leaves the cell as it was when the change is refused", async () => {
      const commit = vi.fn();
      const { cell, click, press, field } = await mount({
        source: { ...memory(), commit },
        onCellsChange: (_, details) => details.cancel(),
      });
      await click(cell(1, 2));
      await press("Other{Enter}");
      expect(field()).toBeNull();
      expect(cell(1, 2).textContent).toBe("Task 1");
      expect(commit).not.toHaveBeenCalled();
    });

    test("shows what others change at once", async () => {
      const source = memory();
      const { cell } = await mount({ source });
      await source.commit([{ rowId: "T-2", key: "title", value: "Theirs", version: "0" }]);
      await settle();
      expect(cell(2, 2).textContent).toBe("Theirs");
    });

    test("asks which value to keep in a conflict, by keyboard and by mouse", async () => {
      const rows = memory();
      const theirs = (value: string, version: string) =>
        rows.commit([{ rowId: "T-1", key: "title", value, version }]);
      const { subscribe: _, ...source } = rows;
      const { cell, click, press, problem, choice, said } = await mount({ source });
      await theirs("Theirs", "0");
      await click(cell(1, 2));
      await press("Mine{Enter}");
      expect(cell(1, 2).textContent).toBe("Mine");
      expect(cell(1, 2).dataset.status).toBe("conflict");
      expect(cell(1, 2).ariaInvalid).toBe("true");
      expect(getComputedStyle(cell(1, 2), "::after").content).toContain("\u2260");
      expect(said()).toBe("Title, row 2: This changed to Theirs in the meantime.");
      expect(problem()).toBeNull();
      await press("{ArrowUp}");
      expect(problem()!.textContent).toContain("This changed to Theirs in the meantime.");
      expect(cell(1, 2).getAttribute("aria-describedby")).toBe(
        problem()!.querySelector("[id]")!.id,
      );
      await expectNoAxeViolations();
      await press("{Tab}");
      expect(document.activeElement).toBe(choice("Keep mine"));
      await press("{Escape}");
      expect(document.activeElement).toBe(cell(1, 2));
      await press("{Tab}{Enter}");
      expect(problem()).toBeNull();
      expect(cell(1, 2).textContent).toBe("Mine");
      expect(cell(1, 2).dataset.status).toBeUndefined();
      expect(document.activeElement).toBe(cell(1, 2));

      await theirs("Again", "2");
      await press("Mine too{Enter}{ArrowUp}");
      await click(choice("Take theirs"));
      expect(cell(1, 2).textContent).toBe("Again");
      expect(document.activeElement).toBe(cell(1, 2));
    });

    test("shows why a value was rejected, and drops it when asked", async () => {
      const { cell, click, press, problem, choice } = await mount();
      await click(cell(1, 3));
      await press("-5{Enter}{ArrowUp}");
      expect(cell(1, 3).textContent).toBe("-5");
      expect(cell(1, 3).dataset.status).toBe("rejected");
      expect(problem()!.textContent).toContain("Points cannot be negative.");
      await click(choice("Discard my change"));
      expect(cell(1, 3).textContent).toBe("0");
      expect(problem()).toBeNull();
    });

    test("marks an edit that was not saved, and saves it when asked again", async () => {
      const rows = memory();
      let offline = true;
      const { cell, click, press, choice, said } = await mount({
        source: {
          ...rows,
          commit: async (edits) => {
            if (offline) throw new Error("offline");
            return rows.commit(edits);
          },
        },
      });
      await click(cell(1, 2));
      await press("Later{Enter}{ArrowUp}");
      expect(cell(1, 2).textContent).toBe("Later");
      expect(cell(1, 2).dataset.status).toBe("unsaved");
      expect(said()).toBe("Title, row 2: This change is not saved yet.");
      offline = false;
      await click(choice("Try again"));
      expect(cell(1, 2).dataset.status).toBeUndefined();
      expect(cell(1, 2).textContent).toBe("Later");
    });

    test("selects cells with the keyboard, copies them and pastes them elsewhere", async () => {
      const { root, cell, click, press, said } = await mount();
      const selected = () =>
        [...root.querySelectorAll("[aria-selected]")].map((entry) => entry.textContent);
      await click(cell(1, 2));
      expect(selected()).toEqual([]);
      await press("{Shift>}{ArrowDown}{ArrowRight}{/Shift}");
      expect(selected()).toEqual(["Task 1", "0", "Task 2", "7"]);
      expect(said()).toBe("Selected Title, row 2, to Points, row 3");
      expect(document.activeElement).toBe(cell(1, 2));
      await expectNoAxeViolations();
      const text = clipboard("copy");
      expect(text).toBe("Task 1\t0\nTask 2\t7");
      await press("{ArrowDown}{ArrowDown}{ArrowDown}");
      expect(selected()).toEqual([]);
      clipboard("paste", text);
      await settle();
      expect([cell(4, 2), cell(5, 3)].map((entry) => entry.textContent)).toEqual(["Task 1", "7"]);
      expect(selected()).toEqual(["Task 1", "0", "Task 2", "7"]);
      await press("{Control>}z{/Control}");
      expect([cell(4, 2), cell(5, 3)].map((entry) => entry.textContent)).toEqual(["Task 4", "2"]);
    });

    test("copies and pastes when the browser sends the event to the page and not to the cell", async () => {
      const { cell, click } = await mount();
      await click(cell(1, 2));
      const text = clipboard("copy", "", document.body);
      expect(text).toBe("Task 1");
      await click(cell(2, 2));
      clipboard("paste", text, document.body);
      await settle();
      expect(cell(2, 2).textContent).toBe("Task 1");
      cell(2, 2).blur();
      expect(clipboard("copy", "", document.body)).toBe("");
    });

    test("scrolls to the end of a growing selection and keeps the active cell", async () => {
      const { grid, cell, click, press } = await mount();
      await click(cell(1, 2));
      await press("{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}");
      expect(inView(cell(1000, 2), grid)).toBe(true);
      expect(cell(1000, 2).ariaSelected).toBe("true");
      await press("{Escape}{ArrowDown}");
      expect(focused()).toBe("3/2");
      expect(inView(cell(2, 2), grid)).toBe(true);
    });

    test("cuts cells and says how many pasted values were left out", async () => {
      const { root, cell, click } = await mount();
      await click(cell(1, 2));
      expect(clipboard("cut")).toBe("Task 1");
      await settle();
      expect(cell(1, 2).textContent).toBe("");
      await click(cell(1, 5));
      clipboard("paste", "Done\tMine");
      await settle();
      expect(cell(1, 5).textContent).toBe("Done");
      const notice = () => root.querySelector(".culmen-data-grid__notice")?.textContent;
      expect(notice()).toMatch(/: 1$/);
      await click(cell(2, 2));
      expect(notice()).toBeUndefined();
    });

    test("selects cells by dragging and by Shift with a click", async () => {
      const { root, cell, click } = await mount();
      const count = () => root.querySelectorAll("[aria-selected]").length;
      await click(cell(1, 2));
      cell(1, 2).dispatchEvent(
        new PointerEvent("pointerdown", { ...pointAt(cell(1, 2)), pointerType: "mouse" }),
      );
      document.dispatchEvent(new PointerEvent("pointermove", pointAt(cell(3, 3))));
      await settle();
      document.dispatchEvent(new PointerEvent("pointerup"));
      expect(count()).toBe(6);
      document.dispatchEvent(new PointerEvent("pointermove", pointAt(cell(5, 3))));
      await settle();
      expect(count()).toBe(6);
      await userEvent.click(cell(2, 2), { modifiers: ["Shift"] });
      await settle();
      expect(count()).toBe(2);
      expect(document.activeElement).toBe(cell(1, 2));
      await click(cell(4, 2));
      expect(count()).toBe(0);
    });

    test("shows what an agent suggests until the person keeps or undoes it", async () => {
      const source = memory();
      const staged = createStagedChanges({ write: writeToRows(source) });
      const { root, cell, click, press, problem, choice, said } = await mount({ source, staged });
      const by = { kind: "agent", id: "a1", name: "Triage" } as const;
      const suggest = (rowId: string, before: string, after: string) => ({
        target: rowId,
        key: "title",
        label: "Title",
        before,
        after,
        by,
      });
      staged.stage([
        suggest("T-1", "Task 1", "First"),
        suggest("T-2", "Task 2", "Second"),
        suggest("T-3", "Task 3", "Third"),
        suggest("T-4", "Task 4", "Fourth"),
      ]);
      await settle();
      expect(said()).toBe("Suggested changes: 4");
      expect(cell(1, 2).textContent).toBe("First");
      expect(cell(1, 2).dataset.status).toBe("staged");
      await click(cell(1, 3));
      await press("{ArrowLeft}");
      expect(problem()!.textContent).toContain("Triage suggested this. It was Task 1.");
      await expectNoAxeViolations();
      await press("{Tab}{Enter}");
      expect(cell(1, 2).textContent).toBe("First");
      expect(cell(1, 2).dataset.status).toBeUndefined();
      expect(document.activeElement).toBe(cell(1, 2));

      await press("{ArrowDown}");
      await click(choice("Undo"));
      expect(cell(2, 2).textContent).toBe("Task 2");

      await press("{ArrowDown}Mine{Enter}");
      expect(cell(3, 2).textContent).toBe("Mine");
      expect(cell(3, 2).dataset.status).toBeUndefined();

      const all = [...root.querySelectorAll(".culmen-data-grid__staged button")];
      await click(all.find(({ textContent }) => textContent === "Keep all")!);
      expect(cell(4, 2).textContent).toBe("Fourth");
      expect(root.querySelector(".culmen-data-grid__staged")).toBeNull();
      const rows = await source.get(["T-1", "T-2", "T-3", "T-4"], new AbortController().signal);
      expect(rows.map(({ data }) => data.title)).toEqual(["First", "Task 2", "Mine", "Fourth"]);
    });

    test("goes to the next suggested change, also out of view, in a closed group or filtered out", async () => {
      const source = memory();
      const staged = createStagedChanges({ write: writeToRows(source) });
      const { click, choice, problem, said, setProps } = await mount({
        source,
        staged,
        groupBy: "status",
        defaultCollapsedGroups: ["todo"],
      });
      const showNext = () => click(choice("Show next"));
      staged.stage([suggestAs("T-901", "title", "Task 901", "Far away")]);
      await settle();
      await showNext();
      await expect.poll(focusedText).toBe("Far away");
      expect(problem()!.textContent).toContain("Triage suggested this. It was Task 901.");

      staged.stage([
        suggestAs("T-3", "points", 1, 3),
        suggestAs("T-3", "title", "Task 3", "Third"),
      ]);
      await settle();
      await showNext();
      await expect.poll(focusedText).toBe("Third");
      await showNext();
      expect(focusedText()).toBe("3");
      await showNext();
      await expect.poll(focusedText).toBe("Far away");

      setProps({ filters: [{ key: "title", operator: "is", values: ["Task 2"] }] });
      await settle();
      await showNext();
      await expect
        .poll(said)
        .toBe("The suggested changes are in rows or columns that are not shown.");
    });

    test("opens a closed group for the next suggested change, also with one in view", async () => {
      const source = memory();
      const staged = createStagedChanges({ write: writeToRows(source) });
      const { click, choice } = await mount({
        source,
        staged,
        groupBy: "status",
        defaultCollapsedGroups: ["todo"],
      });
      staged.stage([
        suggestAs("T-2", "title", "Task 2", "In view"),
        suggestAs("T-901", "title", "Task 901", "In a closed group"),
      ]);
      await settle();
      await click(choice("Show next"));
      await expect.poll(focusedText).toBe("In view");
      await click(choice("Show next"));
      await expect.poll(focusedText).toBe("In a closed group");
      await click(choice("Show next"));
      await expect.poll(focusedText).toBe("In view");
    });

    test("puts rows in groups that open and close where they are", async () => {
      const onCollapsedGroupsChange = vi.fn();
      const { root, grid, cell, click, press, setProps } = await mount({
        groupBy: "status",
        onCollapsedGroupsChange,
      });
      const group = (row: number) =>
        root.querySelector<HTMLElement>(`[aria-rowindex="${row + 1}"] > [aria-expanded]`)!;
      expect(grid.ariaRowCount).toBe("1003");
      expect(group(1).textContent).toBe("To do500");
      expect(cell(2, 2).textContent).toBe("Task 1");
      await expectNoAxeViolations();
      await click(cell(2, 3));
      await press("{ArrowUp}{ArrowLeft}");
      expect(document.activeElement).toBe(group(1));
      expect(group(1).ariaExpanded).toBe("false");
      expect(group(2).textContent).toBe("Done500");
      expect(grid.ariaRowCount).toBe("503");
      await press("{ArrowDown}{ArrowDown}");
      expect(cell(3, 3).textContent).toBe("7");
      await press("2{Enter}");
      expect(cell(3, 3).textContent).toBe("2");
      await click(group(1));
      expect(onCollapsedGroupsChange).toHaveBeenLastCalledWith([], expect.anything());
      expect(cell(2, 2).textContent).toBe("Task 1");
      await press("{Control>}{End}{/Control}");
      expect(inView(cell(1002, 6), grid)).toBe(true);
      setProps({ collapsedGroups: ["done"] });
      await settle();
      expect(grid.ariaRowCount).toBe("503");
      expect(root.querySelectorAll('[aria-expanded="false"]')).toHaveLength(1);
      setProps({ groupBy: null });
      await settle();
      expect(cell(1, 2).textContent).toBe("Task 1");
    });
  });

  describe.runIf(scripted)("DataGrid references", () => {
    test("offers nothing until the app listens", async () => {
      const { cell, click, choice, press } = await mount({ surface: "tasks" });
      await click(cell(1, 2));
      await press("{Alt>}{Enter}{/Alt}");
      expect(choice("Refer to this cell")).toBeUndefined();
    });

    test("refers to the selected cells by key, by button and from the menu", async () => {
      const { picked, props } = referenceSurface();
      const { cell, click, choice, press, said } = await mount({
        ...props,
        sort: { key: "title", direction: "descending" },
      });
      await click(cell(1, 2));
      await press("{Shift>}{ArrowDown}{ArrowRight}{/Shift}{Alt>}{Enter}{/Alt}");
      expect(picked.shift()).toMatchObject({
        surface: "tasks",
        kind: "cells",
        rows: ["T-1000", "T-999"],
        columns: ["title", "points"],
        label: "Title and 1 more, T-1000 and 1 more",
      });
      expect(said()).toBe("Reference to Title and 1 more, T-1000 and 1 more made");
      await expectNoAxeViolations();
      await click(choice("Refer to these cells"));
      expect(picked.shift()).toMatchObject({ rows: ["T-1000", "T-999"] });
      await userEvent.click(cell(2, 3), { button: "right" });
      await userEvent.click(page.getByRole("menuitem", { name: "Refer to these rows" }));
      expect(picked.shift()).toMatchObject({ kind: "items", items: ["T-1000", "T-999"] });
      await userEvent.click(cell(4, 5), { button: "right" });
      await userEvent.click(page.getByRole("menuitem", { name: "Refer to this cell" }));
      expect(picked.shift()).toMatchObject({ label: "Status, T-997", columns: ["status"] });
      await settle();
      expect(document.activeElement).toBe(cell(4, 5));
    });

    test("shows a cell out of view after a sort, and moves the focus only for a person", async () => {
      const { props } = referenceSurface();
      const { root, grid, setProps, said, press } = await mount(props);
      const target = referTo(["T-640"], ["due"]);
      setProps({ sort: { key: "points", direction: "descending" } });
      await settle();
      const outside = addButton();
      outside.focus();
      expect(props.references.statusOf(target)).toBe("unknown");
      expect(await props.references.reveal(target)).toEqual({ status: "current" });
      await settle();
      const found = () => root.querySelector<HTMLElement>("[data-referred]")!;
      expect(found().parentElement!.firstElementChild!.textContent).toBe("T-640");
      expect(found().ariaColIndex).toBe("4");
      expect(inView(found(), grid)).toBe(true);
      expect(getComputedStyle(found()).outlineStyle).toBe("dashed");
      expect(document.activeElement).toBe(outside);
      expect(said()).toBe("Showing Due, T-640");
      await expectNoAxeViolations();
      await props.references.reveal(target, pressed());
      await settle();
      expect(document.activeElement).toBe(found());
      await press("{ArrowUp}");
      expect(referred(root)).toEqual([]);
    });

    test("opens a closed group, and says when a filter hides the target", async () => {
      const { props } = referenceSurface();
      const onCollapsedGroupsChange = vi.fn();
      const { root, setProps } = await mount({
        ...props,
        groupBy: "status",
        onCollapsedGroupsChange,
      });
      setProps({ collapsedGroups: ["done"] });
      await settle();
      onCollapsedGroupsChange.mockImplementation((keys: readonly string[]) =>
        setProps({ collapsedGroups: keys }),
      );
      const target = referTo(["T-900"], ["title"]);
      expect(await props.references.reveal(target)).toEqual({ status: "current" });
      await settle();
      expect(referred(root)).toEqual(["Task 900"]);
      onCollapsedGroupsChange.mockReset();
      setProps({ collapsedGroups: ["done"] });
      await settle();
      expect(await props.references.reveal(target)).toEqual({
        status: "current",
        hidden: "closed",
      });
      setProps({ filters: [{ key: "status", operator: "is", values: ["todo"] }] });
      await settle();
      expect(await props.references.reveal(target)).toEqual({
        status: "current",
        hidden: "filter",
      });
      await settle();
      expect(root.textContent).toContain("The target is hidden by the filters.");
      expect(referred(root)).toEqual([]);
    });

    test("tells a changed target from a changed neighbour and from one that is gone", async () => {
      const { picked, props } = referenceSurface();
      const source = memory();
      const { cell, click, choice, said } = await mount({ ...props, source });
      await click(cell(2, 2));
      await click(choice("Refer to this cell"));
      const [target] = picked as [Reference];
      const edit = async (key: string, value: unknown) => {
        const [row] = await source.get(["T-2"], new AbortController().signal);
        await source.commit([{ rowId: "T-2", key, value, version: row!.version }]);
        await settle();
      };
      await edit("points", 12);
      expect(props.references.statusOf(target)).toBe("current");
      await edit("title", "Other");
      expect(props.references.statusOf(target)).toBe("outdated");
      expect(await props.references.reveal(target)).toEqual({ status: "outdated" });
      await settle();
      expect(said()).toBe("Showing Title, T-2, which changed since the reference was made");
      const gone = referTo(["T-2", "T-5000"], ["title"]);
      expect(await props.references.reveal(gone)).toEqual({ status: "missing" });
      expect(props.references.statusOf(referTo(["T-2"], ["owner"]))).toBe("missing");
    });

    test("leaves the view alone while the person works in the grid", async () => {
      const { props } = referenceSurface();
      const { root, grid, cell, click } = await mount(props);
      await click(cell(1, 2));
      const target = referTo(["T-640"], ["title"]);
      expect(await props.references.reveal(target)).toMatchObject({ hidden: "busy" });
      await settle();
      expect(grid.scrollTop).toBe(0);
      expect(document.activeElement).toBe(cell(1, 2));
      await props.references.reveal(target, pressed());
      await settle();
      expect(referred(root)).toEqual(["Task 640"]);
      expect(document.activeElement).toBe(root.querySelector("[data-referred]"));
    });

    test("finds the target again when the grid leaves the page and comes back", async () => {
      const { props } = referenceSurface();
      const target = referTo(["T-700"], ["title"]);
      const first = await mount(props);
      first.dispose();
      first.host.remove();
      expect(await props.references.reveal(target)).toEqual({ status: "unknown" });
      const second = await mount(props);
      await props.references.reveal(target, pressed());
      await settle();
      expect(referred(second.root)).toEqual(["Task 700"]);
    });
  });

  describe.runIf(scripted)("DataGrid columns", () => {
    beforeAll(() => page.viewport(1280, 900));
    afterAll(() => page.viewport(414, 896));

    const start = ["Id", "Title", "Points", "Due", "Status", "Team"];

    test("adds one options button and one edge to each header, and no tab stop", async () => {
      const { root, headerOf } = await arranged();
      expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      expect(structure(headerOf("Id")).children.map(({ attributes }) => attributes)).toEqual([
        { class: "culmen-data-grid__label" },
        {
          class: "culmen-data-grid__menu",
          type: "button",
          tabindex: "-1",
          "aria-label": "Column options",
        },
        { class: "culmen-data-grid__resize", "aria-hidden": "true" },
      ]);
      expect(headerOf("Id").ariaHasPopup).toBe("menu");
      await expectNoAxeViolations();
    });

    test("leaves out what a column does not allow", async () => {
      const { root, names } = await arranged({
        columnMove: false,
        columns: dataGridColumns.map((column) => ({ ...column, resizable: column.key === "due" })),
      });
      expect(root.querySelectorAll(".culmen-data-grid__resize")).toHaveLength(1);
      expect(root.querySelectorAll(".culmen-data-grid__menu")).toHaveLength(1);
      expect(names()).toEqual([null, null, null, "Due", null, null]);
    });

    test("moves a column with the mouse, and does not sort", async () => {
      const onSortChange = vi.fn();
      const { root, headerOf, names, orders, cells } = await arranged({ onSortChange });
      await dragMouse(headerOf("Title"), headerOf("Due"), 40);
      expect(names()).toEqual(["Id", "Points", "Due", "Title", "Status", "Team"]);
      expect(orders).toEqual([["id", "points", "due", "title", "status", "team"]]);
      expect(root.querySelectorAll("[data-moving], [data-drop]")).toHaveLength(0);
      expect(onSortChange).not.toHaveBeenCalled();
      expect([...cells(0)].map(({ textContent }) => textContent).slice(0, 4)).toEqual([
        "T-1",
        "0",
        "Dec 1, 2026",
        "Task 1",
      ]);
      expect(document.activeElement).toBe(headerOf("Title"));
      await userEvent.click(headerOf("Title"), { position: { x: 20, y: 10 } });
      expect(onSortChange).toHaveBeenCalledOnce();
    });

    test("shows where a column lands while the pointer holds it", async () => {
      const { root, headerOf } = await arranged();
      const title = headerOf("Title");
      const marks = () => {
        const drop = root.querySelector<HTMLElement>("[data-drop]");
        return [
          root.querySelector("[data-moving]")?.ariaLabel,
          drop?.dataset["drop"],
          drop?.ariaLabel,
        ];
      };
      pointer(title, "pointerdown", middle(title));
      for (const over of ["Points", "Due"]) {
        pointer(title, "pointermove", middle(headerOf(over)) + 4);
        await settle();
        expect(marks()).toEqual(["Title", "after", over]);
      }
      pointer(title, "pointerup", middle(headerOf("Due")) + 4);
      await settle();
      expect(marks()).toEqual([undefined, undefined, undefined]);
    });

    test("keeps a pinned column in its zone and a banded one in its band", async () => {
      const { headerOf, names, orders } = await arranged({ columns: bandedColumns });
      await dragMouse(headerOf("Id"), headerOf("Due"), 20);
      await dragMouse(headerOf("Title"), headerOf("Due"), 20);
      expect(names()).toEqual(start);
      expect(orders).toEqual([]);
      await dragMouse(headerOf("Points"), headerOf("Team"), 60);
      expect(names()).toEqual(["Id", "Title", "Due", "Points", "Status", "Team"]);
    });

    test("puts a header back with Escape, and does not drag it by touch", async () => {
      const { root, headerOf, names, orders } = await arranged();
      const moving = () => root.querySelectorAll("[data-moving]").length;
      const drop = await hold(headerOf("Title"), 300);
      expect(moving()).toBe(1);
      await userEvent.keyboard("{Escape}");
      await settle();
      expect(moving()).toBe(0);
      await drop();
      const lift = await hold(headerOf("Title"), 300, "touch");
      expect(moving()).toBe(0);
      await lift();
      expect(names()).toEqual(start);
      expect(orders).toEqual([]);
    });

    test("resizes a column with the mouse, hears it once, and does not sort", async () => {
      const onSortChange = vi.fn();
      const { root, part, size, widths, cells, click, cell } = await arranged({ onSortChange });
      await click(cell(2, 1));
      const focus = document.activeElement;
      await dragMouse(part("Title", "resize"), root, 4, 17 * 16 - 4 + 64);
      expect(size("Title")).toBeCloseTo(16, 0);
      expect(cells(0)[1]!.offsetWidth / 16).toBeCloseTo(16, 0);
      expect(widths).toHaveLength(1);
      expect(Object.keys(widths[0]!)).toEqual(["title"]);
      expect(document.activeElement).toBe(focus);
      expect(onSortChange).not.toHaveBeenCalled();
      await userEvent.dblClick(part("Title", "resize"));
      await settle();
      expect(size("Title")).toBe(12);
      expect(widths.at(-1)).toEqual({});
      expect(onSortChange).not.toHaveBeenCalled();
    });

    test("changes only the variables on the root while the edge moves, and Escape restores", async () => {
      const { root, part, size, widths, headerOf } = await arranged({
        columns: dataGridColumns.map((column) =>
          column.key === "title" ? { ...column, pin: "start" } : column,
        ),
      });
      const changed = new Set<string>();
      const watch = new MutationObserver((records) => {
        for (const { target, attributeName } of records)
          changed.add(`${(target as Element).className} ${attributeName}`);
      });
      watch.observe(root, { attributes: true, childList: true, subtree: true });
      const drop = await hold(part("Id", "resize"), 32, "touch");
      expect(size("Id")).toBe(7);
      expect(headerOf("Id").dataset["resizing"]).toBe("");
      const { left } = root.getBoundingClientRect();
      expect(headerOf("Title").getBoundingClientRect().left - left).toBeCloseTo(7 * 16 + 1, 0);
      expect(getComputedStyle(headerOf("Title")).insetInlineStart).toBe("112px");
      expect(widths).toEqual([]);
      watch.disconnect();
      expect([...changed].toSorted()).toEqual([
        "culmen-data-grid style",
        "culmen-data-grid__header data-resizing",
      ]);
      await userEvent.keyboard("{Escape}");
      await settle();
      await drop();
      expect(size("Id")).toBe(5);
      expect(widths).toEqual([]);
    });

    test("keeps a width between its limits, and starts from the width that shows", async () => {
      const { part, size, widths } = await arranged({
        columns: dataGridColumns.map(({ width, ...column }) => ({
          ...column,
          ...(column.key === "team" ? {} : { width: width! }),
          ...(column.key === "title" && { minWidth: 9 }),
        })),
      });
      const shown = size("Team");
      expect(shown).toBeGreaterThan(12);
      await (
        await hold(part("Title", "resize"), -900)
      )();
      expect(size("Title")).toBe(9);
      await (
        await hold(part("Status", "resize"), -900)
      )();
      expect(size("Status")).toBe(4);
      const before = size("Team");
      await (
        await hold(part("Team", "resize"), -32)
      )();
      expect(size("Team")).toBeCloseTo(before - 2, 0);
      expect(Object.keys(widths.at(-1)!)).toEqual(["title", "status", "team"]);
    });

    test("the edge follows the pointer past columns that share the space", async () => {
      const { part, widths, headerOf } = await arranged({
        columns: dataGridColumns.map(unsized),
      });
      const edge = () => headerOf("Points").getBoundingClientRect().right;
      const before = edge();
      const drop = await hold(part("Points", "resize"), 48);
      expect(Math.abs(edge() - before - 48)).toBeLessThan(3);
      await drop();
      expect(Math.abs(edge() - before - 48)).toBeLessThan(3);
      expect(Object.keys(widths.at(-1)!)).toEqual(expect.arrayContaining(["title", "points"]));
    });

    test("fills less than the view when every column is narrow", async () => {
      const { part, headerOf, grid, size } = await arranged({
        columns: dataGridColumns.slice(0, 3),
      });
      await (
        await hold(part("Points", "resize"), -48)
      )();
      expect(size("Points")).toBe(5);
      expect(grid.scrollWidth).toBe(grid.clientWidth);
      expect(headerOf("Points").getBoundingClientRect().right).toBeLessThan(
        grid.getBoundingClientRect().right,
      );
    });

    test("follows the pointer in right-to-left text, and on a column pinned to the end", async () => {
      const { part, size, headerOf, names, setProps, open, choose } = await arranged(
        {},
        "direction: rtl",
      );
      await (
        await hold(part("Title", "resize"), -32)
      )();
      expect(size("Title")).toBe(14);
      const step = middle(headerOf("Due")) - middle(headerOf("Title"));
      expect(step).toBeLessThan(0);
      await (
        await hold(headerOf("Title"), step * 0.8)
      )();
      expect(names().slice(0, 4)).toEqual(["Id", "Points", "Title", "Due"]);
      await open("Title");
      await choose("Move right");
      expect(names().slice(0, 4)).toEqual(["Id", "Title", "Points", "Due"]);
      document.body.dir = "ltr";
      headerOf("Id").closest("main")!.style.direction = "ltr";
      setProps({
        columns: dataGridColumns.map((column) =>
          column.key === "team" ? { ...column, pin: "end" } : column,
        ),
      });
      await settle();
      const edge = part("Team", "resize").getBoundingClientRect();
      const { left } = headerOf("Team").getBoundingClientRect();
      expect(Math.abs(edge.left - left)).toBeLessThanOrEqual(1);
      await (
        await hold(part("Team", "resize"), -32)
      )();
      expect(size("Team")).toBe(14);
    });

    test("moves and resizes with the keyboard, says so, and goes back to the header", async () => {
      const { cell, click, press, headerOf, names, size, said, widths } = await arranged();
      await click(cell(1, 2));
      await press("{ArrowUp}{Alt>}{ArrowDown}{/Alt}");
      await expect.element(page.getByRole("menu")).toBeVisible();
      expect(document.activeElement!.role).toBe("menuitem");
      const pick = async (name: string) => {
        await expect.element(page.getByRole("menuitem", { name })).toBeVisible();
        page.getByRole("menuitem", { name }).element().closest<HTMLElement>("[role]")!.focus();
        await press("{Enter}");
        await expect.poll(() => document.activeElement).toBe(headerOf("Title"));
        await settle();
      };
      await pick("Move right");
      expect(names().slice(0, 3)).toEqual(["Id", "Points", "Title"]);
      expect(said()).toBe("Title moved to column 3 of 6");
      await press("{Alt>}{ArrowDown}{/Alt}");
      await pick("Make wider");
      expect(size("Title")).toBe(14);
      expect(widths).toEqual([{ title: 14 }]);
      expect(said()).toBe("Title is wider");
      await press("{ArrowRight}");
      expect(document.activeElement).toBe(headerOf("Due"));
      await press("{Alt>}{ArrowDown}{/Alt}");
      await expect.element(page.getByRole("menu")).toBeVisible();
      await press("{Escape}");
      await expect.poll(() => document.activeElement).toBe(headerOf("Due"));
    });

    test("offers the options by button and by right-click, and turns off what would do nothing", async () => {
      const { headerOf, open, choose, disabled, names, size, part } = await arranged({
        defaultColumnWidths: { team: 60 },
        defaultColumnOrder: ["team"],
      });
      expect(names()).toEqual(["Id", "Team", "Title", "Points", "Due", "Status"]);
      await userEvent.click(headerOf("Team"), { button: "right", position: { x: 20, y: 10 } });
      await expect.element(page.getByRole("menu")).toBeVisible();
      expect(part("Team", "menu").ariaExpanded).toBe("true");
      await expectNoAxeViolations();
      expect(disabled()).toEqual(["Move left", "Make wider"]);
      await choose("Reset width");
      expect(size("Team")).toBe(12);
      expect(document.activeElement).toBe(headerOf("Team"));
      await open("Status");
      expect(disabled()).toEqual(["Move right", "Reset width"]);
      await choose("Move left");
      expect(names().slice(4)).toEqual(["Status", "Due"]);
      expect(document.activeElement).toBe(headerOf("Status"));
    });

    test("stays as it was when the app refuses or keeps its own value", async () => {
      const { headerOf, part, names, size, open, choose, said, setProps, dispose } = await arranged(
        {
          onColumnOrderChange: refuse,
          onColumnWidthsChange: refuse,
        },
      );
      const tryAll = async () => {
        await dragMouse(headerOf("Title"), headerOf("Due"), 20);
        await (
          await hold(part("Title", "resize"), 64)
        )();
        await open("Title");
        await choose("Make wider");
        expect(names()).toEqual(start);
        expect(size("Title")).toBe(12);
      };
      await tryAll();
      expect(said()).toBe("");
      const onColumnOrderChange = vi.fn();
      const onColumnWidthsChange = vi.fn();
      setProps({
        columnOrder: [],
        columnWidths: {},
        onColumnOrderChange,
        onColumnWidthsChange,
      });
      await settle();
      await tryAll();
      expect(onColumnOrderChange).toHaveBeenCalledWith(
        ["id", "points", "due", "title", "status", "team"],
        expect.objectContaining({ reason: "drag", source: "mouse" }),
      );
      expect(onColumnWidthsChange.mock.lastCall).toMatchObject([
        { title: 14 },
        { reason: "item-press" },
      ]);
      setProps({ columnOrder: ["id", "gone", "team"], columnWidths: { title: 20, gone: 3 } });
      await settle();
      expect(names()).toEqual(["Id", "Team", "Title", "Points", "Due", "Status"]);
      expect(size("Title")).toBe(20);
      dispose();
    });

    test("saves an open editor before a move, clears the range and keeps the active cell", async () => {
      const onCellsChange = vi.fn();
      const { cell, click, press, headerOf, field, root, setProps, names } = await arranged({
        onCellsChange,
      });
      await click(cell(1, 2));
      await press("{Shift>}{ArrowRight}{/Shift}");
      expect(root.querySelectorAll("[aria-selected]")).toHaveLength(2);
      setProps({ columnOrder: ["id", "points", "title"] });
      await settle();
      expect(root.querySelectorAll("[aria-selected]")).toHaveLength(0);
      expect(document.activeElement).toBe(cell(1, 3));
      expect(focusedText()).toBe("Task 1");
      await press("Changed");
      expect(field()!.value).toBe("Changed");
      setProps({ columnOrder: ["id", "title", "points"] });
      await settle();
      expect(field()!.closest('[role="gridcell"]')!.ariaColIndex).toBe("2");
      expect(document.activeElement).toBe(field());
      setProps({ onColumnOrderChange: (columnOrder) => setProps({ columnOrder }) });
      await settle();
      await dragMouse(headerOf("Title"), headerOf("Due"), 20);
      expect(field()).toBeNull();
      expect(onCellsChange).toHaveBeenCalledOnce();
      expect(names().slice(0, 4)).toEqual(["Id", "Points", "Due", "Title"]);
      expect(cell(1, 4).textContent).toBe("Changed");
    });

    test("never shrinks a column that shows wider than the widest width", async () => {
      const { part, size, widths, headerOf, said, open, choose } = await arranged(
        {
          columns: dataGridColumns
            .slice(1, 3)
            .map(({ width, ...column }) =>
              column.key === "title" ? column : { ...column, width: width! },
            ),
        },
        "inline-size: 90rem",
      );
      const shown = size("Title");
      expect(shown).toBeGreaterThan(60);
      await open("Title");
      await choose("Make wider");
      expect(size("Title")).toBeCloseTo(shown, 0);
      expect(said()).toBe("Title is as wide as it can be");
      const edge = () => headerOf("Points").getBoundingClientRect().right;
      const before = edge();
      await (
        await hold(part("Points", "resize"), -32)
      )();
      expect(Math.abs(edge() - before + 32)).toBeLessThan(3);
      await (
        await hold(part("Title", "resize"), -32)
      )();
      expect(size("Title")).toBeCloseTo(shown - 2, 0);
      expect(widths.at(-1)!["title"]).toBeGreaterThan(60);
    });

    test("says that a column at its narrowest is as narrow as it can be", async () => {
      const { size, said, open, choose } = await arranged(
        {
          columns: [{ ...unsized(dataGridColumns[1]!), minWidth: 40 }],
        },
        "inline-size: 30rem",
      );
      expect(size("Title")).toBe(40);
      await open("Title");
      await choose("Make narrower");
      expect(said()).toBe("Title is as narrow as it can be");
    });

    test("keeps an edge drag through a second finger, and lets it go for a new press", async () => {
      const { root, part, size, headerOf, widths } = await arranged();
      const drop = await hold(part("Title", "resize"), 32, "touch");
      headerOf("Points").dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          pointerId: 2,
          pointerType: "touch",
          isPrimary: false,
        }),
      );
      await settle();
      expect(headerOf("Title").hasAttribute("data-resizing")).toBe(true);
      await drop();
      expect(root.querySelector("[data-resizing]")).toBeNull();
      expect(widths).toEqual([{ title: 14 }]);
      await hold(part("Title", "resize"), 32, "touch");
      await (
        await hold(headerOf("Points"), 0)
      )();
      expect(root.querySelector("[data-resizing]")).toBeNull();
      expect(size("Title")).toBe(14);
    });

    test("does not drag a header from a press on its options button", async () => {
      const { root, part } = await arranged();
      const drop = await hold(part("Title", "menu"), 40);
      expect(root.querySelector("[data-moving]")).toBeNull();
      await drop();
    });

    test("keeps the edges and buttons clear of the label", async () => {
      const { root, part, headerOf } = await arranged();
      await userEvent.unhover(root);
      const opacity = (name: string) => getComputedStyle(part(name, "menu")).opacity;
      expect(opacity("Title")).toBe("0");
      await userEvent.hover(headerOf("Title"));
      expect(opacity("Title")).toBe("1");
      expect(getComputedStyle(part("Title", "resize")).opacity).toBe("1");
      headerOf("Points").focus();
      await settle();
      expect(opacity("Points")).toBe("1");
      for (const name of start) {
        const label = headerOf(name).querySelector(".culmen-data-grid__label")!;
        const box = label.getBoundingClientRect();
        for (const of of ["menu", "resize"] as const) {
          const other = part(name, of).getBoundingClientRect();
          expect(other.left >= box.right || other.right <= box.left, `${name} ${of}`).toBe(true);
        }
      }
    });
  });

  describe.runIf(scripted)("DataGrid export", () => {
    test("draws the toolbar first, outside the grid, and only when asked", async () => {
      const { root, grid, host } = await mount({ toolbar: "Filters", exportFormats: ["csv"] });
      const toolbar = root.firstElementChild!;
      expect(toolbar.className).toBe("culmen-data-grid__toolbar");
      expect(toolbar.firstElementChild!.className).toBe("culmen-data-grid__tools");
      expect(toolbar.firstElementChild!.textContent).toBe("Filters");
      expect(grid.contains(toolbar)).toBe(false);
      expect(root.getBoundingClientRect().height).toBe(host.getBoundingClientRect().height);
      expect(grid.scrollHeight).toBeGreaterThan(grid.clientHeight);
      expect(grid.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        root.getBoundingClientRect().bottom,
      );
      await expectNoAxeViolations();
      const plain = await mount();
      expect(plain.root.firstElementChild).toBe(plain.grid);
      const only = await mount({ toolbar: "Filters" });
      expect(only.root.querySelector("button")).toBeNull();
      const none = await mount({ exportFormats: [] });
      expect(none.root.firstElementChild).toBe(none.grid);
    });

    test("writes every row that matches, in order, with the columns as they stand", async () => {
      const { start, lines, saved, said } = await exporting({
        source: memory(5000),
        sort: { key: "title", direction: "descending" },
        filters: [{ key: "status", operator: "is", values: ["done"] }],
        columnOrder: ["status", "title", "id"],
        columns: dataGridColumns.map((column) =>
          column.key === "due"
            ? { ...column, exportValue: false }
            : column.key === "team"
              ? { ...column, exportValue: ({ team }) => `${team} team` }
              : column,
        ),
      });
      await start();
      const [head, ...rows] = await lines();
      expect(saved[0]!.name).toBe("Tasks.csv");
      expect(head).toBe("Id,Status,Title,Points,Team");
      expect(rows).toHaveLength(2500);
      expect(rows[0]).toBe("T-5000,Done,Task 5000,10,Platform team");
      expect(rows.at(-1)).toBe("T-2,Done,Task 2,7,Platform team");
      await expect.poll(said).toBe("Export finished. Rows: 2,500");
    });

    test("puts closed groups in an Excel file, each under its label", async () => {
      const { start, saved } = await exporting({
        exportFormats: ["csv", "xlsx"],
        exportName: "Open work",
        groupBy: "status",
        defaultCollapsedGroups: ["todo"],
      });
      await start("All rows", "Excel");
      await expect.poll(() => saved.length, { timeout: 5000 }).toBe(1);
      expect(saved[0]!.name).toBe("Open work.xlsx");
      const parts = await openZip(saved[0]!.file);
      const sheet = new DOMParser().parseFromString(
        await parts.get("xl/worksheets/sheet1.xml")!(),
        "application/xml",
      );
      const rows = [...sheet.querySelectorAll("sheetData > row")];
      expect(rows).toHaveLength(1003);
      const first = (at: number) => [
        rows[at]!.querySelector("c")!.textContent,
        rows[at]!.getAttribute("outlineLevel"),
      ];
      expect([first(1), first(2), first(501), first(502), first(503)]).toEqual([
        ["To do", null],
        ["T-1", "1"],
        ["T-999", "1"],
        ["Done", null],
        ["T-2", "1"],
      ]);
    });

    test("exports the rows of the range, also the ones that are not loaded", async () => {
      const { cell, click, press, start, lines, grid } = await exporting();
      await click(cell(2, 2));
      await press("{Shift>}{ArrowDown}{ArrowRight}{/Shift}");
      await start("Selected rows (2)");
      expect(await lines()).toEqual([
        "Id,Title,Points,Due,Status,Team",
        "T-2,Task 2,7,2026-12-01,Done,Platform",
        "T-3,Task 3,1,2026-12-01,To do,Platform",
      ]);
      expect(grid.querySelectorAll("[aria-selected]")).toHaveLength(4);
      await click(cell(1, 2));
      await press("{Control>}{Shift>}{End}{/Shift}{/Control}");
      await start("Selected rows (1,000)");
      await expect.poll(async () => (await lines()).length).toBe(1001);
    });

    test("holds an edit that is not saved", async () => {
      const source = memory();
      const { cell, click, press, problem, start, lines } = await exporting({
        source: { ...source, commit: () => Promise.reject(new Error("offline")) },
      });
      await click(cell(2, 2));
      await press("Mine{Enter}{ArrowUp}");
      await expect.poll(() => problem()?.dataset.status).toBe("unsaved");
      await start();
      expect((await lines())[2]).toBe("T-2,Mine,7,2026-12-01,Done,Platform");
    });

    test("stops when the person cancels, and starts again", async () => {
      const source = memory(2000);
      const signals: AbortSignal[] = [];
      const { start, saved, lines, status, said, button, cell, click } = await exporting({
        source: {
          ...source,
          query: (query, signal) => {
            if (query.limit <= 100 || signals.push(signal) !== 2) return source.query(query);
            return new Promise(() => {});
          },
        },
      });
      await click(cell(1, 1));
      await start();
      await expect.poll(() => status()?.textContent).toContain("1,000 of 2,000 rows");
      expect(said()).toBe("Exporting rows");
      await expectNoAxeViolations();
      await userEvent.click(page.getByRole("button", { name: "Cancel export" }));
      await expect.poll(said).toBe("Export canceled");
      expect(signals.map(({ aborted }) => aborted)).toEqual([true, true]);
      expect(status()).toBeNull();
      expect(saved).toEqual([]);
      await expect.element(button).toHaveFocus();
      await start();
      expect(await lines()).toHaveLength(2001);
    });

    test("says when the rows cannot be read, and tries again", async () => {
      const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
      const source = memory();
      let fails = true;
      const { start, status, saved, lines, root } = await exporting({
        source: {
          ...source,
          query: (query) =>
            fails && query.limit > 100 ? Promise.reject(new Error("offline")) : source.query(query),
        },
      });
      await start();
      await expect.poll(() => status()?.textContent).toContain("could not be exported");
      expect(report.mock.calls).toEqual([[new Error("offline")]]);
      report.mockRestore();
      expect(saved).toEqual([]);
      expect(root.querySelector(".culmen-data-grid__failure")).toBeNull();
      await expectNoAxeViolations();
      fails = false;
      await userEvent.click(page.getByRole("button", { name: "Try again" }));
      expect(await lines()).toHaveLength(1001);
      expect(status()).toBeNull();
    });

    test("writes no file over the limit, or when the app takes the export", async () => {
      const requests: ExportRequest[] = [];
      const { start, status, saved, setProps, cell, click, press } = await exporting({
        exportLimit: 999,
      });
      await start();
      await expect.poll(() => status()?.textContent).toContain("1,000 rows");
      setProps({
        onExport: (request, details) => {
          requests.push(request);
          details.cancel();
        },
      });
      await click(cell(1, 2));
      await press("{Shift>}{ArrowDown}{/Shift}");
      await start("Selected rows (2)");
      await expect.poll(() => requests.length).toBe(1);
      expect(requests[0]).toEqual({
        format: "csv",
        rows: "selected",
        name: "Tasks",
        columns: ["id", "title", "points", "due", "status", "team"],
        sorts: [],
        filters: [],
        groupBy: null,
        selection: ["T-1", "T-2"],
      });
      await settle();
      expect(saved).toEqual([]);
    });
  });
}

export type SharedGridHand = ReturnType<typeof openGrid>["you"];

type RenderShared = (you: SharedGridHand, container: HTMLElement) => () => void;

export function describeSharedGrid(render: RenderShared) {
  const open = async () => {
    const opened = openGrid();
    const host = document.createElement("main");
    host.style.blockSize = "20rem";
    host.style.inlineSize = "40rem";
    document.body.append(host);
    const dispose = render(opened.you, host);
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    const cell = (row: number, column: number) =>
      host.querySelector<HTMLElement>(
        `[aria-rowindex="${row + 1}"] > [role="gridcell"][aria-colindex="${column}"]`,
      )!;
    await expect.poll(() => cell(4, 1)?.textContent).toBe("Oat milk");
    const row = (at: number) => [1, 2, 3].map((column) => cell(at, column).textContent);
    const placeOfYou = () =>
      opened.tom.people.others().find(({ id }) => id === "you")?.place ?? null;
    return { ...opened, host, cell, row, placeOfYou, dispose };
  };

  describe("DataGrid with others in it", () => {
    test("two people edit one row, and both edits stay", async () => {
      const { tom, cell, row } = await open();
      await userEvent.click(cell(1, 1));
      await userEvent.keyboard("{Enter} and more");
      tom.write("cups", { count: 90 });
      await expect.poll(() => cell(1, 3).textContent).toBe("90");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => row(1)).toEqual(["Paper cups and more", "A1", "90"]);
      expect(tom.items.records()[0]).toMatchObject({ name: "Paper cups and more", count: 90 });
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(() => row(1)).toEqual(["Paper cups", "A1", "90"]);
    });

    test("one cell that two people edit asks which value to keep", async () => {
      const { tom, host, cell } = await open();
      tom.people.moveTo({ row: "lids", column: "shelf" });
      await userEvent.click(cell(2, 2));
      await userEvent.keyboard("{Enter}");
      expect(document.activeElement!.getAttribute("aria-description")).toBe("Also here: Tom");
      await userEvent.keyboard("{Control>}a{/Control}B7");
      tom.write("lids", { shelf: "B9" });
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => cell(2, 2).dataset["status"]).toBe("conflict");
      await userEvent.keyboard("{ArrowUp}");
      await expect
        .poll(() => host.querySelector(".culmen-data-grid__message")?.textContent)
        .toMatch(/B9.*Also here: Tom$/);
      await userEvent.click(page.getByRole("button", { name: "Keep mine" }));
      await expect.poll(() => tom.items.records()[1]!.shelf).toBe("B7");
    });

    test("rows that others add and remove show, and edits made apart are joined", async () => {
      const { you, tom, cell, row, leave, comeBack } = await open();
      leave();
      await userEvent.click(cell(1, 2));
      await userEvent.keyboard("D4{Enter}");
      await expect.poll(() => you.items.records()[0]!.shelf).toBe("D4");
      const syrup = { id: "syrup", name: "Syrup", shelf: "C2", count: 5, order: "Zz" };
      const [, , beans] = tom.items.records();
      tom.items.change([
        { type: "added", id: "syrup", after: syrup },
        { type: "removed", id: "beans", before: beans! },
      ]);
      tom.write("cups", { count: 1 });
      comeBack();
      await expect.poll(() => row(1)).toEqual(["Syrup", "C2", "5"]);
      await expect.poll(() => row(2)).toEqual(["Paper cups", "D4", "1"]);
      expect(row(4)).toEqual(["Oat milk", "C1", "48"]);
      expect(tom.items.records()).toEqual(you.items.records());
    });

    test("typing changes nothing when someone just removed the row", async () => {
      const { tom, cell, row } = await open();
      await userEvent.click(cell(2, 1));
      tom.items.change([{ type: "removed", id: "lids", before: tom.items.records()[1]! }]);
      await expect.poll(() => cell(2, 1).textContent).toBe("Coffee beans");
      await userEvent.keyboard("Cup lids");
      expect(row(2)).toEqual(["Coffee beans", "B2", "36"]);
      await expect
        .element(page.getByText(/^The row you were on is no longer here/).first())
        .toBeVisible();
      await userEvent.keyboard("{Control>}x{/Control}{Control>}v");
      clipboard("paste", "Cup lids");
      await userEvent.keyboard("{/Control}");
      expect(row(2)).toEqual(["Coffee beans", "B2", "36"]);
      await userEvent.keyboard("{ArrowUp}{ArrowDown}Beans{Enter}");
      await expect.poll(() => row(2)).toEqual(["Beans", "B2", "36"]);
    });

    test("typing changes nothing when the last row was removed, until a press", async () => {
      const { tom, cell, row } = await open();
      await userEvent.click(cell(4, 1));
      tom.items.change([{ type: "removed", id: "milk", before: tom.items.records()[3]! }]);
      await expect.poll(() => cell(4, 1)).toBeNull();
      await userEvent.keyboard("Rice milk");
      expect(row(3)).toEqual(["Coffee beans", "B2", "36"]);
      await userEvent.click(cell(3, 1));
      await userEvent.keyboard("Beans{Enter}");
      await expect.poll(() => row(3)).toEqual(["Beans", "B2", "36"]);
    });

    test("a cell shows who is on it, and tells the others where the person is", async () => {
      const { tom, planner, cell, placeOfYou, dispose } = await open();
      tom.people.moveTo({ row: "lids", column: "count" });
      planner.people.moveTo({ row: "lids", column: "count" });
      await expect.poll(() => cell(2, 3).dataset["people"]).toBe("Tom, Planner");
      expect(cell(2, 3).getAttribute("aria-description")).toBe("Also here: Tom, Planner");
      await expectNoAxeViolations();
      tom.people.moveTo(null);
      await expect.poll(() => cell(2, 3).dataset["people"]).toBe("Planner");
      expect(placeOfYou()).toBeNull();
      await userEvent.click(cell(3, 1));
      await expect.poll(placeOfYou).toEqual({ row: "beans", column: "name" });
      await userEvent.keyboard("{ArrowDown}{ArrowRight}");
      await expect.poll(placeOfYou).toEqual({ row: "milk", column: "shelf" });
      (document.activeElement as HTMLElement).blur();
      await expect.poll(placeOfYou).toBeNull();
      await userEvent.click(cell(1, 1));
      await expect.poll(placeOfYou).toEqual({ row: "cups", column: "name" });
      dispose();
      await expect.poll(placeOfYou).toBeNull();
    });
  });
}
