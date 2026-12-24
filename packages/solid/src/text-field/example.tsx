import "@culmen/css/text-field.css";
import { createSignal } from "solid-js";
import { TextField } from "./text-field.tsx";

export function Example() {
  const [email, setEmail] = createSignal("");
  const [wrong, setWrong] = createSignal(false);
  return (
    <TextField
      label="Email"
      description="We only use it to reply."
      type="email"
      value={email()}
      onValueChange={(value) => {
        setEmail(value);
        setWrong(false);
      }}
      onBlur={() => setWrong(email() !== "" && !email().includes("@"))}
      invalid={wrong()}
      error="Enter an email address, like name@example.com"
    />
  );
}
