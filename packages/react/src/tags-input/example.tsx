"use client";

import "@culmen/css/tags-input.css";
import { TagsInput } from "./index.ts";

export function Example() {
  return (
    <TagsInput
      label="Keywords"
      name="keywords"
      description="Press Enter or a comma after each one."
      placeholder="Add a keyword"
    />
  );
}
