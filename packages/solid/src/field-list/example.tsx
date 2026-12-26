import "@culmen/css/field-list.css";
import "@culmen/css/text-field.css";
import { createSignal } from "solid-js";
import { TextField } from "../text-field/text-field.tsx";
import { FieldList } from "./field-list.tsx";

export function Example() {
  const [stops, setStops] = createSignal(["first", "last"]);
  const without = (id: string) => stops().filter((stop) => stop !== id);
  return (
    <FieldList
      label="Stops"
      addLabel="Add stop"
      rows={stops()}
      rowLabel={(index) => `Stop ${index + 1}`}
      min={1}
      onAdd={() => setStops([...stops(), crypto.randomUUID()])}
      onRemove={(id) => setStops(without(id))}
      onMove={(id, to) => setStops(without(id).toSpliced(to, 0, id))}
    >
      {() => <TextField label="City" name="city" />}
    </FieldList>
  );
}
