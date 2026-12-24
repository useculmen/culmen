import "@culmen/css/button.css";
import { createSignal } from "solid-js";
import { Button } from "./button.tsx";

export function Example() {
  const [saves, setSaves] = createSignal(0);
  return <Button onClick={() => setSaves((count) => count + 1)}>Save changes ({saves()})</Button>;
}
