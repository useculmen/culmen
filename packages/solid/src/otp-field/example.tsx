import "@culmen/css/otp-field.css";
import { createSignal } from "solid-js";
import { OtpField } from "./otp-field.tsx";

export function Example() {
  const [code, setCode] = createSignal<string>();
  return (
    <OtpField
      label="Verification code"
      description={code() ? `Checking ${code()}` : "We sent a 6-digit code to your phone."}
      onComplete={setCode}
    />
  );
}
