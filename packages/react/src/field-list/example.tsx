"use client";

import "@culmen/css/field-list.css";
import "@culmen/css/text-field.css";
import { useState } from "react";
import { TextField } from "../text-field/index.ts";
import { FieldList } from "./index.ts";

export function Example() {
  const [stops, setStops] = useState(["first", "last"]);
  const without = (id: string) => stops.filter((stop) => stop !== id);
  return (
    <FieldList
      label="Stops"
      addLabel="Add stop"
      rows={stops}
      rowLabel={(index) => `Stop ${index + 1}`}
      min={1}
      onAdd={() => setStops([...stops, crypto.randomUUID()])}
      onRemove={(id) => setStops(without(id))}
      onMove={(id, to) => setStops(without(id).toSpliced(to, 0, id))}
    >
      {() => <TextField label="City" name="city" />}
    </FieldList>
  );
}
