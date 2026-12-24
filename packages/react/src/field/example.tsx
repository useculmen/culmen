"use client";

import "@culmen/css/field.css";
import { Field } from "./index.ts";

export function Example() {
  return (
    <Field label="Email" description="We only use it to reply.">
      {(control) => <input type="email" name="email" {...control} />}
    </Field>
  );
}
