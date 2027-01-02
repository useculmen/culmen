import { isServer, type JSX } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  For,
  merge,
  omit,
  onSettled,
  Show,
} from "solid-js";
import { sharedConfig } from "solid-js/internal";
import { dateTimeFieldMessages, keepEqual, type ChangeDetails, type SpecProps } from "@culmen/core";
import {
  browserTimeZone,
  changeFrom,
  currentDay,
  dateLimits,
  dateTextOnLeave,
  dayProblem,
  describeDateTimeProblem,
  dropDateText,
  followDraft,
  isDateRefused,
  isProblemShown,
  isTypingDate,
  noDateTime,
  setRefusal,
  settleDateTime,
  shownDateTime,
  type DateTimeDraft,
  type DateTimeParts,
  isComposingKey,
} from "@culmen/core/controls";
import type spec from "@culmen/core/specs/date-time-field";
import { closeIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler, createResetEffect } from "../change.ts";
import { DatePicker, type DatePickerProps } from "../date-picker/date-picker.tsx";
import { Field } from "../field/field.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TimeField, type TimeFieldProps } from "../time-field/time-field.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

type DateTimeFieldSpecProps = SpecProps<typeof spec>;

export type DateTimeFieldSize = NonNullable<DateTimeFieldSpecProps["size"]>;

export interface DateTimeFieldProps
  extends
    DateTimeFieldSpecProps,
    Pick<DatePickerProps, "weekStartsOn" | "today" | "defaultMonth">,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof DateTimeFieldSpecProps | "children"> {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  timeZone?: string | undefined;
  min?: string;
  max?: string;
  hourCycle?: 12 | 24;
  locale?: string;
  clearable?: boolean;
}

export function DateTimeField(props: DateTimeFieldProps) {
  const { locale: appLocale, t } = useMessages(dateTimeFieldMessages);
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false, clearable: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "clearable",
    "weekStartsOn",
    "today",
    "defaultMonth",
    "class",
    "label",
    "description",
    "error",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "timeZone",
    "min",
    "max",
    "hourCycle",
    "locale",
    "id",
    "aria-describedby",
    "ref",
    "onFocusIn",
    "onFocusOut",
    "onInput",
    "onKeyDown",
  );
  const locale = () => merged.locale ?? appLocale();
  const noteId = `${createUniqueId()}-note`;
  let group!: HTMLDivElement;
  let input!: HTMLInputElement;

  const [isLocal, setLocal] = createSignal(!(isServer || sharedConfig.hydrating));
  onSettled(() => {
    setLocal(true);
  });
  const [own, setOwn] = createSignal<string | null>();
  const [draft, setDraft] = createSignal<DateTimeDraft>();
  const [round, setRound] = createSignal(0);
  const [leftWith, setLeftWith] = createSignal<string>();
  const [isTyping, setTyping] = createSignal(false);
  const [isCalendarOpen, setCalendarOpen] = createSignal(false);
  let isDropping = false;

  const held = () => {
    const chosen = own();
    if (merged.value !== undefined) return merged.value;
    return chosen === undefined ? (merged.defaultValue ?? null) : chosen;
  };
  const zone = () => merged.timeZone ?? (isLocal() ? browserTimeZone() : undefined);
  const limitsIn = (timeZone: string | undefined) => ({
    timeZone,
    min: merged.min,
    max: merged.max,
  });
  const partsIn = (timeZone: string | undefined) =>
    timeZone === undefined ? noDateTime : shownDateTime(held(), draft(), timeZone);
  const parts = createMemo<DateTimeParts>((last) => keepEqual(last, partsIn(zone())));
  const settled = createMemo(() => settleDateTime(parts(), limitsIn(zone())));
  const problem = () => settled().problem;
  const problemText = () => {
    const found = problem();
    return found && describeDateTimeProblem(found, limitsIn(zone()), t, locale());
  };
  const shownProblem = () => (isProblemShown(problem(), leftWith()) ? problemText() : undefined);
  const isDayRefused = () => dayProblem(parts().date, limitsIn(zone())) !== undefined;
  const isDateError = () => (isDayRefused() && isCalendarOpen()) || parts().isUnreadable === true;
  const days = createMemo(() =>
    zone() === undefined || isTyping() || (isDayRefused() && !isCalendarOpen())
      ? undefined
      : dateLimits(limitsIn(zone())),
  );
  const isWrong = (part: "date" | "time") =>
    merged.invalid || (settled().wrongPart === part && shownProblem() !== undefined);
  const isRequired = () =>
    zone() === undefined
      ? merged.required && held() === null
      : merged.required || problem() === "noDate" || problem() === "noTime";

  const calendar = {
    get min() {
      return days()?.min;
    },
    get max() {
      return days()?.max;
    },
    get locale() {
      return locale();
    },
    get weekStartsOn() {
      return merged.weekStartsOn;
    },
    get today() {
      return merged.today ?? currentDay(zone());
    },
    get defaultMonth() {
      return merged.defaultMonth;
    },
  } as Partial<DatePickerProps>;
  const clock = {
    get hourCycle() {
      return merged.hourCycle;
    },
    get locale() {
      return locale();
    },
  } as Partial<TimeFieldProps>;

  const change = (next: DateTimeParts, details: ChangeDetails) => {
    const timeZone = merged.timeZone ?? browserTimeZone();
    const { value } = settleDateTime(next, limitsIn(timeZone));
    const before = held();
    if (value !== before) {
      merged.onValueChange?.(value, details);
      if (details.canceled) return false;
      if (merged.value === undefined) setOwn(value);
    }
    setDraft({ parts: next, reported: value, before, timeZone });
    return true;
  };
  const now = () => partsIn(merged.timeZone ?? browserTimeZone());
  const readDateText = (event: Event) => {
    if (!isTyping() || !isTypingDate(group, event)) return;
    const isUnreadable = isDateRefused(group);
    setTyping(false);
    flush();
    if (isUnreadable !== Boolean(now().isUnreadable))
      change({ ...now(), isUnreadable }, changeFrom("input-change", event));
  };
  const startOver = () => {
    setLeftWith(undefined);
    setRound((count) => count + 1);
  };

  createResetEffect(
    () => input,
    () => {
      const last = held();
      const first = merged.defaultValue ?? null;
      setDraft(undefined);
      startOver();
      if (merged.value !== undefined) return;
      setOwn(undefined);
      if (last !== first) merged.onValueChange?.(first, changeFrom("reset"));
    },
  );
  createEffect(held, (value) => {
    setDraft((last) => last && followDraft(last, value));
  });
  createEffect(
    () => parts().isUnreadable,
    (isUnreadable, wasUnreadable) => {
      if (isUnreadable || !wasUnreadable) return;
      isDropping = true;
      dropDateText(group);
      isDropping = false;
    },
  );
  createEffect(
    () => {
      const isHalf = problem() === "noDate" || problem() === "noTime";
      const text = problemText() ?? "";
      return { validity: isHalf ? "" : text, refusal: isHalf && merged.required ? "" : text };
    },
    ({ validity, refusal }) => setRefusal(input, validity, refusal),
  );

  return (
    <Field
      class={merged.class}
      control={merged}
      label={merged.label}
      description={merged.description}
      error={isDateError() ? undefined : (merged.error ?? shownProblem())}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid || shownProblem() !== undefined}
    >
      {(control) => (
        <div
          {...rest}
          ref={[merged.ref, (element: HTMLDivElement) => (group = element)]}
          class="culmen-date-time-field"
          role="group"
          id={control.id}
          aria-labelledby={control["aria-labelledby"]}
          aria-describedby={
            [control["aria-describedby"], settled().isRepeated ? noteId : undefined]
              .filter(Boolean)
              .join(" ") || undefined
          }
          aria-busy={zone() === undefined && held() !== null ? "true" : undefined}
          data-size={merged.size}
          onFocusIn={(event) => {
            callHandler(merged.onFocusIn, event);
            setLeftWith(undefined);
          }}
          onFocusOut={(event) => {
            callHandler(merged.onFocusOut, event);
            if (isDropping) return;
            readDateText(event);
            setLeftWith(dateTextOnLeave(group, event));
          }}
          onInput={(event) => {
            callHandler(merged.onInput, event);
            if (isDropping || !isTypingDate(group, event)) return;
            setTyping(true);
            flush();
          }}
          onKeyDown={(event) => {
            callHandler(merged.onKeyDown, event);
            if (event.key === "Enter" && !isComposingKey(event)) readDateText(event);
          }}
        >
          <div class="culmen-date-time-field__controls">
            <DatePicker
              label={<VisuallyHidden>{t("dateTimeField.date")}</VisuallyHidden>}
              size={merged.size}
              required={isRequired()}
              disabled={merged.disabled}
              invalid={isWrong("date")}
              error={isDateError() ? (merged.error ?? shownProblem()) : undefined}
              value={parts().date}
              {...calendar}
              onValueChange={(date, details) => {
                if (!isDropping) change({ date, time: now().time, isSecond: false }, details);
              }}
              onOpenChange={(next, details) => {
                setCalendarOpen(next);
                flush();
                if (!next && details.reason === "item-press" && now().isUnreadable)
                  change({ ...now(), isUnreadable: false }, details);
              }}
            />
            <For each={[round()]}>
              {() => (
                <TimeField
                  label={<VisuallyHidden>{t("dateTimeField.time")}</VisuallyHidden>}
                  size={merged.size}
                  required={isRequired()}
                  disabled={merged.disabled}
                  invalid={isWrong("time")}
                  value={parts().time}
                  {...clock}
                  onValueChange={(time, details) => change({ ...now(), time }, details)}
                />
              )}
            </For>
            <Show
              when={
                merged.clearable &&
                (parts().isUnreadable || (parts().date ?? parts().time) !== null) &&
                !merged.disabled
              }
            >
              <IconButton
                icon={closeIcon}
                size={merged.size}
                aria-label={t("dateTimeField.clear")}
                onClick={(event) => {
                  if (!change(noDateTime, changeFrom("clear-press", event))) return;
                  startOver();
                  group.querySelector("input")!.focus();
                }}
              />
            </Show>
            <input
              ref={input}
              class="culmen-date-time-field__value"
              type="text"
              tabindex="-1"
              autocomplete="off"
              aria-hidden="true"
              name={merged.name}
              value={held() ?? ""}
              disabled={merged.disabled}
              onFocus={() =>
                group.querySelector<HTMLElement>(".culmen-time-field__segment")!.focus()
              }
            />
          </div>
          <Show when={settled().isRepeated}>
            <p class="culmen-date-time-field__note" id={noteId}>
              {t(parts().isSecond ? "dateTimeField.second" : "dateTimeField.first")}{" "}
              <Button
                variant="outline"
                size="sm"
                disabled={merged.disabled}
                onClick={(event) =>
                  change({ ...now(), isSecond: !now().isSecond }, changeFrom("item-press", event))
                }
              >
                {t(parts().isSecond ? "dateTimeField.useFirst" : "dateTimeField.useSecond")}
              </Button>
            </p>
          </Show>
        </div>
      )}
    </Field>
  );
}
