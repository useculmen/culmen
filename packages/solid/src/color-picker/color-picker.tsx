import { createEffect, createSignal, flush, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  attributeChange,
  colorPickerMessages,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import { toHexColor } from "@culmen/core/controls";
import type spec from "@culmen/core/specs/color-picker";
import { changeFrom, createResetEffect } from "../change.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { ColorPanel } from "./color-panel.tsx";

type ColorPickerSpecProps = SpecProps<typeof spec>;

export type ColorPickerSize = NonNullable<ColorPickerSpecProps["size"]>;

export interface ColorPickerProps
  extends
    ColorPickerSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      | keyof ColorPickerSpecProps
      | "value"
      | "defaultValue"
      | "children"
      | "type"
      | "onKeyDown"
      | "onChange"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  alpha?: boolean;
  presets?: readonly string[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export function ColorPicker(props: ColorPickerProps) {
  const { t } = useMessages(colorPickerMessages);
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false, alpha: false } as const,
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
    "alpha",
    "presets",
    "value",
    "defaultValue",
    "onValueChange",
  );
  const [kept, setKept] = createSignal<string>();
  const [open, setOpen] = createSignal(false);
  const [loaded, setLoaded] = createSignal<{ Panel: typeof ColorPanel }>();
  const value = () => merged.value ?? kept() ?? merged.defaultValue ?? "";
  let trigger!: HTMLButtonElement;
  let input!: HTMLInputElement;
  let loading = false;

  createEffect(value, (now) => {
    if (input.value !== now) input.value = now;
  });
  createResetEffect(
    () => input,
    () => {
      setKept(undefined);
      input.value = merged.value ?? merged.defaultValue ?? "";
    },
  );

  const load = () => {
    if (loading) return;
    loading = true;
    import("./color-panel.tsx").then(
      ({ ColorPanel: Panel }) => setLoaded({ Panel }),
      () => {
        loading = false;
        setOpen(false);
      },
    );
  };

  const change = (next: string, details: ChangeDetails) => {
    merged.onValueChange?.(next, details);
    if (!details.canceled) setKept(next);
  };

  const read = (reason: string, event: Event) => {
    if (input.value === value()) return;
    const text = input.value.trim();
    const next = text === "" ? "" : toHexColor(text, { alpha: merged.alpha });
    if (next !== undefined && next !== value()) change(next, changeFrom(reason, event));
    flush();
    input.value = value();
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
          class="culmen-color-picker"
          data-size={merged.size}
          style={{ "--culmen-color-picker-value": value() || undefined }}
        >
          <button
            ref={trigger}
            class="culmen-color-picker__trigger"
            type="button"
            aria-label={t("colorPicker.open")}
            aria-haspopup="dialog"
            aria-expanded={open() ? "true" : "false"}
            data-empty={value() === "" ? "" : undefined}
            disabled={merged.disabled || Boolean(merged.readonly)}
            onPointerEnter={load}
            onFocusIn={load}
            onClick={() => {
              load();
              setOpen(!open());
            }}
          />
          <input
            autocomplete="off"
            spellcheck="false"
            {...rest}
            {...control}
            ref={input}
            class="culmen-color-picker__input"
            type="text"
            defaultValue={merged.value ?? merged.defaultValue ?? ""}
            onKeyDown={(event) => {
              if (event.isComposing || event.keyCode === 229) return;
              if (event.key === "Enter") read("input-commit", event);
              if (event.key === "Escape" && input.value !== value()) {
                event.preventDefault();
                event.stopPropagation();
                input.value = value();
              }
            }}
            onChange={(event) => read("input-commit", event)}
            onBlur={(event) => read("input-commit", event)}
          />
          <Show when={loaded()} keyed>
            {({ Panel }) => (
              <Panel
                anchor={trigger}
                open={open() && !merged.disabled && !merged.readonly}
                onClose={() => setOpen(false)}
                value={value()}
                alpha={merged.alpha}
                presets={merged.presets ?? []}
                onValueChange={(next, details) => change(next, attributeChange(details))}
              />
            )}
          </Show>
        </div>
      )}
    </Field>
  );
}
