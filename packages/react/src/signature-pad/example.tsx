"use client";

import "@culmen/css/signature-pad.css";
import { SignaturePad } from "./index.ts";

export function Example() {
  return (
    <SignaturePad
      label="Signature"
      name="signature"
      description="Sign with a finger, pen or mouse."
    />
  );
}
