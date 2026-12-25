import "@culmen/css/reorder-list.css";
import { createSignal } from "solid-js";
import { ReorderList } from "./reorder-list.tsx";

export function Example() {
  const [stops, setStops] = createSignal([
    { id: "lisbon", label: "Lisbon" },
    { id: "porto", label: "Porto" },
    { id: "braga", label: "Braga" },
  ]);
  return <ReorderList aria-label="Stops" items={stops()} onItemsChange={setStops} />;
}
