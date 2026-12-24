import "@culmen/css/select.css";
import { createSignal } from "solid-js";
import { Select } from "./select.tsx";

export function Example() {
  const [role, setRole] = createSignal<string | null>(null);
  return (
    <Select
      label="Role"
      placeholder="Choose a role"
      items={[
        { value: "viewer", label: "Viewer" },
        { value: "editor", label: "Editor" },
        { value: "owner", label: "Owner", disabled: true },
      ]}
      value={role()}
      onValueChange={setRole}
    />
  );
}
