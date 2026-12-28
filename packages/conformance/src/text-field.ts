import textFieldSpec from "@culmen/core/specs/text-field";
import type { ComponentSpec, SpecProps } from "@culmen/core";
import type { Structure } from "./markup.ts";
import { describeField, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface TextFieldContract extends FieldContract, SpecProps<typeof textFieldSpec> {
  name?: string;
  placeholder?: string;
  onValueChange?: (value: string) => void;
}

export interface GroupedTextProps extends Omit<TextFieldContract, "onValueChange"> {
  groups: number | readonly number[];
  maxlength?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: { reason: string; cancel: () => void }) => void;
}

type Changing = (
  props: GroupedTextProps,
  container: HTMLElement,
) => { dispose: () => void; set: (props: GroupedTextProps) => void };

const caretTo = (input: HTMLInputElement, place: number) => input.setSelectionRange(place, place);

const paste = async (input: HTMLInputElement, text: string) => {
  const { selectionStart: start, selectionEnd: end } = input;
  const source = document.body.appendChild(document.createElement("textarea"));
  source.value = text;
  source.select();
  await userEvent.copy();
  source.remove();
  input.focus();
  input.setSelectionRange(start, end);
  await userEvent.paste();
};

export function describeTextField(
  render: Render<TextFieldContract>,
  {
    scripted = true,
    spec = textFieldSpec as ComponentSpec,
    renderChanging,
    contract,
    boundary = (control) => control,
  }: {
    scripted?: boolean;
    spec?: ComponentSpec;
    renderChanging?: Changing;
    contract?: (node: Structure) => Structure;
    boundary?: (control: HTMLElement) => Element;
  } = {},
) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: TextFieldContract) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLInputElement>("[aria-labelledby]")!;
  };

  const mountGrouped = async (props: Partial<GroupedTextProps> = {}) => {
    const form = document.body.appendChild(document.createElement("form"));
    form.addEventListener("submit", (event) => event.preventDefault());
    const given = { label: "IBAN", name: "iban", groups: 4, ...props };
    const { dispose, set } = renderChanging!(given, form);
    disposers.push(dispose);
    await import("@culmen/core/text-groups");
    await new Promise((resolve) => setTimeout(resolve));
    return {
      form,
      input: form.querySelector<HTMLInputElement>('input:not([type="hidden"])')!,
      set: (next: Partial<GroupedTextProps>) => set({ ...given, ...next }),
      sent: () => [...new FormData(form)],
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe(`${spec.name} input`, () => {
    test.runIf(scripted)("reports each typed value", async () => {
      const onValueChange = vi.fn();
      await userEvent.type(mount({ label: "Name", onValueChange }), "Ada");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["A", "Ad", "Ada"]);
    });

    test("forwards native attributes to the input", () => {
      const input = mount({ label: "Name", name: "full-name", placeholder: "Ada Lovelace" });
      expect(input.name).toBe("full-name");
      expect(input.placeholder).toBe("Ada Lovelace");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { height } = mount({ label: "Name", size: "sm" }).getBoundingClientRect();
      expect(height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(boundary(mount({ label: "Name" })));
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(renderChanging)(`${spec.name} with groups`, () => {
    const iban = "DE89370400440532013000";

    test("groups the text while it is typed and gives the app the value alone", async () => {
      const onValueChange = vi.fn();
      const { input, sent } = await mountGrouped({ onValueChange });
      await userEvent.click(input);
      const shown: string[] = [];
      for (const key of "123456789") {
        await userEvent.keyboard(key);
        shown.push(input.value);
        expect(input.selectionStart).toBe(input.value.length);
      }
      expect(shown.slice(3)).toEqual([
        "1234",
        "1234 5",
        "1234 56",
        "1234 567",
        "1234 5678",
        "1234 5678 9",
      ]);
      expect(onValueChange.mock.calls.map(([value]) => value).slice(3)).toEqual([
        "1234",
        "12345",
        "123456",
        "1234567",
        "12345678",
        "123456789",
      ]);
      expect(onValueChange.mock.lastCall![1].reason).toBe("input-change");
      await expect.poll(sent).toEqual([["iban", "123456789"]]);
    });

    test("takes a pasted number however it is spaced", async () => {
      const onValueChange = vi.fn();
      const { input } = await mountGrouped({ groups: [4, 6, 5], onValueChange });
      await userEvent.click(input);
      await paste(input, " 37 8282\u00a02463 10005 ");
      input.blur();
      await expect.poll(() => input.value).toBe("3782 822463 10005");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["378282246310005"]);
    });

    test("takes a typed space without a change, and goes on after it", async () => {
      const onValueChange = vi.fn();
      const { input } = await mountGrouped({ onValueChange });
      await userEvent.click(input);
      await userEvent.keyboard("1234 5 6");
      expect(input.value).toBe("1234 56");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        "1",
        "12",
        "123",
        "1234",
        "12345",
        "123456",
      ]);
    });

    test("an edit in the middle keeps the caret, and leaving groups the text", async () => {
      const onValueChange = vi.fn();
      const { input } = await mountGrouped({ defaultValue: iban, onValueChange });
      expect(input.value).toBe("DE89 3704 0044 0532 0130 00");
      await userEvent.click(input);
      caretTo(input, 6);
      await userEvent.keyboard("XY");
      expect(input.value).toBe("DE89 3XY704 0044 0532 0130 00");
      expect(input.selectionStart).toBe(8);
      await userEvent.keyboard("{Backspace}");
      expect(input.selectionStart).toBe(7);
      expect(onValueChange.mock.lastCall![0]).toBe("DE893X70400440532013000");
      await userEvent.keyboard("{Enter}");
      expect(input.value).toBe("DE89 3X70 4004 4053 2013 000");
      expect(input.selectionStart).toBe(7);
      caretTo(input, 7);
      await userEvent.keyboard("{Backspace}");
      input.blur();
      await expect.poll(() => input.value).toBe("DE89 3704 0044 0532 0130 00");
    });

    test("Backspace goes back through the spaces", async () => {
      const { input } = await mountGrouped({ groups: 2 });
      await userEvent.click(input);
      await userEvent.keyboard("12345");
      expect(input.value).toBe("12 34 5");
      await userEvent.keyboard("{Backspace>7/}");
      expect(input.value).toBe("");
    });

    test.runIf(server.browser === "chromium")("undo and redo go through the typing", async () => {
      const onValueChange = vi.fn();
      const { input } = await mountGrouped({ onValueChange });
      await userEvent.click(input);
      await userEvent.keyboard("1234567890");
      const signs = () => input.value.replaceAll(" ", "");
      for (let press = 0; press < 20 && input.value !== ""; press += 1) {
        await userEvent.keyboard("{Control>}z{/Control}");
        expect("1234567890".startsWith(signs())).toBe(true);
        expect(onValueChange.mock.lastCall![0]).toBe(signs());
      }
      expect(input.value).toBe("");
      for (let press = 0; press < 20 && signs() !== "1234567890"; press += 1)
        await userEvent.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
      expect(input.value).toBe("1234 5678 90");
    });

    test("leaves the text alone while an input method composes", async () => {
      const { input } = await mountGrouped();
      await userEvent.click(input);
      input.value = "あいうえお";
      input.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          isComposing: true,
          inputType: "insertCompositionText",
        }),
      );
      expect(input.value).toBe("あいうえお");
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      expect(input.value).toBe("あいうえ お");
    });

    test("groups a number that the browser fills in without focus", async () => {
      const onValueChange = vi.fn();
      const { input, sent } = await mountGrouped({ onValueChange });
      input.value = "4242424242424242";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await expect.poll(() => input.value).toBe("4242 4242 4242 4242");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["4242424242424242"]);
      await expect.poll(sent).toEqual([["iban", "4242424242424242"]]);
    });

    test("puts the text and the caret back when the app refuses a change", async () => {
      const { input, sent } = await mountGrouped({
        defaultValue: "12345678",
        onValueChange: (value, details) => {
          if (/\D/.test(value)) details.cancel();
        },
      });
      await userEvent.click(input);
      caretTo(input, 3);
      await userEvent.keyboard("x");
      await expect.poll(() => input.value).toBe("1234 5678");
      expect(input.selectionStart).toBe(3);
      expect(sent()).toEqual([["iban", "12345678"]]);
    });

    test("shows the value that the app holds when it takes no change", async () => {
      const { input, sent } = await mountGrouped({ value: "12345" });
      await userEvent.click(input);
      caretTo(input, 6);
      await userEvent.keyboard("67");
      await expect.poll(() => input.value).toBe("1234 5");
      expect(sent()).toEqual([["iban", "12345"]]);
    });

    test("keeps the caret when the app changes the case of the text", async () => {
      const { input, set } = await mountGrouped({ value: "" });
      let value = "";
      const onValueChange = (next: string) => {
        value = next.toUpperCase();
        set({ value, onValueChange });
      };
      set({ value, onValueChange });
      await userEvent.click(input);
      await userEvent.keyboard("de8937");
      await expect.poll(() => input.value).toBe("DE89 37");
      caretTo(input, 1);
      await userEvent.keyboard("x");
      await expect.poll(() => input.value).toBe("DXE8 937");
      expect(input.selectionStart).toBe(2);
      expect(value).toBe("DXE8937");
    });

    test("follows a value and groups that change, and never submits the old text", async () => {
      const { input, set, sent } = await mountGrouped({ value: "378282246310005" });
      await userEvent.click(input);
      caretTo(input, 6);
      set({ value: "378282246310005", groups: [4, 6, 5] });
      await expect.poll(() => input.value).toBe("3782 822463 10005");
      expect(input.selectionStart).toBe(6);
      set({ value: "12 345", groups: [4, 6, 5] });
      await expect.poll(() => input.value).toBe("1234 5");
      expect(sent()).toEqual([["iban", "12345"]]);
      set({ value: "", groups: [4, 6, 5] });
      await expect.poll(() => input.value).toBe("");
      expect(sent()).toEqual([["iban", ""]]);
    });

    test("a form reset goes back to the first value", async () => {
      const { form, input, sent } = await mountGrouped({ defaultValue: "12345" });
      await userEvent.click(input);
      await userEvent.keyboard("{End}678");
      expect(input.value).toBe("1234 5678");
      form.reset();
      await expect.poll(sent).toEqual([["iban", "12345"]]);
      expect(input.value).toBe("1234 5");
      await userEvent.keyboard("{End}6");
      expect(input.value).toBe("1234 56");
      await expect.poll(sent).toEqual([["iban", "123456"]]);
    });

    test("cuts a paste without spaces to the length limit", async () => {
      const onValueChange = vi.fn();
      const { input, sent } = await mountGrouped({ maxlength: 16, onValueChange });
      await userEvent.click(input);
      await paste(input, "4242424242424242999");
      await expect.poll(() => input.value).toBe("4242 4242 4242 4242");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["4242424242424242"]);
      expect(sent()).toEqual([["iban", "4242424242424242"]]);
    });

    test("cuts a paste in the middle and keeps what follows it", async () => {
      const { input, sent } = await mountGrouped({ maxlength: 8, defaultValue: "12345678" });
      await userEvent.click(input);
      input.setSelectionRange(3, 6);
      await paste(input, "abcd");
      await expect.poll(() => input.value).toBe("123ab678");
      expect(input.selectionStart).toBe(5);
      expect(sent()).toEqual([["iban", "123ab678"]]);
      input.blur();
      await expect.poll(() => input.value).toBe("123a b678");
    });

    test("waits for an input method to finish before it groups an earlier value", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      const { dispose } = renderChanging!({ label: "IBAN", groups: 4 }, form);
      disposers.push(dispose);
      const input = form.querySelector("input")!;
      input.focus();
      input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      input.value = "あいうえお";
      input.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          isComposing: true,
          inputType: "insertCompositionText",
        }),
      );
      await import("@culmen/core/text-groups");
      await new Promise((resolve) => setTimeout(resolve));
      expect(input.value).toBe("あいうえお");
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      await expect.poll(() => input.value).toBe("あいうえ お");
    });

    test("leaves the text as it is when the size of a group is 0", async () => {
      const { input, sent } = await mountGrouped({ groups: 0, defaultValue: "12 34" });
      expect(input.value).toBe("12 34");
      expect(sent()).toEqual([["iban", "12 34"]]);
    });

    test("a length limit counts the value and not the spaces", async () => {
      const { input } = await mountGrouped({ maxlength: 8 });
      await userEvent.click(input);
      await userEvent.keyboard("123456789");
      expect(input.value).toBe("1234 5678");
    });

    test("submits its own value beside another field of the same name", async () => {
      const { form, input, sent } = await mountGrouped({ defaultValue: "12345" });
      const other = document.createElement("input");
      Object.assign(other, { name: "iban", value: "1 2" });
      form.append(other);
      expect(input.value).toBe("1234 5");
      expect(sent()).toEqual([
        ["iban", "12345"],
        ["iban", "1 2"],
      ]);
    });

    test("runs from left to right on a page that does not", async () => {
      document.body.dir = "rtl";
      onTestFinished(() => document.body.removeAttribute("dir"));
      const { input } = await mountGrouped({ defaultValue: "12345678" });
      expect(getComputedStyle(input).direction).toBe("ltr");
    });

    test("a required field blocks its form until it has a value", async () => {
      const { form, input } = await mountGrouped({ required: true });
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(input);
      await userEvent.keyboard("1");
      expect(form.checkValidity()).toBe(true);
    });

    test("a disabled field submits nothing", async () => {
      const { sent } = await mountGrouped({ defaultValue: iban, disabled: true });
      expect(sent()).toEqual([]);
    });
  });
}
