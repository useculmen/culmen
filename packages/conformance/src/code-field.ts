import type { CodeCompletions, CodeCompletionSource, CodeProblem } from "@culmen/core/engines/code";
import spec from "@culmen/core/specs/code-field";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { commandEnter } from "./command-enter.ts";
import type { Render } from "./field.ts";
import type { Structure } from "./markup.ts";
import { describeTextField, type TextFieldContract } from "./text-field.ts";

const completeSlowly: CodeCompletionSource = async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
  return ["id", "id_customer"];
};

export interface CodeFieldContract extends TextFieldContract {
  size?: "sm" | "md" | "lg";
  lineNumbers?: boolean;
  wrap?: boolean;
  singleLine?: boolean;
  tabIndents?: boolean;
  defaultValue?: string;
  language?: string;
  completions?: CodeCompletions;
  complete?: CodeCompletionSource;
  problems?: readonly CodeProblem[];
}

const layer = "culmen-code-field__code";

const withoutLayer = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style"),
  ),
  children: node.children
    .filter(({ attributes }) => !attributes["class"]?.split(" ").includes(layer))
    .map(withoutLayer),
});

const columns = [
  { label: "customer_id", description: "integer" },
  { label: "created_at", description: "timestamp" },
  { label: "COUNT", insert: "COUNT()", description: "function" },
];

export function describeCodeField(render: Render<CodeFieldContract>, { scripted = true } = {}) {
  describeTextField(render, {
    scripted,
    spec,
    contract: withoutLayer,
    boundary: (control) => control.closest(".culmen-code-field")!,
  });

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<CodeFieldContract> = {}) => {
    const form = document.body.appendChild(document.createElement("form"));
    form.addEventListener("submit", (event) => event.preventDefault());
    disposers.push(render({ label: "Query", language: "sql", ...props }, form));
    const area = form.querySelector("textarea")!;
    return {
      form,
      area,
      lines: () => [...form.querySelectorAll<HTMLElement>(".culmen-code-field__line")],
      drawn: () => form.querySelector<HTMLElement>(`.${layer}`)!,
      options: () =>
        [...form.querySelectorAll('[role="option"]')].map(
          (option) => option.firstElementChild!.textContent,
        ),
      active: () => {
        const active = area.getAttribute("aria-activedescendant");
        return active && document.getElementById(active)!.firstElementChild!.textContent;
      },
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  test("CodeField shows its text without a script", () => {
    if (scripted) return;
    const { area } = mount();
    area.value = "select 1";
    expect(getComputedStyle(area).color).not.toBe("rgba(0, 0, 0, 0)");
  });

  describe.runIf(scripted)("CodeField drawing", () => {
    test("draws each line in color over the text", async () => {
      const { area, lines, drawn } = mount({ defaultValue: "select id\n\nfrom users" });
      await expect
        .poll(() => lines().map((line) => line.textContent))
        .toEqual(["select id", "", "from users"]);
      expect(
        [...drawn().querySelectorAll('[data-token="keyword"]')].map((token) => token.textContent),
      ).toEqual(["select", "from"]);
      expect(getComputedStyle(area).color).toBe("rgba(0, 0, 0, 0)");
      expect(drawn().getAttribute("aria-hidden")).toBe("true");
      await userEvent.type(area, "{Control>}{End}{/Control} -- all");
      await expect.poll(() => lines().at(-1)!.textContent).toBe("from users -- all");
    });

    test.each([
      { wrap: true, lineNumbers: true },
      { wrap: false, lineNumbers: true },
      { wrap: true, lineNumbers: false },
      { singleLine: true },
    ])("keeps the drawn code on top of the typed code with %o", async (props) => {
      const long = "select customer_id,  created_at, total   from orders where note = 'a b' ";
      const { area, drawn } = mount({
        ...props,
        defaultValue: props.singleLine
          ? long.repeat(4)
          : `${long.repeat(4)}\n\n\tand ${"x".repeat(200)}\n  日本語 é 🙂\n${"a\n".repeat(60)}`,
      });
      area.closest<HTMLElement>(".culmen-code-field")!.style.inlineSize = "300px";
      await document.fonts.ready;
      const over = drawn().getBoundingClientRect();
      const under = area.getBoundingClientRect();
      expect(over.width).toBeCloseTo(under.width, 0);
      expect(over.height).toBeCloseTo(under.height, 0);
      expect(area.scrollHeight).toBe(area.clientHeight);
      expect(area.scrollWidth).toBe(area.clientWidth);
    });

    test("keeps the elements of the lines that did not change", async () => {
      const { area, lines } = mount({ defaultValue: "select a\nfrom b\nwhere c" });
      await expect.poll(() => lines().length).toBe(3);
      const [first, , last] = lines();
      area.focus();
      area.setSelectionRange(8, 8);
      await userEvent.keyboard(",{Enter}d");
      await expect.poll(() => lines().length).toBe(4);
      expect(lines()[0]).toBe(first);
      expect(lines()[3]).toBe(last);
    });

    test("follows text that a script writes to the control", async () => {
      const { area, lines } = mount({ defaultValue: "old" });
      area.value = "new\ntext";
      await expect.poll(() => lines().map((line) => line.textContent)).toEqual(["new", "text"]);
    });

    test("shows all of a long placeholder", async () => {
      const { area } = mount({ wrap: true, placeholder: "select everything ".repeat(12) });
      area.closest<HTMLElement>(".culmen-code-field")!.style.inlineSize = "300px";
      await expect.poll(() => area.scrollHeight - area.clientHeight).toBe(0);
      await userEvent.type(area, "a");
      await expect.poll(() => getComputedStyle(area).color).toBe("rgba(0, 0, 0, 0)");
    });

    test("follows a form reset", async () => {
      const { form, area, lines } = mount({ defaultValue: "select 1" });
      await userEvent.type(area, "{End}23");
      await expect.poll(() => lines()[0]!.textContent).toBe("select 123");
      form.reset();
      await expect.poll(() => lines()[0]!.textContent).toBe("select 1");
    });

    test("scrolls its box and not the page under a long text", async () => {
      const { area } = mount({
        defaultValue: Array.from({ length: 200 }, (_, index) => `line ${index}`).join("\n"),
      });
      const box = area.closest(".culmen-code-field")!;
      expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
      area.focus();
      area.setSelectionRange(area.value.length, area.value.length);
      await userEvent.keyboard("x");
      await expect.poll(() => box.scrollTop).toBeGreaterThan(1000);
    });
  });

  test.runIf(scripted && server.browser === "chromium")(
    "CodeField shows only the native text in forced colors",
    async () => {
      await commands.emulateForcedColors(true);
      try {
        const { area, drawn } = mount({ defaultValue: "select 1", lineNumbers: true });
        expect(getComputedStyle(area).color).not.toBe("rgba(0, 0, 0, 0)");
        expect(getComputedStyle(drawn()).visibility).toBe("hidden");
      } finally {
        await commands.emulateForcedColors(false);
      }
    },
  );

  describe.runIf(scripted)("CodeField keys", () => {
    test("Enter keeps the indentation and opens a level after a bracket", async () => {
      const { area } = mount({ language: "json", defaultValue: '{\n  "a": {}\n}' });
      area.focus();
      area.setSelectionRange(10, 10);
      await userEvent.keyboard("{Enter}x");
      expect(area.value).toBe('{\n  "a": {\n    x\n  }\n}');
      await userEvent.keyboard("{Enter}y");
      expect(area.value).toBe('{\n  "a": {\n    x\n    y\n  }\n}');
    });

    test("undo takes back what a key wrote", async () => {
      const { area } = mount({ defaultValue: "a\nb" });
      area.focus();
      area.setSelectionRange(0, 3);
      await userEvent.keyboard("{Control>}]{/Control}");
      expect(area.value).toBe("  a\n  b");
      expect([area.selectionStart, area.selectionEnd]).toEqual([2, 7]);
      await userEvent.keyboard("{Control>}[[{/Control}");
      expect(area.value).toBe("a\nb");
      await userEvent.keyboard("{Control>}z{/Control}");
      expect(area.value).toBe("  a\n  b");
    });

    test("Tab leaves the field", async () => {
      const { form, area } = mount({ defaultValue: "a" });
      const next = form.appendChild(document.createElement("button"));
      area.focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(next);
      expect(area.value).toBe("a");
    });

    test("with tabIndents, Tab indents and Escape then Tab leaves", async () => {
      const { form, area } = mount({ tabIndents: true, defaultValue: "a" });
      const next = form.appendChild(document.createElement("button"));
      const hint = form.querySelector(".culmen-code-field__hint")!;
      expect(area.getAttribute("aria-describedby")).toContain(hint.id);
      area.focus();
      area.setSelectionRange(0, 0);
      await userEvent.tab();
      expect(area.value).toBe("  a");
      await userEvent.tab({ shift: true });
      expect(area.value).toBe("a");
      await userEvent.keyboard("{Escape}");
      await userEvent.tab();
      expect(document.activeElement).toBe(next);
    });

    test("with singleLine, Enter submits the form and pasted lines are joined", async () => {
      const { form, area } = mount({ singleLine: true, language: "formula" });
      const submitted = vi.fn();
      form.addEventListener("submit", submitted);
      const source = document.body.appendChild(document.createElement("textarea"));
      source.value = "SUM(\n  a,\n  b\n)";
      source.select();
      await userEvent.copy();
      area.focus();
      await userEvent.paste();
      expect(area.value).toBe("SUM( a, b )");
      await userEvent.keyboard("{Enter}");
      expect(submitted).toHaveBeenCalledOnce();
    });

    test("the command key and Enter submit the form", async () => {
      const { form, area } = mount({ defaultValue: "select 1" });
      const submitted = vi.fn((event: Event) => event.preventDefault());
      form.addEventListener("submit", submitted);
      area.focus();
      await userEvent.keyboard(commandEnter);
      expect(submitted).toHaveBeenCalledOnce();
      expect(area.value).toBe("select 1");
    });

    test("with singleLine, dropped lines are joined", async () => {
      const dragged = document.createElement("pre");
      dragged.textContent = "1 +\n2";
      document.body.append(dragged);
      const { area } = mount({ singleLine: true, language: "formula" });
      getSelection()!.selectAllChildren(dragged);
      const from = { x: 4, y: 8 };
      await userEvent.dragAndDrop(dragged, area, { sourcePosition: from, targetPosition: from });
      expect(area.value).toBe("1 + 2");
    });

    test("the Enter that ends an input method conversion does nothing else", async () => {
      const { form, area, options } = mount({
        singleLine: true,
        completions: ["alpha", "alps"],
      });
      const submitted = vi.fn();
      form.addEventListener("submit", submitted);
      const press = (init: KeyboardEventInit) => {
        const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
        area.dispatchEvent(event);
        return event.defaultPrevented;
      };
      await userEvent.type(area, "al");
      await expect.poll(options).toHaveLength(2);
      expect(press({ key: "Enter", keyCode: 229 })).toBe(false);
      expect(area.value).toBe("al");
      await userEvent.keyboard("{Escape}");
      await expect.poll(options).toEqual([]);
      press({ key: "Enter", keyCode: 229 });
      expect(submitted).not.toHaveBeenCalled();
    });

    test("AltGr and a bracket do not change the indentation", () => {
      const { area } = mount({ defaultValue: "  a" });
      area.focus();
      const init = { key: "[", ctrlKey: true, altKey: true, bubbles: true, cancelable: true };
      const event = new KeyboardEvent("keydown", init);
      area.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(area.value).toBe("  a");
    });
  });

  test.runIf(scripted)("CodeField shows the cursor after a key writes text", async () => {
    const { area } = mount({
      defaultValue: Array.from({ length: 200 }, () => "  line").join("\n"),
    });
    const box = area.closest(".culmen-code-field")!;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
    await userEvent.keyboard("{Enter}");
    expect(area.value.endsWith("line\n  ")).toBe(true);
    await expect.poll(() => box.scrollHeight - box.clientHeight - box.scrollTop).toBeLessThan(10);
  });

  describe.runIf(scripted)("CodeField suggestions", () => {
    test("suggest while a word is typed and write the highlighted one", async () => {
      const onValueChange = vi.fn();
      const { area, options, active } = mount({ completions: columns, onValueChange });
      await userEvent.type(area, "select c");
      await expect.poll(options).toEqual(["customer_id", "created_at", "COUNT"]);
      expect(active()).toBe("customer_id");
      expect(document.activeElement).toBe(area);
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(active).toBe("created_at");
      await userEvent.keyboard("{Tab}");
      expect(area.value).toBe("select created_at");
      expect(onValueChange.mock.lastCall![0]).toBe("select created_at");
      await expect.poll(options).toEqual([]);
      expect(area.hasAttribute("aria-controls")).toBe(false);
      await userEvent.keyboard("{Control>}z{/Control}");
      expect(area.value).toBe("select c");
    });

    test("point at another option when typing changes the highlighted one", async () => {
      const { area, options, active } = mount({ completions: columns });
      await userEvent.type(area, "c");
      await expect.poll(active).toBe("customer_id");
      const first = document.getElementById(area.getAttribute("aria-activedescendant")!)!;
      await userEvent.type(area, "o");
      await expect.poll(options).toEqual(["COUNT"]);
      const next = document.getElementById(area.getAttribute("aria-activedescendant")!)!;
      expect(next).not.toBe(first);
      expect(next.id).not.toBe(first.id);
    });

    test("put the cursor between the parentheses of a function", async () => {
      const { area, options } = mount({ completions: columns });
      await userEvent.type(area, "cou");
      await expect.poll(options).toEqual(["COUNT"]);
      await userEvent.keyboard("{Enter}x");
      expect(area.value).toBe("COUNT(x)");
    });

    test("write on a press and keep the focus in the field", async () => {
      const { form, area, options } = mount({ completions: columns });
      await userEvent.type(area, "cr");
      await expect.poll(options).toEqual(["created_at"]);
      await userEvent.click(form.querySelector('[role="option"]')!);
      expect(area.value).toBe("created_at");
      expect(document.activeElement).toBe(area);
    });

    test("stay away inside comments and strings, unless asked for", async () => {
      const { area, options } = mount({ completions: columns });
      await userEvent.type(area, "-- c");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(options()).toEqual([]);
      await userEvent.keyboard("{Control>} {/Control}");
      await expect.poll(options).toHaveLength(3);
      await userEvent.keyboard("{Escape}");
      await expect.poll(options).toEqual([]);
      expect(area.value).toBe("-- c");
    });

    test("a finished word lets Enter start a new line", async () => {
      const { area, options } = mount({ completions: ["id", "idle"] });
      await userEvent.type(area, "id");
      await expect.poll(options).toEqual(["id", "idle"]);
      await userEvent.keyboard("{Enter}");
      expect(area.value).toBe("id\n");
    });

    test("come from complete, which gets the place and stops for newer text", async () => {
      const signals: AbortSignal[] = [];
      const complete = vi.fn<CodeCompletionSource>(async ({ text, cursor }, { signal }) => {
        signals.push(signal);
        await new Promise((resolve) => setTimeout(resolve, 20));
        return text.slice(0, cursor).endsWith("users.") ? ["name", "email"] : [];
      });
      const { area, options } = mount({ complete });
      await userEvent.type(area, "users.");
      await expect.poll(options).toEqual(["name", "email"]);
      expect(complete.mock.lastCall![0]).toEqual({ text: "users.", cursor: 6, word: "" });
      expect(signals.slice(0, -1).every(({ aborted }) => aborted)).toBe(true);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(area.value).toBe("users.email");
    });

    test("close when the text moves on or the person leaves the word", async () => {
      const { area, options } = mount({ complete: completeSlowly, defaultValue: "ab\n  " });
      area.focus();
      area.setSelectionRange(5, 5);
      await userEvent.keyboard("i{ArrowUp}");
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(options()).toEqual([]);
      await userEvent.keyboard("{ArrowDown}{End}");
      await userEvent.keyboard("d{Enter}");
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(options()).toEqual([]);
      await userEvent.keyboard("i");
      await expect.poll(options).toHaveLength(2);
      await userEvent.keyboard(",{Enter}");
      expect(area.value).toBe("ab\n  id\n  i,\n  ");
    });

    test("close when complete fails and when the form is reset", async () => {
      let isBroken = false;
      const complete: CodeCompletionSource = () => {
        if (isBroken) throw new Error("offline");
        return ["alpha", "alps"];
      };
      const { form, area, options } = mount({ complete });
      await userEvent.type(area, "a");
      await expect.poll(options).toHaveLength(2);
      isBroken = true;
      await userEvent.keyboard("l");
      await expect.poll(options).toEqual([]);
      isBroken = false;
      await userEvent.keyboard("p");
      await expect.poll(options).toHaveLength(2);
      form.reset();
      await expect.poll(options).toEqual([]);
    });

    test.for([1, 1.5])("show beside the word at zoom %s, and pass axe", async (zoom) => {
      const { form, area, lines, options } = mount({
        completions: columns,
        defaultValue: "select\n  ",
      });
      form.style.zoom = String(zoom);
      area.focus();
      area.setSelectionRange(9, 9);
      await userEvent.keyboard("c");
      await expect.poll(options).toHaveLength(3);
      const list = form.querySelector('[role="listbox"]')!.getBoundingClientRect();
      const line = lines()[1]!.getBoundingClientRect();
      expect(list.top).toBeGreaterThanOrEqual(line.bottom - 1);
      expect(list.top).toBeLessThan(line.bottom + 10);
      expect(list.left).toBeLessThan(line.left + 80);
      expect(list.left).toBeGreaterThan(line.left + 10);
      expect(list.right).toBeLessThanOrEqual(window.innerWidth);
      const { violations } = await axe.run(form);
      expect(violations.map(({ id }) => id)).toEqual([]);
    });
  });

  describe.runIf(scripted)("CodeField problems", () => {
    const problems: readonly CodeProblem[] = [
      { line: 2, column: 6, message: "There is no table named usres" },
      { line: 1, column: 8, length: 1, message: "Name the columns", level: "warning" },
    ];

    test("underline their place and are listed under the field", async () => {
      const { form, area, drawn } = mount({ defaultValue: "select *\nfrom usres", problems });
      await expect
        .poll(() =>
          [...drawn().querySelectorAll<HTMLElement>("span[data-problem]")].map((part) => [
            part.textContent,
            part.dataset["problem"],
          ]),
        )
        .toEqual([
          ["*", "warning"],
          ["usres", "error"],
        ]);
      const list = form.querySelector(".culmen-code-field__problems")!;
      expect(area.getAttribute("aria-describedby")).toContain(list.id);
      expect([...list.children].map((item) => item.textContent)).toEqual([
        "Error on line 2 There is no table named usres",
        "Warning on line 1 Name the columns",
      ]);
      expect(list.querySelector("button")).toHaveAccessibleName(
        "Error on line 2 There is no table named usres",
      );
      const { violations } = await axe.run(form);
      expect(violations.map(({ id }) => id)).toEqual([]);
    });

    test("select their place when pressed", async () => {
      const { form, area } = mount({ defaultValue: "select *\nfrom usres", problems });
      await userEvent.click(form.querySelector(".culmen-code-field__problem")!);
      expect(document.activeElement).toBe(area);
      expect(area.value.slice(area.selectionStart, area.selectionEnd)).toBe("usres");
    });

    test("mark the last character for a place after the end", async () => {
      const { drawn } = mount({
        defaultValue: "select (",
        problems: [{ line: 1, column: 9, message: "Close the bracket" }],
      });
      await expect.poll(() => drawn().querySelector("span[data-problem]")?.textContent).toBe("(");
    });

    test("a press on a problem far down brings its line into view, also an empty one", async () => {
      const code = Array.from({ length: 200 }, (_, at) => (at > 140 && at < 150 ? "" : "select 1"));
      const { form, area, lines } = mount({
        defaultValue: code.join("\n"),
        problems: [{ line: 148, message: "Write a query" }],
      });
      const box = area.parentElement!.parentElement!;
      box.style.maxHeight = "200px";
      const { height } = lines()[0]!.getBoundingClientRect();
      await userEvent.click(form.querySelector(".culmen-code-field__problem")!);
      await expect.poll(() => box.scrollTop).toBeGreaterThan(148 * height - box.clientHeight);
      expect(box.scrollTop).toBeLessThan(147 * height);
    });

    test("a part keeps its height when it is drawn, also with long words and line numbers", async () => {
      const { form, area, drawn } = mount({
        defaultValue: Array.from({ length: 200 }, () => "a".repeat(90)).join("\n"),
        lineNumbers: true,
        wrap: true,
      });
      form.style.width = "400px";
      const box = area.parentElement!.parentElement!;
      box.style.maxHeight = "200px";
      const last = () => drawn().lastElementChild!;
      const before = last().getBoundingClientRect().height;
      expect(last().firstElementChild).toBeNull();
      box.scrollTop = box.scrollHeight;
      await expect.poll(() => last().firstElementChild).not.toBeNull();
      expect(last().getBoundingClientRect().height).toBeCloseTo(before, 1);
    });
  });
}
