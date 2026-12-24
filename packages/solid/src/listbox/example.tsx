import "@culmen/css/listbox.css";
import { Listbox } from "./listbox.tsx";

export function Example() {
  return (
    <Listbox
      label="Time zone"
      description="Used for reminders and due dates."
      items={[
        { value: "utc", label: "UTC" },
        { value: "cet", label: "Amsterdam" },
        { value: "ist", label: "Kolkata" },
        { value: "jst", label: "Tokyo", disabled: true },
      ]}
    />
  );
}
