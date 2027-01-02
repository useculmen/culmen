import "@culmen/css/handoff.css";
import type { HandoffStatus } from "@culmen/core";
import { createSignal } from "solid-js";
import { Handoff } from "./handoff.tsx";

export function Example() {
  const [status, setStatus] = createSignal<HandoffStatus>("waiting");
  return (
    <Handoff
      title="Sign in to the supplier portal"
      from="Order agent"
      description="The portal asks for a code from your phone."
      status={status()}
      onStatusChange={setStatus}
    />
  );
}
