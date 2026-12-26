import { sharedAnnouncer, type SpecProps } from "@culmen/core";
import type { PhoneNumbers, PhoneNumbersLoader, PhoneProblem } from "@culmen/core/phone";
import spec from "@culmen/core/specs/phone-field";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { animationsDone, expectNoAxeViolations } from "./overlay.ts";

type Details = { reason: string; cancel: () => void };

export interface PhoneFieldContract extends FieldContract, SpecProps<typeof spec> {
  numbers?: PhoneNumbersLoader;
  name?: string;
  placeholder?: string;
  form?: string;
  readonly?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: Details) => void;
  country?: string | null;
  defaultCountry?: string | null;
  onCountryChange?: (country: string | null, details: Details) => void;
  countries?: readonly string[];
  onProblemChange?: (problem: PhoneProblem | null) => void;
  countryLabel?: string;
}

export const phoneNumbers: PhoneNumbersLoader = () => import("libphonenumber-js/min");

type Changing = (
  props: Partial<PhoneFieldContract>,
  container: HTMLElement,
) => { dispose: () => void; set: (props: Partial<PhoneFieldContract>) => void };

const list = () => document.querySelector<HTMLElement>('[role="listbox"]');

const options = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    .filter((option) => option.offsetHeight > 0)
    .map((option) => option.textContent);

const caretTo = (input: HTMLInputElement, place: number) => input.setSelectionRange(place, place);

const hostOf = (tag: string) => {
  const host = document.createElement(tag);
  host.style.cssText =
    "display: block; inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
  host.addEventListener("submit", (event) => event.preventDefault());
  document.body.append(host);
  return host as HTMLFormElement;
};

const partsOf = (host: HTMLFormElement) => ({
  host,
  input: host.querySelector<HTMLInputElement>('input[type="tel"]')!,
  button: host.querySelector<HTMLButtonElement>("button")!,
  error: () => host.querySelector(".culmen-field__error")?.textContent,
});

const isRead = (input: HTMLInputElement) =>
  expect.poll(() => input.validationMessage).not.toContain("checked");

const enter = async (input: HTMLInputElement) => {
  await userEvent.click(input);
  await phoneNumbers();
  await new Promise((resolve) => setTimeout(resolve));
};

const paste = async (text: string) => {
  const field = document.activeElement as HTMLInputElement;
  const { selectionStart: start, selectionEnd: end } = field;
  const source = document.body.appendChild(document.createElement("textarea"));
  source.value = text;
  source.select();
  await userEvent.copy();
  source.remove();
  field.focus();
  field.setSelectionRange(start, end);
  await userEvent.paste();
};

const sent = (host: HTMLFormElement) => [...new FormData(host)];

const pressCountry = () => userEvent.click(page.getByRole("button", { name: /^Country/ }));

const later = () => {
  const slow = Promise.withResolvers<PhoneNumbers>();
  const arrive = async () => {
    slow.resolve(await phoneNumbers());
    await new Promise((resolve) => setTimeout(resolve));
  };
  return { numbers: () => slow.promise, arrive };
};

export function describePhoneField(
  render: Render<PhoneFieldContract>,
  { renderChanging }: { renderChanging?: Changing } = {},
) {
  const scripted = renderChanging !== undefined;
  describeField(
    render,
    spec,
    uiSdkContract(new Set(["data-size", "dir"]), () => false),
  );

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<PhoneFieldContract> = {}, tag = "form") => {
    const host = hostOf(tag);
    disposers.push(render({ label: "Phone", ...props }, host));
    return partsOf(host);
  };

  const mountChanging = (props: Partial<PhoneFieldContract>) => {
    const host = hostOf("form");
    const { dispose, set } = renderChanging!(props, host);
    disposers.push(dispose);
    const unmount = () => disposers.splice(disposers.indexOf(dispose), 1)[0]!();
    return { ...partsOf(host), set, unmount };
  };

  afterEach(() => {
    vi.restoreAllMocks();
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const open = async (props: Partial<PhoneFieldContract> = {}, tag?: string) => {
    const mounted = mount({ defaultCountry: "US", ...props }, tag);
    await pressCountry();
    await expect.poll(list).not.toBe(null);
    await animationsDone();
    return mounted;
  };

  describe("PhoneField field", () => {
    test("is a phone input that the browser can fill in", () => {
      const { input } = mount({ placeholder: "Mobile" });
      expect(input.placeholder).toBe("Mobile");
      expect([input.type, input.getAttribute("autocomplete"), input.inputMode, input.dir]).toEqual([
        "tel",
        "tel",
        "tel",
        "ltr",
      ]);
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { input, button } = mount({ size: "sm" });
      for (const element of [input, button]) {
        const { width, height } = element.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount().input.parentElement!);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("PhoneField number", () => {
    test("groups a number while it is typed and gives the app one value", async () => {
      const onValueChange = vi.fn();
      const onProblemChange = vi.fn();
      const { host, input } = mount({
        name: "phone",
        defaultCountry: "US",
        onValueChange,
        onProblemChange,
      });
      await enter(input);
      await userEvent.keyboard("4155552671");
      expect(input.value).toBe("(415) 555-2671");
      expect(onValueChange.mock.lastCall![0]).toBe("+14155552671");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(
        Array.from("4155552671", (_, index) => `+1${"4155552671".slice(0, index + 1)}`),
      );
      expect(onValueChange.mock.lastCall![1].reason).toBe("input-change");
      expect(onProblemChange.mock.calls.map(([problem]) => problem)).toEqual(["too-short", null]);
      expect(sent(host)).toEqual([["phone", "+14155552671"]]);
      expect(host.checkValidity()).toBe(true);
    });

    test("a pasted number with a code switches the country", async () => {
      const onCountryChange = vi.fn();
      const onValueChange = vi.fn();
      const { input, button } = mount({ defaultCountry: "US", onCountryChange, onValueChange });
      await enter(input);
      await paste("+44 20 7946 0958");
      expect(input.value).toBe("+44 20 7946 0958");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["+442079460958"]);
      expect(onCountryChange.mock.calls.map(([country]) => country)).toEqual(["GB"]);
      expect(button.ariaLabel).toBe("Country: United Kingdom, +44");
      expect(button.textContent).toBe("+44");
    });

    test("00 stands for + once the code after it is known", async () => {
      const { input, button } = mount({ defaultCountry: "US" });
      await enter(input);
      await userEvent.keyboard("004");
      expect(input.value).toBe("004");
      await userEvent.keyboard("4207");
      expect(input.value).toBe("+44 20 7");
      expect(button.textContent).toBe("+44");
    });

    test("an edit in the middle keeps the caret, and leaving groups the text", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ defaultCountry: "US", onValueChange });
      await enter(input);
      await userEvent.keyboard("4155552671");
      caretTo(input, 3);
      await userEvent.keyboard("{Backspace}9");
      expect(input.value).toBe("(495) 555-2671");
      expect(input.selectionStart).toBe(3);
      await userEvent.keyboard("{Delete}{Delete}{Delete}");
      expect(input.value).toBe("(49555-2671");
      expect(input.selectionStart).toBe(3);
      await userEvent.keyboard("0");
      expect(input.selectionStart).toBe(4);
      expect(onValueChange.mock.lastCall![0]).toBe("+14905552671");
      input.blur();
      expect(input.value).toBe("(490) 555-2671");
    });

    test("takes every key, and Backspace goes back through the marks", async () => {
      const { input } = mount({ defaultCountry: "US" });
      await enter(input);
      await userEvent.keyboard("415-555.26 ");
      expect(input.value.replaceAll(/\D/g, "")).toBe("41555526");
      expect(input.value.endsWith(" ")).toBe(true);
      for (const _ of input.value) await userEvent.keyboard("{Backspace}");
      expect(input.value).toBe("");
      await userEvent.keyboard("call 415");
      expect(input.value).toBe("call 415");
    });

    test.runIf(server.browser === "chromium")("undo and redo go through the typing", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ defaultCountry: "US", onValueChange });
      await enter(input);
      await userEvent.keyboard("4155552671");
      const digits = () => input.value.replaceAll(/\D/g, "");
      const seen = [digits()];
      for (let press = 0; press < 20 && input.value !== ""; press += 1) {
        await userEvent.keyboard("{Control>}z{/Control}");
        seen.push(digits());
        expect(onValueChange.mock.lastCall![0]).toBe(digits() && `+1${digits()}`);
      }
      expect(seen.at(-1)).toBe("");
      expect(seen.every((text) => "4155552671".startsWith(text))).toBe(true);
      expect(new Set(seen).size).toBeGreaterThan(3);
      for (let press = 0; press < 20; press += 1)
        await userEvent.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
      expect(input.value).toBe("(415) 555-2671");
      expect(onValueChange.mock.lastCall![0]).toBe("+14155552671");
    });

    test("leaves the text alone while an input method composes", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ defaultCountry: "US", onValueChange });
      await enter(input);
      input.value = "４１５５５５２６７１";
      input.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          isComposing: true,
          inputType: "insertCompositionText",
        }),
      );
      expect(input.value).toBe("４１５５５５２６７１");
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      expect(input.value).toBe("(415) 555-2671");
      expect(onValueChange.mock.lastCall![0]).toBe("+14155552671");
    });

    test("reads a number that the browser fills in without focus", async () => {
      const onValueChange = vi.fn();
      const { input, error } = mount({ defaultCountry: "GB", onValueChange });
      input.value = "+14155552671";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await expect.poll(() => input.value).toBe("+1 415 555 2671");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["+14155552671"]);
      expect(error()).toBe(undefined);
    });

    test("shows a given value as people write it in its country", async () => {
      const { host, input, button } = mount({
        name: "phone",
        defaultCountry: "US",
        defaultValue: "+442079460958",
      });
      expect(sent(host)).toEqual([["phone", "+442079460958"]]);
      await expect.poll(() => input.value).toBe("020 7946 0958");
      expect(button.textContent).toBe("+44");
      expect(sent(host)).toEqual([["phone", "+442079460958"]]);
    });

    test("puts the text back when the app refuses a change", async () => {
      const { input } = mount({
        defaultCountry: "US",
        defaultValue: "+1415555",
        onValueChange: (_, details) => details.cancel(),
      });
      await expect.poll(() => input.value).toBe("(415) 555");
      await userEvent.click(input);
      caretTo(input, 3);
      await userEvent.keyboard("9");
      expect(input.value).toBe("(415) 555");
      expect(input.selectionStart).toBe(3);
    });

    test("a form reset goes back to the first number and country", async () => {
      const onValueChange = vi.fn();
      const { host, input, button, error } = mount({
        name: "phone",
        defaultCountry: "US",
        defaultValue: "+14155552671",
        onValueChange,
      });
      await expect.poll(() => input.value).toBe("(415) 555-2671");
      await userEvent.fill(input, "+44 20");
      await userEvent.tab();
      expect(error()).toBe("This number is too short for United Kingdom.");
      host.reset();
      await expect.poll(() => input.value).toBe("(415) 555-2671");
      expect(button.textContent).toBe("+1");
      expect(error()).toBe(undefined);
      expect(sent(host)).toEqual([["phone", "+14155552671"]]);
      expect(onValueChange.mock.lastCall![0]).toBe("+14155552671");
    });
  });

  describe.runIf(scripted)("PhoneField errors", () => {
    test("says that a number is short only after the person leaves", async () => {
      const say = vi.spyOn(sharedAnnouncer(), "say");
      const { host, input, error } = mount({ defaultCountry: "US" });
      await enter(input);
      await userEvent.keyboard("415555");
      expect(error()).toBe(undefined);
      expect(input.ariaInvalid).not.toBe("true");
      expect(host.checkValidity()).toBe(false);
      await expect.poll(error).toBe("This number is too short for United States.");
      expect(input.ariaInvalid).toBe("true");
      await userEvent.keyboard("2671");
      expect(error()).toBe(undefined);
      expect(host.checkValidity()).toBe(true);
      await userEvent.keyboard("999");
      expect(error()).toBe(undefined);
      await userEvent.tab();
      expect(error()).toBe("This number is too long for United States.");
      expect(say.mock.calls.map(([text]) => text.trim())).toEqual([
        "This number is too short for United States.",
        "This number is too long for United States.",
      ]);
      await userEvent.fill(input, "");
      expect(error()).toBe(undefined);
    });

    test.each([
      ["12345", null, "Choose a country, or start with + and the country code."],
      ["+99912345", "US", "Choose a country, or start with + and the country code."],
      ["call me", "US", "Enter a phone number, using digits."],
      ["+800 12", "US", "This number is too short."],
    ])("keeps %j typed with country %s, and says why", async (text, defaultCountry, message) => {
      const { host, input, error } = mount({ name: "phone", defaultCountry });
      await enter(input);
      await userEvent.keyboard(text);
      await userEvent.keyboard("{Enter}");
      expect(error()).toBe(message);
      expect(input.value.replaceAll(/\W/g, "")).toBe(text.replaceAll(/\W/g, ""));
      expect(host.checkValidity()).toBe(false);
    });

    test("shows the error of the app in place of its own", async () => {
      const { input, error } = mount({ defaultCountry: "US", error: "Use a work number." });
      await enter(input);
      await userEvent.keyboard("415");
      await userEvent.tab();
      expect(error()).toBe("Use a work number.");
      expect(input.ariaInvalid).toBe("true");
    });

    test("going to the country button is not leaving the field", async () => {
      const { input, button, error } = mount({ defaultCountry: null });
      await enter(input);
      await userEvent.keyboard("4155552671");
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(button);
      expect(error()).toBe(undefined);
    });

    test("an empty required field blocks its form without a message of its own", async () => {
      const { host, input, error } = mount({ required: true, defaultCountry: "US" });
      expect(host.checkValidity()).toBe(false);
      expect(input.validity.valueMissing).toBe(true);
      expect(error()).toBe(undefined);
    });
  });

  describe.runIf(scripted)("PhoneField props that change", () => {
    test("follows a value from the app, and never submits the old text", async () => {
      const { host, input, set } = mountChanging({
        name: "phone",
        defaultCountry: "US",
        value: "+14155552671",
      });
      await expect.poll(() => input.value).toBe("(415) 555-2671");
      set({ name: "phone", defaultCountry: "US", value: "+442079460958" });
      expect(input.value).toBe("020 7946 0958");
      expect(sent(host)).toEqual([["phone", "+442079460958"]]);
      set({ name: "phone", defaultCountry: "US", value: "" });
      expect(input.value).toBe("");
      expect(sent(host)).toEqual([["phone", ""]]);
      expect(input.checkValidity()).toBe(true);
    });

    test("keeps the number when the app changes the country", async () => {
      const onValueChange = vi.fn();
      const given = { name: "phone", onValueChange };
      const { host, input, button, set } = mountChanging({ ...given, country: "US" });
      await enter(input);
      await userEvent.keyboard("4155552671");
      set({ ...given, country: "GB" });
      expect(input.value).toBe("+1 415 555 2671");
      expect(button.textContent).toBe("+44");
      expect(sent(host)).toEqual([["phone", "+14155552671"]]);
      expect(onValueChange).toHaveBeenCalledTimes(10);
      set({ ...given, country: "US" });
      input.blur();
      expect(sent(host)).toEqual([["phone", "+14155552671"]]);
    });

    test("a value that arrives with an error showing takes the error away", async () => {
      const { input, error, set } = mountChanging({ defaultCountry: "US", value: "" });
      await enter(input);
      await userEvent.keyboard("425");
      expect(input.value).toBe("");
      set({ defaultCountry: "US", value: "+1425" });
      expect(input.value).toBe("(425)");
      await userEvent.tab();
      expect(error()).toBe("This number is too short for United States.");
      set({ defaultCountry: "US", value: "+14155552671" });
      expect(error()).toBe(undefined);
      expect(input.value).toBe("(415) 555-2671");
      expect(input.checkValidity()).toBe(true);
    });

    test("a number typed before the library has loaded is read then, and not sent before", async () => {
      const slow = Promise.withResolvers<PhoneNumbers>();
      const onValueChange = vi.fn();
      const { host, input, error } = mount({
        name: "phone",
        defaultCountry: "US",
        numbers: () => slow.promise,
        onValueChange,
      });
      await userEvent.click(input);
      await userEvent.keyboard("4155552671");
      expect(input.value).toBe("4155552671");
      expect(host.checkValidity()).toBe(false);
      expect(error()).toBe(undefined);
      expect(sent(host)).toEqual([["phone", ""]]);
      slow.resolve(await phoneNumbers());
      await expect.poll(() => input.value).toBe("(415) 555-2671");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["+14155552671"]);
      await expect.poll(() => host.checkValidity()).toBe(true);
    });

    test("waits for an input method to finish before it reads an earlier number", async () => {
      const { numbers, arrive } = later();
      const onValueChange = vi.fn();
      const { input } = mount({ defaultCountry: "US", numbers, onValueChange });
      await userEvent.click(input);
      input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      input.value = "４１５５５５２６７１";
      input.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          isComposing: true,
          inputType: "insertCompositionText",
        }),
      );
      await arrive();
      expect(input.value).toBe("４１５５５５２６７１");
      expect(onValueChange).not.toHaveBeenCalled();
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      await expect.poll(() => input.value).toBe("(415) 555-2671");
      expect(onValueChange.mock.lastCall![0]).toBe("+14155552671");
    });

    test("keeps the caret, and takes the country, when the library loads", async () => {
      const { numbers, arrive } = later();
      const { input, button } = mount({
        defaultCountry: "US",
        defaultValue: "+442079460958",
        numbers,
      });
      await userEvent.click(input);
      caretTo(input, 3);
      await arrive();
      expect(input.value).toBe("+442079460958");
      expect(input.selectionStart).toBe(3);
      await expect.poll(() => button.textContent).toBe("+44");
    });

    test("tells the app nothing after it is gone", async () => {
      const { numbers, arrive } = later();
      const onValueChange = vi.fn();
      const onProblemChange = vi.fn();
      const { input, unmount } = mountChanging({
        defaultCountry: "US",
        numbers,
        onValueChange,
        onProblemChange,
      });
      await userEvent.click(input);
      await userEvent.keyboard("4155552671");
      unmount();
      await arrive();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onProblemChange).not.toHaveBeenCalled();
    });

    test.each(["415-555-2671 x12", "020 7946 0958"])(
      "keeps the value %j, which it cannot read, until the person edits it",
      async (value) => {
        const onValueChange = vi.fn();
        const { host, input } = mount({ name: "phone", defaultValue: value, onValueChange });
        await isRead(input);
        expect(sent(host)).toEqual([["phone", value]]);
        await userEvent.click(input);
        await userEvent.tab();
        expect(onValueChange).not.toHaveBeenCalled();
        expect(sent(host)).toEqual([["phone", value]]);
        await userEvent.fill(input, "call me");
        expect(onValueChange.mock.calls.map(([next]) => next)).toEqual([""]);
        expect(sent(host)).toEqual([["phone", ""]]);
      },
    );

    test("reports a number that was put in the field without an input event on leaving", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ defaultCountry: "US", onValueChange });
      await enter(input);
      input.value = "4155552671";
      await userEvent.tab();
      expect(onValueChange.mock.calls.map(([value, details]) => [value, details.reason])).toEqual([
        ["+14155552671", "input-commit"],
      ]);
    });

    test("submits its number with a form elsewhere on the page", async () => {
      const other = document.body.appendChild(document.createElement("form"));
      other.id = "elsewhere";
      mount(
        { name: "phone", form: "elsewhere", defaultCountry: "US", defaultValue: "+14155552671" },
        "div",
      );
      expect(sent(other)).toEqual([["phone", "+14155552671"]]);
    });

    test("a form reset goes back to the first country without a number", async () => {
      const { host, input, button } = mount({ defaultCountry: "US" });
      await enter(input);
      await userEvent.keyboard("+44 20");
      expect(button.textContent).toBe("+44");
      host.reset();
      await expect.poll(() => button.textContent).toBe("+1");
    });

    test("a read-only field keeps its country", () => {
      expect(mount({ defaultCountry: "US", readonly: true }).button.disabled).toBe(true);
    });

    test("takes the country from a number with another prefix on leaving", async () => {
      const onCountryChange = vi.fn();
      const { input, button } = mount({ defaultCountry: "US", onCountryChange });
      await enter(input);
      await userEvent.keyboard("011 44 20 7946 0958");
      await userEvent.tab();
      expect(input.value).toBe("+44 20 7946 0958");
      expect(button.textContent).toBe("+44");
      expect(onCountryChange.mock.calls.map(([country]) => country)).toEqual(["GB"]);
    });

    test("types two digits that the library cannot take", async () => {
      const { input, error } = mount({ defaultCountry: "WS" });
      await enter(input);
      await userEvent.keyboard("02");
      expect(input.value).toBe("02");
      await userEvent.tab();
      expect(error()).toBe("This number is too short for Samoa.");
    });

    test("says so when the library does not load, and tries again", async () => {
      let isDown = true;
      const { input, error } = mount({
        defaultCountry: "US",
        numbers: async () => {
          if (isDown) throw new Error("offline");
          return phoneNumbers();
        },
      });
      await userEvent.click(input);
      await userEvent.keyboard("4155552671");
      await userEvent.tab();
      expect(error()).toBe("This number has not been checked yet. Try again in a moment.");
      isDown = false;
      await userEvent.click(input);
      await isRead(input);
      await expect.poll(error).toBe(undefined);
      expect(input.checkValidity()).toBe(true);
    });
  });

  describe.runIf(scripted)("PhoneField countries", () => {
    test("loads nothing before the field is used", async () => {
      const numbers = vi.fn(phoneNumbers);
      const { input, button } = mount({ defaultCountry: "US", numbers });
      expect(button.ariaLabel).toBe("Country: United States, US");
      expect(button.textContent).toBe("US");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(numbers).not.toHaveBeenCalled();
      await userEvent.click(input);
      await expect.poll(() => button.textContent).toBe("+1");
      await pressCountry();
      await expect.poll(list).not.toBe(null);
      expect(numbers).toHaveBeenCalledTimes(1);
    });

    test("a press while the library loads opens the list afterwards", async () => {
      const slow = Promise.withResolvers<PhoneNumbers>();
      const { button } = mount({ defaultCountry: "US", numbers: () => slow.promise });
      await pressCountry();
      expect(button.ariaExpanded).toBe("true");
      expect(list()).toBe(null);
      slow.resolve(await phoneNumbers());
      await expect.poll(list).not.toBe(null);
      await expect.poll(() => document.activeElement?.ariaLabel).toBe("Search countries");
    });

    test.each([
      ["us", "+1"],
      ["uk", "+44"],
      ["ger", "+49"],
    ])("Enter after %j picks the country people mean", async (query, code) => {
      const { button } = await open();
      await userEvent.keyboard(query);
      await expect.poll(options).not.toContain("France+33");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => button.textContent).toBe(code);
    });

    test.each([
      ["united k", "United Kingdom+44"],
      ["+44", "United Kingdom+44"],
      ["UK", "United Kingdom+44"],
    ])("finds a country by %j", async (query, found) => {
      await open();
      expect(options().length).toBeGreaterThan(200);
      await userEvent.keyboard(query);
      await expect.poll(options).toContain(found);
      expect(options().length).toBeLessThan(10);
      await userEvent.keyboard("nowhere");
      await expect.poll(options).toEqual([]);
      expect(document.body.textContent).toContain("No countries found");
    });

    test("a picked country keeps the digits and takes focus to the number", async () => {
      const onValueChange = vi.fn();
      const onCountryChange = vi.fn();
      const { input, button } = await open({
        defaultCountry: "US",
        countries: ["US", "GB", "DE"],
        onValueChange,
        onCountryChange,
      });
      expect(options()).toEqual(["Germany+49", "United Kingdom+44", "United States+1"]);
      await userEvent.keyboard("{Escape}");
      await expect.poll(list).toBe(null);
      expect(document.activeElement).toBe(button);
      await userEvent.click(input);
      await userEvent.keyboard("02079460958");
      await pressCountry();
      await expect.poll(list).not.toBe(null);
      await userEvent.keyboard("kingdom");
      await expect.poll(options).toEqual(["United Kingdom+44"]);
      await userEvent.keyboard("{Enter}");
      await expect.poll(list).toBe(null);
      expect(onCountryChange.mock.calls.map(([country]) => country)).toEqual(["GB"]);
      expect(onValueChange.mock.lastCall![0]).toBe("+442079460958");
      expect(input.value).toBe("020 7946 0958");
      expect(button.ariaLabel).toBe("Country: United Kingdom, +44");
      await expect.poll(() => document.activeElement).toBe(input);
    });

    test("does not change the country when the app refuses it", async () => {
      const { input, button } = await open({
        defaultValue: "+14155552671",
        onCountryChange: (_, details) => details.cancel(),
      });
      await userEvent.keyboard("kingdom{Enter}");
      await expect.poll(list).toBe(null);
      expect(button.textContent).toBe("+1");
      expect(input.value).toBe("(415) 555-2671");
    });

    test.each(["light", "dark"])("passes axe with the list open in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      await open({ countryLabel: "Country code", countries: ["US", "GB"] }, "main");
      expect(list()!.ariaLabel).toBe("Country code");
      await expectNoAxeViolations();
    });
  });
}
