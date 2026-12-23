"use client";

import { datePickerMessages } from "@culmen/core";
import {
  DatePickerClear,
  DatePickerContent,
  DatePickerPreset,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import { buttonLook } from "../button/look.ts";
import { CalendarBody } from "../calendar/calendar.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { DatePreset } from "./types.ts";

interface CalendarPopupProps {
  months: number;
  monthMenus: boolean;
  clearable: boolean;
  presets: readonly DatePreset<string | readonly [string, string]>[];
}

export function CalendarPopup({ months, monthMenus, clearable, presets }: CalendarPopupProps) {
  const { t } = useMessages(datePickerMessages);
  return (
    <>
      {clearable && (
        <DatePickerClear className="culmen-date-picker__clear" aria-label={t("datePicker.clear")} />
      )}
      <DatePickerTrigger
        {...buttonLook({ variant: "ghost", size: "sm", className: "culmen-date-picker__trigger" })}
      />
      <DatePickerContent className="culmen-date-picker__content">
        {presets.length > 0 && (
          <div
            className="culmen-date-picker__presets"
            role="group"
            aria-label={t("datePicker.presets")}
          >
            {presets.map(({ label, value }) => (
              <DatePickerPreset
                key={label}
                {...buttonLook({ variant: "ghost", size: "sm" })}
                value={value as string | [string, string]}
              >
                {label}
              </DatePickerPreset>
            ))}
          </div>
        )}
        <div className="culmen-calendar">
          <CalendarBody months={months} monthMenus={monthMenus} />
        </div>
      </DatePickerContent>
    </>
  );
}
