import "@culmen/css/switch.css";
import { createSignal } from "solid-js";
import { Switch } from "./switch.tsx";

export function Example() {
  const [on, setOn] = createSignal(true);
  return (
    <Switch checked={on()} onCheckedChange={setOn}>
      Show notifications
    </Switch>
  );
}
