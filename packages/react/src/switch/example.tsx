"use client";

import "@culmen/css/switch.css";
import { useState } from "react";
import { Switch } from "./index.ts";

export function Example() {
  const [on, setOn] = useState(true);
  return (
    <Switch checked={on} onCheckedChange={setOn}>
      Show notifications
    </Switch>
  );
}
