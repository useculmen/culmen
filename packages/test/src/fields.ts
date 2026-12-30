import { page, userEvent } from "vitest/browser";
import { describe, findRole, optionsOf, screenText, textOf } from "./find.ts";
import { reach, writeOver } from "./hands.ts";
import type { Retry } from "./retry.ts";

export type FieldValue = string | number | boolean | readonly string[] | File | readonly File[];

interface Doing {
  retry: Retry;
  press: (find: () => HTMLElement) => Promise<HTMLElement>;
}

const isOn = (element: Element) => {
  if (element instanceof HTMLInputElement && element.matches('[type="checkbox"], [type="radio"]'))
    return element.checked;
  const state = ["aria-checked", "aria-pressed", "aria-selected"].find((name) =>
    element.hasAttribute(name),
  );
  return state === undefined ? undefined : element.getAttribute(state) === "true";
};

export const valueOf = (element: Element): string => {
  const on = isOn(element);
  if (on !== undefined) return on ? "on" : "off";
  if (element instanceof HTMLSelectElement) return element.selectedOptions[0]?.text ?? "";
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)
    return element.value;
  const chosen = element.querySelector(':checked, [role="radio"][aria-checked="true"]');
  if (element.matches('[role="radiogroup"]'))
    return chosen ? textOf((chosen as HTMLInputElement).labels?.[0] ?? chosen) : "";
  return textOf(element);
};

const filesIn = (value: FieldValue) =>
  (Array.isArray(value) ? value : [value]).filter((item): item is File => item instanceof File);

const fileRoots =
  ".culmen-file-upload, .culmen-prompt-input, .culmen-prompt-editor, .culmen-image-cropper";

const giveFiles = async (field: HTMLElement, files: File[]) => {
  const input = field.matches('[type="file"]')
    ? field
    : field.matches("button") &&
      field.closest(fileRoots)?.querySelector<HTMLElement>('input[type="file"]');
  if (!input) throw new Error(`${describe(field)} takes no file.`);
  await userEvent.upload(page.elementLocator(input), files);
};

const setSlider = async (slider: HTMLElement, value: number, retry: Retry) => {
  await retry(() => reach(slider));
  const read = () =>
    Number(slider.getAttribute("aria-valuenow") ?? (slider as HTMLInputElement).value);
  const isUp = read() < value;
  for (let before = Number.NaN; read() !== before && (isUp ? read() < value : read() > value);) {
    before = read();
    await userEvent.keyboard(isUp ? "{ArrowRight}" : "{ArrowLeft}");
  }
  if (read() !== value) throw new Error(`${describe(slider)} stops at ${read()}, not ${value}.`);
};

const isOpen = (field: HTMLElement) => field.ariaExpanded === "true";

const chooseOne = async (field: HTMLElement, value: string, { retry, press }: Doing) => {
  if (field.matches("input")) {
    await retry(() => reach(field));
    await writeOver(value);
  } else if (!isOpen(field)) await press(() => field);
  await press(() => findRole(optionsOf(field), "option", value));
  await retry(() => {
    const now = valueOf(field);
    if (!now.includes(value)) throw new Error(`${describe(field)} did not take "${value}".`);
  });
};

const chooseSeveral = async (
  field: HTMLElement,
  values: readonly string[],
  { retry, press }: Doing,
) => {
  const open = async () => {
    if (isOpen(field)) return;
    if (field.matches("input")) {
      await retry(() => reach(field));
      await userEvent.keyboard("{ArrowDown}");
    } else await press(() => field);
  };
  const plan = () => {
    const list = optionsOf(field);
    const wanted = values.map((value) => findRole(list, "option", value));
    const options = page.elementLocator(list).getByRole("option").elements() as HTMLElement[];
    return options.find((option) => (isOn(option) ?? false) !== wanted.includes(option));
  };
  await open();
  const { length } = await retry(() =>
    page.elementLocator(optionsOf(field)).getByRole("option").elements(),
  );
  for (let pressed = 0; pressed <= length; pressed += 1) {
    await open();
    const next = await retry(plan);
    if (!next) break;
    if (pressed === length)
      throw new Error(`${describe(field)} did not take ${values.join(", ")}.`);
    const before = isOn(next);
    await press(() => next);
    await retry(() => {
      if (next.isConnected && isOn(next) === before)
        throw new Error(`${describe(next)} did not change.`);
    });
  }
  if (isOpen(field)) await userEvent.keyboard("{Escape}");
};

const chooseInGroup = async (
  group: HTMLElement,
  values: readonly string[],
  { retry, press }: Doing,
) => {
  const within = page.elementLocator(group);
  const role = ["radio", "checkbox", "option", "button"].find(
    (name) => within.getByRole(name).length > 0,
  );
  if (!role) throw new Error(`${describe(group)} takes no value. It holds:\n${screenText(group)}`);
  const wanted = values.map((value) => findRole(group, role, value));
  const options = within.getByRole(role).elements() as HTMLElement[];
  const isLeft = (option: HTMLElement) =>
    isOn(option) !== undefined && !(role === "radio" && !wanted.includes(option));
  for (const option of options.filter(isLeft)) {
    const want = wanted.includes(option);
    if (isOn(option) === want) continue;
    await press(() => option);
    await retry(() => {
      if (option.isConnected && isOn(option) !== want)
        throw new Error(`${describe(option)} did not turn ${want ? "on" : "off"}.`);
    });
  }
};

const turn = async (field: HTMLElement, want: boolean, { retry, press }: Doing) => {
  const on = isOn(field);
  if (on === undefined) throw new Error(`${describe(field)} cannot be turned on or off.`);
  if (on === want) return;
  await press(() => field);
  await retry(() => {
    if (field.isConnected && isOn(field) !== want)
      throw new Error(`${describe(field)} did not turn ${want ? "on" : "off"}.`);
  });
};

const lettersOf = (text: string) => text.toLowerCase().replaceAll(/[^\p{L}\p{N}]/gu, "");

const holdsText = (now: string, value: string) => {
  const [held, given] = [now.trim(), value.trim()];
  if (held === given) return true;
  return !given.startsWith(held) && lettersOf(held) === lettersOf(given);
};

const decimalSign = () =>
  new Intl.NumberFormat(document.documentElement.lang || undefined)
    .formatToParts(0.5)
    .find(({ type }) => type === "decimal")?.value;

const digits = (part: string) => part.replaceAll(/\D/g, "");

const numberIn = (text: string) => {
  const [number = ""] = /\d(?:.*\d)?/.exec(text) ?? [];
  const signs = number.replaceAll(/\d/g, "");
  const last = signs.at(-1) ?? "";
  const at = number.lastIndexOf(last);
  const isDecimal =
    /[.,]/.test(last) &&
    signs.indexOf(last) === signs.length - 1 &&
    (signs.length > 1 || number.length - at !== 4 || last === decimalSign());
  const size = isDecimal
    ? `${digits(number.slice(0, at))}.${digits(number.slice(at))}`
    : digits(number);
  if (size === "") return Number.NaN;
  return /[-−(]/.test(text.slice(0, text.indexOf(number))) ? -Number(size) : Number(size);
};

const checkText = (field: HTMLElement, value: string | number) => {
  const now = valueOf(field);
  const isTaken = typeof value === "number" ? numberIn(now) === value : holdsText(now, value);
  if (!isTaken) throw new Error(`${describe(field)} holds "${now}", not "${value}".`);
};

const writeText = async (field: HTMLElement, value: string | number, { retry }: Doing) => {
  if ((field as HTMLInputElement).readOnly) throw new Error(`${describe(field)} is read-only.`);
  await retry(() => reach(field));
  if (field.matches('[type="date"], [type="time"], [type="datetime-local"]'))
    await userEvent.fill(field, String(value));
  else await writeOver(String(value));
  if (typeof value === "number") await userEvent.keyboard("{Tab}");
  await retry(() => {
    if (field.isConnected) checkText(field, value);
  });
};

export const enterValue = async (
  field: HTMLElement,
  value: FieldValue,
  doing: Doing,
): Promise<void> => {
  const files = filesIn(value);
  if (files.length > 0) return giveFiles(field, files);
  if (typeof value === "boolean") return turn(field, value, doing);
  if (isOn(field) !== undefined)
    throw new Error(`${describe(field)} takes true or false, not ${JSON.stringify(value)}.`);
  const values = Array.isArray(value) ? (value as readonly string[]) : [String(value)];
  if (field.matches('[role="slider"], [type="range"]'))
    return setSlider(field, Number(value), doing.retry);
  if (field.matches('[role="combobox"]'))
    return Array.isArray(value)
      ? chooseSeveral(field, values, doing)
      : chooseOne(field, values[0]!, doing);
  if (field instanceof HTMLSelectElement) {
    await doing.retry(() => reach(field));
    return userEvent.selectOptions(field, [...values]);
  }
  if (!field.matches("input, textarea, [contenteditable]"))
    return chooseInGroup(field, values, doing);
  if (!Array.isArray(value)) return writeText(field, value as string | number, doing);
  for (const one of values) {
    await writeText(field, one, doing);
    await userEvent.keyboard("{Enter}");
  }
};
