"use client";

import "@culmen/css/reorder-list.css";
import { useState } from "react";
import { ReorderList } from "./index.ts";

export function Example() {
  const [stops, setStops] = useState([
    { id: "lisbon", label: "Lisbon" },
    { id: "porto", label: "Porto" },
    { id: "braga", label: "Braga" },
  ]);
  return <ReorderList aria-label="Stops" items={stops} onItemsChange={setStops} />;
}
