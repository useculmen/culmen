import "@culmen/css/text.css";
import { Text } from "./text.tsx";

export function Example() {
  return (
    <Text as="p" size="sm" tone="muted">
      Saved a minute ago.
    </Text>
  );
}
