import "@culmen/css/stepper.css";
import { createSignal } from "solid-js";
import { Stepper } from "./stepper.tsx";

export function Example() {
  const [step, setStep] = createSignal(1);
  return (
    <Stepper
      steps={[{ label: "Cart" }, { label: "Delivery" }, { label: "Payment" }]}
      current={step()}
      onCurrentChange={setStep}
    />
  );
}
