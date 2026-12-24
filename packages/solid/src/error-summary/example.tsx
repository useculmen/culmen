import "@culmen/css/button.css";
import "@culmen/css/error-summary.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import { createSignal, Show } from "solid-js";
import { Button } from "../button/button.tsx";
import { Stack } from "../stack/stack.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { ErrorSummary, type ErrorSummaryError } from "./error-summary.tsx";

export function Example() {
  const [errors, setErrors] = createSignal<readonly ErrorSummaryError[]>([]);
  return (
    <form
      novalidate
      onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        setErrors(email.includes("@") ? [] : [{ field: "email", message: "Enter an email" }]);
      }}
    >
      <Stack gap="4">
        <Show when={errors().length > 0}>
          <ErrorSummary errors={errors()} />
        </Show>
        <TextField
          label="Email"
          name="email"
          invalid={errors().length > 0}
          error={errors()[0]?.message}
        />
        <Button type="submit">Create account</Button>
      </Stack>
    </form>
  );
}
