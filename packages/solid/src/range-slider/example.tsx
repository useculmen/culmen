import "@culmen/css/range-slider.css";
import { RangeSlider } from "./range-slider.tsx";

export function Example() {
  return (
    <RangeSlider label="Price" name="price" description="Per night." defaultValue={[25, 75]} />
  );
}
