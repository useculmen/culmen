import { createMemo, createSignal, For, merge, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  repeatFieldMessages,
  repeatMessages,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import {
  clockOf,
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
  type Weekday,
} from "@culmen/core/engines/time";
import type spec from "@culmen/core/specs/repeat-field";
import { changeFrom, createResetEffect } from "../change.ts";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { NumberField } from "../number-field/number-field.tsx";
import { createSpeaker } from "../speaker.ts";
import { createTimeZone } from "../time-zone.ts";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

type RepeatFieldSpecProps = SpecProps<typeof spec>;

export type RepeatFieldSize = NonNullable<RepeatFieldSpecProps["size"]>;

export interface RepeatFieldProps
  extends
    RepeatFieldSpecProps,
    Omit<
      JSX.SelectHTMLAttributes<HTMLSelectElement>,
      | keyof RepeatFieldSpecProps
      | "class"
      | "value"
      | "defaultValue"
      | "children"
      | "name"
      | "multiple"
      | "onChange"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  start?: string;
  timeZone?: string;
  locale?: string;
  weekStartsOn?: Weekday;
}

export function RepeatField(props: RepeatFieldProps) {
  const { t, locale: pageLocale } = useMessages(repeatFieldMessages);
  const { t: words } = useMessages(repeatMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false, weekStartsOn: 1 } as const,
    props,
  );
  const rest = omit(
    merged,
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
    "start",
    "timeZone",
    "locale",
    "weekStartsOn",
  );
  const [kept, setKept] = createSignal<string | null>();
  const [today, setToday] = createSignal<string>();
  const ownZone = createTimeZone(() => merged.timeZone);
  let select!: HTMLSelectElement;

  const locale = () => merged.locale ?? pageLocale();
  const language = () => {
    const known = locale();
    return known === undefined ? {} : { locale: known };
  };
  const earliest = () => {
    const min = firstRepeatDate(setting());
    return min === undefined ? {} : { min };
  };
  const value = createMemo(() => {
    const own = kept();
    const held = own === undefined ? merged.defaultValue : own;
    return (merged.value === undefined ? held : merged.value) || null;
  });
  const choice = createMemo(() => repeatChoiceOf(value()));
  const choices = createMemo(() => repeatChoices(value(), merged.required, t));
  const rule = createMemo(() => {
    const text = value();
    return text === null ? undefined : readRepeat(text);
  });
  const setting = (): RepeatSetting => ({
    start: merged.start,
    timeZone: repeatZone(merged, ownZone()),
    weekStartsOn: merged.weekStartsOn,
    today: today(),
  });
  const summary = () => {
    const current = rule();
    if (choice() === "custom") return t("repeatField.kept");
    return current ? describeRepeat(current, words, { ...setting(), locale: locale() }) : "";
  };

  onSettled(() => {
    setToday(clockOf(Date.now(), { timeZone: ownZone() }).date);
  });

  const change = (next: string | null, details: ChangeDetails) => {
    if (next === value()) return;
    merged.onValueChange?.(next, details);
    if (!details.canceled) setKept(next);
  };

  createResetEffect(
    () => select,
    () => {
      change(
        merged.value === undefined ? (merged.defaultValue ?? null) : merged.value,
        changeFrom("reset"),
      );
      select.value = choice();
    },
  );

  const Every = (part: { rule: RepeatRule }) => (
    <NumberField
      size={merged.size}
      disabled={merged.disabled}
      label={t("repeatField.every")}
      {...language()}
      format={{ style: "unit", unit: part.rule.unit, unitDisplay: "long" }}
      min={1}
      max={mostRepeats(part.rule.every, 99)}
      value={part.rule.every}
      onValueChange={(next, details) => {
        if (next === null) details.cancel();
        else change(setRepeatEvery(part.rule, next, setting()), details);
      }}
    />
  );

  const Weekdays = (part: { rule: RepeatRule }) => (
    <Field label={t("repeatField.on")} disabled={merged.disabled}>
      {(control) => (
        <ToggleGroup
          id={control.id}
          class="culmen-repeat-field__weekdays"
          aria-labelledby={control["aria-labelledby"]}
          multiple
          disabled={merged.disabled}
          value={pressedWeekdays(part.rule, setting())}
          onValueChange={(pressed, details) => {
            if (pressed.length === 0) details.cancel();
            else change(setRepeatWeekdays(part.rule, pressed, setting()), details);
          }}
        >
          <For each={repeatWeekdays(merged.weekStartsOn, locale())} keyed={(day) => day.value}>
            {(day) => (
              <Toggle value={day().value} variant="outline" size={merged.size}>
                <span aria-hidden="true">{day().label}</span>
                <VisuallyHidden>{day().name}</VisuallyHidden>
              </Toggle>
            )}
          </For>
        </ToggleGroup>
      )}
    </Field>
  );

  const End = (part: { rule: RepeatRule }) => (
    <div class="culmen-repeat-field__row">
      <NativeSelect
        size={merged.size}
        disabled={merged.disabled}
        label={t("repeatField.ends")}
        items={repeatEndings.map((ending) => ({
          value: ending,
          label: t(`repeatField.${ending}`),
        }))}
        value={repeatEndingOf(part.rule)}
        onValueChange={(ending, details) =>
          change(pickRepeatEnding(part.rule, ending as RepeatEnding, setting()), details)
        }
      />
      <Show when={repeatUntil(part.rule, setting())}>
        {(until) => (
          <DatePicker
            size={merged.size}
            disabled={merged.disabled}
            label={t("repeatField.lastDay")}
            {...language()}
            {...earliest()}
            weekStartsOn={merged.weekStartsOn}
            value={until()}
            onValueChange={(next, details) => {
              if (next === null) details.cancel();
              else change(setRepeatEnd(part.rule, { until: next }, setting()), details);
            }}
          />
        )}
      </Show>
      <Show when={part.rule.count}>
        {(count) => (
          <NumberField
            size={merged.size}
            disabled={merged.disabled}
            label={t("repeatField.times")}
            {...language()}
            min={1}
            max={mostRepeats(count(), 999)}
            value={count()}
            onValueChange={(next, details) => {
              if (next === null) details.cancel();
              else change(setRepeatEnd(part.rule, { count: next }, setting()), details);
            }}
          />
        )}
      </Show>
    </div>
  );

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
          class="culmen-repeat-field"
          role="group"
          aria-labelledby={control["aria-labelledby"]}
          data-size={merged.size}
        >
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
          <div
            class="culmen-native-select"
            data-size={merged.size}
            data-choices={[
              merged.required ? t("repeatField.choose") : [],
              choices().map(({ label }) => label),
            ]
              .flat()
              .join("\n")}
          >
            <select
              {...rest}
              {...control}
              aria-invalid={control["aria-invalid"] ?? "false"}
              ref={[merged.ref, (element) => (select = element)]}
              class="culmen-native-select__input"
              value={choice()}
              onChange={(event) => {
                const picked = event.currentTarget.value as RepeatChoice;
                change(pickRepeat(value(), picked, setting()), changeFrom("item-press", event));
                event.currentTarget.value = choice();
              }}
            >
              <Show when={merged.required}>
                <option class="culmen-native-select__placeholder" value="" hidden>
                  {t("repeatField.choose")}
                </option>
              </Show>
              <For each={choices()} keyed={(item) => item.value}>
                {(item) => <option value={item().value}>{item().label}</option>}
              </For>
            </select>
          </div>
          <Show when={rule()}>
            {(current) => (
              <>
                <div class="culmen-repeat-field__row">
                  <Every rule={current()} />
                  <Show when={repeatPlaces(current(), setting(), t, locale())}>
                    {(places) => (
                      <NativeSelect
                        size={merged.size}
                        disabled={merged.disabled}
                        label={t("repeatField.on")}
                        items={places().items}
                        value={places().value}
                        onValueChange={(place, details) =>
                          change(setRepeatPlace(current(), place, setting()), details)
                        }
                      />
                    )}
                  </Show>
                </div>
                <Show when={current().unit === "week"}>
                  <Weekdays rule={current()} />
                </Show>
                <End rule={current()} />
              </>
            )}
          </Show>
          <output class="culmen-repeat-field__summary" aria-live="polite" ref={speaker}>
            {summary()}
          </output>
        </div>
      )}
    </Field>
  );
}
