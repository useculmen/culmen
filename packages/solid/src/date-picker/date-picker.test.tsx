import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-picker.css";
import { describeDatePicker } from "@culmen/conformance/date-picker";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { DatePicker } from "./date-picker.tsx";

describeDatePicker((props, container) => {
  const dispose = render(
    () => (
      <DatePicker
        {...props}
        locale="en-US"
        today="2026-10-09"
        defaultMonth="2026-10"
        weekStartsOn={0}
      />
    ),
    container,
  );
  flush();
  return dispose;
});
