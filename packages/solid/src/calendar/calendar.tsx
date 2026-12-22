import { Repeat, merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/calendar";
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
} from "@ui-sdk/solid/calendar";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { attributeChanges } from "../change.ts";

export type CalendarMode = NonNullable<SpecProps<typeof spec>["mode"]>;

export interface CalendarProps extends Omit<
  ComponentProps<typeof CalendarRoot>,
  "class" | "render" | "children"
> {
  class?: string;
}

const step = { class: "culmen-button", "data-variant": "ghost", "data-size": "sm" } as const;

export function CalendarBody(props: { months: number }) {
  return (
    <>
      <div class="culmen-calendar__header">
        <CalendarPrevious {...step} class={[step.class, "culmen-calendar__previous"]}>
          <Icon icon={chevronLeftIcon} class="culmen-calendar__icon" decorative />
        </CalendarPrevious>
        <CalendarHeading class="culmen-calendar__heading" />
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
  const merged = merge({ months: 1 }, props);
  const rest = omit(attributeChanges(merged, "onValueChange", "onMonthChange"), "class");
  return (
    <CalendarRoot {...rest} class={["culmen-calendar", merged.class]}>
      <CalendarBody months={merged.months} />
    </CalendarRoot>
  );
}
