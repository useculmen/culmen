"use client";

import { addTags, tagsInputMessages } from "@culmen/core";
import { changeFrom, isComposingKey } from "@culmen/core/controls";
import {
  memo,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { flushSync } from "react-dom";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { speakQuietly } from "../speak.ts";
import type { TagsInputProps } from "./types.ts";

const none: readonly string[] = [];

interface TagProps {
  tag: string;
  removeLabel: string;
  isFixed: boolean;
  isDisabled: boolean;
  name: string | undefined;
  form: string | undefined;
}

const Tag = memo(function Tag({ tag, removeLabel, isFixed, isDisabled, name, form }: TagProps) {
  return (
    <span className="culmen-combobox__chip">
      <span className="culmen-combobox__chip-label">{tag}</span>
      <button
        className="culmen-combobox__chip-remove"
        type="button"
        tabIndex={-1}
        aria-label={removeLabel}
        disabled={isFixed}
      />
      {name && <input type="hidden" name={name} form={form} value={tag} disabled={isDisabled} />}
    </span>
  );
});

export function TagsInput({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  readOnly = false,
  autoComplete = "off",
  label,
  description,
  error,
  className,
  placeholder,
  max,
  name,
  form,
  value,
  defaultValue,
  onValueChange,
  ref,
  ...rest
}: TagsInputProps) {
  const { t } = useMessages(tagsInputMessages);
  const [kept, setKept] = useState<readonly string[]>();
  const [status, setStatus] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(input, ref), [ref]);
  const tags = value ?? kept ?? defaultValue ?? none;
  useFormReset(input, () => {
    setKept(undefined);
    setStatus("");
  });

  const change = (next: string[], reason: string, event: Event) => {
    if (readOnly) return false;
    const details = changeFrom(reason, event);
    onValueChange?.(next, details);
    if (value === undefined && !details.canceled) setKept(next);
    return !details.canceled;
  };

  const add = (reason: string, event: Event) => {
    const field = input.current;
    if (!field || field.value.trim() === "") return;
    const { tags: next, added, repeated, left } = addTags(tags, field.value, max);
    if (added.length > 0 && !change(next, reason, event)) return;
    field.value = left.join(", ");
    if (left.length > 0) setStatus(t("tagsInput.full", { count: max! }));
    else if (added.length > 0) setStatus(t("tagsInput.added", { tag: added.join(", ") }));
    else if (repeated.length > 0) setStatus(t("tagsInput.repeated", { tag: repeated.join(", ") }));
  };

  const addWritten = useEffectEvent((event: Event) => {
    if (!event.isTrusted) flushSync(() => add("input-change", event));
  });
  useEffect(() => {
    const field = input.current!;
    const follow = (event: Event) => addWritten(event);
    field.addEventListener("change", follow);
    return () => field.removeEventListener("change", follow);
  }, []);

  const buttons = () => [...group.current!.querySelectorAll<HTMLButtonElement>("button")];

  const remove = (index: number, reason: string, event: Event) => {
    const tag = tags[index];
    if (tag === undefined) return;
    const isRemoved = flushSync(() => {
      if (!change(tags.toSpliced(index, 1), reason, event)) return false;
      setStatus(t("tagsInput.removed", { tag }));
      return true;
    });
    const field = input.current;
    if (!isRemoved || !field) return;
    (document.activeElement === field ? field : (buttons()[index] ?? field)).focus();
  };

  const backKey = () =>
    getComputedStyle(group.current!).direction === "rtl" ? "ArrowRight" : "ArrowLeft";

  const onTextKeyDown = (event: KeyboardEvent, field: HTMLInputElement) => {
    if (isComposingKey(event.nativeEvent)) return;
    if (event.key === "Enter") {
      if (field.value.trim() === "") return;
      event.preventDefault();
      add("enter-key", event.nativeEvent);
    } else if (event.key === "Backspace" && field.value === "" && !event.repeat) {
      remove(tags.length - 1, "remove-key", event.nativeEvent);
    } else if (event.key === backKey() && field.selectionEnd === 0) {
      buttons().at(-1)?.focus();
    }
  };

  const onTagKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      remove(index, "remove-key", event.nativeEvent);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const next = index + (event.key === backKey() ? -1 : 1);
      if (next >= 0) (buttons()[next] ?? input.current!).focus();
    }
  };

  const onPaste = (event: ClipboardEvent) => {
    const text = event.clipboardData.getData("text/plain");
    if (!/[,\n\t]/.test(text)) return;
    event.preventDefault();
    input.current!.setRangeText(text.replaceAll(/[\n\t]/g, ","));
    add("input-change", event.nativeEvent);
  };

  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <div
          ref={group}
          className="culmen-combobox culmen-tags-input"
          data-size={size}
          data-multiple=""
          onClick={(event) => {
            if (event.target === event.currentTarget) input.current!.focus();
            const index = buttons().indexOf(event.target as HTMLButtonElement);
            if (index >= 0) remove(index, "remove-press", event.nativeEvent);
          }}
          onKeyDown={(event) => {
            const index = buttons().indexOf(event.target as HTMLButtonElement);
            if (index >= 0) onTagKeyDown(event, index);
          }}
        >
          {name && <input type="hidden" name={name} disabled />}
          {tags.map((tag, index) => (
            <Tag
              key={tags.indexOf(tag) === index ? tag : `${index},${tag}`}
              tag={tag}
              removeLabel={t("tagsInput.remove", { tag })}
              isFixed={disabled || readOnly}
              isDisabled={disabled}
              name={name}
              form={form}
            />
          ))}
          <input
            enterKeyHint="enter"
            {...rest}
            {...control}
            ref={attach}
            className="culmen-combobox__input"
            type="text"
            autoComplete={autoComplete}
            form={form}
            readOnly={readOnly}
            placeholder={tags.length === 0 ? placeholder : undefined}
            required={required && tags.length === 0}
            aria-required={required && tags.length > 0 ? "true" : undefined}
            onKeyDown={(event) => onTextKeyDown(event, event.currentTarget)}
            onInput={(event) => {
              if (!event.nativeEvent.isComposing && event.currentTarget.value.includes(","))
                add("input-change", event.nativeEvent);
            }}
            onPaste={onPaste}
            onBlur={(event) => {
              if (document.activeElement !== event.currentTarget)
                add("focus-out", event.nativeEvent);
            }}
          />
          <span className="culmen-tags-input__status" role="status" ref={speakQuietly}>
            {status}
          </span>
        </div>
      )}
    </Field>
  );
}
