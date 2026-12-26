"use client";

import "@culmen/css/phone-field.css";
import { useState } from "react";
import { PhoneField } from "./index.ts";

export function Example() {
  const [phone, setPhone] = useState("");
  return (
    <PhoneField
      label="Phone number"
      description="We text you a code."
      numbers={() => import("libphonenumber-js/min")}
      defaultCountry="US"
      value={phone}
      onValueChange={setPhone}
    />
  );
}
