import "@culmen/css/slider.css";
import { Slider } from "./slider.tsx";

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
