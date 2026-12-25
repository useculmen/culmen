import "@culmen/css/period-picker.css";
import { createSignal } from "solid-js";
import { PeriodPicker } from "./period-picker.tsx";

export function Example() {
  const [month, setMonth] = createSignal<string | null>(null);
  return (
    <PeriodPicker
      label="Report month"
      description="Type it or pick it."
      value={month()}
      onValueChange={setMonth}
    />
  );
}
