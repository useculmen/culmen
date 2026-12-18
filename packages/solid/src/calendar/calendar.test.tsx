import "@culmen/css/button.css";
import "@culmen/css/calendar.css";
import { describeCalendar, month } from "@culmen/conformance/calendar";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Calendar } from "./calendar.tsx";

describeCalendar((props, container) => {
  const dispose = render(
    () => (
      <Calendar
        mode={props.mode ?? "single"}
        defaultValue={props.defaultValue as never}
        defaultMonth={month}
        today="2026-10-09"
        locale="en-US"
        weekStartsOn={0}
        class={props.class ?? ""}
        onValueChange={(value) => props.onValueChange?.(value)}
      />
    ),
    container,
  );
  flush();
  return dispose;
});
