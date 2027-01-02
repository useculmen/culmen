"use client";

import "@culmen/css/handoff.css";
import type { HandoffStatus } from "@culmen/core";
import { useState } from "react";
import { Handoff } from "./index.ts";

export function Example() {
  const [status, setStatus] = useState<HandoffStatus>("waiting");
  return (
    <Handoff
      title="Sign in to the supplier portal"
      from="Order agent"
      description="The portal asks for a code from your phone."
      status={status}
      onStatusChange={setStatus}
    />
  );
}
