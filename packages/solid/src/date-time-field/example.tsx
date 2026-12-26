import "@culmen/css/date-time-field.css";
import { createSignal } from "solid-js";
import { DateTimeField } from "./date-time-field.tsx";

export function Example() {
  const [start, setStart] = createSignal<string | null>(null);
  return (
    <DateTimeField
      label="Starts"
      description="In your local time."
      name="start"
      value={start()}
      onValueChange={setStart}
    />
  );
}
