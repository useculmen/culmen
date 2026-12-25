import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/table";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { scrollPast } from "./overlay.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const tableFixture = {
  caption: "Recent invoices",
  columns: ["Invoice", "Status", "Amount"],
  rows: [
    { invoice: "INV-001", status: "Paid", amount: "$250.00", selected: false },
    { invoice: "INV-002", status: "Pending", amount: "$150.00", selected: true },
  ],
  total: { label: "Total", amount: "$400.00" },
} as const;

export interface TableContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: TableContract, container: HTMLElement) => () => void;

const bodyRows = (root: HTMLTableElement) => [...root.tBodies[0]!.rows];

export function describeTable(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: TableContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 28rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLTableElement>(".culmen-table")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Table in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Table spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Table layout", () => {
    test("tightens every cell when compact", () => {
      const comfortable = bodyRows(mount())[0]!.getBoundingClientRect().height;
      const compact = bodyRows(mount({ density: "compact" }))[0]!.getBoundingClientRect().height;
      expect(compact).toBeLessThan(comfortable);
    });

    test("keeps a sticky header in view while the rows scroll", () => {
      const root = mount({ stickyHeader: true });
      const [row] = bodyRows(root);
      row!.style.blockSize = "100rem";
      expect(scrollPast(root.tHead!.rows[0]!.cells[0]!, root.parentElement!, root)).toBe(true);
    });

    test("covers a row's positioned button with the sticky header", () => {
      const root = mount({ stickyHeader: true });
      const button = document.createElement("button");
      button.style.cssText = "position: relative; inline-size: 100%; block-size: 100rem";
      bodyRows(root)[0]!.cells[0]!.replaceChildren(button);
      const header = root.tHead!.rows[0]!.cells[0]!;
      scrollPast(header, root.parentElement!, root);
      const { left, top, width, height } = header.getBoundingClientRect();
      expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(header);
    });

    test("marks the selected row with its own background", () => {
      const [plain, selected] = bodyRows(mount()).map((row) => getComputedStyle(row));
      expect(selected!.backgroundColor).not.toBe(plain!.backgroundColor);
    });

    test("aligns end-aligned cells to the end and others to the start", () => {
      const [first, , last] = [...bodyRows(mount())[0]!.cells].map((cell) =>
        getComputedStyle(cell),
      );
      expect(first!.textAlign).toBe("start");
      expect(last!.textAlign).toBe("end");
    });

    test("forwards class to the table", () => {
      const root = mount({ class: "app-invoices" });
      expect(root.classList.contains("culmen-table")).toBe(true);
      expect(root.classList.contains("app-invoices")).toBe(true);
    });
  });

  describe("Table in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "highlights the selected row and keeps its text readable",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const row = bodyRows(mount())[1]!;
          const selected = getComputedStyle(row).backgroundColor;
          const probe = document.createElement("span");
          probe.style.color = "Highlight";
          document.body.append(probe);
          expect(selected).toBe(getComputedStyle(probe).color);
          probe.style.color = "CanvasText";
          expect(getComputedStyle(row.cells[0]!).color).toBe(getComputedStyle(probe).color);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
