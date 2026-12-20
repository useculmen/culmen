import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-range-picker.css";
import { describeDateRangePicker } from "@culmen/conformance/date-range-picker";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { DateRangePicker } from "./date-range-picker.tsx";

describeDateRangePicker((props, container) => {
  const dispose = render(
    () => (
      <DateRangePicker
        {...props}
        locale="en-US"
        today="2026-10-09"
        defaultMonth="2026-10"
        weekStartsOn={0}
        months={1}
      />
    ),
    container,
  );
  flush();
  return dispose;
});
