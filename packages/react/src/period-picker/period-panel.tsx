"use client";

import {
  canTurnPeriods,
  choosePeriodText,
  clampPeriod,
  datePickerMessages,
  isOutsidePeriods,
  movePeriod,
  periodHeading,
  periodPickerMessages,
  periodRows,
  tabStopOf,
  turnPeriodsText,
  yearFor,
  yearsShown,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import { memo, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { buttonLook } from "../button/look.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/index.ts";
import type { PeriodGridProps, PeriodPanelProps } from "./types.ts";

const tabStop = '[role="gridcell"][tabindex="0"]';

const optionAt = (target: EventTarget) =>
  (target as Element).closest<HTMLElement>('[role="gridcell"]')?.dataset["value"];

interface PeriodOptionProps {
  value: string;
  text: string;
  name: string;
  isStop: boolean;
  isOutside: boolean;
  isSelected: boolean;
  isToday: boolean;
}

const PeriodOption = memo(function PeriodOption({
  value,
  text,
  name,
  isStop,
  isOutside,
  isSelected,
  isToday,
}: PeriodOptionProps) {
  return (
    <div
      className="culmen-calendar__day culmen-period-picker__option"
      role="gridcell"
      tabIndex={isStop ? 0 : isOutside ? undefined : -1}
      aria-label={name}
      aria-selected={isSelected}
      aria-disabled={isOutside || undefined}
      aria-current={isToday ? "date" : undefined}
      data-value={value}
      data-selected={isSelected ? "" : undefined}
      data-today={isToday ? "" : undefined}
      data-disabled={isOutside ? "" : undefined}
    >
      {text}
    </div>
  );
});

function PeriodGrid({
  unit,
  min,
  max,
  locale,
  value,
  today,
  year: givenYear,
  defaultYear,
  onYearChange,
  onPick,
}: PeriodGridProps) {
  const { t } = useMessages(periodPickerMessages);
  const [turned, setTurned] = useState<number>();
  const [focused, setFocused] = useState<string>();
  const grid = useRef<HTMLDivElement>(null);
  const words = { t, locale };
  const rules = { unit, min, max };
  const start =
    value === null
      ? (defaultYear ?? yearFor(clampPeriod(today, rules), unit))
      : yearFor(value, unit, defaultYear);
  const year = givenYear ?? turned ?? start;
  const rows = periodRows(year, unit, words);
  const options = rows.flat();
  const stop = tabStopOf(options, [focused, value, today], rules);
  const heading = periodHeading(year, unit);

  const turnTo = (next: number, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    onYearChange?.(next, details);
    if (!details.canceled) setTurned(next);
    return !details.canceled;
  };

  const turnButton = (by: -1 | 1) => {
    const canTurn = canTurnPeriods(year, by, rules);
    return {
      ...buttonLook({
        variant: "ghost",
        size: "sm",
        className: by < 0 ? "culmen-calendar__previous" : "culmen-calendar__next",
      }),
      "aria-label": turnPeriodsText(unit, by, words),
      "aria-disabled": canTurn ? undefined : true,
      "data-disabled": canTurn ? undefined : "",
      onClick: ({ nativeEvent }: { nativeEvent: Event }) => {
        if (canTurn)
          turnTo(
            year + by * yearsShown(unit),
            by < 0 ? "previous-press" : "next-press",
            nativeEvent,
          );
      },
    };
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = optionAt(event.target);
    if (from === undefined) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!isOutsidePeriods(from, rules)) onPick(from, "item-press", event.nativeEvent);
      return;
    }
    const isRightToLeft = getComputedStyle(event.currentTarget).direction === "rtl";
    const to = movePeriod(event, from, options, rules, isRightToLeft);
    if (to === undefined) return;
    event.preventDefault();
    const next = yearFor(to, unit, year);
    flushSync(() => {
      if (next === year || turnTo(next, "list-navigation", event.nativeEvent)) setFocused(to);
    });
    grid.current?.querySelector<HTMLElement>(tabStop)?.focus();
  };

  return (
    <div className="culmen-calendar">
      <div className="culmen-calendar__header">
        <button type="button" {...turnButton(-1)}>
          <Icon icon={chevronLeftIcon} className="culmen-calendar__icon" decorative />
        </button>
        <h2 className="culmen-calendar__heading" aria-live="polite">
          {heading}
        </h2>
        <button type="button" {...turnButton(1)}>
          <Icon icon={chevronRightIcon} className="culmen-calendar__icon" decorative />
        </button>
      </div>
      <div
        ref={grid}
        className="culmen-period-picker__grid"
        role="grid"
        aria-label={heading}
        data-unit={unit}
        onKeyDown={onKeyDown}
        onFocus={(event) => setFocused(optionAt(event.target))}
        onMouseDown={(event) => {
          if (isOutsidePeriods(optionAt(event.target) ?? "", rules)) event.preventDefault();
        }}
        onClick={(event) => {
          const picked = optionAt(event.target);
          if (picked !== undefined && !isOutsidePeriods(picked, rules))
            onPick(picked, "item-press", event.nativeEvent);
        }}
      >
        {rows.map((row) => (
          <div key={row[0]!.value} className="culmen-period-picker__row" role="row">
            {row.map((option) => (
              <PeriodOption
                key={option.value}
                {...option}
                isStop={option.value === stop}
                isOutside={isOutsidePeriods(option.value, rules)}
                isSelected={option.value === value}
                isToday={option.value === today}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PeriodPanel({
  anchor,
  trigger,
  open,
  onOpenChange,
  presets,
  ...gridProps
}: PeriodPanelProps) {
  const { unit, min, max, locale, value, onPick } = gridProps;
  const { t } = useMessages(periodPickerMessages);
  const { t: dateText } = useMessages(datePickerMessages);
  const content = useRef<HTMLDivElement>(null);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next, details) => {
        const { event, cancel } = details;
        if (event?.type !== "keydown" && trigger.contains(event?.target as Node | null)) cancel();
        else onOpenChange(next, details);
      }}
    >
      <Popover.Content
        ref={content}
        className="culmen-date-picker__content culmen-period-picker__content"
        anchor={anchor}
        align="start"
        sideOffset={4}
        initialFocus={() => content.current?.querySelector<HTMLElement>(tabStop)}
        finalFocus={() => trigger}
        aria-label={choosePeriodText(unit, { t, locale })}
      >
        {presets.length > 0 && (
          <div
            className="culmen-date-picker__presets"
            role="group"
            aria-label={dateText("datePicker.presets")}
          >
            {presets.map((preset) => (
              <button
                key={preset.label}
                {...buttonLook({ variant: "ghost", size: "sm" })}
                type="button"
                aria-pressed={preset.value === value}
                data-selected={preset.value === value ? "" : undefined}
                disabled={isOutsidePeriods(preset.value, { unit, min, max })}
                onClick={(event) => onPick(preset.value, "preset-press", event.nativeEvent)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
        <PeriodGrid {...gridProps} />
      </Popover.Content>
    </Popover.Root>
  );
}
