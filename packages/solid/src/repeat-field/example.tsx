import "@culmen/css/repeat-field.css";
import { createSignal } from "solid-js";
import { RepeatField } from "./repeat-field.tsx";

export function Example() {
  const [repeat, setRepeat] = createSignal<string | null>("FREQ=WEEKLY");
  return (
    <RepeatField
      label="Repeats"
      start="2027-03-09T10:00"
      value={repeat()}
      onValueChange={setRepeat}
    />
  );
}
