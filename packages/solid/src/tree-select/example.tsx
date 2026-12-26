import "@culmen/css/tree-select.css";
import { createSignal } from "solid-js";
import { TreeSelect } from "./tree-select.tsx";

const teams = [
  {
    value: "engineering",
    label: "Engineering",
    children: [
      { value: "platform", label: "Platform" },
      { value: "mobile", label: "Mobile" },
    ],
  },
  { value: "design", label: "Design" },
];

export function Example() {
  const [team, setTeam] = createSignal<string | null>(null);
  return (
    <TreeSelect
      label="Team"
      placeholder="Choose a team"
      items={teams}
      value={team()}
      onValueChange={setTeam}
    />
  );
}
