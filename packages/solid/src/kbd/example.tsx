import "@culmen/css/kbd.css";
import "@culmen/css/text.css";
import { Text } from "../text/text.tsx";
import { Kbd } from "./kbd.tsx";

export function Example() {
  return (
    <Text>
      Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to search.
    </Text>
  );
}
