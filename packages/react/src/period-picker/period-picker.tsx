"use client";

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
} from "@culmen/core";
import { changeFrom, setRefusal } from "@culmen/core/controls";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonLook } from "../button/look.ts";
import type { DatePreset } from "../date-picker/types.ts";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { loadPanel } from "./load-panel.ts";
import type { PeriodPanel } from "./period-panel.tsx";
import type { PeriodPickerProps } from "./types.ts";

const none: readonly DatePreset<string>[] = [];

interface Refused {
  text: string;
  instead: string;
}

interface Loaded {
  Panel: typeof PeriodPanel;
  anchor: HTMLInputElement;
  trigger: HTMLButtonElement;
}

export function PeriodPicker({
  unit = "month",
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  form,
  value: given,
  defaultValue = null,
  onValueChange,
  min,
  max,
  locale: givenLocale,
  today,
  presets = none,
  clearable = false,
  open: givenOpen,
  defaultOpen = false,
  onOpenChange,
  year,
  defaultYear,
  onYearChange,
  readOnly = false,
  autoComplete = "off",
  spellCheck = false,
  ref,
  ...rest
}: PeriodPickerProps) {
  const { t, locale: pageLocale } = useMessages(periodPickerMessages);
  const { t: dateText } = useMessages(datePickerMessages);
  const [kept, setKept] = useState(defaultValue);
  const [isKeptOpen, setIsKeptOpen] = useState(defaultOpen);
  const [isReady, setIsReady] = useState(false);
  const [refused, setRefused] = useState<Refused>();
  const [loaded, setLoaded] = useState<Loaded>();
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const attach = useMemo(() => mergeRefs(input, ref), [ref]);
  const isLoading = useRef(false);
  const wasPressed = useRef(false);

  const locale = givenLocale ?? pageLocale;
  const words = { t, locale };
  const rules = { unit, min, max };
  const held = given === undefined ? kept : given;
  const value = held !== null && isPeriod(held, unit) ? held : null;
  const text = periodText(value ?? "", words);
  const [initial] = useState(text);
  const shown = useRef(initial);
  const unread = refused?.instead === text ? refused : undefined;
  if (refused && !unread) setRefused(undefined);
  const problem = unread
    ? describeRefusedPeriod(unread.text, rules, words, today)
    : value === null
      ? undefined
      : describePeriodProblem(value, rules, words, today);
  const isFixed = disabled || readOnly;
  const isOpen = (givenOpen ?? isKeptOpen) && !isFixed;

  useLayoutEffect(() => {
    if (shown.current === text) return;
    shown.current = text;
    input.current!.value = text;
  }, [text]);
  useEffect(() => setRefusal(input.current!, problem ?? ""), [problem]);

  const changeOpen = (next: boolean, details: ChangeDetails) => {
    onOpenChange?.(next, details);
    if (details.canceled) return;
    wasPressed.current = next;
    setIsKeptOpen(next);
  };

  const change = (next: string | null, reason: string, event?: Event) => {
    const details = changeFrom(reason, event);
    if (next !== value) {
      onValueChange?.(next, details);
      if (given === undefined && !details.canceled) setKept(next);
    }
    setRefused(undefined);
    return !details.canceled;
  };

  const changeNow = (next: string | null, reason: string, event?: Event) => {
    let isAccepted = false;
    flushSync(() => {
      isAccepted = change(next, reason, event);
    });
    input.current!.value = shown.current;
    return isAccepted;
  };

  useFormReset(input, () => changeNow(given === undefined ? defaultValue : given, "reset"));

  const isOpenNow = useEffectEvent(() => isOpen);
  const giveUp = useEffectEvent(() => {
    if (isOpen) changeOpen(false, changeFrom("load-failed"));
  });
  const load = () => {
    if (isLoading.current) return;
    isLoading.current = true;
    loadPanel().then(
      ({ PeriodPanel: Panel }) => {
        if (!input.current || !trigger.current) return;
        const panel = { Panel, anchor: input.current, trigger: trigger.current };
        if (wasPressed.current || !isOpenNow()) flushSync(() => setLoaded(panel));
        else setLoaded(panel);
        setIsReady(true);
      },
      () => {
        isLoading.current = false;
        giveUp();
      },
    );
  };
  const loadNow = useEffectEvent(load);
  useEffect(() => {
    if (isOpen) loadNow();
  }, [isOpen]);

  const read = useEffectEvent((field: HTMLInputElement, event: Event) => {
    const typed = field.value;
    if (typed === shown.current) {
      setRefused(undefined);
      return;
    }
    const isRemoved = input.current === null;
    const next = readTypedPeriod(typed, unit, words);
    if (next === undefined || (next !== null && isOutsidePeriods(next, rules))) {
      if (isRemoved || typed === unread?.text) return;
      flushSync(() => setRefused({ text: typed, instead: text }));
      announcePeriodError(field);
      return;
    }
    if (isRemoved) {
      change(next, "input-commit", event);
      return;
    }
    changeNow(next, "input-commit", event);
    if (event.type === "keydown" && field.value !== typed) announce(field.value, { from: field });
  });
  const pressKey = useEffectEvent((field: HTMLInputElement, event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter") read(field, event);
    if (event.key !== "ArrowDown" || !event.altKey || isFixed || isOpen) return;
    event.preventDefault();
    changeOpen(true, changeFrom("trigger-press", event));
  });
  useEffect(() => {
    const field = input.current!;
    const follow = (event: Event) => read(field, event);
    const followKey = (event: KeyboardEvent) => pressKey(field, event);
    field.addEventListener("change", follow);
    field.addEventListener("blur", follow);
    field.addEventListener("keydown", followKey);
    return () => {
      field.removeEventListener("change", follow);
      field.removeEventListener("blur", follow);
      field.removeEventListener("keydown", followKey);
    };
  }, []);

  return (
    <Field
      className={className}
      label={label}
      description={description}
      error={present(error) ? error : problem}
      required={required}
      disabled={disabled}
      invalid={invalid || problem !== undefined}
    >
      {(control) => (
        <div className="culmen-date-picker culmen-period-picker" data-unit={unit} data-size={size}>
          <input
            {...rest}
            {...control}
            ref={attach}
            className="culmen-date-picker__input"
            type="text"
            form={form}
            autoComplete={autoComplete}
            spellCheck={spellCheck}
            readOnly={readOnly}
            defaultValue={initial}
          />
          {name && (
            <input type="hidden" name={name} form={form} value={value ?? ""} disabled={disabled} />
          )}
          {clearable && (
            <button
              className="culmen-date-picker__clear"
              type="button"
              aria-label={dateText("datePicker.clear")}
              data-empty={value === null ? "" : undefined}
              disabled={isFixed}
              onClick={(event) => {
                changeNow(null, "clear-press", event.nativeEvent);
                input.current?.focus();
              }}
            />
          )}
          <button
            {...buttonLook({
              variant: "ghost",
              size: "sm",
              className: "culmen-date-picker__trigger",
            })}
            ref={trigger}
            type="button"
            aria-label={[choosePeriodText(unit, words), text].filter(Boolean).join(", ")}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            disabled={isFixed}
            onPointerEnter={load}
            onFocus={load}
            onClick={(event) => changeOpen(!isOpen, changeFrom("trigger-press", event.nativeEvent))}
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
          {loaded && (
            <loaded.Panel
              anchor={loaded.anchor}
              trigger={loaded.trigger}
              open={isOpen && isReady}
              onOpenChange={changeOpen}
              unit={unit}
              min={min}
              max={max}
              locale={locale}
              value={value}
              today={currentPeriod(unit, today)}
              presets={presets}
              year={year}
              defaultYear={defaultYear}
              onYearChange={onYearChange}
              onPick={(next, reason, event) => {
                if (changeNow(next, reason, event)) changeOpen(false, changeFrom(reason, event));
              }}
            />
          )}
        </div>
      )}
    </Field>
  );
}
