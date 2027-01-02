"use client";

import { dateTimeFieldMessages, type ChangeDetails } from "@culmen/core";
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
import { closeIcon } from "@culmen/icons";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { useHydrated } from "../hydrated.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { TimeField } from "../time-field/time-field.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import type { DateTimeFieldProps } from "./types.ts";

export function DateTimeField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  value,
  defaultValue = null,
  onValueChange,
  timeZone,
  min,
  max,
  hourCycle,
  locale: ownLocale,
  weekStartsOn,
  today,
  defaultMonth,
  clearable = false,
  id,
  "aria-describedby": describedBy,
  ref,
  onFocus,
  onBlur,
  onChange,
  onKeyDown,
  ...rest
}: DateTimeFieldProps) {
  const { locale: appLocale, t } = useMessages(dateTimeFieldMessages);
  const locale = ownLocale ?? appLocale;
  const noteId = useId();
  const group = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(group, ref), [ref]);
  const input = useRef<HTMLInputElement>(null);
  const isLocal = useHydrated();
  const [own, setOwn] = useState<string | null>();
  const [draft, setDraft] = useState<DateTimeDraft>();
  const [round, setRound] = useState(0);
  const [leftWith, setLeftWith] = useState<string>();
  const [isTyping, setTyping] = useState(false);
  const [isCalendarOpen, setCalendarOpen] = useState(false);
  const isDropping = useRef(false);
  const changed = useRef<DateTimeParts>(undefined);

  const chosen = own === undefined ? defaultValue : own;
  const held = value === undefined ? chosen : value;
  const followed = draft && followDraft(draft, held);
  if (followed !== draft) setDraft(followed);
  const zone = timeZone ?? (isLocal ? browserTimeZone() : undefined);
  const limits = { timeZone: zone, min, max };
  const parts = zone === undefined ? noDateTime : shownDateTime(held, draft, zone);
  const { problem, wrongPart, isRepeated } = settleDateTime(parts, limits);
  const problemText = problem && describeDateTimeProblem(problem, limits, t, locale);
  const shownProblem = isProblemShown(problem, leftWith) ? problemText : undefined;
  const isHalf = problem === "noDate" || problem === "noTime";
  const isRequired = zone === undefined ? required && held === null : required || isHalf;
  const isDayRefused = dayProblem(parts.date, limits) !== undefined;
  const isDayRefusedInCalendar = isDayRefused && isCalendarOpen;
  const isDateError = isDayRefusedInCalendar || parts.isUnreadable === true;
  const days =
    zone === undefined || isTyping || (isDayRefused && !isCalendarOpen)
      ? undefined
      : dateLimits(limits);
  const isWrong = (part: "date" | "time") =>
    invalid || (wrongPart === part && shownProblem !== undefined);

  useLayoutEffect(() => {
    changed.current = undefined;
  });
  const now = () => changed.current ?? shownDateTime(held, draft, timeZone ?? browserTimeZone());
  const change = (next: DateTimeParts, details: ChangeDetails) => {
    const known = timeZone ?? browserTimeZone();
    const { value: reported } = settleDateTime(next, { timeZone: known, min, max });
    if (reported !== held) {
      onValueChange?.(reported, details);
      if (details.canceled) return false;
      if (value === undefined) setOwn(reported);
    }
    changed.current = next;
    setDraft({ parts: next, reported, before: held, timeZone: known });
    return true;
  };
  const readDateText = (event: Event) => {
    if (!isTyping || !isTypingDate(group.current!, event)) return;
    const isUnreadable = isDateRefused(group.current!);
    setTyping(false);
    if (isUnreadable !== Boolean(now().isUnreadable))
      change({ ...now(), isUnreadable }, changeFrom("input-change", event));
  };
  const startOver = () => {
    setLeftWith(undefined);
    setRound((count) => count + 1);
  };

  useFormReset(input, () => {
    setDraft(undefined);
    startOver();
    if (value !== undefined) return;
    setOwn(undefined);
    if (held !== defaultValue) onValueChange?.(defaultValue, changeFrom("reset"));
  });
  const { isUnreadable = false } = parts;
  useEffect(() => {
    const root = group.current!;
    if (!isUnreadable) return;
    return () => {
      if (!root.isConnected) return;
      isDropping.current = true;
      dropDateText(root);
      isDropping.current = false;
    };
  }, [isUnreadable]);
  const validity = isHalf ? "" : (problemText ?? "");
  const refusal = isHalf && !required ? problemText : validity;
  useEffect(() => {
    setRefusal(input.current!, validity, refusal);
  }, [validity, refusal]);

  return (
    <Field
      className={className}
      control={{ id, "aria-describedby": describedBy }}
      label={label}
      description={description}
      error={isDateError ? undefined : present(error) ? error : shownProblem}
      required={required}
      disabled={disabled}
      invalid={invalid || shownProblem !== undefined}
    >
      {(control) => (
        <div
          {...rest}
          ref={attach}
          className="culmen-date-time-field"
          role="group"
          id={control.id}
          aria-labelledby={control["aria-labelledby"]}
          aria-describedby={
            classes(control["aria-describedby"], isRepeated ? noteId : undefined) || undefined
          }
          aria-busy={zone === undefined && held !== null ? "true" : undefined}
          data-size={size}
          onFocus={(event) => {
            onFocus?.(event);
            setLeftWith(undefined);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            if (isDropping.current) return;
            readDateText(event.nativeEvent);
            setLeftWith(dateTextOnLeave(event.currentTarget, event));
          }}
          onChange={(event) => {
            onChange?.(event);
            if (!isDropping.current && isTypingDate(event.currentTarget, event))
              flushSync(() => setTyping(true));
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.key === "Enter" && !isComposingKey(event.nativeEvent))
              readDateText(event.nativeEvent);
          }}
        >
          <div className="culmen-date-time-field__controls">
            <DatePicker
              label={<VisuallyHidden>{t("dateTimeField.date")}</VisuallyHidden>}
              size={size}
              required={isRequired}
              disabled={disabled}
              invalid={isWrong("date")}
              error={isDateError ? (present(error) ? error : shownProblem) : undefined}
              value={parts.date}
              {...defined({
                min: days?.min,
                max: days?.max,
                locale,
                weekStartsOn,
                today: today ?? currentDay(zone),
                defaultMonth,
              })}
              onValueChange={(date, details) => {
                if (!isDropping.current)
                  change({ date, time: now().time, isSecond: false }, details);
              }}
              onOpenChange={(next, details) => {
                if (next) flushSync(() => setCalendarOpen(true));
                else setCalendarOpen(false);
                if (!next && details.reason === "item-press" && now().isUnreadable)
                  change({ ...now(), isUnreadable: false }, details);
              }}
            />
            <TimeField
              key={round}
              label={<VisuallyHidden>{t("dateTimeField.time")}</VisuallyHidden>}
              size={size}
              required={isRequired}
              disabled={disabled}
              invalid={isWrong("time")}
              value={parts.time}
              {...defined({ hourCycle, locale })}
              onValueChange={(time, details) => change({ ...now(), time }, details)}
            />
            {clearable && (isUnreadable || (parts.date ?? parts.time) !== null) && !disabled && (
              <IconButton
                icon={closeIcon}
                size={size}
                aria-label={t("dateTimeField.clear")}
                onClick={(event) => {
                  if (!change(noDateTime, changeFrom("clear-press", event.nativeEvent))) return;
                  startOver();
                  group.current!.querySelector("input")!.focus();
                }}
              />
            )}
            <input
              ref={input}
              className="culmen-date-time-field__value"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              name={name}
              value={held ?? ""}
              disabled={disabled}
              onChange={() => {}}
              onFocus={() =>
                group.current!.querySelector<HTMLElement>(".culmen-time-field__segment")!.focus()
              }
            />
          </div>
          {isRepeated && (
            <p className="culmen-date-time-field__note" id={noteId}>
              {t(parts.isSecond ? "dateTimeField.second" : "dateTimeField.first")}{" "}
              <Button
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={(event) =>
                  change(
                    { ...now(), isSecond: !now().isSecond },
                    changeFrom("item-press", event.nativeEvent),
                  )
                }
              >
                {t(parts.isSecond ? "dateTimeField.useFirst" : "dateTimeField.useSecond")}
              </Button>
            </p>
          )}
        </div>
      )}
    </Field>
  );
}
