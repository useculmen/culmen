import "@culmen/css/separator.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { Separator } from "./separator.tsx";

export function Example() {
  return (
    <Stack gap="3">
      <Text>Account</Text>
      <Separator />
      <Text>Sign out</Text>
    </Stack>
  );
}
