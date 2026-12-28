import "@culmen/tokens/theme.css";
import type { ChangeDetails, OrgPerson } from "@culmen/core";
import spec from "@culmen/core/specs/org-chart";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { uiSdkContract } from "./field.ts";
import { renderMarkup, structure } from "./markup.ts";
import { orgPeople } from "./samples/org-chart.ts";

export const orgFixture: readonly OrgPerson[] = orgPeople.filter(({ id }) =>
  ["ada", "ben", "cal", "eli", "fay", "gus", "hana", "jun", "lea"].includes(id),
);

export interface OrgChartContract {
  class?: string;
  searchable?: boolean;
  people?: readonly OrgPerson[];
  value?: string | null;
  defaultValue?: string | null;
  defaultExpanded?: string[];
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

export type Render = (props: OrgChartContract, container: HTMLElement) => () => void;

const nestedItemsShareText = { rules: { "label-content-name-mismatch": { enabled: false } } };

const everyone = ["ada", "ben", "cal", "eli", "fay"];

const contract = uiSdkContract(
  new Set([
    "data-size",
    "data-person",
    "data-stacked",
    "data-level",
    "data-branch",
    "data-expanded",
    "data-selected",
    "data-open",
  ]),
  (node) => node.tag === "textarea",
);

const reportsTo = (managerId: string, ...ids: string[]) =>
  ids.map((id) => ({ id, name: id, managerId }));

const focused = () => (document.activeElement as HTMLElement).dataset.person;

export function describeOrgChart(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: OrgChartContract = {}, width = "70rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${width}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-org-chart")!;
    const person = (id: string) => root.querySelector<HTMLElement>(`[data-person="${id}"]`)!;
    const card = (id: string) => person(id).querySelector<HTMLElement>(".culmen-org-chart__card")!;
    const toggle = (id: string) =>
      card(id).querySelector<HTMLElement>(".culmen-org-chart__toggle")!;
    const box = (id: string) => card(id).getBoundingClientRect();
    const view = root.querySelector<HTMLElement>(".culmen-org-chart__view")!;
    return { root, person, card, toggle, box, view };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("OrgChart in %s mode", (mode) => {
    test.each(["70rem", "20rem"])("passes axe at %s", async (width) => {
      document.body.dataset.mode = mode;
      mount({}, width);
      const { violations } = await axe.run(document.body, nestedItemsShareText);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("OrgChart spec conformance", () => {
    test("renders the markup in the spec", () => {
      const { root } = mount({ defaultExpanded: ["ada", "cal"] });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-people" }).root.classList.contains("app-people")).toBe(true);
    });

    test("puts reports side by side below the middle of their manager", () => {
      const { box } = mount();
      expect(box("ben").top).toBe(box("cal").top);
      expect(box("ben").top).toBeGreaterThan(box("ada").bottom);
      expect((box("ben").left + box("cal").right) / 2).toBeCloseTo(
        (box("ada").left + box("ada").right) / 2,
        0,
      );
    });

    test("is an indented list in a narrow container, and nothing scrolls sideways", () => {
      const { box, view } = mount({}, "20rem");
      expect(box("cal").left).toBe(box("ben").left);
      expect(box("ben").left).toBeGreaterThan(box("ada").left);
      expect(box("ben").right).toBe(box("ada").right);
      expect(view.scrollWidth).toBe(view.clientWidth);
    });

    test("gives the button on a card a target of at least 24 by 24 pixels", () => {
      const area = getComputedStyle(mount().toggle("ben"), "::before");
      expect(parseFloat(area.inlineSize)).toBeGreaterThanOrEqual(24);
      expect(parseFloat(area.blockSize)).toBeGreaterThanOrEqual(24);
    });

    test("wraps a long name inside the card", () => {
      const { card } = mount();
      card("ben").querySelector(".culmen-org-chart__name")!.textContent = "x".repeat(80);
      expect(card("ben").scrollWidth).toBe(card("ben").clientWidth);
    });

    test.runIf(server.browser === "chromium")(
      "shows the selected card in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const { card } = mount();
          expect(getComputedStyle(card("ben")).backgroundColor).not.toBe(
            getComputedStyle(card("cal")).backgroundColor,
          );
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("OrgChart behavior", () => {
    test("pressing a card selects the person and leaves their reports as they were", async () => {
      const onValueChange = vi.fn();
      const onExpandedChange = vi.fn();
      const { card, person } = mount({ onValueChange, onExpandedChange });
      await userEvent.click(card("cal").querySelector(".culmen-org-chart__name")!);
      expect(onValueChange.mock.calls[0]![0]).toBe("cal");
      expect(onValueChange.mock.calls[0]![1]).toMatchObject({ reason: "item-press" });
      expect(person("cal").getAttribute("aria-selected")).toBe("true");
      expect(onExpandedChange).not.toHaveBeenCalled();
    });

    test("the number opens and closes the reports without selecting the manager", async () => {
      const onValueChange = vi.fn();
      const onExpandedChange = vi.fn();
      const { toggle, person } = mount({ onValueChange, onExpandedChange });
      await userEvent.click(toggle("cal"));
      expect(onExpandedChange.mock.calls[0]![0]).toEqual(["ada", "cal"]);
      expect(person("lea")).not.toBeNull();
      await userEvent.click(toggle("cal"));
      expect(person("lea")).toBeNull();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("stacks the reports of a manager when none of them has reports", () => {
      const { box } = mount({ defaultExpanded: everyone });
      expect(box("hana").left).toBe(box("gus").left);
      expect(box("hana").top).toBeGreaterThan(box("gus").bottom);
      expect(box("eli").top).toBe(box("fay").top);
    });

    test("only the card of the selected manager changes the color of its title", () => {
      const { card } = mount({ defaultExpanded: everyone, defaultValue: "ben" });
      const color = (id: string) =>
        getComputedStyle(card(id).querySelector(".culmen-org-chart__title")!).color;
      expect(color("gus")).toBe(color("lea"));
      expect(color("ben")).not.toBe(color("lea"));
    });

    test("arrow keys follow the chart", async () => {
      const { person } = mount();
      person("ada").focus();
      const steps: [string, string][] = [
        ["{ArrowDown}", "ben"],
        ["{ArrowRight}", "cal"],
        ["{ArrowLeft}", "ben"],
        ["{ArrowDown}", "ben"],
        ["{ArrowDown}", "eli"],
        ["{ArrowDown}{ArrowDown}", "gus"],
        ["{ArrowDown}", "hana"],
        ["{ArrowUp}", "gus"],
        ["{ArrowUp}", "eli"],
        ["{ArrowRight}", "fay"],
        ["{ArrowUp}", "ben"],
      ];
      for (const [keys, id] of steps) {
        await userEvent.keyboard(keys);
        expect([keys, focused()]).toEqual([keys, id]);
      }
    });

    test("Left and Right stay at the same level beside a wide team", async () => {
      const { person } = mount(
        {
          people: [
            { id: "top", name: "top" },
            ...reportsTo("top", "one", "two", "three"),
            ...reportsTo("two", "a", "b", "c"),
            ...reportsTo("a", "d"),
          ],
          defaultExpanded: ["top", "two"],
        },
        "90rem",
      );
      person("one").focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(focused()).toBe("two");
      await userEvent.keyboard("{ArrowRight}{ArrowLeft}");
      expect(focused()).toBe("two");
    });

    test("Alt and an arrow key open and close everyone below", async () => {
      const onExpandedChange = vi.fn();
      const { person } = mount({ onExpandedChange });
      person("ben").focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      expect(onExpandedChange.mock.lastCall![0]).toEqual(["ada", "ben", "eli", "fay"]);
      expect(person("jun")).not.toBeNull();
      await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
      expect(onExpandedChange.mock.lastCall![0]).toEqual(["ada"]);
      expect(focused()).toBe("ben");
    });

    test("arrow keys work as in a tree when the chart is a list", async () => {
      const { person } = mount({}, "20rem");
      person("ada").focus();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      expect(focused()).toBe("cal");
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(focused()).toBe("lea");
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(person("cal").getAttribute("aria-expanded")).toBe("false");
    });

    test("typing finds a person by name", async () => {
      const { person } = mount();
      person("ada").focus();
      await userEvent.keyboard("ca");
      expect(focused()).toBe("cal");
    });

    test("the search finds a person by title, selects them and moves the focus to them", async () => {
      const onValueChange = vi.fn();
      const { root, person } = mount({ onValueChange });
      const search = root.querySelector<HTMLInputElement>("[role=combobox]")!;
      await userEvent.fill(search, "mobile engineer");
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect.poll(focused).toBe("jun");
      expect(person("jun").getAttribute("aria-selected")).toBe("true");
      expect(onValueChange.mock.calls[0]![0]).toBe("jun");
      expect(search.value).toBe("");
    });

    test("leaves out the search when it is off", () => {
      expect(mount({ searchable: false }).root.querySelector("[role=combobox]")).toBeNull();
    });

    test("starts with the selected person in the middle of a chart that scrolls", () => {
      const { box, view } = mount({ defaultValue: "lea", defaultExpanded: everyone }, "40rem");
      const room = view.getBoundingClientRect();
      expect(view.scrollWidth).toBeGreaterThan(view.clientWidth);
      expect(box("lea").left).toBeGreaterThanOrEqual(room.left);
      expect(box("lea").right).toBeLessThanOrEqual(room.right);
    });

    test("keeps a card in place while its reports open and the chart grows", async () => {
      const { box, toggle, view } = mount({ defaultExpanded: ["ada"] }, "40rem");
      const before = view.scrollWidth;
      const { left } = box("ben");
      toggle("ben").click();
      await expect.poll(() => view.scrollWidth).toBeGreaterThan(before);
      await expect.poll(() => Math.round(box("ben").left)).toBe(Math.round(left));
    });

    test("says so when there is nobody to show", () => {
      const { root } = mount({ people: [] });
      expect(root.textContent).toBe("Nobody to show yet.");
      expect(root.querySelector("[role=tree]")).toBeNull();
    });
  });
}
