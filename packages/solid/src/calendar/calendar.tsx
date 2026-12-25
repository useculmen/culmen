import { Repeat, Show, merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/calendar";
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
} from "@ui-sdk/solid/calendar";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { attributeChanges } from "../change.ts";

export type CalendarMode = NonNullable<SpecProps<typeof spec>["mode"]>;

export interface CalendarProps extends Omit<
  ComponentProps<typeof CalendarRoot>,
  "class" | "render" | "children"
> {
  class?: string;
  monthMenus?: boolean;
}

const step = { class: "culmen-button", "data-variant": "ghost", "data-size": "sm" } as const;

export function CalendarBody(props: { months: number; monthMenus: boolean }) {
  return (
    <>
      <div class="culmen-calendar__header">
        <CalendarPrevious {...step} class={[step.class, "culmen-calendar__previous"]}>
          <Icon icon={chevronLeftIcon} class="culmen-calendar__icon" decorative />
        </CalendarPrevious>
        <Show when={props.monthMenus}>
          <div class="culmen-calendar__menus">
            <CalendarMonthSelect class="culmen-calendar__menu" />
            <CalendarYearSelect class="culmen-calendar__menu" />
          </div>
        </Show>
        <CalendarHeading
          class="culmen-calendar__heading"
          data-hidden={props.monthMenus && props.months === 1 ? "" : undefined}
        />
        <CalendarNext {...step} class={[step.class, "culmen-calendar__next"]}>
          <Icon icon={chevronRightIcon} class="culmen-calendar__icon" decorative />
        </CalendarNext>
      </div>
      <div class="culmen-calendar__months">
        <Repeat count={props.months}>
          {(offset) => (
            <CalendarGrid offset={offset} class="culmen-calendar__grid">
              <CalendarWeekdays>
                {(index) => <CalendarWeekday index={index} class="culmen-calendar__weekday" />}
              </CalendarWeekdays>
              <CalendarWeeks>
                {(cell) => <CalendarDay value={cell.date} class="culmen-calendar__day" />}
              </CalendarWeeks>
            </CalendarGrid>
          )}
        </Repeat>
      </div>
    </>
  );
}

export function Calendar(props: CalendarProps) {
  const { locale: appLocale } = useMessages({});
  const locale = () => {
    const chosen = props.locale ?? appLocale();
    return chosen === undefined ? {} : { locale: chosen };
  };
  const merged = merge({ months: 1, monthMenus: false }, props);
  const rest = omit(
    attributeChanges(merged, "onValueChange", "onMonthChange"),
    "class",
    "monthMenus",
  );
  return (
    <CalendarRoot {...rest} {...locale()} class={["culmen-calendar", merged.class]}>
      <CalendarBody months={merged.months} monthMenus={merged.monthMenus} />
    </CalendarRoot>
  );
}
