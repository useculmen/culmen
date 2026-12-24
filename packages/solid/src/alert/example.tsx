import "@culmen/css/alert.css";
import { Alert } from "./alert.tsx";

export function Example() {
  return (
    <Alert
      variant="danger"
      title="Payment failed"
      description="Update your card to keep your plan."
    />
  );
}
