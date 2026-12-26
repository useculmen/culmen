"use client";

import { textAreaMessages } from "@culmen/core";
import { setRefusal } from "@culmen/core/controls";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { textKeptByHydration } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import { speakQuietly } from "../speak.ts";
import { useTextChange } from "../text-change.ts";
import type { TextAreaProps } from "./types.ts";

const announceDelay = 1000;

const submitForm = (form: HTMLFormElement | null) => {
  const button = [...(form?.elements ?? [])].find(
    (element): element is HTMLButtonElement | HTMLInputElement =>
      element.matches("button, input") && (element as HTMLButtonElement).type === "submit",
  );
  if (button) button.click();
  else form?.requestSubmit();
};

export function TextArea({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  grow = false,
  characterLimit,
  submitShortcut,
  label,
  description,
  error,
  className,
  value,
  defaultValue,
  onValueChange,
  onInput,
  onKeyDown,
  ref,
  ...rest
}: TextAreaProps) {
  const { t } = useMessages(textAreaMessages);
  const area = useRef<HTMLTextAreaElement>(null);
  const text = useTextChange({ value, defaultValue, onValueChange, onInput, ref, own: area });
  const [typed, setTyped] = useState<string>();
  const [announced, setAnnounced] = useState("");
  const shown = value ?? typed ?? defaultValue ?? "";
  const left =
    characterLimit === undefined || !Number.isFinite(characterLimit)
      ? undefined
      : characterLimit - shown.replaceAll(/\r\n?/g, "\n").length;
  const isOver = left !== undefined && left < 0;
  const count =
    left === undefined
      ? ""
      : isOver
        ? t("textArea.over", { count: -left })
        : t("textArea.left", { count: left });
  const isNear = left !== undefined && left <= characterLimit! / 5;
  const news = isNear && typed !== undefined ? count : "";
  const problem = isOver ? count : "";
  const isLimited = left !== undefined;

  const follow = () => {
    const now = area.current!.value;
    setTyped((before) => (before === undefined && now === (defaultValue ?? "") ? undefined : now));
  };
  useLayoutEffect(follow, [value, defaultValue]);
  useFormReset(area, () => {
    if (value !== undefined) area.current!.value = value;
    follow();
  });
  useEffect(() => {
    const control = area.current!;
    if (!isLimited) return;
    setRefusal(control, problem);
    return () => setRefusal(control, "");
  }, [isLimited, problem]);
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(news), announceDelay);
    return () => clearTimeout(timer);
  }, [news]);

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
        <>
          <textarea
            {...rest}
            {...control}
            {...(value === undefined
              ? { defaultValue: textKeptByHydration(defaultValue ?? "") }
              : { value })}
            ref={text.ref}
            aria-describedby={
              classes(
                left === undefined ? undefined : `${control.id}-count`,
                control["aria-describedby"],
              ) || undefined
            }
            data-grow={grow ? "" : undefined}
            className="culmen-text-area"
            data-size={size}
            onInput={(event) => {
              text.onInput(event);
              setTyped(event.currentTarget.value);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (submitShortcut === undefined || event.defaultPrevented) return;
              if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
              if (event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (!event.repeat) submitForm(event.currentTarget.form);
            }}
          />
          {left !== undefined && (
            <>
              <p
                className="culmen-text-area__count"
                id={`${control.id}-count`}
                data-over={isOver ? "" : undefined}
              >
                {count}
              </p>
              <p className="culmen-text-area__status" role="status" ref={speakQuietly}>
                {announced}
              </p>
            </>
          )}
        </>
      )}
    </Field>
  );
}
