"use client";

import "@culmen/css/agent-status.css";
import { AgentStatus } from "./index.ts";

export function Example() {
  return <AgentStatus status="running" />;
}
