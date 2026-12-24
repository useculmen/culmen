"use client";

import "@culmen/css/text-field.css";
import { useState } from "react";
import { TextField } from "./index.ts";

export function Example() {
  const [email, setEmail] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <TextField
      label="Email"
      description="We only use it to reply."
      type="email"
      value={email}
      onValueChange={(value) => {
        setEmail(value);
        setWrong(false);
      }}
      onBlur={() => setWrong(email !== "" && !email.includes("@"))}
      invalid={wrong}
      error="Enter an email address, like name@example.com"
    />
  );
}
