import "@culmen/css/button.css";
import "@culmen/css/live-region.css";
import { createSignal } from "solid-js";
import { Button } from "../button/button.tsx";
import { LiveRegion } from "./live-region.tsx";

export function Example() {
  const [saves, setSaves] = createSignal(0);

  return (
    <>
      <Button onClick={() => setSaves((count) => count + 1)}>Save</Button>
      <LiveRegion>{saves() > 0 ? `Saved ${saves()} times` : ""}</LiveRegion>
    </>
  );
}
