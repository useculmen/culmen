import "@culmen/css/calendar.css";
import { createSignal } from "solid-js";
import { Calendar } from "./calendar.tsx";

export function Example() {
  const [date, setDate] = createSignal<string | null>("2026-10-14");
  return (
    <Calendar mode="single" value={date()} onValueChange={setDate} unavailable={["2026-10-20"]} />
  );
}
