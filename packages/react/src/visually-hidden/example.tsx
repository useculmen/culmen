"use client";

import "@culmen/css/link.css";
import "@culmen/css/visually-hidden.css";
import { Link } from "../link/index.ts";
import { VisuallyHidden } from "./index.ts";

export function Example() {
  return (
    <Link href="https://example.com/pricing" target="_blank" rel="noreferrer">
      Pricing<VisuallyHidden> (opens in a new tab)</VisuallyHidden>
    </Link>
  );
}
