import "@culmen/css/text-field.css";
import { createSignal } from "solid-js";
import { TextField } from "./text-field.tsx";

export function Example() {
  const [email, setEmail] = createSignal("");
  const wrong = () => email() !== "" && !email().includes("@");
  return (
    <TextField
      label="Email"
      description="We only use it to reply."
      type="email"
      value={email()}
      onValueChange={setEmail}
      invalid={wrong()}
      error="Enter an email address, like name@example.com"
    />
  );
}
