"use client";

import { attributeChange } from "@culmen/core";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import {
  Calendar as CalendarRoot,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarMonthSelect,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
} from "@ui-sdk/react/calendar";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { CalendarProps } from "./types.ts";

export function CalendarBody({ months, monthMenus }: { months: number; monthMenus: boolean }) {
  return (
    <>
      <div className="culmen-calendar__header">
        <CalendarPrevious
          {...buttonLook({ variant: "ghost", size: "sm", className: "culmen-calendar__previous" })}
        >
          <Icon icon={chevronLeftIcon} className="culmen-calendar__icon" decorative />
        </CalendarPrevious>
        {monthMenus && (
          <div className="culmen-calendar__menus">
            <CalendarMonthSelect className="culmen-calendar__menu" />
            <CalendarYearSelect className="culmen-calendar__menu" />
          </div>
        )}
        <CalendarHeading
          className="culmen-calendar__heading"
          data-hidden={monthMenus && months === 1 ? "" : undefined}
        />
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
  monthMenus = false,
  locale,
  onValueChange,
  onMonthChange,
  ...rest
}: CalendarProps) {
  const { locale: appLocale } = useMessages({});
  const shown = locale ?? appLocale;
  return (
    <CalendarRoot
      {...rest}
      {...(shown && { locale: shown })}
      months={months}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      onMonthChange={(month, details) => onMonthChange?.(month, attributeChange(details))}
      className={classes("culmen-calendar", className)}
    >
      <CalendarBody months={months} monthMenus={monthMenus} />
    </CalendarRoot>
  );
}
