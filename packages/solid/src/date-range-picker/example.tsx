import "@culmen/css/date-range-picker.css";
import { createSignal } from "solid-js";
import { type DateRange, DateRangePicker } from "./date-range-picker.tsx";

export function Example() {
  const [stay, setStay] = createSignal<DateRange | null>(null);
  return (
    <DateRangePicker
      value={stay()}
      onValueChange={setStay}
      label="Stay"
      description="Type each date or pick them."
    />
  );
}
