import "@culmen/css/phone-field.css";
import { createSignal } from "solid-js";
import { PhoneField } from "./phone-field.tsx";

export function Example() {
  const [phone, setPhone] = createSignal("");
  return (
    <PhoneField
      label="Phone number"
      description="We text you a code."
      numbers={() => import("libphonenumber-js/min")}
      defaultCountry="US"
      value={phone()}
      onValueChange={setPhone}
    />
  );
}
