"use client";

import { attributeChange, colorPickerMessages, type ChangeDetails } from "@culmen/core";
import { changeFrom, toHexColor } from "@culmen/core/controls";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { flushSync } from "react-dom";
import { Field } from "../field/field.tsx";
import type { FieldControlProps } from "../field/types.ts";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useKept } from "../use-kept.ts";
import type { ColorPanel } from "./color-panel.tsx";
import { loadPanel } from "./load-panel.ts";
import type { ColorPickerProps } from "./types.ts";

const none: readonly string[] = [];

interface ColorControlProps extends Omit<
  ColorPickerProps,
  "label" | "description" | "error" | "required" | "invalid" | "className"
> {
  control: FieldControlProps;
}

function ColorControl({
  control,
  size,
  readOnly = false,
  autoComplete = "off",
  spellCheck = false,
  alpha = false,
  presets = none,
  value,
  defaultValue,
  onValueChange,
  ref,
  ...rest
}: ColorControlProps) {
  const { t } = useMessages(colorPickerMessages);
  const [kept, setKept] = useState<string>();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<{ Panel: typeof ColorPanel; anchor: HTMLElement }>();
  const input = useRef<HTMLInputElement>(null);
  const attach = useMemo(() => mergeRefs(input, ref), [ref]);
  const isLoading = useRef(false);
  const isRead = useRef(false);
  const offered = useKept(presets);
  const initial = value ?? defaultValue ?? "";
  const current = value ?? kept ?? initial;
  const shown = useRef(current);
  const isFixed = control.disabled || readOnly;

  useLayoutEffect(() => {
    if (shown.current === current) return;
    shown.current = current;
    input.current!.value = current;
  }, [current]);
  useFormReset(input, () => {
    setKept(undefined);
    input.current!.value = initial;
  });

  const load = (anchor: HTMLElement) => {
    if (isLoading.current) return;
    isLoading.current = true;
    loadPanel().then(
      ({ ColorPanel: Panel }) => setLoaded({ Panel, anchor }),
      () => {
        isLoading.current = false;
        setOpen(false);
      },
    );
  };

  const change = (next: string, details: ChangeDetails) => {
    onValueChange?.(next, details);
    if (value === undefined && !details.canceled) setKept(next);
  };

  const read = useEffectEvent((field: HTMLInputElement, event: Event) => {
    if (field.value === shown.current) return;
    const draw = input.current ? flushSync : (act: () => void) => act();
    const text = field.value.trim();
    const next = text === "" ? "" : toHexColor(text, { alpha });
    if (next !== undefined && next !== current)
      draw(() => change(next, changeFrom("input-commit", event)));
    field.value = shown.current;
  });
  useEffect(() => {
    const field = input.current!;
    const follow = (event: Event) => read(field, event);
    const followEnter = (event: KeyboardEvent) => {
      if (event.key === "Enter" && !event.isComposing) follow(event);
    };
    field.addEventListener("change", follow);
    field.addEventListener("blur", follow);
    field.addEventListener("keydown", followEnter);
    if (isRead.current) field.value = shown.current;
    isRead.current = true;
    return () => {
      field.removeEventListener("change", follow);
      field.removeEventListener("blur", follow);
      field.removeEventListener("keydown", followEnter);
    };
  }, []);

  return (
    <div
      className="culmen-color-picker"
      data-size={size}
      style={{ "--culmen-color-picker-value": current || undefined } as CSSProperties}
    >
      <button
        className="culmen-color-picker__trigger"
        type="button"
        aria-label={t("colorPicker.open")}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-empty={current === "" ? "" : undefined}
        disabled={isFixed}
        onPointerEnter={(event) => load(event.currentTarget)}
        onFocus={(event) => load(event.currentTarget)}
        onClick={(event) => {
          load(event.currentTarget);
          setOpen(!open);
        }}
      />
      <input
        {...rest}
        {...control}
        ref={attach}
        className="culmen-color-picker__input"
        type="text"
        autoComplete={autoComplete}
        spellCheck={spellCheck}
        readOnly={readOnly}
        defaultValue={initial}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          const field = event.currentTarget;
          if (event.key !== "Escape" || field.value === current) return;
          event.preventDefault();
          event.stopPropagation();
          field.value = current;
        }}
      />
      {loaded && (
        <loaded.Panel
          anchor={loaded.anchor}
          open={open && !isFixed}
          onOpenChange={setOpen}
          value={current}
          alpha={alpha}
          presets={offered}
          onValueChange={(next, details) => change(next, attributeChange(details))}
        />
      )}
    </div>
  );
}

export function ColorPicker({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  ...rest
}: ColorPickerProps) {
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
      {(control) => <ColorControl {...rest} control={control} size={size} />}
    </Field>
  );
}
