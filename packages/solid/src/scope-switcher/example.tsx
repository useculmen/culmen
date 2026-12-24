import "@culmen/css/scope-switcher.css";
import type { Scope } from "@culmen/core";
import { createSignal } from "solid-js";
import { ScopeSwitcher } from "./scope-switcher.tsx";

const teams: Scope[] = [
  { value: "design", label: "Design", description: "8 members" },
  { value: "platform", label: "Platform", description: "14 members" },
];

export function Example() {
  const [team, setTeam] = createSignal("design");
  return <ScopeSwitcher label="Team" scopes={teams} value={team()} onValueChange={setTeam} />;
}
