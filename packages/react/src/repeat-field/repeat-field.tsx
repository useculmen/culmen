"use client";

import { repeatFieldMessages, repeatMessages, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  describeRepeat,
  firstRepeatDate,
  mostRepeats,
  pickRepeat,
  pickRepeatEnding,
  pressedWeekdays,
  readRepeat,
  repeatChoiceOf,
  repeatChoices,
  repeatEndingOf,
  repeatEndings,
  repeatPlaces,
  repeatUntil,
  repeatWeekdays,
  repeatZone,
  setRepeatEnd,
  setRepeatEvery,
  setRepeatPlace,
  setRepeatWeekdays,
  type RepeatChoice,
  type RepeatEnding,
  type RepeatRule,
  type RepeatSetting,
} from "@culmen/core/engines/time";
import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { NativeSelect } from "../native-select/native-select.tsx";
import { NumberField } from "../number-field/number-field.tsx";
import { useTimeZone, useToday } from "../schedule-clock.ts";
import { speakQuietly } from "../speak.ts";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import type { RepeatFieldProps, RepeatFieldSize } from "./types.ts";

interface PartProps {
  rule: RepeatRule;
  setting: RepeatSetting;
  size: RepeatFieldSize;
  disabled: boolean;
  locale: string | undefined;
  change: (next: string | null, details: ChangeDetails) => void;
}

function Interval({ rule, setting, size, disabled, locale, change }: PartProps) {
  const { t } = useMessages(repeatFieldMessages);
  const places = repeatPlaces(rule, setting, t, locale);
  return (
    <div className="culmen-repeat-field__row">
      <NumberField
        size={size}
        disabled={disabled}
        label={t("repeatField.every")}
        {...defined({ locale })}
        format={{ style: "unit", unit: rule.unit, unitDisplay: "long" }}
        min={1}
        max={mostRepeats(rule.every, 99)}
        value={rule.every}
        onValueChange={(next, details) => {
          if (next === null) details.cancel();
          else change(setRepeatEvery(rule, next, setting), details);
        }}
      />
      {places && (
        <NativeSelect
          size={size}
          disabled={disabled}
          label={t("repeatField.on")}
          items={places.items}
          value={places.value}
          onValueChange={(place, details) => change(setRepeatPlace(rule, place, setting), details)}
        />
      )}
    </div>
  );
}

function Weekdays({ rule, setting, size, disabled, locale, change }: PartProps) {
  const { t } = useMessages(repeatFieldMessages);
  return (
    <Field label={t("repeatField.on")} disabled={disabled}>
      {(control) => (
        <ToggleGroup
          id={control.id}
          className="culmen-repeat-field__weekdays"
          aria-labelledby={control["aria-labelledby"]}
          multiple
          disabled={disabled}
          value={pressedWeekdays(rule, setting)}
          onValueChange={(pressed, details) => {
            if (pressed.length === 0) details.cancel();
            else change(setRepeatWeekdays(rule, pressed, setting), details);
          }}
        >
          {repeatWeekdays(setting.weekStartsOn, locale).map(({ value, label, name }) => (
            <Toggle key={value} value={value} variant="outline" size={size}>
              <span aria-hidden="true">{label}</span>
              <VisuallyHidden>{name}</VisuallyHidden>
            </Toggle>
          ))}
        </ToggleGroup>
      )}
    </Field>
  );
}

function End({ rule, setting, size, disabled, locale, change }: PartProps) {
  const { t } = useMessages(repeatFieldMessages);
  const until = repeatUntil(rule, setting);
  return (
    <div className="culmen-repeat-field__row">
      <NativeSelect
        size={size}
        disabled={disabled}
        label={t("repeatField.ends")}
        items={repeatEndings.map((ending) => ({
          value: ending,
          label: t(`repeatField.${ending}`),
        }))}
        value={repeatEndingOf(rule)}
        onValueChange={(ending, details) =>
          change(pickRepeatEnding(rule, ending as RepeatEnding, setting), details)
        }
      />
      {until !== undefined && (
        <DatePicker
          size={size}
          disabled={disabled}
          label={t("repeatField.lastDay")}
          {...defined({ locale, min: firstRepeatDate(setting) })}
          weekStartsOn={setting.weekStartsOn}
          value={until}
          onValueChange={(next, details) => {
            if (next === null) details.cancel();
            else change(setRepeatEnd(rule, { until: next }, setting), details);
          }}
        />
      )}
      {rule.count !== undefined && (
        <NumberField
          size={size}
          disabled={disabled}
          label={t("repeatField.times")}
          {...defined({ locale })}
          min={1}
          max={mostRepeats(rule.count, 999)}
          value={rule.count}
          onValueChange={(next, details) => {
            if (next === null) details.cancel();
            else change(setRepeatEnd(rule, { count: next }, setting), details);
          }}
        />
      )}
    </div>
  );
}

export function RepeatField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  value: given,
  defaultValue = null,
  onValueChange,
  start,
  timeZone: givenZone,
  locale: givenLocale,
  weekStartsOn = 1,
  form,
  ref,
  ...rest
}: RepeatFieldProps) {
  const { t, locale: pageLocale } = useMessages(repeatFieldMessages);
  const { t: words } = useMessages(repeatMessages);
  const [kept, setKept] = useState(defaultValue);
  const ownZone = useTimeZone(givenZone);
  const today = useToday({ now: undefined, timeZone: ownZone });
  const select = useRef<HTMLSelectElement>(null);
  const attach = useMemo(() => mergeRefs(select, ref), [ref]);

  const locale = givenLocale ?? pageLocale;
  const value = (given === undefined ? kept : given) || null;
  const choice = repeatChoiceOf(value);
  const choices = repeatChoices(value, required, t);
  const rule = value === null ? undefined : readRepeat(value);
  const timeZone = repeatZone({ start, timeZone: givenZone }, ownZone);
  const setting: RepeatSetting = { start, timeZone, weekStartsOn, today };

  const change = (next: string | null, details: ChangeDetails) => {
    if (next === value) return;
    onValueChange?.(next, details);
    if (given === undefined && !details.canceled) setKept(next);
  };

  useFormReset(select, () => {
    flushSync(() => change(given === undefined ? defaultValue : given, changeFrom("reset")));
    const field = select.current;
    if (field) field.value = repeatChoiceOf((given === undefined ? defaultValue : given) || null);
  });

  const shared = { setting, size, disabled, locale, change };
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
          className="culmen-repeat-field"
          role="group"
          aria-labelledby={control["aria-labelledby"]}
          data-size={size}
        >
          {name && (
            <input type="hidden" name={name} form={form} value={value ?? ""} disabled={disabled} />
          )}
          <div
            className="culmen-native-select"
            data-size={size}
            data-choices={[
              required ? t("repeatField.choose") : [],
              choices.map((item) => item.label),
            ]
              .flat()
              .join("\n")}
          >
            <select
              {...rest}
              {...control}
              aria-invalid={control["aria-invalid"] ?? "false"}
              ref={attach}
              form={form}
              className="culmen-native-select__input"
              value={choice}
              onChange={(event) =>
                change(
                  pickRepeat(value, event.currentTarget.value as RepeatChoice, setting),
                  changeFrom("item-press", event.nativeEvent),
                )
              }
            >
              {required && (
                <option className="culmen-native-select__placeholder" value="" hidden>
                  {t("repeatField.choose")}
                </option>
              )}
              {choices.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          {rule && (
            <>
              <Interval {...shared} rule={rule} />
              {rule.unit === "week" && <Weekdays {...shared} rule={rule} />}
              <End {...shared} rule={rule} />
            </>
          )}
          <output className="culmen-repeat-field__summary" aria-live="polite" ref={speakQuietly}>
            {choice === "custom"
              ? t("repeatField.kept")
              : rule && describeRepeat(rule, words, { start, timeZone, locale })}
          </output>
        </div>
      )}
    </Field>
  );
}
