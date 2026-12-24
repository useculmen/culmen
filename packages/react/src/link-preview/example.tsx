"use client";

import "@culmen/css/link-preview.css";
import { LinkPreview } from "./index.ts";

export function Example() {
  return (
    <LinkPreview
      href="https://example.com/guide"
      title="Retry uploads safely"
      description="When to try again, how long to wait and when to stop."
    />
  );
}
