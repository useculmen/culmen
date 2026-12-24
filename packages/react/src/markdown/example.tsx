"use client";

import "@culmen/css/markdown.css";
import { Markdown } from "./index.ts";

export function Example() {
  return <Markdown>{"## Example\n\n- First item\n- Second item\n\nThis is **bold**."}</Markdown>;
}
