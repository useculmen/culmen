"use client";

import { inlineEditMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { editIcon } from "@culmen/icons";
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useNotice } from "../speak.ts";
import type { InlineEditProps } from "./types.ts";

interface PartProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  returnFocusRef: RefObject<boolean>;
}

interface TextButtonProps extends PartProps {
  disabled: boolean;
  onPress: (event: MouseEvent) => void;
}

function TextButton({
  id,
  label,
  placeholder,
  value,
  returnFocusRef,
  disabled,
  onPress,
}: TextButtonProps) {
  const { t } = useMessages(inlineEditMessages);
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (returnFocusRef.current) button.current!.focus();
    returnFocusRef.current = false;
  }, [returnFocusRef]);
  const hint = t("inlineEdit.edit", { label });
  return (
    <>
      <button
        ref={button}
        className="culmen-inline-edit__value"
        type="button"
        aria-describedby={`${id}-hint`}
        disabled={disabled}
        onClick={onPress}
      >
        <span className="culmen-inline-edit__text">{value || placeholder || hint}</span>
        <Icon icon={editIcon} size="sm" className="culmen-inline-edit__icon" decorative />
      </button>
      <span className="culmen-inline-edit__hint" id={`${id}-hint`} hidden>
        {hint}
      </span>
    </>
  );
}

function Problem({ id, text }: { id: string; text: string }) {
  return (
    <span className="culmen-inline-edit__error" id={id} role="status" ref={useNotice()}>
      {text}
    </span>
  );
}

interface TextInputProps extends PartProps {
  required: boolean;
  validate: ((value: string) => string | undefined) | undefined;
  onSave: (value: string, reason: string, event: Event) => void;
  onClose: (reason: string, event: Event) => void;
}

function TextInput({
  id,
  label,
  placeholder,
  value,
  returnFocusRef,
  required,
  validate,
  onSave,
  onClose,
}: TextInputProps) {
  const { t } = useMessages(inlineEditMessages);
  const [problem, setProblem] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const before = useRef<string>(undefined);
  const isTyped = useRef(false);
  const isBusy = useRef(false);
  const isStarted = useRef(false);

  const save = (reason: string, event: Event) => {
    if (!input.current) return;
    const text = input.current.value.trim();
    const isChanged = text !== value.trim() && text !== before.current?.trim();
    const wrong =
      required && text === ""
        ? t("inlineEdit.required", { label })
        : isChanged
          ? validate?.(text)
          : undefined;
    setProblem(wrong);
    if (wrong !== undefined) return;
    before.current = undefined;
    if (isChanged) onSave(text, reason, event);
    onClose(reason, event);
  };

  useLayoutEffect(() => {
    const field = input.current!;
    returnFocusRef.current = false;
    return () => {
      returnFocusRef.current = document.activeElement === field;
    };
  }, [returnFocusRef]);

  const start = useEffectEvent((field: HTMLInputElement) => {
    if (isStarted.current) return;
    isStarted.current = true;
    isTyped.current = isTyped.current || field.value !== value;
    field.focus();
    if (!isTyped.current) field.select();
  });
  const saveWritten = useEffectEvent((event: Event) => {
    if (!event.isTrusted) save("input-change", event);
  });
  useEffect(() => {
    const field = input.current!;
    const follow = (event: Event) => saveWritten(event);
    field.addEventListener("change", follow);
    start(field);
    return () => field.removeEventListener("change", follow);
  }, []);

  useEffect(() => {
    const field = input.current!;
    if (isTyped.current || field.value === value) return;
    field.value = value;
    field.select();
  }, [value]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    isBusy.current = true;
    if (event.key === "Enter") save("enter-key", event.nativeEvent);
    else onClose("escape-key", event.nativeEvent);
    isBusy.current = false;
  };

  const errorId = `${id}-error`;
  return (
    <>
      <input
        ref={input}
        className="culmen-inline-edit__input"
        type="text"
        defaultValue={value}
        placeholder={placeholder}
        aria-label={label}
        aria-required={required ? "true" : undefined}
        aria-invalid={problem === undefined ? undefined : "true"}
        aria-describedby={problem === undefined ? undefined : errorId}
        onKeyDown={onKeyDown}
        onInput={() => {
          isTyped.current = true;
          before.current = before.current ?? value;
        }}
        onBlur={(event) => {
          if (isBusy.current || document.activeElement === event.currentTarget) return;
          save("focus-out", event.nativeEvent);
        }}
      />
      {problem && <Problem id={errorId} text={problem} />}
    </>
  );
}

export function InlineEdit({
  disabled = false,
  required = false,
  placeholder = "",
  label,
  value,
  defaultValue,
  onValueChange,
  validate,
  editing,
  defaultEditing,
  onEditingChange,
  className,
  ...rest
}: InlineEditProps) {
  const id = useId();
  const [saved, setSaved] = useState<string>();
  const [open, setOpen] = useState<boolean>();
  const returnFocusRef = useRef(false);
  const current = value ?? saved ?? defaultValue ?? "";
  const isEditing = !disabled && (editing ?? open ?? defaultEditing ?? false);

  const setEditing = (next: boolean, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    onEditingChange?.(next, details);
    if (editing === undefined && !details.canceled) setOpen(next);
  };

  const save = (next: string, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    onValueChange?.(next, details);
    if (value === undefined && !details.canceled) setSaved(next);
  };

  const part: PartProps = { id, label, placeholder, value: current, returnFocusRef };
  return (
    <span
      {...rest}
      className={classes("culmen-inline-edit", className)}
      data-disabled={disabled ? "" : undefined}
      data-empty={current === "" ? "" : undefined}
    >
      {isEditing ? (
        <TextInput
          {...part}
          required={required}
          validate={validate}
          onSave={save}
          onClose={(reason, event) => setEditing(false, reason, event)}
        />
      ) : (
        <TextButton
          {...part}
          disabled={disabled}
          onPress={(event) => setEditing(true, "trigger-press", event.nativeEvent)}
        />
      )}
    </span>
  );
}
