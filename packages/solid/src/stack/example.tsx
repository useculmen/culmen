import "@culmen/css/button.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import { Button } from "../button/button.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Stack } from "./stack.tsx";

export function Example() {
  return (
    <Stack gap="4">
      <TextField label="Name" />
      <Stack direction="row" gap="2">
        <Button>Save</Button>
        <Button variant="outline">Cancel</Button>
      </Stack>
    </Stack>
  );
}
