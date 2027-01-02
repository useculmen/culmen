import { isComposingKey } from "./composing.ts";
import type { ChangeDetails } from "./change.ts";
import { changeFrom, createTextRestore } from "./controls.ts";
import { canFormatTyped, isWritingText, writeTyped } from "./typed-text.ts";

export type TextGroups = number | readonly number[];

export const ungroupText = (text: string) => text.replace(/\s+/gu, "");

export const groupText = (text: string, groups: TextGroups): string => {
  const sizes = [groups].flat().map(Math.floor);
  const signs = Array.from(ungroupText(text));
  if (sizes.length === 0 || !sizes.every((size) => size > 0)) return signs.join("");
  const parts: string[] = [];
  let start = 0;
  while (start < signs.length) {
    const size = sizes[Math.min(parts.length, sizes.length - 1)]!;
    parts.push(signs.slice(start, start + size).join(""));
    start += size;
  }
  return parts.join(" ");
};

const limitOf = (length: unknown) => {
  const most = Number.parseInt(String(length), 10);
  return most >= 0 && most <= 10_000 ? most : -1;
};

const positionAfter = (text: string, count: number) => {
  let left = count;
  let position = 0;
  while (left > 0 && position < text.length) {
    if (text[position] !== " ") left -= 1;
    position += 1;
  }
  return position;
};

const cutTyped = (input: HTMLInputElement, excess: number) => {
  const { value, selectionStart } = input;
  const caret = selectionStart ?? value.length;
  const before = Array.from(value.slice(0, caret));
  for (let left = excess; left > 0 && before.length > 0;) if (before.pop() !== " ") left -= 1;
  const start = before.join("");
  const next = start + value.slice(caret);
  if (caret === value.length) writeTyped(input, next);
  else {
    input.value = next;
    if (selectionStart !== null) input.setSelectionRange(start.length, start.length);
  }
};

const showGrouped = (input: HTMLInputElement, value: string, groups: TextGroups) => {
  const text = groupText(value, groups);
  if (input.value === text) return;
  const { selectionStart, selectionEnd, value: was } = input;
  input.value = text;
  if (selectionStart === null || !input.matches(":focus")) return;
  const move = (position: number | null) =>
    position === was.length
      ? text.length
      : positionAfter(text, ungroupText(was.slice(0, position ?? 0)).length);
  input.setSelectionRange(move(selectionStart), move(selectionEnd));
};

export interface GroupedText {
  groups: TextGroups;
  value: string | undefined;
  defaultValue: string | undefined;
  maxLength: unknown;
  onValueChange: ((value: string, details: ChangeDetails) => void) | undefined;
}

export function watchTextGroups(input: HTMLInputElement, first: GroupedText, initial: string) {
  const root = input.getRootNode();
  const before = createTextRestore();
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  let given = first;
  let kept: string | undefined;

  const held = () => ungroupText(given.value ?? kept ?? given.defaultValue ?? "");
  const isHeld = () => ungroupText(input.value) === held();
  const tidy = () => showGrouped(input, held(), given.groups);
  const restore = () => {
    const last = before.last();
    if (last !== undefined && ungroupText(last) === held()) before.restore(input, last);
    else tidy();
  };
  const limit = () => {
    const most = limitOf(given.maxLength);
    if (most >= 0) input.maxLength = groupText("0".repeat(most), given.groups).length;
  };

  const read = (event: Event) => {
    const most = limitOf(given.maxLength);
    const excess =
      most < 0
        ? 0
        : Array.from(ungroupText(input.value)).length - Math.max(most, Array.from(held()).length);
    if (excess > 0) {
      if ((event as Partial<InputEvent>).isComposing) return;
      cutTyped(input, excess);
    }
    const value = ungroupText(input.value);
    if (value !== held()) {
      const details = changeFrom("input-change", event);
      given.onValueChange?.(value, details);
      if (details.canceled) {
        restore();
        return;
      }
      kept = value;
      queueMicrotask(() => {
        if (!listeners.signal.aborted && !isHeld()) restore();
      });
    }
    if (canFormatTyped(input, event)) writeTyped(input, groupText(input.value, given.groups));
  };

  const listen = <E extends Event>(type: string, follow: (event: E) => void) =>
    input.addEventListener(
      type,
      (event) => {
        if (isWritingText()) event.stopImmediatePropagation();
        else follow(event as E);
      },
      options,
    );

  listen("beforeinput", () => before.remember(input));
  listen("input", read);
  listen("compositionend", read);
  listen<KeyboardEvent>("keydown", (event) => {
    if (event.key === "Enter" && !isComposingKey(event)) tidy();
  });
  listen("blur", () => {
    if (document.activeElement !== input) tidy();
  });
  root.addEventListener(
    "formdata",
    (event) => {
      const { formData } = event as FormDataEvent;
      const { form, name, value } = input;
      if (event.target !== form || !formData.getAll(name).includes(value)) return;
      const values = formData.getAll(name).map((other) => (other === value ? held() : other));
      formData.set(name, values[0]!);
      for (const other of values.slice(1)) formData.append(name, other);
    },
    options,
  );
  root.addEventListener(
    "reset",
    (event) => {
      if (event.target !== input.form) return;
      setTimeout(() => {
        if (event.defaultPrevented || listeners.signal.aborted) return;
        kept = undefined;
        tidy();
      });
    },
    options,
  );

  limit();
  if (input.value !== initial && !isHeld()) read(new Event("input"));
  else tidy();

  return {
    follow: (next: GroupedText) => {
      const isRegrouped = String(next.groups) !== String(given.groups);
      given = next;
      limit();
      if (!isHeld()) restore();
      else if (isRegrouped) tidy();
    },
    stop: () => listeners.abort(),
  };
}
