import "@culmen/css/checkbox.css";
import { createSignal } from "solid-js";
import { Checkbox } from "./checkbox.tsx";

export function Example() {
  const [checked, setChecked] = createSignal(false);
  return (
    <Checkbox checked={checked()} onCheckedChange={setChecked}>
      Email me product updates
    </Checkbox>
  );
}
