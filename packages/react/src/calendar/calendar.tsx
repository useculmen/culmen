"use client";

import { attributeChange } from "@culmen/core";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import {
  Calendar as CalendarRoot,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/calendar";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import type { CalendarProps } from "./types.ts";

export function CalendarBody({ months }: { months: number }) {
  return (
    <>
      <div className="culmen-calendar__header">
        <CalendarPrevious
          {...buttonLook({ variant: "ghost", size: "sm", className: "culmen-calendar__previous" })}
        >
          <Icon icon={chevronLeftIcon} className="culmen-calendar__icon" decorative />
        </CalendarPrevious>
        <CalendarHeading className="culmen-calendar__heading" />
        <CalendarNext
          {...buttonLook({ variant: "ghost", size: "sm", className: "culmen-calendar__next" })}
        >
          <Icon icon={chevronRightIcon} className="culmen-calendar__icon" decorative />
        </CalendarNext>
      </div>
      <div className="culmen-calendar__months">
        {Array.from({ length: months }, (_month, offset) => (
          <CalendarGrid key={offset} offset={offset} className="culmen-calendar__grid">
            <CalendarWeekdays>
              {(index) => <CalendarWeekday index={index} className="culmen-calendar__weekday" />}
            </CalendarWeekdays>
            <CalendarWeeks>
              {(cell) => <CalendarDay value={cell.date} className="culmen-calendar__day" />}
            </CalendarWeeks>
          </CalendarGrid>
        ))}
      </div>
    </>
  );
}

export function Calendar({
  className,
  months = 1,
  onValueChange,
  onMonthChange,
  ...rest
}: CalendarProps) {
  return (
    <CalendarRoot
      {...rest}
      months={months}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      onMonthChange={(month, details) => onMonthChange?.(month, attributeChange(details))}
      className={classes("culmen-calendar", className)}
    >
      <CalendarBody months={months} />
    </CalendarRoot>
  );
}
