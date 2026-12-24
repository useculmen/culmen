"use client";

import "@culmen/css/scope-switcher.css";
import type { Scope } from "@culmen/core";
import { useState } from "react";
import { ScopeSwitcher } from "./index.ts";

const teams: Scope[] = [
  { value: "design", label: "Design", description: "8 members" },
  { value: "platform", label: "Platform", description: "14 members" },
];

export function Example() {
  const [team, setTeam] = useState("design");
  return <ScopeSwitcher label="Team" scopes={teams} value={team} onValueChange={setTeam} />;
}
