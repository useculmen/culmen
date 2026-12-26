import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/json-view";
import type { ChangeDetails, JsonValue } from "@culmen/core";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { jsonPerson, jsonResponse, longJson, oddJson } from "./samples/json.ts";

export interface JsonViewContract {
  class?: string;
  "aria-label": string;
  value: JsonValue;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

export type Render = (props: JsonViewContract, container: HTMLElement) => () => void;

export const renderJsonViewMarkup: Render = ({ class: className }, container) =>
  renderMarkup(spec)(className ? { class: className } : {}, container);

const nestedItemsShareText = { rules: { "label-content-name-mismatch": { enabled: false } } };

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && name !== "data-slot"),
  ),
  children: node.children.map(contract),
});

const person = {
  "aria-label": "Person",
  value: jsonPerson,
  defaultExpanded: ["/tags"],
} satisfies JsonViewContract;

export function describeJsonView(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<JsonViewContract> = {}, inlineSize = "24rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${inlineSize}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render({ ...person, ...props }, host));
    const root = host.querySelector<HTMLElement>(".culmen-json-view")!;
    const rows = () => [...root.querySelectorAll<HTMLElement>(".culmen-json-view__entry")];
    const texts = () => rows().map((row) => row.textContent);
    const item = (text: string) =>
      rows()
        .find((row) => row.textContent.startsWith(text))!
        .closest<HTMLElement>("[role=treeitem]")!;
    return { root, rows, texts, item };
  };

  const copied = async (value: JsonValue) => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const { root } = mount({ value });
    await userEvent.click(root.querySelector("button")!);
    return write.mock.calls[0]![0];
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
    vi.restoreAllMocks();
  });

  describe.each(["light", "dark"])("JsonView in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body, nestedItemsShareText);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("JsonView spec conformance", () => {
    test("renders the markup in the spec", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-json" }).root.classList.contains("app-json")).toBe(true);
    });

    test("wraps a long value inside a narrow screen", () => {
      const { root, rows } = mount({}, "10rem");
      rows()[0]!.querySelector(".culmen-json-view__value")!.textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });

    test("gives each row a height of at least 24 pixels", () => {
      const { root } = mount();
      for (const label of root.querySelectorAll(".culmen-tree__label"))
        expect(label.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("JsonView behavior", () => {
    test("shows the first level, and a branch once a press opens it", async () => {
      const onExpandedChange = vi.fn();
      const { item, texts } = mount({ defaultExpanded: [], onExpandedChange });
      expect(texts()).toEqual(['name: "Ada"', "tags: 1 item", "age: 36", "team: null"]);
      await userEvent.click(item("tags").querySelector(".culmen-tree__label")!);
      expect(texts()[2]).toBe('0: "admin"');
      expect(onExpandedChange.mock.calls[0]![0]).toEqual(["/tags"]);
      expect(onExpandedChange.mock.calls[0]![1]).toMatchObject({ canceled: false });
    });

    test("opening a branch keeps the rows that were there", async () => {
      const { item } = mount({ value: jsonResponse, defaultExpanded: ["/customer"] });
      const before = ["id", "customer", "email", "note"].map((name) => item(name));
      const entry = item("id").querySelector(".culmen-json-view__entry");
      await userEvent.click(item("lines").querySelector(".culmen-tree__label")!);
      expect(
        ["id", "customer", "email", "note"].every((name, at) => item(name) === before[at]),
      ).toBe(true);
      expect(item("id").querySelector(".culmen-json-view__entry")).toBe(entry);
    });

    test("arrow keys open, enter, leave and close a branch", async () => {
      const { item, texts } = mount({ defaultExpanded: [] });
      item("name").focus();
      await userEvent.keyboard("{ArrowDown}{ArrowRight}{ArrowRight}");
      expect(document.activeElement).toBe(item('0: "admin"'));
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(document.activeElement).toBe(item("tags"));
      expect(texts()).toHaveLength(4);
    });

    test("open branches that the app holds change only with the prop", async () => {
      const onExpandedChange = vi.fn();
      const { item, texts } = mount({ expanded: [], onExpandedChange });
      await userEvent.click(item("tags").querySelector(".culmen-tree__label")!);
      expect(onExpandedChange).toHaveBeenCalledOnce();
      expect(texts()).toHaveLength(4);
      expect(item("tags").getAttribute("aria-expanded")).toBe("false");
    });

    test("the app can refuse to open a branch", async () => {
      const { item, texts } = mount({
        defaultExpanded: [],
        onExpandedChange: (_, details) => details.cancel(),
      });
      await userEvent.click(item("tags").querySelector(".culmen-tree__label")!);
      expect(texts()).toHaveLength(4);
    });

    test("shows odd keys, hidden characters and values that JSON cannot hold", () => {
      const { texts, item } = mount({ value: oddJson, defaultExpanded: [] });
      expect(texts()).toEqual([
        '"": "an empty key"',
        "two words: 2",
        "https://example.com/a?b=1: true",
        String.raw`"line\nbreak": "tab\tand \u202eturned text"`,
        expect.stringMatching(/^long: "The same words .*" 820 more characters$/s),
        "big: 12345678901234567890",
        "missing: undefined",
        "limit: Infinity",
      ]);
      expect(item("two words").getAttribute("aria-labelledby")).toBeTruthy();
    });

    test("keeps keys apart that look alike, and opens each on its own", async () => {
      const value = JSON.parse(
        '{"a/b":{"x":1},"a":{"b":{"y":2}},"a~1b":{"z":3},"a b":{"v":4},"a%20b":{"w":5},"__proto__":{"p":6}}',
      ) as JsonValue;
      const { item, texts, root } = mount({ value, defaultExpanded: [] });
      for (const name of ["a/b", "a b", "a%20b", "a~1b", "__proto__"])
        await userEvent.click(item(`${name}: `).querySelector(".culmen-tree__label")!);
      expect(texts()).toEqual([
        "a/b: 1 key",
        "x: 1",
        "a: 1 key",
        "a~1b: 1 key",
        "z: 3",
        "a b: 1 key",
        "v: 4",
        "a%20b: 1 key",
        "w: 5",
        "__proto__: 1 key",
        "p: 6",
      ]);
      const ids = [...root.querySelectorAll("[id]")].map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    test("opens an object that holds itself without an end", async () => {
      const value: Record<string, unknown> = { name: "loop" };
      value.self = value;
      const { texts } = mount({ value: value as JsonValue, defaultExpanded: ["/self"] });
      expect(texts()).toEqual(['name: "loop"', "self: [Circular]"]);
    });

    test.each([
      ["a text", "done", ['"done"']],
      ["a number", 7, ["7"]],
      ["nothing", null, ["null"]],
      ["an empty object", {}, ["{}"]],
      ["an empty list", [], ["[]"]],
    ] as const)("shows %s as the whole value", (_, value, shown) => {
      const { texts, root } = mount({ value, defaultExpanded: [] });
      expect(texts()).toEqual(shown);
      expect(root.querySelector("[aria-expanded]")).toBeNull();
    });

    test("shows 200 entries of a long branch and says how many are left", () => {
      const { texts } = mount({ value: { rows: longJson }, defaultExpanded: ["/rows"] });
      expect(texts()).toHaveLength(202);
      expect(texts().at(-1)).toBe("800 more are not shown");
    });

    test("draws only the rows that show of 10,000 nodes", () => {
      const value = Object.fromEntries(
        Array.from({ length: 100 }, (_, group) => [
          `group ${group}`,
          Array.from({ length: 99 }, (__, index) => index),
        ]),
      );
      const { root, texts } = mount({ value, defaultExpanded: ["/group 3"] });
      expect(texts()).toHaveLength(199);
      expect(root.querySelectorAll("*").length).toBeLessThan(2500);
    });

    test("copies the whole value as it was given", async () => {
      const value = { rows: longJson, text: "x\u202E".repeat(2000), empty: {}, zero: 0 };
      expect(await copied(value)).toBe(JSON.stringify(value, null, 2));
    });

    test("writes the copy only when Copy is pressed", async () => {
      let reads = 0;
      const value = {
        closed: {
          get deep() {
            return (reads += 1);
          },
        },
      };
      const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
      const { root } = mount({ value, defaultExpanded: [] });
      expect(reads).toBe(0);
      await userEvent.click(root.querySelector("button")!);
      expect(write.mock.calls[0]![0]).toContain('"deep": 1');
    });

    test("shows a failed copy when the text cannot be written", async () => {
      let isBroken = false;
      const value = new Proxy<Record<string, number>>(
        { a: 1 },
        {
          ownKeys: (target) => {
            if (isBroken) throw new RangeError("Invalid string length");
            return Reflect.ownKeys(target);
          },
        },
      );
      const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
      const { root } = mount({ value, defaultExpanded: [] });
      const button = root.querySelector("button")!;
      const icon = () => button.querySelector("svg")!.innerHTML;
      const before = icon();
      isBroken = true;
      await userEvent.click(button);
      await expect.poll(icon).not.toBe(before);
      expect(write).not.toHaveBeenCalled();
    });

    test("shows an entry that throws, and the rest of the value", () => {
      const value = {
        get gone(): string {
          throw new TypeError("gone");
        },
        fine: 1,
      };
      const { texts } = mount({ value, defaultExpanded: [] });
      expect(texts()).toEqual(["gone: TypeError: gone", "fine: 1"]);
    });

    test("copies what JSON cannot hold as it shows, not as null", async () => {
      const text = await copied(oddJson);
      expect(text).toContain('"big": 12345678901234567890,');
      expect(text).toContain('"missing": undefined,');
      expect(text).toContain('"limit": Infinity');
    });
  });
}
