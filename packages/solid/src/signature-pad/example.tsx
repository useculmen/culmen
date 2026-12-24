import "@culmen/css/signature-pad.css";
import { SignaturePad } from "./signature-pad.tsx";

export function Example() {
  return (
    <SignaturePad
      label="Signature"
      name="signature"
      description="Sign with a finger, pen or mouse."
    />
  );
}
