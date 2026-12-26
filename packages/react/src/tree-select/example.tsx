"use client";

import "@culmen/css/tree-select.css";
import { useState } from "react";
import { TreeSelect } from "./index.ts";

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
  const [team, setTeam] = useState<string | null>(null);
  return (
    <TreeSelect
      label="Team"
      placeholder="Choose a team"
      items={teams}
      value={team}
      onValueChange={setTeam}
    />
  );
}
