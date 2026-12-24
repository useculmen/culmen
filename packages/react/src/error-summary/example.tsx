"use client";

import "@culmen/css/button.css";
import "@culmen/css/error-summary.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import { useState } from "react";
import { Button } from "../button/index.ts";
import { Stack } from "../stack/index.ts";
import { TextField } from "../text-field/index.ts";
import { ErrorSummary, type ErrorSummaryError } from "./index.ts";

export function Example() {
  const [errors, setErrors] = useState<readonly ErrorSummaryError[]>([]);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        setErrors(email.includes("@") ? [] : [{ field: "email", message: "Enter an email" }]);
      }}
    >
      <Stack gap="4">
        {errors.length > 0 && <ErrorSummary errors={errors} />}
        <TextField
          label="Email"
          name="email"
          invalid={errors.length > 0}
          error={errors[0]?.message}
        />
        <Button type="submit">Create account</Button>
      </Stack>
    </form>
  );
}
