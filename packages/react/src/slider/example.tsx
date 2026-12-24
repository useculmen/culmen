"use client";

import "@culmen/css/slider.css";
import { Slider } from "./index.ts";

export function Example() {
  return (
    <Slider
      label="Volume"
      name="volume"
      description="Applies to every speaker."
      defaultValue={60}
    />
  );
}
