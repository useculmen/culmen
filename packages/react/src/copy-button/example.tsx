"use client";

import "@culmen/css/copy-button.css";
import { CopyButton } from "./index.ts";

export function Example() {
  return <CopyButton value="https://example.com/invite/7Q2M" label="Copy invite link" />;
}
