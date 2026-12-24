import "@culmen/css/number-field.css";
import { createSignal } from "solid-js";
import { NumberField } from "./number-field.tsx";

export function Example() {
  const [seats, setSeats] = createSignal<number | null>(5);
  return (
    <NumberField
      label="Seats"
      description="From 1 to 50. A number outside that becomes the nearest one."
      min={1}
      max={50}
      value={seats()}
      onValueChange={setSeats}
    />
  );
}
