"use client";

import "@culmen/css/otp-field.css";
import { useState } from "react";
import { OtpField } from "./index.ts";

export function Example() {
  const [code, setCode] = useState<string>();
  return (
    <OtpField
      label="Verification code"
      description={code ? `Checking ${code}` : "We sent a 6-digit code to your phone."}
      onComplete={setCode}
    />
  );
}
