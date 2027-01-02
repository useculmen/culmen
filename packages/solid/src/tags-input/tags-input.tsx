import { isComposingKey } from "@culmen/core/controls";
import { createSignal, flush, For, merge, omit, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { addTags, tagsInputMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tags-input";
import { changeFrom, createResetEffect } from "../change.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type TagsInputSpecProps = SpecProps<typeof spec>;

export type TagsInputSize = NonNullable<TagsInputSpecProps["size"]>;

export interface TagsInputProps
  extends
    TagsInputSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      | keyof TagsInputSpecProps
      | "value"
      | "defaultValue"
      | "children"
      | "max"
      | "name"
      | "type"
      | "onKeyDown"
      | "onInput"
      | "onPaste"
      | "onChange"
      | "onBlur"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  max?: number;
  name?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

export function TagsInput(props: TagsInputProps) {
  const { t } = useMessages(tagsInputMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "max",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "placeholder",
  );
  const [kept, setKept] = createSignal<readonly string[] | undefined>(undefined);
  const [status, setStatus] = createSignal("");
  const tags = () => merged.value ?? kept() ?? merged.defaultValue ?? [];
  let input!: HTMLInputElement;
  let group!: HTMLDivElement;
  let removed = false;
  onCleanup(() => {
    removed = true;
  });
  createResetEffect(
    () => input,
    () => {
      setKept(undefined);
      setStatus("");
    },
  );

  const change = (next: string[], reason: string, event: Event) => {
    if (merged.readonly) return false;
    const details = changeFrom(reason, event);
    merged.onValueChange?.(next, details);
    if (!details.canceled) setKept(next);
    return !details.canceled;
  };

  const add = (text: string, reason: string, event: Event) => {
    if (text.trim() === "") return;
    const { max } = merged;
    const { tags: next, added, repeated, left } = addTags(tags(), text, max);
    if (added.length > 0 && !change(next, reason, event)) return;
    input.value = left.join(", ");
    if (left.length > 0) setStatus(t("tagsInput.full", { count: max! }));
    else if (added.length > 0) setStatus(t("tagsInput.added", { tag: added.join(", ") }));
    else if (repeated.length > 0) setStatus(t("tagsInput.repeated", { tag: repeated.join(", ") }));
  };

  const buttons = () => [...group.querySelectorAll<HTMLButtonElement>("button")];

  const remove = (index: number, reason: string, event: Event) => {
    const tag = tags()[index];
    if (tag === undefined) return;
    if (!change(tags().toSpliced(index, 1), reason, event)) return;
    setStatus(t("tagsInput.removed", { tag }));
    flush();
    (document.activeElement === input ? input : (buttons()[index] ?? input)).focus();
  };

  const backKey = () => (getComputedStyle(group).direction === "rtl" ? "ArrowRight" : "ArrowLeft");

  const onKeyDown = (event: KeyboardEvent) => {
    if (isComposingKey(event)) return;
    if (event.key === "Enter") {
      if (input.value.trim() === "") return;
      event.preventDefault();
      add(input.value, "enter-key", event);
    } else if (event.key === "Backspace" && input.value === "" && !event.repeat) {
      remove(tags().length - 1, "remove-key", event);
    } else if (event.key === backKey() && input.selectionEnd === 0) {
      buttons().at(-1)?.focus();
    }
  };

  const onTagKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      remove(index, "remove-key", event);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const next = index + (event.key === backKey() ? -1 : 1);
      if (next >= 0) (buttons()[next] ?? input).focus();
    }
  };

  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <div
          ref={group}
          class="culmen-combobox culmen-tags-input"
          data-size={merged.size}
          data-multiple=""
          onClick={(event) => {
            if (event.target === event.currentTarget) input.focus();
          }}
        >
          <Show when={merged.name}>{(name) => <input type="hidden" name={name()} disabled />}</Show>
          <For each={tags()}>
            {(tag, index) => (
              <span class="culmen-combobox__chip">
                <span class="culmen-combobox__chip-label">{tag}</span>
                <button
                  class="culmen-combobox__chip-remove"
                  type="button"
                  tabindex="-1"
                  aria-label={t("tagsInput.remove", { tag })}
                  disabled={merged.disabled || Boolean(merged.readonly)}
                  onKeyDown={(event) => onTagKeyDown(event, index())}
                  onClick={(event) => remove(index(), "remove-press", event)}
                />
                <Show when={merged.name}>
                  {(name) => (
                    <input
                      type="hidden"
                      name={name()}
                      form={merged.form}
                      value={tag}
                      disabled={merged.disabled}
                    />
                  )}
                </Show>
              </span>
            )}
          </For>
          <input
            autocomplete="off"
            enterkeyhint="enter"
            {...rest}
            {...control}
            ref={input}
            class="culmen-combobox__input"
            type="text"
            placeholder={tags().length === 0 ? merged.placeholder : undefined}
            required={merged.required && tags().length === 0}
            aria-required={merged.required && tags().length > 0 ? "true" : undefined}
            onKeyDown={onKeyDown}
            onInput={(event) => {
              if (!event.isComposing && input.value.includes(","))
                add(input.value, "input-change", event);
            }}
            onPaste={(event) => {
              const text = event.clipboardData?.getData("text/plain") ?? "";
              if (!/[,\n\t]/.test(text)) return;
              event.preventDefault();
              input.setRangeText(text.replaceAll(/[\n\t]/g, ","));
              add(input.value, "input-change", event);
            }}
            onChange={(event) => {
              if (!event.isTrusted) add(input.value, "input-change", event);
            }}
            onBlur={(event) => {
              if (!removed && document.activeElement !== input)
                add(input.value, "focus-out", event);
            }}
          />
          <span class="culmen-tags-input__status" role="status" ref={speaker}>
            {status()}
          </span>
        </div>
      )}
    </Field>
  );
}
