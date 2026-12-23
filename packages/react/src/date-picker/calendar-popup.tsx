"use client";

import { DatePickerContent, DatePickerTrigger } from "@ui-sdk/react/date-picker";
import { buttonLook } from "../button/look.ts";
import { CalendarBody } from "../calendar/calendar.tsx";

export function CalendarPopup({ months }: { months: number }) {
  return (
    <>
      <DatePickerTrigger
        {...buttonLook({ variant: "ghost", size: "sm", className: "culmen-date-picker__trigger" })}
      />
      <DatePickerContent className="culmen-date-picker__content">
        <div className="culmen-calendar">
          <CalendarBody months={months} />
        </div>
      </DatePickerContent>
    </>
  );
}
