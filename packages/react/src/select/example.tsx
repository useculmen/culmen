"use client";

import "@culmen/css/select.css";
import { useState } from "react";
import { Select } from "./index.ts";

export function Example() {
  const [role, setRole] = useState<string | null>(null);
  return (
    <Select
      label="Role"
      placeholder="Choose a role"
      items={[
        { value: "viewer", label: "Viewer" },
        { value: "editor", label: "Editor" },
        { value: "owner", label: "Owner", disabled: true },
      ]}
      value={role}
      onValueChange={setRole}
    />
  );
}
