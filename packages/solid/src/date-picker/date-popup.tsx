import {
  DatePickerClear,
  DatePickerContent,
  DatePickerPreset,
  DatePickerTrigger,
} from "@ui-sdk/solid/date-picker";
import { For, Show } from "solid-js";
import { datePickerMessages } from "@culmen/core";
import { CalendarBody } from "../calendar/calendar.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface DatePreset<Value> {
  label: string;
  value: Value;
}

export function DatePopup(props: {
  months: number;
  monthMenus: boolean;
  clearable: boolean;
  presets: readonly DatePreset<string | readonly [string, string]>[];
}) {
  const { t } = useMessages(datePickerMessages);
  return (
    <>
      <Show when={props.clearable}>
        <DatePickerClear class="culmen-date-picker__clear" aria-label={t("datePicker.clear")} />
      </Show>
      <DatePickerTrigger
        class="culmen-button culmen-date-picker__trigger"
        data-variant="ghost"
        data-size="sm"
      />
      <DatePickerContent class="culmen-date-picker__content">
        <Show when={props.presets.length > 0}>
          <div
            class="culmen-date-picker__presets"
            role="group"
            aria-label={t("datePicker.presets")}
          >
            <For each={props.presets} keyed={(preset) => preset.label}>
              {(preset) => (
                <DatePickerPreset
                  class="culmen-button"
                  data-variant="ghost"
                  data-size="sm"
                  value={preset().value as string | [string, string]}
                >
                  {preset().label}
                </DatePickerPreset>
              )}
            </For>
          </div>
        </Show>
        <div class="culmen-calendar">
          <CalendarBody months={props.months} monthMenus={props.monthMenus} />
        </div>
      </DatePickerContent>
    </>
  );
}
