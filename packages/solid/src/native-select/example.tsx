import "@culmen/css/native-select.css";
import { NativeSelect } from "./native-select.tsx";

export function Example() {
  return (
    <NativeSelect
      label="Role"
      name="role"
      placeholder="Choose a role"
      items={[
        { value: "viewer", label: "Viewer" },
        { value: "editor", label: "Editor" },
        { value: "owner", label: "Owner", disabled: true },
      ]}
    />
  );
}
