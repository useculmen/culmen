"use client";

import "@culmen/css/live-view.css";
import "@culmen/css/text-field.css";
import type { LiveViewControl } from "@culmen/core";
import { useState } from "react";
import { TextField } from "../text-field/text-field.tsx";
import { LiveView } from "./live-view.tsx";

export function Example() {
  const [control, setControl] = useState<LiveViewControl>("agent");
  return (
    <LiveView
      title="Supplier portal"
      address="portal.example.com/orders/new"
      agent="Order agent"
      activity="Filling in the number of pieces"
      control={control}
      onControlChange={setControl}
      pointer={{ x: 0.2, y: 0.52 }}
    >
      <TextField label="Pieces" defaultValue="120" />
    </LiveView>
  );
}
