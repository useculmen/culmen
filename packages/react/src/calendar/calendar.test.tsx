import "@culmen/css/button.css";
import "@culmen/css/calendar.css";
import { describeCalendar, month } from "@culmen/conformance/calendar";
import { mount as show } from "../story-support/mount.tsx";
import { Calendar } from "./calendar.tsx";

describeCalendar(({ class: className, ...props }, container) =>
  show(
    <Calendar
      mode={props.mode ?? "single"}
      defaultValue={props.defaultValue as never}
      defaultMonth={month}
      today="2026-10-09"
      locale="en-US"
      weekStartsOn={0}
      className={className}
      onValueChange={(value) => props.onValueChange?.(value)}
    />,
    container,
  ),
);
