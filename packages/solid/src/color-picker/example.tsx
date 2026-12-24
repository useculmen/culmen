import "@culmen/css/color-picker.css";
import { ColorPicker } from "./color-picker.tsx";

const presets = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7"];

export function Example() {
  return <ColorPicker label="Brand color" defaultValue="#0ea5e9" presets={presets} />;
}
