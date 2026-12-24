"use client";

import "@culmen/css/color-picker.css";
import { useState } from "react";
import { ColorPicker } from "./index.ts";

const presets = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7"];

export function Example() {
  const [color, setColor] = useState("#0ea5e9");
  return (
    <ColorPicker label="Brand color" value={color} onValueChange={setColor} presets={presets} />
  );
}
