import { createEffect, createMemo, createSignal, flush, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  announcePeriodError,
  choosePeriodText,
  currentPeriod,
  datePickerMessages,
  describePeriodProblem,
  describeRefusedPeriod,
  isOutsidePeriods,
  isPeriod,
  periodPickerMessages,
  periodText,
  readTypedPeriod,
  type ChangeDetails,
  type PeriodRules,
  type PeriodWords,
  type SpecProps,
} from "@culmen/core";
import { setRefusal } from "@culmen/core/controls";
import type spec from "@culmen/core/specs/period-picker";
import { changeFrom, createResetEffect } from "../change.ts";
import type { DatePreset } from "../date-picker/date-popup.tsx";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { PeriodPanel } from "./period-panel.tsx";

type PeriodPickerSpecProps = SpecProps<typeof spec>;

export type PeriodPickerSize = NonNullable<PeriodPickerSpecProps["size"]>;

export interface PeriodPickerProps
  extends
    PeriodPickerSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      | keyof PeriodPickerSpecProps
      | "class"
      | "value"
      | "defaultValue"
      | "children"
      | "type"
      | "min"
      | "max"
      | "onKeyDown"
      | "onChange"
      | "onBlur"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  min?: string;
  max?: string;
  locale?: string;
  today?: string;
  presets?: readonly DatePreset<string>[];
  clearable?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  year?: number;
  defaultYear?: number;
  onYearChange?: (year: number, details: ChangeDetails) => void;
}

export function PeriodPicker(props: PeriodPickerProps) {
  const { t, locale } = useMessages(periodPickerMessages);
  const { t: dateText } = useMessages(datePickerMessages);
  const merged = merge(
    { unit: "month", size: "md", required: false, disabled: false, invalid: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "unit",
    "size",
    "required",
    "disabled",
    "invalid",
    "class",
    "label",
    "description",
    "error",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "min",
    "max",
    "locale",
    "today",
    "presets",
    "clearable",
    "open",
    "defaultOpen",
    "onOpenChange",
    "year",
    "defaultYear",
    "onYearChange",
  );
  const [keptValue, setKeptValue] = createSignal<string | null>();
  const [keptOpen, setKeptOpen] = createSignal<boolean>();
  const [refused, setRefused] = createSignal<string>();
  const [loaded, setLoaded] = createSignal<{ Panel: typeof PeriodPanel }>();
  const [isReady, setIsReady] = createSignal(false);
  const words: PeriodWords = {
    t,
    get locale() {
      return merged.locale ?? locale();
    },
  };
  const rules = (): PeriodRules => ({ unit: merged.unit, min: merged.min, max: merged.max });
  const resting = () => merged.defaultValue ?? null;
  const value = createMemo(() => {
    const kept = keptValue();
    const held =
      merged.value === undefined ? (kept === undefined ? resting() : kept) : merged.value;
    return held !== null && isPeriod(held, merged.unit) ? held : null;
  });
  const text = createMemo(() => periodText(value() ?? "", words));
  const problem = createMemo(() => {
    const entry = refused();
    if (entry !== undefined) return describeRefusedPeriod(entry, rules(), words, merged.today);
    const held = value();
    return held === null ? undefined : describePeriodProblem(held, rules(), words, merged.today);
  });
  const isFixed = () => merged.disabled || Boolean(merged.readonly);
  const isOpen = () => (merged.open ?? keptOpen() ?? merged.defaultOpen ?? false) && !isFixed();
  let input!: HTMLInputElement;
  let trigger!: HTMLButtonElement;
  let isLoading = false;
  let wasPressed = false;

  createEffect(
    text,
    (now) => {
      setRefused(undefined);
      if (input.value !== now) input.value = now;
    },
    { defer: true },
  );
  createEffect(problem, (message = "") => setRefusal(input, message));
  createEffect(isOpen, (open) => {
    if (open) load();
  });
  createResetEffect(
    () => input,
    () => change(merged.value === undefined ? resting() : merged.value, "reset"),
  );

  const load = () => {
    if (isLoading) return;
    isLoading = true;
    import("./period-panel.tsx").then(
      ({ PeriodPanel: Panel }) => {
        setLoaded({ Panel });
        if (wasPressed || !isOpen()) flush();
        setIsReady(true);
      },
      () => {
        isLoading = false;
        if (isOpen()) changeOpen(false, changeFrom("load-failed"));
      },
    );
  };

  const changeOpen = (open: boolean, details: ChangeDetails) => {
    merged.onOpenChange?.(open, details);
    if (details.canceled) return;
    wasPressed = open;
    setKeptOpen(open);
  };

  const change = (next: string | null, reason: string, event?: Event) => {
    const details = changeFrom(reason, event);
    if (next !== value()) {
      merged.onValueChange?.(next, details);
      if (!details.canceled) setKeptValue(next);
    }
    setRefused(undefined);
    flush();
    input.value = text();
    return !details.canceled;
  };

  const read = (event: Event) => {
    const typed = input.value;
    if (typed === text()) {
      setRefused(undefined);
      return;
    }
    const next = readTypedPeriod(typed, merged.unit, words);
    if (next === undefined || (next !== null && isOutsidePeriods(next, rules()))) {
      if (typed === refused()) return;
      setRefused(typed);
      flush();
      announcePeriodError(input);
      return;
    }
    change(next, "input-commit", event);
    if (event.type === "keydown" && input.value !== typed) announce(input.value, { from: input });
  };

  return (
    <Field
      class={merged.class}
      label={merged.label}
      description={merged.description}
      error={merged.error ?? problem()}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid || problem() !== undefined}
    >
      {(control) => (
        <div
          class="culmen-date-picker culmen-period-picker"
          data-unit={merged.unit}
          data-size={merged.size}
        >
          <input
            autocomplete="off"
            spellcheck="false"
            {...rest}
            {...control}
            ref={[merged.ref, (element) => (input = element)]}
            class="culmen-date-picker__input"
            type="text"
            defaultValue={text()}
            onKeyDown={(event) => {
              if (event.isComposing || event.keyCode === 229) return;
              if (event.key === "Enter") read(event);
              if (event.key !== "ArrowDown" || !event.altKey || isFixed() || isOpen()) return;
              event.preventDefault();
              changeOpen(true, changeFrom("trigger-press", event));
            }}
            onChange={read}
            onBlur={read}
          />
          <Show when={merged.name}>
            {(name) => (
              <input
                type="hidden"
                name={name()}
                form={merged.form}
                value={value() ?? ""}
                disabled={merged.disabled}
              />
            )}
          </Show>
          <Show when={merged.clearable}>
            <button
              class="culmen-date-picker__clear"
              type="button"
              aria-label={dateText("datePicker.clear")}
              data-empty={value() === null ? "" : undefined}
              disabled={isFixed()}
              onClick={(event) => {
                change(null, "clear-press", event);
                input.focus();
              }}
            />
          </Show>
          <button
            ref={trigger}
            class="culmen-button culmen-date-picker__trigger"
            type="button"
            data-variant="ghost"
            data-size="sm"
            aria-label={[choosePeriodText(merged.unit, words), text()].filter(Boolean).join(", ")}
            aria-haspopup="dialog"
            aria-expanded={isOpen() ? "true" : "false"}
            disabled={isFixed()}
            onPointerEnter={load}
            onFocusIn={load}
            onClick={(event) => changeOpen(!isOpen(), changeFrom("trigger-press", event))}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <rect x="2" y="3" width="12" height="11" rx="1.5" />
              <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
            </svg>
          </button>
          <Show when={loaded()} keyed>
            {({ Panel }) => (
              <Panel
                anchor={input}
                trigger={trigger}
                open={isOpen() && isReady()}
                onOpenChange={changeOpen}
                rules={rules()}
                words={words}
                value={value()}
                today={currentPeriod(merged.unit, merged.today)}
                presets={merged.presets ?? []}
                year={merged.year}
                defaultYear={merged.defaultYear}
                onYearChange={merged.onYearChange}
                onPick={(next, reason, event) => {
                  if (change(next, reason, event)) changeOpen(false, changeFrom(reason, event));
                }}
              />
            )}
          </Show>
        </div>
      )}
    </Field>
  );
}
