import "@culmen/css/date-picker.css";
import { createSignal } from "solid-js";
import { DatePicker } from "./date-picker.tsx";

export function Example() {
  const [due, setDue] = createSignal<string | null>(null);
  return (
    <DatePicker
      label="Due date"
      description="Type it or pick it."
      value={due()}
      onValueChange={setDue}
    />
  );
}
