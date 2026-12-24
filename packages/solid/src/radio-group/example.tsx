import "@culmen/css/radio-group.css";
import { createSignal } from "solid-js";
import { RadioGroup } from "./radio-group.tsx";

export function Example() {
  const [plan, setPlan] = createSignal<string | null>("free");
  return (
    <RadioGroup
      label="Plan"
      description="You can change it later."
      items={[
        { value: "free", label: "Free" },
        { value: "pro", label: "Pro" },
      ]}
      value={plan()}
      onValueChange={setPlan}
    />
  );
}
