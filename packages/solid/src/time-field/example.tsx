import "@culmen/css/time-field.css";
import { TimeField } from "./time-field.tsx";

export function Example() {
  return <TimeField label="Meeting time" name="time" defaultValue="14:30" />;
}
