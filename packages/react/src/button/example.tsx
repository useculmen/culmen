"use client";

import "@culmen/css/button.css";
import { useState } from "react";
import { Button } from "./index.ts";

export function Example() {
  const [saves, setSaves] = useState(0);
  return <Button onClick={() => setSaves((count) => count + 1)}>Save changes ({saves})</Button>;
}
