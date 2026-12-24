"use client";

import "@culmen/css/button.css";
import "@culmen/css/live-region.css";
import { useState } from "react";
import { Button } from "../button/index.ts";
import { LiveRegion } from "./index.ts";

export function Example() {
  const [saves, setSaves] = useState(0);

  return (
    <>
      <Button onClick={() => setSaves((count) => count + 1)}>Save</Button>
      <LiveRegion>{saves > 0 ? `Saved ${saves} times` : ""}</LiveRegion>
    </>
  );
}
